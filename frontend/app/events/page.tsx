'use client';

import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { EventCard } from '@/components/EventCard';
import { apiFetch } from '@/lib/api';
import { SAMPLE_EVENTS } from '@/lib/sampleData';
import { TournamentEvent } from '@/lib/types';

const TABS = [
  { id: 'all', label: 'All Events' },
  { id: 'registration_open', label: 'Registration Open' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export default function EventsPage() {
  const [events, setEvents] = useState<TournamentEvent[]>(SAMPLE_EVENTS);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<{ events: TournamentEvent[]; dbConnected: boolean }>('/events')
      .then((res) => {
        if (res.dbConnected && res.events.length > 0) {
          setEvents(res.events);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = events.filter((ev) => {
    const matchTab = tab === 'all' || ev.status === tab;
    const matchSearch =
      !search.trim() ||
      ev.title.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div className="sp-container py-14">
      <span className="sp-eyebrow">Tournaments</span>
      <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
        Syndicate Events
      </h1>
      <p className="mt-3 max-w-2xl text-sm text-[var(--sp-muted)]">
        Free-to-enter Free Fire tournaments. Filter by status or search for an event below.
      </p>

      <div className="mt-8 flex flex-col gap-4 border-b border-[var(--sp-line)] pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[var(--sp-red)] text-white'
                  : 'border border-[var(--sp-line)] bg-[var(--sp-panel)] text-[var(--sp-muted)] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events..."
            className="w-full border border-[var(--sp-line)] bg-[var(--sp-panel)] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-[var(--sp-muted)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="sp-card mt-10 p-10 text-center text-sm text-[var(--sp-muted)]">
          No events match your current filter.
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
}
