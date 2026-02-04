# Network Dashboard Chrome Extension

A comprehensive networking dashboard Chrome extension that provides OSI model visualization, packet monitoring, IP lookup, and subnet calculator tools.

## Features

### 🔹 OSI Model Visualization
- Interactive 7-layer OSI model diagram
- Click on any layer to view detailed descriptions
- Clean, modern interface with smooth animations

### 🔹 Packet Monitor (Simulated)
- Real-time simulated packet monitoring
- Display of source, destination, protocol, and packet size
- Live traffic visualization with D3.js charts
- Start/stop/clear controls

### 🔹 IP Address Lookup
- Real IP geolocation using ip-api.com
- Displays country, region, city, ISP, and timezone information
- Clean result cards with organized data presentation
- Input validation for IP addresses

### 🔹 Subnet Calculator
- Calculate network and broadcast addresses
- CIDR notation support
- Display total and usable host counts
- First and last usable IP addresses

### 🔹 Customizable Settings
- Theme selection (light/dark)
- Adjustable refresh rates
- Service provider selection
- Display preferences

## Installation

### From Source
1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked"
5. Select the project folder containing `manifest.json`

### Requirements
- Chrome browser (version 88+)
- Internet connection for IP lookup functionality

## Usage

### Accessing the Extension
1. Click the extension icon in your Chrome toolbar
2. The dashboard will open in a popup window

### Navigating Features
- Use the tab buttons to switch between different tools
- Each tab has its own specific functionality

### OSI Model Tab
- Click on any layer to see detailed information
- Hover effects provide visual feedback

### Packet Monitor Tab
- Click "Start Monitoring" to begin simulated traffic generation
- View real-time packet information in the table
- See protocol distribution in the chart
- Use "Stop Monitoring" to pause and "Clear" to reset data

### IP Lookup Tab
- Enter any IP address in the input field
- Click "Lookup" or press Enter
- View comprehensive IP information in the results area

### Subnet Calculator Tab
- Enter an IP address and subnet mask
- Click "Calculate" or press Enter
- View network details in the results section

## Technical Details

### Architecture
- **Manifest V3**: Uses the latest Chrome extension standards
- **Service Worker**: Background script for extension lifecycle management
- **Popup Interface**: Main user interface with tabbed navigation
- **Options Page**: Comprehensive settings management

### Technologies Used
- **HTML5**: Semantic structure
- **CSS3**: Modern styling with gradients and animations
- **JavaScript (ES6+)**: Modern JavaScript with classes and async/await
- **D3.js**: Data visualization for charts and diagrams
- **Chrome APIs**: Storage, messaging, and extension management

### File Structure
```
networkDashboardExtension/
├── manifest.json          # Extension configuration
├── popup.html            # Main popup interface
├── popup.css             # Popup styling
├── popup.js              # Main popup functionality
├── background.js         # Service worker
├── options.html          # Settings page
├── options.js            # Settings functionality
├── icon16.svg           # 16x16 icon
├── icon48.svg           # 48x48 icon
├── icon128.svg          # 128x128 icon
├── create-icons.js      # Icon generation script
├── icon-generator.html  # Icon generator helper
└── README.md            # This file
```

## API Usage

### IP Lookup Service
The extension uses the free ip-api.com service for IP geolocation:
- Free tier: No API key required
- Rate limits: 45 requests per minute
- Response includes: Country, region, city, ISP, timezone

### Chrome Storage API
Settings are stored using Chrome's sync storage:
- Syncs across devices when logged into Chrome
- Stores user preferences and configuration
- Accessible from popup and background scripts

## Security Considerations

- No sensitive data is stored locally
- IP lookups use public APIs with no authentication required
- All code runs in the extension's isolated context
- No access to user browsing data beyond declared permissions

## Permissions Used

- **storage**: For saving user preferences and settings
- **activeTab**: For potential future tab-related features
- **scripting**: Reserved for advanced functionality

## Customization

### Themes
The extension supports light and dark themes:
- Set via the options page
- CSS variables for easy theme development
- Smooth theme transitions

### API Services
Can be configured to use different IP lookup services:
- ip-api.com (default, free)
- ipinfo.io (requires API key)
- ipapi.co (free tier)

## Development

### Building the Extension
1. Make changes to source files
2. Reload the extension in Chrome's extension manager
3. No build process required - direct source editing

### Testing
- Test popup functionality by clicking the extension icon
- Test settings via the options page
- Verify all features work as expected
- Check console for any errors

## Troubleshooting

### Common Issues
1. **Extension doesn't load**: Check manifest.json syntax
2. **Features not working**: Check browser console for errors
3. **IP lookup fails**: Verify internet connection
4. **Icons not showing**: Ensure icon files are present

### Debugging
- Open Chrome DevTools in the popup (right-click → Inspect)
- Check background script logs in `chrome://extensions/` → Service worker
- Verify storage in `chrome://extensions/` → Extension options → Storage

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Version History

### v1.0.0
- Initial release
- OSI Model visualization
- Simulated packet monitoring
- IP address lookup
- Subnet calculator
- Settings page
- Modern responsive design

## Support

For issues, questions, or feature requests:
- Check the existing issues in the repository
- Create a new issue with detailed information
- Include browser version and steps to reproduce

---

**Network Dashboard Extension** - Your comprehensive networking toolkit in Chrome! 🌐