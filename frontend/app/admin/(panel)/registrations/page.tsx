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
    <div className="space-y-8">
      <div>
        <span className="sp-eyebrow text-[#ffb020]">04 // Review Queue</span>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          SQUAD <span className="text-[var(--sp-red)]">REGISTRATIONS</span>
        </h1>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="sp-hud-glass p-8 text-sm text-[var(--sp-muted)]">
            No registrations found.
          </div>
        ) : (
          items.map((reg) => (
            <div
              key={reg._id}
              className="sp-card sp-bracket-tl flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div>
                <p className="font-heading text-xl text-white">
                  {reg.teamId?.name} <span className="font-numeric text-[var(--sp-red)]">[{reg.teamId?.tag}]</span>
                </p>
                <p className="mt-1 text-xs text-[var(--sp-muted)]">
                  {reg.eventId?.title} · {reg.userId?.email} ·{' '}
                  <strong className="uppercase text-[#ffb020]">{reg.status}</strong>
                </p>
                {reg.conflictFlags?.length > 0 && (
                  <p className="mt-1 text-xs text-[var(--sp-red)]">
                    Flags: {reg.conflictFlags.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'approved')}
                  className="sp-clay-pill cursor-pointer px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'waitlist')}
                  className="sp-btn-secondary !rounded-full !px-3.5 !py-1.5 !text-[10px]"
                >
                  Waitlist
                </button>
                <button
                  type="button"
                  onClick={() => decide(reg._id, 'rejected')}
                  className="cursor-pointer rounded-full border border-white/15 px-3.5 py-1.5 text-[10px] font-bold uppercase text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-[var(--sp-red)]"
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
