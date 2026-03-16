import React, { useState } from 'react';

interface OrgInfo {
  id: string;
  name: string;
  slug: string;
  memberCount: number;
}

interface Props {
  org: OrgInfo;
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

export function OrgInfoForm({ org }: Props) {
  const [name, setName] = useState(org.name);
  const [slug, setSlug] = useState(org.slug);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug }),
      });
      if (res.ok) {
        setSuccess('Organization updated successfully.');
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'UPDATE_FAILED';
      if (code === 'SLUG_TAKEN') {
        setError('That slug is already taken.');
      } else {
        setError('Failed to update organization. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase mb-1 border-b-2 border-black pb-2">
        Organization Info
      </h2>
      <p className="font-mono text-xs text-gray-500 mb-4">{org.memberCount} member{org.memberCount !== 1 ? 's' : ''}</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block font-bold uppercase text-xs mb-1">Name</label>
          <input
            className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={64}
          />
        </div>
        <div>
          <label className="block font-bold uppercase text-xs mb-1">Slug</label>
          <input
            className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000] font-mono"
            value={slug}
            onChange={(e) =>
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48))
            }
            minLength={2}
            maxLength={48}
            pattern="[a-z0-9-]+"
          />
        </div>
        {success && (
          <p className="font-mono text-sm text-[#006600] border-2 border-[#006600] p-2">
            {success}
          </p>
        )}
        {error && (
          <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
