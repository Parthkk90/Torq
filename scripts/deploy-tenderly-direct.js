const { ethers } = require("ethers");
const fs = require("fs");

// Import compiled contract artifacts
const WildfireInsuranceArtifact = require("../artifacts/contracts/WildfireInsurance.sol/WildfireInsurance.json");
const SatelliteOracleArtifact = require("../artifacts/contracts/SatelliteOracle.sol/SatelliteOracle.json");

async function main() {
  console.log("🚀 === Deploying to Tenderly Virtual TestNet ===\n");

  // Tenderly RPC URL
  const RPC_URL = "https://virtual.mainnet.eu.rpc.tenderly.co/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b";
  
  // Create provider
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  
  // You need to provide a private key with funds
  // For now, using Hardhat's default account #0
  const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  
  console.log("📡 RPC URL:", RPC_URL);
  console.log("👤 Deployer:", wallet.address);
  
  try {
    const balance = await provider.getBalance(wallet.address);
    console.log("💰 Balance:", ethers.formatEther(balance), "ETH\n");
    
    if (balance === 0n) {
      console.error("❌ Deployer has no balance. Please fund the account first.");
      console.log("   Account to fund:", wallet.address);
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Error connecting to Tenderly:", error.message);
    process.exit(1);
  }

  // Configuration
  const dataDeliverer = wallet.address;
  const treasury = wallet.address;
  const minPremium = ethers.parseEther("0.01");
  const coverageMultiplier = 100;

  console.log("⚙️  Configuration:");
  console.log("   Data Deliverer:", dataDeliverer);
  console.log("   Treasury:", treasury);
  console.log("   Min Premium:", ethers.formatEther(minPremium), "ETH");
  console.log("   Coverage Multiplier:", coverageMultiplier);
  console.log("");

  try {
    // Deploy SatelliteOracle
    console.log("1️⃣  Deploying SatelliteOracle...");
    const OracleFactory = new ethers.ContractFactory(
      SatelliteOracleArtifact.abi,
      SatelliteOracleArtifact.bytecode,
      wallet
    );
    const oracle = await OracleFactory.deploy(dataDeliverer);
    await oracle.waitForDeployment();
    const oracleAddress = await oracle.getAddress();
    console.log("   ✅ SatelliteOracle deployed:", oracleAddress);

    // Deploy WildfireInsurance
    console.log("\n2️⃣  Deploying WildfireInsurance...");
    const InsuranceFactory = new ethers.ContractFactory(
      WildfireInsuranceArtifact.abi,
      WildfireInsuranceArtifact.bytecode,
      wallet
    );
    const insurance = await InsuranceFactory.deploy(
      oracleAddress,
      treasury,
      minPremium,
      coverageMultiplier
    );
    await insurance.waitForDeployment();
    const insuranceAddress = await insurance.getAddress();
    console.log("   ✅ WildfireInsurance deployed:", insuranceAddress);

    // Fund insurance contract
    console.log("\n3️⃣  Funding insurance contract...");
    const fundTx = await wallet.sendTransaction({
      to: insuranceAddress,
      value: ethers.parseEther("10.0"),
    });
    await fundTx.wait();
    console.log("   ✅ Insurance funded with 10 ETH");

    // Save deployment info
    const deploymentInfo = {
      network: "tenderly",
      timestamp: new Date().toISOString(),
      contracts: {
        SatelliteOracle: oracleAddress,
        WildfireInsurance: insuranceAddress,
      },
      config: {
        dataDeliverer,
        treasury,
        minPremium: minPremium.toString(),
        coverageMultiplier: coverageMultiplier.toString(),
      },
    };

    fs.writeFileSync(
      "./deployments.json",
      JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("\n✅ === Deployment Complete ===");
    console.log("SatelliteOracle:", oracleAddress);
    console.log("WildfireInsurance:", insuranceAddress);
    console.log("\n📄 Deployment info saved to deployments.json");
    console.log("\n🎯 Next: Update frontend/app.js with these addresses");
    
  } catch (error) {
    console.error("\n❌ Deployment failed:", error.message);
    if (error.receipt) {
      console.error("Transaction receipt:", error.receipt);
    }
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
