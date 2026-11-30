'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';

interface MyRegistration {
  _id: string;
  status: string;
  slotNo?: number | null;
  eventId?: { title: string; slug: string; status: string };
  teamId?: { name: string; tag: string; slug: string };
}

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const [registrations, setRegistrations] = useState<MyRegistration[]>([]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ registrations: MyRegistration[] }>('/me/registrations')
      .then((res) => setRegistrations(res.registrations || []))
      .catch(() => {});
  }, [user]);

  if (!loading && !user) {
    return (
      <PageShell>
        <div className="sp-container max-w-md py-20 text-center">
          <div className="sp-hud-glass p-8">
            <h1 className="font-heading text-3xl text-[#f3dcdc]">MY ACCOUNT</h1>
            <p className="mt-2 text-sm text-[var(--sp-muted)]">
              Please sign in to view your squad registrations.
            </p>
            <Link href="/login" className="sp-btn-primary mt-6">
              Sign In
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--sp-line)] pb-6">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">Player Profile</span>
              <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
                {user?.displayName || 'Account'}
              </h1>
              <p className="mt-1 text-sm text-[var(--sp-muted)]">{user?.email}</p>
            </div>
            <button type="button" onClick={logout} className="sp-btn-secondary">
              Sign Out
            </button>
          </div>
        </Scroll3DReveal>

        <div className="mt-10">
          <h2 className="font-heading text-xl text-white">MY REGISTRATIONS</h2>
          {registrations.length === 0 ? (
            <div className="sp-hud-glass mt-4 p-8 text-sm text-[var(--sp-muted)]">
              You haven&apos;t registered a squad yet.{' '}
              <Link href="/events" className="text-[var(--sp-red)] hover:underline">
                Explore open events &rarr;
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {registrations.map((reg) => (
                <div key={reg._id} className="sp-card sp-bracket-tl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
                      {reg.status}
                    </span>
                    {reg.slotNo && (
                      <span className="font-numeric text-xs text-[#ffb020]">
                        Slot #{reg.slotNo}
                      </span>
                    )}
                  </div>
                  <h3 className="font-heading mt-2 text-xl text-white">
                    {reg.teamId?.name} [{reg.teamId?.tag}]
                  </h3>
                  <p className="mt-1 text-sm text-[var(--sp-muted)]">
                    {reg.eventId?.title}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
