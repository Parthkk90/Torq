const { ethers } = require("ethers");

async function main() {
  console.log("🔍 === Checking Hardhat Node Status ===\n");

  const RPC_URL = "http://127.0.0.1:8545";
  
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    
    // Try to get block number
    const blockNumber = await provider.getBlockNumber();
    console.log("✅ Hardhat node is RUNNING");
    console.log("📊 Current block number:", blockNumber);
    
    // Get network info
    const network = await provider.getNetwork();
    console.log("🌐 Chain ID:", network.chainId.toString());
    
    // Check if contracts are deployed
    const deploymentInfo = require("../deployments.json");
    
    console.log("\n📝 Checking deployed contracts...");
    
    const insuranceCode = await provider.getCode(deploymentInfo.contracts.WildfireInsurance);
    const oracleCode = await provider.getCode(deploymentInfo.contracts.SatelliteOracle);
    
    if (insuranceCode !== '0x') {
      console.log("✅ WildfireInsurance contract found");
      console.log("   Address:", deploymentInfo.contracts.WildfireInsurance);
    } else {
      console.log("❌ WildfireInsurance contract NOT found");
      console.log("   Run: npx hardhat run scripts/deploy.js --network localhost");
    }
    
    if (oracleCode !== '0x') {
      console.log("✅ SatelliteOracle contract found");
      console.log("   Address:", deploymentInfo.contracts.SatelliteOracle);
    } else {
      console.log("❌ SatelliteOracle contract NOT found");
      console.log("   Run: npx hardhat run scripts/deploy.js --network localhost");
    }
    
    console.log("\n🎯 Frontend Status:");
    console.log("   Expected Chain ID: 31337");
    console.log("   MetaMask should be on: Hardhat Local");
    console.log("   RPC URL: http://127.0.0.1:8545");
    
    console.log("\n✅ Everything looks good!");
    
  } catch (error) {
    console.error("\n❌ Hardhat node is NOT running or not accessible");
    console.error("Error:", error.message);
    console.log("\n💡 To start Hardhat node:");
    console.log("   npx hardhat node");
    console.log("\n   Keep the terminal window open!");
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
