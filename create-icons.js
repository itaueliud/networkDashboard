const fs = require('fs');

// Create simple network-themed icons as base64 data URIs
function createBase64Icon(size) {
    // For a simple network icon, we'll use a basic pattern
    // This creates a network visualization with nodes and connections
    
    let svgContent = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#667eea" rx="${size/6}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${size/8}" fill="white"/>
    <circle cx="${size/4}" cy="${size/4}" r="${size/16}" fill="white"/>
    <circle cx="${3*size/4}" cy="${size/4}" r="${size/16}" fill="white"/>
    <circle cx="${size/4}" cy="${3*size/4}" r="${size/16}" fill="white"/>
    <circle cx="${3*size/4}" cy="${3*size/4}" r="${size/16}" fill="white"/>
    <line x1="${size/2}" y1="${size/2}" x2="${size/4}" y2="${size/4}" stroke="white" stroke-width="${Math.max(1, size/32)}"/>
    <line x1="${size/2}" y1="${size/2}" x2="${3*size/4}" y2="${size/4}" stroke="white" stroke-width="${Math.max(1, size/32)}"/>
    <line x1="${size/2}" y1="${size/2}" x2="${size/4}" y2="${3*size/4}" stroke="white" stroke-width="${Math.max(1, size/32)}"/>
    <line x1="${size/2}" y1="${size/2}" x2="${3*size/4}" y2="${3*size/4}" stroke="white" stroke-width="${Math.max(1, size/32)}"/>
</svg>`;

    return svgContent.trim();
}

// Write SVG icons
fs.writeFileSync('icon128.svg', createBase64Icon(128));
fs.writeFileSync('icon48.svg', createBase64Icon(48));
fs.writeFileSync('icon16.svg', createBase64Icon(16));

console.log('SVG icons created. You can convert these to PNG using any online converter or image editing tool.');