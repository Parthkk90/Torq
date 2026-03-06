# 🎬 Demo Guide

This guide walks through demonstrating the Satellite Oracle Network for the Chainlink Block Magic Hackathon.

## Prerequisites

1. Node.js 18+ and pnpm installed
2. Tenderly Virtual TestNet configured with funded wallet
3. `.env` file configured with all credentials

## Quick Demo (5 minutes)

### 1. Show Project Structure

```bash
# Navigate to project
cd torq

# Show folder structure
ls -la
```

Highlight:
- `contracts/` - Smart contracts
- `workflows/` - CRE workflow definitions
- `scripts/` - Deployment and simulation

### 2. Run Tests

```bash
# Run contract tests
pnpm run test

# Run CRE workflow tests
pnpm run cre:test
```

Expected: All 11 contract tests and 5 workflow tests pass.

### 3. Deploy to Tenderly

```bash
# Deploy contracts
pnpm run deploy:tenderly
```

Expected output:
```
=== Deploying Satellite Oracle Network ===
1. Deploying SatelliteOracle...
   SatelliteOracle deployed to: 0x...
2. Deploying WildfireInsurance...
   WildfireInsurance deployed to: 0x...
3. Funding insurance contract...
   Insurance contract funded with 1 ETH
```

### 4. Run Full Simulation

```bash
# Run end-to-end simulation
pnpm run simulate
```

Expected output:
```
--- Step 1: Creating Insurance Policy ---
Policy created with ID: 1
Premium paid: 0.05 ETH
Coverage amount: 5.0 ETH

--- Step 2: Simulating Fire Detection ---
Fire data pushed successfully!
Active fires in insured area: true

--- Step 3: Processing Insurance Claim ---
✅ CLAIM PAID SUCCESSFULLY!
Payout amount: 5.0 ETH
```

### 5. View in Tenderly Explorer

1. Go to [Tenderly Dashboard](https://dashboard.tenderly.co/)
2. Navigate to your Virtual TestNet
3. Click on contract addresses to view:
   - Deployed contracts
   - Transaction history
   - State changes

## Full Demo Script (15 minutes)

### Introduction (2 min)

"This is the Satellite Oracle Network - a Chainlink CRE-powered system that brings real-world satellite data onchain for automated parametric insurance."

Key points:
- Uses NASA FIRMS for wildfire detection
- Automatic payouts when conditions are met
- No manual claims process

### Architecture Overview (3 min)

Show [ARCHITECTURE.md](ARCHITECTURE.md) and explain:

1. **Data Sources**: NASA FIRMS satellite data
2. **CRE Workflow**: Fetches, validates, and pushes data
3. **Smart Contracts**: Oracle receives data, Insurance triggers payouts
4. **Tenderly**: Testing with mainnet-synced state

### Live Demo (8 min)

1. **Show the workflow definition**
   ```bash
   cat workflows/satellite-data.yaml
   ```

2. **Show capability scripts**
   ```bash
   cat workflows/capabilities/nasa-firms.js
   ```

3. **Deploy and simulate**
   ```bash
   pnpm run deploy:tenderly
   pnpm run simulate
   ```

4. **Show Tenderly Explorer**
   - Contract deployment transactions
   - Fire data push events
   - Claim payout transaction

### Q&A / Technical Deep Dive (2 min)

Be prepared to discuss:
- Why parametric insurance?
- How is data verified?
- What happens if satellites disagree?
- How to scale to production?

## Key Talking Points

### Problem Statement
"Traditional insurance requires manual claims, adjuster visits, and weeks of processing. For time-sensitive events like wildfires, this delay can be catastrophic."

### Solution
"We use real-time satellite data from NASA FIRMS to automatically detect wildfires. When a fire is detected in a covered area, the smart contract instantly pays out - no claims process needed."

### Innovation
1. **Real satellite data** - Not simulated, actual NASA feeds
2. **Parametric design** - Objective triggers, no subjective assessment
3. **CRE integration** - Secure, verifiable data delivery
4. **Tenderly testing** - Full mainnet simulation

### Technical Highlights
- Bounding box geographic queries
- Confidence thresholds prevent false positives
- 24-hour time-bounded detections
- 100x coverage multiplier (configurable)

## Troubleshooting

### "Insufficient funds" error
Fund your wallet or the insurance contract with more ETH via Tenderly dashboard.

### "Unauthorized" error
Ensure the deployer address matches the data deliverer in the oracle contract.

### Tests failing
Run `pnpm install` to ensure all dependencies are installed.

## Demo Checklist

- [ ] Environment configured (`.env` file)
- [ ] Dependencies installed (`pnpm install`)
- [ ] Contracts compiled (`pnpm run compile`)
- [ ] Tests passing (`pnpm run test`)
- [ ] Wallet funded on Tenderly
- [ ] Demo script rehearsed
- [ ] Backup recording prepared

## Backup: Pre-recorded Demo

If live demo fails, have a screen recording ready showing:
1. Deployment to Tenderly
2. Full simulation run
3. Tenderly Explorer inspection

---

**Good luck with your presentation! 🚀**
