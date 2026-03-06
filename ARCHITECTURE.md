# 🏗️ Architecture Documentation

## Overview

The Satellite Oracle Network is a Chainlink CRE-powered system that brings real-world satellite data onchain for automated parametric insurance. This document details the system architecture, data flow, and component interactions.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL DATA SOURCES                                │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────────┐    ┌──────────────┐                 │
│  │ NASA FIRMS  │    │ Sentinel Hub    │    │ NOAA Weather │                 │
│  │ Wildfire    │    │ Vegetation      │    │ Conditions   │                 │
│  │ Detection   │    │ Health (NDVI)   │    │ Data         │                 │
│  └──────┬──────┘    └────────┬────────┘    └──────┬───────┘                 │
│         │                    │                     │                         │
└─────────┼────────────────────┼─────────────────────┼─────────────────────────┘
          │                    │                     │
          ▼                    ▼                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       CHAINLINK CRE WORKFLOW                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                    workflow.ts (Real CRE TypeScript)                  │  │
│  ├───────────────────────────────────────────────────────────────────────┤  │
│  │  trigger:                                                             │  │
│  │    { type: 'cron', schedule: '0 */3 * * *' }                         │  │
│  │                                                                       │  │
│  │  handler(trigger, callback):                                          │  │
│  │    1. Capability.http.fetch  →  NASA FIRMS API                       │  │
│  │    2. parseFireData()        →  Filter by confidence                 │  │
│  │    3. Capability.evm.write   →  SatelliteOracle contract             │  │
│  │    return callback.success({ fireCount, txHash })                    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    TENDERLY VIRTUAL TESTNET (Chain ID: 9991)                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    SatelliteOracle.sol                               │    │
│  │                    0x4FC34fdB6244007436D8edDD7311f099D61E97E6       │    │
│  ├─────────────────────────────────────────────────────────────────────┤    │
│  │  Storage:                                                            │    │
│  │    - fireDetections[]     Array of verified fire detections         │    │
│  │    - requestCounter       Request nonce for correlation             │    │
│  │    - dataDeliverer        Authorized CRE address                    │    │
│  │                                                                      │    │
│  │  Functions:                                                          │    │
│  │    - pushWildfireData()   Receive satellite data from CRE          │    │
│  │    - checkActiveFire()    Query fires in bounding box              │    │
│  │    - getFiresInArea()     Get fire details for an area             │    │
│  └────────────────────────────────┬────────────────────────────────────┘    │
│                                   │                                          │
│                                   │ reads from                               │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                  WildfireInsurance.sol                               │    │
│  │                  0xb4dfecdcA79E1577D6C15560450b5881CF610bE9         │    │
│  ├─────────────────────────────────────────────────────────────────────┤    │
│  │  Storage:                                                            │    │
│  │    - policies[]           Active insurance policies                 │    │
│  │    - policyCounter        Policy ID counter                         │    │
│  │    - coverageMultiplier   Premium to coverage ratio (100x)          │    │
│  │                                                                      │    │
│  │  Functions:                                                          │    │
│  │    - createPolicy()       Purchase parametric coverage              │    │
│  │    - autoProcessClaim()   Auto-payout based on oracle data         │    │
│  │    - fileClaim()          Manual claim submission                   │    │
│  │    - cancelPolicy()       Cancel and refund unused premium         │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Satellite Data Ingestion

```
NASA FIRMS API
     │
     │ HTTP GET /api/area/csv/{apiKey}/VIIRS_SNPP_SP/world/1
     ▼
┌─────────────────────────────────────────┐
│ Raw CSV Data:                           │
│ latitude,longitude,brightness,frp,...   │
│ 38.5,-121.5,350.2,12.5,95,VIIRS...     │
└─────────────────────────────────────────┘
     │
     │ Parse & Filter (confidence >= 70%)
     ▼
┌─────────────────────────────────────────┐
│ Structured Data:                        │
│ {                                       │
│   latitude: 38500000,    // 6 decimals  │
│   longitude: -121500000, // 6 decimals  │
│   brightness: 35000,     // 2 decimals  │
│   confidence: 95,                       │
│   frp: 1250,             // 2 decimals  │
│   timestamp: 1709704800,                │
│   satellite: "VIIRS_SNPP"               │
│ }                                       │
└─────────────────────────────────────────┘
     │
     │ ABI Encode & Sign
     ▼
┌─────────────────────────────────────────┐
│ Oracle Transaction:                     │
│ oracle.pushWildfireData([...fires])    │
└─────────────────────────────────────────┘
```

### 2. Insurance Claim Processing

```
┌─────────────────────────────────────────┐
│ User creates policy:                    │
│ - Covered area: 38°N-39°N, 121°W-122°W │
│ - Premium: 0.05 ETH                     │
│ - Coverage: 5.0 ETH (100x multiplier)  │
│ - Duration: 30 days                     │
│ - Confidence threshold: 70%             │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│ Oracle detects fire in covered area    │
│ checkActiveFire(area, 70) → true       │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│ Auto-process claim:                     │
│ 1. Verify policy is active             │
│ 2. Query oracle for fires in area      │
│ 3. Check confidence >= threshold       │
│ 4. Transfer coverage to policyholder   │
│ 5. Mark policy as ClaimPaid            │
└─────────────────────────────────────────┘
```

