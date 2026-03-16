import React, { useState } from 'react';

interface Invite {
  id: string;
  invitedEmail: string;
  expiresAt: string;
}

interface Props {
  invites: Invite[];
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

export function InviteManager({ invites: initialInvites }: Props) {
  const [invites, setInvites] = useState<Invite[]>(initialInvites);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [revokeLoading, setRevokeLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [newInviteUrl, setNewInviteUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNewInviteUrl('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me/invites`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        const body = await res.json();
        setNewInviteUrl(body.inviteUrl);
        setEmail('');
        // Add to local list
        if (body.invite) {
          setInvites((prev) => [body.invite, ...prev]);
        }
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'FAILED';
      const messages: Record<string, string> = {
        INVITE_RATE_LIMIT: 'Too many invites sent. Try again in an hour.',
        INVITE_ALREADY_PENDING: 'A pending invite already exists for this email.',
        ALREADY_A_MEMBER: 'This person is already a member.',
      };
      setError(messages[code] ?? 'Failed to send invite. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (inviteId: string) => {
    setRevokeLoading(inviteId);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me/invites/${inviteId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setInvites((prev) => prev.filter((i) => i.id !== inviteId));
        if (newInviteUrl.includes(inviteId)) setNewInviteUrl('');
      }
    } finally {
      setRevokeLoading(null);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(newInviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase mb-4 border-b-2 border-black pb-2">
        Pending Invites
      </h2>

      {invites.length > 0 && (
        <div className="mb-6 overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead>
              <tr className="border-b-2 border-black">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Expires</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {invites.map((invite) => (
                <tr key={invite.id} className="border-b border-black/20 hover:bg-gray-50">
                  <td className="py-2 pr-4">{invite.invitedEmail}</td>
                  <td className="py-2 pr-4 text-xs text-gray-600">
                    {new Date(invite.expiresAt).toLocaleDateString()}
                  </td>
                  <td className="py-2">
                    <button
                      onClick={() => handleRevoke(invite.id)}
                      disabled={revokeLoading === invite.id}
                      className="px-3 py-1 text-xs font-bold uppercase border-2 border-black bg-white hover:bg-black hover:text-white transition-colors duration-100 disabled:opacity-50"
                    >
                      {revokeLoading === invite.id ? '...' : 'Revoke'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {invites.length === 0 && (
        <p className="font-mono text-sm text-gray-500 mb-6">No pending invites.</p>
      )}

      <h3 className="font-bold uppercase text-sm mb-3">Invite Member</h3>
      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          type="email"
          className="flex-1 px-4 py-2 bg-white border-2 border-black focus:outline-none focus:ring-0 focus:bg-gray-50 shadow-[2px_2px_0px_0px_#000] font-mono text-sm"
          placeholder="member@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-black text-white border-2 border-black font-bold uppercase text-sm hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50 whitespace-nowrap"
        >
          {loading ? '...' : 'Send Invite'}
        </button>
      </form>

      {error && (
        <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2 mt-3">
          {error}
        </p>
      )}

      {newInviteUrl && (
        <div className="mt-4">
          <p className="font-bold uppercase text-xs mb-1">Invite Link</p>
          <div className="flex gap-2 items-center">
            <code className="flex-1 font-mono text-xs bg-gray-100 border-2 border-black px-3 py-2 break-all">
              {newInviteUrl}
            </code>
            <button
              onClick={handleCopy}
              className="px-3 py-2 border-2 border-black bg-white text-black font-bold uppercase text-xs hover:bg-black hover:text-white transition-colors duration-100 whitespace-nowrap"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
