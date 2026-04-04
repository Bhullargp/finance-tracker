'use client';

import { useState, useEffect } from 'react';
import { Account } from '@/lib/db';

export default function AccountsList() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    bank: '',
    name: '',
    type: '',
    scope: '',
    description: '',
  });

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const res = await fetch('/api/accounts');
      const data = await res.json();
      setAccounts(data);
    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editing) {
        await fetch(`/api/accounts/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch('/api/accounts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }

      setShowForm(false);
      setEditing(null);
      setFormData({ id: '', bank: '', name: '', type: '', scope: '', description: '' });
      loadAccounts();
    } catch (error) {
      console.error('Error saving account:', error);
      alert('Failed to save account');
    }
  };

  const handleEdit = (account: Account) => {
    setEditing(account);
    setFormData({
      id: String(account.id),
      bank: account.bank,
      name: account.name,
      type: account.type,
      scope: account.scope || '',
      description: account.description || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this account?')) return;

    try {
      await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
      loadAccounts();
    } catch (error) {
      console.error('Error deleting account:', error);
      alert('Failed to delete account');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditing(null);
    setFormData({ id: '', bank: '', name: '', type: '', scope: '', description: '' });
  };

  if (loading) return <div className="text-dark-muted">Loading accounts...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Bank Accounts</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            + Add Account
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-dark-bg rounded-lg p-6 space-y-4">
          <h3 className="text-lg font-medium">{editing ? 'Edit Account' : 'New Account'}</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-dark-muted mb-1">Account ID</label>
              <input
                type="text"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                disabled={!!editing}
                required
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Bank Name</label>
              <input
                type="text"
                value={formData.bank}
                onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                required
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Account Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                required
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              >
                <option value="">Select type</option>
                <option value="chequing">Chequing</option>
                <option value="savings">Savings</option>
                <option value="credit_card">Credit Card</option>
                <option value="fuel_card">Fuel Card</option>
                <option value="line_of_credit">Line of Credit</option>
              </select>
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
                <option value="mixed">Mixed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-dark-muted mb-1">Description</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-dark-text"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              {editing ? 'Update' : 'Create'} Account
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

      <div className="space-y-2">
        {accounts.map((account) => (
          <div key={account.id} className="bg-dark-card rounded-lg p-4 flex justify-between items-center">
            <div>
              <h3 className="font-medium">{account.name}</h3>
              <p className="text-sm text-dark-muted">
                {account.bank} • {account.type} • {account.scope}
              </p>
              {account.description && (
                <p className="text-xs text-dark-muted mt-1">{account.description}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(account)}
                className="px-3 py-1 bg-dark-border hover:bg-dark-bg rounded transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(account.id)}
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
