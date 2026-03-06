const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SatelliteOracle", function () {
  let oracle;
  let owner, dataDeliverer, user;

  beforeEach(async function () {
    [owner, dataDeliverer, user] = await ethers.getSigners();

    const SatelliteOracle = await ethers.getContractFactory("SatelliteOracle");
    oracle = await SatelliteOracle.deploy(dataDeliverer.address);
    await oracle.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await oracle.owner()).to.equal(owner.address);
    });

    it("Should set the correct data deliverer", async function () {
      expect(await oracle.dataDeliverer()).to.equal(dataDeliverer.address);
    });
  });

  describe("Request Data", function () {
    it("Should create a wildfire data request", async function () {
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };

      const tx = await oracle.connect(user).requestWildfireData(area);
      const receipt = await tx.wait();

      // Check event was emitted
      const event = receipt.logs.find(
        (log) => log.fragment && log.fragment.name === "DataRequested"
      );
      expect(event).to.not.be.undefined;
    });
  });

  describe("Deliver Data", function () {
    it("Should allow data deliverer to push wildfire data", async function () {
      const fireData = [
        {
          latitude: 38500000n,
          longitude: -121500000n,
          brightness: 35000n,
          confidence: 95n,
          frp: 1250n,
          timestamp: BigInt(Math.floor(Date.now() / 1000)),
          satellite: ethers.encodeBytes32String("VIIRS_SNPP"),
        },
      ];

      const tx = await oracle.connect(dataDeliverer).pushWildfireData(fireData);
      const receipt = await tx.wait();

      // Check event was emitted
      const event = receipt.logs.find(
        (log) => log.fragment && log.fragment.name === "WildfireDataReceived"
      );
      expect(event).to.not.be.undefined;

      expect(await oracle.getTotalFireDetections()).to.equal(1n);
    });

    it("Should reject data from unauthorized sender", async function () {
      const fireData = [
        {
          latitude: 38500000n,
          longitude: -121500000n,
          brightness: 35000n,
          confidence: 95n,
          frp: 1250n,
          timestamp: BigInt(Math.floor(Date.now() / 1000)),
          satellite: ethers.encodeBytes32String("VIIRS_SNPP"),
        },
      ];

      try {
        await oracle.connect(user).pushWildfireData(fireData);
        expect.fail("Expected transaction to revert");
      } catch (error) {
        expect(error.message).to.include("caller is not data deliverer");
      }
    });
  });

  describe("Check Active Fire", function () {
    it("Should detect active fire in area", async function () {
      // Push fire data
      const fireData = [
        {
          latitude: 38500000n,
          longitude: -121500000n,
          brightness: 35000n,
          confidence: 95n,
          frp: 1250n,
          timestamp: BigInt(Math.floor(Date.now() / 1000)),
          satellite: ethers.encodeBytes32String("VIIRS_SNPP"),
        },
      ];

      await oracle.connect(dataDeliverer).pushWildfireData(fireData);

      // Check for fire
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };

      const [hasActiveFire, fireCount] = await oracle.checkActiveFire(area, 70);
      expect(hasActiveFire).to.be.true;
      expect(fireCount).to.equal(1n);
    });

    it("Should not detect fire outside area", async function () {
      // Push fire data
      const fireData = [
        {
          latitude: 38500000n,
          longitude: -121500000n,
          brightness: 35000n,
          confidence: 95n,
          frp: 1250n,
          timestamp: BigInt(Math.floor(Date.now() / 1000)),
          satellite: ethers.encodeBytes32String("VIIRS_SNPP"),
        },
      ];

      await oracle.connect(dataDeliverer).pushWildfireData(fireData);

      // Check different area
      const area = {
        minLat: 40000000,
        maxLat: 41000000,
        minLon: -120000000,
        maxLon: -119000000,
      };

      const [hasActiveFire, fireCount] = await oracle.checkActiveFire(area, 70);
      expect(hasActiveFire).to.be.false;
      expect(fireCount).to.equal(0n);
    });
  });
});

