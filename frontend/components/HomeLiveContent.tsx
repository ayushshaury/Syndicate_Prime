'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calendar, Clock, Flame, ShieldAlert, Sparkles, Trophy, Users } from 'lucide-react';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { TopThreePodium } from '@/components/TopThreePodium';
import { PollCard } from '@/components/PollCard';
import { apiFetch } from '@/lib/api';
import {
  DOMINATION_QUALIFIERS_ISO,
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
} from '@/lib/dominationSeries';
import { LeaderboardRow, Poll, Team, TournamentEvent } from '@/lib/types';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

const MOCK_EVENT_SLUGS = new Set([
  'crimson-clash-invitational',
  'syndicate-prime-showdown-s1',
  'nightfall-scrim-series-04',
]);

export function HomeLiveContent() {
  const router = useRouter();
  const [featuredEvent, setFeaturedEvent] = useState<TournamentEvent>(DOMINATION_SERIES_EVENT);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [poll, setPoll] = useState<Poll | null>(null);
  const [liveEventTitle, setLiveEventTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [countdownText, setCountdownText] = useState('');

  useEffect(() => {
    const updateTimer = () => {
      const diff = Math.max(0, new Date(DOMINATION_QUALIFIERS_ISO).getTime() - Date.now());
      if (diff <= 0) {
        setCountdownText('LIVE NOW');
        return;
      }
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
    Promise.allSettled([
      apiFetch<{ event?: TournamentEvent; dbConnected?: boolean }>(
        `/events/${DOMINATION_SERIES_SLUG}`
      ).then((res) => {
        if (active && res.event) {
          setFeaturedEvent(res.event);
        }
      }),
      apiFetch<{
        event: { title: string; slug?: string } | null;
        rows: LeaderboardRow[];
        dbConnected: boolean;
      }>('/leaderboard?scope=overall').then((res) => {
        if (
          active &&
          res.dbConnected &&
          res.event &&
          !MOCK_EVENT_SLUGS.has(res.event.slug || '')
        ) {
          setLiveEventTitle(res.event.title);
          setLeaderboard((res.rows || []).slice(0, 5));
        }
      }),
      apiFetch<{ teams: Team[]; dbConnected: boolean }>('/teams').then((res) => {
        if (active && res.dbConnected) {
          setTeams((res.teams || []).slice(0, 6));
        }
      }),
      apiFetch<{ polls: Poll[]; dbConnected: boolean }>('/polls').then((res) => {
        if (active && res.dbConnected && res.polls.length > 0) {
          setPoll(res.polls[0]);
        }
      }),
    ]).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const filledSlots = featuredEvent.approvedTeamsCount ?? DOMINATION_SERIES_EVENT.approvedTeamsCount ?? 36;
  const totalSlots = featuredEvent.slots || 48;
  const slotPct = Math.min(100, Math.round((filledSlots / totalSlots) * 100));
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
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/60 bg-[#090608]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020] shadow-[0_0_16px_rgba(255,176,32,0.2)] backdrop-blur-md">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ffb020]" />
                        REGISTRATION OPEN
                      </span>
                      <span className="rounded-full border border-white/20 bg-[#090608]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-md">
                        FREE ENTRY
                      </span>
                    </div>

                    {/* Live Kickoff Floating HUD */}
                    <div className="mt-24 rounded-xl border border-white/15 bg-[#090608]/80 p-4 backdrop-blur-md lg:mt-0">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                        <span className="inline-flex items-center gap-1.5 text-[#ffb020]">
                          <Clock className="h-3.5 w-3.5" />
                          QUALIFIERS KICKOFF
                        </span>
                        <span className="text-white/60">SEASON 01</span>
                      </div>
                      <p className="font-numeric mt-2 text-lg font-extrabold tracking-[0.14em] text-white sm:text-xl">
                        {countdownText || '00D : 00H : 00M : 00S'}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
                        <span>4-Player Squads</span>
                        <span className="text-[var(--sp-red)]">{totalSlots - filledSlots} Slots Left</span>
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
                            Fri Dec 04 &middot; 7 PM
                          </p>
                        </div>
                        <div className="rounded-xl border border-[var(--sp-red)]/35 bg-[var(--sp-red)]/[0.08] p-3.5 transition-colors group-hover:border-[var(--sp-red)]/60">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                            Stage 02 &middot; Finals
                          </p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white">
                            <Trophy className="h-3.5 w-3.5 shrink-0 text-[var(--sp-red)]" />
                            Sun Dec 06 &middot; 7 PM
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
                            {filledSlots}/{totalSlots} Squads ({slotPct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--sp-red)] via-[#ff5e3a] to-[#ffb020] shadow-[0_0_12px_rgba(255,40,70,0.6)] transition-all duration-500"
                            style={{ width: `${slotPct}%` }}
                          />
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
                        Register Squad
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
                <span className="sp-eyebrow text-[#ffb020]">Standings</span>
                <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                  Live Leaderboard
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                  12 placement points for Booyah, 1 point per elimination. Click any
                  squad row to inspect match-by-match splits.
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
          </Scroll3DReveal>

          {leaderboard.length === 0 ? (
            <div className="sp-hud-glass mt-10 p-8 text-center text-sm text-[var(--sp-muted)]">
              {loading ? 'Loading live standings...' : 'No standings published yet.'}
            </div>
          ) : (
            <>
              <Scroll3DReveal delay={0.08} rotateX={14} className="mt-10">
                <TopThreePodium rows={leaderboard} />
              </Scroll3DReveal>

              <Scroll3DReveal delay={0.14} rotateX={10} className="mt-6">
                <LeaderboardTable rows={leaderboard} compact />
              </Scroll3DReveal>
            </>
          )}
        </div>
      </section>

      {/* 5. Approved Teams + Community Poll (Dark) */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-20">
        <div className="sp-container grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Scroll3DReveal>
              <span className="sp-eyebrow">Squads</span>
              <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                Approved Teams
              </h2>
            </Scroll3DReveal>
            {teams.length === 0 ? (
              <div className="sp-hud-glass mt-8 p-8 text-center text-sm text-[var(--sp-muted)]">
                {loading ? 'Loading approved squads...' : 'No approved teams published yet.'}
              </div>
            ) : (
              <Scroll3DGrid className="mt-8 grid gap-4 sm:grid-cols-2">
                {teams.map((team) => (
                  <Tilt3DCard key={team.id}>
                    <Link
                      href={`/teams/${team.slug}`}
                      className="sp-card flex items-center justify-between p-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-12 items-center justify-center border border-[var(--sp-line)] bg-[var(--sp-black)] font-numeric text-sm font-bold text-[var(--sp-red)]">
                          {team.tag}
                        </span>
                        <div>
                          <p className="font-semibold text-white">{team.name}</p>
                          <p className="text-xs text-[var(--sp-muted)]">{team.region}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[var(--sp-muted)]" />
                    </Link>
                  </Tilt3DCard>
                ))}
              </Scroll3DGrid>
            )}
          </div>

          <Scroll3DReveal delay={0.1} rotateY={-10} rotateX={12} className="lg:col-span-5">
            <span className="sp-eyebrow">Polls</span>
            <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
              Active Poll
            </h2>
            <div className="mt-8">
              {poll ? (
                <Tilt3DCard>
                  <PollCard poll={poll} />
                </Tilt3DCard>
              ) : (
                <div className="sp-hud-glass p-8 text-center text-sm text-[var(--sp-muted)]">
                  {loading ? 'Loading active poll...' : 'No active community polls right now.'}
                </div>
              )}
            </div>
          </Scroll3DReveal>
        </div>
      </section>
    </>
  );
}
