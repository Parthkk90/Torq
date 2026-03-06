/**
 * CRE Workflow Runner
 * Main entry point for executing the Satellite Data Oracle workflow
 * 
 * This simulates a Chainlink CRE workflow execution
 */

require("dotenv").config();
const yaml = require("yaml");
const fs = require("fs");
const path = require("path");

// Import capabilities
const nasaFirms = require("./capabilities/nasa-firms");
const sentinelHub = require("./capabilities/sentinel-hub");
const blockchainWrite = require("./capabilities/blockchain-write");

// Configuration from environment
const config = {
  // NASA FIRMS
  nasaApiKey: process.env.NASA_FIRMS_API_KEY,
  
  // Sentinel Hub
  sentinelClientId: process.env.SENTINEL_HUB_CLIENT_ID,
  sentinelClientSecret: process.env.SENTINEL_HUB_CLIENT_SECRET,
  
  // Blockchain
  rpcUrl: process.env.TENDERLY_VIRTUAL_TESTNET_RPC,
  privateKey: process.env.PRIVATE_KEY,
  oracleAddress: process.env.SATELLITE_ORACLE_ADDRESS,
  insuranceAddress: process.env.WILDFIRE_INSURANCE_ADDRESS,
  
  // Workflow settings
  confidenceThreshold: parseInt(process.env.CONFIDENCE_THRESHOLD || "70"),
};

// Default monitored areas (California)
const DEFAULT_AREAS = [
  {
    name: "Northern California",
    minLat: 38.0,
    maxLat: 42.0,
    minLon: -124.0,
    maxLon: -119.0,
  },
  {
    name: "Southern California",
    minLat: 32.0,
    maxLat: 38.0,
    minLon: -121.0,
    maxLon: -114.0,
  },
];

/**
 * Load workflow definition from YAML
 * @param {string} workflowPath - Path to workflow YAML file
 * @returns {Object} Parsed workflow definition
 */
function loadWorkflow(workflowPath) {
  const content = fs.readFileSync(workflowPath, "utf8");
  return yaml.parse(content);
}

/**
 * Execute the satellite data oracle workflow
 * @param {Object} options - Execution options
 * @param {Array} options.areas - Areas to monitor (optional)
 * @param {boolean} options.dryRun - If true, don't write to blockchain
 * @returns {Promise<Object>} Execution result
 */
