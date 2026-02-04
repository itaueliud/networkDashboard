class OptionsManager {
    constructor() {
        this.defaultSettings = {
            theme: 'light',
            refreshRate: 1000,
            notificationsEnabled: true,
            defaultIPService: 'ip-api',
            maxPackets: 100,
            showAdvancedIP: false,
            animateTransitions: true,
            compactView: false
        };
        this.init();
    }

    init() {
        this.loadSettings();
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('save-settings').addEventListener('click', () => this.saveSettings());
        document.getElementById('reset-settings').addEventListener('click', () => this.resetSettings());
        
        document.getElementById('theme').addEventListener('change', (e) => {
            this.previewTheme(e.target.value);
        });
    }

    async loadSettings() {
        try {
            const settings = await chrome.storage.sync.get(this.defaultSettings);
            this.applySettings(settings);
        } catch (error) {
            console.error('Error loading settings:', error);
            this.showMessage('Error loading settings', 'error');
        }
    }

    applySettings(settings) {
        document.getElementById('theme').value = settings.theme;
        document.getElementById('refreshRate').value = settings.refreshRate;
        document.getElementById('notificationsEnabled').checked = settings.notificationsEnabled;
        document.getElementById('defaultIPService').value = settings.defaultIPService;
        document.getElementById('maxPackets').value = settings.maxPackets;
        document.getElementById('showAdvancedIP').checked = settings.showAdvancedIP;
        document.getElementById('animateTransitions').checked = settings.animateTransitions;
        document.getElementById('compactView').checked = settings.compactView;
    }

    async saveSettings() {
        const settings = {
            theme: document.getElementById('theme').value,
            refreshRate: parseInt(document.getElementById('refreshRate').value),
            notificationsEnabled: document.getElementById('notificationsEnabled').checked,
            defaultIPService: document.getElementById('defaultIPService').value,
            maxPackets: parseInt(document.getElementById('maxPackets').value),
            showAdvancedIP: document.getElementById('showAdvancedIP').checked,
            animateTransitions: document.getElementById('animateTransitions').checked,
            compactView: document.getElementById('compactView').checked
        };

        try {
            await chrome.storage.sync.set(settings);
            this.showMessage('Settings saved successfully!', 'success');
            
            this.notifyPopupOfSettingsChange(settings);
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showMessage('Error saving settings', 'error');
        }
    }

    async resetSettings() {
        if (confirm('Are you sure you want to reset all settings to default values?')) {
            try {
                await chrome.storage.sync.set(this.defaultSettings);
                this.applySettings(this.defaultSettings);
                this.showMessage('Settings reset to default', 'success');
                
                this.notifyPopupOfSettingsChange(this.defaultSettings);
            } catch (error) {
                console.error('Error resetting settings:', error);
                this.showMessage('Error resetting settings', 'error');
            }
        }
    }

    previewTheme(theme) {
        const body = document.body;
        body.classList.remove('theme-light', 'theme-dark');
        body.classList.add(`theme-${theme}`);
    }

    showMessage(message, type) {
        const messageElement = document.getElementById('status-message');
        messageElement.textContent = message;
        messageElement.className = `status-message status-${type}`;
        messageElement.style.display = 'block';

        setTimeout(() => {
            messageElement.style.display = 'none';
        }, 3000);
    }

    notifyPopupOfSettingsChange(settings) {
        chrome.runtime.sendMessage({
            action: 'settingsChanged',
            settings: settings
        }).catch(error => {
            console.log('Popup not active, settings will be applied on next open');
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
});