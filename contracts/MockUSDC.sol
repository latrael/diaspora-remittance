// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @notice Mock USDC token for testnet/demo purposes
 * @dev Anyone can mint tokens — this is NOT for production use.
 *      Deployed on Base Sepolia because the official Circle USDC faucet
 *      does not reliably provide testnet USDC on Base Sepolia.
 *      In production, this contract would be replaced with the real USDC address.
 */
contract MockUSDC is ERC20 {
    uint8 private constant DECIMALS = 6; // USDC uses 6 decimals

    constructor() ERC20("USD Coin (Mock)", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    /**
     * @notice Mint mock USDC to any address (public faucet for testing)
     * @param to Address to receive tokens
     * @param amount Amount in USDC units (6 decimals, e.g., 1000e6 = 1000 USDC)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /**
     * @notice Convenience: mint to caller
     * @param amount Amount to mint
     */
    function faucet(uint256 amount) external {
        _mint(msg.sender, amount);
    }
}
