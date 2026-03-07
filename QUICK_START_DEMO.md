# 🚀 Quick Start Guide - Demo Setup

## Pre-Demo Checklist (5 minutes before presentation)

### 1. Terminal Setup
Open 2 PowerShell terminals:

**Terminal 1 - Frontend:**
```powershell
cd F:\W3\torq\frontend
node server.js
```
✅ Should show: `Server running on http://localhost:3000`

**Terminal 2 - Simulation:**
```powershell
cd F:\W3\torq
# Ready to run commands
```

### 2. Browser Setup
Open these tabs:
- 🌐 Frontend: http://localhost:3000
- 🔗 Tenderly: https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b

### 3. MetaMask Setup
- ✅ MetaMask extension installed
- ✅ Unlocked and ready
- ✅ Tenderly Virtual TestNet (Chain ID: 9991) added
- ✅ Account has > 0.1 ETH

---

## 🎬 Demo Execution (3 Simple Steps)

### Step 1: Create Policy (Frontend)
**Time: 30 seconds**

1. Open http://localhost:3000
2. Click "Connect Wallet" → Confirm in MetaMask
3. Use DEFAULT values (don't change anything!)
4. Click "Create Policy (Pay 0.05 ETH)" → Confirm
5. Wait for success ✅

**Note Policy ID:** _____ (you'll need this)

---

### Step 2: Simulate NASA Fire Detection (Terminal)
**Time: 15 seconds**

In Terminal 2, run:
```powershell
pnpm run simulate:fires
```

**Watch for:**
```
🔥 Fire Detection #1: 38.50°N, 121.50°W - 95% confidence ✅
🔥 Fire Detection #2: 38.52°N, 121.48°W - 88% confidence ✅
✅ Fire data pushed successfully!
```

---

### Step 3: Process Claim (Frontend)
**Time: 30 seconds**

1. Go back to frontend (auto-refreshes every 10 sec)
2. Click "Claims" in navigation
3. See **🔥 FIRE DETECTED!** alert
4. Click "CLAIM NOW - Fire Detected!" button
5. Confirm and celebrate! 🎉

**Expected:** 
- Alert shows "Claim Successful! 5.0 ETH has been sent"
- Check balance increased by 5 ETH

---

## 🎯 Alternative: All-in-One Demo

If you want to run everything from terminal (creates policy + detects fires + processes claim):

```powershell
pnpm run demo:complete
```

**Use this for:**
- Quick testing before presentation
- Showing complete backend flow
- When frontend demo has issues

---

## 📊 Key Numbers to Remember

| Metric | Value | Compare To |
|--------|-------|------------|
| Premium | 0.05 ETH | ~$125 (at $2500/ETH) |
| Coverage | 5.0 ETH | ~$12,500 |
| Multiplier | 100x | Traditional: 10-20x |
| Payout Time | < 1 min | Traditional: 3-6 months |
| Paperwork | 0 forms | Traditional: 10+ forms |

---

## 🗣️ Key Talking Points

### Problem (Traditional Insurance):
- **3-6 months** claim processing
- **Manual** verification needed  
- **Disputes** common
- **Opaque** process

### Solution (Our Platform):
- **< 1 minute** automatic payout
- **0 paperwork** - smart contracts only
- **No disputes** - code is law
- **100% transparent** - blockchain verifiable
- **Real data** - NASA satellites

---

## 🐛 Quick Troubleshooting

### Frontend not loading?
```powershell
cd F:\W3\torq\frontend
node server.js
```

### MetaMask wrong network?
- Network should show "Tenderly Virtual TestNet"
- Chain ID: 9991
- If wrong, click network dropdown and switch

### No fires detected?
- Did you use DEFAULT coordinates? (38-39°N, 121-122°W)
- Did you run `pnpm run simulate:fires`?
- Check terminal output confirms fire push

### Claim not processing?
- Wait 10 seconds for auto-refresh
- Or refresh browser page
- Check Claims section shows fire alert

---

## 📸 Screenshot Checklist

Before demo, verify these screens look good:

1. ✅ Frontend home page with form
2. ✅ MetaMask connection screen
3. ✅ Success modal after policy creation
4. ✅ Terminal output with fire detection
5. ✅ Claims section with fire alert
6. ✅ Tenderly explorer with transactions

---

## ⏱️ Timing Guide

**Total Demo: ~4 minutes**

- Policy Creation: 1 min
- Fire Simulation: 1 min  
- Claim Processing: 1 min
- Tenderly Walkthrough: 1 min

Add buffer: **5 minutes total**

---

## 🎯 Demo Success = All Green

- ✅ Wallet connected
- ✅ Policy created (ID: ___)
- ✅ Fires pushed to oracle
- ✅ Claim processed
- ✅ ETH received
- ✅ Visible on Tenderly

---

## 📝 Backup Plans

### Plan A: Full Frontend Demo (Recommended)
- Create policy from frontend
- Run simulate:fires
- Process claim from frontend

### Plan B: Terminal Only
- Run `pnpm run demo:complete`
- Show terminal output
- Show Tenderly transactions

### Plan C: Frontend Demo Mode
- Use frontend without blockchain
- Shows UI/UX flow
- Explain "real version would call smart contracts"

---

## 🔗 Quick Links

**Frontend:** http://localhost:3000

**Tenderly:** https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b

**Contract Addresses:**
- Insurance: (check deployments.json)
- Oracle: (check deployments.json)

---

## 🎬 Last Minute Check (2 min before)

```powershell
# Quick test
cd F:\W3\torq
pnpm run demo:complete
```

If you see:
```
✅ CLAIM PAID SUCCESSFULLY!
💰 Payout amount: 5.0 ETH
```

**You're ready to go! 🚀**

---

## 💡 Pro Tips

1. **Speak slowly** - let transactions confirm
2. **Narrate actions** - "Now I'm clicking..."
3. **Explain benefits** - "Notice how fast this is..."
4. **Show Tenderly** - makes it real and verifiable
5. **Stay calm** - if something fails, use backup plan

**You've got this! 🌟**
