const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("=== Simulating Satellite Oracle Workflow ===\n");

  // Load deployment addresses
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("./deployments.json", "utf8"));
  } catch (e) {
    console.error("Error: deployments.json not found. Run deploy script first.");
    process.exit(1);
  }

  const [deployer, user] = await hre.ethers.getSigners();
  const userSigner = user || deployer;

  console.log("Data Deliverer (deployer):", deployer.address);
  console.log("User:", userSigner.address);

  // Get contract instances
  const oracle = await hre.ethers.getContractAt(
    "SatelliteOracle",
    deploymentInfo.contracts.SatelliteOracle
  );
  const insurance = await hre.ethers.getContractAt(
    "WildfireInsurance",
    deploymentInfo.contracts.WildfireInsurance
  );

  console.log("\nOracle:", await oracle.getAddress());
  console.log("Insurance:", await insurance.getAddress());

  // Step 1: Create an insurance policy
  console.log("\n--- Step 1: Creating Insurance Policy ---");
  
  // Northern California coverage area
  const coveredArea = {
    minLat: 38000000,   // 38° N
    maxLat: 39000000,   // 39° N
    minLon: -122000000, // 122° W
    maxLon: -121000000, // 121° W
  };

  const premium = hre.ethers.parseEther("0.05");
  const duration = 30 * 24 * 60 * 60; // 30 days in seconds
  const confidenceThreshold = 70;

  const createTx = await insurance.connect(userSigner).createPolicy(
    coveredArea,
    duration,
    confidenceThreshold,
    { value: premium }
  );
  const createReceipt = await createTx.wait();
  
  // Get policy ID from event
  const policyEvent = createReceipt.logs.find(
    (log) => log.fragment && log.fragment.name === "PolicyCreated"
  );
  const policyId = policyEvent?.args?.[0] || 1n;
  
  console.log("Policy created with ID:", policyId.toString());
  console.log("Premium paid:", hre.ethers.formatEther(premium), "ETH");
  console.log("Coverage amount:", hre.ethers.formatEther(premium * 100n), "ETH");

  // Get policy details
  const policy = await insurance.getPolicy(policyId);
  console.log("\nPolicy Details:");
  console.log("- Policyholder:", policy.policyholder);
  console.log("- Status:", ["Active", "ClaimPending", "ClaimApproved", "ClaimPaid", "Expired", "Cancelled"][Number(policy.status)]);
  console.log("- Covered Area: Lat", policy.coveredArea.minLat.toString(), "to", policy.coveredArea.maxLat.toString());

  // Step 2: Simulate satellite detecting a fire
  console.log("\n--- Step 2: Simulating Fire Detection (NASA FIRMS Data) ---");

  // Simulate fire data from NASA FIRMS - California wildfire
  const fireData = [
    {
      latitude: 38500000n,       // 38.5° N
      longitude: -121500000n,    // 121.5° W
      brightness: 35000n,        // 350.00 K
      confidence: 95n,           // 95% confidence - high
      frp: 1250n,                // 12.5 MW fire radiative power
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
    {
      latitude: 38520000n,       // 38.52° N
      longitude: -121480000n,    // 121.48° W
      brightness: 33000n,        // 330.00 K
      confidence: 78n,           // 78% confidence - medium
      frp: 850n,                 // 8.5 MW
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
  ];

  console.log("Pushing fire detection data to oracle...");
  console.log("Fire 1: Lat", fireData[0].latitude.toString(), "Lon", fireData[0].longitude.toString(), "Confidence:", fireData[0].confidence.toString() + "%");
  console.log("Fire 2: Lat", fireData[1].latitude.toString(), "Lon", fireData[1].longitude.toString(), "Confidence:", fireData[1].confidence.toString() + "%");

  const pushTx = await oracle.connect(deployer).pushWildfireData(fireData);
  await pushTx.wait();
  console.log("Fire data pushed successfully!");

  // Check oracle state
  const totalFires = await oracle.getTotalFireDetections();
  console.log("Total fire detections in oracle:", totalFires.toString());

  // Check for active fires in the insured area
  const [hasActiveFire, fireCount] = await oracle.checkActiveFire(coveredArea, 70);
  console.log("Active fires in insured area:", hasActiveFire);
  console.log("Fire count:", fireCount.toString());

  // Step 3: Auto-process the claim
  console.log("\n--- Step 3: Processing Insurance Claim ---");

  const userBalanceBefore = await hre.ethers.provider.getBalance(userSigner.address);
  console.log("User balance before claim:", hre.ethers.formatEther(userBalanceBefore), "ETH");

  console.log("Auto-processing claim based on oracle data...");
  const processTx = await insurance.autoProcessClaim(policyId);
  await processTx.wait();

  // Check updated policy status
  const updatedPolicy = await insurance.getPolicy(policyId);
  const statusNames = ["Active", "ClaimPending", "ClaimApproved", "ClaimPaid", "Expired", "Cancelled"];
  console.log("Policy status after processing:", statusNames[Number(updatedPolicy.status)]);

  const userBalanceAfter = await hre.ethers.provider.getBalance(userSigner.address);
  console.log("User balance after claim:", hre.ethers.formatEther(userBalanceAfter), "ETH");

  if (updatedPolicy.status === 3n) { // ClaimPaid
    console.log("\n✅ CLAIM PAID SUCCESSFULLY!");
    console.log("Payout amount:", hre.ethers.formatEther(updatedPolicy.coverageAmount), "ETH");
  } else {
    console.log("\n⚠️ Claim was not triggered");
  }

  // Step 4: Get contract statistics
  console.log("\n--- Step 4: Contract Statistics ---");
  const [totalPolicies, premiums, claims, balance] = await insurance.getStats();
  console.log("Total Policies:", totalPolicies.toString());
  console.log("Total Premiums:", hre.ethers.formatEther(premiums), "ETH");
  console.log("Total Claims Paid:", hre.ethers.formatEther(claims), "ETH");
  console.log("Contract Balance:", hre.ethers.formatEther(balance), "ETH");

  console.log("\n=== Simulation Complete ===");
  console.log("View all transactions in Tenderly Explorer!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