## Component Details

### Smart Contracts

#### SatelliteOracle.sol

**Purpose:** Receives and stores verified satellite data from the CRE workflow.

**Key Data Structures:**
```solidity
struct WildfireData {
    int256 latitude;      // 6 decimal places (e.g., 38500000 = 38.5°)
    int256 longitude;     // 6 decimal places
    uint256 brightness;   // Kelvin * 100
    uint256 confidence;   // 0-100 percentage
    uint256 frp;          // Fire Radiative Power * 100
    uint256 timestamp;    // Unix timestamp
    bytes32 satellite;    // Satellite identifier
}

struct BoundingBox {
    int256 minLat;
    int256 maxLat;
    int256 minLon;
    int256 maxLon;
}
```

**Access Control:**
- Only the authorized `dataDeliverer` address can push data
- Owner can update the data deliverer address
- Any address can query fire data

#### WildfireInsurance.sol

**Purpose:** Manages parametric insurance policies with automatic claim processing.

**Key Data Structures:**
```solidity
struct Policy {
    address policyholder;
    BoundingBox coveredArea;
    uint256 premium;
    uint256 coverageAmount;
    uint256 startTime;
    uint256 endTime;
    uint256 confidenceThreshold;
    PolicyStatus status;
}

enum PolicyStatus {
    Active,
    ClaimPending,
    ClaimApproved,
    ClaimPaid,
    Expired,
    Cancelled
}
```

**Economic Model:**
- Minimum premium: 0.01 ETH
- Coverage multiplier: 100x (configurable)
- Treasury receives fees
- Contract holds liquidity for payouts

### CRE Workflow

#### satellite-data.yaml

Defines the workflow execution schedule and action sequence:

```yaml
name: satellite-data-oracle
version: "1.0.0"
trigger:
  schedule: "*/15 * * * *"  # Every 15 minutes

actions:
  - name: fetch_nasa_firms
    type: http
    config:
      url: "https://firms.modaps.eosdis.nasa.gov/api/..."
      
  - name: aggregate_data
    type: transform
    inputs:
      - fetch_nasa_firms
    
  - name: write_to_oracle
    type: blockchain
    inputs:
      - aggregate_data
```

#### Capabilities

| File | Purpose |
|------|---------|
| `nasa-firms.js` | Fetch and parse NASA FIRMS wildfire data |
| `sentinel-hub.js` | Fetch Sentinel Hub NDVI vegetation data |
| `blockchain-write.js` | Write aggregated data to the oracle contract |

### Testing Infrastructure

```
test/
├── SatelliteOracle.test.js    # 11 contract tests
└── (hardhat test suite)

workflows/
├── test-workflow.js           # 5 capability tests
└── runner.js                  # Workflow execution engine
```

## Deployment

### Network Configuration

| Network | Chain ID | RPC URL |
|---------|----------|---------|
| Tenderly Virtual TestNet | 9991 | `https://virtual.mainnet.eu.rpc.tenderly.co/...` |
| Hardhat Local | 31337 | `http://127.0.0.1:8545` |
| Sepolia | 11155111 | (configurable) |

### Deployed Contracts

| Contract | Address |
|----------|---------|
| SatelliteOracle | `0x4FC34fdB6244007436D8edDD7311f099D61E97E6` |
| WildfireInsurance | `0xb4dfecdcA79E1577D6C15560450b5881CF610bE9` |

### Configuration

Key environment variables:
- `TENDERLY_RPC_URL` - Virtual TestNet RPC endpoint
- `PRIVATE_KEY` - Deployer wallet private key
- `NASA_FIRMS_API_KEY` - NASA FIRMS API key
- `SENTINEL_HUB_CLIENT_ID` - Sentinel Hub OAuth client ID
- `SENTINEL_HUB_CLIENT_SECRET` - Sentinel Hub OAuth secret

## Security Considerations

1. **Data Integrity**
   - Only authorized CRE address can push oracle data
   - Timestamps validated to prevent replay attacks
   - Confidence thresholds configurable per policy

2. **Economic Security**
   - Contract must hold sufficient liquidity for payouts
   - Premium-to-coverage ratio is owner-configurable
   - Treasury address receives protocol fees

3. **Access Control**
   - Owner-only functions for configuration updates
   - Role-based access for data delivery
   - Policy actions restricted to policyholders

## Future Enhancements

- [ ] Multi-signature data delivery for added trust
- [ ] Integration with Chainlink Functions for additional data sources
- [ ] Cross-chain deployment via Chainlink CCIP
- [ ] Automated liquidity management
- [ ] Governance token for parameter updates
