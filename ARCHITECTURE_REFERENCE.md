# 🏗️ System Architecture - Demo Reference

## Overview Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        NASA FIRMS Satellites                     │
│            🛰️  VIIRS-SNPP  │  MODIS-AQUA  │  MODIS-TERRA       │
│                    (Real-time Fire Detection)                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ Fire Data (Lat, Lon, Confidence)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Chainlink CRE Workflow                        │
│                  (Data Fetch & Verification)                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ Verified Fire Data
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SatelliteOracle.sol                           │
│                   (Tenderly Virtual TestNet)                     │
│  - Store fire detection data                                    │
│  - checkActiveFire(area, threshold)                             │
│  - getFiresInArea(area, count)                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ Query Fire Data
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  WildfireInsurance.sol                           │
│                   (Tenderly Virtual TestNet)                     │
│  - createPolicy()                                               │
│  - autoProcessClaim()                                           │
│  - Automatic ETH payout                                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ Policy & Claims
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Frontend (React/Vanilla JS)                  │
│  - Connect Wallet (MetaMask)                                    │
│  - Create Policy Form                                           │
│  - View Active Policies                                         │
│  - Process Claims                                               │
│  - Real-time Fire Monitoring                                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow - Complete Journey

### 1️⃣ Policy Creation Flow
```
User (Farmer)
    │
    ├─> Connect MetaMask Wallet
    │       │
    │       └─> Authenticate (no signup needed)
    │
    ├─> Fill Policy Form
    │       ├─> Property coordinates (Lat/Lon)
    │       ├─> Duration (30-365 days)
    │       ├─> Premium (0.05 ETH minimum)
    │       └─> Fire confidence threshold (50-100%)
    │
    ├─> Click "Create Policy"
    │       │
    │       └─> MetaMask Transaction
    │               │
    │               ├─> Sign with private key
    │               └─> Send to Tenderly Network
    │
    └─> Smart Contract: WildfireInsurance.createPolicy()
            │
            ├─> Validate inputs
            ├─> Calculate coverage (premium × 100)
            ├─> Store policy onchain
            ├─> Emit PolicyCreated event
            └─> Return Policy ID

✅ Result: Policy #1 created, farmer protected!
```

---

### 2️⃣ Fire Detection Flow
```
NASA FIRMS Satellites
    │
    ├─> VIIRS-SNPP scans Northern California
    ├─> MODIS-AQUA scans Northern California  
    ├─> MODIS-TERRA scans Northern California
    │
    └─> Detect thermal anomalies (fires)
            │
            ├─> Fire 1: 38.50°N, 121.50°W (95% confidence)
            └─> Fire 2: 38.52°N, 121.48°W (88% confidence)

Chainlink CRE Workflow
    │
    ├─> Fetch data from NASA FIRMS API
    ├─> Verify data authenticity
    ├─> Format data for blockchain
    │
    └─> Call SatelliteOracle.pushWildfireData()
            │
            ├─> Store fire coordinates
            ├─> Store confidence levels
            ├─> Store timestamps
            ├─> Emit DataReceived event
            └─> Update fire detection count

✅ Result: Fire data now available onchain!
```

---

### 3️⃣ Claim Processing Flow
```
Frontend or User
    │
    └─> Call WildfireInsurance.autoProcessClaim(policyId)
            │
            ├─> Check policy exists and is active
            │
            ├─> Query Oracle: checkActiveFire(coverage area, threshold)
            │       │
            │       └─> Oracle scans stored fire data
            │               │
            │               ├─> Fire 1: 38.50°N, 121.50°W
            │               │   └─> Inside area? ✅ YES
            │               │   └─> Meets threshold? ✅ YES (95% > 50%)
            │               │
            │               └─> Fire 2: 38.52°N, 121.48°W  
            │                   └─> Inside area? ✅ YES
            │                   └─> Meets threshold? ✅ YES (88% > 50%)
            │
            ├─> Fires detected: 2 (threshold met!)
            │
            ├─> Approve Claim
            │       │
            │       ├─> Update policy status to ClaimPaid
            │       ├─> Transfer coverage amount (5 ETH)
            │       │       │
            │       │       └─> contract.balance -= 5 ETH
            │       │       └─> farmer.balance += 5 ETH
            │       │
            │       └─> Emit ClaimPaid event
            │
            └─> Return success

✅ Result: Farmer receives 5 ETH payout instantly!
```

---

## Smart Contract Architecture

### SatelliteOracle.sol
```solidity
contract SatelliteOracle {
    // State
    WildfireData[] private _allFireDetections;
    mapping(bytes32 => WildfireData) private _wildfireData;
    address public dataDeliverer; // CRE workflow address
    
    // Functions
    function pushWildfireData(WildfireData[] memory fires)
        external onlyDataDeliverer
    
    function checkActiveFire(BoundingBox area, uint8 minConfidence)
        external view returns (bool hasActiveFire, uint256 fireCount)
    
    function getFiresInArea(BoundingBox area, uint256 maxResults)
        external view returns (WildfireData[] memory)
}
```

### WildfireInsurance.sol
```solidity
contract WildfireInsurance {
    // State
    SatelliteOracle public immutable oracle;
    mapping(uint256 => Policy) private _policies;
    uint256 public coverageMultiplier = 100; // 100x premium
    
    // Functions
    function createPolicy(
        BoundingBox coveredArea,
        uint256 duration,
        uint256 triggerThreshold
    ) external payable returns (uint256 policyId)
    
    function autoProcessClaim(uint256 policyId)
        external policyExists(policyId)
    
    function getPolicy(uint256 policyId)
        external view returns (Policy memory)
}
```

---

## Technology Stack

