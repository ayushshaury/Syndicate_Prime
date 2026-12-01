'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Flame,
  Layers,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import {
  DOMINATION_QUALIFIERS_ISO,
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
} from '@/lib/dominationSeries';
import { LiveCountdown } from './LiveCountdown';
import { Scroll3DReveal } from './Scroll3D';

export function DominationSeriesBanner() {
  const filled = DOMINATION_SERIES_EVENT.approvedTeamsCount ?? 36;
  const total = DOMINATION_SERIES_EVENT.slots;
  const pct = Math.min(100, Math.round((filled / total) * 100));

  return (
    <Scroll3DReveal className="mt-10">
      <section
        aria-label="Domination Series: Extreme Rules Edition"
        className="sp-hud-glass relative overflow-hidden p-6 md:p-9"
      >
        {/* Background banner wash */}
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <Image
            src={DOMINATION_SERIES_EVENT.bannerUrl}
            alt="Domination Series Extreme Rules banner"
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080607] via-[#080607]/90 to-[#080607]/75" />
        </div>

        {/* Corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l-2 border-t-2 border-[var(--sp-red)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r-2 border-t-2 border-[#ffb020]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#ffb020]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b-2 border-r-2 border-[var(--sp-red)]"
        />

        <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Info */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                <Flame className="h-3.5 w-3.5" />
                FLAGSHIP SERIES // THIS WEEK
              </span>
              <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                FREE ENTRY · 48 SQUADS
              </span>
            </div>

            <h2
              className="mt-4 text-3xl font-extrabold uppercase tracking-[0.06em] text-[#f3dcdc] md:text-4xl"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              DOMINATION SERIES:{' '}
              <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--sp-muted)] md:text-base">
              Official Battle Royale series featuring 4-player full squads, dynamic qualifier
              pools (max 12 teams/pool × 2 matches), 15-pt Booyah &amp; 2 pts per kill Extreme
              Rules, and dedicated series standings.
            </p>

            {/* Countdown */}
            <div className="mt-5">
              <LiveCountdown
                targetDate={DOMINATION_QUALIFIERS_ISO}
                label="Qualifiers Kickoff"
              />
            </div>

            {/* Direct Quick Links into Separate Series Hub Sections */}
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { label: 'Schedule', href: `/events/${DOMINATION_SERIES_SLUG}#schedule`, icon: Calendar },
                { label: 'Extreme Rules', href: `/events/${DOMINATION_SERIES_SLUG}#rules`, icon: ShieldAlert },
                { label: 'Leaderboard', href: `/events/${DOMINATION_SERIES_SLUG}#leaderboard`, icon: BarChart3 },
                { label: 'Qualifier Pools', href: `/events/${DOMINATION_SERIES_SLUG}#pools`, icon: Layers },
              ].map((pill) => {
                const Icon = pill.icon;
                return (
                  <Link
                    key={pill.label}
                    href={pill.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/85 transition-colors hover:border-[var(--sp-red)] hover:text-white"
                  >
                    <Icon className="h-3 w-3 text-[#ffb020]" />
                    {pill.label}
                  </Link>
                );
              })}
            </div>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/events/${DOMINATION_SERIES_SLUG}`}
                className="sp-clay-pill px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]"
              >
                Open Series Hub
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={DOMINATION_REGISTRATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="sp-btn-secondary"
              >
                Register Squad
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Right: Friday Qualifiers & Sunday Finale Cards + Slot Meter */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="sp-card sp-bracket-tl p-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffb020]">
                  <span>STAGE 01 // QUALIFIERS</span>
                  <span>FRI DEC 04 · 7 PM</span>
                </div>
                <p
                  className="mt-1.5 text-base font-bold uppercase tracking-[0.08em] text-white"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  Max 12 Teams / Group · 2 Matches
                </p>
                <p className="mt-1 text-xs text-[var(--sp-muted)]">
                  Bermuda &amp; Purgatory required. Cumulative points qualify 12 squads for further rounds.
                </p>
              </div>

              <div className="sp-card sp-bracket-tl p-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]">
                  <span>STAGE 02 // GRAND FINALS</span>
                  <span>SUN DEC 06 · 7 PM</span>
                </div>
                <p
                  className="mt-1.5 text-base font-bold uppercase tracking-[0.08em] text-white"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  12 Finalists · Live Streamed
                </p>
                <p className="mt-1 text-xs text-[var(--sp-muted)]">
                  Extreme Rules: 15 pts Booyah + 2 pts per kill. End-game screenshot due within 15 min.
                </p>
              </div>
            </div>

            <div className="rounded border border-white/10 bg-[#080607]/85 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                  <Trophy className="h-3.5 w-3.5" />
                  {DOMINATION_SERIES_EVENT.prizePool}
                </span>
                <span className="font-numeric inline-flex items-center gap-1.5 font-bold text-white">
                  <Users className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                  {filled}/{total}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </Scroll3DReveal>
  );
}
