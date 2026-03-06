const hre = require("hardhat");

async function main() {
  console.log("=== Deploying Satellite Oracle Network ===\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // Configuration
  const dataDeliverer = process.env.DATA_DELIVERER_ADDRESS || deployer.address;
  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const minPremium = process.env.MIN_PREMIUM || hre.ethers.parseEther("0.01");
  const coverageMultiplier = process.env.COVERAGE_MULTIPLIER || 100;

  console.log("\nConfiguration:");
  console.log("- Data Deliverer:", dataDeliverer);
  console.log("- Treasury:", treasury);
  console.log("- Min Premium:", minPremium.toString(), "wei");
  console.log("- Coverage Multiplier:", coverageMultiplier);

  // Deploy SatelliteOracle
  console.log("\n1. Deploying SatelliteOracle...");
  const SatelliteOracle = await hre.ethers.getContractFactory("SatelliteOracle");
  const oracle = await SatelliteOracle.deploy(dataDeliverer);
  await oracle.waitForDeployment();
  const oracleAddress = await oracle.getAddress();
  console.log("   SatelliteOracle deployed to:", oracleAddress);

  // Deploy WildfireInsurance
  console.log("\n2. Deploying WildfireInsurance...");
  const WildfireInsurance = await hre.ethers.getContractFactory("WildfireInsurance");
  const insurance = await WildfireInsurance.deploy(
    oracleAddress,
    treasury,
    minPremium,
    coverageMultiplier
  );
  await insurance.waitForDeployment();
  const insuranceAddress = await insurance.getAddress();
  console.log("   WildfireInsurance deployed to:", insuranceAddress);

  // Fund insurance contract
  console.log("\n3. Funding insurance contract...");
  const fundTx = await deployer.sendTransaction({
    to: insuranceAddress,
    value: hre.ethers.parseEther("1.0"),
  });
  await fundTx.wait();
  console.log("   Insurance contract funded with 1 ETH");

  // Print deployment summary
  console.log("\n=== Deployment Summary ===");
  console.log("SatelliteOracle:", oracleAddress);
  console.log("WildfireInsurance:", insuranceAddress);
  console.log("Data Deliverer:", dataDeliverer);
  console.log("Treasury:", treasury);

  // Save deployment addresses
  const fs = require("fs");
  const deploymentInfo = {
    network: hre.network.name,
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
  console.log("\nDeployment info saved to deployments.json");

  console.log("\n=== Next Steps ===");
  console.log("1. View contracts in Tenderly Explorer");
  console.log("2. Run simulation script: npm run simulate");
  console.log("3. Configure CRE workflow with these addresses");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