### Frontend
- **Framework:** Vanilla JavaScript (no build tools)
- **Web3:** Ethers.js v5
- **Wallet:** MetaMask
- **Styling:** Custom CSS
- **Server:** Node.js Express

### Backend (Smart Contracts)
- **Language:** Solidity ^0.8.19
- **Framework:** Hardhat
- **Libraries:** OpenZeppelin
- **Network:** Tenderly Virtual TestNet
- **Chain ID:** 9991

### Data Pipeline
- **Source:** NASA FIRMS API
- **Oracle:** Chainlink CRE Workflows
- **Format:** Latitude, Longitude, Confidence, Timestamp

### Infrastructure  
- **Blockchain:** Tenderly Virtual TestNet
- **RPC:** Tenderly RPC Endpoint
- **Explorer:** Tenderly Dashboard
- **Deployment:** Automated scripts

---

## Key Addresses (Tenderly Virtual TestNet)

```javascript
const CONFIG = {
    NETWORK_ID: 9991,
    NETWORK_NAME: "Tenderly Virtual TestNet",
    RPC_URL: "https://virtual.mainnet.eu.rpc.tenderly.co/...",
    
    // Contract Addresses (from deployments.json)
    INSURANCE: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    ORACLE: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    
    // Explorer
    EXPLORER: "https://dashboard.tenderly.co/parthkk/project/..."
};
```

---

## Coverage Area Specification

### Default Coverage (Demo)
```javascript
{
    minLat: 38000000,   // 38.00°N (stored as integer × 1,000,000)
    maxLat: 39000000,   // 39.00°N
    minLon: -122000000, // 122.00°W (negative for west)
    maxLon: -121000000  // 121.00°W
}
```

### Real-world Location
- **Region:** Northern California
- **Area:** ~110 km × 110 km (~12,000 km²)
- **Includes:** Parts of Sacramento Valley, Sierra Nevada foothills
- **Fire Risk:** HIGH (California wildfire zone)

---

## Fire Detection Data Structure

### NASA FIRMS Format
```javascript
{
    latitude: 38500000,      // 38.50°N (× 1,000,000)
    longitude: -121500000,   // 121.50°W (× 1,000,000)
    brightness: 35000,       // 350.00 K (× 100)
    confidence: 95,          // 95% confidence
    frp: 1250,              // 12.5 MW fire radiative power (× 100)
    timestamp: 1709856234,   // Unix timestamp
    satellite: "VIIRS_SNPP"  // Satellite identifier
}
```

### Confidence Levels
- **90-100%:** HIGH - Definite fire
- **70-89%:** MEDIUM - Probable fire
- **50-69%:** LOW - Possible fire
- **< 50%:** Too uncertain (not used)

---

## Policy Lifecycle

```
Active ──────> ClaimPending ──────> ClaimApproved ──────> ClaimPaid
  │                                                             │
  │                                                             │
  └─────────────────────> Expired <───────────────────────────┘
  │
  └─────────────────────> Cancelled
```

### Status Codes
- **0:** Active - Policy is valid and monitoring
- **1:** ClaimPending - Claim submitted, awaiting oracle
- **2:** ClaimApproved - Claim verified, awaiting payment
- **3:** ClaimPaid - Payout completed ✅
- **4:** Expired - Policy period ended
- **5:** Cancelled - Policy cancelled by user

---

## Economic Model

### Premium Calculation
```
Premium: User-defined (minimum 0.01 ETH)
Coverage: Premium × 100 (multiplier)
Example: 0.05 ETH → 5 ETH coverage
```

### Contract Economics
```
Total Premiums Collected: Σ(all premiums)
Total Claims Paid: Σ(all payouts)
Contract Balance: Total Premiums - Total Claims
Reserve Ratio: Balance / Potential Liability
```

### Risk Parameters
- **Max Duration:** 365 days
- **Min Duration:** 1 day
- **Coverage Multiplier:** 100x (configurable)
- **Max Coverage per Policy:** Unlimited (contract balance)

---

## Demo Statistics Reference

| Metric | Value |
|--------|-------|
| Policy Premium | 0.05 ETH |
| Coverage Amount | 5.0 ETH |
| Policy Duration | 90 days |
| Coverage Multiplier | 100x |
| Fire Threshold | 50% confidence |
| Fires Detected | 2 |
| Highest Confidence | 95% |
| Processing Time | < 1 minute |
| Traditional Time | 3-6 months |
| Speed Improvement | 180,000x faster! |

---

## Verification on Tenderly

### Transaction Types to Show

1. **PolicyCreated**
   - Function: `createPolicy()`
   - From: User address
   - Value: 0.05 ETH
   - Event: PolicyCreated(policyId=1)

2. **FireDataPushed**
   - Function: `pushWildfireData()`
   - From: Deployer (oracle)
   - Event: DataReceived(2 fires)

3. **ClaimProcessed**
   - Function: `autoProcessClaim(1)`
   - From: User or anyone
   - Event: AutomaticTrigger
   - Event: ClaimPaid(5 ETH)
   - State Change: User + 5 ETH

---

## Future Enhancements

### Phase 1 (Current)
- ✅ Basic policy creation
- ✅ Manual claim processing
- ✅ Simulated NASA data
- ✅ Tenderly deployment

### Phase 2 (Next)
- 🔄 Live NASA FIRMS integration
- 🔄 Chainlink CRE automation
- 🔄 Automatic claim triggering
- 🔄 Email/SMS notifications

### Phase 3 (Future)
- 📋 Multi-peril coverage (drought, flood)
- 📋 Dynamic pricing based on risk
- 📋 Reinsurance pools
- 📋 DAO governance

---

**This architecture enables trustless, automated, parametric insurance powered by real satellite data and blockchain technology.** 🚀
