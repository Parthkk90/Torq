// Torq Frontend Application
// Professional Insurance Platform with Web3 Integration

// Contract Configuration - Local Hardhat Network
const CONTRACT_CONFIG = {
    INSURANCE_ADDRESS: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512", // WildfireInsurance on localhost
    ORACLE_ADDRESS: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // SatelliteOracle on localhost
    NETWORK_ID: 31337, // Hardhat Local Network Chain ID
    NETWORK_NAME: "Hardhat Local Network", 
    RPC_URL: "http://127.0.0.1:8545", // Local Hardhat Node
    EXPLORER_BASE: "http://localhost:8545" // Local node (no explorer)
};

// Demo mode flag - hybrid demo (real wallet + transactions, mock fire data)
const DEMO_MODE = false; // Now using real transactions
const MOCK_FIRE_DATA_ONLY = true; // Only mock NASA data, everything else is real

// Insurance Contract ABI (exactly matching deployed contract)
const INSURANCE_ABI = [
    {
        "inputs": [
            {"name": "coveredArea", "type": "tuple", "components": [
                {"name": "minLat", "type": "int256"},
                {"name": "maxLat", "type": "int256"},
                {"name": "minLon", "type": "int256"},
                {"name": "maxLon", "type": "int256"}
            ]},
            {"name": "duration", "type": "uint256"},
            {"name": "triggerThreshold", "type": "uint256"}
        ],
        "name": "createPolicy",
        "outputs": [{"name": "policyId", "type": "uint256"}],
        "stateMutability": "payable",
        "type": "function"
    },
    {
        "inputs": [{"name": "policyId", "type": "uint256"}],
        "name": "autoProcessClaim",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"name": "policyId", "type": "uint256"}],
        "name": "getPolicy",
        "outputs": [{
            "name": "policy",
            "type": "tuple",
            "components": [
                {"name": "policyholder", "type": "address"},
                {"name": "premium", "type": "uint256"},
                {"name": "coverageAmount", "type": "uint256"},
                {"name": "startTime", "type": "uint256"},
                {"name": "endTime", "type": "uint256"},
                {"name": "coveredArea", "type": "tuple", "components": [
                    {"name": "minLat", "type": "int256"},
                    {"name": "maxLat", "type": "int256"},
                    {"name": "minLon", "type": "int256"},
                    {"name": "maxLon", "type": "int256"}
                ]},
                {"name": "status", "type": "uint8"},
                {"name": "triggerThreshold", "type": "uint256"}
            ]
        }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"name": "holder", "type": "address"}],
        "name": "getPoliciesForHolder",
        "outputs": [{"name": "policyIds", "type": "uint256[]"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "minPremium",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "owner",
        "outputs": [{"name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "policyId", "type": "uint256"},
            {"indexed": true, "name": "policyholder", "type": "address"},
            {"indexed": false, "name": "premium", "type": "uint256"},
            {"indexed": false, "name": "coverageAmount", "type": "uint256"},
            {"indexed": false, "name": "startTime", "type": "uint256"},
            {"indexed": false, "name": "endTime", "type": "uint256"}
        ],
        "name": "PolicyCreated",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "policyId", "type": "uint256"},
            {"indexed": true, "name": "policyholder", "type": "address"},
            {"indexed": false, "name": "amount", "type": "uint256"}
        ],
        "name": "ClaimPaid",
        "type": "event"
    }
];

// Oracle Contract ABI (for fire data)
const ORACLE_ABI = [
    {
        "inputs": [
            {"name": "area", "type": "tuple", "components": [
                {"name": "latMin", "type": "int256"},
                {"name": "latMax", "type": "int256"},
                {"name": "lonMin", "type": "int256"},
                {"name": "lonMax", "type": "int256"}
            ]},
            {"name": "minConfidence", "type": "uint8"}
        ],
        "name": "checkActiveFire",
        "outputs": [{"name": "", "type": "bool"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{"name": "", "type": "uint256"}],
        "name": "fires",
        "outputs": [
            {"name": "latitude", "type": "int256"},
            {"name": "longitude", "type": "int256"},
            {"name": "brightness", "type": "uint256"},
            {"name": "confidence", "type": "uint8"},
            {"name": "timestamp", "type": "uint256"}
        ],
        "stateMutability": "view",
        "type": "function"
    }
];

// Global State
let provider = null;
let signer = null;
let userAddress = null;
let insuranceContract = null;
let oracleContract = null;
let mockFireData = [];

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    console.log('🔥 Torq - Initializing application...');
    
    // Show demo banner (professional mode - no debug panel)
    const demoBanner = document.getElementById('demoBanner');
    
    if (demoBanner) {
        demoBanner.style.display = 'block';
    }
    
    // Setup event listeners
    setupEventListeners();
    
    // Wait for ethers to load before checking wallet
    await waitForEthers();
    
    // Check if wallet is already connected
    await checkWalletConnection();
    
    // Load mock fire data initially
    loadMockFireData();
    
    // Update coordinates display
    updateCoordinatesDisplay();
    
    console.log('✅ Application initialized successfully');
    
    // Update debug info periodically if needed
    if (typeof updateDebugInfo === 'function') {
        setInterval(updateDebugInfo, 5000); // Update every 5 seconds if function exists
    }
}

// === DEBUG FUNCTIONS ===

