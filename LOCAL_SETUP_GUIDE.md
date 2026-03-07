# 🚀 LOCAL SETUP GUIDE

## Current Status: ✅ Contracts Deployed Successfully

Your wildfire insurance platform is now running on a **local Hardhat network**.

### 📋 Deployed Contracts

- **WildfireInsurance**: `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512`
- **SatelliteOracle**: `0x5FbDB2315678afecb367f032d93F642f64180aa3`
- **Network**: Hardhat Local (Chain ID: 31337)
- **RPC URL**: `http://127.0.0.1:8545`

---

## 🔧 Step 1: Keep Hardhat Node Running

The Hardhat node is already running in the background. If it stops, restart it with:

```powershell
npx hardhat node
```

Keep this terminal window open!

---

## 🦊 Step 2: Configure MetaMask for Local Network

### Add Localhost Network to MetaMask:

1. Open MetaMask
2. Click network dropdown (top)
3. Click "Add Network" → "Add a network manually"
4. Enter these details:
   - **Network Name**: Hardhat Local
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: ETH
5. Click "Save"
6. Switch to "Hardhat Local" network

### Import a Test Account (Optional but Recommended):

MetaMask won't show your existing account's test ETH from Hardhat. Import Hardhat Account #0:

1. In MetaMask, click account icon → "Import Account"
2. Paste this private key:
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
3. This account has **10,000 ETH** for testing!

> ⚠️ **IMPORTANT**: This is a PUBLIC test key. NEVER use it on mainnet!

---

## 🌐 Step 3: Start Frontend Server

```powershell
cd frontend
node server.js
```

Open browser to: **http://localhost:3000**

---

## 🎯 Step 4: Test the Application

### Create a Policy:

1. **Connect Wallet** (MetaMask on Hardhat Local network)
2. Enter **Coverage Area** (use defaults or click "Use My Location")
3. Set **Premium** (e.g., 0.05 ETH)
4. Set **Duration** (e.g., 90 days)
5. Click **"Create Policy"**
6. Approve transaction in MetaMask
7. Your policy should appear in **"My Policies"** section

### Simulate Fire Detection:

After creating a policy, push fire data to trigger claims:

```powershell
cd ..
npx hardhat run scripts/simulate-fires-only.js --network localhost
```

### Process Claims:

1. Go to **Claims** section in the frontend
2. You should see fire alerts for policies in affected areas
3. Click **"Process Claim"** to trigger automatic payout

---

## 🐛 Troubleshooting

### "Error loading policies" or "transaction failed"

**Solution**: Make sure you're on the correct network:
- MetaMask should show **"Hardhat Local"**
- Chain ID should be **31337**
- Frontend console should show: `Contract address: 0xe7f172...`

### "Nonce too high" or "transaction underpriced"

**Solution**: Reset MetaMask account:
1. MetaMask → Settings → Advanced
2. Scroll to "Clear activity tab data"
3. Click "Clear" and confirm

### Hardhat node stopped

**Solution**: Restart the node and redeploy:
```powershell
npx hardhat node  # Terminal 1 (keep open)

# Terminal 2:
npx hardhat run scripts/deploy.js --network localhost
```

Then **refresh the browser page**.

---

## 📊 Verify Contract Status

Check if contracts are working:

```powershell
npx hardhat run scripts/check-contract.js --network localhost
```

Should show:
- ✅ Owner address
- ✅ Min Premium: 0.01 ETH
- ✅ Contract Balance: 1.0 ETH
- ✅ Gas Estimate: ~343,350

---

## 🎬 Complete Demo Workflow

### Full End-to-End Test:

```powershell
# 1. Make sure Hardhat node is running
npx hardhat node

# 2. Deploy contracts (if not already done)
npx hardhat run scripts/deploy.js --network localhost

# 3. Start frontend (new terminal)
cd frontend
node server.js

# 4. In browser (http://localhost:3000):
#    - Connect MetaMask
#    - Create policy with 0.05 ETH premium
#    - Note the policy ID

# 5. Push fire data (new terminal)
cd ..
npx hardhat run scripts/simulate-fires-only.js --network localhost

# 6. Process claim:
#    - Go to Claims section in frontend
#    - See fire alerts
#    - Click "Process Claim"
#    - Check MetaMask for payout (0.05 ETH * 100 = 5 ETH coverage)
```

---

## 💡 Key Features Working:

- ✅ Policy creation with MetaMask
- ✅ Premium payment in ETH
- ✅ NASA FIRMS fire data simulation
- ✅ Automatic fire detection in coverage areas
- ✅ Claims processing
- ✅ Automatic payouts
- ✅ Real-time policy dashboard
- ✅ Visual fire alerts

---

## 📝 Network Configuration Summary

| Setting | Value |
|---------|-------|
| Network | Hardhat Local |
| Chain ID | 31337 |
| RPC URL | http://127.0.0.1:8545 |
| Insurance Contract | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| Oracle Contract | 0x5FbDB2315678afecb367f032d93F642f64180aa3 |
| Min Premium | 0.01 ETH |
| Coverage Multiplier | 100x |
| Test Account Balance | 10,000 ETH |

---

## 🎉 You're All Set!

Your wildfire insurance platform is ready to demo. Create policies, simulate fires, and process claims!

**Questions?** Check the console logs in your browser (F12) for detailed debugging information.
