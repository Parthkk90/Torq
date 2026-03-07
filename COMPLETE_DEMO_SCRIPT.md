# 🎬 Complete Demo Script - Scene 4 & 5

## Overview
This guide walks through the complete wildfire insurance demo showing:
1. Frontend policy creation
2. NASA satellite fire detection simulation
3. Automated claim processing
4. Proof on Tenderly blockchain explorer

---

## 🎯 Scene 4: User Creates Policy (Frontend) - 2 minutes

### Screen: Open http://localhost:3000

### Setup
Make sure the frontend server is running:
```powershell
cd F:\W3\torq\frontend
node server.js
```

### Demo Flow

#### 1. Connect Wallet

**You say:** *"Now let me show you the user experience. A farmer wants to insure their property against wildfires."*

**Actions:**
- Click **"Connect Wallet"** button
- MetaMask popup appears
- Click **"Connect"**

**You say:** *"User connects their wallet - no signup, no email, just Web3 authentication."*

---

#### 2. Fill Policy Form

**You say:** *"They specify their property coordinates, pay 0.05 ETH premium, and get 5 ETH coverage. That's a 100x multiplier."*

**Fill in the form:**
- **Property Name:** `My California Farm`
- **North Latitude:** `39.0` (leave default)
- **South Latitude:** `38.0` (leave default)
- **West Longitude:** `-122.0` (leave default)
- **East Longitude:** `-121.0` (leave default)
- **Duration:** `90 Days (Recommended)`
- **Fire Threshold:** `50% Confidence (Most Sensitive)`
- **Premium:** `0.05 ETH` (leave default)

**Key points to highlight:**
- Coverage Amount shows: **5.00 ETH**
- Coverage Ratio: **100x Premium**

---

#### 3. Create Policy

**You say:** *"The smart contract creates their policy onchain. No insurance company, no paperwork - just a blockchain transaction."*

**Actions:**
- Click **"Create Policy (Pay 0.05 ETH)"** button
- MetaMask transaction popup appears
- Click **"Confirm"**
- Wait for confirmation

**You say:** *"Policy created! They're now protected against wildfires in this area."*

**Result:**
- Success modal appears with Policy ID
- Policy appears in "My Policies" section
- Transaction link to Tenderly

---

## 🛰️ Scene 5: Simulate Fire Detection (Terminal) - 2 minutes

### Screen: Switch to PowerShell terminal

**You say:** *"Now let's simulate what happens when NASA satellites detect a fire in their coverage area."*

---

### Option 1: Quick Fire Simulation (Recommended for Demo)

Use this if you've already created a policy from the frontend:

```powershell
cd F:\W3\torq
pnpm run simulate:fires
```

**Narrate as output appears:**

```
🛰️  === NASA FIRMS Fire Detection Simulation ===

📡 Data Deliverer (deployer): 0x...
🔗 Oracle Address: 0x...

🔥 === Simulating NASA FIRMS Fire Detection ===
📡 VIIRS-SNPP and MODIS satellites scanning Northern California...

🔥 Fire Detection #1:
   Location: 38.50°N, 121.50°W
   Confidence: 95% (HIGH) ✅
   Status: ⚠️  INSIDE DEFAULT COVERAGE AREA
```

**You say:** *"NASA satellites detect fires. The first one is at 38.5°N, -121.5°W with 95% confidence. That's inside our farmer's coverage area!"*

```
🔥 Fire Detection #2:
   Location: 38.52°N, 121.48°W
   Confidence: 88% (HIGH) ✅
   Status: ⚠️  INSIDE DEFAULT COVERAGE AREA

📤 Pushing fire data to blockchain oracle...
✅ Fire data pushed successfully!
```

**You say:** *"The oracle confirms fires have been detected in the insured area."*

---

### Option 2: Complete End-to-End Demo

Use this to show the complete flow from start to finish:

```powershell
cd F:\W3\torq
pnpm run demo:complete
```

**Narrate through all 4 steps as they appear:**

