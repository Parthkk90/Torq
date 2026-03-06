/**
 * NASA FIRMS API Capability
 * Fetches real-time wildfire detection data from NASA's Fire Information for Resource Management System
 * 
 * @see https://firms.modaps.eosdis.nasa.gov/api/
 */

const axios = require("axios");

// NASA FIRMS API configuration
const FIRMS_BASE_URL = "https://firms.modaps.eosdis.nasa.gov/api/area/csv";

// Available sensors
const SENSORS = {
  VIIRS_SNPP: "VIIRS_SNPP_NRT",      // Suomi NPP satellite (375m resolution)
  VIIRS_NOAA20: "VIIRS_NOAA20_NRT",  // NOAA-20 satellite (375m resolution)
  MODIS: "MODIS_NRT",                 // Terra/Aqua satellites (1km resolution)
};

/**
 * Format a bounding box as a FIRMS API area string
 * @param {Object} area - Bounding box with minLat, maxLat, minLon, maxLon
 * @returns {string} Formatted area string for FIRMS API
 */
function formatArea(area) {
  // FIRMS expects: lon_min,lat_min,lon_max,lat_max
  return `${area.minLon},${area.minLat},${area.maxLon},${area.maxLat}`;
}

/**
 * Parse NASA FIRMS CSV response into structured data
 * @param {string} csvData - Raw CSV response from FIRMS
 * @returns {Array} Parsed fire detection objects
 */
function parseCSV(csvData) {
  const lines = csvData.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",");
  const fires = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",");
    const fire = {};

    headers.forEach((header, index) => {
      const value = values[index];
      // Parse numeric fields
      if (["latitude", "longitude", "bright_ti4", "bright_ti5", "scan", "track", "frp"].includes(header)) {
        fire[header] = parseFloat(value);
      } else if (["confidence"].includes(header)) {
        // Confidence can be 'low', 'nominal', 'high' or numeric
        if (isNaN(value)) {
          fire[header] = value === "high" ? 95 : value === "nominal" ? 75 : 50;
        } else {
          fire[header] = parseInt(value);
        }
      } else {
        fire[header] = value;
      }
    });

    fires.push(fire);
  }

  return fires;
}

/**
 * Fetch wildfire data from NASA FIRMS API
 * @param {Object} params - Fetch parameters
 * @param {string} params.apiKey - NASA FIRMS MAP_KEY
 * @param {Array<Object>} params.areas - Array of bounding boxes to check
 * @param {string} params.sensor - Sensor to use (default: VIIRS_SNPP_NRT)
 * @param {number} params.dayRange - Number of days to fetch (1-10)
 * @returns {Promise<Object>} Fire detection data
 */
async function fetchWildfireData({ apiKey, areas, sensor = SENSORS.VIIRS_SNPP, dayRange = 1 }) {
  if (!apiKey) {
    throw new Error("NASA FIRMS API key (MAP_KEY) is required");
  }

  if (dayRange < 1 || dayRange > 10) {
    throw new Error("Day range must be between 1 and 10");
  }

  const allFires = [];
  const fetchTimestamp = Date.now();

  for (const area of areas) {
    const areaString = formatArea(area);
    const url = `${FIRMS_BASE_URL}/${apiKey}/${sensor}/${areaString}/${dayRange}`;

    console.log(`[NASA FIRMS] Fetching data for area: ${area.name || areaString}`);

    try {
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          "User-Agent": "SatelliteOracleNetwork/1.0",
        },
      });

      const fires = parseCSV(response.data);
      
      // Add area metadata to each fire
      fires.forEach((fire) => {
        fire.area_name = area.name || "Unknown";
        fire.fetch_timestamp = fetchTimestamp;
      });

      allFires.push(...fires);
      console.log(`[NASA FIRMS] Found ${fires.length} fire detections in ${area.name || "area"}`);

    } catch (error) {
      console.error(`[NASA FIRMS] Error fetching data for ${area.name || areaString}:`, error.message);
      // Continue with other areas even if one fails
    }
  }

  return {
    fires: allFires,
    timestamp: fetchTimestamp,
    sensor,
    areasChecked: areas.length,
    totalDetections: allFires.length,
  };
}

/**
 * Filter fires by confidence threshold
 * @param {Array} fires - Array of fire detections
 * @param {number} minConfidence - Minimum confidence threshold (0-100)
 * @returns {Array} Filtered fire detections
 */
function filterByConfidence(fires, minConfidence = 70) {
  return fires.filter((fire) => fire.confidence >= minConfidence);
}

/**
 * Convert fire data to onchain format
 * @param {Array} fires - Array of fire detections
 * @returns {Array} Fires formatted for smart contract
 */
function toOnchainFormat(fires) {
  return fires.map((fire) => ({
    latitude: Math.round(fire.latitude * 1000000),      // Convert to microdegrees
    longitude: Math.round(fire.longitude * 1000000),
    brightness: Math.round((fire.bright_ti4 || 0) * 100),
    confidence: Math.round(fire.confidence),
    frp: Math.round((fire.frp || 0) * 100),
    timestamp: Math.floor(Date.parse(`${fire.acq_date}T${fire.acq_time}Z`) / 1000),
    satellite: fire.satellite || "VIIRS_SNPP",
  }));
}

module.exports = {
  SENSORS,
  fetchWildfireData,
  filterByConfidence,
  toOnchainFormat,
  parseCSV,
  formatArea,
};
