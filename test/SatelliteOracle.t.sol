// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../contracts/SatelliteOracle.sol";
import "../contracts/WildfireInsurance.sol";
import "../contracts/interfaces/ISatelliteOracle.sol";
import "../contracts/interfaces/IParametricInsurance.sol";

/**
 * @title SatelliteOracleTest
 * @notice Unit tests for SatelliteOracle contract
 */
contract SatelliteOracleTest is Test {
    SatelliteOracle public oracle;
    address public owner;
    address public dataDeliverer;
    address public user;

    function setUp() public {
        owner = address(this);
        dataDeliverer = makeAddr("dataDeliverer");
        user = makeAddr("user");

        oracle = new SatelliteOracle(dataDeliverer);
    }

    function test_Deployment() public view {
        assertEq(oracle.owner(), owner);
        assertEq(oracle.dataDeliverer(), dataDeliverer);
    }

    function test_RequestWildfireData() public {
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        bytes32 requestId = oracle.requestWildfireData(area);

        assertTrue(requestId != bytes32(0));
        assertEq(oracle.requesters(requestId), user);
    }

    function test_DeliverWildfireData() public {
        // First, create a request
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        bytes32 requestId = oracle.requestWildfireData(area);

        // Prepare fire data
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](1);
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,
            longitude: -121500000,
            brightness: 35000,
            confidence: 95,
            frp: 1250,
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        // Deliver data as data deliverer
        vm.prank(dataDeliverer);
        oracle.deliverWildfireData(requestId, fires);

        // Verify data was stored
        assertTrue(oracle.requestFulfilled(requestId));
        assertEq(oracle.getTotalFireDetections(), 1);
    }

    function test_RevertWhenUnauthorizedDelivery() public {
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](1);
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,
            longitude: -121500000,
            brightness: 35000,
            confidence: 95,
            frp: 1250,
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        vm.prank(user);
        vm.expectRevert("SatelliteOracle: caller is not data deliverer");
        oracle.pushWildfireData(fires);
    }

    function test_CheckActiveFire() public {
        // Add fire data
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](1);
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,
            longitude: -121500000,
            brightness: 35000,
            confidence: 95,
            frp: 1250,
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        vm.prank(dataDeliverer);
        oracle.pushWildfireData(fires);

        // Check for active fire
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        (bool hasActiveFire, uint256 fireCount) = oracle.checkActiveFire(area, 70);
        assertTrue(hasActiveFire);
        assertEq(fireCount, 1);
    }

    function test_CheckNoFireOutsideArea() public {
        // Add fire data
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](1);
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,
            longitude: -121500000,
            brightness: 35000,
            confidence: 95,
            frp: 1250,
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        vm.prank(dataDeliverer);
        oracle.pushWildfireData(fires);

        // Check different area (no fire)
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 40000000,
            maxLat: 41000000,
            minLon: -120000000,
            maxLon: -119000000
        });

        (bool hasActiveFire, uint256 fireCount) = oracle.checkActiveFire(area, 70);
        assertFalse(hasActiveFire);
        assertEq(fireCount, 0);
    }

    function test_SetDataDeliverer() public {
        address newDeliverer = makeAddr("newDeliverer");
        
        oracle.setDataDeliverer(newDeliverer);
        assertEq(oracle.dataDeliverer(), newDeliverer);
    }

    function test_RevertSetDataDelivererByNonOwner() public {
        address newDeliverer = makeAddr("newDeliverer");
        
        vm.prank(user);
        vm.expectRevert("SatelliteOracle: caller is not owner");
        oracle.setDataDeliverer(newDeliverer);
    }
}

/**
 * @title WildfireInsuranceTest
 * @notice Unit tests for WildfireInsurance contract
 */