async function testContractConnection() {
    try {
        console.log('🧪 Testing contract connection...');
        
        // Check if contract code exists
        const code = await provider.getCode(CONTRACT_CONFIG.INSURANCE_ADDRESS);
        console.log('📝 Contract code length:', code.length);
        
        if (code === '0x') {
            console.error('❌ No contract deployed at address:', CONTRACT_CONFIG.INSURANCE_ADDRESS);
            console.error('💡 Solutions:');
            console.error('   1. Make sure Hardhat node is running: npx hardhat node');
            console.error('   2. Deploy contracts: npx hardhat run scripts/deploy.js --network localhost');
            console.error('   3. Make sure MetaMask is on "Hardhat Local" network (Chain ID 31337)');
            console.error('   4. Refresh this page after fixing');
            
            alert(`❌ Contract Not Found!\n\n` +
                  `No contract deployed at:\n${CONTRACT_CONFIG.INSURANCE_ADDRESS}\n\n` +
                  `Make sure:\n` +
                  `1. Hardhat node is running\n` +
                  `2. Contracts are deployed\n` +
                  `3. MetaMask is on "Hardhat Local" network\n\n` +
                  `Check console (F12) for detailed instructions.`);
            return false;
        }
        
        // Test reading contract state
        console.log('🔍 Testing contract methods...');
        
        // Check if we can call basic functions
        try {
            const owner = await insuranceContract.owner();
            console.log('✅ Contract owner:', owner);
        } catch (e) {
            console.error('❌ Cannot read owner():', e.message);
        }
        
        try {
            const counter = await insuranceContract.policyCounter();
            console.log('✅ Policy counter:', counter.toString());
        } catch (e) {
            console.error('❌ Cannot read policyCounter():', e.message);
        }
        
        try {
            const minPremium = await insuranceContract.minPremium();
            console.log('✅ Min premium:', ethers.utils.formatEther(minPremium), 'ETH');
        } catch (e) {
            console.error('❌ Cannot read minPremium():', e.message);
        }
        
        console.log('✅ Contract connection test complete');
        return true;
        
    } catch (error) {
        console.error('❌ Contract test failed:', error);
        return false;
    }
}

