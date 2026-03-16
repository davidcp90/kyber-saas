import React, { useState } from 'react';
import { createAuthClient } from 'better-auth/react';

// Use import.meta.env.PUBLIC_API_URL in production; hardcoded here to match AuthForms.tsx pattern
const API_URL = 'http://localhost:3000';

const authClient = createAuthClient({ baseURL: API_URL });

export function DangerZoneForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const confirmed = window.confirm('Are you sure? This cannot be undone.');
    if (!confirmed) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/v1/settings/account`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to delete account');
        setLoading(false);
      } else {
        await authClient.signOut();
        window.location.href = '/';
      }
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <div className="bg-[#ff0000] text-white border-2 border-black p-2 mb-6">
        <h2 className="text-xl font-black uppercase">Danger Zone</h2>
      </div>
      <p className="font-mono text-sm mb-6">
        Deleting your account is permanent and cannot be undone. All your data will be removed immediately.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block font-bold uppercase text-sm mb-1" htmlFor="danger-password">
            Confirm your password
          </label>
          <input
            id="danger-password"
            type="password"
            className="w-full border-2 border-black p-2 rounded-none font-mono focus:outline-none focus:bg-gray-100 bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={loading}
            required
          />
        </div>
        {error && (
          <p className="bg-[#ff0000] text-white border-2 border-black p-2 font-mono text-sm">{error}</p>
        )}
        <div>
          <button
            type="submit"
            disabled={loading}
            className="bg-[#ff0000] text-white border-2 border-black px-6 py-2 font-bold uppercase rounded-none hover:bg-white hover:text-[#ff0000] hover:border-[#ff0000] shadow-[2px_2px_0px_0px_#ff0000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '...' : 'Delete My Account'}
          </button>
        </div>
      </form>
    </div>
  );
}
