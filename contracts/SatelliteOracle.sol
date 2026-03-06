// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./interfaces/ISatelliteOracle.sol";

/**
 * @title SatelliteOracle
 * @notice Oracle contract for receiving and storing verified satellite data
 * @dev Receives data from Chainlink CRE workflows and stores it for consumer contracts
 * @author Torq Team - Chainlink Hackathon 2026
 */
contract SatelliteOracle is ISatelliteOracle {
    // ============ State Variables ============

    /// @notice Address authorized to deliver data (CRE workflow executor)
    address public dataDeliverer;

    /// @notice Contract owner
    address public owner;

    /// @notice Nonce for generating unique request IDs
    uint256 private _requestNonce;

    /// @notice Mapping from location hash to wildfire data
    mapping(bytes32 => WildfireData) private _wildfireData;

    /// @notice Mapping from location hash to vegetation data
    mapping(bytes32 => VegetationData) private _vegetationData;

    /// @notice Mapping from request ID to request status
    mapping(bytes32 => bool) public requestFulfilled;

    /// @notice Mapping from request ID to requester address
    mapping(bytes32 => address) public requesters;

    /// @notice Array of all fire detections for area queries
    WildfireData[] private _allFireDetections;

    /// @notice Mapping from request ID to callback address
    mapping(bytes32 => address) public callbacks;

    // ============ Events ============

    event DataDelivererUpdated(address indexed oldDeliverer, address indexed newDeliverer);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    // ============ Modifiers ============

    modifier onlyOwner() {
        require(msg.sender == owner, "SatelliteOracle: caller is not owner");
        _;
    }

    modifier onlyDataDeliverer() {
        require(msg.sender == dataDeliverer, "SatelliteOracle: caller is not data deliverer");
        _;
    }

    // ============ Constructor ============

    /**
     * @notice Initialize the oracle contract
     * @param _dataDeliverer Address authorized to deliver satellite data
     */
    constructor(address _dataDeliverer) {
        owner = msg.sender;
        dataDeliverer = _dataDeliverer;
        emit OwnershipTransferred(address(0), msg.sender);
        emit DataDelivererUpdated(address(0), _dataDeliverer);
    }

    // ============ External Functions ============

    /**
     * @inheritdoc ISatelliteOracle
     */
    function requestWildfireData(BoundingBox calldata area) external override returns (bytes32 requestId) {
        requestId = _generateRequestId(msg.sender, 1); // 1 = wildfire data type
        requesters[requestId] = msg.sender;
        callbacks[requestId] = msg.sender;
        
        emit DataRequested(requestId, msg.sender, 1, area);
        return requestId;
    }

    /**
     * @inheritdoc ISatelliteOracle
     */
    function requestVegetationData(BoundingBox calldata area) external override returns (bytes32 requestId) {
        requestId = _generateRequestId(msg.sender, 2); // 2 = vegetation data type
        requesters[requestId] = msg.sender;
        callbacks[requestId] = msg.sender;
        
        emit DataRequested(requestId, msg.sender, 2, area);
        return requestId;
    }

    /**
     * @notice Deliver wildfire data from CRE workflow
     * @param requestId The request ID being fulfilled
     * @param data The wildfire data array
     */
    function deliverWildfireData(
        bytes32 requestId,
        WildfireData[] calldata data
    ) external onlyDataDeliverer {
        require(!requestFulfilled[requestId], "SatelliteOracle: request already fulfilled");
        
        for (uint256 i = 0; i < data.length; i++) {
            bytes32 locationHash = _getLocationHash(data[i].latitude, data[i].longitude);
            _wildfireData[locationHash] = data[i];
            _allFireDetections.push(data[i]);
            
            emit WildfireDataReceived(
                requestId,
                data[i].latitude,
                data[i].longitude,
                data[i].confidence,
                data[i].timestamp
            );
        }
        
        requestFulfilled[requestId] = true;
        
        // Callback to requester if it's a contract
        address callback = callbacks[requestId];
        if (callback != address(0) && _isContract(callback)) {
            // Call the callback function on the requesting contract
            (bool success, ) = callback.call(
                abi.encodeWithSignature("onWildfireDataReceived(bytes32,uint256)", requestId, data.length)
            );
            // We don't revert on callback failure to ensure data is stored
            if (!success) {
                // Log but don't revert
            }
        }
    }

    /**
     * @notice Deliver vegetation data from CRE workflow
     * @param requestId The request ID being fulfilled
     * @param data The vegetation data array
     */
    function deliverVegetationData(
        bytes32 requestId,
        VegetationData[] calldata data
    ) external onlyDataDeliverer {
        require(!requestFulfilled[requestId], "SatelliteOracle: request already fulfilled");
        
        for (uint256 i = 0; i < data.length; i++) {
            bytes32 locationHash = _getLocationHash(data[i].latitude, data[i].longitude);
            _vegetationData[locationHash] = data[i];
            
            emit VegetationDataReceived(
                requestId,
                data[i].latitude,
                data[i].longitude,
                data[i].ndvi,
                data[i].timestamp
            );
        }
        
        requestFulfilled[requestId] = true;
    }

    /**
     * @notice Directly push wildfire data without a prior request (for real-time monitoring)
     * @param data Array of wildfire detections
     */
    function pushWildfireData(WildfireData[] calldata data) external onlyDataDeliverer {
        bytes32 pushId = keccak256(abi.encodePacked(block.timestamp, block.number, "push"));
        
        for (uint256 i = 0; i < data.length; i++) {
            bytes32 locationHash = _getLocationHash(data[i].latitude, data[i].longitude);
            _wildfireData[locationHash] = data[i];
            _allFireDetections.push(data[i]);
            
            emit WildfireDataReceived(
                pushId,
                data[i].latitude,
                data[i].longitude,
                data[i].confidence,
                data[i].timestamp
            );
        }
    }

    /**
     * @inheritdoc ISatelliteOracle
     */
    function getWildfireData(
        int256 latitude,
        int256 longitude
    ) external view override returns (WildfireData memory data) {
        bytes32 locationHash = _getLocationHash(latitude, longitude);
        return _wildfireData[locationHash];
    }

    /**
     * @inheritdoc ISatelliteOracle
     */
    function getVegetationData(
        int256 latitude,
        int256 longitude
    ) external view override returns (VegetationData memory data) {
        bytes32 locationHash = _getLocationHash(latitude, longitude);
        return _vegetationData[locationHash];
    }

    /**
     * @inheritdoc ISatelliteOracle
     */
    function checkActiveFire(
        BoundingBox calldata area,
        uint256 minConfidence
    ) external view override returns (bool hasActiveFire, uint256 fireCount) {
        uint256 count = 0;
        uint256 recentThreshold = block.timestamp - 24 hours; // Only consider fires in last 24 hours
        
        for (uint256 i = 0; i < _allFireDetections.length; i++) {
            WildfireData memory fire = _allFireDetections[i];
            
            // Check if fire is within bounding box
            if (
                fire.latitude >= area.minLat &&
                fire.latitude <= area.maxLat &&
                fire.longitude >= area.minLon &&
                fire.longitude <= area.maxLon &&
                fire.confidence >= minConfidence &&
                fire.timestamp >= recentThreshold
            ) {
                count++;
            }
        }
        
        return (count > 0, count);
    }

    /**
     * @notice Get all recent fire detections in an area
     * @param area The bounding box to search
     * @param maxResults Maximum number of results to return
     * @return fires Array of fire detections
     */
    function getFiresInArea(
        BoundingBox calldata area,
        uint256 maxResults
    ) external view returns (WildfireData[] memory fires) {
        // First pass: count matching fires
        uint256 count = 0;
        uint256 recentThreshold = block.timestamp - 24 hours;
        
        for (uint256 i = 0; i < _allFireDetections.length && count < maxResults; i++) {
            WildfireData memory fire = _allFireDetections[i];
            if (
                fire.latitude >= area.minLat &&
                fire.latitude <= area.maxLat &&
                fire.longitude >= area.minLon &&
                fire.longitude <= area.maxLon &&
                fire.timestamp >= recentThreshold
            ) {
                count++;
            }
        }
        
        // Second pass: populate array
        fires = new WildfireData[](count);
        uint256 index = 0;
        
        for (uint256 i = 0; i < _allFireDetections.length && index < count; i++) {
            WildfireData memory fire = _allFireDetections[i];
            if (
                fire.latitude >= area.minLat &&
                fire.latitude <= area.maxLat &&
                fire.longitude >= area.minLon &&
                fire.longitude <= area.maxLon &&
                fire.timestamp >= recentThreshold
            ) {
                fires[index] = fire;
                index++;
            }
        }
        
        return fires;
    }

    /**
     * @notice Get total number of fire detections stored
     * @return count Total fire detections
     */
    function getTotalFireDetections() external view returns (uint256 count) {
        return _allFireDetections.length;
    }

    // ============ Admin Functions ============

    /**
     * @notice Update the data deliverer address
     * @param newDeliverer The new authorized data deliverer
     */
    function setDataDeliverer(address newDeliverer) external onlyOwner {
        require(newDeliverer != address(0), "SatelliteOracle: zero address");
        address oldDeliverer = dataDeliverer;
        dataDeliverer = newDeliverer;
        emit DataDelivererUpdated(oldDeliverer, newDeliverer);
    }

    /**
     * @notice Transfer ownership of the contract
     * @param newOwner The new owner address
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "SatelliteOracle: zero address");
        address oldOwner = owner;
        owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }

    /**
     * @notice Clear old fire detections to manage storage
     * @param maxAge Maximum age in seconds for fire detections to keep
     */
    function pruneOldDetections(uint256 maxAge) external onlyOwner {
        uint256 threshold = block.timestamp - maxAge;
        uint256 writeIndex = 0;
        
        for (uint256 readIndex = 0; readIndex < _allFireDetections.length; readIndex++) {
            if (_allFireDetections[readIndex].timestamp >= threshold) {
                if (writeIndex != readIndex) {
                    _allFireDetections[writeIndex] = _allFireDetections[readIndex];
                }
                writeIndex++;
            }
        }
        
        // Remove old entries
        while (_allFireDetections.length > writeIndex) {
            _allFireDetections.pop();
        }
    }

    // ============ Internal Functions ============

    /**
     * @notice Generate a unique request ID
     * @param requester The address making the request
     * @param dataType The type of data being requested
     * @return requestId The unique request identifier
     */
    function _generateRequestId(address requester, uint8 dataType) internal returns (bytes32) {
        return keccak256(abi.encodePacked(
            requester,
            dataType,
            block.timestamp,
            block.number,
            ++_requestNonce
        ));
    }

    /**
     * @notice Generate a hash for a geographic location
     * @param latitude The latitude in microdegrees
     * @param longitude The longitude in microdegrees
     * @return locationHash The hash of the location
     */
    function _getLocationHash(int256 latitude, int256 longitude) internal pure returns (bytes32) {
        // Round to 3 decimal places (0.001 degrees ≈ 111 meters) for indexing
        int256 roundedLat = (latitude / 1000) * 1000;
        int256 roundedLon = (longitude / 1000) * 1000;
        return keccak256(abi.encodePacked(roundedLat, roundedLon));
    }

    /**
     * @notice Check if an address is a contract
     * @param account The address to check
     * @return True if the address is a contract
     */
    function _isContract(address account) internal view returns (bool) {
        uint256 size;
        assembly {
            size := extcodesize(account)
        }
        return size > 0;
    }
}
