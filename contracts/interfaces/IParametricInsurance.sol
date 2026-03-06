// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./ISatelliteOracle.sol";

/**
 * @title IParametricInsurance
 * @notice Interface for parametric insurance contracts
 * @dev Defines the structure for insurance policies triggered by satellite data
 */
interface IParametricInsurance {
    /// @notice Enum representing policy status
    enum PolicyStatus {
        Active,
        ClaimPending,
        ClaimApproved,
        ClaimPaid,
        Expired,
        Cancelled
    }

    /// @notice Struct representing an insurance policy
    struct Policy {
        address policyholder;           // Address of the policyholder
        uint256 premium;                // Premium paid in wei
        uint256 coverageAmount;         // Maximum payout amount
        uint256 startTime;              // Policy start timestamp
        uint256 endTime;                // Policy end timestamp
        ISatelliteOracle.BoundingBox coveredArea;  // Geographic area covered
        PolicyStatus status;            // Current policy status
        uint256 triggerThreshold;       // Threshold for automatic trigger (e.g., confidence level)
    }

    /// @notice Emitted when a new policy is created
    event PolicyCreated(
        uint256 indexed policyId,
        address indexed policyholder,
        uint256 premium,
        uint256 coverageAmount,
        uint256 startTime,
        uint256 endTime
    );

    /// @notice Emitted when a claim is filed
    event ClaimFiled(
        uint256 indexed policyId,
        bytes32 indexed requestId,
        uint256 timestamp
    );

    /// @notice Emitted when a claim is approved
    event ClaimApproved(
        uint256 indexed policyId,
        uint256 payoutAmount,
        uint256 timestamp
    );

    /// @notice Emitted when a claim is paid out
    event ClaimPaid(
        uint256 indexed policyId,
        address indexed policyholder,
        uint256 amount
    );

    /// @notice Emitted when a policy is automatically triggered
    event AutomaticTrigger(
        uint256 indexed policyId,
        bytes32 indexed dataHash,
        uint256 confidence,
        uint256 timestamp
    );

    /**
     * @notice Create a new insurance policy
     * @param coveredArea The geographic area to cover
     * @param duration Duration of the policy in seconds
     * @param triggerThreshold Minimum confidence for automatic trigger
     * @return policyId The unique identifier for the new policy
     */
    function createPolicy(
        ISatelliteOracle.BoundingBox calldata coveredArea,
        uint256 duration,
        uint256 triggerThreshold
    ) external payable returns (uint256 policyId);

    /**
     * @notice File a claim on a policy
     * @param policyId The policy to claim against
     * @return requestId The oracle request ID for verification
     */
    function fileClaim(uint256 policyId) external returns (bytes32 requestId);

    /**
     * @notice Process oracle data and trigger payouts if conditions are met
     * @param policyId The policy to check
     * @param data The wildfire data from the oracle
     */
    function processOracleData(uint256 policyId, ISatelliteOracle.WildfireData calldata data) external;

    /**
     * @notice Get policy details
     * @param policyId The policy ID
     * @return policy The policy struct
     */
    function getPolicy(uint256 policyId) external view returns (Policy memory policy);

    /**
     * @notice Check if a policy is eligible for a claim
     * @param policyId The policy ID
     * @return eligible True if the policy can file a claim
     */
    function isEligibleForClaim(uint256 policyId) external view returns (bool eligible);
}
