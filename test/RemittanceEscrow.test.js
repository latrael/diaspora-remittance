const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RemittanceEscrow", function () {
  let escrow;
  let mockUSDC;
  let owner;
  let provider;
  let sender;
  let other;

  const PLATFORM_FEE_BPS = 30; // 0.30%
  const USDC_DECIMALS = 6;
  const MINT_AMOUNT = ethers.parseUnits("10000", USDC_DECIMALS); // 10,000 USDC
  const SEND_AMOUNT = ethers.parseUnits("100", USDC_DECIMALS);   // 100 USDC

  beforeEach(async function () {
    [owner, provider, sender, other] = await ethers.getSigners();

    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();

    // Deploy RemittanceEscrow
    const RemittanceEscrow = await ethers.getContractFactory("RemittanceEscrow");
    escrow = await RemittanceEscrow.deploy(PLATFORM_FEE_BPS);
    await escrow.waitForDeployment();

    // Mint USDC to sender
    await mockUSDC.mint(sender.address, MINT_AMOUNT);

    // Approve provider
    await escrow.approveProvider(provider.address);

    // Sender approves escrow to spend USDC
    await mockUSDC.connect(sender).approve(await escrow.getAddress(), ethers.MaxUint256);
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await escrow.owner()).to.equal(owner.address);
    });

    it("Should set the platform fee", async function () {
      expect(await escrow.platformFeeBps()).to.equal(PLATFORM_FEE_BPS);
    });

    it("Should start with counter at 0", async function () {
      expect(await escrow.remittanceCounter()).to.equal(0);
    });

    it("Should reject fee above 1%", async function () {
      const RemittanceEscrow = await ethers.getContractFactory("RemittanceEscrow");
      await expect(RemittanceEscrow.deploy(101)).to.be.revertedWith("Fee cannot exceed 1%");
    });
  });

  describe("Provider Management", function () {
    it("Should approve a provider", async function () {
      expect(await escrow.approvedProviders(provider.address)).to.equal(true);
    });

    it("Should revoke a provider", async function () {
      await escrow.revokeProvider(provider.address);
      expect(await escrow.approvedProviders(provider.address)).to.equal(false);
    });

    it("Should reject non-owner approving providers", async function () {
      await expect(
        escrow.connect(sender).approveProvider(other.address)
      ).to.be.revertedWith("Only owner can call this");
    });
  });

  describe("MockUSDC", function () {
    it("Should have 6 decimals", async function () {
      expect(await mockUSDC.decimals()).to.equal(6);
    });

    it("Should mint tokens via faucet", async function () {
      const amount = ethers.parseUnits("500", USDC_DECIMALS);
      await mockUSDC.connect(other).faucet(amount);
      expect(await mockUSDC.balanceOf(other.address)).to.equal(amount);
    });
  });

  describe("Create Remittance", function () {
    it("Should create a remittance and deduct fee", async function () {
      const usdcAddr = await mockUSDC.getAddress();
      const tx = await escrow.connect(sender).createRemittance(
        provider.address,
        usdcAddr,
        SEND_AMOUNT,
        "+212612345678",
        "MA",
        "Orange Money"
      );

      const expectedFee = (SEND_AMOUNT * BigInt(PLATFORM_FEE_BPS)) / 10000n;
      const expectedNet = SEND_AMOUNT - expectedFee;

      // Check the event
      await expect(tx)
        .to.emit(escrow, "RemittanceCreated")
        .withArgs(0, sender.address, provider.address, expectedNet, expectedFee, "+212612345678", "MA");

      // Check stored remittance
      const rem = await escrow.getRemittance(0);
      expect(rem.sender).to.equal(sender.address);
      expect(rem.amount).to.equal(expectedNet);
      expect(rem.fee).to.equal(expectedFee);
      expect(rem.completed).to.equal(false);
      expect(rem.recipientPhone).to.equal("+212612345678");
      expect(rem.mobileMoneyProvider).to.equal("Orange Money");

      // Check contract balance
      expect(await mockUSDC.balanceOf(await escrow.getAddress())).to.equal(SEND_AMOUNT);

      // Check accumulated fees
      expect(await escrow.accumulatedFees()).to.equal(expectedFee);
    });

    it("Should reject zero amount", async function () {
      await expect(
        escrow.connect(sender).createRemittance(
          provider.address, await mockUSDC.getAddress(), 0, "+212612345678", "MA", "Orange Money"
        )
      ).to.be.revertedWith("Amount must be greater than 0");
    });

    it("Should reject unapproved provider", async function () {
      await expect(
        escrow.connect(sender).createRemittance(
          other.address, await mockUSDC.getAddress(), SEND_AMOUNT, "+212612345678", "MA", "Orange Money"
        )
      ).to.be.revertedWith("Provider not approved");
    });
  });

  describe("Complete Remittance", function () {
    beforeEach(async function () {
      await escrow.connect(sender).createRemittance(
        provider.address,
        await mockUSDC.getAddress(),
        SEND_AMOUNT,
        "+212612345678",
        "MA",
        "Orange Money"
      );
    });

    it("Should complete and pay LP the net amount", async function () {
      const expectedFee = (SEND_AMOUNT * BigInt(PLATFORM_FEE_BPS)) / 10000n;
      const expectedNet = SEND_AMOUNT - expectedFee;

      const providerBalBefore = await mockUSDC.balanceOf(provider.address);
      await escrow.connect(provider).completeRemittance(0);
      const providerBalAfter = await mockUSDC.balanceOf(provider.address);

      expect(providerBalAfter - providerBalBefore).to.equal(expectedNet);

      const rem = await escrow.getRemittance(0);
      expect(rem.completed).to.equal(true);
    });

    it("Should reject completion by wrong provider", async function () {
      await escrow.approveProvider(other.address);
      await expect(
        escrow.connect(other).completeRemittance(0)
      ).to.be.revertedWith("Only assigned provider can complete");
    });

    it("Should reject double completion", async function () {
      await escrow.connect(provider).completeRemittance(0);
      await expect(
        escrow.connect(provider).completeRemittance(0)
      ).to.be.revertedWith("Already completed");
    });
  });

  describe("Cancel Remittance", function () {
    beforeEach(async function () {
      await escrow.connect(sender).createRemittance(
        provider.address,
        await mockUSDC.getAddress(),
        SEND_AMOUNT,
        "+212612345678",
        "MA",
        "Orange Money"
      );
    });

    it("Should refund full amount (net + fee) on cancel", async function () {
      const senderBalBefore = await mockUSDC.balanceOf(sender.address);
      await escrow.connect(sender).cancelRemittance(0);
      const senderBalAfter = await mockUSDC.balanceOf(sender.address);

      // Sender should get back the full amount including fee
      expect(senderBalAfter - senderBalBefore).to.equal(SEND_AMOUNT);

      // Accumulated fees should be back to 0
      expect(await escrow.accumulatedFees()).to.equal(0);
    });

    it("Should reject cancel by non-sender", async function () {
      await expect(
        escrow.connect(provider).cancelRemittance(0)
      ).to.be.revertedWith("Only sender can cancel");
    });
  });

  describe("Platform Fees", function () {
    it("Should allow owner to update fee", async function () {
      await escrow.updatePlatformFee(50);
      expect(await escrow.platformFeeBps()).to.equal(50);
    });

    it("Should reject fee update above 1%", async function () {
      await expect(escrow.updatePlatformFee(101)).to.be.revertedWith("Fee cannot exceed 1%");
    });

    it("Should allow owner to withdraw accumulated fees", async function () {
      // Create a remittance to accumulate fees
      await escrow.connect(sender).createRemittance(
        provider.address,
        await mockUSDC.getAddress(),
        SEND_AMOUNT,
        "+212612345678",
        "MA",
        "Orange Money"
      );

      const expectedFee = (SEND_AMOUNT * BigInt(PLATFORM_FEE_BPS)) / 10000n;
      const ownerBalBefore = await mockUSDC.balanceOf(owner.address);

      // Complete the remittance first so LP gets their share
      await escrow.connect(provider).completeRemittance(0);

      // Withdraw fees
      await escrow.withdrawFees();
      const ownerBalAfter = await mockUSDC.balanceOf(owner.address);

      expect(ownerBalAfter - ownerBalBefore).to.equal(expectedFee);
      expect(await escrow.accumulatedFees()).to.equal(0);
    });

    it("Should reject fee withdrawal when no fees", async function () {
      await expect(escrow.withdrawFees()).to.be.revertedWith("No fees to withdraw");
    });
  });
});