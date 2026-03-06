// NASA FIRMS Wildfire Detection Workflow
// Chainlink Runtime Environment (CRE) - TypeScript SDK
// 
// This workflow fetches wildfire data from NASA FIRMS and delivers it to the
// SatelliteOracle smart contract on Tenderly Virtual TestNet.

import { Trigger, Workflow, Capability } from '@chainlink/cre-sdk';

// Configuration constants
const CONFIG = {
  NASA_FIRMS_API_KEY: process.env.NASA_FIRMS_API_KEY!,
  ORACLE_ADDRESS: '0x4FC34fdB6244007436D8edDD7311f099D61E97E6',
  TENDERLY_RPC_URL: process.env.TENDERLY_RPC_URL!,
  REGION_BBOX: '-124,32,-114,42', // California
  CONFIDENCE_THRESHOLD: 80,
};

// Oracle contract ABI (just the function we need)
const ORACLE_ABI = [
  {
    inputs: [
      { type: 'int256[]', name: 'latitudes' },
      { type: 'int256[]', name: 'longitudes' },
      { type: 'uint256[]', name: 'brightness' },
      { type: 'uint8[]', name: 'confidences' },
    ],
    name: 'deliverWildfireData',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
];

// Fire detection data structure
interface FireDetection {
  latitude: number;
  longitude: number;
  brightness: number;
  confidence: number;
  timestamp: number;
}

/**
 * Main CRE workflow handler
 * This is the entry point called by the CRE runtime
 */
export const handler: Workflow.Handler = async (trigger: Trigger, callback: Workflow.Callback) => {
  try {
    console.log('🔥 NASA FIRMS Workflow started');
    console.log('Trigger type:', trigger.type);
    console.log('Timestamp:', new Date().toISOString());

    // Step 1: Fetch fire data from NASA FIRMS
    const fires = await fetchFireData();
    console.log(`✓ Fetched ${fires.length} fire detections`);

    if (fires.length === 0) {
      console.log('No fires detected in region');
      return callback.success({ fireCount: 0, message: 'No fires detected' });
    }

    // Step 2: Deliver data to oracle contract
    const txHash = await deliverToOracle(fires);
    console.log(`✓ Data delivered to oracle: ${txHash}`);

    // Return success
    return callback.success({
      fireCount: fires.length,
      transactionHash: txHash,
      message: `Successfully delivered ${fires.length} fire detections`,
    });
  } catch (error) {
    console.error('❌ Workflow failed:', error);
    return callback.error(error as Error);
  }
};

/**
 * Step 1: Fetch fire data from NASA FIRMS API
 */
async function fetchFireData(): Promise<FireDetection[]> {
  // Use CRE HTTP capability to fetch data
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${CONFIG.NASA_FIRMS_API_KEY}/VIIRS_SNPP_NRT/${CONFIG.REGION_BBOX}/1`;

  const response = await Capability.http.fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'SatelliteOracle-CRE/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`NASA FIRMS API error: ${response.status}`);
  }

  const csvData = await response.text();
  return parseFireData(csvData);
}

/**
 * Parse CSV data from NASA FIRMS
 */
function parseFireData(csvData: string): FireDetection[] {
  const lines = csvData.trim().split('\n');

  if (lines.length < 2) {
    return [];
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const fires: FireDetection[] = [];

  // Parse each fire detection
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = line.split(',');
    const fire: Record<string, string> = {};

    headers.forEach((header, idx) => {
      fire[header] = values[idx];
    });

    // Filter by confidence threshold
    const confidence = parseInt(fire.confidence || '0');
    const latitude = parseFloat(fire.latitude || '0');
    const longitude = parseFloat(fire.longitude || '0');
    const brightness = parseFloat(fire.bright_ti4 || '0');

    if (confidence >= CONFIG.CONFIDENCE_THRESHOLD && latitude !== 0 && longitude !== 0) {
      fires.push({
        latitude: Math.round(latitude * 1000000), // Convert to microdegrees
        longitude: Math.round(longitude * 1000000),
        brightness: Math.round(brightness * 100), // Scale by 100
        confidence,
        timestamp: Date.now(),
      });
    }
  }

  return fires;
}

/**
 * Step 2: Deliver fire data to oracle contract
 */
async function deliverToOracle(fires: FireDetection[]): Promise<string> {
  // Prepare transaction data
  const latitudes = fires.map((f) => f.latitude);
  const longitudes = fires.map((f) => f.longitude);
  const brightness = fires.map((f) => f.brightness);
  const confidences = fires.map((f) => f.confidence);

  // Use CRE EVM capability to write to blockchain
  const tx = await Capability.evm.write({
    chainId: 1, // Ethereum mainnet (Tenderly Virtual TestNet forks mainnet)
    rpcUrl: CONFIG.TENDERLY_RPC_URL,
    contractAddress: CONFIG.ORACLE_ADDRESS,
    abi: ORACLE_ABI,
    functionName: 'deliverWildfireData',
    args: [latitudes, longitudes, brightness, confidences],
    gasLimit: 500000,
  });

  return tx.hash;
}

/**
 * Workflow metadata for CRE registration
 */
export const metadata: Workflow.Metadata = {
  name: 'nasa-firms-wildfire-detector',
  version: '1.0.0',
  description: 'Fetches wildfire data from NASA FIRMS and delivers to oracle contract',
  triggers: [
    {
      type: 'cron',
      schedule: '0 */3 * * *', // Every 3 hours
    },
  ],
  capabilities: [
    'http.fetch', // HTTP requests to NASA FIRMS API
    'evm.write', // Write to Ethereum smart contract
  ],
};

// Export workflow for CRE runtime
export default {
  handler,
  metadata,
};
