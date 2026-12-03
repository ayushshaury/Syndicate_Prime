'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Calendar,
  Flame,
  Layers,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  DOMINATION_QUALIFIERS_ISO,
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
  getUrgencyFillPercent,
} from '@/lib/dominationSeries';
import { TournamentEvent } from '@/lib/types';
import dynamic from 'next/dynamic';
const HourglassCountdown = dynamic(() => import('./HourglassCountdown'), { ssr: false });
import { Scroll3DReveal } from './Scroll3D';

function getKickoffTimeLeft(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function BannerKickoffCountdown({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState<ReturnType<typeof getKickoffTimeLeft> | null>(null);

  useEffect(() => {
    setTimeLeft(getKickoffTimeLeft(targetDate));
    const id = setInterval(() => {
      setTimeLeft(getKickoffTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const tiles = [
    { label: 'DAYS', value: timeLeft?.days ?? 0, live: false },
    { label: 'HRS', value: timeLeft?.hours ?? 0, live: false },
    { label: 'MIN', value: timeLeft?.minutes ?? 0, live: false },
    { label: 'SEC', value: timeLeft?.seconds ?? 0, live: true },
  ];

  return (
    <div className="inline-flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#e81c36] shadow-[0_0_10px_#e81c36]" />
          <span
            className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#d61830]"
            style={{ fontFamily: 'var(--font-cinema)' }}
          >
            QUALIFIERS KICKOFF · SAT DEC 05
          </span>
        </span>
        <span className="rounded-full border border-[#b80c24]/60 bg-[#2b0409]/90 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#ff4d63]">
          Registration Closes Soon
        </span>
      </div>

      <div className="flex items-start gap-2">
        {tiles.map((tile, idx) => (
          <React.Fragment key={tile.label}>
            <div className="relative flex flex-col items-center">
              <div
                className={`relative flex min-w-[54px] flex-col items-center overflow-hidden rounded border px-2.5 py-2.5 sm:min-w-[62px] ${
                  tile.live
                    ? 'border-[#b80c24]/85 bg-gradient-to-b from-[#2b050b] via-[#120306] to-[#050102] shadow-[0_0_24px_rgba(165,0,24,0.45)]'
                    : 'border-[#610b16]/70 bg-gradient-to-b from-[#170508] via-[#0b0305] to-[#040102] shadow-[inset_0_1px_0_rgba(255,215,210,0.09)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#c9142b]/80 to-transparent"
                />
                <span
                  className={`text-xl font-bold leading-none tabular-nums sm:text-2xl ${
                    tile.live
                      ? 'text-[#e81c36] drop-shadow-[0_0_14px_rgba(232,28,54,0.85)]'
                      : 'text-[#f2eae3]'
                  }`}
                  style={{ fontFamily: 'var(--font-cinema)' }}
                >
                  {String(tile.value).padStart(2, '0')}
                </span>
                <span
                  className={`mt-1.5 text-[9px] font-bold uppercase tracking-[0.22em] ${
                    tile.live ? 'text-[#ff5c72]' : 'text-[#8c7b79]'
                  }`}
                >
                  {tile.label}
                </span>
              </div>
              {tile.live && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 28 14"
                  className="-mt-0.5 h-3 w-7 overflow-visible"
                >
                  <path
                    d="M4 0 Q8 4 9 8 A2.5 2.5 0 1 1 5 8 Q6 4 4 0 Z M18 0 Q21 5 21.5 10.5 A2.2 2.2 0 1 1 17.5 10.5 Q18 5 18 0 Z"
                    fill="#9e0418"
                  />
                </svg>
              )}
            </div>
            {idx < tiles.length - 1 && (
              <span className="mt-3 text-sm font-bold text-[#780e1c]">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export function DominationSeriesBanner() {
  const router = useRouter();
  const [liveEvent, setLiveEvent] = useState<TournamentEvent | null>(null);

  useEffect(() => {
    let active = true;
    const syncEvent = () => {
      apiFetch<{ event?: TournamentEvent }>(`/events/${DOMINATION_SERIES_SLUG}`)
        .then((res) => {
          if (active && res.event) {
            setLiveEvent(res.event);
          }
        })
        .catch(() => {});
    };

    syncEvent();
    const interval = setInterval(syncEvent, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) syncEvent();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, []);

  const currentEvent = liveEvent || DOMINATION_SERIES_EVENT;
  const filled = liveEvent ? (liveEvent.approvedTeamsCount ?? 0) : 0;
  const total = currentEvent.slots || 48;
  const pct = getUrgencyFillPercent(filled, total);
  const seriesHubHref = `/events/${DOMINATION_SERIES_SLUG}`;

  const handleCardClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button, [data-interactive-hourglass]')) return;
    router.push(seriesHubHref);
  };

  return (
    <Scroll3DReveal className="mt-10">
      <section
        aria-label="Domination Series: Extreme Rules Edition"
        onClick={handleCardClick}
        className="sp-hud-glass relative cursor-pointer overflow-hidden p-6 transition-colors hover:border-[var(--sp-red)]/60 md:p-9"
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

        <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Top Info + Digits Row */}
          <div className="lg:col-span-7 lg:col-start-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                <Flame className="h-3.5 w-3.5" />
                DOMINATION SERIES &middot; THIS WEEK
              </span>
              <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                FREE ENTRY · 48 SQUADS
              </span>
              <span className="rounded-full border border-[#b80c24]/60 bg-[#2b0409]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff4d63]">
                REGISTRATION CLOSES SOON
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
              <BannerKickoffCountdown targetDate={DOMINATION_QUALIFIERS_ISO} />
            </div>
          </div>

          {/* Right Panel on Desktop / Stacked Below Digits Row Below 1024px */}
          <div className="h-[320px] w-full lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:h-full lg:min-h-[420px]">
            <HourglassCountdown targetDate={DOMINATION_QUALIFIERS_ISO} standalone />
          </div>

          {/* Left Bottom Stack: Stage 01, Stage 02, Free Entry + Chips + CTAs */}
          <div className="lg:col-span-7 lg:col-start-1">
            {/* Stage 01 -> Stage 02 Progression Squares + Free Entry Bar */}
            <div className="space-y-4">
              <div className="flex flex-col items-stretch gap-2.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-2">
                {/* Stage 01 · Qualifiers Square */}
                <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#ffb020]/35 bg-gradient-to-br from-[#ffb020]/[0.11] via-[#0e0a0b]/95 to-[#070506]/95 p-4 shadow-[0_12px_30px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,176,32,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ffb020]/75 hover:shadow-[0_16px_34px_rgba(0,0,0,0.62),0_0_24px_rgba(255,176,32,0.16)] sm:aspect-square sm:p-3.5 xl:p-5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#ffb020]/80 via-[#ffb020]/30 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="font-display pointer-events-none absolute -bottom-2 right-2.5 text-5xl leading-none text-[#ffb020]/[0.07] transition-transform duration-300 group-hover:scale-105 xl:text-6xl"
                  >
                    01
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[#ffb020]/55"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-1 text-[8px] font-bold uppercase tracking-[0.14em] text-[#ffb020] xl:text-[10px]">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-1.5 py-0.5 xl:gap-1.5 xl:px-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#ffb020]" />
                      STAGE 01
                    </span>
                    <span className="whitespace-nowrap text-[#ffb020]/90">SAT DEC 05</span>
                  </div>

                  <div className="relative z-10 my-2.5 sm:my-auto sm:py-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#ffb020]">
                      Qualifiers
                    </span>
                    <p
                      className="mt-1 text-sm font-bold uppercase leading-snug tracking-[0.06em] text-white xl:text-base"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      Max 12 Teams / Group · 2 Matches
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--sp-muted)] xl:text-xs">
                      Bermuda &amp; Purgatory required. Cumulative points qualify 12 squads for further rounds.
                    </p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/75 xl:text-[10px]">
                    <span className="text-[#ffb020]">12 / Pool</span>
                    <span>Top 12 Advance</span>
                  </div>
                </div>

                {/* Directional Progression Arrow: Qualifiers -> Grand Finals */}
                <div
                  aria-hidden="true"
                  className="flex flex-row items-center justify-center gap-2 py-0.5 sm:flex-col sm:gap-1.5 sm:px-0.5"
                >
                  <div className="flex items-center">
                    <span className="hidden h-[2px] w-3 bg-gradient-to-r from-[#ffb020]/20 to-[#ffb020]/80 sm:block xl:w-4" />
                    <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#12090b] shadow-[0_0_20px_rgba(255,40,70,0.22),inset_0_1px_1px_rgba(255,255,255,0.16)]">
                      <span className="absolute inset-0 rounded-full bg-gradient-to-r from-[#ffb020]/20 to-[var(--sp-red)]/25" />
                      <ArrowRight className="relative z-10 hidden h-4 w-4 text-white sm:block" />
                      <ArrowDown className="relative z-10 h-4 w-4 text-white sm:hidden" />
                    </div>
                    <span className="hidden h-[2px] w-3 bg-gradient-to-r from-[var(--sp-red)]/80 to-[var(--sp-red)]/20 sm:block xl:w-4" />
                  </div>
                  <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/60 sm:text-center">
                    Top 12
                  </span>
                </div>

                {/* Stage 02 · Grand Finals Square */}
                <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--sp-red)]/40 bg-gradient-to-br from-[var(--sp-red)]/[0.13] via-[#10080a]/95 to-[#070506]/95 p-4 shadow-[0_12px_30px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,40,70,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--sp-red)]/85 hover:shadow-[0_16px_34px_rgba(0,0,0,0.62),0_0_26px_rgba(255,40,70,0.2)] sm:aspect-square sm:p-3.5 xl:p-5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[var(--sp-red)] via-[var(--sp-red)]/40 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="font-display pointer-events-none absolute -bottom-2 right-2.5 text-5xl leading-none text-[var(--sp-red)]/[0.08] transition-transform duration-300 group-hover:scale-105 xl:text-6xl"
                  >
                    02
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[var(--sp-red)]/65"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-1 text-[8px] font-bold uppercase tracking-[0.14em] text-[var(--sp-red)] xl:text-[10px]">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sp-red)]/45 bg-[var(--sp-red)]/15 px-1.5 py-0.5 xl:gap-1.5 xl:px-2">
                      <span className="sp-live-dot" />
                      STAGE 02
                    </span>
                    <span className="whitespace-nowrap text-[var(--sp-red)]/95">SUN DEC 06</span>
                  </div>

                  <div className="relative z-10 my-2.5 sm:my-auto sm:py-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[var(--sp-red)]">
                      Grand Finals
                    </span>
                    <p
                      className="mt-1 text-sm font-bold uppercase leading-snug tracking-[0.06em] text-white xl:text-base"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      12 Finalists · Live Streamed
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--sp-muted)] xl:text-xs">
                      Extreme Rules: 15 pts Booyah + 2 pts per kill. End-game screenshot due within 15 min.
                    </p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white/75 xl:text-[10px]">
                    <span className="text-[var(--sp-red)]">15 Pt Booyah</span>
                    <span>2 Pt / Kill</span>
                  </div>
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
                    {pct}% Filled
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
                  <span className="inline-flex items-center gap-1.5 text-[#ffb020]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ffb020]" />
                    Slots Filling Fast
                  </span>
                  <span className="text-[#ff4d63]">Registration Closes Soon</span>
                </div>
              </div>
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
                Register Now
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </Scroll3DReveal>
  );
}
