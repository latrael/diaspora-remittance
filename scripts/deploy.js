const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH");
  console.log("Network:", hre.network.name);
  console.log("---");

  // 1. Deploy MockUSDC
  console.log("Deploying MockUSDC...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.waitForDeployment();
  const usdcAddress = await mockUSDC.getAddress();
  console.log("MockUSDC deployed to:", usdcAddress);

  // 2. Deploy RemittanceEscrow with 30 bps (0.30%) platform fee
  const PLATFORM_FEE_BPS = 30; // 0.30% — covers gas costs only
  console.log(`Deploying RemittanceEscrow with ${PLATFORM_FEE_BPS} bps fee...`);
  const RemittanceEscrow = await hre.ethers.getContractFactory("RemittanceEscrow");
  const escrow = await RemittanceEscrow.deploy(PLATFORM_FEE_BPS);
  await escrow.waitForDeployment();
  const escrowAddress = await escrow.getAddress();
  console.log("RemittanceEscrow deployed to:", escrowAddress);

  // 3. Approve demo LP if address is provided
  const demoLPAddress = process.env.DEMO_LP_ADDRESS;
  if (demoLPAddress && demoLPAddress !== "") {
    console.log("Approving demo LP:", demoLPAddress);
    const tx = await escrow.approveProvider(demoLPAddress);
    await tx.wait();
    console.log("Demo LP approved ✓");
  }

  // 4. Mint some mock USDC to deployer for testing
  const mintAmount = hre.ethers.parseUnits("10000", 6); // 10,000 USDC
  console.log("Minting 10,000 MockUSDC to deployer...");
  const mintTx = await mockUSDC.mint(deployer.address, mintAmount);
  await mintTx.wait();
  console.log("Minted ✓");

  // Summary
  console.log("\n========================================");
  console.log("  DEPLOYMENT SUMMARY");
  console.log("========================================");
  console.log(`  Network:           ${hre.network.name}`);
  console.log(`  MockUSDC:          ${usdcAddress}`);
  console.log(`  RemittanceEscrow:  ${escrowAddress}`);
  console.log(`  Platform Fee:      ${PLATFORM_FEE_BPS} bps (${PLATFORM_FEE_BPS / 100}%)`);
  console.log(`  Deployer:          ${deployer.address}`);
  if (demoLPAddress) {
    console.log(`  Demo LP:           ${demoLPAddress}`);
  }
  console.log("========================================");
  console.log("\nUpdate your frontend/.env.local:");
  console.log(`  NEXT_PUBLIC_ESCROW_ADDRESS=${escrowAddress}`);
  console.log(`  NEXT_PUBLIC_MOCK_USDC_ADDRESS=${usdcAddress}`);
  console.log("========================================\n");

  // Verify contracts if not on localhost
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("Waiting 30s for block explorer to index...");
    await new Promise((r) => setTimeout(r, 30000));

    try {
      console.log("Verifying MockUSDC...");
      await hre.run("verify:verify", {
        address: usdcAddress,
        constructorArguments: [],
      });
      console.log("MockUSDC verified ✓");
    } catch (e) {
      console.log("MockUSDC verification failed:", e.message);
    }

    try {
      console.log("Verifying RemittanceEscrow...");
      await hre.run("verify:verify", {
        address: escrowAddress,
        constructorArguments: [PLATFORM_FEE_BPS],
      });
      console.log("RemittanceEscrow verified ✓");
    } catch (e) {
      console.log("RemittanceEscrow verification failed:", e.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });