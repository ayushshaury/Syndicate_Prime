'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calendar, Clock, Crown, Flame, ShieldAlert, Skull, Sparkles, Trophy, Users } from 'lucide-react';
import { PoolLeaderboardView, TopPlayerEntry } from '@/components/PoolLeaderboardView';
import { GrandFinalsLeaderboard } from '@/components/GrandFinalsLeaderboard';
import { LockedLeaderboardView } from '@/components/LockedLeaderboardView';
import { LockedPollView } from '@/components/LockedPollView';
import { LockedTeamsView } from '@/components/LockedTeamsView';
import { PollCard } from '@/components/PollCard';
import { apiFetch } from '@/lib/api';
import {
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
  getUrgencyFillPercent,
} from '@/lib/dominationSeries';
import { LeaderboardRow, Poll, PoolLeaderboard, Team, TournamentEvent } from '@/lib/types';
import { Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

const MOCK_EVENT_SLUGS = new Set([
  'crimson-clash-invitational',
  'syndicate-prime-showdown-s1',
  'nightfall-scrim-series-04',
]);

export function HomeLiveContent() {
  const router = useRouter();
  const [featuredEvent, setFeaturedEvent] = useState<TournamentEvent>(DOMINATION_SERIES_EVENT);
  const [dbSynced, setDbSynced] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [poolLeaderboards, setPoolLeaderboards] = useState<PoolLeaderboard[]>([]);
  const [topPlayers, setTopPlayers] = useState<TopPlayerEntry[]>([]);
  const [lbStage, setLbStage] = useState<'day-1' | 'day-2'>('day-2');
  const [leaderboardPublished, setLeaderboardPublished] = useState(false);
  const [publishedTeams, setPublishedTeams] = useState<Team[]>([]);
  const [publishedPolls, setPublishedPolls] = useState<Poll[]>([]);
  const [pollsPublished, setPollsPublished] = useState(false);
  const [liveEventTitle, setLiveEventTitle] = useState('');
  const [countdownText, setCountdownText] = useState('');

  useEffect(() => {
    const updateTimer = () => {
      const cycleMs = 7 * 24 * 60 * 60 * 1000;
      const diff = cycleMs - (Date.now() % cycleMs);
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setCountdownText(
        `${String(d).padStart(2, '0')}D : ${String(h).padStart(2, '0')}H : ${String(m).padStart(2, '0')}M : ${String(s).padStart(2, '0')}S`
      );
    };
    updateTimer();
    const timerId = setInterval(updateTimer, 1000);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    let active = true;
    const syncLive = () => {
      Promise.allSettled([
        apiFetch<{ event?: TournamentEvent; dbConnected?: boolean }>(
          `/events/${DOMINATION_SERIES_SLUG}`
        ).then((res) => {
          if (active && res.event) {
            setDbSynced(true);
            setFeaturedEvent(res.event);
          }
        }),
        apiFetch<{
          event: { title: string; slug?: string; leaderboardPublished?: boolean } | null;
          leaderboardPublished?: boolean;
          rows?: LeaderboardRow[];
          poolLeaderboards?: PoolLeaderboard[];
          topPlayers?: TopPlayerEntry[];
          dbConnected: boolean;
        }>(`/leaderboard?eventSlug=${DOMINATION_SERIES_SLUG}&scope=${lbStage}`).then((res) => {
          if (
            active &&
            res.dbConnected &&
            res.event &&
            !MOCK_EVENT_SLUGS.has(res.event.slug || '')
          ) {
            setLiveEventTitle(res.event.title);
            const published = Boolean(
              res.leaderboardPublished ?? res.event.leaderboardPublished
            );
            setLeaderboardPublished(published);
            setLeaderboard(published ? res.rows || [] : []);
            setPoolLeaderboards(published ? res.poolLeaderboards || [] : []);
            setTopPlayers(published ? res.topPlayers || [] : []);
          }
        }),
        apiFetch<{ teams?: Team[]; dbConnected?: boolean }>('/teams').then((res) => {
          if (active && res.dbConnected) {
            setPublishedTeams(res.teams || []);
          }
        }),
        apiFetch<{ polls?: Poll[]; pollsPublished?: boolean; dbConnected?: boolean }>(
          '/polls'
        ).then((res) => {
          if (active && res.dbConnected) {
            const published = Boolean(res.pollsPublished);
            setPollsPublished(published);
            setPublishedPolls(published ? res.polls || [] : []);
          }
        }),
      ]);
    };

    syncLive();
    const interval = setInterval(syncLive, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) syncLive();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, [lbStage]);

  const filledSlots = dbSynced ? (featuredEvent.approvedTeamsCount ?? 0) : 0;
  const totalSlots = featuredEvent.slots || 48;
  const slotPct = getUrgencyFillPercent(filledSlots, totalSlots);
  const seriesHref = `/events/${DOMINATION_SERIES_SLUG}`;

  const handleFeaturedClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    router.push(seriesHref);
  };

  return (
    <>
      {/* 2. Live / Next Event Strip */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-4">
        <div className="sp-container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="sp-live-dot" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              {liveEventTitle ? `Live Now: ${liveEventTitle}` : `Featured: ${featuredEvent.title}`}
            </span>
          </div>
          <Link
            href="/leaderboard"
            className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--sp-red)] hover:underline"
          >
            View Live Standings &rarr;
          </Link>
        </div>
      </section>

      {/* 3. Featured Event Spotlight (Dark) */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-black)] py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow">Tournaments</span>
                <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                  Featured Event
                </h2>
              </div>
              <Link href="/events" className="sp-btn-secondary !py-2.5 !px-4 !text-xs">
                Event Hub
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Scroll3DReveal>

          <Scroll3DReveal delay={0.08} className="mt-10">
            <Tilt3DCard>
              <article
                role="link"
                tabIndex={0}
                onClick={handleFeaturedClick}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    router.push(seriesHref);
                  }
                }}
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-[var(--sp-red)]/35 bg-[#090608] shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--sp-red)]/85 hover:shadow-[0_30px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(255,40,70,0.22)]"
              >
                {/* Full-bleed atmospheric backdrop + radial crimson aura */}
                <div className="pointer-events-none absolute inset-0">
                  <Image
                    src={featuredEvent.bannerUrl || '/images/event-banner-1.jpg'}
                    alt={featuredEvent.title}
                    fill
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="object-cover object-left opacity-55 transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#090608]/35 via-[#090608]/88 to-[#090608]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090608] via-transparent to-[#090608]/65" />
                  <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[var(--sp-red)]/15 blur-3xl transition-opacity duration-500 group-hover:bg-[var(--sp-red)]/25" />
                </div>

                {/* Top Accent Line + HUD Corner Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-[var(--sp-red)] via-[#ffb020] to-transparent opacity-80"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-3 z-20 h-3.5 w-3.5 border-l-2 border-t-2 border-[var(--sp-red)]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-3 z-20 h-3.5 w-3.5 border-r-2 border-t-2 border-[#ffb020]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 z-20 h-3.5 w-3.5 border-b-2 border-l-2 border-[#ffb020]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-3 z-20 h-3.5 w-3.5 border-b-2 border-r-2 border-[var(--sp-red)]"
                />

                <div className="relative z-10 grid items-stretch lg:grid-cols-12">
                  {/* Left Visual Stage Card */}
                  <div className="flex flex-col justify-between p-6 md:p-8 lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b80c24]/75 bg-[#240409]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff4d63] shadow-[0_0_18px_rgba(180,0,24,0.38)] backdrop-blur-md">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2846]" />
                        REGISTRATION CLOSES SOON
                      </span>
                      <span className="rounded-full border border-white/20 bg-[#090608]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-md">
                        FREE ENTRY
                      </span>
                    </div>

                    {/* Horror Kickoff Floating HUD */}
                    <div className="relative mt-24 overflow-hidden rounded-xl border border-[#780e1c]/75 bg-gradient-to-b from-[#170508]/95 via-[#0b0305]/95 to-[#050102]/95 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.85),0_0_26px_rgba(140,0,20,0.32)] backdrop-blur-md lg:mt-0">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#c9142b] to-transparent"
                      />
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                        <span
                          className="inline-flex items-center gap-1.5 text-[#d61830]"
                          style={{ fontFamily: 'var(--font-cinema)' }}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          NEXT SERIES COUNTDOWN
                        </span>
                        <span className="text-[#8c7b79]">COMING SOON</span>
                      </div>
                      <p
                        className="mt-2.5 text-lg font-bold tracking-[0.14em] text-[#f2eae3] drop-shadow-[0_0_14px_rgba(232,28,54,0.4)] sm:text-xl"
                        style={{ fontFamily: 'var(--font-cinema)' }}
                      >
                        {countdownText || '00D : 00H : 00M : 00S'}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-[#5e0b16]/50 pt-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9e8e8c]">
                        <span>Syndicate Prime Arena</span>
                        <span className="text-[#ff3352]">Soon, New Series Will Come</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Content & Interactive Controls */}
                  <div className="flex flex-col justify-between border-t border-white/10 bg-[#090608]/65 p-6 backdrop-blur-md md:p-8 lg:col-span-7 lg:border-l lg:border-t-0">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                            <Flame className="h-3.5 w-3.5" />
                            FLAGSHIP SERIES
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/90">
                            <ShieldAlert className="h-3.5 w-3.5 text-[#ffb020]" />
                            2 PTS / KILL &middot; EXTREME RULES
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/50 transition-colors group-hover:text-[var(--sp-red)]">
                          <Sparkles className="h-3 w-3" />
                          Click Card to Open
                        </span>
                      </div>

                      <h3 className="font-heading mt-4 text-2xl uppercase tracking-[0.04em] text-[#f3dcdc] transition-colors group-hover:text-white md:text-4xl">
                        DOMINATION SERIES:{' '}
                        <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
                      </h3>

                      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--sp-muted)]">
                        {featuredEvent.subtitle}
                      </p>

                      {/* Schedule & Format Tiles */}
                      <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-[#ffb020]/30 bg-[#ffb020]/[0.07] p-3.5 transition-colors group-hover:border-[#ffb020]/50">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                            Stage 01 &middot; Qualifiers
                          </p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#ffb020]" />
                            Sat Dec 05
                          </p>
                        </div>
                        <div className="rounded-xl border border-[var(--sp-red)]/35 bg-[var(--sp-red)]/[0.08] p-3.5 transition-colors group-hover:border-[var(--sp-red)]/60">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                            Stage 02 &middot; Finals
                          </p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white">
                            <Trophy className="h-3.5 w-3.5 shrink-0 text-[var(--sp-red)]" />
                            Sun Dec 06
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-white/[0.03] p-3.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">
                            Scoring Format
                          </p>
                          <p className="mt-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white">
                            15 Booyah &middot; 2 / Kill
                          </p>
                        </div>
                      </div>

                      {/* Slot Capacity Progress */}
                      <div className="mt-5 rounded-xl border border-white/10 bg-[#080607]/90 px-4 py-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                            <Trophy className="h-3.5 w-3.5" />
                            {featuredEvent.prizePool}
                          </span>
                          <span className="font-numeric inline-flex items-center gap-1.5 font-bold text-white">
                            <Users className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                            {slotPct}% Filled
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--sp-red)] via-[#ff5e3a] to-[#ffb020] shadow-[0_0_12px_rgba(255,40,70,0.6)] transition-all duration-500"
                            style={{ width: `${slotPct}%` }}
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

                    {/* Clicky Action Buttons */}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <Link
                        href={seriesHref}
                        className="sp-clay-pill px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em]"
                      >
                        Open Series Hub
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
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
              </article>
            </Tilt3DCard>
          </Scroll3DReveal>
        </div>
      </section>

      {/* 4. Leaderboard Preview with Top-3 Podium (Dark Cyber-HUD Section) */}
      <section className="border-b border-[var(--sp-line)] bg-[#0c0708] py-20 text-white">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[var(--sp-red)]">Standings</span>
                <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                  Live Leaderboard
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                  15 placement points for Booyah, 2 points per elimination. Top 4 teams from each
                  of the 3 pools qualify for Grand Finals.
                </p>
              </div>
              <Link
                href="/leaderboard"
                className="sp-btn-primary !py-2.5 !px-5 !text-xs"
              >
                Full Scoreboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setLbStage('day-2')}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                  lbStage === 'day-2'
                    ? 'sp-clay-pill'
                    : 'border border-[#780e1c]/60 bg-[#120407] text-white/85 hover:border-[var(--sp-red)] hover:text-white'
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                Grand Finals
              </button>
              <button
                type="button"
                onClick={() => setLbStage('day-1')}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                  lbStage === 'day-1'
                    ? 'sp-clay-pill'
                    : 'border border-white/15 bg-[#0a0406] text-[var(--sp-muted)] hover:border-[var(--sp-red)]/60 hover:text-white'
                }`}
              >
                <Skull className="h-3.5 w-3.5" />
                Qualifiers &middot; Pool A / B / C
              </button>
            </div>
          </Scroll3DReveal>

          {!leaderboardPublished ? (
            <div className="mt-10">
              <LockedLeaderboardView compact />
            </div>
          ) : lbStage === 'day-2' ? (
            leaderboard.length === 0 ? (
              <div className="mt-10">
                <LockedLeaderboardView
                  compact
                  eyebrow="Grand Finals · Tonight 7:00 PM"
                  leadText="ONLY 12"
                  fracturedWord="SURVIVED."
                  bleedingLine="The Throne Is Sealed In Blood."
                  tagline={
                    <>
                      12 finalists enter tonight&apos;s{' '}
                      <span className="font-semibold not-italic text-[#c9142b] drop-shadow-[0_0_12px_rgba(180,0,24,0.65)]">
                        bloodbath
                      </span>
                      . Live Grand Finals standings unlock{' '}
                      <span className="font-semibold text-[#ede4dc]">
                        when the first drop turns red.
                      </span>
                    </>
                  }
                />
              </div>
            ) : (
              <div className="mt-10">
                <GrandFinalsLeaderboard
                  rows={leaderboard}
                  topPlayers={topPlayers}
                  compact
                />
              </div>
            )
          ) : (
            <div className="mt-10">
              <PoolLeaderboardView
                poolLeaderboards={poolLeaderboards}
                rows={leaderboard}
                topPlayers={topPlayers}
                compact
              />
            </div>
          )}
        </div>
      </section>

      {/* 5. Approved Teams + Community Poll (Dark) */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-20">
        <div className="sp-container grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Scroll3DReveal>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="sp-eyebrow">Squads</span>
                  <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                    Approved Teams
                  </h2>
                </div>
                {publishedTeams.length > 0 && (
                  <Link
                    href="/teams"
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020] hover:text-white"
                  >
                    View All ({publishedTeams.length})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </Scroll3DReveal>
            <Scroll3DReveal delay={0.08} className="mt-8">
              {publishedTeams.length > 0 ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {publishedTeams.slice(0, 6).map((team) => (
                    <Link
                      key={team.id}
                      href={`/teams/${team.slug}`}
                      className="sp-card sp-bracket-tl flex items-center justify-between p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-10 w-12 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-sm font-bold text-[var(--sp-red)]">
                          {team.tag}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{team.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#ffb020]">
                            <Crown className="h-3 w-3 shrink-0" />
                            <span>{team.leaderName || team.region || 'Verified Squad'}</span>
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-muted)]" />
                    </Link>
                  ))}
                </div>
              ) : (
                <LockedTeamsView compact />
              )}
            </Scroll3DReveal>
          </div>

          <Scroll3DReveal delay={0.1} className="lg:col-span-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="sp-eyebrow">Polls</span>
                <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                  Active Poll
                </h2>
              </div>
              {pollsPublished && publishedPolls.length > 0 && (
                <Link
                  href="/polls"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020] hover:text-white"
                >
                  All Polls
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <div className="mt-8">
              {pollsPublished && publishedPolls.length > 0 ? (
                <PollCard poll={publishedPolls[0]} />
              ) : (
                <LockedPollView />
              )}
            </div>
          </Scroll3DReveal>
        </div>
      </section>
    </>
  );
}
