import React, { useState } from 'react';

interface Props {
  orgName: string;
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

export function DeleteOrgForm({ orgName }: Props) {
  const [confirmName, setConfirmName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isConfirmed = confirmName === orgName;

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
      setError('Failed to delete organization. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-[#ff0000] text-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase mb-2 border-b-2 border-white pb-2">
        Danger Zone
      </h2>
      <p className="font-mono text-sm mb-4">
        Deleting this organization is permanent and cannot be undone. All members and invites
        will be removed.
      </p>
      <form onSubmit={handleDelete} className="flex flex-col gap-3">
        <label className="font-bold uppercase text-xs">
          Type <strong className="font-mono">{orgName}</strong> to confirm
        </label>
        <input
          className="w-full px-4 py-3 bg-white text-black border-2 border-white focus:outline-none focus:ring-0 shadow-[2px_2px_0px_0px_#000]"
          placeholder={orgName}
          value={confirmName}
          onChange={(e) => setConfirmName(e.target.value)}
        />
        {error && (
          <p className="font-mono text-sm border-2 border-white p-2">{error}</p>
        )}
        <button
          type="submit"
          disabled={!isConfirmed || loading}
          className="w-full px-6 py-3 bg-white text-[#ff0000] border-2 border-white font-bold uppercase hover:bg-[#ff0000] hover:text-white transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? 'Deleting...' : 'Delete Organization'}
        </button>
      </form>
    </div>
  );
}
