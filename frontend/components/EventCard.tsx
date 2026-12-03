import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Users, ArrowUpRight } from 'lucide-react';
import { TournamentEvent } from '@/lib/types';
import {
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_SLUG,
  getUrgencyFillPercent,
} from '@/lib/dominationSeries';
import { StatusBadge } from './StatusBadge';

export function EventCard({ event }: { event: TournamentEvent }) {
  const filled = event.approvedTeamsCount ?? 0;
  const pct = getUrgencyFillPercent(filled, event.slots || 1);
  const dateStr = new Date(event.startsAt).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="sp-card sp-bracket-tl group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--sp-line)] bg-[#0c0708]">
        <Image
          src={event.bannerUrl || '/images/event-banner-1.jpg'}
          alt={event.title}
          fill
          sizes="(max-width: 768px) 100vw, 420px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080607]/85 via-transparent to-transparent"
        />
        <div className="absolute left-3 top-3">
          <StatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
          {event.mode} · {event.prizePool}
        </p>

        <h3
          className="mt-2 text-lg font-bold uppercase tracking-[0.06em] text-white md:text-xl"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          <Link href={`/events/${event.slug}`} className="transition-colors hover:text-[var(--sp-red)]">
            {event.title}
          </Link>
        </h3>

        {event.subtitle && (
          <p className="mt-2 line-clamp-2 text-sm text-[var(--sp-muted)]">
            {event.subtitle}
          </p>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between text-xs text-[var(--sp-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[var(--sp-red)]" />
              {dateStr}
            </span>
            <span className="font-numeric inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Users className="h-3.5 w-3.5 text-[#ffb020]" />
              {pct}% Filled
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
            <span className="text-[#ffb020]">Slots Filling Fast ({pct}%)</span>
            <span className="text-[#ff4d63]">Registration Closes Soon</span>
          </div>

          <div className="mt-4 flex items-center gap-2">
            {event.status === 'registration_open' ? (
              event.slug === DOMINATION_SERIES_SLUG || event.registrationUrl ? (
                <a
                  href={event.registrationUrl || DOMINATION_REGISTRATION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn-primary w-full !py-2.5 !text-xs"
                >
                  Register Now
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link
                  href={`/events/${event.slug}/register`}
                  className="sp-btn-primary w-full !py-2.5 !text-xs"
                >
                  Register Now
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )
            ) : (
              <Link
                href={`/events/${event.slug}`}
                className="sp-btn-secondary w-full !py-2.5 !text-xs"
              >
                View Event
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