#### Step 1: Creating Insurance Policy
```
📋 STEP 1: Creating Insurance Policy
👨‍🌾 Farmer's Property: My California Farm
📍 Coverage Area: 38.00°N to 39.00°N, 121.00°W to 122.00°W
💰 Premium: 0.05 ETH
🛡️  Coverage: 5.0 ETH (100x multiplier)
✅ Policy created successfully!
📝 Policy ID: 1
```

**You say:** *"The simulation shows our policy in the system."*

#### Step 2: Simulating Fire Detection
```
🛰️  STEP 2: Simulating Fire Detection (NASA FIRMS Data)
🔥 Fire Detection #1:
   Location: 38.50°N, 121.50°W
   Confidence: 95% ⚠️
   Status: INSIDE COVERAGE AREA ✅

🔥 Fire Detection #2:
   Location: 38.52°N, 121.48°W
   Confidence: 78% ⚠️
   Status: INSIDE COVERAGE AREA ✅

✅ Fire data pushed successfully!
🔥 Active fires in policy area: true
📈 Fire count: 2
```

**You say:** *"NASA satellites detect two fires inside the coverage area!"*

#### Step 3: Processing Insurance Claim
```
💰 STEP 3: Processing Insurance Claim
👤 User balance BEFORE claim: 1.95 ETH
🔄 Auto-processing claim based on oracle data...
✅ Claim processed!

👤 User balance AFTER claim: 6.95 ETH

🎉 ═══════════════════════════════════════════════════
✅ CLAIM PAID SUCCESSFULLY!
💰 Payout amount: 5.0 ETH
⚡ Processing time: < 1 minute
🎉 ═══════════════════════════════════════════════════
```

**You say:** *"Instant payout! The farmer receives 5 ETH automatically. From fire detection to payout: less than 1 minute. Compare that to 3-6 months with traditional insurance."*

---

## 🌐 Scene 6: Show Proof on Tenderly (1 minute)

### Screen: Open Tenderly Explorer

Navigate to:
```
https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b
```

**You say:** *"Everything is verifiable onchain. Let me show you the Tenderly explorer."*

---

### Show Recent Transactions

**Actions:**
- Click on the most recent transactions
- Show the transaction list

**You say:** *"Here's the policy creation transaction."*

**Transactions to point out:**
1. **PolicyCreated** - When policy was created from frontend
2. **pushWildfireData** - When NASA fire data was pushed to oracle
3. **autoProcessClaim** - When claim was automatically processed
4. **ClaimPaid** - When ETH was transferred to farmer

---

### Show Contract Events

**Actions:**
- Click on the claim processing transaction
- Navigate to "Events" tab

**You say:** *"You can see the PolicyCreated event followed by the ClaimPaid event. All transparent and verifiable."*

**Events to highlight:**
- **PolicyCreated**
  - `policyId`: 1
  - `policyholder`: 0x...
  - `premium`: 0.05 ETH
  - `coverageAmount`: 5.0 ETH

- **AutomaticTrigger**
  - Shows fire was automatically detected

- **ClaimPaid**
  - `policyId`: 1
  - `amount`: 5.0 ETH
  - `policyholder`: 0x...

---

### Show State Changes

**Actions:**
- Show the "State Changes" tab
- Point out the balance changes

**You say:** *"And here's the actual ETH transfer - 5 ETH moved from the insurance contract to the farmer's wallet automatically."*

**State changes to highlight:**
- Contract balance decreased by 5 ETH
- User balance increased by 5 ETH
- Policy status changed to "ClaimPaid"

---

## 🎯 Alternative: Frontend Claims Flow

After running `pnpm run simulate:fires`, you can also demonstrate the frontend claims section:

### Screen: Frontend http://localhost:3000

**Actions:**
1. Click **"Claims"** in navigation
2. See your policy with **🔥 FIRE DETECTED!** alert
3. Show the detected fires list
4. Click **"CLAIM NOW - Fire Detected!"** button

