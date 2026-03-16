import React, { useState, useEffect } from 'react';
import { authClient } from '../../../lib/auth-client';

interface Props {
  organizationName: string;
  invitedEmail: string;
  expiresAt: string;
  alreadyAccepted: boolean;
  expired: boolean;
  token: string;
}

const API = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

export function InviteAccept({
  organizationName,
  invitedEmail,
  expiresAt,
  alreadyAccepted,
  expired,
  token,
}: Props) {
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    authClient
      .getSession()
      .then((res: any) => {
        setSessionUser(res?.data?.user ?? null);
      })
      .finally(() => setChecking(false));
  }, []);

  const handleSignOut = async () => {
    await authClient.signOut();
    window.location.reload();
  };

  const handleAccept = async () => {
    setError('');
    setAccepting(true);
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
      const code = body?.message?.error ?? body?.error ?? 'ACCEPT_FAILED';
      const messages: Record<string, string> = {
        INVITE_NOT_FOUND: 'Invite not found.',
        INVITE_EXPIRED: 'This invite has expired.',
        INVITE_ALREADY_USED: 'This invite has already been accepted.',
        EMAIL_MISMATCH: `This invite was sent to ${invitedEmail}.`,
        ALREADY_A_MEMBER: 'You are already a member of this organization.',
      };
      setError(messages[code] ?? 'Failed to accept invite. Please try again.');
    } finally {
      setAccepting(false);
    }
  };

  const redirectParam = `?redirect=/invites/${token}`;

  if (checking) {
    return (
      <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
        <p className="font-mono text-sm">Checking session...</p>
      </div>
    );
  }

  if (alreadyAccepted) {
    return (
      <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
        <h1 className="text-2xl font-black uppercase mb-4">Invite Already Used</h1>
        <p className="font-mono text-sm mb-6">This invite has already been accepted.</p>
        <a href="/dashboard" className="brutalist-btn inline-block">
          Go to Dashboard
        </a>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
        <h1 className="text-2xl font-black uppercase mb-4">Invite Expired</h1>
        <p className="font-mono text-sm mb-6">
          This invite expired on {new Date(expiresAt).toLocaleDateString()}. Ask an admin
          to send a new invite.
        </p>
        <a href="/dashboard" className="brutalist-btn inline-block">
          Go to Dashboard
        </a>
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
        <h1 className="text-2xl font-black uppercase mb-2">You're Invited!</h1>
        <p className="font-mono text-sm mb-2">
          Join <strong>{organizationName}</strong>
        </p>
        <p className="font-mono text-xs text-gray-500 mb-6">
          This invite is for <strong>{invitedEmail}</strong>. Sign in with that account to
          accept.
        </p>
        <div className="flex flex-col gap-3">
          <a
            href={`/login${redirectParam}`}
            className="w-full text-center px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000]"
          >
            Sign In
          </a>
          <a
            href={`/signup${redirectParam}`}
            className="w-full text-center px-6 py-3 bg-white text-black border-2 border-black font-bold uppercase hover:bg-black hover:text-white transition-colors duration-100 shadow-[4px_4px_0px_0px_#000]"
          >
            Create Account
          </a>
        </div>
      </div>
    );
  }

  if (sessionUser.email.toLowerCase() !== invitedEmail.toLowerCase()) {
    return (
      <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
        <h1 className="text-2xl font-black uppercase mb-4">Wrong Account</h1>
        <p className="font-mono text-sm mb-2">
          You are signed in as <strong>{sessionUser.email}</strong>.
        </p>
        <p className="font-mono text-sm mb-6">
          This invite is for <strong>{invitedEmail}</strong>. Please sign in with the correct
          account.
        </p>
        <button
          onClick={handleSignOut}
          className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000]"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="border-2 border-black bg-white p-8 shadow-[4px_4px_0px_0px_#000]">
      <h1 className="text-2xl font-black uppercase mb-2">You're Invited!</h1>
      <p className="font-mono text-sm mb-1">
        Join <strong>{organizationName}</strong>
      </p>
      <p className="font-mono text-xs text-gray-500 mb-6">
        Signed in as {sessionUser.email} &middot; Expires{' '}
        {new Date(expiresAt).toLocaleDateString()}
      </p>
      {error && (
        <p className="font-mono text-sm text-[#ff0000] border-2 border-[#ff0000] p-2 mb-4">
          {error}
        </p>
      )}
      <button
        onClick={handleAccept}
        disabled={accepting}
        className="w-full px-6 py-3 bg-black text-white border-2 border-black font-bold uppercase hover:bg-white hover:text-black transition-colors duration-100 shadow-[4px_4px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_0px_#000] disabled:opacity-50"
      >
        {accepting ? 'Accepting...' : `Accept Invite to ${organizationName}`}
      </button>
    </div>
  );
}
