'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function LoginPage() {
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
      await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await refreshUser();
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sp-container max-w-md py-20">
      <div className="sp-card p-8">
        <span className="sp-eyebrow">Player Account</span>
        <h1 className="font-display mt-2 text-4xl text-white">Sign In</h1>
        <p className="mt-2 text-sm text-[var(--sp-muted)]">
          Sign in to register squads, edit rosters, and vote in polls.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Email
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
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--sp-muted)]">
          New to Syndicate Prime?{' '}
          <Link href="/signup" className="font-bold text-[var(--sp-red)] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
