'use client';

import React, { forwardRef, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { DOMINATION_QUALIFIERS_ISO } from '@/lib/dominationSeries';
import { HERO_CONFIG } from '@/lib/heroConfig';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(targetIso: string): TimeLeft {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function CompactHudCountdown({ targetIso }: { targetIso: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    setTimeLeft(getTimeLeft(targetIso));
    const id = setInterval(() => {
      setTimeLeft(getTimeLeft(targetIso));
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const units = [
    { label: 'DAYS', value: timeLeft?.days ?? 0, live: false },
    { label: 'HRS', value: timeLeft?.hours ?? 0, live: false },
    { label: 'MIN', value: timeLeft?.minutes ?? 0, live: false },
    { label: 'SEC', value: timeLeft?.seconds ?? 0, live: true },
  ];

  return (
    <div className="col-span-2 sm:col-span-1">
      <p
        className="text-[10px] font-bold uppercase tracking-[0.26em] text-white/70"
        style={{ fontFamily: 'var(--font-body)' }}
      >
        QUALIFIERS KICKOFF
      </p>

      <div className="mt-1.5 inline-flex items-center">
        {units.map((u, idx) => (
          <React.Fragment key={u.label}>
            <div className="flex min-w-[40px] flex-col items-center px-1.5 first:pl-0">
              <span
                className={`text-2xl font-extrabold leading-none tabular-nums md:text-[26px] ${
                  u.live
                    ? 'text-[var(--sp-red)] drop-shadow-[0_0_12px_rgba(255,40,70,0.75)]'
                    : 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.18)]'
                }`}
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {String(u.value).padStart(2, '0')}
              </span>
              <span
                className={`mt-1 text-[9px] font-bold uppercase tracking-[0.2em] ${
                  u.live ? 'text-[#ffb020]' : 'text-[var(--sp-muted)]'
                }`}
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {u.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span
                aria-hidden="true"
                className="mx-1 h-7 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent"
              />
            )}
          </React.Fragment>
        ))}
      </div>

      <div
        aria-hidden="true"
        className="mt-1.5 h-px w-full max-w-[190px] bg-gradient-to-r from-[var(--sp-red)]/65 via-[#ffb020]/35 to-transparent"
      />

      <p className="mt-1 text-[11px] leading-snug text-[var(--sp-muted)]">
        Friday Qualifiers &middot; Dec 4
      </p>
    </div>
  );
}

export const HudBar = forwardRef<HTMLDivElement, { onScrollNext?: () => void }>(
  function HudBar({ onScrollNext }, ref) {
    const { community } = HERO_CONFIG.hud;

    return (
      <div
        ref={ref}
        className="relative z-30 mx-auto w-full max-w-[1440px] px-4 pb-5 md:px-10 lg:pl-20 lg:pr-10"
      >
        <div className="sp-hud-glass relative px-3.5 py-3 md:px-7 md:py-5">
          {/* Small HUD corner brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l border-t border-[var(--sp-red)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r border-t border-[var(--sp-red)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-[var(--sp-red)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[var(--sp-red)]"
          />

          <div className="grid grid-cols-2 items-center gap-3.5 md:grid-cols-2 lg:flex lg:justify-between lg:gap-6">
            {/* 1. Radar / Globe Icon + DOMINATION SERIES Redirect */}
            <Link
              href="/events/domination-series-extreme-rules"
              className="group col-span-2 flex items-center gap-3 transition-opacity hover:opacity-95 sm:col-span-1 sm:gap-4"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center sm:h-14 sm:w-14">
                <span className="sp-spin-slow absolute inset-0 rounded-full border border-dashed border-[var(--sp-red)]/70" />
                <span className="sp-spin-slow-reverse absolute inset-1.5 rounded-full border border-[var(--sp-amber)]/45" />
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 text-[var(--sp-red)] drop-shadow-[0_0_8px_rgba(255,40,70,0.85)]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <circle cx="12" cy="12" r="9" />
                  <ellipse cx="12" cy="12" rx="4" ry="9" />
                  <path d="M3 12h18" />
                </svg>
              </div>

              {/* 2. DOMINATION SERIES */}
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.26em] text-white/70"
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  UPCOMING SERIES
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span
                    className="text-xl font-extrabold text-[var(--sp-red)] drop-shadow-[0_0_12px_rgba(255,40,70,0.65)] md:text-2xl"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    DOMINATION
                  </span>
                  <span
                    className="text-xs font-bold uppercase tracking-[0.2em] text-white"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    SERIES
                  </span>
                </div>
                <p className="mt-0.5 max-w-[205px] text-[11px] leading-snug text-[var(--sp-muted)]">
                  Extreme Rules Edition &middot; Click to view series.
                </p>
              </div>
            </Link>

            <div className="hidden h-12 w-[1px] bg-white/10 lg:block" />

            {/* 3. DOMINATION SERIES COUNTDOWN */}
            <CompactHudCountdown targetIso={DOMINATION_QUALIFIERS_ISO} />

            <div className="hidden h-12 w-[1px] bg-white/10 lg:block" />

            {/* 4. GLOBAL COMMUNITY + Overlapping Avatar Cluster */}
            <div className="flex items-center gap-4">
              <div className="flex -space-x-2.5">
                {community.avatars.map((tag, i) => (
                  <span
                    key={tag}
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#080607] bg-gradient-to-br from-[#2a1216] to-[#12090b] text-[10px] font-bold text-white shadow-[0_0_10px_rgba(255,40,70,0.35)] ring-1 ring-[var(--sp-red)]/55"
                    style={{
                      fontFamily: 'var(--font-heading)',
                      zIndex: 10 - i,
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.26em] text-[var(--sp-amber)]"
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {community.label}
                </p>
                <p className="mt-1 max-w-[210px] text-[11px] leading-snug text-[var(--sp-muted)]">
                  {community.description}
                </p>
              </div>
            </div>

            {/* 5. Far Right: Circular Glowing Arrow Button with Animated Ring */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onScrollNext}
                aria-label="Scroll to next section"
                className="group relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full"
              >
                <span className="sp-spin-slow absolute inset-0 rounded-full border border-dashed border-[var(--sp-red)]/80" />
                <span className="sp-clay-pill flex h-9 w-9 items-center justify-center rounded-full">
                  <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
