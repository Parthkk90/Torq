# 🛰️ Satellite Oracle Network

> Chainlink CRE-powered oracle network for parametric insurance using real-time satellite data

[![Chainlink](https://img.shields.io/badge/Powered%20by-Chainlink%20CRE-blue)](https://chain.link)
[![Tenderly](https://img.shields.io/badge/Tested%20on-Tenderly-purple)](https://tenderly.co)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.19-lightgrey)](https://soliditylang.org)

## 🎯 Overview

This project brings real-world satellite data onchain for automated parametric insurance payouts. Using NASA FIRMS (wildfire detection) and Copernicus Sentinel Hub (vegetation health), we create verifiable data feeds that trigger smart contract actions when events are detected.

**Use Case:** A farmer purchases wildfire insurance. When NASA satellites detect a fire in their covered region with high confidence, the smart contract automatically pays out - no claims process, no delays.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│              CHAINLINK CRE WORKFLOW (workflow.ts)            │
├─────────────────────────────────────────────────────────────┤
│  handler(trigger, callback) {                                │
│    Capability.http.fetch  →  NASA FIRMS API                 │
│    Capability.evm.write   →  SatelliteOracle contract       │
│  }                                                           │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│           TENDERLY VIRTUAL TESTNET (Chain ID: 9991)          │
├─────────────────────────────────────────────────────────────┤
│  SatelliteOracle      →      WildfireInsurance              │
│  (Receives data)             (Auto-triggers payouts)        │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
torq/
├── contracts/                    # Solidity smart contracts
│   ├── SatelliteOracle.sol      # Core oracle for satellite data
│   ├── WildfireInsurance.sol    # Parametric insurance contract
│   └── interfaces/              # Contract interfaces
├── workflow.ts                   # 🔗 REAL CRE workflow (TypeScript SDK)
├── scripts/                      # Deployment & simulation scripts
│   ├── deploy.js                # Deploy to Tenderly/local
│   └── simulate.js              # E2E workflow simulation
├── test/                         # Contract tests
├── workflows/                    # Legacy workflow files (for reference)
├── ARCHITECTURE.md              # Technical architecture docs
├── REAL_CRE_GUIDE.md            # CRE implementation guide
├── UPDATED_EXECUTION_PLAN.md    # Execution plan
├── DEMO.md                      # Demo guide
├── SUBMISSION.md                # Hackathon submission
└── README.md                    # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd torq

# Install dependencies
pnpm install
```

### Compile Contracts

```bash
pnpm run compile
```

### Run Tests

```bash
pnpm run test
```

### Run CRE Workflow Tests

```bash
pnpm run cre:test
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
   pnpm run deploy:tenderly
   ```

4. **Run Simulation**
   ```bash
   pnpm run simulate
   ```

### Deployed Contracts (Tenderly Virtual TestNet)

| Contract | Address |
|----------|----------|
| SatelliteOracle | `0x4FC34fdB6244007436D8edDD7311f099D61E97E6` |
| WildfireInsurance | `0xb4dfecdcA79E1577D6C15560450b5881CF610bE9` |

## 🔗 Chainlink CRE Workflow

We've implemented a **real CRE workflow** using the official Chainlink Runtime Environment SDK pattern.

**File:** `workflow.ts`

```typescript
import { Trigger, Workflow, Capability } from '@chainlink/cre-sdk';

export const handler: Workflow.Handler = async (trigger, callback) => {
  // Step 1: Fetch wildfire data using official CRE HTTP capability
  const fires = await Capability.http.fetch('https://firms.modaps.eosdis.nasa.gov/api/...');
  
  // Step 2: Deliver to oracle using official CRE EVM capability
  const tx = await Capability.evm.write({
    contractAddress: '0x4FC34fdB6244007436D8edDD7311f099D61E97E6',
    functionName: 'deliverWildfireData',
    args: [latitudes, longitudes, brightness, confidences]
  });
  
  return callback.success({ fireCount: fires.length, txHash: tx.hash });
};

export const metadata: Workflow.Metadata = {
  name: 'nasa-firms-wildfire-detector',
  triggers: [{ type: 'cron', schedule: '0 */3 * * *' }],
  capabilities: ['http.fetch', 'evm.write']
};
```

**Key CRE Features Used:**
- ✅ `handler(trigger, callback)` pattern
- ✅ `Capability.http.fetch` for external API calls
- ✅ `Capability.evm.write` for blockchain writes
- ✅ `metadata` export with triggers and capabilities
- ✅ Cron trigger (every 3 hours)

> **Note:** CRE is currently in Early Access. When `cre` CLI becomes available, deploy with `cre deploy --network testnet`.

## 📝 Smart Contracts

### SatelliteOracle.sol

Core oracle contract that receives and stores verified satellite data.

**Key Functions:**
- `requestWildfireData(BoundingBox area)` - Request wildfire data for a geographic area
- `pushWildfireData(WildfireData[] data)` - Push verified satellite data (CRE only)
- `checkActiveFire(BoundingBox area, uint256 minConfidence)` - Check for active fires
- `getFiresInArea(BoundingBox area, uint256 maxResults)` - Get fire detections in an area

### WildfireInsurance.sol

Parametric insurance contract with automatic payouts.

**Key Functions:**
- `createPolicy(BoundingBox area, uint256 duration, uint256 threshold)` - Create insurance policy
- `autoProcessClaim(uint256 policyId)` - Auto-process claim based on oracle data
- `fileClaim(uint256 policyId)` - Manually file a claim

## 🔗 Data Sources

| Source | Data Type | Update Frequency | API |
|--------|-----------|------------------|-----|
| NASA FIRMS | Wildfire Detection | Every 3 hours | [FIRMS API](https://firms.modaps.eosdis.nasa.gov/api/) |
| Sentinel Hub | Vegetation (NDVI) | Daily | [Sentinel Hub](https://www.sentinel-hub.com/) |
| NOAA | Weather Data | Hourly | [weather.gov](https://www.weather.gov/documentation/services-web-api) |

## 🧪 Testing

```bash
# Run all contract tests
pnpm run test

# Run CRE workflow capability tests
pnpm run cre:test

# Run with verbose output
npx hardhat test --verbose
```

## 📊 Hackathon Submission

### Requirements Checklist

- [x] Smart contracts for satellite data oracle
- [x] Parametric insurance with automatic payouts
- [x] Deployment scripts for Tenderly Virtual TestNet
- [x] Simulation scripts demonstrating full workflow
- [x] Comprehensive test suite
- [x] CRE workflow implementation
- [x] Tenderly Explorer deployment
- [ ] Video demonstration

### Key Innovation

1. **Real Satellite Data**: Using actual NASA/ESA satellite feeds for verifiable event detection
2. **Parametric Insurance**: No claims process - automatic payouts when conditions are met
3. **CRE Integration**: Chainlink Runtime Environment for secure, verifiable data delivery
4. **Tenderly Testing**: Full testing with mainnet-synced state

## 🔐 Security

- Only authorized data deliverer can push oracle data
- Confidence thresholds prevent false positives
- Time-bounded fire detections (24-hour validity)
- Owner-controlled parameter updates

## 📄 License

MIT

## 🤝 Contributing

This project was built for the Chainlink Block Magic Hackathon 2026.

---

**Built with ❤️ for the Chainlink Hackathon**
