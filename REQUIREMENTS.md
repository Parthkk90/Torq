# 🛰️ Satellite Data Verification Oracle Network - Requirements Document

## Project Overview
Build a Chainlink CRE-powered oracle network that ingests real-time satellite telemetry and Earth observation data, delivering it verifiably onchain for parametric insurance smart contracts.

---

## 📊 Table of Contents
1. [Required API Services](#required-api-services)
2. [Development Tools](#development-tools)
3. [Blockchain Infrastructure](#blockchain-infrastructure)
4. [Testing & Deployment Tools](#testing--deployment-tools)
5. [Optional Enhancements](#optional-enhancements)
6. [Setup Checklist](#setup-checklist)

---

## 🌐 Required API Services

### 1. NASA FIRMS (Fire Information for Resource Management System)
**Purpose:** Real-time wildfire detection from satellite imagery

**Free Tier Details:**
- **Cost:** 100% Free
- **Rate Limit:** 100 requests per day
- **Data Latency:** ~3 hours from satellite overpass
- **Coverage:** Global
- **Update Frequency:** Every 3 hours

**Registration Process:**
1. Visit: https://firms.modaps.eosdis.nasa.gov/api/
2. Click "Request API Key"
3. Fill out form (requires NASA Earthdata account)
4. Receive API key via email (instant)

**API Endpoint:**
```
https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/VIIRS_SNPP_NRT/{area}/{day_range}
```

**Required Credentials:**
- MAP_KEY (API key from NASA)

**Data Format:** CSV
**Key Fields:** latitude, longitude, brightness, confidence, acq_date, acq_time

**Example Request:**
```bash
curl "https://firms.modaps.eosdis.nasa.gov/api/area/csv/YOUR_MAP_KEY/VIIRS_SNPP_NRT/-120,35,-115,40/1"
```

**Documentation:** https://firms.modaps.eosdis.nasa.gov/api/area/

---

### 2. Copernicus Sentinel Hub
**Purpose:** Satellite imagery and vegetation health monitoring (NDVI)

**Free Tier Details:**
- **Cost:** Free trial (30,000 processing units/month)
- **Rate Limit:** 100 requests per minute
- **Data Latency:** 1-5 days
- **Coverage:** Global
- **Resolution:** 10m per pixel (Sentinel-2)

**Registration Process:**
1. Visit: https://www.sentinel-hub.com/
2. Click "Free Trial" → "Sign Up"
3. Create account (email verification required)
4. Dashboard → Configuration Utility → Create new configuration
5. Copy Instance ID and OAuth credentials

**API Endpoints:**
- Statistical API: `https://services.sentinel-hub.com/api/v1/statistics`
- Process API: `https://services.sentinel-hub.com/api/v1/process`
- OGC WMS: `https://services.sentinel-hub.com/ogc/wms/{INSTANCE_ID}`

**Required Credentials:**
- Instance ID
- Client ID (OAuth)
- Client Secret (OAuth)

**Data Format:** JSON / GeoTIFF / PNG
**Key Metrics:** NDVI (Normalized Difference Vegetation Index), EVI, Moisture Index

**Example Request (Statistical API):**
```javascript
POST https://services.sentinel-hub.com/api/v1/statistics

Headers:
  Authorization: Bearer {access_token}
  Content-Type: application/json

Body: {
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
  },
  "aggregation": {
    "evalscript": "base64_encoded_script",
    "timeRange": {...}
  }
}
```

**Documentation:** https://docs.sentinel-hub.com/

---

### 3. NOAA Weather API (National Weather Service)
**Purpose:** Real-time severe weather alerts and storm tracking

**Free Tier Details:**
- **Cost:** 100% Free (No API key required!)
- **Rate Limit:** Unspecified (reasonable use)
- **Data Latency:** Real-time
- **Coverage:** United States only
- **Update Frequency:** Continuous

**Registration Process:**
- **None required!** Completely open API

**API Endpoints:**
- Active Alerts: `https://api.weather.gov/alerts/active`
- Specific Area: `https://api.weather.gov/alerts/active?area={STATE}`
- Point Forecast: `https://api.weather.gov/points/{lat},{lon}`

**Required Credentials:**
- None (but recommended to include User-Agent header)

**Data Format:** JSON-LD / GeoJSON
**Key Fields:** event, severity, urgency, area_desc, effective, expires

**Example Request:**
```bash
curl -H "User-Agent: SatelliteOracle/1.0 (your@email.com)" \
  "https://api.weather.gov/alerts/active?area=FL&severity=Severe"
```

**Documentation:** https://www.weather.gov/documentation/services-web-api

---

### 4. NASA Earthdata (Optional - Additional Datasets)
**Purpose:** Access to 30+ Earth observation datasets

**Free Tier Details:**
- **Cost:** 100% Free
- **Rate Limit:** Varies by dataset
- **Data Types:** Climate, Weather, Atmosphere, Land, Ocean

**Registration Process:**
1. Visit: https://urs.earthdata.nasa.gov/users/new
2. Create Earthdata Login account
3. Approve applications as needed

**Available Datasets:**
- MODIS (Moderate Resolution Imaging Spectroradiometer)
- AIRS (Atmospheric Infrared Sounder)
- GPM (Global Precipitation Measurement)
- SMAP (Soil Moisture Active Passive)

**Required Credentials:**
- Earthdata Login username
- Earthdata Login password

**Documentation:** https://www.earthdata.nasa.gov/

---

### 5. ESA Copernicus Open Access Hub
**Purpose:** Direct access to Sentinel satellite data (raw imagery)

**Free Tier Details:**
- **Cost:** 100% Free
- **Rate Limit:** 2 concurrent downloads
- **Data Size:** Full scenes (up to 1GB per download)
- **Coverage:** Global

**Registration Process:**
1. Visit: https://scihub.copernicus.eu/dhus/#/self-registration
2. Create account (email verification)
3. Login and access search interface

**API Endpoint:**
```
https://scihub.copernicus.eu/dhus/search
```

**Required Credentials:**
- Username
- Password

**Data Format:** SAFE (Standard Archive Format for Europe)
**Products:** Sentinel-1 (Radar), Sentinel-2 (Optical), Sentinel-3 (Ocean/Land)

**Example Search:**
```bash
curl -u "username:password" \
  "https://scihub.copernicus.eu/dhus/search?q=platformname:Sentinel-2 AND footprint:\"Intersects(POLYGON((...)))\" AND cloudcoverpercentage:[0 TO 30]"
```

**Documentation:** https://scihub.copernicus.eu/userguide/

---

### 6. OpenWeatherMap (Backup Weather Data)
**Purpose:** Alternative weather API with global coverage

**Free Tier Details:**
- **Cost:** Free tier available
- **Rate Limit:** 60 calls/minute, 1,000,000 calls/month
- **Coverage:** Global
- **Update Frequency:** Every 10 minutes

**Registration Process:**
1. Visit: https://home.openweathermap.org/users/sign_up
2. Create account
3. API Keys → Copy default API key

**API Endpoint:**
```
https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={API_KEY}
```

**Required Credentials:**
- API Key

**Documentation:** https://openweathermap.org/api

---

## 🛠️ Development Tools

### 7. Chainlink Runtime Environment (CRE)
**Purpose:** Core orchestration layer for workflows

**Cost:** Free (testnet), Mainnet costs TBD

**Installation:**
```bash
npm install -g @chainlink/cre-cli
```

**Required:**
- Node.js >= 18.0.0
- npm >= 9.0.0

**Documentation:** https://docs.chain.link/chainlink-runtime-environment

---

### 8. Tenderly Virtual TestNets
**Purpose:** Mainnet-forked testing environment

**Free Tier Details:**
- **Cost:** Free tier available (limited resources)
- **Features:** Unlimited faucet, fork any EVM chain, transaction simulation
- **Virtual TestNets:** Up to 3 simultaneous

**Registration Process:**
1. Visit: https://dashboard.tenderly.co/register
2. Create account (GitHub/Google/Email)
3. Create organization
4. Navigate to Virtual TestNets section

**Required Tools:**
```bash
npm install -g @tenderly/cli
tenderly login
```

**Documentation:** https://docs.tenderly.co/virtual-testnets

---

### 9. Development Environment

**Required Software:**

#### Node.js & Package Managers
```bash
# Node.js (v18 or higher)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should be >= v18.0.0
npm --version   # Should be >= 9.0.0
```

#### Solidity Development
```bash
# Hardhat
npm install --save-dev hardhat

# Foundry (alternative)
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

#### Git Version Control
```bash
git --version  # Should be >= 2.30.0
```

---

## 🔗 Blockchain Infrastructure

### 10. RPC Providers

**Required for Testnet/Mainnet Deployment:**

#### Alchemy (Recommended)
- **Cost:** Free tier (300M compute units/month)
- **Registration:** https://www.alchemy.com/
- **Networks:** Ethereum, Polygon, Arbitrum, Optimism, Base
- **Required:** API Key

#### Infura (Alternative)
- **Cost:** Free tier (100K requests/day)
- **Registration:** https://infura.io/
- **Networks:** Ethereum, Polygon, Arbitrum, Optimism
- **Required:** Project ID

#### QuickNode (Alternative)
- **Cost:** Free tier available
- **Registration:** https://www.quicknode.com/
- **Required:** Endpoint URL

**Example .env Configuration:**
```bash
# Alchemy
ETHEREUM_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
POLYGON_RPC_URL=https://polygon-mumbai.g.alchemy.com/v2/YOUR_API_KEY

# Or Infura
ETHEREUM_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
```

---

### 11. Testnet Faucets

**Required for Testing:**

#### Ethereum Sepolia
- Alchemy Faucet: https://sepoliafaucet.com/
- Infura Faucet: https://www.infura.io/faucet/sepolia
- Requires: 0.001 ETH on mainnet (anti-spam)

#### Polygon Mumbai (Deprecated - use Amoy)
- Alchemy Faucet: https://mumbaifaucet.com/
- Free: No requirements

#### Polygon Amoy (New Testnet)
- Faucet: https://faucet.polygon.technology/
- Free: Twitter/Discord verification

#### Arbitrum Sepolia
- Faucet: https://faucet.quicknode.com/arbitrum/sepolia
- Free: Email verification

#### Optimism Sepolia
- Faucet: https://app.optimism.io/faucet
- Free: GitHub verification

#### Base Sepolia
- Faucet: https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet
- Free: Coinbase account

---

### 12. Block Explorers

**For Transaction Verification:**

- Etherscan (Sepolia): https://sepolia.etherscan.io/
- Polygonscan (Amoy): https://amoy.polygonscan.com/
- Arbiscan (Sepolia): https://sepolia.arbiscan.io/
- Optimism Explorer: https://sepolia-optimism.etherscan.io/
- Basescan (Sepolia): https://sepolia.basescan.org/
- Tenderly Explorer: Built into Virtual TestNets dashboard

---

## 🧪 Testing & Deployment Tools

### 13. Testing Frameworks

**Required npm Packages:**
```json
{
  "devDependencies": {
    "hardhat": "^2.19.0",
    "ethers": "^6.9.0",
    "@nomicfoundation/hardhat-toolbox": "^4.0.0",
    "@chainlink/contracts": "^0.8.0",
    "chai": "^4.3.10",
    "mocha": "^10.2.0"
  }
}
```

**Installation:**
```bash
npm install --save-dev hardhat ethers @nomicfoundation/hardhat-toolbox
```

---

### 14. Code Quality Tools

**Linting & Formatting:**
```bash
# Solidity
npm install --save-dev solhint prettier prettier-plugin-solidity

# JavaScript/TypeScript
npm install --save-dev eslint @typescript-eslint/parser
```

**Security Analysis:**
```bash
# Slither (requires Python)
pip3 install slither-analyzer

# Mythril
pip3 install mythril
```

---

## 📦 Complete Package.json

**Recommended project dependencies:**

```json
{
  "name": "satellite-oracle-network",
  "version": "1.0.0",
  "description": "Chainlink CRE-powered satellite data oracle",
  "scripts": {
    "compile": "hardhat compile",
    "test": "hardhat test",
    "deploy": "hardhat run scripts/deploy.js",
    "cre-simulate": "cre simulate",
    "lint": "solhint 'contracts/**/*.sol'"
  },
  "dependencies": {
    "@chainlink/contracts": "^0.8.0",
    "axios": "^1.6.0",
    "dotenv": "^16.3.1",
    "csv-parser": "^3.0.0",
    "geohash": "^1.0.0"
  },
  "devDependencies": {
    "hardhat": "^2.19.0",
    "ethers": "^6.9.0",
    "@nomicfoundation/hardhat-toolbox": "^4.0.0",
    "@tenderly/hardhat-tenderly": "^2.0.0",
    "chai": "^4.3.10",
    "mocha": "^10.2.0",
    "solhint": "^4.0.0",
    "prettier": "^3.1.0",
    "prettier-plugin-solidity": "^1.2.0"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
```

---

## 🔐 Environment Variables

**Required .env file structure:**

```bash
# API Keys - Satellite Data
NASA_FIRMS_API_KEY=your_nasa_map_key_here
SENTINEL_HUB_INSTANCE_ID=your_instance_id_here
SENTINEL_HUB_CLIENT_ID=your_oauth_client_id_here
SENTINEL_HUB_CLIENT_SECRET=your_oauth_client_secret_here
OPENWEATHER_API_KEY=your_openweather_key_here  # Optional

# RPC Providers
ETHEREUM_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
POLYGON_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY
ARBITRUM_RPC_URL=https://arb-sepolia.g.alchemy.com/v2/YOUR_KEY
TENDERLY_RPC_URL=https://virtual.mainnet.rpc.tenderly.co/YOUR_ID

# Tenderly
TENDERLY_ACCESS_KEY=your_tenderly_access_key
TENDERLY_PROJECT=your_project_name
TENDERLY_USERNAME=your_tenderly_username

# Wallet (FOR TESTNET ONLY - Never commit real private keys!)
PRIVATE_KEY=your_testnet_wallet_private_key_here

# Chainlink CRE
CRE_NETWORK=testnet  # or mainnet
CRE_WORKFLOW_ID=your_deployed_workflow_id

# Block Explorers (for verification)
ETHERSCAN_API_KEY=your_etherscan_key  # Optional
POLYGONSCAN_API_KEY=your_polygonscan_key  # Optional

# Application Config
PORT=3000
NODE_ENV=development
LOG_LEVEL=debug
```

---

## 📋 Setup Checklist

### Phase 1: API Registration (Week 1, Day 1-2)
- [ ] Create NASA Earthdata account
- [ ] Request NASA FIRMS API key (MAP_KEY)
- [ ] Register for Sentinel Hub free trial
- [ ] Create Sentinel Hub configuration (Instance ID)
- [ ] Generate Sentinel Hub OAuth credentials
- [ ] Test NOAA API (no registration needed)
- [ ] (Optional) Register OpenWeatherMap account
- [ ] Document all API keys in password manager

### Phase 2: Development Environment (Week 1, Day 2-3)
- [ ] Install Node.js v18+
- [ ] Install npm v9+
- [ ] Install Git
- [ ] Create GitHub repository
- [ ] Clone starter template
- [ ] Run `npm install`
- [ ] Create `.env` file (use `.env.example` as template)
- [ ] Add `.env` to `.gitignore`
- [ ] Test local development server

### Phase 3: Blockchain Infrastructure (Week 1, Day 3-4)
- [ ] Create Alchemy account
- [ ] Create Ethereum Sepolia app (copy API key)
- [ ] Create Polygon Amoy app (copy API key)
- [ ] Create testnet wallet (MetaMask recommended)
- [ ] **CRITICAL:** Backup seed phrase securely
- [ ] Get Sepolia ETH from faucet
- [ ] Get Amoy MATIC from faucet
- [ ] Verify wallet has testnet funds

### Phase 4: Tenderly Setup (Week 1, Day 4-5)
- [ ] Create Tenderly account
- [ ] Install Tenderly CLI: `npm install -g @tenderly/cli`
- [ ] Run `tenderly login`
- [ ] Create new project in dashboard
- [ ] Create Virtual TestNet (fork Ethereum mainnet)
- [ ] Copy Virtual TestNet RPC URL
- [ ] Test connection: `curl $TENDERLY_RPC_URL -X POST -H "Content-Type: application/json" --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'`

### Phase 5: Chainlink CRE (Week 1, Day 5-7)
- [ ] Install CRE CLI: `npm install -g @chainlink/cre-cli`
- [ ] Verify installation: `cre --version`
- [ ] Initialize CRE project: `cre init`
- [ ] Review CRE documentation
- [ ] Create first test workflow (Hello World)
- [ ] Run simulation: `cre simulate workflows/hello-world.yaml`
- [ ] Verify workflow execution logs

### Phase 6: API Testing (Week 2, Day 1-3)
- [ ] Test NASA FIRMS API call
  ```bash
  curl "https://firms.modaps.eosdis.nasa.gov/api/area/csv/$NASA_FIRMS_API_KEY/VIIRS_SNPP_NRT/-120,35,-115,40/1"
  ```
- [ ] Test Sentinel Hub OAuth flow
  ```bash
  curl -X POST https://services.sentinel-hub.com/oauth/token \
    -d "grant_type=client_credentials" \
    -d "client_id=$SENTINEL_HUB_CLIENT_ID" \
    -d "client_secret=$SENTINEL_HUB_CLIENT_SECRET"
  ```
- [ ] Test NOAA Weather API
  ```bash
  curl -H "User-Agent: SatelliteOracle/1.0" \
    "https://api.weather.gov/alerts/active?area=CA"
  ```
- [ ] Document API response formats
- [ ] Create mock data for offline testing

### Phase 7: Smart Contract Development (Week 2, Day 4-7)
- [ ] Initialize Hardhat project: `npx hardhat init`
- [ ] Write `SatelliteOracle.sol` contract
- [ ] Write `ParametricInsurance.sol` contract
- [ ] Write unit tests
- [ ] Run tests: `npx hardhat test`
- [ ] Deploy to Tenderly Virtual TestNet
- [ ] Verify contracts in Tenderly dashboard

### Phase 8: CRE Workflow Development (Week 3)
- [ ] Build Workflow 1: NASA FIRMS integration
- [ ] Build Workflow 2: Sentinel Hub NDVI
- [ ] Build Workflow 3: NOAA storm tracking
- [ ] Build Workflow 4: Multi-source aggregation
- [ ] Test each workflow in isolation
- [ ] Test end-to-end integration
- [ ] Deploy workflows to CRE testnet

### Phase 9: Frontend & Demo (Week 4)
- [ ] Build simple React frontend
- [ ] Display satellite data on map
- [ ] Show insurance policies
- [ ] Display real-time oracle updates
- [ ] Record demo video (3-5 minutes)
- [ ] Edit and polish video

### Phase 10: Documentation (Week 4)
- [ ] Write comprehensive README.md
- [ ] Document all CRE workflows
- [ ] Document smart contract architecture
- [ ] Create architecture diagrams
- [ ] Write deployment instructions
- [ ] Include Tenderly explorer links

### Phase 11: Submission (Deadline Day)
- [ ] Push final code to GitHub (public repo)
- [ ] Upload demo video to YouTube
- [ ] Complete Airtable submission form
- [ ] Include all required links:
  - GitHub repository
  - Demo video
  - Tenderly Virtual TestNet explorer
  - CRE workflow deployments
- [ ] Double-check all requirements met
- [ ] Submit before deadline!

---

## 💰 Cost Breakdown (All Free Tier)

| Service | Free Tier | Limitations |
|---------|-----------|-------------|
| NASA FIRMS | Unlimited | 100 requests/day |
| Sentinel Hub | 30,000 processing units/month | ~500-1000 API calls |
| NOAA Weather | Unlimited | Reasonable use only |
| Alchemy | 300M compute units/month | ~Millions of requests |
| Tenderly | Limited virtual testnets | Max 3 concurrent |
| Chainlink CRE | Testnet free | Mainnet costs TBD |
| **Total Monthly Cost** | **$0** | **Sufficient for hackathon** |

---

## 🚨 Important Notes

### Security Best Practices:
1. **NEVER commit API keys to GitHub**
2. **NEVER share private keys publicly**
3. **Use testnet only** for hackathon
4. **Store seeds offline** in secure location
5. **Rotate API keys** after hackathon if exposed

### Rate Limiting Strategy:
- Cache satellite data (updates every 3 hours anyway)
- Use webhooks instead of polling where possible
- Implement exponential backoff for failed requests
- Monitor API usage in dashboards

### Backup Plan:
- If NASA FIRMS is down → Use Sentinel Hub fire detection layer
- If Sentinel Hub is down → Use MODIS data from NASA Earthdata
- If NOAA is down → Use OpenWeatherMap alerts
- Always have mock data for offline development

---

## 📚 Additional Resources

### Documentation Links:
- Chainlink CRE Docs: https://docs.chain.link/chainlink-runtime-environment
- Tenderly Docs: https://docs.tenderly.co/
- Hardhat Docs: https://hardhat.org/docs
- Solidity Docs: https://docs.soliditylang.org/

### Community Support:
- Chainlink Discord: https://discord.com/invite/chainlink
- Tenderly Discord: Available via dashboard
- Hackathon Support: Contact Chainlink Developer Experts (listed on hackathon page)

### Example Repositories:
- Chainlink CRE Examples: https://github.com/smartcontractkit/chainlink-cre-examples
- Tenderly Examples: https://github.com/Tenderly/tenderly-examples

---

## ✅ Final Pre-Submission Checklist

**Before submitting your project, verify:**

- [ ] All API keys are stored in `.env` (not committed)
- [ ] `.gitignore` includes `.env`, `node_modules`, etc.
- [ ] README includes all Chainlink integrations clearly marked
- [ ] Demo video is 3-5 minutes, publicly viewable
- [ ] GitHub repo is public
- [ ] All contracts deployed to Tenderly Virtual TestNet
- [ ] Tenderly explorer links work and show transactions
- [ ] CRE workflows successfully simulated (`cre simulate`)
- [ ] Video shows live workflow execution, not just slides
- [ ] All requirements from hackathon page are met

---

**Last Updated:** March 2026
**Project:** Satellite Data Verification Oracle Network
**Hackathon:** Chainlink Convergence 2026
**Track:** Tenderly × CRE ($5,000) + DeFi & Tokenization ($20,000)

---

## 🎯 Quick Start Command Summary

```bash
# 1. Clone and setup
git clone <your-repo>
cd satellite-oracle-network
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 3. Test APIs
npm run test-apis

# 4. Setup Tenderly
tenderly login
tenderly network create --name satellite-testnet --chain-id 1 --fork-network mainnet

# 5. Deploy contracts
npx hardhat compile
npx hardhat run scripts/deploy.js --network tenderly

# 6. Test CRE workflows
cre simulate workflows/nasa-firms.yaml
cre simulate workflows/sentinel-ndvi.yaml

# 7. Run full integration test
npm run test-integration

# 8. Start frontend
npm run dev
```

**Ready to build? Let's go! 🚀**
