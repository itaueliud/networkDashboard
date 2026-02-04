chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.sync.set({
        theme: 'light',
        refreshRate: 1000,
        notificationsEnabled: true
    });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getNetworkStats') {
        fetchNetworkStats().then(stats => {
            sendResponse({ success: true, data: stats });
        }).catch(error => {
            sendResponse({ success: false, error: error.message });
        });
        return true;
    }
});

// Packet monitoring state and handlers
let packetMonitoringActive = false;
let capturedPackets = [];
const MAX_PACKETS = 1000;

function packetToRecord(details) {
    return {
        timestamp: new Date(details.timeStamp).toLocaleTimeString(),
        url: details.url,
        method: details.method || details.type || 'UNKNOWN',
        type: details.type || 'other',
        statusCode: details.statusCode || null,
        initiator: details.initiator || null
    };
}

function onRequestCompleted(details) {
    const record = packetToRecord(details);
    capturedPackets.unshift(record);
    if (capturedPackets.length > MAX_PACKETS) capturedPackets.pop();
    chrome.storage.local.set({ capturedPackets });
    // notify popup if open
    chrome.runtime.sendMessage({ action: 'packetCaptured', packet: record });
}

function startPacketMonitoring() {
    if (packetMonitoringActive) return;
    try {
        chrome.webRequest.onCompleted.addListener(
            onRequestCompleted,
            { urls: ["<all_urls>"] },
            []
        );
        packetMonitoringActive = true;
        console.log('Packet monitoring started');
    } catch (err) {
        console.error('Failed to start packet monitoring', err);
    }
}

function stopPacketMonitoring() {
    if (!packetMonitoringActive) return;
    try {
        chrome.webRequest.onCompleted.removeListener(onRequestCompleted);
    } catch (e) {
        // ignore
    }
    packetMonitoringActive = false;
    console.log('Packet monitoring stopped');
}

function clearCapturedPackets() {
    capturedPackets = [];
    chrome.storage.local.set({ capturedPackets });
}

// Extend message handler for monitoring control
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (!request || !request.action) return;
    if (request.action === 'startPacketMonitoring') {
        startPacketMonitoring();
        sendResponse({ success: true });
        return true;
    }

    if (request.action === 'stopPacketMonitoring') {
        stopPacketMonitoring();
        sendResponse({ success: true });
        return true;
    }

    if (request.action === 'getCapturedPackets') {
        chrome.storage.local.get(['capturedPackets'], (res) => {
            sendResponse({ success: true, packets: res.capturedPackets || capturedPackets });
        });
        return true;
    }

    if (request.action === 'clearCapturedPackets') {
        clearCapturedPackets();
        sendResponse({ success: true });
        return true;
    }
});

async function fetchNetworkStats() {
    try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        
        return {
            ip: data.ip,
            country: data.country_name,
            city: data.city,
            region: data.region,
            isp: data.org,
            timezone: data.timezone,
            latitude: data.latitude,
            longitude: data.longitude
        };
    } catch (error) {
        return null;
    }
}

chrome.action.onClicked.addListener((tab) => {
    chrome.action.openPopup();
});

chrome.runtime.onStartup.addListener(() => {
    chrome.storage.sync.get(['notificationsEnabled'], (result) => {
        if (result.notificationsEnabled) {
            console.log('Network Dashboard extension started');
        }
    });
});