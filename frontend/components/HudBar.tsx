'use client';

import React, { forwardRef, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { DOMINATION_FINALE_ISO } from '@/lib/dominationSeries';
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
  const rawId = useId().replace(/:/g, '');
  const slashId = `spHudSlash-${rawId}`;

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
      <div className="relative inline-block overflow-visible">
        {/* Deep Crimson Horror Aura Behind Digits */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 top-3 h-12 rounded-full bg-[#7a0010]/25 blur-xl"
        />

        <p
          className="relative z-10 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-[#dfd1cf]"
          style={{ fontFamily: 'var(--font-stratum)' }}
        >
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-[#e0102c] shadow-[0_0_8px_rgba(255,40,70,0.9)]"
          />
          GRAND FINALS KICKOFF
        </p>

        {/* Fractured Stratum 2 Countdown Numerals + Viscous Blood Spill SVG */}
        <div className="relative mt-2 inline-flex items-center overflow-visible">
          {units.map((u, idx) => (
            <React.Fragment key={u.label}>
              <div className="relative z-10 flex min-w-[44px] flex-col items-center px-1 first:pl-0 last:pr-0">
                <span
                  className={`relative bg-clip-text text-[28px] font-bold leading-none tracking-[0.04em] text-transparent tabular-nums md:text-[32px] ${
                    u.live
                      ? 'bg-gradient-to-b from-[#ff2a48] via-[#b8071e] to-[#5e000c] drop-shadow-[0_3px_14px_rgba(190,0,28,0.65)]'
                      : 'bg-gradient-to-b from-[#f7efea] via-[#d7c7c2] to-[#7c6664] drop-shadow-[0_4px_12px_rgba(0,0,0,0.98)]'
                  }`}
                  style={{ fontFamily: 'var(--font-stratum)' }}
                >
                  {String(u.value).padStart(2, '0')}
                </span>
                <span
                  className={`relative z-20 mt-1.5 text-[10px] font-bold uppercase tracking-[0.22em] ${
                    u.live ? 'text-[#ffb020]' : 'text-[#9c8c8e]'
                  }`}
                  style={{ fontFamily: 'var(--font-stratum)' }}
                >
                  {u.label}
                </span>
              </div>
              {idx < units.length - 1 && (
                <span
                  aria-hidden="true"
                  className="relative z-10 mx-2 h-8 w-px bg-gradient-to-b from-transparent via-[#a8081e]/45 to-transparent"
                />
              )}
            </React.Fragment>
          ))}

          {/* Diagonal Blood-Stained Fracture Slash Across Numerals */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 36"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -inset-x-1 top-0 z-20 h-9 w-[calc(100%+8px)] overflow-visible"
          >
            <defs>
              <linearGradient id={slashId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9e0418" stopOpacity="0.25" />
                <stop offset="35%" stopColor="#ff1e3c" stopOpacity="0.95" />
                <stop offset="72%" stopColor="#9e0418" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#5c000b" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            <path
              d="M4 22 L62 17 L88 20 L146 13 L188 16 L256 9"
              fill="none"
              stroke="#070102"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path
              d="M4 22 L62 17 L88 20 L146 13 L188 16 L256 9"
              fill="none"
              stroke={`url(#${slashId})`}
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Blood-Stained Fracture Bar */}
        <div
          aria-hidden="true"
          className="relative z-10 mt-3 h-[1.5px] w-full bg-gradient-to-r from-[#ff2846]/90 via-[#8a0314]/70 to-transparent shadow-[0_0_10px_rgba(255,40,70,0.45)]"
        />

        <p className="relative z-10 mt-1.5 text-[11px] leading-snug text-[var(--sp-muted)]">
          Sunday Grand Finals &middot; Today 7:00 PM
        </p>
      </div>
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
            <CompactHudCountdown targetIso={DOMINATION_FINALE_ISO} />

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
