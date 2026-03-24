'use client';

import { useState } from 'react';

export default function DataManagement() {
  const [loading, setLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [years, setYears] = useState(2);
  const [cleanupResult, setCleanupResult] = useState<string | null>(null);

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      const response = await fetch('/api/backup');
      if (!response.ok) {
        throw new Error('Backup failed');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.headers.get('Content-Disposition')?.split('filename=')[1] || 'life-backup.db';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      alert('Database backup downloaded successfully');
    } catch (error) {
      console.error('Backup error:', error);
      alert('Failed to create backup');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const response = await fetch('/api/export');
      if (!response.ok) {
        throw new Error('Export failed');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.headers.get('Content-Disposition')?.split('filename=')[1] || 'finance-export.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      alert('Data exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export data');
    } finally {
      setExportLoading(false);
    }
  };

  const handleCleanup = async () => {
    if (!confirm(`Are you sure you want to delete all records older than ${years} years? This action cannot be undone.`)) {
      return;
    }

    setCleanupLoading(true);
    setCleanupResult(null);
    try {
      const response = await fetch('/api/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ years }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Cleanup failed');
      }
      
      setCleanupResult(data.message);
      alert(data.message);
    } catch (error) {
      console.error('Cleanup error:', error);
      alert(`Failed to cleanup data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setCleanupLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Data Management</h2>
      
      <div className="space-y-6">
        {/* Backup Database */}
        <div className="bg-dark-card rounded-xl p-6 border border-dark-border">
          <h3 className="text-lg font-medium mb-4">Database Backup</h3>
          <p className="text-sm text-dark-muted mb-4">
            Download a complete backup of your database. This includes all expenses, transactions, and settings.
          </p>
          <button
            onClick={handleBackup}
            disabled={backupLoading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {backupLoading ? 'Creating Backup...' : '📥 Backup Database'}
          </button>
        </div>

        {/* Export All Data */}
        <div className="bg-dark-card rounded-xl p-6 border border-dark-border">
          <h3 className="text-lg font-medium mb-4">Export Data</h3>
          <p className="text-sm text-dark-muted mb-4">
            Export all your financial data to CSV format. This can be opened in Excel, Google Sheets, or other spreadsheet software.
          </p>
          <button
            onClick={handleExport}
            disabled={exportLoading}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {exportLoading ? 'Exporting...' : '📊 Export All Data (CSV)'}
          </button>
        </div>

        {/* Clear Old Data */}
        <div className="bg-dark-card rounded-xl p-6 border border-dark-border">
          <h3 className="text-lg font-medium mb-4">Clear Old Data</h3>
          <p className="text-sm text-dark-muted mb-4">
            Remove records older than specified years. This can help reduce database size but cannot be undone.
          </p>
          
          <div className="flex items-center gap-3 mb-4">
            <label className="text-sm text-dark-muted">Delete records older than:</label>
            <select
              value={years}
              onChange={(e) => setYears(parseInt(e.target.value))}
              className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
            >
              <option value={1}>1 year</option>
              <option value={2}>2 years</option>
              <option value={3}>3 years</option>
              <option value={5}>5 years</option>
              <option value={10}>10 years</option>
            </select>
          </div>

          <button
            onClick={handleCleanup}
            disabled={cleanupLoading}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {cleanupLoading ? 'Cleaning Up...' : '🗑️ Clear Old Data'}
          </button>

          {cleanupResult && (
            <div className="mt-4 p-3 bg-green-600/20 text-green-400 rounded-lg">
              {cleanupResult}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
