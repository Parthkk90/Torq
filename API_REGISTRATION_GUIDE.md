# 🔑 API Registration Guide - Step-by-Step Instructions

Complete walkthrough for registering and obtaining all required API keys for the Satellite Data Verification Oracle Network project.

**Estimated Total Time:** 45-60 minutes  
**Cost:** $0 (All free tiers)

---

## 📋 Registration Order (Recommended)

Follow this order to minimize wait times (some APIs send confirmation emails):

1. ✅ NASA Earthdata + FIRMS (10 min) - *Instant API key*
2. ✅ Sentinel Hub (15 min) - *Instant credentials*
3. ✅ NOAA Weather API (0 min) - *No registration needed!*
4. ✅ Alchemy (5 min) - *Instant API keys*
5. ✅ Tenderly (10 min) - *Instant access*
6. ✅ OpenWeatherMap (5 min) - *Optional backup*

---

## 1️⃣ NASA FIRMS (Fire Information for Resource Management System)

### What You'll Get:
- **MAP_KEY** - Used for wildfire detection API calls

### Registration Steps:

#### Step 1: Create NASA Earthdata Account
1. Go to: **https://urs.earthdata.nasa.gov/users/new**
2. Click **"Register for an Earthdata Login"**
3. Fill out the form:
   - Username: Choose a username (e.g., `yourname_satellite`)
   - Email: Your email address
   - Password: Strong password (save in password manager)
   - Confirm password
   - Security question & answer
4. Agree to terms and conditions
5. Click **"Register for Earthdata Login"**
6. Check your email for verification link
7. Click verification link to activate account

#### Step 2: Request FIRMS API Key
1. Go to: **https://firms.modaps.eosdis.nasa.gov/api/**
2. Click **"Get MAP_KEY"** or **"Request API Key"**
3. Log in with your Earthdata credentials (from Step 1)
4. Fill out the request form:
   - First Name
   - Last Name
   - Email (use same as Earthdata account)
   - Organization: "Chainlink Hackathon Project"
   - Application: "Satellite Data Oracle Network"
   - Purpose: "Academic/Research - Parametric insurance oracle"
5. Click **"Submit Request"**
6. **You'll receive your MAP_KEY immediately via email** (check spam folder)

#### Step 3: Test Your API Key
```bash
# Replace YOUR_MAP_KEY with the key from your email
curl "https://firms.modaps.eosdis.nasa.gov/api/area/csv/YOUR_MAP_KEY/VIIRS_SNPP_NRT/-120,35,-115,40/1"

# Expected output: CSV data with fire detections (or empty if no fires)
# Example:
# latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,...
# 36.123,-119.456,345.2,0.4,0.4,2024-03-05,1234,N,95,...
```

#### Troubleshooting:
- **Error: "Invalid MAP_KEY"** → Check you copied the entire key from email
- **Error: "Request limit exceeded"** → You're over 100 requests/day, wait 24hrs
- **No data returned** → Normal if no fires in that region, try different coordinates

### Save These Values:
```bash
NASA_FIRMS_API_KEY=your_actual_map_key_here
```

---

## 2️⃣ Copernicus Sentinel Hub

### What You'll Get:
- **INSTANCE_ID** - Configuration instance identifier
- **CLIENT_ID** - OAuth client ID
- **CLIENT_SECRET** - OAuth client secret

### Registration Steps:

#### Step 1: Create Sentinel Hub Account
1. Go to: **https://www.sentinel-hub.com/**
2. Click **"Sign Up"** (top right)
3. Choose **"Start Free Trial"** (30,000 processing units/month)
4. Fill out registration:
   - Email address
   - Password (save in password manager)
   - First & Last name
   - Company/Organization: "Independent Developer" or "Chainlink Hackathon"
   - Country
5. Agree to terms
6. Click **"Create Account"**
7. Check email for verification link
8. Click verification link

#### Step 2: Create Configuration Instance
1. Log into dashboard: **https://apps.sentinel-hub.com/dashboard/**
2. Navigate to **"Configuration Utility"** (left sidebar)
3. Click **"Create new configuration"**
4. Configuration settings:
   - Name: "Satellite Oracle NDVI"
   - Layers:
     - Click **"Add Layer"**
     - Name: "NDVI"
     - Data source: **Sentinel-2 L2A**
     - Evalscript: Use the default NDVI script or paste:
       ```javascript
       //VERSION=3
       function setup() {
         return {
           input: ["B04", "B08", "dataMask"],
           output: { bands: 1, sampleType: "FLOAT32" }
         };
       }
       function evaluatePixel(sample) {
         let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
         return [ndvi];
       }
       ```
