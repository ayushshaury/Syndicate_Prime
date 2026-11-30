import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Users, ArrowUpRight } from 'lucide-react';
import { TournamentEvent } from '@/lib/types';
import { StatusBadge } from './StatusBadge';

export function EventCard({ event }: { event: TournamentEvent }) {
  const filled = event.approvedTeamsCount ?? 0;
  const pct = Math.min(100, Math.round((filled / (event.slots || 1)) * 100));
  const dateStr = new Date(event.startsAt).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="sp-card group flex flex-col overflow-hidden">
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)]">
        <Image
          src={event.bannerUrl || '/images/event-banner-1.jpg'}
          alt={event.title}
          fill
          sizes="(max-width: 768px) 100vw, 420px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3">
          <StatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--sp-red)]">
          {event.mode} · {event.prizePool}
        </p>

        <h3 className="font-display mt-2 text-2xl leading-tight text-white">
          <Link href={`/events/${event.slug}`} className="hover:text-[var(--sp-red)]">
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
            <span className="font-numeric inline-flex items-center gap-1.5 font-semibold text-white">
              <Users className="h-3.5 w-3.5 text-[var(--sp-red)]" />
              {filled}/{event.slots} Slots
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-[var(--sp-soft-black)]">
            <div
              className="h-full bg-[var(--sp-red)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-4 flex items-center gap-2">
            {event.status === 'registration_open' ? (
              <Link
                href={`/events/${event.slug}/register`}
                className="sp-btn-primary w-full !py-2.5 !text-xs"
              >
                Register Squad
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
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
