'use client';

import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { EventCard } from '@/components/EventCard';
import { DominationSeriesBanner } from '@/components/DominationSeriesBanner';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { DOMINATION_SERIES_SLUG } from '@/lib/dominationSeries';
import { TournamentEvent } from '@/lib/types';

const MOCK_EVENT_SLUGS = new Set([
  'crimson-clash-invitational',
  'syndicate-prime-showdown-s1',
  'nightfall-scrim-series-04',
]);

const TABS = [
  { id: 'all', label: 'All Events' },
  { id: 'registration_open', label: 'Registration Open' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export default function EventsPage() {
  const [events, setEvents] = useState<TournamentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<{ events: TournamentEvent[]; dbConnected: boolean }>('/events')
      .then((res) => {
        if (res.dbConnected) {
          const cleanEvents = (res.events || []).filter(
            (ev) => !MOCK_EVENT_SLUGS.has(ev.slug) && ev.slug !== DOMINATION_SERIES_SLUG
          );
          setEvents(cleanEvents);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter((ev) => {
    const matchTab = tab === 'all' || ev.status === tab;
    const matchSearch =
      !search.trim() ||
      ev.title.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <span className="sp-eyebrow text-[#ffb020]">Tournaments</span>
          <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
            SYNDICATE <span className="text-[var(--sp-red)]">EVENTS</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--sp-muted)]">
            Free-to-enter Free Fire tournaments. Filter by status or search for an event below.
          </p>
        </Scroll3DReveal>

        {/* Dedicated Flagship Section: Domination Series: Extreme Rules Edition */}
        <DominationSeriesBanner />

        <div className="mt-12 flex flex-col gap-4 border-b border-[var(--sp-line)] pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                  tab === t.id
                    ? 'sp-clay-pill'
                    : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full rounded-full border border-[var(--sp-red)]/30 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="sp-hud-glass mt-10 p-10 text-center text-sm text-[var(--sp-muted)]">
            {loading
              ? 'Loading events...'
              : events.length === 0
                ? 'No additional events published yet.'
                : 'No events match your current filter.'}
          </div>
        ) : (
          <Scroll3DGrid className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ev) => (
              <Tilt3DCard key={ev.id} className="h-full">
                <EventCard event={ev} />
              </Tilt3DCard>
            ))}
          </Scroll3DGrid>
        )}
      </div>
    </PageShell>
  );
}
