// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./interfaces/ISatelliteOracle.sol";
import "./interfaces/IParametricInsurance.sol";
import "./SatelliteOracle.sol";

/**
 * @title WildfireInsurance
 * @notice Parametric insurance contract for wildfire coverage
 * @dev Automatically triggers payouts when satellite data confirms wildfire in covered area
 * @author Torq Team - Chainlink Hackathon 2026
 */
contract WildfireInsurance is IParametricInsurance {
    // ============ State Variables ============

    /// @notice Reference to the satellite oracle
    SatelliteOracle public immutable oracle;

    /// @notice Contract owner
    address public owner;

    /// @notice Policy ID counter
    uint256 private _policyIdCounter;

    /// @notice Mapping from policy ID to policy details
    mapping(uint256 => Policy) private _policies;

    /// @notice Mapping from policy ID to pending claim request
    mapping(uint256 => bytes32) public pendingClaims;

    /// @notice Mapping from policyholder to their policy IDs
    mapping(address => uint256[]) public holderPolicies;

    /// @notice Minimum premium required (in wei)
    uint256 public minPremium;

    /// @notice Premium to coverage ratio (e.g., 100 = 1:100, premium of 0.1 ETH covers 10 ETH)
    uint256 public coverageMultiplier;

    /// @notice Default confidence threshold for fire detection
    uint256 public defaultConfidenceThreshold;

    /// @notice Treasury for premium collection
    address public treasury;

    /// @notice Total premiums collected
    uint256 public totalPremiums;

    /// @notice Total claims paid
    uint256 public totalClaimsPaid;

    // ============ Events ============

    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);
    event ParametersUpdated(uint256 minPremium, uint256 coverageMultiplier, uint256 defaultThreshold);

    // ============ Modifiers ============

    modifier onlyOwner() {
        require(msg.sender == owner, "WildfireInsurance: caller is not owner");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == address(oracle), "WildfireInsurance: caller is not oracle");
        _;
    }

    modifier policyExists(uint256 policyId) {
        require(_policies[policyId].policyholder != address(0), "WildfireInsurance: policy does not exist");
        _;
    }

    // ============ Constructor ============

    /**
     * @notice Initialize the insurance contract
     * @param _oracle Address of the SatelliteOracle contract
     * @param _treasury Address to receive premiums
     * @param _minPremium Minimum premium in wei
     * @param _coverageMultiplier Multiplier for coverage amount
     */
    constructor(
        address _oracle,
        address _treasury,
        uint256 _minPremium,
        uint256 _coverageMultiplier
    ) {
        require(_oracle != address(0), "WildfireInsurance: zero oracle address");
        require(_treasury != address(0), "WildfireInsurance: zero treasury address");
        
        oracle = SatelliteOracle(_oracle);
        owner = msg.sender;
        treasury = _treasury;
        minPremium = _minPremium;
        coverageMultiplier = _coverageMultiplier;
        defaultConfidenceThreshold = 70; // 70% confidence default
    }

    // ============ External Functions ============

    /**
     * @inheritdoc IParametricInsurance
     */
    function createPolicy(
        ISatelliteOracle.BoundingBox calldata coveredArea,
        uint256 duration,
        uint256 triggerThreshold
    ) external payable override returns (uint256 policyId) {
        require(msg.value >= minPremium, "WildfireInsurance: premium too low");
        require(duration >= 1 days, "WildfireInsurance: duration too short");
        require(duration <= 365 days, "WildfireInsurance: duration too long");
        require(triggerThreshold >= 50 && triggerThreshold <= 100, "WildfireInsurance: invalid threshold");
        
        // Validate bounding box
        require(coveredArea.maxLat > coveredArea.minLat, "WildfireInsurance: invalid latitude range");
        require(coveredArea.maxLon > coveredArea.minLon, "WildfireInsurance: invalid longitude range");
        
        // Calculate coverage amount based on premium
        uint256 coverage = msg.value * coverageMultiplier;
        
        // Create policy
        policyId = ++_policyIdCounter;
        _policies[policyId] = Policy({
            policyholder: msg.sender,
            premium: msg.value,
            coverageAmount: coverage,
            startTime: block.timestamp,
            endTime: block.timestamp + duration,
            coveredArea: coveredArea,
            status: PolicyStatus.Active,
            triggerThreshold: triggerThreshold
        });
        
        holderPolicies[msg.sender].push(policyId);
        totalPremiums += msg.value;
        
        emit PolicyCreated(
            policyId,
            msg.sender,
            msg.value,
            coverage,
            block.timestamp,
            block.timestamp + duration
        );
        
        return policyId;
    }

    /**
     * @inheritdoc IParametricInsurance
     */
    function fileClaim(uint256 policyId) external override policyExists(policyId) returns (bytes32 requestId) {
        Policy storage policy = _policies[policyId];
        
        require(msg.sender == policy.policyholder, "WildfireInsurance: not policyholder");
        require(policy.status == PolicyStatus.Active, "WildfireInsurance: policy not active");
        require(block.timestamp >= policy.startTime, "WildfireInsurance: policy not started");
        require(block.timestamp <= policy.endTime, "WildfireInsurance: policy expired");
        require(pendingClaims[policyId] == bytes32(0), "WildfireInsurance: claim already pending");
        
        // Request wildfire data from oracle
        requestId = oracle.requestWildfireData(policy.coveredArea);
        pendingClaims[policyId] = requestId;
        policy.status = PolicyStatus.ClaimPending;
        
        emit ClaimFiled(policyId, requestId, block.timestamp);
        
        return requestId;
    }

    /**
     * @inheritdoc IParametricInsurance
     */
    function processOracleData(
        uint256 policyId,
        ISatelliteOracle.WildfireData calldata data
    ) external override policyExists(policyId) {
        // This can be called by anyone once oracle data is available
        Policy storage policy = _policies[policyId];
        
        require(
            policy.status == PolicyStatus.Active || policy.status == PolicyStatus.ClaimPending,
            "WildfireInsurance: invalid policy status"
        );
        
        // Check if fire is within covered area
        bool isInArea = (
            data.latitude >= policy.coveredArea.minLat &&
            data.latitude <= policy.coveredArea.maxLat &&
            data.longitude >= policy.coveredArea.minLon &&
            data.longitude <= policy.coveredArea.maxLon
        );
        
        // Check confidence threshold
        bool meetsThreshold = data.confidence >= policy.triggerThreshold;
        
        // Check if data is recent (within last 24 hours)
        bool isRecent = data.timestamp >= block.timestamp - 24 hours;
        
        if (isInArea && meetsThreshold && isRecent) {
            _approveClaim(policyId, data);
        }
    }

    /**
     * @notice Callback function called by the oracle when data is received
     * @param requestId The request ID that was fulfilled
     * @param fireCount Number of fire detections in the response
     */
    function onWildfireDataReceived(bytes32 requestId, uint256 fireCount) external onlyOracle {
        // Find the policy associated with this request
        // In production, we'd maintain a reverse mapping
        // For now, this serves as an event hook
        if (fireCount > 0) {
            // Fire detected - policies with pending claims will be processed
        }
    }

    /**
     * @notice Automatically check and process claims based on oracle data
     * @param policyId The policy to check
     */
    function autoProcessClaim(uint256 policyId) external policyExists(policyId) {
        Policy storage policy = _policies[policyId];
        
        require(policy.status == PolicyStatus.Active, "WildfireInsurance: policy not active");
        require(block.timestamp <= policy.endTime, "WildfireInsurance: policy expired");
        
        // Check oracle for active fires in the covered area
        (bool hasActiveFire, uint256 fireCount) = oracle.checkActiveFire(
            policy.coveredArea,
            policy.triggerThreshold
        );
        
        if (hasActiveFire && fireCount > 0) {
            // Get fire details
            ISatelliteOracle.WildfireData[] memory fires = oracle.getFiresInArea(
                policy.coveredArea,
                1 // Just need one fire to trigger
            );
            
            if (fires.length > 0) {
                bytes32 dataHash = keccak256(abi.encode(fires[0]));
                
                emit AutomaticTrigger(
                    policyId,
                    dataHash,
                    fires[0].confidence,
                    block.timestamp
                );
                
                _approveClaim(policyId, fires[0]);
            }
        }
    }

    /**
     * @inheritdoc IParametricInsurance
     */
    function getPolicy(uint256 policyId) external view override returns (Policy memory policy) {
        return _policies[policyId];
    }

    /**
     * @inheritdoc IParametricInsurance
     */
    function isEligibleForClaim(uint256 policyId) external view override returns (bool eligible) {
        Policy storage policy = _policies[policyId];
        
        if (policy.policyholder == address(0)) return false;
        if (policy.status != PolicyStatus.Active) return false;
        if (block.timestamp < policy.startTime) return false;
        if (block.timestamp > policy.endTime) return false;
        
        return true;
    }

    /**
     * @notice Get all policies for a policyholder
     * @param holder The policyholder address
     * @return policyIds Array of policy IDs
     */
    function getPoliciesForHolder(address holder) external view returns (uint256[] memory policyIds) {
        return holderPolicies[holder];
    }

    /**
     * @notice Get contract statistics
     * @return totalPolicies Total number of policies created
     * @return premiums Total premiums collected
     * @return claims Total claims paid
     * @return balance Current contract balance
     */
    function getStats() external view returns (
        uint256 totalPolicies,
        uint256 premiums,
        uint256 claims,
        uint256 balance
    ) {
        return (_policyIdCounter, totalPremiums, totalClaimsPaid, address(this).balance);
    }

    // ============ Admin Functions ============

    /**
     * @notice Update contract parameters
     * @param _minPremium New minimum premium
     * @param _coverageMultiplier New coverage multiplier
     * @param _defaultThreshold New default confidence threshold
     */
    function updateParameters(
        uint256 _minPremium,
        uint256 _coverageMultiplier,
        uint256 _defaultThreshold
    ) external onlyOwner {
        require(_defaultThreshold >= 50 && _defaultThreshold <= 100, "WildfireInsurance: invalid threshold");
        
        minPremium = _minPremium;
        coverageMultiplier = _coverageMultiplier;
        defaultConfidenceThreshold = _defaultThreshold;
        
        emit ParametersUpdated(_minPremium, _coverageMultiplier, _defaultThreshold);
    }

    /**
     * @notice Update treasury address
     * @param _treasury New treasury address
     */
    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "WildfireInsurance: zero address");
        address oldTreasury = treasury;
        treasury = _treasury;
        emit TreasuryUpdated(oldTreasury, _treasury);
    }

    /**
     * @notice Withdraw funds to treasury
     * @param amount Amount to withdraw
     */
    function withdrawToTreasury(uint256 amount) external onlyOwner {
        require(amount <= address(this).balance, "WildfireInsurance: insufficient balance");
        payable(treasury).transfer(amount);
    }

    /**
     * @notice Fund the contract for payouts
     */
    function fund() external payable {
        // Simply receive ETH for payout reserves
    }

    /**
     * @notice Cancel an expired policy
     * @param policyId The policy to cancel
     */
    function cancelExpiredPolicy(uint256 policyId) external policyExists(policyId) {
        Policy storage policy = _policies[policyId];
        
        require(block.timestamp > policy.endTime, "WildfireInsurance: policy not expired");
        require(policy.status == PolicyStatus.Active, "WildfireInsurance: policy not active");
        
        policy.status = PolicyStatus.Expired;
    }

    // ============ Internal Functions ============

    /**
     * @notice Approve and pay a claim
     * @param policyId The policy ID
     * @param data The wildfire data that triggered the claim
     */
    function _approveClaim(uint256 policyId, ISatelliteOracle.WildfireData memory data) internal {
        Policy storage policy = _policies[policyId];
        
        require(
            address(this).balance >= policy.coverageAmount,
            "WildfireInsurance: insufficient funds for payout"
        );
        
        policy.status = PolicyStatus.ClaimApproved;
        
        emit ClaimApproved(policyId, policy.coverageAmount, block.timestamp);
        
        // Execute payout
        policy.status = PolicyStatus.ClaimPaid;
        totalClaimsPaid += policy.coverageAmount;
        
        payable(policy.policyholder).transfer(policy.coverageAmount);
        
        emit ClaimPaid(policyId, policy.policyholder, policy.coverageAmount);
    }

    // ============ Receive Function ============

    receive() external payable {}
}
