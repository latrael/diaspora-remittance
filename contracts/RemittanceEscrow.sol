// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title RemittanceEscrow
 * @notice Escrow contract for cross-border remittances using stablecoins
 * @dev Locks stablecoins until liquidity provider confirms mobile money payout.
 *      A small platform fee is deducted to cover on-chain gas costs for fund transfers.
 */
contract RemittanceEscrow is ReentrancyGuard {
    
    // Struct to store remittance details
    struct Remittance {
        address sender;
        address liquidityProvider;
        address stablecoin;
        uint256 amount;          // Amount after fee (what LP receives)
        uint256 fee;             // Platform fee deducted
        string recipientPhone;
        string recipientCountry;
        string mobileMoneyProvider;
        bool completed;
        bool cancelled;
        uint256 createdAt;
    }
    
    // Mapping from remittance ID to Remittance struct
    mapping(uint256 => Remittance) public remittances;
    
    // Counter for remittance IDs
    uint256 public remittanceCounter;
    
    // Mapping of approved liquidity providers
    mapping(address => bool) public approvedProviders;
    
    // Contract owner
    address public owner;

    // Platform fee in basis points (e.g., 30 = 0.30%)
    // Covers estimated gas costs for on-chain fund transfers
    uint256 public platformFeeBps;

    // Accumulated fees available for withdrawal by owner
    uint256 public accumulatedFees;

    // Stablecoin address used for fee tracking
    address public feeToken;
    
    // Events
    event RemittanceCreated(
        uint256 indexed remittanceId,
        address indexed sender,
        address indexed liquidityProvider,
        uint256 amount,
        uint256 fee,
        string recipientPhone,
        string recipientCountry
    );
    
    event RemittanceCompleted(
        uint256 indexed remittanceId,
        address indexed liquidityProvider
    );
    
    event RemittanceCancelled(
        uint256 indexed remittanceId
    );
    
    event ProviderApproved(address indexed provider);
    event ProviderRevoked(address indexed provider);
    event PlatformFeeUpdated(uint256 oldFeeBps, uint256 newFeeBps);
    event FeesWithdrawn(address indexed to, uint256 amount);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }
    
    modifier onlyApprovedProvider() {
        require(approvedProviders[msg.sender], "Not an approved provider");
        _;
    }
    
    /**
     * @param _platformFeeBps Fee in basis points (30 = 0.30%, covers gas costs)
     */
    constructor(uint256 _platformFeeBps) {
        require(_platformFeeBps <= 100, "Fee cannot exceed 1%");
        owner = msg.sender;
        platformFeeBps = _platformFeeBps;
    }
    
    /**
     * @notice Create a new remittance
     * @param _liquidityProvider Address of the liquidity provider who will fulfill this
     * @param _stablecoin Address of the stablecoin contract (e.g., USDC)
     * @param _amount Amount of stablecoin to send
     * @param _recipientPhone Recipient's phone number
     * @param _recipientCountry Recipient's country code
     * @param _mobileMoneyProvider Mobile money provider (e.g., "Orange Money")
     */
    function createRemittance(
        address _liquidityProvider,
        address _stablecoin,
        uint256 _amount,
        string memory _recipientPhone,
        string memory _recipientCountry,
        string memory _mobileMoneyProvider
    ) external nonReentrant returns (uint256) {
        require(_amount > 0, "Amount must be greater than 0");
        require(_liquidityProvider != address(0), "Invalid provider address");
        require(approvedProviders[_liquidityProvider], "Provider not approved");
        
        // Calculate platform fee (covers gas costs)
        uint256 fee = (_amount * platformFeeBps) / 10000;
        uint256 netAmount = _amount - fee;

        // Transfer total amount from sender to this contract
        IERC20 stablecoin = IERC20(_stablecoin);
        require(
            stablecoin.transferFrom(msg.sender, address(this), _amount),
            "Transfer failed"
        );

        // Track accumulated fees
        accumulatedFees += fee;
        if (feeToken == address(0)) {
            feeToken = _stablecoin;
        }
        
        // Create remittance record
        uint256 remittanceId = remittanceCounter++;
        
        remittances[remittanceId] = Remittance({
            sender: msg.sender,
            liquidityProvider: _liquidityProvider,
            stablecoin: _stablecoin,
            amount: netAmount,
            fee: fee,
            recipientPhone: _recipientPhone,
            recipientCountry: _recipientCountry,
            mobileMoneyProvider: _mobileMoneyProvider,
            completed: false,
            cancelled: false,
            createdAt: block.timestamp
        });
        
        emit RemittanceCreated(
            remittanceId,
            msg.sender,
            _liquidityProvider,
            netAmount,
            fee,
            _recipientPhone,
            _recipientCountry
        );
        
        return remittanceId;
    }
    
    /**
     * @notice Complete a remittance (called by liquidity provider after mobile money payout)
     * @param _remittanceId ID of the remittance to complete
     */
    function completeRemittance(uint256 _remittanceId) external nonReentrant onlyApprovedProvider {
        Remittance storage remittance = remittances[_remittanceId];
        
        require(!remittance.completed, "Already completed");
        require(!remittance.cancelled, "Remittance was cancelled");
        require(
            msg.sender == remittance.liquidityProvider,
            "Only assigned provider can complete"
        );
        
        // Mark as completed
        remittance.completed = true;
        
        // Transfer stablecoin to liquidity provider
        IERC20 stablecoin = IERC20(remittance.stablecoin);
        require(
            stablecoin.transfer(remittance.liquidityProvider, remittance.amount),
            "Transfer failed"
        );
        
        emit RemittanceCompleted(_remittanceId, msg.sender);
    }
    
    /**
     * @notice Cancel a remittance and refund sender (only if not completed)
     * @param _remittanceId ID of the remittance to cancel
     */
    function cancelRemittance(uint256 _remittanceId) external nonReentrant {
        Remittance storage remittance = remittances[_remittanceId];
        
        require(msg.sender == remittance.sender, "Only sender can cancel");
        require(!remittance.completed, "Already completed");
        require(!remittance.cancelled, "Already cancelled");
        
        // Optional: Add time lock so sender can only cancel after X hours
        // require(block.timestamp > remittance.createdAt + 1 hours, "Too early to cancel");
        
        // Mark as cancelled
        remittance.cancelled = true;

        // Refund sender the full amount (net + fee)
        uint256 refundAmount = remittance.amount + remittance.fee;
        accumulatedFees -= remittance.fee;
        
        IERC20 stablecoin = IERC20(remittance.stablecoin);
        require(
            stablecoin.transfer(remittance.sender, refundAmount),
            "Refund failed"
        );
        
        emit RemittanceCancelled(_remittanceId);
    }
    
    /**
     * @notice Approve a liquidity provider (owner only)
     * @param _provider Address to approve
     */
    function approveProvider(address _provider) external onlyOwner {
        approvedProviders[_provider] = true;
        emit ProviderApproved(_provider);
    }
    
    /**
     * @notice Revoke a liquidity provider (owner only)
     * @param _provider Address to revoke
     */
    function revokeProvider(address _provider) external onlyOwner {
        approvedProviders[_provider] = false;
        emit ProviderRevoked(_provider);
    }
    
    /**
     * @notice Update the platform fee (owner only)
     * @param _newFeeBps New fee in basis points
     */
    function updatePlatformFee(uint256 _newFeeBps) external onlyOwner {
        require(_newFeeBps <= 100, "Fee cannot exceed 1%");
        uint256 oldFee = platformFeeBps;
        platformFeeBps = _newFeeBps;
        emit PlatformFeeUpdated(oldFee, _newFeeBps);
    }

    /**
     * @notice Withdraw accumulated platform fees (owner only)
     */
    function withdrawFees() external onlyOwner nonReentrant {
        require(accumulatedFees > 0, "No fees to withdraw");
        require(feeToken != address(0), "No fee token set");

        uint256 amount = accumulatedFees;
        accumulatedFees = 0;

        IERC20 stablecoin = IERC20(feeToken);
        require(stablecoin.transfer(owner, amount), "Fee withdrawal failed");

        emit FeesWithdrawn(owner, amount);
    }

    /**
     * @notice Get remittance details
     * @param _remittanceId ID of the remittance
     */
    function getRemittance(uint256 _remittanceId) external view returns (Remittance memory) {
        return remittances[_remittanceId];
    }
}