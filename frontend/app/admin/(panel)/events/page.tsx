'use client';

import React, { useEffect, useState } from 'react';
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
    <div>
      <span className="sp-eyebrow">Management</span>
      <h1 className="font-display mt-2 text-4xl text-white">Events</h1>

      <form onSubmit={handleCreate} className="sp-card mt-8 grid gap-4 p-6 md:grid-cols-4">
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event Title *"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white md:col-span-2"
        />
        <input
          required
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white"
        />
        <input
          type="number"
          min={2}
          value={slots}
          onChange={(e) => setSlots(Number(e.target.value))}
          placeholder="Slots"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white"
        />
        <input
          value={prizePool}
          onChange={(e) => setPrizePool(e.target.value)}
          placeholder="Prize Pool"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white md:col-span-3"
        />
        <button type="submit" disabled={creating} className="sp-btn-primary !py-2">
          {creating ? 'Creating...' : 'Create Event'}
        </button>
      </form>

      <div className="mt-8 space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id || ev.slug}
            className="sp-card flex flex-wrap items-center justify-between gap-4 p-5"
          >
            <div>
              <h2 className="font-display text-2xl text-white">{ev.title}</h2>
              <p className="text-xs text-[var(--sp-muted)]">
                /{ev.slug} · {ev.slots} Slots · {ev.prizePool}
              </p>
            </div>
            <StatusBadge status={ev.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
