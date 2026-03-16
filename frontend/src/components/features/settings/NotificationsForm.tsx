import React, { useState } from 'react';

// Use import.meta.env.PUBLIC_API_URL in production; hardcoded here to match AuthForms.tsx pattern
const API_URL = 'http://localhost:3000';

const CHECKBOX_CLASS = 'w-5 h-5 border-2 border-black rounded-none accent-black cursor-pointer';

interface NotificationsFormProps {
  initialPreferences: {
    emailMarketing: boolean;
    emailProductUpdates: boolean;
    emailSecurityAlerts: boolean;
  };
}

export function NotificationsForm({ initialPreferences }: NotificationsFormProps) {
  const [emailMarketing, setEmailMarketing] = useState(initialPreferences.emailMarketing);
  const [emailProductUpdates, setEmailProductUpdates] = useState(initialPreferences.emailProductUpdates);
  const [emailSecurityAlerts, setEmailSecurityAlerts] = useState(initialPreferences.emailSecurityAlerts);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/v1/settings/notifications`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ emailMarketing, emailProductUpdates, emailSecurityAlerts }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to update preferences');
      } else {
        setSuccess('Preferences saved.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]">
      <h2 className="text-xl font-black uppercase border-b-2 border-black pb-2 mb-6">Notifications</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className={CHECKBOX_CLASS}
            checked={emailMarketing}
            onChange={(e) => setEmailMarketing(e.target.checked)}
            disabled={loading}
          />
          <span className="font-mono">Receive marketing emails</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className={CHECKBOX_CLASS}
            checked={emailProductUpdates}
            onChange={(e) => setEmailProductUpdates(e.target.checked)}
            disabled={loading}
          />
          <span className="font-mono">Receive product update emails</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            className={CHECKBOX_CLASS}
            checked={emailSecurityAlerts}
            onChange={(e) => setEmailSecurityAlerts(e.target.checked)}
            disabled={loading}
          />
          <span className="font-mono">Receive security alert emails</span>
        </label>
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
            {loading ? '...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