5. Click **"Save"**
6. **Copy the Instance ID** - It's shown at the top of your configuration
   - Format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

#### Step 3: Generate OAuth Credentials
1. Still in dashboard, go to **"User Settings"** (top right profile icon)
2. Click **"OAuth clients"** tab
3. Click **"Create new OAuth client"**
4. OAuth client settings:
   - Name: "Satellite Oracle Backend"
   - Grant type: **Client Credentials**
   - Redirect URIs: Leave empty (not needed for backend)
5. Click **"Create"**
6. **Important:** Copy both values immediately (they won't be shown again):
   - **Client ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
   - **Client Secret**: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

#### Step 4: Test Your Credentials
```bash
# Get OAuth access token
curl -X POST https://services.sentinel-hub.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=YOUR_CLIENT_ID" \
  -d "client_secret=YOUR_CLIENT_SECRET"

# Expected output (JSON):
# {
#   "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "expires_in": 3600,
#   "token_type": "bearer"
# }

# Save the access_token, then test an API call:
export TOKEN="paste_your_access_token_here"

curl -X POST https://services.sentinel-hub.com/api/v1/statistics \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "bounds": {
        "bbox": [-120, 35, -115, 40]
      },
      "data": [{
        "type": "sentinel-2-l2a",
        "dataFilter": {
          "timeRange": {
            "from": "2024-03-01T00:00:00Z",
            "to": "2024-03-05T23:59:59Z"
          }
        }
      }]
    }
  }'

# Should return JSON with statistics
```

#### Troubleshooting:
- **Error: "Invalid client credentials"** → Double-check CLIENT_ID and CLIENT_SECRET
- **Error: "Insufficient processing units"** → Check your quota in dashboard
- **401 Unauthorized** → Your access token expired (they last 1 hour), request a new one

### Save These Values:
```bash
SENTINEL_HUB_INSTANCE_ID=your_instance_id_here
SENTINEL_HUB_CLIENT_ID=your_client_id_here
SENTINEL_HUB_CLIENT_SECRET=your_client_secret_here
```

---

## 3️⃣ NOAA Weather API

### What You'll Get:
- **Nothing!** - No API key required ✅

### "Registration" Steps:

#### No Registration Needed!
The NOAA Weather API is completely open and requires no authentication.

**Best Practice:** Include a User-Agent header to identify your application.

#### Test the API:
```bash
# Test active weather alerts
curl -H "User-Agent: SatelliteOracle/1.0 (yourname@email.com)" \
  "https://api.weather.gov/alerts/active?area=CA&severity=Severe"

# Expected output: GeoJSON with active alerts
# If no severe alerts, you'll get an empty features array

# Test a specific point forecast
curl -H "User-Agent: SatelliteOracle/1.0 (yourname@email.com)" \
  "https://api.weather.gov/points/39.7456,-97.0892"

# Should return forecast office details
```

#### Troubleshooting:
- **Error 403 Forbidden** → Add User-Agent header (required by NOAA)
- **Error 500** → NOAA servers sometimes have issues, retry after a few minutes
- **Empty results** → Normal if no active alerts in the region

### Save These Values:
```bash
# No API key needed!
# Just remember to include User-Agent header in all requests
```

---

## 4️⃣ Alchemy (RPC Provider)

### What You'll Get:
- **API_KEY** - Used for Ethereum, Polygon, Arbitrum, Base, Optimism testnets

### Registration Steps:

#### Step 1: Create Alchemy Account
1. Go to: **https://www.alchemy.com/**
2. Click **"Sign Up"** or **"Get Started Free"**
3. Sign up with:
   - Email + Password, OR
   - Google account, OR
   - GitHub account
4. Verify email if using email signup

#### Step 2: Create Apps for Each Network
You'll create separate apps for each blockchain network you need.

##### Ethereum Sepolia App:
1. Click **"+ Create new app"**
2. Settings:
   - Name: "Satellite Oracle - Ethereum"
   - Chain: **Ethereum**
   - Network: **Sepolia** (testnet)
3. Click **"Create app"**
4. Click on the app name to view details
5. Click **"View Key"**
6. **Copy the API KEY** (not the HTTPS URL, just the key part)
   - Format: `AbCdEfGhIjKlMnOpQrStUvWxYz123456`

##### Polygon Amoy App:
1. Click **"+ Create new app"**
2. Settings:
   - Name: "Satellite Oracle - Polygon"
   - Chain: **Polygon**
   - Network: **Amoy** (new testnet, replaces Mumbai)
3. Click **"Create app"**
4. Copy API KEY

##### Arbitrum Sepolia App (Optional):
1. Repeat process for Arbitrum Sepolia if needed

##### Base Sepolia App (Optional):
1. Repeat process for Base Sepolia if needed

#### Step 3: Test Your RPC Endpoints
```bash
# Test Ethereum Sepolia
curl https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Expected output:
# {"jsonrpc":"2.0","id":1,"result":"0x123456"}  (hex block number)

# Test Polygon Amoy
curl https://polygon-amoy.g.alchemy.com/v2/YOUR_API_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
```

#### Troubleshooting:
- **Error: "Invalid API key"** → Check you copied the entire key
- **Error: "Network not supported"** → Make sure you created app for correct network
- **Slow response** → Normal for first request, subsequent ones are faster

### Save These Values:
```bash
ETHEREUM_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
POLYGON_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_API_KEY
ARBITRUM_RPC_URL=https://arb-sepolia.g.alchemy.com/v2/YOUR_API_KEY
BASE_RPC_URL=https://base-sepolia.g.alchemy.com/v2/YOUR_API_KEY
```

---

## 5️⃣ Tenderly (Virtual TestNets)

### What You'll Get:
- **ACCESS_KEY** - API access key for CLI
- **PROJECT_NAME** - Your project identifier
- **USERNAME** - Your account username
- **RPC_URL** - Virtual TestNet RPC endpoint

### Registration Steps:

#### Step 1: Create Tenderly Account
1. Go to: **https://dashboard.tenderly.co/register**
2. Sign up with:
   - Email + Password, OR
   - GitHub (recommended for developers), OR
   - Google
3. Verify email if using email signup

#### Step 2: Create Project
1. After login, click **"Create Project"**
2. Project settings:
   - Name: "satellite-oracle-network"
   - Type: **Personal** (or create organization if preferred)
3. Click **"Create"**
4. **Note your PROJECT_NAME** - shown in dashboard URL
   - Format: `https://dashboard.tenderly.co/yourname/satellite-oracle-network`

#### Step 3: Generate Access Key
1. Click your profile icon (top right)
2. Go to **"Settings"**
3. Click **"Authorization"** tab
4. Click **"Generate Access Token"**
5. Token settings:
   - Name: "Hackathon CLI Access"
   - Permissions: **Full Access** (for development)
6. Click **"Generate"**
7. **Copy the access key immediately** (won't be shown again)
   - Format: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

#### Step 4: Create Virtual TestNet
1. In dashboard, go to **"Virtual TestNets"** (left sidebar)
2. Click **"Create Virtual TestNet"**
3. Settings:
   - Name: "Satellite Oracle Testnet"
   - Network: **Ethereum Mainnet** (we'll fork mainnet state)
   - Chain ID: **1** (Ethereum mainnet ID)
   - Fork Mode: **Latest Block**
4. Click **"Create"**
5. Wait 10-20 seconds for testnet to spin up
6. **Copy the RPC URL** from the overview page
   - Format: `https://virtual.mainnet.rpc.tenderly.co/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

#### Step 5: Install & Configure Tenderly CLI
```bash
# Install CLI
npm install -g @tenderly/cli

# Login with access key
tenderly login --access-key YOUR_ACCESS_KEY

# Verify connection
tenderly whoami
# Should show: Account: yourname

# Initialize in your project directory
cd your-project
tenderly init
# Select your project when prompted
```

#### Step 6: Test Virtual TestNet
```bash
# Get current block number
curl $TENDERLY_RPC_URL \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# Get ETH balance of Vitalik's address (should have real mainnet balance)
curl $TENDERLY_RPC_URL \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_getBalance",
    "params":["0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045","latest"],
    "id":1
  }'

# Should return a large hex number (Vitalik has millions of ETH)
```

#### Troubleshooting:
- **CLI login fails** → Make sure you copied entire access key
- **Virtual TestNet creation fails** → Check you have available quota (free tier: 3 concurrent)
- **RPC returns 404** → TestNet may still be initializing, wait 30 seconds

### Save These Values:
```bash
TENDERLY_ACCESS_KEY=your_access_key_here
TENDERLY_PROJECT=satellite-oracle-network
TENDERLY_USERNAME=yourname
TENDERLY_RPC_URL=https://virtual.mainnet.rpc.tenderly.co/your_testnet_id
```

---

## 6️⃣ OpenWeatherMap (Optional Backup)

### What You'll Get:
- **API_KEY** - Used for global weather data backup

### Registration Steps:

#### Step 1: Create Account
1. Go to: **https://home.openweathermap.org/users/sign_up**
2. Fill out form:
   - Username
   - Email
   - Password
3. Agree to terms
4. Click **"Create Account"**
5. Verify email

#### Step 2: Get API Key
1. Log in to: **https://home.openweathermap.org/**
2. Click **"API keys"** tab
3. Default API key should already exist
4. **Copy the API key**
   - Format: `abcdef1234567890abcdef1234567890`
5. **Note:** API key takes ~10 minutes to activate

#### Step 3: Test API
```bash
# Wait 10 minutes after signup, then test:
curl "https://api.openweathermap.org/data/2.5/weather?lat=35&lon=-120&appid=YOUR_API_KEY"

# Expected output: JSON with weather data
```

### Save These Values:
```bash
OPENWEATHER_API_KEY=your_api_key_here
```

---

## 7️⃣ Block Explorer API Keys (Optional)

### Etherscan (Contract Verification)

**Free Tier:** 5 calls/second

1. Go to: **https://etherscan.io/register**
2. Create account
3. Go to **"API Keys"**: https://etherscan.io/myapikey
4. Click **"Add"** to create new key
5. Name: "Satellite Oracle"
6. Copy API key

```bash
ETHERSCAN_API_KEY=your_etherscan_key
```

Repeat for:
- **Polygonscan**: https://polygonscan.com/myapikey
- **Arbiscan**: https://arbiscan.io/myapikey
- **Basescan**: https://basescan.org/myapikey

---

## ✅ Final Verification Checklist

Once you have all API keys, verify everything works:

### Run This Test Script:

```bash
#!/bin/bash
# Save as test-apis.sh and run: bash test-apis.sh

echo "Testing NASA FIRMS API..."
curl -s "https://firms.modaps.eosdis.nasa.gov/api/area/csv/$NASA_FIRMS_API_KEY/VIIRS_SNPP_NRT/-120,35,-115,40/1" | head -5
echo ""

echo "Testing Sentinel Hub OAuth..."
curl -s -X POST https://services.sentinel-hub.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$SENTINEL_HUB_CLIENT_ID" \
  -d "client_secret=$SENTINEL_HUB_CLIENT_SECRET" | jq '.access_token' | head -c 50
echo "..."
echo ""

echo "Testing NOAA API..."
curl -s -H "User-Agent: SatelliteOracle/1.0" \
  "https://api.weather.gov/alerts/active?area=CA" | jq '.features | length'
echo ""

echo "Testing Alchemy RPC..."
curl -s https://eth-sepolia.g.alchemy.com/v2/$ALCHEMY_API_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' | jq '.result'
echo ""

echo "Testing Tenderly Virtual TestNet..."
curl -s $TENDERLY_RPC_URL \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' | jq '.result'
echo ""

echo "All APIs tested! ✅"
```

### Expected Results:
- ✅ NASA FIRMS: CSV data or error (no fires)
- ✅ Sentinel Hub: Access token (long string)
- ✅ NOAA: Number of active alerts
- ✅ Alchemy: Hex block number
- ✅ Tenderly: Hex block number

---

## 🔐 Security Checklist

Before proceeding:

- [ ] All API keys stored in `.env` file
- [ ] `.env` added to `.gitignore`
- [ ] API keys saved in password manager (e.g., 1Password, Bitwarden)
- [ ] No API keys committed to Git
- [ ] Testnet-only wallets created (no mainnet funds)
- [ ] Private keys stored securely offline

---

## 📞 Support Contacts

If you encounter issues during registration:

### NASA FIRMS:
- Email: support@earthdata.nasa.gov
- Usually responds within 24 hours

### Sentinel Hub:
- Support Portal: https://forum.sentinel-hub.com/
- Email: info@sentinel-hub.com

### NOAA:
- No support needed (open API)
- Status: https://www.weather.gov/

### Alchemy:
- Discord: https://discord.com/invite/alchemy
- Docs: https://docs.alchemy.com/

### Tenderly:
- Discord: Available in dashboard
- Docs: https://docs.tenderly.co/

---

## 🎯 Next Steps

After completing all registrations:

1. ✅ Fill in your `.env` file with all API keys
2. ✅ Run the test script above to verify everything works
3. ✅ Proceed to smart contract development
4. ✅ Build CRE workflows
5. ✅ Win the hackathon! 🏆

---

**Completion Time:** You should be able to complete all registrations in under 1 hour.

**Ready to build!** 🚀
