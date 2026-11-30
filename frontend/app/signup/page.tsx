'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ displayName, email, password }),
      });
      await refreshUser();
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      <div className="sp-container max-w-md py-20">
        <Scroll3DReveal>
          <div className="sp-hud-glass p-8">
            <span className="sp-eyebrow text-[#ffb020]">Join Syndicate Prime</span>
            <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc]">CREATE ACCOUNT</h1>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Display Name / IGN
                </label>
                <input
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Password (min 8 chars)
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>

              {error && <p className="text-xs text-[var(--sp-red)]">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="sp-btn-primary w-full disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

        <p className="mt-6 text-center text-xs text-[var(--sp-muted)]">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-[var(--sp-red)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
        </Scroll3DReveal>
    </div>
    </PageShell>
  );
}
