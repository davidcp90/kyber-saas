import React, { useState, useEffect, useRef } from 'react';

interface Props {
  currentOrgId: string;
  currentOrgName: string;
}

interface OrgEntry {
  id: string;
  name: string;
  slug: string;
  role: string;
  isActive: boolean;
}

export function OrgSwitcher({ currentOrgId, currentOrgName }: Props) {
  const [open, setOpen] = useState(false);
  const [orgs, setOrgs] = useState<OrgEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const fetchOrgs = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${import.meta.env.PUBLIC_API_URL || 'http://localhost:3000'}/api/v1/organizations/mine`,
        { credentials: 'include' },
      );
      if (res.ok) {
        const data = await res.json();
        setOrgs(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    if (!open) fetchOrgs();
    setOpen((o) => !o);
  };

  const handleSwitch = async (orgId: string) => {
    if (orgId === currentOrgId) {
      setOpen(false);
      return;
    }
    await fetch(
      `${import.meta.env.PUBLIC_API_URL || 'http://localhost:3000'}/api/v1/organizations/switch`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: orgId }),
      },
    );
    window.location.reload();
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between gap-2 border-2 border-white px-3 py-2 font-mono text-sm hover:bg-white hover:text-black transition-colors duration-100"
      >
        <span className="truncate">{currentOrgName}</span>
        <span className="shrink-0">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-full bg-black border-2 border-white shadow-[4px_4px_0px_0px_#fff] z-50 min-w-[200px]">
          {loading ? (
            <div className="px-3 py-2 font-mono text-sm text-gray-400">Loading...</div>
          ) : (
            <>
              {orgs.map((org) => (
                <button
                  key={org.id}
                  onClick={() => handleSwitch(org.id)}
                  className={`w-full text-left px-3 py-2 font-mono text-sm border-b border-white/20 last:border-0 transition-colors duration-100 ${
                    org.isActive
                      ? 'bg-brand-primary text-black font-bold'
                      : 'text-white hover:bg-white hover:text-black'
                  }`}
                >
                  {org.name}
                </button>
              ))}
              <a
                href="/onboarding"
                className="block px-3 py-2 font-mono text-sm text-white border-t-2 border-white/40 hover:bg-white hover:text-black transition-colors duration-100"
              >
                + NEW ORG
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
