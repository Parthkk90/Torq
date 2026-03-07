# ✅ QUICK FIX - MetaMask Network Setup

## ⚠️ Current Issue

Your browser is trying to connect to contracts on a **different network** than where they're deployed.

**Contracts are deployed to:** Hardhat Local (Chain ID 31337)  
**Your MetaMask is on:** Different network

---

## 🔧 Solution (2 minutes)

### Step 1: Add Hardhat Local Network to MetaMask

1. **Open MetaMask** extension
2. Click the **network dropdown** at the top
3. Click **"Add Network"** or **"Add a network manually"**
4. Enter these exact details:

```
Network Name:     Hardhat Local
RPC URL:          http://127.0.0.1:8545
Chain ID:         31337
Currency Symbol:  ETH
```

5. Click **"Save"**

---

### Step 2: Switch to Hardhat Local Network

1. Click **network dropdown** in MetaMask (top)
2. Select **"Hardhat Local"**
3. You should see **"Hardhat Local"** displayed at the top

---

### Step 3: Import Test Account (10,000 ETH)

MetaMask won't automatically show balances on Hardhat Local. Import a test account:

1. Click **account icon** → **"Import Account"**
2. Select **"Private Key"**
3. Paste this test key:
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
4. Click **"Import"**

✅ You should now see **~10,000 ETH** balance!

> ⚠️ **CRITICAL**: This is a PUBLIC test key. NEVER use on mainnet or real networks!

---

### Step 4: Refresh Browser

1. Go back to **http://localhost:3000**
2. Press **Ctrl+Shift+R** (or **Cmd+Shift+R**) to hard refresh
3. Click **"Connect Wallet"**

✅ You should now see successful connection messages in console!

---

## 🎯 Verification

After following the steps above, check browser console (F12):

**You should see:**
- ✅ MetaMask detected
- ✅ Ethers.js loaded
- ✅ Wallet connected: 0xf39Fd...
- ✅ Current Chain ID: 31337, Required: 31337
- ✅ Smart contracts initialized

**You should NOT see:**
- ❌ No contract deployed at address
- ❌ Chain ID mismatch

---

## 🐛 Still Having Issues?

### Issue: "Nonce too high" error
**Fix:** MetaMask → Settings → Advanced → "Clear activity tab data"

### Issue: Contracts not found after switching network
**Fix:** 
```powershell
# Make sure Hardhat node is running (should see "Started HTTP...")
# If not, restart it:
npx hardhat node

# Then refresh browser
```

### Issue: Network switch doesn't work automatically
**Fix:** Use manual setup (Step 1 above)

---

## 📊 Quick Status Check

Run this to verify everything:
```powershell
node scripts/check-hardhat-node.js
```

Should show:
- ✅ Hardhat node is RUNNING
- ✅ WildfireInsurance contract found
- ✅ SatelliteOracle contract found

---

## 🚀 After Setup - Create Your First Policy!

Once connected:
1. Enter coverage area (or use defaults)
2. Set premium (e.g., **0.05 ETH**)
3. Set duration (**90 days**)
4. Click **"Create Policy"**
5. Approve in MetaMask
6. Policy appears in **"My Policies"**!

Then simulate fires:
```powershell
npx hardhat run scripts/simulate-fires-only.js --network localhost
```

Navigate to **Claims** section to see fire alerts and process claims!

---

**Time to complete:** ~2 minutes  
**Difficulty:** Easy  
**Result:** Fully working wildfire insurance platform! 🎉