describe("WildfireInsurance", function () {
  let oracle, insurance;
  let owner, dataDeliverer, treasury, user;

  const MIN_PREMIUM = ethers.parseEther("0.01");
  const COVERAGE_MULTIPLIER = 100n;

  beforeEach(async function () {
    [owner, dataDeliverer, treasury, user] = await ethers.getSigners();

    // Deploy oracle
    const SatelliteOracle = await ethers.getContractFactory("SatelliteOracle");
    oracle = await SatelliteOracle.deploy(dataDeliverer.address);
    await oracle.waitForDeployment();

    // Deploy insurance
    const WildfireInsurance = await ethers.getContractFactory("WildfireInsurance");
    insurance = await WildfireInsurance.deploy(
      await oracle.getAddress(),
      treasury.address,
      MIN_PREMIUM,
      COVERAGE_MULTIPLIER
    );
    await insurance.waitForDeployment();

    // Fund insurance contract
    await owner.sendTransaction({
      to: await insurance.getAddress(),
      value: ethers.parseEther("100"),
    });
  });

  describe("Create Policy", function () {
    it("Should create a policy with correct parameters", async function () {
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };
      const premium = ethers.parseEther("0.1");
      const duration = 30 * 24 * 60 * 60; // 30 days

      const tx = await insurance.connect(user).createPolicy(area, duration, 70, { value: premium });
      const receipt = await tx.wait();

      // Check event was emitted
      const event = receipt.logs.find(
        (log) => log.fragment && log.fragment.name === "PolicyCreated"
      );
      expect(event).to.not.be.undefined;

      const policy = await insurance.getPolicy(1);
      expect(policy.policyholder).to.equal(user.address);
      expect(policy.premium).to.equal(premium);
      expect(policy.coverageAmount).to.equal(premium * COVERAGE_MULTIPLIER);
    });

    it("Should reject policy with low premium", async function () {
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };
      const lowPremium = ethers.parseEther("0.001");

      try {
        await insurance.connect(user).createPolicy(area, 30 * 24 * 60 * 60, 70, { value: lowPremium });
        expect.fail("Expected transaction to revert");
      } catch (error) {
        expect(error.message).to.include("premium too low");
      }
    });
  });

  describe("Claim Processing", function () {
    it("Should auto-process claim when fire detected", async function () {
      // Create policy
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };
      const premium = ethers.parseEther("0.1");

      await insurance.connect(user).createPolicy(area, 30 * 24 * 60 * 60, 70, { value: premium });

      // Push fire data
      const fireData = [
        {
          latitude: 38500000n,
          longitude: -121500000n,
          brightness: 35000n,
          confidence: 95n,
          frp: 1250n,
          timestamp: BigInt(Math.floor(Date.now() / 1000)),
          satellite: ethers.encodeBytes32String("VIIRS_SNPP"),
        },
      ];

      await oracle.connect(dataDeliverer).pushWildfireData(fireData);

      // Get user balance before
      const balanceBefore = await ethers.provider.getBalance(user.address);

      // Process claim
      await insurance.autoProcessClaim(1);

      // Check policy status
      const policy = await insurance.getPolicy(1);
      expect(policy.status).to.equal(3n); // ClaimPaid

      // Check user balance increased
      const balanceAfter = await ethers.provider.getBalance(user.address);
      expect(balanceAfter).to.be.greaterThan(balanceBefore);
    });

    it("Should not process claim without fire", async function () {
      // Create policy
      const area = {
        minLat: 38000000,
        maxLat: 39000000,
        minLon: -122000000,
        maxLon: -121000000,
      };
      const premium = ethers.parseEther("0.1");

      await insurance.connect(user).createPolicy(area, 30 * 24 * 60 * 60, 70, { value: premium });

      // Try to process claim without fire
      await insurance.autoProcessClaim(1);

      // Policy should still be active
      const policy = await insurance.getPolicy(1);
      expect(policy.status).to.equal(0n); // Active
    });
  });
});
