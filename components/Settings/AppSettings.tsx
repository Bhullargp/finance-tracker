'use client';

import { useState, useEffect } from 'react';

interface AppSettings {
  theme: 'dark' | 'light';
  defaultDateRange: '7d' | '30d' | '90d' | '1y' | 'all';
  currencyFormat: 'CAD' | 'USD';
}

export default function AppSettings() {
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    defaultDateRange: '30d',
    currencyFormat: 'CAD',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = () => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      // Save to localStorage
      localStorage.setItem('appSettings', JSON.stringify(settings));
      
      // Apply theme
      if (settings.theme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }

      alert('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const resetSettings = () => {
    const defaultSettings: AppSettings = {
      theme: 'dark',
      defaultDateRange: '30d',
      currencyFormat: 'CAD',
    };
    setSettings(defaultSettings);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">App Settings</h2>
        <button
          onClick={resetSettings}
          className="px-4 py-2 text-sm bg-dark-border hover:bg-dark-bg rounded-lg transition-colors"
        >
          Reset to Defaults
        </button>
      </div>

      <div className="bg-dark-card rounded-xl p-6 border border-dark-border space-y-6">
        {/* Theme Settings */}
        <div>
          <h3 className="text-lg font-medium mb-4">Appearance</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-dark-muted">Theme</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSettings({ ...settings, theme: 'dark' })}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    settings.theme === 'dark'
                      ? 'bg-blue-600 text-white'
                      : 'bg-dark-bg hover:bg-dark-border'
                  }`}
                >
                  🌙 Dark
                </button>
                <button
                  onClick={() => setSettings({ ...settings, theme: 'light' })}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    settings.theme === 'light'
                      ? 'bg-blue-600 text-white'
                      : 'bg-dark-bg hover:bg-dark-border'
                  }`}
                >
                  ☀️ Light
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Date Range Settings */}
        <div>
          <h3 className="text-lg font-medium mb-4">Default Date Range</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-dark-muted">Default date range for reports</span>
              <select
                value={settings.defaultDateRange}
                onChange={(e) => setSettings({ ...settings, defaultDateRange: e.target.value as any })}
                className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
                <option value="all">All time</option>
              </select>
            </div>
          </div>
        </div>

        {/* Currency Settings */}
        <div>
          <h3 className="text-lg font-medium mb-4">Currency</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-dark-muted">Default currency format</span>
              <select
                value={settings.currencyFormat}
                onChange={(e) => setSettings({ ...settings, currencyFormat: e.target.value as any})}
                className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              >
                <option value="CAD">🇨🇦 CAD - Canadian Dollar</option>
                <option value="USD">🇺🇸 USD - US Dollar</option>
              </select>
            </div>
            <p className="text-sm text-dark-muted">
              This affects how amounts are displayed throughout the app.
            </p>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-dark-border">
          <button
            onClick={saveSettings}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {loading ? 'Saving...' : '💾 Save Settings'}
          </button>
        </div>
      </div>

      <div className="bg-dark-card rounded-xl p-6 border border-dark-border">
        <h3 className="text-lg font-medium mb-4">Current Settings</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-dark-muted">Theme:</span>
            <span>{settings.theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-dark-muted">Default Date Range:</span>
            <span>
              {settings.defaultDateRange === '7d' && 'Last 7 days'}
              {settings.defaultDateRange === '30d' && 'Last 30 days'}
              {settings.defaultDateRange === '90d' && 'Last 90 days'}
              {settings.defaultDateRange === '1y' && 'Last year'}
              {settings.defaultDateRange === 'all' && 'All time'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-dark-muted">Currency:</span>
            <span>{settings.currencyFormat}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
