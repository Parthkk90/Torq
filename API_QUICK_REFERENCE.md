# 🚀 API Quick Reference - Cheat Sheet

Fast reference for all satellite data and blockchain APIs used in the Satellite Oracle Network project.

---

## 🔥 NASA FIRMS (Wildfire Detection)

### Endpoint:
```
GET https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/{source}/{area}/{day_range}
```

### Parameters:
- `{MAP_KEY}`: Your API key
- `{source}`: 
  - `VIIRS_SNPP_NRT` (Recommended - 375m resolution)
  - `VIIRS_NOAA20_NRT` (Alternative satellite)
  - `MODIS_NRT` (Older, 1km resolution)
- `{area}`: Bounding box as `lon_min,lat_min,lon_max,lat_max`
- `{day_range}`: Number of days (1-10)

### Example Request:
```bash
# Get last 24 hours of wildfire data in California
curl "https://firms.modaps.eosdis.nasa.gov/api/area/csv/YOUR_MAP_KEY/VIIRS_SNPP_NRT/-124,32,-114,42/1"
```

### Response Format (CSV):
```csv
latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight
36.123,-119.456,345.2,0.4,0.4,2024-03-05,1234,N,95,2.0NRT,315.6,12.5,D
```

### Key Fields:
- `latitude`, `longitude`: Fire location (decimal degrees)
- `bright_ti4`: Brightness temperature (Kelvin)
- `confidence`: Detection confidence (0-100)
- `acq_date`: Acquisition date (YYYY-MM-DD)
- `acq_time`: Acquisition time (HHMM UTC)
- `frp`: Fire radiative power (MW)

### Rate Limits:
- 100 requests/day (free tier)

### Use Cases:
- Wildfire detection for parametric insurance
- Fire risk assessment
- Disaster response triggers

---

## 🌿 Copernicus Sentinel Hub (Vegetation/NDVI)

### Step 1: Get OAuth Token
```bash
curl -X POST https://services.sentinel-hub.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=YOUR_CLIENT_ID" \
  -d "client_secret=YOUR_CLIENT_SECRET"
```

### Response:
```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIs...",
  "expires_in": 3600,
  "token_type": "bearer"
}
```

### Step 2: Statistical API (NDVI Calculation)

### Endpoint:
```
POST https://services.sentinel-hub.com/api/v1/statistics
```

### Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

### Request Body:
```json
{
  "input": {
    "bounds": {
      "bbox": [-120.5, 35.2, -119.8, 35.9]
    },
    "data": [{
      "type": "sentinel-2-l2a",
      "dataFilter": {
        "timeRange": {
          "from": "2024-03-01T00:00:00Z",
          "to": "2024-03-05T23:59:59Z"
        },
        "maxCloudCoverage": 30
      }
    }]
  },
  "aggregation": {
    "timeRange": {
      "from": "2024-03-01T00:00:00Z",
      "to": "2024-03-05T23:59:59Z"
    },
    "aggregationInterval": {
      "of": "P1D"
    },
    "evalscript": "Ly9WRVJTSU9OPTMKZnVuY3Rpb24gc2V0dXAoKSB7CiAgcmV0dXJuIHsKICAgIGlucHV0OiBbIkIwNCIsICJCMDgiXSwKICAgIG91dHB1dDogeyBiYW5kczogMSwgc2FtcGxlVHlwZTogIkZMT0FUMzIiIH0KICB9Owp9CgpmdW5jdGlvbiBldmFsdWF0ZVBpeGVsKHNhbXBsZSkgewogIGxldCBuZHZpID0gKHNhbXBsZS5CMDggLSBzYW1wbGUuQjA0KSAvIChzYW1wbGUuQjA4ICsgc2FtcGxlLkIwNCk7CiAgcmV0dXJuIFtuZHZpXTsKfQ=="
  }
}
```

### Evalscript (Base64 decoded):
```javascript
//VERSION=3
function setup() {
  return {
    input: ["B04", "B08"],
    output: { bands: 1, sampleType: "FLOAT32" }
  };
}

function evaluatePixel(sample) {
  let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
  return [ndvi];
}
```

### Response:
```json
{
  "data": [{
    "interval": {
      "from": "2024-03-01T00:00:00Z",
      "to": "2024-03-02T00:00:00Z"
    },
    "outputs": {
      "default": {
        "bands": {
          "B0": {
            "stats": {
              "min": 0.15,
              "max": 0.85,
              "mean": 0.62,
              "stDev": 0.12
            }
          }
        }
      }
    }
  }]
}
```

