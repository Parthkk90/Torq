# NASA FIRMS Wildfire Oracle - CRE Workflow

Chainlink Block Magic Hackathon 2026 - Satellite Data Oracle

## 🌍 Overview

This CRE workflow fetches real-time wildfire detection data from NASA FIRMS (Fire Information for Resource Management System) and delivers it to the **SatelliteOracle** smart contract on Tenderly Virtual TestNet.

## 🔧 Configuration

### Deployed Contracts (Tenderly Virtual TestNet)
- **SatelliteOracle**: `0x4FC34fdB6244007436D8edDD7311f099D61E97E6`
- **WildfireInsurance**: `0xb4dfecdcA79E1577D6C15560450b5881CF610bE9`
- **Chain ID**: 9991
- **RPC**: `https://virtual.mainnet.eu.rpc.tenderly.co/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b`

### NASA FIRMS API
- **API Key**: `38d225d8ee1f7231706bc82f75a03c0e`
- **Data Source**: VIIRS_SNPP_NRT (Near Real-Time)
- **Update Frequency**: Every 3 hours (production) / 5 minutes (staging)

### Region Coverage
**Default: India/South Asia**
- Latitude: 6°N to 37°N
- Longitude: 68°E to 98°E

**Other Regions** (update in config):
- **California**: `minLat: 32, maxLat: 42, minLon: -124, maxLon: -114`
- **Australia**: `minLat: -44, maxLat: -10, minLon: 113, maxLon: 154`
- **Global**: `minLat: -90, maxLat: 90, minLon: -180, maxLon: 180`

## 📋 Configuration Files

### config.production.json
```json
{
  "schedule": "0 */3 * * *",  // Every 3 hours
  "nasaFirmsApiKey": "YOUR_API_KEY",
  "confidenceThreshold": 80,  // 80% confidence minimum
  "region": {
    "minLat": 6,
    "maxLat": 37,
    "minLon": 68,
    "maxLon": 98
  },
  "evms": [{
    "oracleAddress": "0x4FC34fdB6244007436D8edDD7311f099D61E97E6",
    "chainSelectorName": "ethereum-testnet-sepolia",
    "gasLimit": "500000"
  }]
}
```

### config.staging.json
Same structure, but:
- `schedule`: `"*/5 * * * *"` (every 5 minutes for testing)
- `confidenceThreshold`: `70` (lower threshold to catch more fires)

## 🚀 Usage

### 1. Install Dependencies
```bash
cd torq/satellite-oracle
bun install  # or npm install
```

### 2. Simulate Workflow Locally
```bash
# From torq/ directory
cre workflow simulate satellite-oracle

# Or specify target
cre workflow simulate satellite-oracle --target staging-settings
```

### 3. Deploy to CRE (when access enabled)
```bash
cre workflow deploy satellite-oracle --target production-settings
```

### 4. Check Workflow Status
```bash
cre workflow list
cre workflow logs nasa-firms-wildfire-oracle-production
```

## 📊 Data Flow

1. **Cron Trigger** → Fires every 3 hours (configurable)
2. **NASA FIRMS API** → Fetches CSV data for region
3. **Parse & Filter** → Extracts fires with confidence ≥ 80%
4. **Consensus** → Multiple CRE nodes reach agreement
5. **Transform Data**:
   - Latitude/Longitude → microdegrees (×1,000,000)
   - Brightness → scaled (×100)
   - FRP → scaled (×100)
   - Satellite → bytes32
6. **Encode** → `pushWildfireData(WildfireData[] calldata)`
7. **Write to Chain** → SatelliteOracle contract on Tenderly

## 🔍 Monitoring

### High-Severity Fires (FRP > 50 MW)
Workflow logs fires with FRP > 5000 (scaled). Example:
```typescript
const severeFires = fireResponse.fires.filter(f => f.frp > 5000)
runtime.log(`Severe fires (high FRP): ${severeFires.length}`)
```

### Sample Log Output
```
🔥 Starting NASA FIRMS wildfire detection workflow
Region: Lat 6-37, Lon 68-98
Confidence threshold: 80%
📡 Fetched 42 fire detections from NASA FIRMS
Sample fire: Lat 28.456, Lon 77.123, Confidence 95%
Delivering 42 fire detections to oracle at 0x4FC3...
✅ Transaction succeeded: 0xabc123...
🎉 Workflow completed successfully!
```

## 🏗️ Architecture

### Workflow Components
- **main.ts**: Entry point, workflow logic
- **fetchFireData()**: HTTP request to NASA FIRMS
- **parseFireData()**: CSV parsing and filtering
- **deliverToOracle()**: Contract interaction
- **processWildfireData()**: Orchestration
- **onCronTrigger()**: Scheduled execution

### CRE Capabilities Used
- ✅ **HTTPClient**: Fetch NASA FIRMS data
- ✅ **ConsensusAggregationByFields**: Multi-node agreement
- ✅ **EVMClient**: Write to blockchain
- ✅ **CronCapability**: Scheduled triggers
- ✅ **Report Generation**: Signed consensus reports

## 🎯 Hackathon Integration

### Smart Contract (SatelliteOracle.sol)
```solidity
struct WildfireData {
    int256 latitude;      // microdegrees
    int256 longitude;     // microdegrees
    uint256 brightness;   // kelvin × 100
    uint256 confidence;   // 0-100
    uint256 frp;          // megawatts × 100
    uint256 timestamp;    // unix timestamp
    bytes32 satellite;    // "VIIRS" / "MODIS"
}

function pushWildfireData(WildfireData[] calldata data) external onlyDataDeliverer {
    // Updates oracle state
}
```

### Insurance Contract (WildfireInsurance.sol)
Reads wildfire data from oracle:
```solidity
function autoProcessClaim(uint256 policyId) external {
    bool fireDetected = oracle.checkActiveFire(
        policy.latitude,
        policy.longitude,
        policy.radiusMeters
    );
    if (fireDetected) {
        _processClaim(policyId);
    }
}
```

## 🐛 Troubleshooting

### Workflow Simulation Fails
- Check NASA FIRMS API key is valid
- Ensure region coordinates are correct
- Verify contract ABI is exported in `contracts/abi/index.ts`

### No Fires Detected
- Lower `confidenceThreshold` (e.g., 50)
- Expand `region` boundaries
- Check NASA FIRMS API status: https://firms.modaps.eosdis.nasa.gov

### Contract Write Fails
- Ensure `oracleAddress` is correct
- Check gas limit (increase if needed)
- Verify wallet has ETH for gas

## 📚 Resources

- **NASA FIRMS API**: https://firms.modaps.eosdis.nasa.gov/api/
- **CRE Documentation**: https://docs.chain.link/chainlink-functions/tutorials/cre
- **Chainlink Hackathon**: https://chainlinkblockmagic.devpost.com/

## 📝 Notes

- **Staging**: Lower confidence threshold (70%), frequent updates (5 min)
- **Production**: Higher confidence (80%), scheduled updates (3 hours)
- **Tenderly RPC**: Update in `project.yaml` for actual deployment
- **Deploy Access**: Request via `cre account access`

---

**Built for Chainlink Block Magic Hackathon 2026** 🔗⛓️
