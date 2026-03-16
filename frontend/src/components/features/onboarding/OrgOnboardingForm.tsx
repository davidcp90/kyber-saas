import React, { useState } from 'react';

interface Props {
  userEmail: string;
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 48);
}

export function OrgOnboardingForm({ userEmail }: Props) {
  const [panel, setPanel] = useState<'create' | 'join'>('create');

  // Create org state
  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Join state
  const [inviteInput, setInviteInput] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');

  const handleNameChange = (value: string) => {
    setOrgName(value);
    if (!slugEdited) {
      setOrgSlug(slugify(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setOrgSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48));
    setSlugEdited(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/organizations`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: orgName, slug: orgSlug || undefined }),
      });
      if (res.ok) {
        window.location.href = '/dashboard';
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'CREATE_FAILED';
      if (code === 'SLUG_TAKEN') {
        setCreateError('That slug is already taken. Try a different one.');
      } else {
        setCreateError('Failed to create organization. Please try again.');
      }
    } finally {
      setCreateLoading(false);
    }
  };

  const extractToken = (input: string): string => {
    if (input.includes('/invites/')) {
      return input.split('/invites/').pop()?.trim() ?? input.trim();
    }
    return input.trim();
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    setJoinLoading(true);
    const token = extractToken(inviteInput);
    try {
      const res = await fetch(`${API}/api/v1/invites/${token}/accept`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        window.location.href = '/dashboard';
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'JOIN_FAILED';
      const messages: Record<string, string> = {
        INVITE_NOT_FOUND: 'Invite not found. Check the link and try again.',
        INVITE_EXPIRED: 'This invite has expired.',
        INVITE_ALREADY_USED: 'This invite has already been accepted.',
        EMAIL_MISMATCH: `This invite was sent to a different email address (not ${userEmail}).`,
        ALREADY_A_MEMBER: 'You are already a member of this organization.',
      };
      setJoinError(messages[code] ?? 'Failed to join organization. Please try again.');
    } finally {
      setJoinLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000]">
      {/* Panel tabs */}
      <div className="flex border-b-2 border-black">
        <button
          onClick={() => setPanel('create')}
          className={`flex-1 py-3 font-bold uppercase text-sm border-r-2 border-black transition-colors duration-100 ${
            panel === 'create' ? 'bg-black text-white' : 'bg-white text-black hover:bg-gray-100'
          }`}
        >
          Create Org
        </button>
        <button
          onClick={() => setPanel('join')}
          className={`flex-1 py-3 font-bold uppercase text-sm transition-colors duration-100 ${
            panel === 'join' ? 'bg-black text-white' : 'bg-white text-black hover:bg-gray-100'
          }`}
        >
          Join with Invite
        </button>
      </div>

      <div className="p-6">
        {panel === 'create' && (
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div>
              <label className="block font-bold uppercase text-xs mb-1">Organization Name</label>
              <input
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000]"
                placeholder="Acme Corp"
                value={orgName}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                minLength={2}
                maxLength={64}
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-xs mb-1">
                Slug
                <span className="font-mono font-normal text-gray-500 ml-2 normal-case">
                  (URL identifier)
                </span>
              </label>
              <input
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000] font-mono"
                placeholder="acme-corp"
                value={orgSlug}
                onChange={(e) => handleSlugChange(e.target.value)}
                minLength={2}
                maxLength={48}
                pattern="[a-z0-9-]+"
              />
              {orgSlug && (
                <p className="font-mono text-xs text-gray-500 mt-1">
                  Preview: /org/{orgSlug}
                </p>
              )}
            </div>
            {createError && (
              <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2">
                {createError}
              </p>
            )}
            <button
              type="submit"
              disabled={createLoading}
              className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
            >
              {createLoading ? 'Creating...' : 'Create Organization'}
            </button>
          </form>
        )}

        {panel === 'join' && (
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <div>
              <label className="block font-bold uppercase text-xs mb-1">Invite Link or Token</label>
              <input
                className="w-full px-4 py-3 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000] font-mono"
                placeholder="https://... or paste token"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                required
              />
              <p className="font-mono text-xs text-gray-500 mt-1">
                Logged in as: {userEmail}
              </p>
            </div>
            {joinError && (
              <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2">
                {joinError}
              </p>
            )}
            <button
              type="submit"
              disabled={joinLoading}
              className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
            >
              {joinLoading ? 'Joining...' : 'Accept Invite'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
