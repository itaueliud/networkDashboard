class NetworkingDashboard {
    constructor() {
        this.packets = [];
        this.monitoringInterval = null;
        this.packetFetchInterval = null;
        this.init();
    }

    init() {
        console.log('Initializing Network Dashboard...');
        this.setupTabNavigation();
        this.setupOSIModel();
        this.setupPacketMonitor();
        this.setupTools();
        this.setupPacketPushListener();
        this.setupIPLookup();
        this.setupSubnetCalculator();
        this.loadSettings();
        console.log('Network Dashboard initialized');
    }

    setupTools() {
        // Protocol breakdown uses existing packets data
        this.renderProtocolBreakdown();

        // Port scanner
        const psScanBtn = document.getElementById('ps-scan');
        if (psScanBtn) psScanBtn.addEventListener('click', () => this.performPortScan());

        // Ping tester
        this.pingRunning = false;
        this.pingTimes = [];
        const pingStart = document.getElementById('ping-start');
        const pingStop = document.getElementById('ping-stop');
        if (pingStart) pingStart.addEventListener('click', () => this.startPing());
        if (pingStop) pingStop.addEventListener('click', () => this.stopPing());

        // DNS lookup
        const dnsBtn = document.getElementById('dns-lookup');
        if (dnsBtn) dnsBtn.addEventListener('click', () => this.doDNSLookup());
    }

    renderProtocolBreakdown() {
        const container = document.getElementById('protocol-breakdown');
        const pieCanvas = document.getElementById('protocol-pie');
        if (!container || !pieCanvas) return;

        // Build counts from current packet list
        const counts = {};
        this.packets.forEach(p => { counts[p.protocol] = (counts[p.protocol] || 0) + 1; });

        container.innerHTML = '';
        const total = Object.values(counts).reduce((a,b)=>a+b,0);
        if (total === 0) {
            container.innerHTML = '<div style="color:#718096;padding:12px;text-align:center;">No traffic data available</div>';
            const ctxEmpty = pieCanvas.getContext('2d'); ctxEmpty.clearRect(0,0,pieCanvas.width,pieCanvas.height);
            return;
        }

        const list = document.createElement('div');
        list.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
        Object.entries(counts).forEach(([proto,count]) => {
            const percent = ((count/total)*100).toFixed(1);
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;justify-content:space-between;color:#4a5568;font-size:13px;padding:4px 6px;';
            row.innerHTML = `<div>${proto}</div><div>${count} (${percent}%)</div>`;
            list.appendChild(row);
        });
        container.appendChild(list);

        // Draw simple pie
        this.drawProtocolPie(pieCanvas, counts);
    }

    drawProtocolPie(canvas, counts) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0,0,w,h);
        const total = Object.values(counts).reduce((a,b)=>a+b,0);
        let start = -0.5 * Math.PI;
        const colors = ['#667eea','#f6ad55','#48bb78','#ed64a6','#63b3ed','#a0aec0','#fc8181'];
        let i = 0;
        Object.entries(counts).forEach(([k,v]) => {
            const slice = v/total;
            const end = start + slice * 2 * Math.PI;
            ctx.beginPath();
            ctx.moveTo(w/2,h/2);
            ctx.arc(w/2,h/2,Math.min(w,h)/2 - 10,start,end);
            ctx.closePath();
            ctx.fillStyle = colors[i % colors.length];
            ctx.fill();
            start = end;
            i++;
        });
    }

    async performPortScan() {
        const domainEl = document.getElementById('ps-domain');
        const portsEl = document.getElementById('ps-ports');
        const body = document.getElementById('ps-results-body');
        if (!domainEl || !body) return;

        const domain = domainEl.value.trim();
        let ports = (portsEl && portsEl.value.trim()) || '80,443,22,21,53';
        ports = ports.split(',').map(p => parseInt(p.trim(),10)).filter(Boolean);
        if (!domain) {
            body.innerHTML = '<tr><td colspan="4">Please enter a domain or IP</td></tr>';
            return;
        }

        body.innerHTML = '<tr><td colspan="4">Scanning (safe simulation)...</td></tr>';

        const results = [];
        for (const port of ports) {
            // Only attempt HTTP/HTTPS checks for 80/443. Others are marked as simulated due to browser limitations.
            if (port === 80 || port === 8080) {
                const status = await this._checkHttpPort(domain, 'http', port);
                results.push({ port, protocol: 'HTTP', status, notes: status === 'open' ? 'Responded' : 'No response' });
            } else if (port === 443 || port === 8443) {
                const status = await this._checkHttpPort(domain, 'https', port);
                results.push({ port, protocol: 'HTTPS', status, notes: status === 'open' ? 'Responded' : 'No response' });
            } else {
                // Simulated: browser cannot open arbitrary TCP connections
                results.push({ port, protocol: 'TCP', status: 'simulated', notes: 'Browser-limited: safe simulation only' });
            }
        }

        // Render results
        body.innerHTML = '';
        results.forEach(r => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${r.port}</td><td>${r.protocol}</td><td>${r.status}</td><td>${r.notes}</td>`;
            body.appendChild(tr);
        });
    }

    async _checkHttpPort(domain, scheme, port) {
        // Attempt a HEAD request to the host:port - use short timeout
        const url = `${scheme}://${domain}:${port}/`;
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), 4000);
            const resp = await fetch(url, { method: 'GET', mode: 'no-cors', cache: 'no-store', signal: controller.signal });
            clearTimeout(id);
            // With mode:no-cors response is opaque; treat as 'open (no-cors)'
            return 'open (no-cors)';
        } catch (err) {
            // AbortError or network failure
            return 'closed/unreachable';
        }
    }

    startPing() {
        if (this.pingRunning) return;
        const domain = (document.getElementById('ping-domain')||{}).value || '';
        if (!domain) {
            document.getElementById('ping-stats').textContent = 'Enter a domain to ping.';
            return;
        }
        this.pingRunning = true;
        this.pingTimes = [];
        this._pingInterval = setInterval(() => this.runPingSample(domain), 1000);
        // run one immediately
        this.runPingSample(domain);
    }

    stopPing() {
        this.pingRunning = false;
        if (this._pingInterval) { clearInterval(this._pingInterval); this._pingInterval = null; }
    }

    async runPingSample(domain) {
        const statsEl = document.getElementById('ping-stats');
        const canvas = document.getElementById('ping-chart');
        if (!statsEl || !canvas) return;
        const url = `https://${domain}/favicon.ico`;
        const start = performance.now();
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), 4000);
            await fetch(url, { method: 'GET', cache: 'no-store', mode: 'no-cors', signal: controller.signal });
            clearTimeout(id);
            const elapsed = Math.round(performance.now() - start);
            this.pingTimes.push(elapsed);
        } catch (err) {
            // treat as high latency / failed
            this.pingTimes.push(4000);
        }

        // Keep last 20 samples
        if (this.pingTimes.length > 20) this.pingTimes.shift();

        // Compute stats
        const arr = this.pingTimes.slice();
        const sum = arr.reduce((a,b)=>a+b,0);
        const avg = Math.round(sum / arr.length);
        const min = Math.min(...arr);
        const max = Math.max(...arr);

        statsEl.innerHTML = `<div style="font-size:13px;color:#4a5568;">Samples: ${arr.length} • Avg: ${avg} ms • Min: ${min} ms • Max: ${max} ms</div>`;

        // draw sparkline
        this.updatePingChart(canvas, arr);
    }

    updatePingChart(canvas, data) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0,0,w,h);
        if (!data || data.length === 0) return;
        const max = Math.max(...data, 100);
        const stepX = w / (data.length - 1 || 1);
        ctx.beginPath();
        ctx.moveTo(0, h - (data[0]/max)*h);
        for (let i=1;i<data.length;i++) {
            const x = i * stepX;
            const y = h - (data[i]/max)*h;
            ctx.lineTo(x,y);
        }
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    async doDNSLookup() {
        const domain = (document.getElementById('dns-domain')||{}).value || '';
        const type = (document.getElementById('dns-type')||{}).value || 'A';
        const out = document.getElementById('dns-results');
        if (!domain) { out.innerHTML = 'Enter a domain'; return; }

        out.innerHTML = 'Looking up...';
        try {
            // Use Google's DNS-over-HTTPS resolver
            const resp = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`);
            const data = await resp.json();
            if (!data || !data.Answer) {
                out.innerHTML = '<div>No records found</div>';
                return;
            }
            const list = document.createElement('div');
            list.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
            data.Answer.forEach(a => {
                const row = document.createElement('div');
                row.style.cssText = 'font-size:13px;color:#2d3748;padding:6px;border-radius:4px;background:#f7fafc;border:1px solid #e2e8f0;';
                row.textContent = `${a.name} ${a.type} ${a.data}`;
                list.appendChild(row);
            });
            out.innerHTML = '';
            out.appendChild(list);
        } catch (err) {
            out.innerHTML = '<div class="error">DNS lookup failed</div>';
        }
    }

    setupTabNavigation() {
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabPanes = document.querySelectorAll('.tab-pane');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.getAttribute('data-tab');

                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanes.forEach(pane => pane.classList.remove('active'));

                button.classList.add('active');
                document.getElementById(targetTab).classList.add('active');

                if (targetTab === 'osi') {
                    this.renderOSIModel();
                } else if (targetTab === 'packets') {
                    this.updatePacketChart();
                }
            });
        });
    }

    setupOSIModel() {
        const osiLayers = [
            { name: 'Application', layer: 7, description: 'Network services to end-user applications' },
            { name: 'Presentation', layer: 6, description: 'Data translation, encryption, compression' },
            { name: 'Session', layer: 5, description: 'Establish, manage, terminate sessions' },
            { name: 'Transport', layer: 4, description: 'End-to-end message delivery' },
            { name: 'Network', layer: 3, description: 'Routing and addressing' },
            { name: 'Data Link', layer: 2, description: 'Frame synchronization, error detection' },
            { name: 'Physical', layer: 1, description: 'Bit transmission, hardware signaling' }
        ];

        this.osiLayers = osiLayers;
        this.renderOSIModel();
    }

    renderOSIModel() {
        // Always use fallback since D3.js is blocked in Chrome extensions
        this.renderOSIFallback();
        return;

        const container = d3.select('#osi-diagram');
        container.selectAll('*').remove();

        const width = 350;
        const height = 300;
        const layerHeight = height / this.osiLayers.length;

        const svg = container.append('svg')
            .attr('width', width)
            .attr('height', height);

        const layers = svg.selectAll('.osi-layer')
            .data(this.osiLayers)
            .enter()
            .append('g');

        layers.append('rect')
            .attr('class', 'osi-layer')
            .attr('x', 50)
            .attr('y', (d, i) => i * layerHeight + 10)
            .attr('width', 250)
            .attr('height', layerHeight - 5)
            .attr('rx', 4)
            .on('click', (event, d) => this.showLayerDetails(d));

        layers.append('text')
            .attr('class', 'osi-text')
            .attr('x', 175)
            .attr('y', (d, i) => i * layerHeight + layerHeight/2 + 7)
            .text(d => `Layer ${d.layer}: ${d.name}`);

        layers.append('text')
            .attr('x', 10)
            .attr('y', (d, i) => i * layerHeight + layerHeight/2 + 7)
            .attr('class', 'axis')
            .text(d => `L${d.layer}`);
    }

    renderOSIFallback() {
        const container = document.getElementById('osi-diagram');
        container.innerHTML = '';

        this.osiLayers.forEach((layer, index) => {
            const layerDiv = document.createElement('div');
            layerDiv.className = 'osi-layer-fallback';
            layerDiv.style.cssText = `
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                padding: 15px;
                margin: 5px 0;
                border-radius: 6px;
                cursor: pointer;
                border: 2px solid #4a5568;
                text-align: center;
                font-weight: 600;
                transition: all 0.3s ease;
            `;
            
            layerDiv.textContent = `Layer ${layer.layer}: ${layer.name}`;
            layerDiv.onclick = () => this.showLayerDetails(layer);
            
            layerDiv.onmouseover = () => {
                layerDiv.style.background = 'linear-gradient(135deg, #764ba2, #667eea)';
            };
            
            layerDiv.onmouseout = () => {
                layerDiv.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
            };
            
            container.appendChild(layerDiv);
        });
    }

    showLayerDetails(layer) {
        const detailsContainer = document.getElementById('osi-details');
        detailsContainer.innerHTML = `
            <div class="result-card">
                <div class="result-label">Layer ${layer.layer}: ${layer.name}</div>
                <div class="result-value">${layer.description}</div>
            </div>
        `;
    }

    setupPacketMonitor() {
        const startBtn = document.getElementById('start-monitoring');
        const stopBtn = document.getElementById('stop-monitoring');
        const clearBtn = document.getElementById('clear-packets');

        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('Start monitoring clicked');
                this.startMonitoring();
            });
        } else {
            console.error('Start monitoring button not found');
        }

        if (stopBtn) {
            stopBtn.addEventListener('click', () => {
                console.log('Stop monitoring clicked');
                this.stopMonitoring();
            });
        } else {
            console.error('Stop monitoring button not found');
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                console.log('Clear packets clicked');
                this.clearPackets();
            });
        } else {
            console.error('Clear packets button not found');
        }
    }

    startMonitoring() {
        console.log('Starting monitoring...');
        // Ask background to start capturing real requests
        chrome.runtime.sendMessage({ action: 'startPacketMonitoring' }, (resp) => {
            // start polling captured packets
            if (this.packetFetchInterval) return;
            this.packetFetchInterval = setInterval(() => this.fetchPacketsFromBackground(), 1000);
            this.fetchPacketsFromBackground();
        });

        const startBtn = document.getElementById('start-monitoring');
        if (startBtn) {
            startBtn.textContent = 'Monitoring...';
            startBtn.disabled = true;
        }
        console.log('Requested background to start monitoring');
    }

    stopMonitoring() {
        console.log('Stopping monitoring...');
        chrome.runtime.sendMessage({ action: 'stopPacketMonitoring' }, (resp) => {
            // stop polling
            if (this.packetFetchInterval) {
                clearInterval(this.packetFetchInterval);
                this.packetFetchInterval = null;
            }
            this.fetchPacketsFromBackground();
        });

        const startBtn = document.getElementById('start-monitoring');
        if (startBtn) {
            startBtn.textContent = 'Start Monitoring';
            startBtn.disabled = false;
        }
        console.log('Requested background to stop monitoring');
    }

    setupPacketPushListener() {
        // Receive live packet captures pushed from the background
        chrome.runtime.onMessage.addListener((message, sender) => {
            if (message && message.action === 'packetCaptured' && message.packet) {
                const p = message.packet;
                const mapped = {
                    timestamp: p.timestamp || new Date().toLocaleTimeString(),
                    source: p.initiator || '-',
                    destination: p.url || '-',
                    protocol: p.method || p.type || '-',
                    size: p.statusCode ? Number(p.statusCode) : 0
                };
                this.packets.unshift(mapped);
                if (this.packets.length > 100) this.packets.pop();
                this.updatePacketTable();
                this.updatePacketChart();
            }
        });
    }

    updatePacketTable() {
        const tbody = document.getElementById('packet-list');
        if (!tbody) {
            console.error('Packet table tbody not found');
            return;
        }
        
        tbody.innerHTML = '';

        this.packets.slice(0, 10).forEach(packet => {
            const row = tbody.insertRow();
            row.insertCell(0).textContent = packet.timestamp;
            row.insertCell(1).textContent = packet.source;
            row.insertCell(2).textContent = packet.destination;
            row.insertCell(3).textContent = packet.protocol;
            row.insertCell(4).textContent = `${packet.size} bytes`;
        });
        
        console.log(`Updated packet table with ${this.packets.length} packets`);
    }

    updatePacketChart() {
        const chartContainer = document.getElementById('packet-chart');
        if (!chartContainer) {
            console.error('Packet chart container not found');
            return;
        }
        // Use the fallback chart implementation which is compatible with extensions
        this.renderPacketChartFallback(chartContainer);
        // Update the Tools protocol breakdown if present
        try { this.renderProtocolBreakdown(); } catch (e) { /* ignore */ }
    }

    renderPacketChartFallback(container) {
        container.innerHTML = '';

        if (this.packets.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: #718096; padding: 20px;">No packets to display</div>';
            return;
        }

        const protocolCounts = {};
        this.packets.forEach(packet => {
            protocolCounts[packet.protocol] = (protocolCounts[packet.protocol] || 0) + 1;
        });

        const chartDiv = document.createElement('div');
        chartDiv.style.cssText = 'padding: 10px;';

        const title = document.createElement('div');
        title.textContent = 'Protocol Distribution';
        title.style.cssText = 'font-weight: 600; color: #4a5568; margin-bottom: 10px; text-align: center;';
        chartDiv.appendChild(title);

        Object.entries(protocolCounts).forEach(([protocol, count]) => {
            const barDiv = document.createElement('div');
            barDiv.style.cssText = 'display: flex; align-items: center; margin: 5px 0;';
            
            const label = document.createElement('div');
            label.textContent = protocol;
            label.style.cssText = 'width: 60px; font-size: 12px; color: #4a5568;';
            
            const bar = document.createElement('div');
            bar.style.cssText = `
                flex: 1;
                height: 20px;
                background: #667eea;
                margin: 0 10px;
                border-radius: 3px;
                position: relative;
                min-width: 20px;
            `;
            
            const barFill = document.createElement('div');
            barFill.style.cssText = `
                height: 100%;
                background: #667eea;
                border-radius: 3px;
                width: ${(count / this.packets.length) * 100}%;
            `;
            bar.appendChild(barFill);
            
            const countLabel = document.createElement('div');
            countLabel.textContent = count;
            countLabel.style.cssText = 'width: 30px; font-size: 12px; color: #4a5568; text-align: right;';
            
            barDiv.appendChild(label);
            barDiv.appendChild(bar);
            barDiv.appendChild(countLabel);
            chartDiv.appendChild(barDiv);
        });

        container.appendChild(chartDiv);
    }

    fetchPacketsFromBackground() {
        chrome.runtime.sendMessage({ action: 'getCapturedPackets' }, (resp) => {
            if (resp && resp.success && Array.isArray(resp.packets)) {
                // the background stores records with url/method, map to local packet view
                this.packets = resp.packets.map(p => ({
                    timestamp: p.timestamp || '',
                    source: p.initiator || '-',
                    destination: p.url || '-',
                    protocol: p.method || p.type || '-',
                    size: p.statusCode ? Number(p.statusCode) : 0
                }));
                this.updatePacketTable();
                this.updatePacketChart();
            }
        });
    }

    clearPackets() {
        chrome.runtime.sendMessage({ action: 'clearCapturedPackets' }, (resp) => {
            this.packets = [];
            this.updatePacketTable();
            this.updatePacketChart();
        });
    }

    setupIPLookup() {
        document.getElementById('lookup-ip').addEventListener('click', () => this.lookupIP());
        document.getElementById('ip-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.lookupIP();
        });
    }

    async lookupIP() {
        const ipInput = document.getElementById('ip-input');
        const resultsContainer = document.getElementById('ip-results');
        const ip = ipInput.value.trim();

        if (!this.isValidIP(ip)) {
            resultsContainer.innerHTML = '<div class="error">Please enter a valid IP address</div>';
            return;
        }

        resultsContainer.innerHTML = '<div class="loading">Looking up IP information...</div>';

        try {
            const response = await fetch(`http://ip-api.com/json/${ip}`);
            const data = await response.json();

            if (data.status === 'fail') {
                resultsContainer.innerHTML = `<div class="error">Error: ${data.message}</div>`;
            } else {
                resultsContainer.innerHTML = `
                    <div class="success">IP Information Found</div>
                    <div class="result-card">
                        <div class="result-label">IP Address</div>
                        <div class="result-value">${data.query}</div>
                    </div>
                    <div class="result-card">
                        <div class="result-label">Country</div>
                        <div class="result-value">${data.country} (${data.countryCode})</div>
                    </div>
                    <div class="result-card">
                        <div class="result-label">Region</div>
                        <div class="result-value">${data.regionName}, ${data.city}</div>
                    </div>
                    <div class="result-card">
                        <div class="result-label">ISP</div>
                        <div class="result-value">${data.isp}</div>
                    </div>
                    <div class="result-card">
                        <div class="result-label">Timezone</div>
                        <div class="result-value">${data.timezone}</div>
                    </div>
                `;
            }
        } catch (error) {
            resultsContainer.innerHTML = '<div class="error">Failed to lookup IP. Please try again.</div>';
        }
    }

    isValidIP(ip) {
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipRegex.test(ip);
    }

    setupSubnetCalculator() {
        document.getElementById('calculate-subnet').addEventListener('click', () => this.calculateSubnet());
        document.getElementById('subnet-mask').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.calculateSubnet();
        });
    }

    calculateSubnet() {
        const ipInput = document.getElementById('subnet-ip');
        const maskInput = document.getElementById('subnet-mask');
        const resultsContainer = document.getElementById('subnet-results');

        const ip = ipInput.value.trim();
        const mask = maskInput.value.trim();

        if (!this.isValidIP(ip) || !this.isValidIP(mask)) {
            resultsContainer.innerHTML = '<div class="error">Please enter valid IP address and subnet mask</div>';
            return;
        }

        const ipParts = ip.split('.').map(Number);
        const maskParts = mask.split('.').map(Number);

        const networkParts = ipParts.map((part, i) => part & maskParts[i]);
        const broadcastParts = networkParts.map((part, i) => {
            const wildcardMask = 255 - maskParts[i];
            return part | wildcardMask;
        });

        const cidr = this.maskToCIDR(maskParts);
        const totalHosts = Math.pow(2, 32 - cidr);
        const usableHosts = totalHosts > 2 ? totalHosts - 2 : 0;

        const firstUsable = totalHosts > 2 ? this.incrementIP(networkParts) : 'N/A';
        const lastUsable = totalHosts > 2 ? this.decrementIP(broadcastParts) : 'N/A';

        resultsContainer.innerHTML = `
            <div class="success">Subnet Calculation Complete</div>
            <div class="result-card">
                <div class="result-label">Network Address</div>
                <div class="result-value">${networkParts.join('.')}</div>
            </div>
            <div class="result-card">
                <div class="result-label">Broadcast Address</div>
                <div class="result-value">${broadcastParts.join('.')}</div>
            </div>
            <div class="result-card">
                <div class="result-label">CIDR Notation</div>
                <div class="result-value">${ip}/${cidr}</div>
            </div>
            <div class="result-card">
                <div class="result-label">Total Hosts</div>
                <div class="result-value">${totalHosts}</div>
            </div>
            <div class="result-card">
                <div class="result-label">Usable Hosts</div>
                <div class="result-value">${usableHosts}</div>
            </div>
            ${totalHosts > 2 ? `
            <div class="result-card">
                <div class="result-label">First Usable IP</div>
                <div class="result-value">${firstUsable}</div>
            </div>
            <div class="result-card">
                <div class="result-label">Last Usable IP</div>
                <div class="result-value">${lastUsable}</div>
            </div>
            ` : ''}
        `;
    }

    maskToCIDR(maskParts) {
        let cidr = 0;
        for (const part of maskParts) {
            cidr += part.toString(2).replace('0', '').length;
        }
        return cidr;
    }

    incrementIP(ipParts) {
        const parts = [...ipParts];
        for (let i = 3; i >= 0; i--) {
            if (parts[i] < 255) {
                parts[i]++;
                break;
            } else {
                parts[i] = 0;
            }
        }
        return parts.join('.');
    }

    decrementIP(ipParts) {
        const parts = [...ipParts];
        for (let i = 3; i >= 0; i--) {
            if (parts[i] > 0) {
                parts[i]--;
                break;
            } else {
                parts[i] = 255;
            }
        }
        return parts.join('.');
    }

    async loadSettings() {
        try {
            const settings = await chrome.storage.sync.get({
                theme: 'light',
                refreshRate: 1000
            });
            
            if (settings.theme === 'dark') {
                document.body.classList.add('dark-theme');
            }
        } catch (error) {
            console.log('Settings not available yet');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new NetworkingDashboard();
});