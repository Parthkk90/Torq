const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Mock API endpoints for development
app.get('/api/fires', (req, res) => {
    // Mock NASA FIRMS data for California region
    const mockFires = [
        {
            latitude: 38.5,
            longitude: -121.5,
            brightness: 325.2,
            confidence: 95,
            timestamp: Date.now() - 3600000,
            acq_date: new Date(Date.now() - 3600000).toISOString().split('T')[0],
            acq_time: new Date(Date.now() - 3600000).toTimeString().split(' ')[0]
        },
        {
            latitude: 38.52,
            longitude: -121.48,
            brightness: 298.7,
            confidence: 88,
            timestamp: Date.now() - 7200000,
            acq_date: new Date(Date.now() - 7200000).toISOString().split('T')[0],
            acq_time: new Date(Date.now() - 7200000).toTimeString().split(' ')[0]
        },
        {
            latitude: 37.8,
            longitude: -122.2,
            brightness: 342.1,
            confidence: 92,
            timestamp: Date.now() - 10800000,
            acq_date: new Date(Date.now() - 10800000).toISOString().split('T')[0],
            acq_time: new Date(Date.now() - 10800000).toTimeString().split(' ')[0]
        },
        {
            latitude: 39.1,
            longitude: -120.8,
            brightness: 267.4,
            confidence: 76,
            timestamp: Date.now() - 14400000,
            acq_date: new Date(Date.now() - 14400000).toISOString().split('T')[0],
            acq_time: new Date(Date.now() - 14400000).toTimeString().split(' ')[0]
        }
    ];

    res.json({
        success: true,
        count: mockFires.length,
        fires: mockFires,
        region: 'California',
        last_update: new Date().toISOString()
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Contract configuration endpoint
app.get('/api/config', (req, res) => {
    res.json({
        network: 'Tenderly Virtual TestNet',
        insurance_contract: '0xb4dfecdcA79E1577D6C15560450b5881CF610bE9',
        oracle_contract: '0x1234567890123456789012345678901234567890',
        network_id: 11155111,
        explorer_url: 'https://dashboard.tenderly.co'
    });
});

// Policy statistics endpoint (mock)
app.get('/api/stats', (req, res) => {
    res.json({
        total_policies: 42,
        active_policies: 38,
        total_coverage: '1,250.5 ETH',
        claims_paid: 4,
        avg_payout_time: '45 seconds'
    });
});

// Serve the main HTML file for all routes (SPA support)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🔥 Torq Frontend Server`);
    console.log(`📍 Running at: http://localhost:${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⏰ Started at: ${new Date().toISOString()}`);
    console.log('');
    console.log('Available endpoints:');
    console.log(`  📱 Frontend:     http://localhost:${PORT}`);
    console.log(`  🔥 Mock Fires:   http://localhost:${PORT}/api/fires`);
    console.log(`  ⚙️  Config:       http://localhost:${PORT}/api/config`);
    console.log(`  📊 Stats:        http://localhost:${PORT}/api/stats`);
    console.log(`  💚 Health:       http://localhost:${PORT}/api/health`);
    console.log('');
    console.log('🚀 Ready for demo! Open the URL above in your browser.');
});

module.exports = app;