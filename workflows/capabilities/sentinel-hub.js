/**
 * Sentinel Hub API Capability
 * Fetches vegetation health (NDVI) and other satellite imagery data from Copernicus
 * 
 * @see https://docs.sentinel-hub.com/api/latest/
 */

const axios = require("axios");

// Sentinel Hub configuration
const SENTINEL_AUTH_URL = "https://services.sentinel-hub.com/oauth/token";
const SENTINEL_PROCESS_URL = "https://services.sentinel-hub.com/api/v1/process";

// NDVI Evalscript for vegetation health
const NDVI_EVALSCRIPT = `
//VERSION=3
function setup() {
  return {
    input: [{
      bands: ["B04", "B08"],
      units: "DN"
    }],
    output: {
      bands: 1,
      sampleType: "FLOAT32"
    }
  };
}

function evaluatePixel(sample) {
  let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
  return [ndvi];
}
`;

// Statistics evalscript for getting NDVI statistics
const NDVI_STATS_EVALSCRIPT = `
//VERSION=3
function setup() {
  return {
    input: [{
      bands: ["B04", "B08"],
      units: "DN"
    }],
    output: {
      bands: 1,
      sampleType: "FLOAT32"
    },
    mosaicking: "ORBIT"
  };
}

function evaluatePixel(samples) {
  let validSamples = samples.filter(s => s.B04 + s.B08 > 0);
  if (validSamples.length === 0) return [-9999];
  
  let sum = 0;
  for (let sample of validSamples) {
    let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
    sum += ndvi;
  }
  return [sum / validSamples.length];
}
`;

/**
 * Get OAuth token from Sentinel Hub
 * @param {string} clientId - Sentinel Hub client ID
 * @param {string} clientSecret - Sentinel Hub client secret
 * @returns {Promise<string>} Access token
 */
async function getAccessToken(clientId, clientSecret) {
  const response = await axios.post(
    SENTINEL_AUTH_URL,
    new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
    {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  return response.data.access_token;
}

/**
 * Fetch NDVI data for a region
 * @param {Object} params - Request parameters
 * @param {string} params.accessToken - OAuth access token
 * @param {Object} params.area - Bounding box {minLat, maxLat, minLon, maxLon}
 * @param {string} params.fromDate - Start date (YYYY-MM-DD)
 * @param {string} params.toDate - End date (YYYY-MM-DD)
 * @returns {Promise<Object>} NDVI statistics
 */
async function fetchNDVIData({ accessToken, area, fromDate, toDate }) {
  // Convert bounding box to GeoJSON polygon
  const bbox = [area.minLon, area.minLat, area.maxLon, area.maxLat];

  const request = {
    input: {
      bounds: {
        bbox: bbox,
        properties: {
          crs: "http://www.opengis.net/def/crs/EPSG/0/4326",
        },
      },
      data: [
        {
          type: "sentinel-2-l2a",
          dataFilter: {
            timeRange: {
              from: `${fromDate}T00:00:00Z`,
              to: `${toDate}T23:59:59Z`,
            },
            maxCloudCoverage: 30,
          },
        },
      ],
    },
    output: {
      width: 512,
      height: 512,
      responses: [
        {
          identifier: "default",
          format: {
            type: "image/tiff",
          },
        },
      ],
    },
    evalscript: NDVI_EVALSCRIPT,
  };

  const response = await axios.post(SENTINEL_PROCESS_URL, request, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    responseType: "arraybuffer",
  });

  // For this capability, we'll return metadata
  // In production, you'd process the TIFF to extract NDVI values
  return {
    area,
    fromDate,
    toDate,
    dataReceived: response.data.length > 0,
    timestamp: Date.now(),
  };
}

/**
 * Calculate NDVI statistics using Statistical API
 * @param {Object} params - Request parameters
 * @param {string} params.accessToken - OAuth access token
 * @param {Object} params.area - Bounding box
 * @param {string} params.fromDate - Start date
 * @param {string} params.toDate - End date
 * @returns {Promise<Object>} NDVI statistics (min, max, mean)
 */
async function fetchNDVIStatistics({ accessToken, area, fromDate, toDate }) {
  const bbox = [area.minLon, area.minLat, area.maxLon, area.maxLat];

  // Use the Statistical API for aggregated values
  const statsUrl = "https://services.sentinel-hub.com/api/v1/statistics";

  const request = {
    input: {
      bounds: {
        bbox: bbox,
        properties: {
          crs: "http://www.opengis.net/def/crs/EPSG/0/4326",
        },
      },
      data: [
        {
          type: "sentinel-2-l2a",
          dataFilter: {
            timeRange: {
              from: `${fromDate}T00:00:00Z`,
              to: `${toDate}T23:59:59Z`,
            },
            maxCloudCoverage: 30,
          },
        },
      ],
    },
    aggregation: {
      timeRange: {
        from: `${fromDate}T00:00:00Z`,
        to: `${toDate}T23:59:59Z`,
      },
      aggregationInterval: {
        of: "P1D",
      },
      evalscript: NDVI_STATS_EVALSCRIPT,
    },
  };

  try {
    const response = await axios.post(statsUrl, request, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    return {
      area,
      fromDate,
      toDate,
      statistics: response.data,
      timestamp: Date.now(),
    };
  } catch (error) {
    console.error("[Sentinel Hub] Statistics error:", error.response?.data || error.message);
    throw error;
  }
}

/**
 * Convert vegetation data to onchain format
 * @param {Object} data - NDVI data
 * @param {number} ndviValue - NDVI value (-1 to 1)
 * @returns {Object} Formatted for smart contract
 */
function toOnchainFormat(data, ndviValue) {
  const centerLat = (data.area.minLat + data.area.maxLat) / 2;
  const centerLon = (data.area.minLon + data.area.maxLon) / 2;

  return {
    latitude: Math.round(centerLat * 1000000),
    longitude: Math.round(centerLon * 1000000),
    ndvi: Math.round(ndviValue * 10000), // Scale -1 to 1 -> -10000 to 10000
    timestamp: Math.floor(data.timestamp / 1000),
    source: "SENTINEL2",
  };
}

module.exports = {
  getAccessToken,
  fetchNDVIData,
  fetchNDVIStatistics,
  toOnchainFormat,
  NDVI_EVALSCRIPT,
};
