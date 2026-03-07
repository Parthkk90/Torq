# Torq Frontend

Professional parametric insurance platform for wildfire protection, powered by blockchain and satellite data.

## 🎯 Features

- **Professional Insurance UI** - Blue, white, and black color scheme
- **Web3 Integration** - MetaMask wallet connection and smart contract interaction
- **Real-time Monitoring** - NASA FIRMS satellite fire detection display
- **Policy Management** - Create, view, and manage insurance policies
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Automated Claims** - Instant payouts when fires are detected

## 🚀 Quick Start

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- MetaMask wallet extension installed
- Test ETH for transactions (Sepolia or Tenderly Virtual TestNet)

### Local Development

1. **Serve the files locally:**
   ```bash
   # Option 1: Python HTTP Server (if Python installed)
   cd frontend
   python -m http.server 8000
   
   # Option 2: Node.js HTTP Server (if Node.js installed)
   npx http-server -p 8000
   
   # Option 3: VS Code Live Server extension
   # Right-click index.html > "Open with Live Server"
   ```

2. **Open in browser:**
   ```
   http://localhost:8000
   ```

3. **Configure smart contracts:**
   - Open `app.js`
   - Update `CONTRACT_CONFIG` section with your deployed contract addresses
   - Update the RPC URL for your Tenderly Virtual TestNet

### Configuration

#### Contract Addresses
Update these in `app.js`:
```javascript
const CONTRACT_CONFIG = {
    INSURANCE_ADDRESS: "YOUR_INSURANCE_CONTRACT_ADDRESS",
    ORACLE_ADDRESS: "YOUR_ORACLE_CONTRACT_ADDRESS",
    NETWORK_ID: 11155111, // Your network ID
    RPC_URL: "https://virtual.sepolia.rpc.tenderly.co/YOUR_PROJECT_ID"
};
```

#### Network Setup
For Tenderly Virtual TestNet:
1. Add the network to MetaMask
2. Get test ETH from Tenderly faucet
3. Update the RPC URL in the config

## 📋 User Flow

### 1. Wallet Connection
- User clicks "Connect Wallet"
- MetaMask prompt appears
- Wallet address and balance displayed
- Policy dashboard becomes available

### 2. Policy Creation
- User specifies property coordinates
- Sets coverage duration (30-365 days)
- Chooses fire detection threshold
- Pays premium (e.g., 0.05 ETH for 5 ETH coverage)
- Smart contract creates policy onchain

### 3. Fire Monitoring
- NASA FIRMS satellite data displayed
- Real-time fire detection updates
- Geographic fire locations shown
- Confidence levels indicated

### 4. Automatic Claims
- User clicks "Check for Claims" on active policy
- Contract checks oracle for fires in coverage area
- If fire detected → instant payout to wallet
- No forms, no waiting, no manual processing

## 🏗️ Architecture

### Frontend Components
- **HTML** - Semantic, accessible structure
- **CSS** - Professional insurance styling with CSS Grid/Flexbox
- **JavaScript** - Web3 integration with ethers.js
- **Responsive** - Mobile-first design approach

### Smart Contract Integration
- **Insurance Contract** - Policy creation, claim processing
- **Oracle Contract** - Satellite fire data storage
- **Events** - Real-time blockchain event listening
- **Error Handling** - User-friendly transaction feedback

### File Structure
```
frontend/
├── index.html          # Main HTML structure
├── styles.css         # Professional CSS styling
├── app.js            # Web3 integration and app logic
├── README.md         # This documentation
└── package.json      # Optional: Node.js dependencies
```

## 🎨 Design System

### Colors
- **Primary Blue**: #1e40af (buttons, headings, icons)
- **Accent Blue**: #60a5fa (highlights, interactive elements)
- **White**: #ffffff (backgrounds, text)
- **Black/Gray**: Various shades for text hierarchy
- **Success Green**: #10b981 (confirmations, positive states)
- **Warning Orange**: #f59e0b (alerts, confidence levels)

### Typography
- **Font Family**: Inter (clean, modern, professional)
- **Hierarchy**: Clear heading sizes and weights
- **Readability**: High contrast, appropriate line heights

### Components
- **Cards**: Rounded corners, subtle shadows
- **Buttons**: Blue primary, white secondary
- **Forms**: Clean inputs with focus states
- **Modals**: Success confirmations and loading states

## 🔧 Customization

### Adding New Features
1. **New Form Fields**: Add to HTML form, handle in JavaScript
2. **Contract Functions**: Update ABI in `app.js`
3. **Styling**: Modify CSS variables in `:root` section
4. **Data Sources**: Integrate additional APIs in JavaScript

### Styling Changes
```css
:root {
    --primary-blue: #1e40af;     /* Change primary color */
    --font-family: 'YourFont';   /* Change typography */
    --radius-lg: 0.75rem;        /* Adjust border radius */
}
```

## 🌐 Deployment Options

### Option 1: Static Hosting (Recommended for Demo)
```bash
# Deploy to Vercel
npx vercel --prod

# Deploy to Netlify
netlify deploy --prod --dir=frontend

# Deploy to GitHub Pages
# Push to gh-pages branch or use Actions
```

### Option 2: Traditional Web Server
```bash
# Apache/Nginx
sudo cp -r frontend/* /var/www/html/

# Python Flask
python server.py

# Node.js Express
node server.js
```

### Option 3: IPFS (Decentralized)
```bash
# Install IPFS
ipfs add -r frontend/
ipfs name publish <hash>
```

## 🧪 Testing

### Manual Testing Checklist
- [ ] Wallet connection works
- [ ] Form validation prevents invalid inputs
- [ ] Policy creation success/error handling
- [ ] Transaction confirmations display properly
- [ ] Responsive design on mobile
- [ ] Fire monitoring data displays correctly

### Browser Compatibility
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

## 🐛 Troubleshooting

### Common Issues

**"MetaMask not detected"**
- Install MetaMask browser extension
- Refresh the page
- Make sure MetaMask is enabled

**"Transaction failed"**
- Check wallet has enough ETH for gas
- Verify contract addresses are correct
- Try increasing gas limit

**"Network mismatch"**
- Switch MetaMask to correct network
- Update RPC URL in config
- Check network ID matches

**"Policy not loading"**
- Ensure wallet is connected
- Check contract deployment
- Verify network connection

### Browser Console
Press F12 and check Console tab for detailed error messages.

## 📞 Support

For technical questions or issues:
1. Check browser console for errors
2. Verify MetaMask connection and network
3. Ensure contract addresses are correct
4. Review this documentation
5. Open GitHub issue with details

## 🚀 Demo Script

Perfect for hackathon presentations:

1. **Open the app**: "This is Torq, parametric insurance for wildfire protection"
2. **Connect wallet**: "Users connect their wallet - no signup, no forms"
3. **Show monitoring**: "Real-time NASA satellite data monitors for fires"
4. **Create policy**: "User specifies their property area and pays a small premium"
5. **Simulate payout**: "When fires are detected → instant automatic payout"
6. **Emphasize benefits**: "No insurance company, no claims adjuster, no waiting months"

Total demo time: 3-5 minutes

---

Built with ❤️ for wildfire protection and insurance innovation.