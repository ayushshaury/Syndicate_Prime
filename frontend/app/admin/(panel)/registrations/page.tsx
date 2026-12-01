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
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <span className="sp-eyebrow text-[#ffb020]">04 // Review Queue</span>
        <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
          SQUAD <span className="text-[var(--sp-red)]">REGISTRATIONS</span>
        </h1>
      </div>

      <div className="sp-card !transform-none overflow-hidden">
        {items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--sp-muted)]">
            No registrations found.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#080607]/85 text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                <th className="px-5 py-3.5">Squad</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Flags</th>
                <th className="px-5 py-3.5 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {items.map((reg) => (
                <tr key={reg._id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-white">
                      {reg.teamId?.name}{' '}
                      <span className="font-numeric text-[var(--sp-red)]">
                        [{reg.teamId?.tag}]
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--sp-muted)]">{reg.userId?.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-[var(--sp-muted)]">{reg.eventId?.title}</td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                      {reg.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[var(--sp-red)]">
                    {reg.conflictFlags?.length ? reg.conflictFlags.join(', ') : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => decide(reg._id, 'approved')}
                        className="cursor-pointer rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decide(reg._id, 'waitlist')}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#080607] px-2.5 py-1 text-[10px] font-bold uppercase text-white/80 hover:border-white/35"
                      >
                        Waitlist
                      </button>
                      <button
                        type="button"
                        onClick={() => decide(reg._id, 'rejected')}
                        className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-[var(--sp-red)]"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
