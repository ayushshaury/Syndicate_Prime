'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function AdminLoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await refreshUser();
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sp-container max-w-md py-20">
      <div className="sp-card border-[var(--sp-red)]/50 p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sp-red)]">
          <Shield className="h-4 w-4" />
          <span>Restricted Access</span>
        </div>
        <h1 className="font-display mt-2 text-4xl text-white">Admin Sign In</h1>
        <p className="mt-2 text-sm text-[var(--sp-muted)]">
          Separate operator authentication for Syndicate Prime staff.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Admin Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          {error && <p className="text-xs text-[var(--sp-red)]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="sp-btn-primary w-full disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Enter Control Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
