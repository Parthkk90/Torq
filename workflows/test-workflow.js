/**
 * CRE Workflow Test Script
 * Tests the workflow capabilities without blockchain interaction
 */

require("dotenv").config();
const { executeWorkflow } = require("./runner");
const nasaFirms = require("./capabilities/nasa-firms");

async function runTests() {
  console.log("════════════════════════════════════════════════════════════");
  console.log("              CRE WORKFLOW CAPABILITY TESTS                 ");
  console.log("════════════════════════════════════════════════════════════\n");

  let passed = 0;
  let failed = 0;

  // Test 1: NASA FIRMS CSV Parsing
  console.log("Test 1: NASA FIRMS CSV Parsing");
  try {
    const sampleCSV = `latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight
38.123,-119.456,345.2,0.4,0.4,2024-03-05,1234,N,95,2.0NRT,315.6,12.5,D
39.456,-120.789,332.1,0.5,0.5,2024-03-05,1235,N,78,2.0NRT,310.2,8.3,D`;

    const fires = nasaFirms.parseCSV(sampleCSV);
    
    if (fires.length === 2 && fires[0].latitude === 38.123) {
      console.log("   ✅ PASSED - Parsed 2 fire records correctly\n");
      passed++;
    } else {
      console.log("   ❌ FAILED - Incorrect parsing\n");
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ FAILED - ${error.message}\n`);
    failed++;
  }

  // Test 2: Confidence Filtering
  console.log("Test 2: Confidence Filtering");
  try {
    const testFires = [
      { latitude: 38.0, longitude: -121.0, confidence: 95 },
      { latitude: 38.1, longitude: -121.1, confidence: 60 },
      { latitude: 38.2, longitude: -121.2, confidence: 80 },
      { latitude: 38.3, longitude: -121.3, confidence: 50 },
    ];

    const filtered = nasaFirms.filterByConfidence(testFires, 70);
    
    if (filtered.length === 2 && filtered.every(f => f.confidence >= 70)) {
      console.log("   ✅ PASSED - Filtered to 2 high-confidence fires\n");
      passed++;
    } else {
      console.log("   ❌ FAILED - Incorrect filtering\n");
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ FAILED - ${error.message}\n`);
    failed++;
  }

  // Test 3: Onchain Data Formatting
  console.log("Test 3: Onchain Data Formatting");
  try {
    const testFires = [
      {
        latitude: 38.123456,
        longitude: -121.654321,
        bright_ti4: 345.67,
        confidence: 95,
        frp: 12.5,
        acq_date: "2024-03-05",
        acq_time: "1234",
        satellite: "VIIRS_SNPP",
      },
    ];

    const onchain = nasaFirms.toOnchainFormat(testFires);
    
    if (
      onchain[0].latitude === 38123456 &&
      onchain[0].longitude === -121654321 &&
      onchain[0].brightness === 34567 &&
      onchain[0].confidence === 95 &&
      onchain[0].frp === 1250
    ) {
      console.log("   ✅ PASSED - Correctly converted to microdegrees and scaled values\n");
      passed++;
    } else {
      console.log("   ❌ FAILED - Incorrect conversion");
      console.log(`   Got: ${JSON.stringify(onchain[0])}\n`);
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ FAILED - ${error.message}\n`);
    failed++;
  }

  // Test 4: Area Formatting
  console.log("Test 4: FIRMS Area String Formatting");
  try {
    const area = {
      minLat: 38.0,
      maxLat: 42.0,
      minLon: -124.0,
      maxLon: -119.0,
    };

    const formatted = nasaFirms.formatArea(area);
    
    if (formatted === "-124,38,-119,42") {
      console.log("   ✅ PASSED - Area formatted correctly\n");
      passed++;
    } else {
      console.log(`   ❌ FAILED - Expected '-124,38,-119,42', got '${formatted}'\n`);
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ FAILED - ${error.message}\n`);
    failed++;
  }

  // Test 5: Dry Run Workflow Execution
  console.log("Test 5: Dry Run Workflow Execution");
  try {
    const result = await executeWorkflow({ dryRun: true });
    
    if (result.success && result.steps.length > 0) {
      console.log("   ✅ PASSED - Workflow executed in dry run mode\n");
      passed++;
    } else {
      console.log("   ❌ FAILED - Workflow did not complete successfully\n");
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ FAILED - ${error.message}\n`);
    failed++;
  }

  // Print Summary
  console.log("════════════════════════════════════════════════════════════");
  console.log("                       TEST SUMMARY                         ");
  console.log("════════════════════════════════════════════════════════════");
  console.log(`  Total: ${passed + failed}`);
  console.log(`  Passed: ${passed} ✅`);
  console.log(`  Failed: ${failed} ${failed > 0 ? "❌" : ""}`);
  console.log("════════════════════════════════════════════════════════════\n");

  return failed === 0;
}

// Run tests
runTests()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error("Test execution failed:", error);
    process.exit(1);
  });