**You say:** *"The frontend automatically detects the fires pushed to the oracle. In demo mode, it simulates the claim processing. In production, this would call the smart contract."*

**Result:**
- Processing overlay appears
- Success modal shows:
  - Number of fires detected
  - Fire locations and confidence
  - Payout amount
- Policy updates to "Claimed" status

---

## 📊 Key Talking Points Throughout Demo

### Traditional Insurance Problems:
- ❌ 3-6 month claim processing times
- ❌ Complex paperwork and claim disputes
- ❌ Manual claim adjusters needed
- ❌ Lack of transparency

### Our Solution Benefits:
- ✅ **< 1 minute** payout time
- ✅ **No paperwork** - just smart contracts
- ✅ **Automated** - no human intervention
- ✅ **Transparent** - verifiable on blockchain
- ✅ **Real data** - powered by NASA satellites
- ✅ **Trustless** - code executes automatically

---

## 🔧 Technical Flow Summary

```
1. User creates policy from frontend
   └─> Smart contract: WildfireInsurance.createPolicy()
   └─> Stores policy with coverage area

2. NASA satellites detect fire
   └─> CRE workflow fetches NASA FIRMS data
   └─> Oracle: SatelliteOracle.pushWildfireData()
   └─> Stores fire coordinates onchain

3. Claim processing triggered
   └─> Insurance: autoProcessClaim(policyId)
   └─> Checks oracle.checkActiveFire()
   └─> If fire in area → approve claim
   └─> Transfer ETH to policyholder

4. All verifiable on Tenderly
   └─> Events: PolicyCreated, ClaimPaid
   └─> State changes: ETH transfers
   └─> Transaction history
```

---

## 🎬 Quick Reference Commands

```powershell
# Start frontend
cd F:\W3\torq\frontend
node server.js

# Push fire data only (after creating policy from frontend)
cd F:\W3\torq
pnpm run simulate:fires

# Complete end-to-end demo (creates policy + fires + claim)
pnpm run demo:complete

# Original simulation script
pnpm run simulate
```

---

## 💡 Tips for Smooth Demo

1. **Pre-setup checklist:**
   - [ ] Frontend running on http://localhost:3000
   - [ ] MetaMask installed and unlocked
   - [ ] Tenderly network added to MetaMask
   - [ ] Test wallet has enough ETH (at least 0.1 ETH)
   - [ ] Contracts deployed to Tenderly

2. **Have these tabs open:**
   - Frontend: http://localhost:3000
   - Tenderly Explorer: https://dashboard.tenderly.co/...
   - PowerShell terminal ready

3. **Narration Flow:**
   - Explain what you're about to do
   - Execute the action
   - Explain what just happened
   - Connect to the bigger picture

4. **Pacing:**
   - Don't rush through transactions
   - Use loading times to narrate benefits
   - Pause at key moments for emphasis

---

## 🎯 Demo Success Criteria

✅ Policy created with correct parameters  
✅ Fires detected in coverage area  
✅ Claim automatically processed  
✅ ETH transferred to user  
✅ All visible on Tenderly explorer  
✅ Time from fire detection to payout < 1 minute  

---

## 🐛 Troubleshooting

**Problem:** MetaMask not showing transaction
- **Solution:** Check Tenderly network is selected in MetaMask

**Problem:** Fire not detected
- **Solution:** Verify coordinates match (38-39°N, 121-122°W)

**Problem:** Claim not processing
- **Solution:** Check policy is Active status, not expired

**Problem:** Frontend not updating
- **Solution:** Refresh page after running simulation

---

## 📝 Notes

- The demo uses **simulated fire data** matching NASA FIRMS format
- In production, this connects to **real NASA satellite feeds**
- The oracle design supports **Chainlink CRE workflows**
- All contracts deployed on **Tenderly Virtual TestNet**
- Frontend supports both **demo mode** and **real blockchain mode**

**Good luck with your presentation! 🚀**