### NDVI Interpretation:
- **> 0.6**: Healthy vegetation
- **0.3 - 0.6**: Stressed vegetation / moderate drought
- **< 0.3**: Severe drought / bare soil / water
- **< 0**: Water / clouds

### Rate Limits:
- 30,000 processing units/month (free tier)
- 100 requests/minute

### Use Cases:
- Crop insurance (drought detection)
- Agricultural monitoring
- Forest health assessment

---

## 🌪️ NOAA Weather API

### Active Alerts Endpoint:
```
GET https://api.weather.gov/alerts/active
```

### Query Parameters:
- `area`: State code (e.g., `CA`, `TX`, `FL`)
- `severity`: `Extreme`, `Severe`, `Moderate`, `Minor`
- `urgency`: `Immediate`, `Expected`, `Future`
- `event`: Specific event type (e.g., `Hurricane`, `Flood`)

### Example Requests:
```bash
# Get severe alerts in Florida
curl -H "User-Agent: SatelliteOracle/1.0 (your@email.com)" \
  "https://api.weather.gov/alerts/active?area=FL&severity=Severe"

# Get all hurricane warnings
curl -H "User-Agent: SatelliteOracle/1.0" \
  "https://api.weather.gov/alerts/active?event=Hurricane"

# Get alerts for specific point
curl -H "User-Agent: SatelliteOracle/1.0" \
  "https://api.weather.gov/alerts/active?point=39.7456,-97.0892"
```

### Response Format (GeoJSON):
```json
{
  "type": "FeatureCollection",
  "features": [{
    "id": "...",
    "type": "Feature",
    "properties": {
      "event": "Hurricane Warning",
      "severity": "Extreme",
      "urgency": "Immediate",
      "onset": "2024-03-05T12:00:00-05:00",
      "expires": "2024-03-06T12:00:00-05:00",
      "headline": "Hurricane Warning issued...",
      "description": "...",
      "areaDesc": "Coastal Palm Beach County; Coastal Broward County"
    },
    "geometry": { ... }
  }]
}
```

### Key Event Types:
- `Hurricane Warning`, `Hurricane Watch`
- `Tornado Warning`, `Tornado Watch`
- `Flood Warning`, `Flash Flood Warning`
- `Severe Thunderstorm Warning`
- `Winter Storm Warning`

### Rate Limits:
- No official limit (reasonable use)
- Must include User-Agent header

### Use Cases:
- Storm-triggered insurance payouts
- Disaster preparedness
- Real-time risk assessment

---

## ⛓️ Alchemy RPC (Blockchain Access)

### Endpoint Format:
```
https://{network}.g.alchemy.com/v2/{API_KEY}
```

### Networks:
- Ethereum Sepolia: `eth-sepolia`
- Polygon Amoy: `polygon-amoy`
- Arbitrum Sepolia: `arb-sepolia`
- Base Sepolia: `base-sepolia`
- Optimism Sepolia: `opt-sepolia`

### Example JSON-RPC Requests:

#### Get Block Number:
```bash
curl https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_blockNumber",
    "params":[],
    "id":1
  }'
```

#### Get Balance:
```bash
curl https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_getBalance",
    "params":["0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb","latest"],
    "id":1
  }'
```

#### Send Transaction:
```bash
curl https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_sendRawTransaction",
    "params":["0xSIGNED_TX_DATA"],
    "id":1
  }'
```

#### Call Smart Contract:
```bash
curl https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_call",
    "params":[{
      "to": "0xCONTRACT_ADDRESS",
      "data": "0xFUNCTION_SIGNATURE"
    }, "latest"],
    "id":1
  }'
```

### Rate Limits:
- Free tier: 300M compute units/month
- ~25 requests/second average

### Use Cases:
- Deploy smart contracts
- Read oracle data from blockchain
- Submit insurance claim transactions

---

## 🧪 Tenderly Virtual TestNets

### RPC Endpoint:
```
https://virtual.mainnet.rpc.tenderly.co/{TESTNET_ID}
```

### Same JSON-RPC interface as Alchemy:
```bash
curl $TENDERLY_RPC_URL \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "method":"eth_blockNumber",
    "params":[],
    "id":1
  }'
```

### Special Features:

#### Unlimited Faucet:
```bash
# Any address automatically has unlimited ETH/tokens
# No need to request from faucet!
```

#### Fork State:
- Access real mainnet state (balances, contracts)
- Test against production protocols (Uniswap, Aave, etc.)
- Modify state for testing

#### Transaction Simulation:
- View detailed traces in Tenderly dashboard
- Debug failed transactions
- Analyze gas usage

### Use Cases:
- Test CRE workflows against mainnet state
- Simulate insurance payouts
- Debug smart contract interactions

