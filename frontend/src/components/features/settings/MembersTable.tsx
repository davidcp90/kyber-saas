import React, { useState } from 'react';

interface Member {
  userId: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  joinedAt: string;
}

interface Props {
  members: Member[];
  currentUserId: string;
  currentUserRole: string;
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

export function MembersTable({ members, currentUserId, currentUserRole }: Props) {
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  const isAdmin = currentUserRole === 'ADMIN';
  const adminCount = members.filter((m) => m.role === 'ADMIN').length;

  const changeRole = async (userId: string, role: 'ADMIN' | 'MEMBER') => {
    setError('');
    setActionLoading(`role-${userId}`);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me/members/${userId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'FAILED';
      if (code === 'LAST_ADMIN') {
        setError('Cannot demote the last admin.');
      } else {
        setError('Failed to change role. Please try again.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const removeMember = async (userId: string, isSelf: boolean) => {
    setError('');
    setActionLoading(`remove-${userId}`);
    try {
      const res = await fetch(`${API}/api/v1/organizations/me/members/${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        if (isSelf) {
          window.location.href = '/onboarding';
        } else {
          window.location.reload();
        }
        return;
      }
      const body = await res.json().catch(() => ({}));
      const code = body?.message?.error ?? body?.error ?? 'FAILED';
      if (code === 'LAST_ADMIN') {
        setError('Cannot remove the last admin. Transfer admin role first.');
      } else {
        setError('Failed to remove member. Please try again.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase mb-4 border-b-2 border-black pb-2">Members</h2>
      {error && (
        <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2 mb-4">
          {error}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-sm">
          <thead>
            <tr className="border-b-2 border-black">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const isSelf = member.userId === currentUserId;
              const isLastAdmin = member.role === 'ADMIN' && adminCount <= 1;
              const key = `${member.userId}`;

              return (
                <tr key={key} className="border-b border-black/20 hover:bg-gray-50">
                  <td className="py-2 pr-4">{member.name}</td>
                  <td className="py-2 pr-4 text-xs text-gray-600">{member.email}</td>
                  <td className="py-2 pr-4">
                    <span
                      className={`inline-block px-2 py-0.5 text-xs font-bold border-2 border-black ${
                        member.role === 'ADMIN'
                          ? 'bg-black text-white'
                          : 'bg-white text-black'
                      }`}
                    >
                      {member.role}
                    </span>
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      {isAdmin && !isSelf && (
                        <select
                          value={member.role}
                          onChange={(e) =>
                            changeRole(member.userId, e.target.value as 'ADMIN' | 'MEMBER')
                          }
                          disabled={!!actionLoading}
                          className="border-2 border-black px-2 py-1 text-xs font-mono bg-white focus:outline-none"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="MEMBER">MEMBER</option>
                        </select>
                      )}
                      <button
                        onClick={() => removeMember(member.userId, isSelf)}
                        disabled={!!actionLoading || isLastAdmin}
                        className="px-3 py-1 text-xs font-bold uppercase border-2 border-black bg-white hover:bg-black hover:text-white transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {actionLoading === `remove-${member.userId}`
                          ? '...'
                          : isSelf
                          ? 'Leave'
                          : 'Remove'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
