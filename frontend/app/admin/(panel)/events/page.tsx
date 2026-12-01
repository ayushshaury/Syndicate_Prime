'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { TournamentEvent } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';

export default function AdminEventsPage() {
  const [events, setEvents] = useState<TournamentEvent[]>([]);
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
      load();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="sp-eyebrow text-[#ffb020]">01 // Tournament Directory</span>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          MANAGE <span className="text-[var(--sp-red)]">EVENTS</span>
        </h1>
      </div>

      <form onSubmit={handleCreate} className="sp-hud-glass grid gap-4 p-6 md:grid-cols-12">
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event Title *"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white md:col-span-5"
        />
        <input
          required
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white md:col-span-3"
        />
        <input
          type="number"
          min={2}
          value={slots}
          onChange={(e) => setSlots(Number(e.target.value))}
          placeholder="Slots"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 font-numeric text-sm text-white md:col-span-2"
        />
        <input
          value={prizePool}
          onChange={(e) => setPrizePool(e.target.value)}
          placeholder="Prize Pool"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white md:col-span-2"
        />
        <button
          type="submit"
          disabled={creating}
          className="sp-clay-pill px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer md:col-span-12 sm:w-max disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {creating ? 'Creating...' : 'Create Event'}
        </button>
      </form>

      <div className="space-y-4">
        {events.map((ev) => {
          const isDom = ev.slug === 'domination-series-extreme-rules';
          return (
            <div
              key={ev.id || ev.slug}
              className="sp-card sp-bracket-tl flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={ev.status} />
                  {ev.teamsPublished ? (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                      Teams Published
                    </span>
                  ) : (
                    <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                      Teams Private Draft
                    </span>
                  )}
                </div>
                <h2 className="font-heading mt-2 text-2xl text-white">{ev.title}</h2>
                <p className="mt-1 text-xs text-[var(--sp-muted)]">
                  /{ev.slug} · {ev.slots} Slots · {ev.prizePool}
                </p>
              </div>

              {isDom && (
                <Link
                  href="/admin/domination-series"
                  className="sp-clay-pill px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em]"
                >
                  Open Event Control Center
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
