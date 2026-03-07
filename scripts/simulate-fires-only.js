const hre = require("hardhat");
const fs = require("fs");

/**
 * Simulate NASA FIRMS fire detection and push to oracle
 * This script ONLY pushes fire data - it doesn't create policies or process claims
 * Use this after creating a policy from the frontend
 */
async function main() {
  console.log("🛰️  === NASA FIRMS Fire Detection Simulation ===\n");

  // Load deployment addresses
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync("./deployments.json", "utf8"));
  } catch (e) {
    console.error("❌ Error: deployments.json not found. Run deploy script first.");
    process.exit(1);
  }

  const [deployer] = await hre.ethers.getSigners();
  
  console.log("📡 Data Deliverer (deployer):", deployer.address);
  console.log("🌐 Network:", hre.network.name);

  // Get oracle contract instance
  const oracle = await hre.ethers.getContractAt(
    "SatelliteOracle",
    deploymentInfo.contracts.SatelliteOracle
  );

  console.log("🔗 Oracle Address:", await oracle.getAddress());
  console.log("");

  // Check existing fire detections
  const existingFires = await oracle.getTotalFireDetections();
  console.log("📊 Current fires in oracle:", existingFires.toString());

  // Step 1: Simulate satellite detecting fires
  console.log("\n🔥 === Simulating NASA FIRMS Fire Detection ===");
  console.log("📡 VIIRS-SNPP and MODIS satellites scanning Northern California...\n");

  // Simulate fire data from NASA FIRMS - California wildfire
  // These fires are in the default coverage area (38°N-39°N, 121°W-122°W)
  const fireData = [
    {
      latitude: 38500000n,       // 38.5° N - INSIDE default coverage
      longitude: -121500000n,    // 121.5° W - INSIDE default coverage
      brightness: 35000n,        // 350.00 K (very hot)
      confidence: 95n,           // 95% confidence - HIGH CONFIDENCE
      frp: 1250n,                // 12.5 MW fire radiative power - large fire
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
    {
      latitude: 38520000n,       // 38.52° N - INSIDE default coverage
      longitude: -121480000n,    // 121.48° W - INSIDE default coverage
      brightness: 33000n,        // 330.00 K
      confidence: 88n,           // 88% confidence - HIGH CONFIDENCE
      frp: 950n,                 // 9.5 MW - medium-large fire
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("VIIRS_SNPP"),
    },
    {
      latitude: 37800000n,       // 37.8° N - OUTSIDE default coverage
      longitude: -122200000n,    // 122.2° W - OUTSIDE default coverage
      brightness: 32000n,        // 320.00 K
      confidence: 92n,           // 92% confidence
      frp: 850n,                 // 8.5 MW
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("MODIS_AQUA"),
    },
    {
      latitude: 39100000n,       // 39.1° N - OUTSIDE default coverage (too far north)
      longitude: -120800000n,    // 120.8° W - OUTSIDE default coverage
      brightness: 31500n,        // 315.00 K
      confidence: 76n,           // 76% confidence - MEDIUM CONFIDENCE
      frp: 650n,                 // 6.5 MW
      timestamp: BigInt(Math.floor(Date.now() / 1000)),
      satellite: hre.ethers.encodeBytes32String("MODIS_TERRA"),
    },
  ];

  console.log("🔥 Fire Detection #1:");
  console.log("   Location: 38.50°N, 121.50°W");
  console.log("   Confidence: 95% (HIGH) ✅");
  console.log("   Brightness: 350.00 K");
  console.log("   Power: 12.5 MW");
  console.log("   Satellite: VIIRS-SNPP");
  console.log("   Status: ⚠️  INSIDE DEFAULT COVERAGE AREA\n");

  console.log("🔥 Fire Detection #2:");
  console.log("   Location: 38.52°N, 121.48°W");
  console.log("   Confidence: 88% (HIGH) ✅");
  console.log("   Brightness: 330.00 K");
  console.log("   Power: 9.5 MW");
  console.log("   Satellite: VIIRS-SNPP");
  console.log("   Status: ⚠️  INSIDE DEFAULT COVERAGE AREA\n");

  console.log("🔥 Fire Detection #3:");
  console.log("   Location: 37.80°N, 122.20°W");
  console.log("   Confidence: 92% (HIGH) ✅");
  console.log("   Brightness: 320.00 K");
  console.log("   Power: 8.5 MW");
  console.log("   Satellite: MODIS-AQUA");
  console.log("   Status: Outside coverage area\n");

  console.log("🔥 Fire Detection #4:");
  console.log("   Location: 39.10°N, 120.80°W");
  console.log("   Confidence: 76% (MEDIUM)");
  console.log("   Brightness: 315.00 K");
  console.log("   Power: 6.5 MW");
  console.log("   Satellite: MODIS-TERRA");
  console.log("   Status: Outside coverage area\n");

  console.log("📤 Pushing fire data to blockchain oracle...");
  const pushTx = await oracle.connect(deployer).pushWildfireData(fireData);
  const receipt = await pushTx.wait();
  console.log("✅ Fire data pushed successfully!");
  console.log("📝 Transaction hash:", receipt.hash);

  // Check updated oracle state
  const totalFires = await oracle.getTotalFireDetections();
  console.log("\n📊 Total fire detections in oracle:", totalFires.toString());

  // Check for fires in default coverage area (the one used in frontend)
  const defaultCoverage = {
    minLat: 38000000,   // 38° N
    maxLat: 39000000,   // 39° N
    minLon: -122000000, // 122° W
    maxLon: -121000000, // 121° W
  };

  console.log("\n🔍 Checking Default Coverage Area (Frontend coordinates):");
  console.log("   North: 39.00°N");
  console.log("   South: 38.00°N");
  console.log("   West: 122.00°W");
  console.log("   East: 121.00°W");

  const [hasActiveFire, fireCount] = await oracle.checkActiveFire(defaultCoverage, 70);
  console.log("\n✅ Active fires detected:", hasActiveFire);
  console.log("🔥 Number of fires:", fireCount.toString());

  if (hasActiveFire) {
    console.log("\n⚠️  ALERT: FIRES DETECTED IN DEFAULT COVERAGE AREA!");
    console.log("📋 Policies with these coordinates are now eligible for claims!");
  }

  console.log("\n" + "=".repeat(60));
  console.log("🎯 NEXT STEPS:");
  console.log("=".repeat(60));
  console.log("1. Go to frontend: http://localhost:3000");
  console.log("2. Click 'Claims' in navigation");
  console.log("3. You should see 🔥 FIRE DETECTED alerts");
  console.log("4. Click 'CLAIM NOW' button to process claim");
  console.log("5. Check Tenderly Explorer for ClaimPaid event");
  console.log("=".repeat(60));
  
  console.log("\n📊 View on Tenderly:");
  console.log("https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b");
  
  console.log("\n✨ Simulation Complete!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
