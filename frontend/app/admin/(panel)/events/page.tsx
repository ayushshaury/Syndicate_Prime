'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { TournamentEvent } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';

export default function AdminEventsPage() {
  const [events, setEvents] = useState<TournamentEvent[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [prizePool, setPrizePool] = useState('Free to Enter');
  const [slots, setSlots] = useState(48);
  const [creating, setCreating] = useState(false);

  const load = () => {
    apiFetch<{ events: TournamentEvent[] }>('/admin/events')
      .then((res) => setEvents(res.events || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiFetch('/admin/events', {
        method: 'POST',
        body: JSON.stringify({
          title,
          startsAt,
          prizePool,
          slots: Number(slots),
          status: 'registration_open',
        }),
      });
      setTitle('');
      setShowCreate(false);
      load();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">01 // Tournament Directory</span>
          <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
            EVENTS <span className="text-[var(--sp-red)]">MANAGEMENT</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="sp-clay-pill cursor-pointer px-4 py-2 text-[11px] font-bold uppercase tracking-wider"
        >
          <Plus className="h-3.5 w-3.5" />
          {showCreate ? 'Cancel' : 'Create Event'}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="sp-hud-glass grid gap-4 p-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event Title"
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Start Date *</label>
            <input
              required
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Slots</label>
            <input
              type="number"
              min={2}
              value={slots}
              onChange={(e) => setSlots(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Prize Pool</label>
            <input
              value={prizePool}
              onChange={(e) => setPrizePool(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
            />
          </div>
          <div className="flex justify-end md:col-span-12">
            <button
              type="submit"
              disabled={creating}
              className="sp-clay-pill cursor-pointer px-5 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Publish Event'}
            </button>
          </div>
        </form>
      )}

      <div className="sp-card !transform-none overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-[#080607]/85 text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
              <th className="px-5 py-3.5">Tournament</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Slots</th>
              <th className="px-5 py-3.5">Public Teams</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {events.map((ev) => {
              const isDom = ev.slug === 'domination-series-extreme-rules';
              return (
                <tr key={ev.id || ev.slug} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-white">{ev.title}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--sp-muted)]">
                      /{ev.slug} · {ev.prizePool}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={ev.status} />
                  </td>
                  <td className="px-5 py-4 font-numeric text-white">{ev.slots}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        ev.teamsPublished
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/[0.06] text-[#ffb020]'
                      }`}
                    >
                      {ev.teamsPublished ? 'Published' : 'Private Draft'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {isDom ? (
                      <Link
                        href="/admin/domination-series"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[var(--sp-red)]"
                      >
                        Control Center
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <Link
                        href={`/events/${ev.slug}`}
                        target="_blank"
                        className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
                      >
                        View Page &rarr;
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
