import React, { useState } from 'react';

// Use import.meta.env.PUBLIC_API_URL in production; hardcoded here to match AuthForms.tsx pattern
const API_URL = 'http://localhost:3000';

const INPUT_CLASS =
  'w-full border-2 border-black p-2 rounded-none font-mono focus:outline-none focus:bg-gray-100 bg-white';
const LABEL_CLASS = 'block font-bold uppercase text-sm mb-1';

interface ProfileFormProps {
  initialName: string;
  initialImage: string | null;
}

export function ProfileForm({ initialName, initialImage }: ProfileFormProps) {
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage ?? '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const body: { name?: string; image?: string } = {};
      if (name !== initialName) body.name = name;
      if (image !== (initialImage ?? '')) body.image = image;

      const res = await fetch(`${API_URL}/api/v1/settings/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, image: image || null }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to update profile');
      } else {
        setSuccess('Profile updated.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase border-b-2 border-black pb-2 mb-6">Profile</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className={LABEL_CLASS} htmlFor="profile-name">Display Name</label>
          <input
            id="profile-name"
            type="text"
            className={INPUT_CLASS}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
          />
        </div>
        <div>
          <label className={LABEL_CLASS} htmlFor="profile-image">Avatar URL</label>
          <input
            id="profile-image"
            type="text"
            className={INPUT_CLASS}
            placeholder="https://..."
            value={image}
            onChange={(e) => setImage(e.target.value)}
            disabled={loading}
          />
        </div>
        {success && (
          <p className="bg-brand-primary border-2 border-black p-2 font-mono text-sm">{success}</p>
        )}
        {error && (
          <p className="bg-[#ff0000] text-white border-2 border-black p-2 font-mono text-sm">{error}</p>
        )}
        <div>
          <button
            type="submit"
            disabled={loading}
            className="bg-black text-white border-2 border-black px-6 py-2 font-bold uppercase rounded-none hover:bg-white hover:text-black shadow-[2px_2px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