---

## 📦 Complete cURL Examples

### Daily Oracle Update Script:
```bash
#!/bin/bash
# daily-oracle-update.sh

# 1. Fetch NASA FIRMS fire data
echo "Fetching wildfire data..."
FIRES=$(curl -s "https://firms.modaps.eosdis.nasa.gov/api/area/csv/$NASA_FIRMS_API_KEY/VIIRS_SNPP_NRT/-124,32,-114,42/1")

# 2. Get Sentinel Hub OAuth token
echo "Getting Sentinel Hub token..."
TOKEN=$(curl -s -X POST https://services.sentinel-hub.com/oauth/token \
  -d "grant_type=client_credentials" \
  -d "client_id=$SENTINEL_HUB_CLIENT_ID" \
  -d "client_secret=$SENTINEL_HUB_CLIENT_SECRET" | jq -r '.access_token')

# 3. Fetch NDVI data
echo "Fetching NDVI data..."
NDVI=$(curl -s -X POST https://services.sentinel-hub.com/api/v1/statistics \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d @ndvi-request.json)

# 4. Check NOAA alerts
echo "Checking weather alerts..."
ALERTS=$(curl -s -H "User-Agent: SatelliteOracle/1.0" \
  "https://api.weather.gov/alerts/active?area=CA&severity=Severe")

# 5. Process and upload to blockchain
echo "Updating oracle contract..."
# (Use ethers.js or web3.js to send transaction)

echo "Daily update complete!"
```

---

## 🔢 Data Processing Examples

### Parse NASA FIRMS CSV:
```javascript
const csv = require('csv-parser');
const fs = require('fs');

const fires = [];

fs.createReadStream('firms_data.csv')
  .pipe(csv())
  .on('data', (row) => {
    if (parseInt(row.confidence) >= 80) {
      fires.push({
        lat: parseFloat(row.latitude),
        lon: parseFloat(row.longitude),
        brightness: parseFloat(row.bright_ti4),
        confidence: parseInt(row.confidence),
        time: new Date(`${row.acq_date}T${row.acq_time}Z`)
      });
    }
  })
  .on('end', () => {
    console.log(`Found ${fires.length} high-confidence fires`);
  });
```

### Calculate Mean NDVI:
```javascript
function calculateMeanNDVI(sentinelResponse) {
  const stats = sentinelResponse.data[0].outputs.default.bands.B0.stats;
  return {
    mean: stats.mean,
    min: stats.min,
    max: stats.max,
    stdDev: stats.stDev,
    isDrought: stats.mean < 0.3
  };
}
```

### Filter NOAA Alerts:
```javascript
function filterSevereAlerts(noaaResponse) {
  return noaaResponse.features.filter(alert => {
    return alert.properties.severity === 'Extreme' ||
           alert.properties.severity === 'Severe';
  }).map(alert => ({
    event: alert.properties.event,
    severity: alert.properties.severity,
    areaDesc: alert.properties.areaDesc,
    onset: new Date(alert.properties.onset),
    expires: new Date(alert.properties.expires)
  }));
}
```

---

## 🎯 API Selection Guide

### For Wildfire Detection:
**Use:** NASA FIRMS  
**Update Frequency:** Every 3 hours  
**Best For:** Real-time fire monitoring, insurance triggers

### For Drought/Crop Health:
**Use:** Sentinel Hub (NDVI)  
**Update Frequency:** Daily (check for new imagery)  
**Best For:** Agricultural insurance, vegetation monitoring

### For Storm/Disaster Events:
**Use:** NOAA Weather API  
**Update Frequency:** Real-time (poll every 5-15 minutes)  
**Best For:** Hurricane/flood insurance, emergency response

### For Blockchain Interactions:
**Development:** Tenderly Virtual TestNets  
**Testing:** Alchemy (Sepolia, Amoy, etc.)  
**Production:** Alchemy or custom RPC

---

## 📊 Rate Limiting Best Practices

```javascript
// Implement exponential backoff
async function fetchWithRetry(url, options, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      
      // If rate limited, wait and retry
      if (response.status === 429) {
        const waitTime = Math.pow(2, i) * 1000; // 1s, 2s, 4s
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
    }
  }
}
```

---

## 🔐 Security Headers

### Always Include:
```javascript
const headers = {
  'Content-Type': 'application/json',
  'User-Agent': 'SatelliteOracle/1.0 (contact@example.com)',
  // For APIs that require authentication:
  'Authorization': `Bearer ${process.env.API_KEY}`
};
```

---

**Quick Reference Complete!** Keep this handy during development. 🚀
