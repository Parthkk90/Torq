# Satellite Oracle Network - Smart Contracts

## Quick Start

### Prerequisites
- [Foundry](https://book.getfoundry.sh/getting-started/installation) installed
- Node.js 18+ (for additional scripts)

### Install Dependencies
```bash
forge install
```

### Compile Contracts
```bash
forge build
```

### Run Tests
```bash
forge test -vvv
```

### Deploy to Tenderly Virtual TestNet

1. **Create a Tenderly Virtual TestNet**
   - Go to [Tenderly Dashboard](https://dashboard.tenderly.co/)
   - Create a new Virtual TestNet (fork Ethereum Mainnet)
   - Copy the RPC URL

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your Tenderly RPC URL and private key
   ```

3. **Deploy**
   ```bash
   source .env
   forge script script/Deploy.s.sol:DeployToTenderly --rpc-url $TENDERLY_VIRTUAL_TESTNET_RPC --broadcast
   ```

4. **Run Simulation**
   ```bash
   # Set deployed contract addresses
   export SATELLITE_ORACLE_ADDRESS=<deployed_oracle_address>
   export WILDFIRE_INSURANCE_ADDRESS=<deployed_insurance_address>
   
   # Create a test policy
   forge script script/Simulate.s.sol:CreatePolicyScript --rpc-url $TENDERLY_VIRTUAL_TESTNET_RPC --broadcast
   
   # Simulate fire detection
   forge script script/Simulate.s.sol:SimulateFireScript --rpc-url $TENDERLY_VIRTUAL_TESTNET_RPC --broadcast
   
   # Process claim
   export POLICY_ID=1
   forge script script/Simulate.s.sol:ProcessClaimScript --rpc-url $TENDERLY_VIRTUAL_TESTNET_RPC --broadcast
   ```

## Contract Architecture

### SatelliteOracle.sol
Core oracle contract that receives verified satellite data from Chainlink CRE workflows.

**Key Functions:**
- `requestWildfireData()` - Request wildfire data for a geographic area
- `deliverWildfireData()` - Deliver data from CRE workflow (restricted)
- `pushWildfireData()` - Push real-time data without prior request
- `checkActiveFire()` - Check if active fires exist in an area
- `getFiresInArea()` - Get all fire detections in a bounding box

### WildfireInsurance.sol
Parametric insurance contract that automatically triggers payouts based on oracle data.

**Key Functions:**
- `createPolicy()` - Create a new insurance policy
- `fileClaim()` - File a claim (triggers oracle request)
- `autoProcessClaim()` - Auto-process based on existing oracle data
- `processOracleData()` - Process specific oracle data for a policy

## Data Structures

### WildfireData
```solidity
struct WildfireData {
    int256 latitude;        // Latitude in microdegrees
    int256 longitude;       // Longitude in microdegrees
    uint256 brightness;     // Brightness temperature (K * 100)
    uint256 confidence;     // Detection confidence (0-100)
    uint256 frp;            // Fire Radiative Power (MW * 100)
    uint256 timestamp;      // Unix timestamp
    bytes32 satellite;      // Satellite identifier
}
```

### BoundingBox
```solidity
struct BoundingBox {
    int256 minLat;
    int256 maxLat;
    int256 minLon;
    int256 maxLon;
}
```

## Gas Optimization

- Storage is optimized with location hashing
- Batch data delivery reduces transaction costs
- Pruning function available for old detections

## Security Considerations

- Only authorized data deliverer can push oracle data
- Owner can update data deliverer address
- Insurance payouts require sufficient contract balance
- Confidence thresholds prevent false positives
