'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Calendar, MapPin, Trophy, Users } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { TournamentEvent } from '@/lib/types';
import { DOMINATION_REGISTRATION_URL, DOMINATION_SERIES_SLUG } from '@/lib/dominationSeries';
import { StatusBadge } from '@/components/StatusBadge';
import { PageShell } from '@/components/PageShell';

export default function EventDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [event, setEvent] = useState<TournamentEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'rules' | 'teams'>('overview');

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    apiFetch<{ event: TournamentEvent }>(`/events/${slug}`)
      .then((res) => {
        if (res.event) setEvent(res.event);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PageShell>
        <div className="sp-container py-20 text-center text-sm text-[var(--sp-muted)]">
          Loading event...
        </div>
      </PageShell>
    );
  }

  if (!event) {
    return (
      <PageShell>
        <div className="sp-container py-20 text-center text-[var(--sp-muted)]">
          Event not found.
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="pb-20">
        <div className="relative border-b border-[var(--sp-line)] bg-[#080607]">
          <div className="relative h-64 w-full overflow-hidden md:h-80">
            <Image
              src={event.bannerUrl || '/images/event-banner-1.jpg'}
              alt={event.title}
              fill
              className="object-cover opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080607] via-[#080607]/60 to-transparent" />
          </div>

          <div className="sp-container relative -mt-24 pb-10">
            <StatusBadge status={event.status} />
            <h1 className="font-heading mt-3 text-3xl text-[#f3dcdc] md:text-5xl">
              {event.title}
            </h1>
          {event.subtitle && (
            <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)] md:text-base">
              {event.subtitle}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[var(--sp-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[var(--sp-red)]" />
              {new Date(event.startsAt).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-[var(--sp-red)]" />
              {event.prizePool}
            </span>
            <span className="font-numeric inline-flex items-center gap-1.5 text-white">
              <Users className="h-4 w-4 text-[var(--sp-red)]" />
              Slots Filling Fast
            </span>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {event.status === 'registration_open' &&
              (event.slug === DOMINATION_SERIES_SLUG || event.registrationUrl ? (
                <a
                  href={event.registrationUrl || DOMINATION_REGISTRATION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn-primary"
                >
                  Register Now
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link href={`/events/${event.slug}/register`} className="sp-btn-primary">
                  Register Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            <Link href="/leaderboard" className="sp-btn-secondary">
              View Standings
            </Link>
          </div>
        </div>
      </div>

      <div className="sp-container mt-10">
        <div className="flex gap-2 border-b border-[var(--sp-line)]">
          {(['overview', 'rules', 'teams'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`border-b-2 px-5 py-3 text-xs font-bold uppercase tracking-widest cursor-pointer ${
                activeTab === t
                  ? 'border-[var(--sp-red)] text-white'
                  : 'border-transparent text-[var(--sp-muted)] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {activeTab === 'overview' && (
            <div className="grid gap-6 md:grid-cols-3">
              <div className="sp-card p-6 md:col-span-2">
                <h2 className="font-display text-2xl text-white">Format &amp; Maps</h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--sp-muted)]">
                  Mode: <strong className="text-white uppercase">{event.mode}</strong> ({event.squadSize} main players, up to {event.subsAllowed} substitutes).
                </p>
                {event.maps && event.maps.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {event.maps.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1.5 border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="sp-card p-6">
                <h2 className="font-display text-2xl text-white">Scoring</h2>
                <ul className="mt-3 space-y-2 text-sm text-[var(--sp-muted)]">
                  <li className="flex justify-between">
                    <span>1st Place (Booyah)</span>
                    <span className="font-numeric font-bold text-[var(--sp-red)]">12 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>2nd Place</span>
                    <span className="font-numeric font-bold text-white">9 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>3rd Place</span>
                    <span className="font-numeric font-bold text-white">8 pts</span>
                  </li>
                  <li className="flex justify-between border-t border-[var(--sp-line)] pt-2">
                    <span>Per Elimination</span>
                    <span className="font-numeric font-bold text-white">1 pt</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="sp-card p-6">
              <h2 className="font-display text-2xl text-white">Tournament Rules</h2>
              <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--sp-muted)]">
                {event.rules || 'Standard Syndicate Prime competitive ruleset applies.'}
              </pre>
            </div>
          )}

          {activeTab === 'teams' && (
            <div className="sp-card p-6">
              <h2 className="font-display text-2xl text-white">
                Approved Squads
              </h2>
              {event.teams && event.teams.length > 0 ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {event.teams.map((t) => (
                    <Link
                      key={t.id}
                      href={`/teams/${t.slug}`}
                      className="border border-[var(--sp-line)] bg-[var(--sp-black)] p-3.5 hover:border-[var(--sp-red)]"
                    >
                      <span className="font-numeric text-xs font-bold text-[var(--sp-red)]">
                        [{t.tag}]
                      </span>{' '}
                      <span className="font-semibold text-white">{t.name}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--sp-muted)]">
                  Approved squads will appear here as registrations are verified by admins.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
    </PageShell>
  );
}
