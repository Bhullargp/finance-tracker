'use client';

import { useState, useEffect } from 'react';
import { T2125_CATEGORIES } from '@/lib/settings';

interface VendorRule {
  id: number;
  vendor_pattern: string;
  vendor_name: string;
  category: string;
  scope: string;
  t2125_line: number | null;
  hst_claimable: number;
  times_seen: number;
  confidence: number;
}

export default function VendorMapEditor() {
  const [rules, setRules] = useState<VendorRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<VendorRule | null>(null);
  const [formData, setFormData] = useState({
    vendor_pattern: '',
    vendor_name: '',
    category: '',
    scope: '',
    t2125_line: '',
    hst_claimable: 0,
  });

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      const res = await fetch('/api/vendor-map');
      const data = await res.json();
      setRules(data);
    } catch (error) {
      console.error('Error loading vendor rules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        t2125_line: formData.t2125_line ? parseInt(formData.t2125_line) : undefined,
        hst_claimable: formData.hst_claimable ? 1 : 0,
      };

      if (editing) {
        await fetch(`/api/vendor-map/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch('/api/vendor-map', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      setShowForm(false);
      setEditing(null);
      setFormData({
        vendor_pattern: '',
        vendor_name: '',
        category: '',
        scope: '',
        t2125_line: '',
        hst_claimable: 0,
      });
      loadRules();
    } catch (error) {
      console.error('Error saving vendor rule:', error);
      alert('Failed to save vendor rule');
    }
  };

  const handleEdit = (rule: VendorRule) => {
    setEditing(rule);
    setFormData({
      vendor_pattern: rule.vendor_pattern,
      vendor_name: rule.vendor_name,
      category: rule.category,
      scope: rule.scope,
      t2125_line: rule.t2125_line?.toString() || '',
      hst_claimable: rule.hst_claimable,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this vendor rule?')) return;

    try {
      await fetch(`/api/vendor-map/${id}`, { method: 'DELETE' });
      loadRules();
    } catch (error) {
      console.error('Error deleting vendor rule:', error);
      alert('Failed to delete vendor rule');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditing(null);
    setFormData({
      vendor_pattern: '',
      vendor_name: '',
      category: '',
      scope: '',
      t2125_line: '',
      hst_claimable: 0,
    });
  };

  if (loading) return <div className="text-dark-muted">Loading vendor rules...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Vendor Classification Rules</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            + Add Rule
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-dark-bg rounded-lg p-6 space-y-4">
          <h3 className="text-lg font-medium">{editing ? 'Edit Rule' : 'New Rule'}</h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm text-dark-muted mb-1">Vendor Pattern</label>
              <input
                type="text"
                value={formData.vendor_pattern}
                onChange={(e) => setFormData({ ...formData, vendor_pattern: e.target.value })}
                required
                placeholder="e.g., SHELL, ESSO, TIM HORTONS"
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Vendor Name</label>
              <input
                type="text"
                value={formData.vendor_name}
                onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                required
                placeholder="e.g., Shell Canada"
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Scope</label>
              <select
                value={formData.scope}
                onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                required
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              >
                <option value="">Select scope</option>
                <option value="business">Business</option>
                <option value="personal">Personal</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Category</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                placeholder="e.g., fuel, meals"
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">T2125 Line</label>
              <select
                value={formData.t2125_line}
                onChange={(e) => setFormData({ ...formData, t2125_line: e.target.value })}
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              >
                <option value="">Select T2125 line</option>
                {T2125_CATEGORIES.map((cat) => (
                  <option key={cat.line} value={cat.line}>
                    {cat.line} - {cat.category}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="hst_claimable"
                checked={formData.hst_claimable === 1}
                onChange={(e) => setFormData({ ...formData, hst_claimable: e.target.checked ? 1 : 0 })}
                className="w-5 h-5 rounded"
              />
              <label htmlFor="hst_claimable" className="text-sm text-dark-muted">
                HST Claimable
              </label>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              {editing ? 'Update' : 'Create'} Rule
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2 bg-dark-card hover:bg-dark-border rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {rules.map((rule) => (
          <div key={rule.id} className="bg-dark-card rounded-lg p-4 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium">{rule.vendor_name}</h3>
                <span className="px-2 py-0.5 text-xs rounded bg-blue-600/20 text-blue-400">
                  {rule.vendor_pattern}
                </span>
              </div>
              <p className="text-sm text-dark-muted">
                {rule.category} • {rule.scope} • Line {rule.t2125_line || 'N/A'}
              </p>
              <div className="flex gap-3 mt-1">
                <span className="text-xs text-dark-muted">
                  Used {rule.times_seen} time{rule.times_seen !== 1 ? 's' : ''}
                </span>
                {rule.hst_claimable && (
                  <span className="text-xs text-green-400">HST Claimable</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(rule)}
                className="px-3 py-1 bg-dark-border hover:bg-dark-bg rounded transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(rule.id)}
                className="px-3 py-1 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
