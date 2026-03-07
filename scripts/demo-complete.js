const hre = require("hardhat");
const fs = require("fs");

/**
 * Complete End-to-End Demo Script
 * This demonstrates the full insurance workflow:
 * 1. Create policy
 * 2. Simulate NASA fire detection
 * 3. Auto-process claim
 * 4. Show payout
 */
async function main() {
  console.log("\n" + "=".repeat(70));
  console.log("🛰️  COMPLETE WILDFIRE INSURANCE DEMO - SCENE 5");
  console.log("=".repeat(70) + "\n");

  // Load deployment addresses
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("./deployments.json", "utf8"));
  } catch (e) {
    console.error("❌ Error: deployments.json not found. Run deploy script first.");
    process.exit(1);
  }

  const [deployer, user] = await hre.ethers.getSigners();
  const userSigner = user || deployer;

  console.log("👤 User (Farmer):", userSigner.address);
  console.log("📡 Data Deliverer:", deployer.address);
  console.log("");

  // Get contract instances
  const oracle = await hre.ethers.getContractAt(
    "SatelliteOracle",
    deploymentInfo.contracts.SatelliteOracle
  );
  const insurance = await hre.ethers.getContractAt(
    "WildfireInsurance",
    deploymentInfo.contracts.WildfireInsurance
  );

  console.log("🔗 Oracle Contract:", await oracle.getAddress());
  console.log("🔗 Insurance Contract:", await insurance.getAddress());
  console.log("");

  // ========================================================================
  // STEP 1: Create Insurance Policy (matching frontend)
  // ========================================================================
  console.log("─".repeat(70));
  console.log("📋 STEP 1: Creating Insurance Policy");
  console.log("─".repeat(70) + "\n");
  
  console.log("👨‍🌾 Farmer's Property: My California Farm");
  console.log("📍 Coverage Area:");
  console.log("   North: 39.00°N");
  console.log("   South: 38.00°N");
  console.log("   West: 122.00°W");
  console.log("   East: 121.00°W");
  console.log("");

  const coveredArea = {
    minLat: 38000000,   // 38° N
    maxLat: 39000000,   // 39° N
    minLon: -122000000, // 122° W
    maxLon: -121000000, // 121° W
  };

  const premium = hre.ethers.parseEther("0.05");
  const duration = 90 * 24 * 60 * 60; // 90 days in seconds
  const confidenceThreshold = 50; // 50% confidence

  console.log("💰 Premium: 0.05 ETH");
  console.log("🛡️  Coverage: 5.0 ETH (100x multiplier)");
  console.log("⏱️  Duration: 90 days");
  console.log("🎯 Fire Threshold: 50% confidence\n");

  console.log("📤 Creating policy on blockchain...");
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
  
  console.log("✅ Policy created successfully!");
  console.log("📝 Policy ID:", policyId.toString());
  console.log("🔗 Transaction:", createReceipt.hash);
  console.log("");

  // Get policy details
  const policy = await insurance.getPolicy(policyId);
  console.log("📋 Policy Details:");
  console.log("   Policyholder:", policy.policyholder);
  console.log("   Status:", ["Active", "ClaimPending", "ClaimApproved", "ClaimPaid", "Expired", "Cancelled"][Number(policy.status)]);
  console.log("   Start:", new Date(Number(policy.startTime) * 1000).toLocaleString());
  console.log("   End:", new Date(Number(policy.endTime) * 1000).toLocaleString());
  console.log("");

  console.log("💡 Narration:");
  console.log('   "The smart contract creates their policy onchain.');
  console.log('    No insurance company, no paperwork - just a blockchain transaction."');
  console.log("");

  // Wait for effect
  await new Promise(resolve => setTimeout(resolve, 2000));

  // ========================================================================
  // STEP 2: Simulate NASA FIRMS Fire Detection
  // ========================================================================
  console.log("─".repeat(70));
  console.log("🛰️  STEP 2: Simulating Fire Detection (NASA FIRMS Data)");
  console.log("─".repeat(70) + "\n");

  console.log('💡 Narration:');
  console.log('   "Now let\'s simulate what happens when NASA satellites');
  console.log('    detect a fire in their coverage area."');
  console.log("");

  console.log("📡 NASA FIRMS satellites scanning California...");
  console.log("🛰️  VIIRS-SNPP and MODIS satellites active\n");

  // Simulate fire data from NASA FIRMS
  const fireData = [
    {
      latitude: 38500000n,       // 38.5° N - INSIDE coverage
      longitude: -121500000n,    // 121.5° W - INSIDE coverage
      brightness: 35000n,        // 350.00 K
      confidence: 95n,           // 95% confidence
      frp: 1250n,                // 12.5 MW
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
    {
      latitude: 38520000n,       // 38.52° N - INSIDE coverage
      longitude: -121480000n,    // 121.48° W - INSIDE coverage
      brightness: 33000n,        // 330.00 K
      confidence: 78n,           // 78% confidence
      frp: 850n,                 // 8.5 MW
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
  ];

  console.log("🔥 Fire Detection #1:");
  console.log("   Location: 38.50°N, 121.50°W");
  console.log("   Confidence: 95% ⚠️");
  console.log("   Brightness: 350.00 K");
  console.log("   Status: INSIDE COVERAGE AREA ✅\n");

  console.log('💡 Narration:');
  console.log('   "The first fire is at 38.5°N, -121.5°W with 95% confidence.');
  console.log('    That\'s inside our farmer\'s coverage area!"');
  console.log("");

  console.log("🔥 Fire Detection #2:");
  console.log("   Location: 38.52°N, 121.48°W");  
  console.log("   Confidence: 78% ⚠️");
  console.log("   Brightness: 330.00 K");
  console.log("   Status: INSIDE COVERAGE AREA ✅\n");

  console.log("📤 Pushing fire data to oracle...");
  const pushTx = await oracle.connect(deployer).pushWildfireData(fireData);
  const pushReceipt = await pushTx.wait();
  console.log("✅ Fire data pushed successfully!");
  console.log("🔗 Transaction:", pushReceipt.hash);
  console.log("");

  // Check oracle state
  const totalFires = await oracle.getTotalFireDetections();
  console.log("📊 Total fires in oracle:", totalFires.toString());

  // Check for active fires in the insured area
  const [hasActiveFire, fireCount] = await oracle.checkActiveFire(coveredArea, 50);
  console.log("🔥 Active fires in policy area:", hasActiveFire);
  console.log("📈 Fire count:", fireCount.toString());
  console.log("");

  console.log('💡 Narration:');
  console.log('   "The oracle confirms fires have been detected in the insured area."');
  console.log("");

  // Wait for effect
  await new Promise(resolve => setTimeout(resolve, 2000));

  // ========================================================================
  // STEP 3: Auto-Process Insurance Claim
  // ========================================================================
  console.log("─".repeat(70));
  console.log("💰 STEP 3: Processing Insurance Claim");
  console.log("─".repeat(70) + "\n");

  const userBalanceBefore = await hre.ethers.provider.getBalance(userSigner.address);
  console.log("👤 User balance BEFORE claim:", hre.ethers.formatEther(userBalanceBefore), "ETH");
  console.log("");

  console.log('💡 Narration:');
  console.log('   "The insurance contract automatically checks the oracle');
  console.log('    and processes the claim."');
  console.log("");

  console.log("🔄 Auto-processing claim based on oracle data...");
  const processTx = await insurance.autoProcessClaim(policyId);
  const processReceipt = await processTx.wait();
  console.log("✅ Claim processed!");
  console.log("🔗 Transaction:", processReceipt.hash);
  console.log("");

  // Check for ClaimPaid event
  const claimEvent = processReceipt.logs.find(
    (log) => log.fragment && log.fragment.name === "ClaimPaid"
  );

  // Check updated policy status
  const updatedPolicy = await insurance.getPolicy(policyId);
  const statusNames = ["Active", "ClaimPending", "ClaimApproved", "ClaimPaid", "Expired", "Cancelled"];
  console.log("📋 Policy Status:", statusNames[Number(updatedPolicy.status)]);

  const userBalanceAfter = await hre.ethers.provider.getBalance(userSigner.address);
  console.log("👤 User balance AFTER claim:", hre.ethers.formatEther(userBalanceAfter), "ETH");
  console.log("");

  if (updatedPolicy.status === 3n || claimEvent) { // ClaimPaid
    const payoutAmount = hre.ethers.formatEther(updatedPolicy.coverageAmount);
    console.log("🎉 ═══════════════════════════════════════════════════");
    console.log("✅ CLAIM PAID SUCCESSFULLY!");
    console.log("💰 Payout amount: " + payoutAmount + " ETH");
    console.log("⚡ Processing time: < 1 minute");
    console.log("🎉 ═══════════════════════════════════════════════════");
    console.log("");

    console.log('💡 Narration:');
    console.log('   "Instant payout! The farmer receives 5 ETH automatically.');
    console.log('    From fire detection to payout: less than 1 minute.');
    console.log('    Compare that to 3-6 months with traditional insurance."');
  } else {
    console.log("⚠️  Claim was not triggered - conditions not met");
  }
  console.log("");

  // ========================================================================
  // STEP 4: Contract Statistics
  // ========================================================================
  console.log("─".repeat(70));
  console.log("📊 STEP 4: Contract Statistics");
  console.log("─".repeat(70) + "\n");

  const [totalPolicies, premiums, claims, balance] = await insurance.getStats();
  console.log("📈 Total Policies:", totalPolicies.toString());
  console.log("💵 Total Premiums Collected:", hre.ethers.formatEther(premiums), "ETH");
  console.log("💸 Total Claims Paid:", hre.ethers.formatEther(claims), "ETH");
  console.log("🏦 Contract Balance:", hre.ethers.formatEther(balance), "ETH");
  console.log("");

  // ========================================================================
  // Summary
  // ========================================================================
  console.log("=".repeat(70));
  console.log("✨ SIMULATION COMPLETE!");
  console.log("=".repeat(70) + "\n");

  console.log("🎯 What just happened:");
  console.log("   1. ✅ Farmer created insurance policy (0.05 ETH premium)");
  console.log("   2. ✅ NASA satellites detected fires in coverage area");
  console.log("   3. ✅ Oracle confirmed fire data on blockchain");
  console.log("   4. ✅ Smart contract auto-processed claim");
  console.log("   5. ✅ Farmer received instant payout (5.0 ETH)");
  console.log("");

  console.log("📊 View all transactions on Tenderly:");
  console.log("https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b");
  console.log("");

  console.log("🌟 Key Benefits:");
  console.log("   • No paperwork or claims adjusters");
  console.log("   • Instant automated payouts");
  console.log("   • Transparent and verifiable on blockchain");
  console.log("   • Powered by real NASA satellite data");
  console.log("");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
