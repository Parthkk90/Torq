// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../contracts/SatelliteOracle.sol";
import "../contracts/WildfireInsurance.sol";
import "../contracts/interfaces/ISatelliteOracle.sol";

/**
 * @title SimulateFireScript
 * @notice Script to simulate fire detection and insurance payout
 * @dev Use this to demonstrate the full workflow on Tenderly
 */
contract SimulateFireScript is Script {
    // Contract addresses (set these after deployment)
    address public oracleAddress;
    address public insuranceAddress;

    function setUp() public {
        oracleAddress = vm.envAddress("SATELLITE_ORACLE_ADDRESS");
        insuranceAddress = vm.envAddress("WILDFIRE_INSURANCE_ADDRESS");
    }

    function run() public {
        uint256 dataDelivererKey = vm.envUint("PRIVATE_KEY");
        address dataDeliverer = vm.addr(dataDelivererKey);

        SatelliteOracle oracle = SatelliteOracle(oracleAddress);
        WildfireInsurance insurance = WildfireInsurance(payable(insuranceAddress));

        console.log("=== Simulating Fire Detection ===");
        console.log("Oracle:", oracleAddress);
        console.log("Insurance:", insuranceAddress);
        console.log("Data Deliverer:", dataDeliverer);

        vm.startBroadcast(dataDelivererKey);

        // Simulate fire detection data from NASA FIRMS
        // Location: Northern California (approximate coordinates)
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](2);
        
        // Fire 1: High confidence detection
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,      // 38.5° N (in microdegrees)
            longitude: -121500000,   // 121.5° W (in microdegrees)
            brightness: 35000,       // 350.00 K
            confidence: 95,          // 95% confidence
            frp: 1250,               // 12.5 MW fire radiative power
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        // Fire 2: Medium confidence detection
        fires[1] = ISatelliteOracle.WildfireData({
            latitude: 38520000,      // 38.52° N
            longitude: -121480000,   // 121.48° W
            brightness: 33000,       // 330.00 K
            confidence: 78,          // 78% confidence
            frp: 850,                // 8.5 MW
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        // Push fire data to oracle
        oracle.pushWildfireData(fires);
        console.log("Pushed 2 fire detections to oracle");

        // Check if fires are recorded
        uint256 totalFires = oracle.getTotalFireDetections();
        console.log("Total fire detections in oracle:", totalFires);

        vm.stopBroadcast();

        console.log("\n=== Fire Detection Simulation Complete ===");
        console.log("Check Tenderly Explorer for transaction details");
    }
}

/**
 * @title CreatePolicyScript
 * @notice Script to create a test insurance policy
 */
contract CreatePolicyScript is Script {
    function run() public {
        uint256 userKey = vm.envUint("PRIVATE_KEY");
        address insuranceAddress = vm.envAddress("WILDFIRE_INSURANCE_ADDRESS");

        WildfireInsurance insurance = WildfireInsurance(payable(insuranceAddress));

        console.log("=== Creating Test Insurance Policy ===");

        vm.startBroadcast(userKey);

        // Define coverage area: Northern California
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,   // 38° N
            maxLat: 39000000,   // 39° N
            minLon: -122000000, // 122° W
            maxLon: -121000000  // 121° W
        });

        // Create policy with 0.05 ETH premium, 30 days duration, 70% confidence threshold
        uint256 policyId = insurance.createPolicy{value: 0.05 ether}(
            area,
            30 days,
            70 // 70% confidence threshold
        );

        console.log("Policy created with ID:", policyId);

        // Get policy details
        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        console.log("Policyholder:", policy.policyholder);
        console.log("Premium:", policy.premium);
        console.log("Coverage Amount:", policy.coverageAmount);
        console.log("Start Time:", policy.startTime);
        console.log("End Time:", policy.endTime);

        vm.stopBroadcast();

        console.log("\n=== Policy Created Successfully ===");
    }
}

/**
 * @title ProcessClaimScript
 * @notice Script to process a claim based on oracle data
 */
contract ProcessClaimScript is Script {
    function run() public {
        uint256 userKey = vm.envUint("PRIVATE_KEY");
        address insuranceAddress = vm.envAddress("WILDFIRE_INSURANCE_ADDRESS");
        uint256 policyId = vm.envUint("POLICY_ID");

        WildfireInsurance insurance = WildfireInsurance(payable(insuranceAddress));

        console.log("=== Processing Claim for Policy ===");
        console.log("Policy ID:", policyId);

        vm.startBroadcast(userKey);

        // Auto-process the claim based on oracle data
        insurance.autoProcessClaim(policyId);

        // Check policy status
        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        console.log("Policy Status:", uint256(policy.status));

        vm.stopBroadcast();

        if (policy.status == IParametricInsurance.PolicyStatus.ClaimPaid) {
            console.log("Claim approved and paid!");
            console.log("Payout amount:", policy.coverageAmount);
        } else {
            console.log("Claim not triggered - no qualifying fire detected");
        }
    }
}