contract WildfireInsuranceTest is Test {
    SatelliteOracle public oracle;
    WildfireInsurance public insurance;
    address public owner;
    address public dataDeliverer;
    address public user;
    address public treasury;

    uint256 constant MIN_PREMIUM = 0.01 ether;
    uint256 constant COVERAGE_MULTIPLIER = 100;

    function setUp() public {
        owner = address(this);
        dataDeliverer = makeAddr("dataDeliverer");
        user = makeAddr("user");
        treasury = makeAddr("treasury");

        // Deploy contracts
        oracle = new SatelliteOracle(dataDeliverer);
        insurance = new WildfireInsurance(
            address(oracle),
            treasury,
            MIN_PREMIUM,
            COVERAGE_MULTIPLIER
        );

        // Fund user and insurance contract
        vm.deal(user, 10 ether);
        vm.deal(address(insurance), 100 ether);
    }

    function test_CreatePolicy() public {
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        uint256 policyId = insurance.createPolicy{value: 0.1 ether}(
            area,
            30 days,
            70
        );

        assertEq(policyId, 1);

        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        assertEq(policy.policyholder, user);
        assertEq(policy.premium, 0.1 ether);
        assertEq(policy.coverageAmount, 0.1 ether * COVERAGE_MULTIPLIER);
        assertEq(uint256(policy.status), uint256(IParametricInsurance.PolicyStatus.Active));
    }

    function test_RevertCreatePolicyWithLowPremium() public {
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        vm.expectRevert("WildfireInsurance: premium too low");
        insurance.createPolicy{value: 0.001 ether}(area, 30 days, 70);
    }

    function test_FileClaim() public {
        // Create policy
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        uint256 policyId = insurance.createPolicy{value: 0.1 ether}(area, 30 days, 70);

        // File claim
        vm.prank(user);
        bytes32 requestId = insurance.fileClaim(policyId);

        assertTrue(requestId != bytes32(0));

        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        assertEq(uint256(policy.status), uint256(IParametricInsurance.PolicyStatus.ClaimPending));
    }

    function test_AutoProcessClaim() public {
        // Create policy
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        uint256 policyId = insurance.createPolicy{value: 0.1 ether}(area, 30 days, 70);

        // Add fire data within coverage area
        ISatelliteOracle.WildfireData[] memory fires = new ISatelliteOracle.WildfireData[](1);
        fires[0] = ISatelliteOracle.WildfireData({
            latitude: 38500000,
            longitude: -121500000,
            brightness: 35000,
            confidence: 95,
            frp: 1250,
            timestamp: block.timestamp,
            satellite: bytes32("VIIRS_SNPP")
        });

        vm.prank(dataDeliverer);
        oracle.pushWildfireData(fires);

        // Record user balance before claim
        uint256 balanceBefore = user.balance;

        // Auto-process claim
        insurance.autoProcessClaim(policyId);

        // Verify claim was paid
        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        assertEq(uint256(policy.status), uint256(IParametricInsurance.PolicyStatus.ClaimPaid));
        assertEq(user.balance, balanceBefore + policy.coverageAmount);
    }

    function test_NoClaimWithoutFire() public {
        // Create policy
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        uint256 policyId = insurance.createPolicy{value: 0.1 ether}(area, 30 days, 70);

        // Try to auto-process without fire data
        insurance.autoProcessClaim(policyId);

        // Policy should still be active (no fire detected)
        IParametricInsurance.Policy memory policy = insurance.getPolicy(policyId);
        assertEq(uint256(policy.status), uint256(IParametricInsurance.PolicyStatus.Active));
    }

    function test_GetPoliciesForHolder() public {
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.startPrank(user);
        insurance.createPolicy{value: 0.1 ether}(area, 30 days, 70);
        insurance.createPolicy{value: 0.2 ether}(area, 60 days, 80);
        vm.stopPrank();

        uint256[] memory policies = insurance.getPoliciesForHolder(user);
        assertEq(policies.length, 2);
        assertEq(policies[0], 1);
        assertEq(policies[1], 2);
    }

    function test_GetStats() public {
        ISatelliteOracle.BoundingBox memory area = ISatelliteOracle.BoundingBox({
            minLat: 38000000,
            maxLat: 39000000,
            minLon: -122000000,
            maxLon: -121000000
        });

        vm.prank(user);
        insurance.createPolicy{value: 0.1 ether}(area, 30 days, 70);

        (uint256 totalPolicies, uint256 premiums, uint256 claims, uint256 balance) = insurance.getStats();
        assertEq(totalPolicies, 1);
        assertEq(premiums, 0.1 ether);
        assertEq(claims, 0);
        assertGt(balance, 0);
    }
}
