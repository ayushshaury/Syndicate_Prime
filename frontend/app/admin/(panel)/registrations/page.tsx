'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

interface AdminRegistration {
  _id: string;
  status: string;
  conflictFlags: string[];
  eventId?: { title: string };
  teamId?: { name: string; tag: string; region: string };
  userId?: { email: string };
}

export default function AdminRegistrationsPage() {
  const [items, setItems] = useState<AdminRegistration[]>([]);

  const load = () => {
    apiFetch<{ registrations: AdminRegistration[] }>('/admin/registrations')
      .then((res) => setItems(res.registrations || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (id: string, decision: 'approved' | 'rejected' | 'waitlist') => {
    await apiFetch(`/admin/registrations/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    load();
  };

  return (
    <div>
      <span className="sp-eyebrow">Review Queue</span>
      <h1 className="font-display mt-2 text-4xl text-white">Registrations</h1>

      <div className="mt-8 space-y-3">
        {items.length === 0 ? (
          <div className="sp-card p-8 text-sm text-[var(--sp-muted)]">
            No registrations found.
          </div>
        ) : (
          items.map((reg) => (
            <div
              key={reg._id}
              className="sp-card flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div>
                <p className="font-display text-2xl text-white">
                  {reg.teamId?.name} [{reg.teamId?.tag}]
                </p>
                <p className="text-xs text-[var(--sp-muted)]">
                  {reg.eventId?.title} · Captain: {reg.userId?.email} · Status:{' '}
                  <strong className="uppercase text-white">{reg.status}</strong>
                </p>
                {reg.conflictFlags?.length > 0 && (
                  <p className="mt-1 text-xs text-[var(--sp-red)]">
                    Flags: {reg.conflictFlags.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'approved')}
                  className="sp-btn-primary !py-1.5 !px-3 !text-xs"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'waitlist')}
                  className="sp-btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  Waitlist
                </button>
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'rejected')}
                  className="border border-[var(--sp-line)] px-3 py-1.5 text-xs uppercase text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-[var(--sp-red)] cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
