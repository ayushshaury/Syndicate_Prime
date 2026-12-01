'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Shield } from 'lucide-react';
import { apiFetch, wakeBackend } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { PageShell } from '@/components/PageShell';

export default function AdminLoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    wakeBackend();
  }, []);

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
      router.push('/admin/domination-series');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <div className="sp-container flex min-h-[calc(100vh-8rem)] max-w-lg items-center justify-center py-16">
        <div className="sp-hud-glass w-full p-8 md:p-10">
          <div className="sp-eyebrow text-[#ffb020]">
            <Shield className="h-4 w-4 text-[var(--sp-red)]" />
            <span>00 // Command Authorization</span>
          </div>
          <h1 className="font-heading mt-3 text-3xl text-[#f3dcdc] md:text-4xl">
            ADMIN <span className="text-[var(--sp-red)]">SIGN IN</span>
          </h1>
          <p className="mt-2 text-sm text-[var(--sp-muted)]">
            Protected operator access for Syndicate Prime event operations, rosters, pools, and OCR scoring.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@syndicateprime.gg"
                className="mt-2 w-full rounded-lg border border-[var(--sp-red)]/30 bg-[#080607]/85 px-4 py-3 text-sm text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-2 w-full rounded-lg border border-[var(--sp-red)]/30 bg-[#080607]/85 px-4 py-3 text-sm text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-[var(--sp-red)]/60 bg-[var(--sp-red)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--sp-red)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="sp-clay-pill w-full py-3 text-xs font-bold uppercase tracking-[0.2em] cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Enter Command Deck'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </PageShell>
  );
}