async function executeWorkflow(options = {}) {
  const startTime = Date.now();
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║       SATELLITE DATA ORACLE - CRE WORKFLOW EXECUTION       ║");
  console.log("╠════════════════════════════════════════════════════════════╣");
  console.log(`║  Timestamp: ${new Date().toISOString()}           ║`);
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  const areas = options.areas || DEFAULT_AREAS;
  const dryRun = options.dryRun || false;

  const result = {
    success: false,
    steps: [],
    errors: [],
  };

  try {
    // ═══════════════════════════════════════════════════════════════════
    // STEP 1: Fetch Wildfire Data from NASA FIRMS
    // ═══════════════════════════════════════════════════════════════════
    console.log("─── Step 1: Fetching NASA FIRMS Data ───────────────────────");

    let firmsData;
    if (config.nasaApiKey) {
      firmsData = await nasaFirms.fetchWildfireData({
        apiKey: config.nasaApiKey,
        areas,
        sensor: nasaFirms.SENSORS.VIIRS_SNPP,
        dayRange: 1,
      });
    } else {
      console.log("⚠️  NASA FIRMS API key not configured, using mock data");
      firmsData = generateMockFireData(areas);
    }

    console.log(`✓ Fetched ${firmsData.totalDetections} fire detections`);
    result.steps.push({
      name: "fetch_wildfire_data",
      success: true,
      detections: firmsData.totalDetections,
    });

    // ═══════════════════════════════════════════════════════════════════
    // STEP 2: Validate and Filter Data
    // ═══════════════════════════════════════════════════════════════════
    console.log("\n─── Step 2: Validating Fire Detections ─────────────────────");

    const validatedFires = nasaFirms.filterByConfidence(
      firmsData.fires,
      config.confidenceThreshold
    );

    console.log(`✓ ${validatedFires.length} fires pass confidence threshold (≥${config.confidenceThreshold}%)`);
    
    if (validatedFires.length > 0) {
      console.log("\n  Top detections:");
      validatedFires.slice(0, 3).forEach((fire, i) => {
        console.log(`  ${i + 1}. Lat: ${fire.latitude.toFixed(4)}, Lon: ${fire.longitude.toFixed(4)}, Confidence: ${fire.confidence}%`);
      });
    }

    result.steps.push({
      name: "validate_data",
      success: true,
      validCount: validatedFires.length,
      filteredOut: firmsData.totalDetections - validatedFires.length,
    });

    // ═══════════════════════════════════════════════════════════════════
    // STEP 3: Prepare Onchain Data
    // ═══════════════════════════════════════════════════════════════════
    console.log("\n─── Step 3: Preparing Onchain Data ─────────────────────────");

    const onchainData = nasaFirms.toOnchainFormat(validatedFires);
    console.log(`✓ Formatted ${onchainData.length} fire records for onchain delivery`);

    result.steps.push({
      name: "prepare_onchain_data",
      success: true,
      recordCount: onchainData.length,
    });

    // ═══════════════════════════════════════════════════════════════════
    // STEP 4: Deliver to Blockchain
    // ═══════════════════════════════════════════════════════════════════
    console.log("\n─── Step 4: Delivering to Oracle Contract ──────────────────");

    if (onchainData.length === 0) {
      console.log("⚠️  No fire data to deliver, skipping blockchain write");
      result.steps.push({
        name: "deliver_onchain",
        success: true,
        skipped: true,
        reason: "No fire detections above threshold",
      });
    } else if (dryRun) {
      console.log("🔸 DRY RUN - Skipping blockchain write");
      console.log(`   Would deliver ${onchainData.length} fire records to ${config.oracleAddress}`);
      result.steps.push({
        name: "deliver_onchain",
        success: true,
        dryRun: true,
        wouldDeliver: onchainData.length,
      });
    } else if (!config.rpcUrl || !config.privateKey || !config.oracleAddress) {
      console.log("⚠️  Blockchain configuration incomplete, skipping delivery");
      console.log("   Set TENDERLY_VIRTUAL_TESTNET_RPC, PRIVATE_KEY, and SATELLITE_ORACLE_ADDRESS");
      result.steps.push({
        name: "deliver_onchain",
        success: false,
        error: "Missing blockchain configuration",
      });
    } else {
      const txResult = await blockchainWrite.pushWildfireData({
        rpcUrl: config.rpcUrl,
        privateKey: config.privateKey,
        contractAddress: config.oracleAddress,
        wildfireData: onchainData,
      });

      console.log(`✓ Transaction confirmed!`);
      console.log(`  Hash: ${txResult.transactionHash}`);
      console.log(`  Block: ${txResult.blockNumber}`);
      console.log(`  Gas Used: ${txResult.gasUsed}`);

      result.steps.push({
        name: "deliver_onchain",
        success: true,
        transactionHash: txResult.transactionHash,
        blockNumber: txResult.blockNumber,
        gasUsed: txResult.gasUsed,
      });

      result.transactionHash = txResult.transactionHash;
      result.blockNumber = txResult.blockNumber;
    }

    // ═══════════════════════════════════════════════════════════════════
    // WORKFLOW COMPLETE
    // ═══════════════════════════════════════════════════════════════════
    const duration = Date.now() - startTime;
    
    console.log("\n╔════════════════════════════════════════════════════════════╗");
    console.log("║                   WORKFLOW COMPLETED                       ║");
    console.log("╠════════════════════════════════════════════════════════════╣");
    console.log(`║  Duration: ${duration}ms                                         `);
    console.log(`║  Fires Detected: ${firmsData.totalDetections}                                      `);
    console.log(`║  Fires Validated: ${validatedFires.length}                                     `);
    console.log(`║  Delivered Onchain: ${onchainData.length}                                   `);
    console.log("╚════════════════════════════════════════════════════════════╝");

    result.success = true;
    result.duration = duration;
    result.firesDetected = firmsData.totalDetections;
    result.firesValidated = validatedFires.length;
    result.timestamp = new Date().toISOString();

  } catch (error) {
    console.error("\n❌ WORKFLOW ERROR:", error.message);
    result.errors.push(error.message);
    result.success = false;
  }

  return result;
}

/**
 * Generate mock fire data for testing without API key
 */
function generateMockFireData(areas) {
  const fires = [];
  const timestamp = Date.now();

  // Generate some realistic mock fires
  const mockFires = [
    { lat: 38.5, lon: -121.5, conf: 95, frp: 12.5 },
    { lat: 38.52, lon: -121.48, conf: 78, frp: 8.5 },
    { lat: 39.1, lon: -122.3, conf: 88, frp: 15.2 },
    { lat: 34.2, lon: -118.5, conf: 65, frp: 5.3 },
    { lat: 33.8, lon: -117.9, conf: 92, frp: 22.1 },
  ];

  mockFires.forEach((mock, i) => {
    fires.push({
      latitude: mock.lat,
      longitude: mock.lon,
      bright_ti4: 330 + Math.random() * 50,
      confidence: mock.conf,
      frp: mock.frp,
      acq_date: new Date().toISOString().split("T")[0],
      acq_time: "1200",
      satellite: "VIIRS_SNPP",
      area_name: mock.lat > 37 ? "Northern California" : "Southern California",
      fetch_timestamp: timestamp,
    });
  });

  return {
    fires,
    timestamp,
    sensor: "VIIRS_SNPP_NRT",
    areasChecked: areas.length,
    totalDetections: fires.length,
  };
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");

  executeWorkflow({ dryRun })
    .then((result) => {
      if (result.success) {
        console.log("\n✅ Workflow executed successfully");
        process.exit(0);
      } else {
        console.log("\n❌ Workflow failed");
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error("Fatal error:", error);
      process.exit(1);
    });
}

module.exports = {
  executeWorkflow,
  loadWorkflow,
  config,
};
