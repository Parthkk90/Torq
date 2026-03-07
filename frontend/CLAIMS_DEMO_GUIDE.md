# Claims Demo Guide

## Overview
The Claims section demonstrates automated wildfire insurance claim processing using simulated NASA FIRMS satellite data.

## How It Works

### 1. Mock Fire Data
The system simulates 4 active fires at these locations:
- **Fire 1**: 38.50°N, 121.50°W (95% confidence) - 1 hour ago
- **Fire 2**: 38.52°N, 121.48°W (88% confidence) - 2 hours ago  
- **Fire 3**: 37.80°N, 122.20°W (92% confidence) - 3 hours ago
- **Fire 4**: 39.10°N, 120.80°W (76% confidence) - 4 hours ago

### 2. Default Coverage Area
The default policy creation form uses these coordinates:
- **North**: 39.0°N
- **South**: 38.0°N
- **West**: -122.0°W
- **East**: -121.0°W

This means policies created with default settings will have **Fire 1 and Fire 2** within their coverage area! ✅

### 3. Testing the Demo

#### Step 1: Create a Policy
1. Connect your wallet
2. Use the default coordinates (or keep them as-is)
3. Set premium to 0.05 ETH
4. Click "Create Policy"

#### Step 2: Check Claims Section
1. Click "Claims" in the navigation
2. You should see your policy card with:
   - 🔥 **FIRE DETECTED** alert (red banner)
   - List of detected fires
   - Pulsing red "CLAIM NOW" button

#### Step 3: Process the Claim
1. Click "CLAIM NOW - Fire Detected!" button
2. System checks fires in your coverage area
3. Shows processing overlay
4. Displays success modal with:
   - Number of fires detected
   - Confidence levels
   - Fire locations
   - Payout amount

### 4. Visual Indicators

#### Policies WITH Fire Detection:
- ✅ Red alert banner with fire icon
- ✅ List of detected fire coordinates
- ✅ Animated pulsing claim button
- ✅ "CLAIM NOW - Fire Detected!" text

#### Policies WITHOUT Fire Detection:
- ✅ Green safety banner
- ✅ "No Fires Detected" message
- ✅ Standard claim button

## Creating Different Scenarios

### Scenario 1: Policy with Fires (Default)
```
North: 39.0°N, South: 38.0°N
West: -122.0°W, East: -121.0°W
Result: 2 fires detected ✅
```

### Scenario 2: Policy without Fires
```
North: 36.0°N, South: 35.0°N
West: -120.0°W, East: -119.0°W
Result: 0 fires detected ❌
```

### Scenario 3: Policy with One Fire
```
North: 38.6°N, South: 38.4°N
West: -121.6°W, East: -121.4°W
Result: 1 fire detected (Fire 1 only) ✅
```

## Technical Details

### Fire Detection Logic
- Converts contract coordinates (stored as integers × 1,000,000)
- Checks each fire's latitude/longitude against coverage area
- Counts fires meeting the confidence threshold
- Returns detection status and fire details

### Demo Mode Behavior
When `MOCK_FIRE_DATA_ONLY = true`:
- Uses simulated fire data instead of blockchain oracle
- Shows realistic UI with 2-second processing delay
- Displays detailed claim information
- Doesn't actually execute blockchain transaction
- Still updates UI as if claim was processed

### Production Mode
When `MOCK_FIRE_DATA_ONLY = false`:
- Calls real smart contract `autoProcessClaim()` function
- Waits for blockchain transaction confirmation
- Checks for ClaimPaid event in transaction receipt
- Actually transfers ETH to policyholder

## UI Features

### Fire Alert Animation
- Pulsing glow effect on red alert boxes
- Animated claim button with fire icon
- Color-coded confidence levels

### Real-time Monitoring
- Live fire count display
- Last update timestamp
- Average confidence calculation

### Responsive Cards
- Hover effects on claim cards
- Smooth transitions
- Mobile-friendly layout

## Demo Flow for Presentations

1. **Show Home Page** - Explain parametric insurance concept
2. **Create Policy** - Use default coordinates, show coverage area
3. **Navigate to Claims** - See the dramatic fire alert
4. **Show Fire Monitoring** - Point out the active fires on the dashboard
5. **Process Claim** - Click button, show loading, reveal success message
6. **Explain Benefits** - Instant payout, no paperwork, automated process

## Troubleshooting

**Q: I don't see fire alerts on my policy**
- A: Check that your coverage area includes fires at 38.5°N, -121.5°W or 38.52°N, -121.48°W

**Q: Claim button doesn't work**
- A: Make sure wallet is connected and policy is Active status

**Q: No policies showing in Claims section**
- A: Claims section only shows Active/Pending policies, not expired or already claimed ones

## Future Enhancements

- [ ] Live NASA FIRMS API integration
- [ ] Real-time fire map visualization
- [ ] Historical fire data charts
- [ ] Email/SMS notifications when fires detected
- [ ] Automatic claim triggering (no button click needed)
