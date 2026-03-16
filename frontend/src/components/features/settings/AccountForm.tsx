import React, { useState } from 'react';

// Use import.meta.env.PUBLIC_API_URL in production; hardcoded here to match AuthForms.tsx pattern
const API_URL = 'http://localhost:3000';

const INPUT_CLASS =
  'w-full border-2 border-black p-2 rounded-none font-mono focus:outline-none focus:bg-gray-100 bg-white disabled:opacity-50 disabled:cursor-not-allowed';
const LABEL_CLASS = 'block font-bold uppercase text-sm mb-1';
const BUTTON_CLASS =
  'bg-black text-white border-2 border-black px-6 py-2 font-bold uppercase rounded-none hover:bg-white hover:text-black shadow-[2px_2px_0px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed';

function SuccessMessage({ message }: { message: string }) {
  return (
    <p className="bg-brand-primary border-2 border-black p-2 font-mono text-sm">{message}</p>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p className="bg-[#ff0000] text-white border-2 border-black p-2 font-mono text-sm">{message}</p>
  );
}

function ChangeEmailForm() {
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/v1/settings/email`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ newEmail, currentPassword }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to update email');
      } else {
        setSuccess('Email updated.');
        setNewEmail('');
        setCurrentPassword('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h3 className="font-black uppercase text-base">Change Email</h3>
      <div>
        <label className={LABEL_CLASS} htmlFor="new-email">New Email</label>
        <input
          id="new-email"
          type="email"
          className={INPUT_CLASS}
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          disabled={loading}
          required
        />
      </div>
      <div>
        <label className={LABEL_CLASS} htmlFor="email-current-password">Current Password</label>
        <input
          id="email-current-password"
          type="password"
          className={INPUT_CLASS}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          disabled={loading}
          required
        />
      </div>
      {success && <SuccessMessage message={success} />}
      {error && <ErrorMessage message={error} />}
      <div>
        <button type="submit" disabled={loading} className={BUTTON_CLASS}>
          {loading ? '...' : 'Change Email'}
        </button>
      </div>
    </form>
  );
}

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/v1/settings/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to update password');
      } else {
        setSuccess('Password updated. Other sessions have been signed out.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 border-t-2 border-black mt-6 pt-6">
      <h3 className="font-black uppercase text-base">Change Password</h3>
      <div>
        <label className={LABEL_CLASS} htmlFor="password-current">Current Password</label>
        <input
          id="password-current"
          type="password"
          className={INPUT_CLASS}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          disabled={loading}
          required
        />
      </div>
      <div>
        <label className={LABEL_CLASS} htmlFor="password-new">New Password</label>
        <input
          id="password-new"
          type="password"
          className={INPUT_CLASS}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={loading}
          required
          minLength={8}
        />
      </div>
      <div>
        <label className={LABEL_CLASS} htmlFor="password-confirm">Confirm New Password</label>
        <input
          id="password-confirm"
          type="password"
          className={INPUT_CLASS}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={loading}
          required
        />
      </div>
      {success && <SuccessMessage message={success} />}
      {error && <ErrorMessage message={error} />}
      <div>
        <button type="submit" disabled={loading} className={BUTTON_CLASS}>
          {loading ? '...' : 'Change Password'}
        </button>
      </div>
    </form>
  );
}

export function AccountForm() {
  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase border-b-2 border-black pb-2 mb-6">Account</h2>
      <ChangeEmailForm />
      <ChangePasswordForm />
    </div>
  );
}
