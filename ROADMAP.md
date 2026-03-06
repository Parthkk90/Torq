# 🛰️ Satellite Oracle Network - Project Roadmap

## Hackathon: Chainlink Block Magic 2026
**Challenge:** Build CRE workflows with Tenderly Virtual TestNets

---

## 🎯 Project Goal
Build a Chainlink CRE-powered oracle network that delivers verified satellite data (wildfire detection, vegetation health) onchain for parametric insurance smart contracts.

---

## 📅 Development Phases

### Phase 1: Smart Contract Development ✅ (Current)
- [x] Design contract architecture
- [ ] Implement `SatelliteOracle.sol` - Core oracle for satellite data
- [ ] Implement `ParametricInsurance.sol` - Insurance contract consuming oracle data
- [ ] Implement `WildfirePolicy.sol` - Specific wildfire insurance policy
- [ ] Unit tests for all contracts

### Phase 2: CRE Workflow Development
- [ ] Design CRE workflow YAML/JSON structure
- [ ] Implement NASA FIRMS data fetcher capability
- [ ] Implement Sentinel Hub NDVI data fetcher
- [ ] Implement data verification and aggregation logic
- [ ] Implement onchain delivery action

### Phase 3: Tenderly Virtual TestNet Integration
- [ ] Set up Tenderly Virtual TestNet (Ethereum mainnet fork)
- [ ] Deploy contracts to Virtual TestNet
- [ ] Configure CRE workflow to target Virtual TestNet
- [ ] Test end-to-end data flow
- [ ] Verify transaction history in Tenderly Explorer

### Phase 4: Documentation & Demo
- [ ] Architecture documentation
- [ ] API integration guide
- [ ] Video demo of workflow execution
- [ ] GitHub repository cleanup
- [ ] Submission preparation

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    CHAINLINK CRE WORKFLOW                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │ NASA FIRMS   │    │ Sentinel Hub │    │ NOAA Weather │      │
│  │ (Wildfire)   │    │ (NDVI)       │    │ (Optional)   │      │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘      │
│         │                   │                   │               │
│         └───────────────────┼───────────────────┘               │
│                             ▼                                   │
│                   ┌─────────────────┐                           │
│                   │ Data Aggregation│                           │
│                   │ & Verification  │                           │
│                   └────────┬────────┘                           │
│                            │                                    │
└────────────────────────────┼────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              TENDERLY VIRTUAL TESTNET (Mainnet Fork)            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐    ┌───────────────────┐                  │
│  │ SatelliteOracle  │───▶│ ParametricInsurance│                 │
│  │ (Data Receiver)  │    │ (Policy Manager)   │                 │
│  └──────────────────┘    └─────────┬─────────┘                  │
│                                    │                            │
│                          ┌─────────▼─────────┐                  │
│                          │  WildfirePolicy   │                  │
│                          │  (Auto Payouts)   │                  │
│                          └───────────────────┘                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
torq/
├── contracts/                    # Solidity smart contracts
│   ├── SatelliteOracle.sol      # Core oracle contract
│   ├── ParametricInsurance.sol  # Insurance base contract
│   ├── WildfirePolicy.sol       # Wildfire-specific policy
│   └── interfaces/              # Contract interfaces
├── workflows/                    # CRE workflow definitions
│   ├── satellite-data.yaml      # Main workflow config
│   └── capabilities/            # Custom capabilities
├── scripts/                      # Deployment scripts
│   ├── deploy.js                # Main deployment
│   └── tenderly-setup.js        # Tenderly configuration
├── test/                         # Contract tests
├── docs/                         # Documentation
└── README.md                     # Project overview
```

---

## 🔑 Key Features

1. **Real-time Satellite Data**: Ingest wildfire and vegetation data from NASA/ESA satellites
2. **Verifiable Execution**: CRE ensures cryptographic verification of data delivery
3. **Parametric Insurance**: Automatic payouts when conditions are met (e.g., fire detected)
4. **Multi-source Aggregation**: Combine data from multiple satellites for accuracy
5. **Tenderly Testing**: Full testing environment with mainnet state sync

---

## 📊 Success Criteria

- [ ] Smart contracts deployed to Tenderly Virtual TestNet
- [ ] CRE workflow successfully fetches satellite data
- [ ] Data delivered onchain with verification
- [ ] Insurance payout triggered automatically on fire detection
- [ ] Full transaction history visible in Tenderly Explorer
- [ ] Comprehensive documentation complete

---

## 🏆 Submission Checklist

- [ ] Tenderly Virtual TestNet Explorer Link
- [ ] GitHub repository with complete source code
- [ ] CRE workflow demonstration
- [ ] Architecture documentation
- [ ] Video demo (optional but recommended)