async function waitForEthers() {
    console.log('⏳ Waiting for ethers.js library to load...');
    
    let attempts = 0;
    const maxAttempts = 20; // 10 seconds total
    
    while (typeof ethers === 'undefined' && attempts < maxAttempts) {
        console.log(`⏳ Ethers.js loading... (${attempts + 1}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, 500));
        attempts++;
    }
    
    if (typeof ethers === 'undefined') {
        console.error('❌ Ethers.js failed to load after 10 seconds');
        return false;
    }
    
    console.log('✅ Ethers.js loaded and ready!');
    return true;
}

// Simplified status checking (no UI updates needed)
function updateDebugInfo() {
    // Simple console logging for development - no UI elements
    if (typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask) {
        console.log('✅ MetaMask detected');
    }
    
    if (typeof ethers !== 'undefined') {
        console.log('✅ Ethers.js loaded');
    }
    
    if (userAddress) {
        console.log(`✅ Wallet connected: ${userAddress}`);
    }
}

function setupEventListeners() {
    // Wallet connection
    document.getElementById('connectWallet').addEventListener('click', connectWallet);
    
    // Navigation links
    document.querySelectorAll('.nav-menu a[href^="#"]').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
    
    // Form submission
    document.getElementById('policyForm').addEventListener('submit', handlePolicyCreation);
    
    // Coordinate inputs - update display in real-time
    const coordInputs = ['latMin', 'latMax', 'lonMin', 'lonMax'];
    coordInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', updateCoordinatesDisplay);
    });
    
    // Premium input - update coverage display
    document.getElementById('premium').addEventListener('input', updateCoverageDisplay);
    
    // Detect location button
    document.getElementById('detectLocation').addEventListener('click', detectUserLocation);
    
    // Test wallet button (debug mode only)
    const testWalletBtn = document.getElementById('testWalletBtn');
    if (testWalletBtn) {
        testWalletBtn.addEventListener('click', () => {
            console.log('🔧 Manual wallet test triggered');
            connectWallet(true);
        });
    }
    
    console.log('📱 Event listeners setup complete');
}

// === WALLET CONNECTION ===

async function checkWalletConnection() {
    console.log('🔍 Checking existing wallet connection...');
    
    if (typeof window.ethereum !== 'undefined') {
        try {
            const accounts = await window.ethereum.request({method: 'eth_accounts'});
            console.log('🔍 Found accounts:', accounts.length);
            
            if (accounts.length > 0) {
                console.log('✅ Wallet already connected, auto-connecting...');
                const connected = await connectWallet(false);
                if (connected) {
                    console.log('✅ Auto-connection successful');
                } else {
                    console.log('❌ Auto-connection failed');
                }
            } else {
                console.log('ℹ️ No connected accounts found');
            }
        } catch (error) {
            console.error('❌ Error checking wallet connection:', error);
        }
    } else {
        console.log('❌ MetaMask not detected');
    }
}

async function connectWallet(showPrompt = true) {
    console.log('🔗 Attempting wallet connection...');
    
    // Check if MetaMask is installed
    if (typeof window.ethereum === 'undefined') {
        const errorMsg = 'MetaMask is required to use this application. Please install MetaMask extension and refresh the page.';
        console.error('❌', errorMsg);
        alert(errorMsg);
        return false;
    }
    
    console.log('✅ MetaMask detected');

    try {
        console.log('📝 Requesting account access...');
        
        // Request account access
        let accounts;
        if (showPrompt) {
            accounts = await window.ethereum.request({method: 'eth_requestAccounts'});
        } else {
            accounts = await window.ethereum.request({method: 'eth_accounts'});
        }
        
        if (!accounts || accounts.length === 0) {
            throw new Error('No accounts found. Please connect MetaMask.');
        }
        
        console.log('✅ Accounts found:', accounts.length);

        // Check if ethers is loaded (wait up to 5 seconds)
        let ethersLoaded = false;
        let attempts = 0;
        const maxAttempts = 10; // 5 seconds total
        
        while (!ethersLoaded && attempts < maxAttempts) {
            if (typeof ethers !== 'undefined') {
                ethersLoaded = true;
                break;
            }
            
            console.log(`⏳ Waiting for ethers.js to load... (attempt ${attempts + 1}/${maxAttempts})`);
            await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms
            attempts++;
        }
        
        if (!ethersLoaded) {
            throw new Error('Ethers.js library failed to load after 5 seconds. Please refresh the page or check your internet connection.');
        }
        
        console.log('✅ Ethers.js loaded and ready');

        // Check if user is on Tenderly network  
        const chainId = await window.ethereum.request({ method: 'eth_chainId' });
        const currentChainId = parseInt(chainId, 16);
        
        console.log(`🌐 Current Chain ID: ${currentChainId}, Required: ${CONTRACT_CONFIG.NETWORK_ID}`);
        
        if (currentChainId !== CONTRACT_CONFIG.NETWORK_ID) {
            const switchMessage = `🌐 Network Switch Required!\n\n` +
                `Current Network: Chain ID ${currentChainId}\n` +
                `Required Network: Hardhat Local (Chain ID ${CONTRACT_CONFIG.NETWORK_ID})\n\n` +
                `⚠️  Make sure Hardhat node is running in terminal:\n` +
                `   npx hardhat node\n\n` +
                `Click OK to add/switch networks automatically,\n` +
                `or Cancel to add manually.`;
                
            if (confirm(switchMessage)) {
                try {
                    await switchToTenderlyNetwork();
                    // Reload page after network switch
                    setTimeout(() => window.location.reload(), 1000);
                    return;
                } catch (error) {
                    console.error('❌ Auto network setup failed:', error);
                }
            }
        }

        // Initialize ethers provider
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();
        
        console.log('✅ Provider initialized, user address:', userAddress);

        // Always initialize contracts for real transactions
        console.log('🔗 Initializing smart contracts...');
        insuranceContract = new ethers.Contract(
            CONTRACT_CONFIG.INSURANCE_ADDRESS,
            INSURANCE_ABI,
            signer
        );
        
        oracleContract = new ethers.Contract(
            CONTRACT_CONFIG.ORACLE_ADDRESS,
            ORACLE_ABI,
            provider
        );
        console.log('✅ Smart contracts initialized');
        console.log('📋 Insurance Contract:', CONTRACT_CONFIG.INSURANCE_ADDRESS);
        console.log('🛰️ Oracle Contract:', CONTRACT_CONFIG.ORACLE_ADDRESS);
        
        // Test contract connection
        await testContractConnection();

        // Update UI
        console.log('🖼️ Updating wallet UI...');
        await updateWalletUI();
        
        // Load user policies
        console.log('📋 Loading user policies...');
        await loadUserPolicies();
    
    // Auto-refresh policies every 10 seconds to catch claim status changes
    setInterval(async () => {
        if (userAddress && document.visibilityState === 'visible') {
            await loadUserPolicies();
            // Also reload claims if that section is visible
            if (document.getElementById('claimsSection').style.display !== 'none') {
                await loadClaimsSection();
            }
        }
    }, 10000);
        // Update debug info
        updateDebugInfo();
        
        return true;
        
    } catch (error) {
        console.error('❌ Error connecting wallet:', error);
        
        let errorMessage = 'Failed to connect wallet: ';
        
        if (error.code === 4001) {
            errorMessage += 'User rejected the connection request.';
        } else if (error.code === -32002) {
            errorMessage += 'Connection request already pending. Please check MetaMask.';
        } else if (error.message.includes('User denied')) {
            errorMessage += 'User denied account access.';
        } else {
            errorMessage += error.message || 'Unknown error occurred.';
        }
        
        console.error('Full error details:', error);
        alert(errorMessage + '\n\nPlease check browser console for details.');
        return false;
    }
}

async function updateWalletUI() {
    const connectButton = document.getElementById('connectWallet');
    const walletStatus = document.getElementById('walletStatus');
    const walletAddress = document.getElementById('walletAddress');
    const walletBalance = document.getElementById('walletBalance');

    if (userAddress) {
        // Update button
        connectButton.innerHTML = '<i class="fas fa-check"></i> Connected';
        connectButton.style.background = '#10b981';

        // Show wallet status
        walletStatus.style.display = 'block';
        walletAddress.textContent = `${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;

        // Get balance
        const balance = await provider.getBalance(userAddress);
        const ethBalance = ethers.utils.formatEther(balance);
        walletBalance.textContent = `${parseFloat(ethBalance).toFixed(4)} ETH`;

        // Show policy dashboard
        document.getElementById('policyDashboard').style.display = 'block';
    }
}

// === POLICY CREATION ===

async function handlePolicyCreation(event) {
    event.preventDefault();

    if (!userAddress) {
        alert('Please connect your wallet first.');
        return;
    }

    const formData = new FormData(event.target);
    
    try {
        showLoadingOverlay(true);

        // Get form values
        const propertyName = document.getElementById('propertyName').value;
        const latMin = parseFloat(document.getElementById('latMin').value);
        const latMax = parseFloat(document.getElementById('latMax').value);
        const lonMin = parseFloat(document.getElementById('lonMin').value);
        const lonMax = parseFloat(document.getElementById('lonMax').value);
        const duration = parseInt(document.getElementById('duration').value);
        const fireThreshold = parseInt(document.getElementById('fireThreshold').value);
        const premium = parseFloat(document.getElementById('premium').value);

        // Validate inputs
        if (latMin >= latMax) {
            throw new Error('South latitude must be less than North latitude');
        }
        if (lonMin >= lonMax) {
            throw new Error('West longitude must be less than East longitude');
        }

        // Convert to contract's BoundingBox format (minLat/maxLat/minLon/maxLon)
        const area = {
            minLat: Math.round(latMin * 1_000_000),
            maxLat: Math.round(latMax * 1_000_000),
            minLon: Math.round(lonMin * 1_000_000),
            maxLon: Math.round(lonMax * 1_000_000)
        };

        // Convert duration to seconds
        const durationSeconds = duration * 24 * 60 * 60;

        console.log('🟦 Creating policy with parameters:', {
            area,
            duration: durationSeconds,
            fireThreshold,
            premium: `${premium} ETH`
        });

        // Always use real smart contract transactions
        let tx, receipt, policyId;

        // Show Tenderly network confirmation
        const confirmMessage = `🛡️ TORQ WILDFIRE INSURANCE POLICY\n\n` +
            `Coverage Area: ${latMin}° to ${latMax}°N, ${lonMin}° to ${lonMax}°\n` +
            `Premium: ${premium} ETH\n` +
            `Coverage: ${(premium * 100).toFixed(2)} ETH\n` +
            `Duration: ${duration} days\n\n` +
            `Network: Torq Tenderly TestNet (Chain ID: 9991)\n\n` +
            `Click OK to proceed with MetaMask`;
            
        if (!confirm(confirmMessage)) {
            showLoadingOverlay(false);
            return;
        }

        console.log('🔗 Creating real policy on blockchain...');
        console.log('📋 Contract Address:', CONTRACT_CONFIG.INSURANCE_ADDRESS);
        console.log('💰 Premium Amount:', premium, 'ETH');
        console.log('⛽ Debug - area:', area);
        console.log('⏰ Debug - duration:', durationSeconds);
        console.log('🎯 Debug - threshold:', fireThreshold);
        
        // Check current network
        const network = await provider.getNetwork();
        console.log('🌐 Current network:', network.chainId);
        
        // Get current gas price
        const gasPrice = await provider.getGasPrice();
        console.log('⛽ Current gas price:', ethers.utils.formatUnits(gasPrice, 'gwei'), 'gwei');
        
        // Real smart contract call - matching exact contract signature
        tx = await insuranceContract.createPolicy(
            area,
            durationSeconds,
            fireThreshold,  // triggerThreshold: 50-100 confidence level
            {
                value: ethers.utils.parseEther(premium.toString()),
                gasLimit: 300000,
                gasPrice: gasPrice.mul(120).div(100)
            }
        );

        console.log('📝 Transaction submitted:', tx.hash);

        // Wait for confirmation
        receipt = await tx.wait();
        console.log('✅ Transaction confirmed:', receipt.transactionHash);

        // Find the PolicyCreated event
        const policyCreatedEvent = receipt.events?.find(
            event => event.event === 'PolicyCreated'
        );
        
        policyId = policyCreatedEvent ? policyCreatedEvent.args.policyId.toString() : 'Unknown';

        // Show success modal
        showSuccessModal(policyId, premium * 100, receipt.transactionHash);

        // Wait a moment for blockchain state to propagate
        console.log('⏳ Waiting for blockchain state to commit...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Reload policies with retry logic
        console.log('🔄 Reloading policies...');
        let retries = 3;
        while (retries > 0) {
            await loadUserPolicies();
            
            // Check if policies loaded
            const policiesGrid = document.getElementById('policiesGrid');
            if (policiesGrid && !policiesGrid.innerHTML.includes('No policies found')) {
                console.log('✅ Policies loaded successfully!');
                break;
            }
            
            retries--;
            if (retries > 0) {
                console.log(`⏳ Retrying policy load... (${retries} retries left)`);
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
        }
        
        // Update wallet balance
        await updateWalletUI();
        
        // Make sure policy dashboard is visible
        const policyDashboard = document.getElementById('policyDashboard');
        if (policyDashboard) {
            policyDashboard.style.display = 'block';
        }
        
        // Scroll to policy dashboard to show the newly created policy
        setTimeout(() => {
            const policyDashboard = document.getElementById('policyDashboard');
            if (policyDashboard) {
                policyDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 500); // Wait for modal to close

        // Reset form
        event.target.reset();
        updateCoordinatesDisplay();
        updateCoverageDisplay();
        
        console.log('✅ Policy creation complete! Scroll down to see your new policy.');
        
        // Show success message
        alert(`🎉 Policy Created Successfully!\n\n` +
              `Policy ID: ${policyId}\n` +
              `Premium Paid: ${ethers.utils.formatEther(premium)} ETH\n` +
              `Coverage: ${ethers.utils.formatEther(coverage)} ETH\n\n` +
              `✅ Your policy is now active!\n` +
              `📍 Check "My Policies" section below.\n\n` +
              `💡 Tip: If your policy doesn't appear immediately,\n` +
              `   click the "Refresh Policies" button.`);

    } catch (error) {
        console.error('❌ Error creating policy:', error);
        console.error('❌ Full error object:', JSON.stringify(error, null, 2));
        
        let errorMessage = 'Failed to create policy. ';
        if (error.code === 4001) {
            errorMessage += 'Transaction was cancelled by user.';
        } else if (error.code === -32603) {
            errorMessage += 'Internal JSON-RPC error. Try refreshing and reconnecting wallet.';
        } else if (error.message.includes('insufficient funds')) {
            errorMessage += 'Insufficient funds for transaction.';
        } else if (error.message.includes('gas')) {
            errorMessage += 'Gas estimation failed. Contract may not be deployed correctly.';
        } else if (error.message.includes('revert')) {
            errorMessage += 'Transaction would revert. Check contract parameters.';
        } else {
            errorMessage += error.message || 'Please try again.';
        }
        
        alert(errorMessage + '\n\nCheck console for detailed error.');
    } finally {
        showLoadingOverlay(false);
    }
}

function updateCoordinatesDisplay() {
    const latMin = document.getElementById('latMin').value || '38.0';
    const latMax = document.getElementById('latMax').value || '39.0';
    const lonMin = document.getElementById('lonMin').value || '-122.0';
    const lonMax = document.getElementById('lonMax').value || '-121.0';

    document.getElementById('displayNorth').textContent = `${latMax}°N`;
    document.getElementById('displaySouth').textContent = `${latMin}°N`;
    document.getElementById('displayWest').textContent = `${Math.abs(lonMin)}°W`;
    document.getElementById('displayEast').textContent = `${Math.abs(lonMax)}°W`;
}

function updateCoverageDisplay() {
    const premium = parseFloat(document.getElementById('premium').value) || 0.05;
    const coverage = premium * 100; // 100x multiplier
    
    document.getElementById('coverageAmount').textContent = `${coverage.toFixed(2)} ETH`;
    document.getElementById('premiumDisplay').textContent = premium.toFixed(2);
}

async function detectUserLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by this browser.');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            // Create a 0.1 degree bounding box around user's location
            document.getElementById('latMin').value = (lat - 0.05).toFixed(3);
            document.getElementById('latMax').value = (lat + 0.05).toFixed(3);
            document.getElementById('lonMin').value = (lon - 0.05).toFixed(3);
            document.getElementById('lonMax').value = (lon + 0.05).toFixed(3);
            
            updateCoordinatesDisplay();
            
            alert(`Location detected! Set coverage area around ${lat.toFixed(3)}, ${lon.toFixed(3)}`);
        },
        function(error) {
            console.error('Geolocation error:', error);
            alert('Unable to detect location. Please enter coordinates manually.');
        }
    );
}

// === POLICY MANAGEMENT ===

async function loadUserPolicies() {
    if (!userAddress) {
        console.log('⚠️ Cannot load policies - no user address');
        return;
    }
    
    if (!insuranceContract) {
        console.log('⚠️ Cannot load policies - contract not initialized');
        return;
    }

    try {
        console.log(`📊 Loading policies for user: ${userAddress}`);
        console.log(`📊 Contract address: ${insuranceContract.address}`);
        
        const policiesGrid = document.getElementById('policiesGrid');
        policiesGrid.innerHTML = '<div class="no-data"><i class="fas fa-spinner fa-spin"></i><p>Loading policies...</p></div>';
        
        let userPolicies = [];
        
        // Use getPoliciesForHolder() to get user's policy IDs directly
        console.log('🔍 Calling getPoliciesForHolder()...');
        const policyIds = await insuranceContract.getPoliciesForHolder(userAddress);
        console.log(`📋 Found ${policyIds.length} policy IDs:`, policyIds.map(id => id.toNumber()));

        // Load each policy using getPolicy()
        for (let i = 0; i < policyIds.length; i++) {
            try {
                const id = policyIds[i].toNumber();
                console.log(`🔍 Loading policy ${id}...`);
                const policy = await insuranceContract.getPolicy(id);
                console.log(`✅ Loaded policy ${id}:`, {
                    holder: policy.policyholder,
                    status: policy.status,
                    premium: ethers.utils.formatEther(policy.premium)
                });
                userPolicies.push({
                    id: id,
                    policyholder: policy.policyholder,
                    premium: policy.premium,
                    coverageAmount: policy.coverageAmount,
                    startTime: policy.startTime,
                    endTime: policy.endTime,
                    area: policy.coveredArea,   // coveredArea in contract
                    status: policy.status,
                    threshold: policy.triggerThreshold  // triggerThreshold in contract
                });
            } catch (error) {
                console.error(`⚠️ Error loading policy ${policyIds[i]}:`, error.message);
            }
        }

        console.log(`✅ Found ${userPolicies.length} policies for user ${userAddress}`);

        if (userPolicies.length === 0) {
            policiesGrid.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-shield-alt"></i>
                    <p>No policies found. Create your first policy above!</p>
                </div>
            `;
            return;
        }

        // Render policies
        userPolicies.forEach(policy => {
            const policyCard = createPolicyCard(policy);
            policiesGrid.appendChild(policyCard);
        });

        console.log(`✅ Loaded ${userPolicies.length} policies for user`);

    } catch (error) {
        console.error('❌ Error loading policies:', error);
    }
}

function createPolicyCard(policy) {
    const div = document.createElement('div');
    div.className = 'policy-card';

    // area.coveredArea uses minLat/maxLat/minLon/maxLon (contract BoundingBox format)
    const latMin = (policy.area.minLat / 1_000_000).toFixed(3);
    const latMax = (policy.area.maxLat / 1_000_000).toFixed(3);
    const lonMin = (policy.area.minLon / 1_000_000).toFixed(3);
    const lonMax = (policy.area.maxLon / 1_000_000).toFixed(3);

    const premium = ethers.utils.formatEther(policy.premium);
    const coverage = ethers.utils.formatEther(policy.coverageAmount);
    const startDate = new Date(policy.startTime * 1000).toLocaleDateString();
    const endDate = new Date(policy.endTime * 1000).toLocaleDateString();

    // Check policy status (0 = Active, 1 = ClaimPending, 2 = ClaimApproved, 3 = ClaimPaid, 4 = Expired, 5 = Cancelled)
    const isActive = policy.status === 0;
    const isPaid = policy.status === 3;
    const isExpired = policy.status === 4 || policy.status === 5;
    const isPending = policy.status === 1 || policy.status === 2;

    let status, statusText;
    if (isPaid) {
        status = 'claimed';
        statusText = 'Claimed';
    } else if (isPending) {
        status = 'pending';
        statusText = 'Processing';
    } else if (isActive) {
        status = 'active';
        statusText = 'Active';
    } else {
        status = 'expired';
        statusText = 'Expired';
    }

    // Show claim button for Active, ClaimPending, or ClaimApproved
    const canClaim = isActive || isPending;

    div.innerHTML = `
        <div class="policy-header">
            <div>
                <div class="policy-title">Policy #${policy.id}</div>
                <div class="policy-id">${latMin}, ${lonMin} → ${latMax}, ${lonMax}</div>
            </div>
            <div class="policy-status ${status}">${statusText}</div>
        </div>
        <div class="policy-details">
            <div class="policy-detail">
                <label>Premium Paid:</label>
                <span>${parseFloat(premium).toFixed(3)} ETH</span>
            </div>
            <div class="policy-detail">
                <label>Coverage Amount:</label>
                <span>${parseFloat(coverage).toFixed(2)} ETH</span>
            </div>
            <div class="policy-detail">
                <label>Fire Threshold:</label>
                <span>${policy.threshold} detection(s)</span>
            </div>
            <div class="policy-detail">
                <label>Coverage Period:</label>
                <span>${startDate} - ${endDate}</span>
            </div>
            ${canClaim ? `
                <button class="btn-secondary" onclick="processClaim(${policy.id})" style="margin-top: 1rem; width: 100%;">
                    <i class="fas fa-fire"></i>
                    Check for Claims  
                </button>
            ` : ''}
        </div>
    `;

    return div;
}

async function processClaim(policyId) {
    try {
        showLoadingOverlay(true, 'Checking for fires and processing claim...');

        // Get policy details to check for fires
        const policy = await insuranceContract.getPolicy(policyId);
        const fireDetection = checkFiresInArea(policy.coveredArea, policy.triggerThreshold);

        console.log('🔗 Processing claim for policy', policyId);
        console.log('🔥 Fire detection result:', fireDetection);
        
        // Demo mode with fire detection
        if (MOCK_FIRE_DATA_ONLY && fireDetection.detected) {
            // Simulate claim processing with delay for realism
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const coverage = ethers.utils.formatEther(policy.coverageAmount);
            
            showSuccessModal(
                policyId,
                parseFloat(coverage),
                '0x' + Math.random().toString(16).substring(2, 66) // Mock tx hash
            );
            
            // Show detailed alert
            alert(
                `🎉 CLAIM APPROVED - DEMO MODE\n\n` +
                `Policy #${policyId}\n` +
                `Fires Detected: ${fireDetection.count}\n` +
                `Highest Confidence: ${fireDetection.maxConfidence}%\n` +
                `Payout Amount: ${coverage} ETH\n\n` +
                `Fire Locations:\n${fireDetection.fires.map(f => 
                    `  • ${f.lat.toFixed(2)}°, ${f.lon.toFixed(2)}° (${f.confidence}% confidence)`
                ).join('\n')}\n\n` +
                `In production mode, this would trigger an actual blockchain transaction.`
            );
            
            await loadUserPolicies();
            if (document.getElementById('claimsSection').style.display !== 'none') {
                await loadClaimsSection();
            }
            return;
        }
        
        // Real contract interaction for non-demo mode
        const tx = await insuranceContract.autoProcessClaim(policyId, {
            gasLimit: 300000
        });

        console.log('🔥 Claim processing transaction:', tx.hash);
        
        const receipt = await tx.wait();
        console.log('✅ Claim processing completed:', receipt.transactionHash);

        // Check if ClaimPaid event was emitted
        const claimPaidEvent = receipt.events?.find(
            event => event.event === 'ClaimPaid'
        );

        if (claimPaidEvent) {
            const amount = ethers.utils.formatEther(claimPaidEvent.args.amount);
            alert(`🎉 Claim Successful! ${amount} ETH has been sent to your wallet.`);
        } else {
            alert('No claim payout triggered. No fires detected in your coverage area or threshold not met.');
        }

        await loadUserPolicies();
        if (document.getElementById('claimsSection').style.display !== 'none') {
            await loadClaimsSection();
        }
        await updateWalletUI();

    } catch (error) {
        console.error('❌ Error processing claim:', error);
        alert('Failed to process claim: ' + (error.message || 'Please try again.'));
    } finally {
        showLoadingOverlay(false);
    }
}

function checkFiresInArea(area, threshold) {
    // Ensure mockFireData is initialized
    if (!mockFireData || mockFireData.length === 0) {
        console.log('⚠️ No fire data available yet');
        return {
            detected: false,
            count: 0,
            fires: [],
            maxConfidence: 0,
            threshold
        };
    }
    
    // Convert contract coordinates (stored as integers with 6 decimal places)
    const minLat = area.minLat / 1_000_000;
    const maxLat = area.maxLat / 1_000_000;
    const minLon = area.minLon / 1_000_000;
    const maxLon = area.maxLon / 1_000_000;

    console.log(`🗺️ Checking fires in area: ${minLat} to ${maxLat}, ${minLon} to ${maxLon}`);

    // Find fires within the coverage area
    const firesInArea = mockFireData.filter(fire => {
        const inLatRange = fire.lat >= minLat && fire.lat <= maxLat;
        const inLonRange = fire.lon >= minLon && fire.lon <= maxLon;
        return inLatRange && inLonRange;
    });

    const detected = firesInArea.length >= threshold;
    const maxConfidence = firesInArea.length > 0 
        ? Math.max(...firesInArea.map(f => f.confidence)) 
        : 0;

    console.log(`🔥 Found ${firesInArea.length} fires in area (threshold: ${threshold})`);

    return {
        detected,
        count: firesInArea.length,
        fires: firesInArea,
        maxConfidence,
        threshold
    };
}

// === NAVIGATION FUNCTIONS ===

function handleNavigation(event) {
    event.preventDefault();
    const target = event.target.getAttribute('href').substring(1); // Remove #
    
    // Hide all sections
    const sections = ['home', 'policies', 'claims'];
    sections.forEach(section => {
        const element = document.getElementById(section + 'Section');
        if (element) {
            element.style.display = 'none';
        }
    });
    
    // Handle specific section visibility
    if (target === 'home') {
        // Show all home sections
        document.querySelector('.form-section').style.display = 'block';
        document.querySelector('.monitoring-section').style.display = 'block';
        document.querySelector('.how-it-works').style.display = 'block';
        if (document.getElementById('policyDashboard')) {
            document.getElementById('policyDashboard').style.display = userAddress ? 'block' : 'none';
        }
    } else if (target === 'policies') {
        // Hide home sections, show policies
        document.querySelector('.form-section').style.display = 'none';
        document.querySelector('.monitoring-section').style.display = 'none';
        document.querySelector('.how-it-works').style.display = 'none';
        if (document.getElementById('policyDashboard')) {
            document.getElementById('policyDashboard').style.display = 'block';
        }
        if (userAddress) {
            loadUserPolicies();
        }
    } else if (target === 'claims') {
        // Hide home sections, show claims
        document.querySelector('.form-section').style.display = 'none';
        document.getElementById('policyDashboard').style.display = 'none';
        document.querySelector('.monitoring-section').style.display = 'none';
        document.querySelector('.how-it-works').style.display = 'none';
        
        const claimsSection = document.getElementById('claimsSection');
        if (claimsSection) {
            claimsSection.style.display = 'block';
        }
        
        if (userAddress && insuranceContract) {
            loadClaimsSection();
        } else if (!userAddress) {
            document.getElementById('claimsGrid').innerHTML = `
                <div class="no-data">
                    <i class="fas fa-wallet"></i>
                    <p>Please connect your wallet to view and process claims.</p>
                    <button class="btn-primary" onclick="connectWallet()" style="margin-top: 1rem;">
                        <i class="fas fa-wallet"></i> Connect Wallet
                    </button>
                </div>
            `;
        } else {
            document.getElementById('claimsGrid').innerHTML = `
                <div class="no-data">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Initializing contracts... Please wait.</p>
                </div>
            `;
        }
    }
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadClaimsSection() {
    if (!userAddress) return;

    const claimsGrid = document.getElementById('claimsGrid');
    
    // Check if contract is initialized
    if (!insuranceContract) {
        console.error('❌ Insurance contract not initialized');
        claimsGrid.innerHTML = `
            <div class="no-data error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Please connect your wallet first to view claims.</p>
            </div>
        `;
        return;
    }

    try {
        console.log('📊 Loading claims for user...');
        console.log('🔥 Available mock fires:', mockFireData);
        
        claimsGrid.innerHTML = '<div class="loading-spinner-small"></div>';
        
        // Get all user policies
        const policyIds = await insuranceContract.getPoliciesForHolder(userAddress);
        console.log(`📋 Found ${policyIds.length} policy IDs for claims check`);

        let claimablePolicies = [];
        
        // Load each policy and check if it's claimable
        for (let i = 0; i < policyIds.length; i++) {
            try {
                const id = policyIds[i].toNumber();
                const policy = await insuranceContract.getPolicy(id);
                
                // Check if policy is Active (0) or in ClaimPending (1) or ClaimApproved (2) status
                const isClaimable = policy.status === 0 || policy.status === 1 || policy.status === 2;
                
                if (isClaimable) {
                    claimablePolicies.push({
                        id: id,
                        policyholder: policy.policyholder,
                        premium: policy.premium,
                        coverageAmount: policy.coverageAmount,
                        startTime: policy.startTime,
                        endTime: policy.endTime,
                        area: policy.coveredArea,
                        status: policy.status,
                        threshold: policy.triggerThreshold
                    });
                }
            } catch (error) {
                console.error(`⚠️ Error loading policy ${policyIds[i]}:`, error.message);
            }
        }

        if (claimablePolicies.length === 0) {
            claimsGrid.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-check-circle"></i>
                    <p>No claimable policies found. All your policies are either already claimed or expired.</p>
                </div>
            `;
            return;
        }

        // Check if we have fire data
        if (!mockFireData || mockFireData.length === 0) {
            claimsGrid.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-satellite-dish"></i>
                    <p><strong>No fire data available yet.</strong></p>
                    <p style="margin-top: 1rem; font-size: 0.875rem;">To simulate NASA satellite fire detection, run this command in a terminal:</p>
                    <code style="display: block; background: #f3f4f6; padding: 0.75rem; border-radius: 8px; margin: 1rem 0; font-family: monospace;">cd F:\\W3\\torq<br>pnpm run simulate:fires</code>
                    <p style="font-size: 0.875rem;">After running the command, refresh this page to see fire alerts.</p>
                </div>
            `;
            return;
        }

        // Render claimable policies
        claimsGrid.innerHTML = '';
        claimablePolicies.forEach(policy => {
            const claimCard = createClaimCard(policy);
            claimsGrid.appendChild(claimCard);
        });

        console.log(`✅ Loaded ${claimablePolicies.length} claimable policies`);

    } catch (error) {
        console.error('❌ Error loading claims:', error);
        let errorMessage = 'Error loading claims. ';
        
        if (error.message && error.message.includes('network')) {
            errorMessage += 'Network connection issue. Please check your connection.';
        } else if (error.message && error.message.includes('rejected')) {
            errorMessage += 'Transaction was rejected.';
        } else if (error.code === 'CALL_EXCEPTION') {
            errorMessage += 'Contract call failed. Please ensure contracts are deployed.';
        } else {
            errorMessage += 'Please try refreshing the page or reconnecting your wallet.';
        }
        
        document.getElementById('claimsGrid').innerHTML = `
            <div class="no-data error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>${errorMessage}</p>
                <button class="btn-secondary" onclick="location.reload()" style="margin-top: 1rem;">
                    <i class="fas fa-sync"></i> Refresh Page
                </button>
            </div>
        `;
    }
}

function createClaimCard(policy) {
    const div = document.createElement('div');
    div.className = 'claim-card';

    const latMin = (policy.area.minLat / 1_000_000).toFixed(3);
    const latMax = (policy.area.maxLat / 1_000_000).toFixed(3);
    const lonMin = (policy.area.minLon / 1_000_000).toFixed(3);
    const lonMax = (policy.area.maxLon / 1_000_000).toFixed(3);

    const premium = ethers.utils.formatEther(policy.premium);
    const coverage = ethers.utils.formatEther(policy.coverageAmount);
    const endDate = new Date(policy.endTime * 1000).toLocaleDateString();

    const statusText = policy.status === 0 ? 'Active' : policy.status === 1 ? 'Pending' : 'Approved';
    const statusClass = policy.status === 0 ? 'active' : 'pending';

    // Check if fires are detected in this policy's area
    const fireDetection = checkFiresInArea(policy.area, policy.threshold);
    const hasFireAlert = fireDetection.detected;

    div.innerHTML = `
        <div class="claim-header">
            <div class="claim-title">
                <h3>Policy #${policy.id}</h3>
                <span class="claim-status ${statusClass}">${statusText}</span>
            </div>
            <div class="claim-coverage">
                <span class="coverage-label">Potential Payout</span>
                <span class="coverage-amount">${parseFloat(coverage).toFixed(2)} ETH</span>
            </div>
        </div>
        ${hasFireAlert ? `
        <div class="fire-alert">
            <i class="fas fa-fire-alt"></i>
            <div class="fire-alert-content">
                <strong>🔥 FIRE DETECTED!</strong>
                <p>${fireDetection.count} fire(s) detected in your coverage area with up to ${fireDetection.maxConfidence}% confidence. Click below to process your claim.</p>
            </div>
        </div>
        ` : `
        <div class="fire-alert no-fire">
            <i class="fas fa-shield-alt"></i>
            <div class="fire-alert-content">
                <strong>No Fires Detected</strong>
                <p>Your area is currently safe. We'll continue monitoring 24/7.</p>
            </div>
        </div>
        `}
        <div class="claim-details">
            <div class="detail-row">
                <i class="fas fa-map-marked-alt"></i>
                <div>
                    <label>Coverage Area</label>
                    <span>${latMin}°N to ${latMax}°N, ${lonMin}°E to ${lonMax}°E</span>
                </div>
            </div>
            <div class="detail-row">
                <i class="fas fa-calendar-alt"></i>
                <div>
                    <label>Valid Until</label>
                    <span>${endDate}</span>
                </div>
            </div>
            <div class="detail-row">
                <i class="fas fa-fire"></i>
                <div>
                    <label>Fire Detection Threshold</label>
                    <span>${policy.threshold} detection(s) required</span>
                </div>
            </div>
            ${hasFireAlert ? `
            <div class="detail-row fire-list-detail">
                <i class="fas fa-satellite"></i>
                <div>
                    <label>Detected Fires</label>
                    <div class="detected-fires-list">
                        ${fireDetection.fires.map(fire => `
                            <div class="fire-detection-item">
                                <span class="fire-coords">${fire.lat.toFixed(2)}°, ${fire.lon.toFixed(2)}°</span>
                                <span class="fire-conf">${fire.confidence}%</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
            ` : ''}
        </div>
        <button class="btn-claim ${hasFireAlert ? 'fire-active' : ''}" onclick="processClaim(${policy.id})">
            <i class="fas ${hasFireAlert ? 'fa-fire-alt' : 'fa-bolt'}"></i>
            ${hasFireAlert ? 'CLAIM NOW - Fire Detected!' : 'Process Claim'}
        </button>
    `;

    return div;
}

// === FIRE MONITORING ===

function loadMockFireData() {
    // Simulate NASA FIRMS data for demo
    mockFireData = [
        { lat: 38.5, lon: -121.5, confidence: 95, timestamp: Date.now() - 3600000 },
        { lat: 38.52, lon: -121.48, confidence: 88, timestamp: Date.now() - 7200000 },
        { lat: 37.8, lon: -122.2, confidence: 92, timestamp: Date.now() - 10800000 },
        { lat: 39.1, lon: -120.8, confidence: 76, timestamp: Date.now() - 14400000 }
    ];

    updateFireMonitoring(mockFireData);
}

function updateFireMonitoring(fires) {
    // Update statistics
    document.getElementById('activeFiresCount').textContent = fires.length;
    document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString();
    
    const avgConfidence = fires.reduce((sum, fire) => sum + fire.confidence, 0) / fires.length;
    document.getElementById('avgConfidence').textContent = `${Math.round(avgConfidence)}%`;

    // Update fire list
    const firesList = document.getElementById('firesList');
    firesList.innerHTML = '';

    fires.forEach(fire => {
        const fireItem = document.createElement('div');
        fireItem.className = 'fire-item';

        const confidenceClass = fire.confidence >= 90 ? 'high' : fire.confidence >= 75 ? 'medium' : 'low';
        const timeAgo = Math.round((Date.now() - fire.timestamp) / (1000 * 60 * 60));

        fireItem.innerHTML = `
            <div class="fire-location">${fire.lat.toFixed(2)}°N, ${Math.abs(fire.lon).toFixed(2)}°W</div>
            <div class="fire-confidence ${confidenceClass}">${fire.confidence}%</div>
            <div class="fire-time">${timeAgo}h ago</div>
        `;

        firesList.appendChild(fireItem);
    });
}

// === UI HELPERS ===

function showLoadingOverlay(show, message = 'Processing Transaction') {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.querySelector('h3').textContent = message;
        overlay.style.display = 'flex';
    } else {
        overlay.style.display = 'none';
    }
}

function showSuccessModal(policyId, coverage, txHash) {
    const modal = document.getElementById('successModal');
    
    document.getElementById('newPolicyId').textContent = policyId;
    document.getElementById('newCoverage').textContent = `${coverage.toFixed(2)} ETH`;
    
    const explorerUrl = `${CONTRACT_CONFIG.EXPLORER_BASE}/tx/${txHash}`; 
    document.getElementById('transactionLink').href = explorerUrl;
    
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('successModal').style.display = 'none';
}

// === NETWORK HANDLING ===

async function switchToTenderlyNetwork() {
    try {
        // Chain ID 31337 = 0x7A69 in hex
        const chainIdHex = '0x7A69';
        
        // First try to switch to the network
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: chainIdHex }],
        });
        console.log('✅ Switched to Hardhat Local Network');
    } catch (switchError) {
        console.log('Switch error:', switchError);
        
        // If network doesn't exist, add it
        if (switchError.code === 4902) {
            try {
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: '0x7A69', // 31337 in hex
                        chainName: 'Hardhat Local',
                        rpcUrls: [CONTRACT_CONFIG.RPC_URL],
                        nativeCurrency: {
                            name: 'ETH',
                            symbol: 'ETH',
                            decimals: 18
                        }
                    }]
                });
                console.log('✅ Added Hardhat Local Network to MetaMask');
            } catch (addError) {
                console.error('❌ Failed to add network:', addError);
                // Show manual instructions if auto-add fails
                showManualNetworkInstructions();
            }
        } else {
            console.error('❌ Failed to switch network:', switchError);
            showManualNetworkInstructions();
        }
    }
}

function showManualNetworkInstructions() {
    const instructions = `🌐 MANUAL NETWORK SETUP REQUIRED\n\n` +
        `Please add Hardhat Local network manually to MetaMask:\n\n` +
        `Network Name: Hardhat Local\n` +
        `RPC URL: ${CONTRACT_CONFIG.RPC_URL}\n` +
        `Chain ID: ${CONTRACT_CONFIG.NETWORK_ID} (or 0x7A69 in hex)\n` +
        `Currency Symbol: ETH\n\n` +
        `Steps:\n` +
        `1. Open MetaMask\n` +
        `2. Click network dropdown (top)\n` +
        `3. Click "Add Network" or "Add a network manually"\n` +
        `4. Enter the details above\n` +
        `5. Save and switch to "Hardhat Local"\n` +
        `6. Refresh this page\n\n` +
        `⚠️  Make sure Hardhat node is running:\n` +
        `   npx hardhat node`;
        
    alert(instructions);
}

// Listen for network changes
if (typeof window.ethereum !== 'undefined') {
    window.ethereum.on('chainChanged', function(chainId) {
        console.log('Network changed to:', chainId);
        // Reload the page to reset state
        window.location.reload();
    });

    window.ethereum.on('accountsChanged', function(accounts) {
        console.log('Account changed:', accounts);
        if (accounts.length === 0) {
            // User disconnected
            location.reload();
        } else {
            // Account switched
            connectWallet(false);
        }
    });
}

// === UTILITY FUNCTIONS ===

function formatAddress(address) {
    return `${address.substring(0, 6)}...${address.substring(38)}`;
}

function formatEth(weiValue) {
    return parseFloat(ethers.utils.formatEther(weiValue)).toFixed(4);
}

function formatDate(timestamp) {
    return new Date(timestamp * 1000).toLocaleDateString();
}

// === API INTEGRATION (Future Enhancement) ===

async function fetchNASAFIRMSData() {
    // This would integrate with your CRE workflow or NASA API directly
    // For now, we use mock data
    try {
        const response = await fetch('/api/fires'); // Your backend endpoint
        const data = await response.json();
        updateFireMonitoring(data.fires);
    } catch (error) {
        console.error('Error fetching fire data:', error);
        loadMockFireData(); // Fallback to mock data
    }
}

// Refresh fire data every 5 minutes
setInterval(() => {
    if (document.visibilityState === 'visible') {
        loadMockFireData(); // Replace with fetchNASAFIRMSData() when backend ready
    }
}, 5 * 60 * 1000);

console.log('🔥 Torq Frontend - Loaded successfully!');