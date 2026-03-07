const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔍 === Checking Contract State ===\n");

  // Connect to localhost network
  const provider = new hre.ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const [deployer] = await hre.ethers.getSigners();
  
  // Load deployment addresses
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("./deployments.json", "utf8"));
  } catch (e) {
    console.error("❌ Error: deployments.json not found.");
    process.exit(1);
  }

  console.log("Connected as:", deployer.address);

  // Get contract instances
  const insurance = await hre.ethers.getContractAt(
    "WildfireInsurance",
    deploymentInfo.contracts.WildfireInsurance
  );

  const oracle = await hre.ethers.getContractAt(
    "SatelliteOracle",
    deploymentInfo.contracts.SatelliteOracle
  );

  console.log("\n📊 Contract Information:");
  console.log("Insurance Address:", await insurance.getAddress());
  console.log("Oracle Address:", await oracle.getAddress());

  // Check contract state
  try {
    const owner = await insurance.owner();
    console.log("\n✅ Owner:", owner);

    const minPremium = await insurance.minPremium();
    console.log("✅ Min Premium:", hre.ethers.formatEther(minPremium), "ETH");

    const coverageMultiplier = await insurance.coverageMultiplier();
    console.log("✅ Coverage Multiplier:", coverageMultiplier.toString());

    const treasury = await insurance.treasury();
    console.log("✅ Treasury:", treasury);

    const oracleAddress = await insurance.oracle();
    console.log("✅ Oracle (from insurance):", oracleAddress);

    const contractBalance = await hre.ethers.provider.getBalance(await insurance.getAddress());
    console.log("✅ Contract Balance:", hre.ethers.formatEther(contractBalance), "ETH");

    // Check oracle data deliverer
    const dataDeliverer = await oracle.dataDeliverer();
    console.log("\n✅ Oracle Data Deliverer:", dataDeliverer);

  } catch (error) {
    console.error("\n❌ Error reading contract state:", error.message);
    return;
  }

  // Try to estimate gas for creating a policy
  console.log("\n🧪 Testing Policy Creation (estimate gas)...");
  try {
    const coveredArea = {
      minLat: 38000000,
      maxLat: 39000000,
      minLon: -122000000,
      maxLon: -121000000,
    };

    const duration = 90 * 24 * 60 * 60; // 90 days
    const threshold = 50;
    const premium = hre.ethers.parseEther("0.05");

    const gasEstimate = await insurance.createPolicy.estimateGas(
      coveredArea,
      duration,
      threshold,
      { value: premium }
    );

    console.log("✅ Gas Estimate:", gasEstimate.toString());
    console.log("✅ Contract appears functional!");

  } catch (error) {
    console.error("❌ Gas Estimation Failed:", error.message);
    
    if (error.message.includes("revert")) {
      console.error("\n🔍 Contract is reverting. Possible reasons:");
      console.error("   - Oracle address might be incorrect");
      console.error("   - Contract might need redeployment");
      console.error("   - Parameters don't meet requirements");
    }
  }

  console.log("\n✅ Contract check complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
