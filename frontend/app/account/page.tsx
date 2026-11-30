'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch } from '@/lib/api';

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
      <div className="sp-container max-w-md py-20 text-center">
        <div className="sp-card p-8">
          <h1 className="font-display text-4xl text-white">My Account</h1>
          <p className="mt-2 text-sm text-[var(--sp-muted)]">
            Please sign in to view your squad registrations.
          </p>
          <Link href="/login" className="sp-btn-primary mt-6">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-container py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--sp-line)] pb-6">
        <div>
          <span className="sp-eyebrow">Player Profile</span>
          <h1 className="font-display mt-2 text-4xl text-white md:text-5xl">
            {user?.displayName || 'Account'}
          </h1>
          <p className="mt-1 text-sm text-[var(--sp-muted)]">{user?.email}</p>
        </div>
        <button type="button" onClick={logout} className="sp-btn-secondary">
          Sign Out
        </button>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-2xl text-white">My Registrations</h2>
        {registrations.length === 0 ? (
          <div className="sp-card mt-4 p-8 text-sm text-[var(--sp-muted)]">
            You haven&apos;t registered a squad yet.{' '}
            <Link href="/events" className="text-[var(--sp-red)] hover:underline">
              Explore open events &rarr;
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {registrations.map((reg) => (
              <div key={reg._id} className="sp-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
                    {reg.status}
                  </span>
                  {reg.slotNo && (
                    <span className="font-numeric text-xs text-white">
                      Slot #{reg.slotNo}
                    </span>
                  )}
                </div>
                <h3 className="font-display mt-2 text-2xl text-white">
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
  );
}
