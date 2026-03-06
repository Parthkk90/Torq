/**
 * Blockchain Write Capability
 * Handles delivery of verified satellite data to smart contracts
 */

const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Load contract ABIs
function loadABI(contractName) {
  const artifactPath = path.join(
    __dirname,
    "..",
    "..",
    "artifacts",
    "contracts",
    `${contractName}.sol`,
    `${contractName}.json`
  );

  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Contract artifact not found: ${artifactPath}`);
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  return artifact.abi;
}

/**
 * Create a blockchain connection
 * @param {Object} config - Connection configuration
 * @param {string} config.rpcUrl - RPC endpoint URL
 * @param {string} config.privateKey - Private key for signing
 * @returns {Object} Provider and signer
 */
function createConnection(config) {
  const provider = new ethers.JsonRpcProvider(config.rpcUrl);
  const signer = new ethers.Wallet(config.privateKey, provider);

  return { provider, signer };
}

/**
 * Get a contract instance
 * @param {string} address - Contract address
 * @param {string} contractName - Name of the contract (for ABI loading)
 * @param {ethers.Signer} signer - Signer for transactions
 * @returns {ethers.Contract} Contract instance
 */
function getContract(address, contractName, signer) {
  const abi = loadABI(contractName);
  return new ethers.Contract(address, abi, signer);
}

/**
 * Push wildfire data to the SatelliteOracle contract
 * @param {Object} params - Transaction parameters
 * @param {string} params.rpcUrl - RPC endpoint
 * @param {string} params.privateKey - Private key
 * @param {string} params.contractAddress - SatelliteOracle address
 * @param {Array} params.wildfireData - Array of fire detections
 * @returns {Promise<Object>} Transaction result
 */
async function pushWildfireData({ rpcUrl, privateKey, contractAddress, wildfireData }) {
  console.log(`[Blockchain] Pushing ${wildfireData.length} fire detections to oracle...`);

  const { signer } = createConnection({ rpcUrl, privateKey });
  const oracle = getContract(contractAddress, "SatelliteOracle", signer);

  // Format data for contract
  const formattedData = wildfireData.map((fire) => ({
    latitude: BigInt(fire.latitude),
    longitude: BigInt(fire.longitude),
    brightness: BigInt(fire.brightness),
    confidence: BigInt(fire.confidence),
    frp: BigInt(fire.frp),
    timestamp: BigInt(fire.timestamp),
    satellite: ethers.encodeBytes32String(fire.satellite.substring(0, 31)),
  }));

  try {
    // Estimate gas
    const gasEstimate = await oracle.pushWildfireData.estimateGas(formattedData);
    console.log(`[Blockchain] Estimated gas: ${gasEstimate.toString()}`);

    // Send transaction
    const tx = await oracle.pushWildfireData(formattedData, {
      gasLimit: gasEstimate * 120n / 100n, // Add 20% buffer
    });

    console.log(`[Blockchain] Transaction sent: ${tx.hash}`);

    // Wait for confirmation
    const receipt = await tx.wait();

    console.log(`[Blockchain] Transaction confirmed in block ${receipt.blockNumber}`);

    return {
      success: true,
      transactionHash: tx.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
      fireCount: wildfireData.length,
    };
  } catch (error) {
    console.error(`[Blockchain] Transaction failed:`, error.message);
    throw error;
  }
}

/**
 * Deliver wildfire data in response to a specific request
 * @param {Object} params - Parameters
 * @param {string} params.rpcUrl - RPC endpoint
 * @param {string} params.privateKey - Private key
 * @param {string} params.contractAddress - SatelliteOracle address
 * @param {string} params.requestId - The request ID to fulfill
 * @param {Array} params.wildfireData - Fire detections
 * @returns {Promise<Object>} Transaction result
 */
async function deliverWildfireData({ rpcUrl, privateKey, contractAddress, requestId, wildfireData }) {
  console.log(`[Blockchain] Delivering data for request ${requestId}...`);

  const { signer } = createConnection({ rpcUrl, privateKey });
  const oracle = getContract(contractAddress, "SatelliteOracle", signer);

  const formattedData = wildfireData.map((fire) => ({
    latitude: BigInt(fire.latitude),
    longitude: BigInt(fire.longitude),
    brightness: BigInt(fire.brightness),
    confidence: BigInt(fire.confidence),
    frp: BigInt(fire.frp),
    timestamp: BigInt(fire.timestamp),
    satellite: ethers.encodeBytes32String(fire.satellite.substring(0, 31)),
  }));

  const tx = await oracle.deliverWildfireData(requestId, formattedData);
  const receipt = await tx.wait();

  return {
    success: true,
    transactionHash: tx.hash,
    blockNumber: receipt.blockNumber,
    requestId,
  };
}

/**
 * Check oracle status
 * @param {Object} params - Parameters
 * @param {string} params.rpcUrl - RPC endpoint
 * @param {string} params.contractAddress - Oracle address
 * @returns {Promise<Object>} Oracle status
 */
async function getOracleStatus({ rpcUrl, contractAddress }) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const abi = loadABI("SatelliteOracle");
  const oracle = new ethers.Contract(contractAddress, abi, provider);

  const [owner, dataDeliverer, totalFires] = await Promise.all([
    oracle.owner(),
    oracle.dataDeliverer(),
    oracle.getTotalFireDetections(),
  ]);

  return {
    address: contractAddress,
    owner,
    dataDeliverer,
    totalFireDetections: totalFires.toString(),
  };
}

/**
 * Check for active fires in insurance contract
 * @param {Object} params - Parameters
 * @returns {Promise<Object>} Fire check result
 */
async function checkInsuranceClaims({ rpcUrl, oracleAddress, insuranceAddress, policyId }) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  
  const insuranceAbi = loadABI("WildfireInsurance");
  const insurance = new ethers.Contract(insuranceAddress, insuranceAbi, provider);

  const policy = await insurance.getPolicy(policyId);
  const isEligible = await insurance.isEligibleForClaim(policyId);

  return {
    policyId: policyId.toString(),
    policyholder: policy.policyholder,
    status: ["Active", "ClaimPending", "ClaimApproved", "ClaimPaid", "Expired", "Cancelled"][Number(policy.status)],
    isEligibleForClaim: isEligible,
    coverageAmount: ethers.formatEther(policy.coverageAmount),
  };
}

module.exports = {
  createConnection,
  getContract,
  pushWildfireData,
  deliverWildfireData,
  getOracleStatus,
  checkInsuranceClaims,
  loadABI,
};
