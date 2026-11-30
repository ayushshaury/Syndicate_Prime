'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';
import { PageShell } from '@/components/PageShell';

interface PlayerField {
  ign: string;
  ffUid: string;
  role: 'IGL' | 'Rusher' | 'Support' | 'Sniper' | 'Flex';
  realName: string;
}

const DEFAULT_PLAYERS: PlayerField[] = [
  { ign: '', ffUid: '', role: 'IGL', realName: '' },
  { ign: '', ffUid: '', role: 'Rusher', realName: '' },
  { ign: '', ffUid: '', role: 'Support', realName: '' },
  { ign: '', ffUid: '', role: 'Sniper', realName: '' },
];

export default function RegisterPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();

  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [region, setRegion] = useState('India');
  const [players, setPlayers] = useState<PlayerField[]>(DEFAULT_PLAYERS);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const updatePlayer = (index: number, key: keyof PlayerField, value: string) => {
    setPlayers((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, [key]: value } : p))
    );
  };

  const addSub = () => {
    if (players.length >= 6) return;
    setPlayers((prev) => [...prev, { ign: '', ffUid: '', role: 'Flex', realName: '' }]);
  };

  const removeSub = (index: number) => {
    if (players.length <= 4) return;
    setPlayers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch(`/events/${params.slug}/register`, {
        method: 'POST',
        body: JSON.stringify({
          teamName,
          teamTag,
          region,
          players: players.map((p, i) => ({ ...p, isSub: i >= 4 })),
          consentAccepted,
        }),
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && !user) {
    return (
      <PageShell>
        <div className="sp-container max-w-xl py-20">
          <div className="sp-hud-glass p-8 text-center">
            <span className="sp-eyebrow text-[#ffb020]">Authentication Required</span>
            <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc]">
              SIGN IN TO REGISTER
            </h1>
            <p className="mt-3 text-sm text-[var(--sp-muted)]">
              A Syndicate Prime account is required so you can track approval status
              and manage your squad roster.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/login" className="sp-btn-primary">
                Sign In
              </Link>
              <Link href="/signup" className="sp-btn-secondary">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (success) {
    return (
      <PageShell>
        <div className="sp-container max-w-xl py-20">
          <div className="sp-hud-glass p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--sp-red)]" />
            <h1 className="font-heading mt-4 text-3xl text-[#f3dcdc]">
              REGISTRATION SUBMITTED
            </h1>
            <p className="mt-3 text-sm text-[var(--sp-muted)]">
              Your squad has been submitted for admin review. You can track its
              approval status in your account dashboard.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => router.push('/account')}
                className="sp-btn-primary"
              >
                My Registrations
              </button>
              <Link href="/events" className="sp-btn-secondary">
                Back to Events
              </Link>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="sp-container max-w-3xl py-14">
        <span className="sp-eyebrow text-[#ffb020]">Squad Registration</span>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          REGISTER YOUR <span className="text-[var(--sp-red)]">SQUAD</span>
        </h1>
      <p className="mt-2 text-sm text-[var(--sp-muted)]">
        Event: <span className="text-white">{params.slug}</span> · Free to Enter
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-8">
        <div className="sp-card p-6 space-y-4">
          <h2 className="font-display text-2xl text-white">Team Details</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Team Name *
              </label>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Crimson Vipers"
                className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Tag (2–5 chars) *
              </label>
              <input
                required
                minLength={2}
                maxLength={5}
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                placeholder="CVP"
                className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm uppercase text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Region / Server
            </label>
            <input
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div className="sp-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-white">
              Squad Roster ({players.length} Players)
            </h2>
            {players.length < 6 && (
              <button
                type="button"
                onClick={addSub}
                className="sp-btn-secondary !py-1.5 !px-3 !text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Sub
              </button>
            )}
          </div>

          {players.map((player, idx) => (
            <div
              key={idx}
              className="border border-[var(--sp-line)] bg-[var(--sp-black)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
                  {idx < 4 ? `Main Player #${idx + 1}` : `Substitute #${idx - 3}`}
                </span>
                {idx >= 4 && (
                  <button
                    type="button"
                    onClick={() => removeSub(idx)}
                    className="text-xs text-[var(--sp-muted)] hover:text-[var(--sp-red)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  value={player.ign}
                  onChange={(e) => updatePlayer(idx, 'ign', e.target.value)}
                  placeholder="In-Game Name (IGN) *"
                  className="border border-[var(--sp-line)] bg-[var(--sp-panel)] px-3 py-2 text-sm text-white"
                />
                <input
                  required
                  pattern="\d{6,15}"
                  value={player.ffUid}
                  onChange={(e) => updatePlayer(idx, 'ffUid', e.target.value)}
                  placeholder="Free Fire UID (digits) *"
                  className="font-numeric border border-[var(--sp-line)] bg-[var(--sp-panel)] px-3 py-2 text-sm text-white"
                />
                <select
                  value={player.role}
                  onChange={(e) => updatePlayer(idx, 'role', e.target.value)}
                  className="border border-[var(--sp-line)] bg-[var(--sp-panel)] px-3 py-2 text-sm text-white"
                >
                  <option value="IGL">IGL</option>
                  <option value="Rusher">Rusher</option>
                  <option value="Support">Support</option>
                  <option value="Sniper">Sniper</option>
                  <option value="Flex">Flex</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        <label className="flex items-start gap-3 text-sm text-[var(--sp-muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-1 accent-[var(--sp-red)]"
          />
          <span>
            I confirm all Free Fire UIDs are accurate, all players consent to the
            tournament rules, and guardian consent is obtained for any player under 18.
          </span>
        </label>

        {error && (
          <div className="border border-[var(--sp-red)] bg-[var(--sp-red)]/10 p-3 text-sm text-[var(--sp-red)]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="sp-btn-primary w-full sm:w-auto disabled:opacity-50"
        >
          {submitting ? 'Submitting Squad...' : 'Submit Squad Registration'}
        </button>
      </form>
    </div>
    </PageShell>
  );
}
