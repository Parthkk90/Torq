// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ISatelliteOracle
 * @notice Interface for the Satellite Data Oracle
 * @dev Defines the structure for satellite data delivery and consumption
 */
interface ISatelliteOracle {
    /// @notice Struct representing wildfire detection data
    struct WildfireData {
        int256 latitude;        // Latitude in microdegrees (6 decimal places)
        int256 longitude;       // Longitude in microdegrees (6 decimal places)
        uint256 brightness;     // Brightness temperature in Kelvin * 100
        uint256 confidence;     // Detection confidence (0-100)
        uint256 frp;            // Fire Radiative Power in MW * 100
        uint256 timestamp;      // Unix timestamp of detection
        bytes32 satellite;      // Satellite identifier (e.g., "VIIRS_SNPP")
    }

    /// @notice Struct representing vegetation health data (NDVI)
    struct VegetationData {
        int256 latitude;        // Latitude in microdegrees
        int256 longitude;       // Longitude in microdegrees
        int256 ndvi;            // NDVI value * 10000 (-10000 to 10000)
        uint256 timestamp;      // Unix timestamp of measurement
        bytes32 source;         // Data source identifier
    }

    /// @notice Struct representing a geographic bounding box
    struct BoundingBox {
        int256 minLat;
        int256 maxLat;
        int256 minLon;
        int256 maxLon;
    }

    /// @notice Emitted when new wildfire data is delivered
    event WildfireDataReceived(
        bytes32 indexed requestId,
        int256 latitude,
        int256 longitude,
        uint256 confidence,
        uint256 timestamp
    );

    /// @notice Emitted when new vegetation data is delivered
    event VegetationDataReceived(
        bytes32 indexed requestId,
        int256 latitude,
        int256 longitude,
        int256 ndvi,
        uint256 timestamp
    );

    /// @notice Emitted when a data request is made
    event DataRequested(
        bytes32 indexed requestId,
        address indexed requester,
        uint8 dataType,
        BoundingBox area
    );

    /**
     * @notice Request wildfire data for a specific area
     * @param area The geographic bounding box to check
     * @return requestId The unique identifier for this request
     */
    function requestWildfireData(BoundingBox calldata area) external returns (bytes32 requestId);

    /**
     * @notice Request vegetation health data for a specific area
     * @param area The geographic bounding box to check
     * @return requestId The unique identifier for this request
     */
    function requestVegetationData(BoundingBox calldata area) external returns (bytes32 requestId);

    /**
     * @notice Get the latest wildfire data for a location
     * @param latitude The latitude in microdegrees
     * @param longitude The longitude in microdegrees
     * @return data The wildfire data struct
     */
    function getWildfireData(int256 latitude, int256 longitude) external view returns (WildfireData memory data);

    /**
     * @notice Get the latest vegetation data for a location
     * @param latitude The latitude in microdegrees
     * @param longitude The longitude in microdegrees
     * @return data The vegetation data struct
     */
    function getVegetationData(int256 latitude, int256 longitude) external view returns (VegetationData memory data);

    /**
     * @notice Check if there's an active fire in the specified area
     * @param area The geographic bounding box to check
     * @param minConfidence Minimum confidence threshold (0-100)
     * @return hasActiveFire True if active fire detected
     * @return fireCount Number of fire detections in the area
     */
    function checkActiveFire(
        BoundingBox calldata area,
        uint256 minConfidence
    ) external view returns (bool hasActiveFire, uint256 fireCount);
}
