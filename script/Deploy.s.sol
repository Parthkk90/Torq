// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../contracts/SatelliteOracle.sol";
import "../contracts/WildfireInsurance.sol";

/**
 * @title DeployScript
 * @notice Deployment script for Satellite Oracle Network contracts
 * @dev Deploy to Tenderly Virtual TestNet for hackathon submission
 */
contract DeployScript is Script {
    // Deployment addresses
    SatelliteOracle public oracle;
    WildfireInsurance public insurance;

    // Configuration
    address public dataDeliverer;
    address public treasury;
    uint256 public minPremium;
    uint256 public coverageMultiplier;

    function setUp() public {
        // Load configuration from environment
        dataDeliverer = vm.envOr("DATA_DELIVERER_ADDRESS", address(0));
        treasury = vm.envOr("TREASURY_ADDRESS", address(0));
        minPremium = vm.envOr("MIN_PREMIUM", uint256(0.01 ether));
        coverageMultiplier = vm.envOr("COVERAGE_MULTIPLIER", uint256(100));
    }

    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying Satellite Oracle Network...");
        console.log("Deployer:", deployer);
        console.log("Data Deliverer:", dataDeliverer);
        console.log("Treasury:", treasury);

        vm.startBroadcast(deployerPrivateKey);

        // If no data deliverer specified, use deployer
        if (dataDeliverer == address(0)) {
            dataDeliverer = deployer;
        }

        // If no treasury specified, use deployer
        if (treasury == address(0)) {
            treasury = deployer;
        }

        // Deploy SatelliteOracle
        oracle = new SatelliteOracle(dataDeliverer);
        console.log("SatelliteOracle deployed at:", address(oracle));

        // Deploy WildfireInsurance
        insurance = new WildfireInsurance(
            address(oracle),
            treasury,
            minPremium,
            coverageMultiplier
        );
        console.log("WildfireInsurance deployed at:", address(insurance));

        // Fund insurance contract with initial reserves
        (bool success, ) = address(insurance).call{value: 1 ether}("");
        require(success, "Failed to fund insurance contract");
        console.log("Insurance contract funded with 1 ETH");

        vm.stopBroadcast();

        // Print deployment summary
        console.log("\n=== Deployment Summary ===");
        console.log("SatelliteOracle:", address(oracle));
        console.log("WildfireInsurance:", address(insurance));
        console.log("Data Deliverer:", dataDeliverer);
        console.log("Treasury:", treasury);
        console.log("Min Premium:", minPremium);
        console.log("Coverage Multiplier:", coverageMultiplier);
    }
}

/**
 * @title DeployToTenderly
 * @notice Specialized deployment for Tenderly Virtual TestNet
 */
contract DeployToTenderly is DeployScript {
    function run() public override {
        console.log("=== Deploying to Tenderly Virtual TestNet ===");
        console.log("Network: Ethereum Mainnet Fork");
        console.log("");

        super.run();

        console.log("\n=== Next Steps ===");
        console.log("1. Copy contract addresses to your CRE workflow config");
        console.log("2. View transactions in Tenderly Explorer");
        console.log("3. Test data delivery with mock satellite data");
    }
}
