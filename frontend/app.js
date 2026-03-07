// Torq Frontend Application
// Professional Insurance Platform with Web3 Integration

// Contract Configuration - Tenderly Virtual TestNet
const CONTRACT_CONFIG = {
    INSURANCE_ADDRESS: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // Deployed on Tenderly
    ORACLE_ADDRESS: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512", // Deployed on Tenderly
    NETWORK_ID: 9991, // Tenderly Virtual TestNet Chain ID
    NETWORK_NAME: "Tenderly Virtual TestNet", 
    RPC_URL: "https://virtual.mainnet.eu.rpc.tenderly.co/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b", // Tenderly RPC
    EXPLORER_BASE: "https://dashboard.tenderly.co/parthkk/project/virtual-testnet/f1517fe3-2ac5-4fec-ac84-0f7ff3f1ed5b" // Tenderly Explorer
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
                `Current: Chain ID ${currentChainId}\n` +
                `Required: Tenderly TestNet (Chain ID ${CONTRACT_CONFIG.NETWORK_ID})\n\n` +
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

        console.log('✅ Wallet connected successfully:', userAddress);
        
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

        // Reload policies (demo mode will show mock policies)
        await loadUserPolicies();

        // Reset form
        event.target.reset();
        updateCoordinatesDisplay();
        updateCoverageDisplay();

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
    if (!userAddress) return;

    try {
        console.log('📊 Loading user policies from blockchain...');
        
        const policiesGrid = document.getElementById('policiesGrid');
        policiesGrid.innerHTML = '';
        let userPolicies = [];
        
        // Use getPoliciesForHolder() to get user's policy IDs directly
        const policyIds = await insuranceContract.getPoliciesForHolder(userAddress);
        console.log(`📋 Found ${policyIds.length} policy IDs for user`);

        // Load each policy using getPolicy()
        for (let i = 0; i < policyIds.length; i++) {
            try {
                const id = policyIds[i].toNumber();
                const policy = await insuranceContract.getPolicy(id);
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

        console.log('🔗 Processing real claim on blockchain for policy', policyId);
        
        // Real contract interaction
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
        await updateWalletUI();

    } catch (error) {
        console.error('❌ Error processing claim:', error);
        alert('Failed to process claim: ' + (error.message || 'Please try again.'));
    } finally {
        showLoadingOverlay(false);
    }
}

// === FIRE MONITORING ===

function loadMockFireData() {
    // Simulate NASA FIRMS data for demo
    const mockFires = [
        { lat: 38.5, lon: -121.5, confidence: 95, timestamp: Date.now() - 3600000 },
        { lat: 38.52, lon: -121.48, confidence: 88, timestamp: Date.now() - 7200000 },
        { lat: 37.8, lon: -122.2, confidence: 92, timestamp: Date.now() - 10800000 },
        { lat: 39.1, lon: -120.8, confidence: 76, timestamp: Date.now() - 14400000 }
    ];

    updateFireMonitoring(mockFires);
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
        // First try to switch to the network (correct hex: 9991 = 0x2707)
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x2707' }], // 9991 in hex (was 0x270F which is 9999)
        });
        console.log('✅ Switched to Tenderly Virtual TestNet');
    } catch (switchError) {
        console.log('Switch error:', switchError);
        
        // If network doesn't exist, add it
        if (switchError.code === 4902) {
            try {
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: '0x2707', // 9991 in hex
                        chainName: 'Torq Tenderly TestNet',
                        rpcUrls: [CONTRACT_CONFIG.RPC_URL],
                        blockExplorerUrls: [CONTRACT_CONFIG.EXPLORER_BASE],
                        nativeCurrency: {
                            name: 'ETH',
                            symbol: 'ETH',
                            decimals: 18
                        }
                    }]
                });
                console.log('✅ Added Tenderly Virtual TestNet to MetaMask');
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
        `Please add this network manually to MetaMask:\n\n` +
        `Network Name: Torq Tenderly TestNet\n` +
        `RPC URL: ${CONTRACT_CONFIG.RPC_URL}\n` +
        `Chain ID: ${CONTRACT_CONFIG.NETWORK_ID}\n` +
        `Currency Symbol: ETH\n\n` +
        `Steps:\n` +
        `1. Open MetaMask\n` +
        `2. Click network dropdown\n` +
        `3. Click "Add Network"\n` +
        `4. Enter the details above\n` +
        `5. Save and refresh this page`;
        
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