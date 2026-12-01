'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  Layers,
  Lock,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import {
  buildTournamentPools,
  DOMINATION_LEADERBOARD_FINALE,
  DOMINATION_LEADERBOARD_QUALIFIERS,
  DOMINATION_QUALIFIERS_ISO,
  DOMINATION_REGISTRATION_URL,
  DOMINATION_RULEBOOK_SECTIONS,
  DOMINATION_SCHEDULE,
  DOMINATION_SCORING_MATRIX,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
  DOMINATION_SERIES_TEAMS,
  DOMINATION_TIEBREAKERS,
  FINALS_QUALIFIER_SLOTS,
  MAX_SQUADS_PER_POOL,
} from '@/lib/dominationSeries';
import { apiFetch } from '@/lib/api';
import { LeaderboardRow, Team, TournamentEvent } from '@/lib/types';
import { PageShell } from './PageShell';
import { StatusBadge } from './StatusBadge';
import { LiveCountdown } from './LiveCountdown';
import { TopThreePodium } from './TopThreePodium';
import { LeaderboardTable } from './LeaderboardTable';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from './Scroll3D';

const SECTION_LINKS = [
  { id: 'overview', label: 'Overview' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'rules', label: 'Extreme Rules' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'pools', label: 'Pools' },
  { id: 'squads', label: 'Squads' },
] as const;

export function DominationSeriesHub() {
  const [event, setEvent] = useState<TournamentEvent>(DOMINATION_SERIES_EVENT);
  const [dbConnected, setDbConnected] = useState(false);
  const [teams, setTeams] = useState<Team[]>(DOMINATION_SERIES_TEAMS);
  const [lbScope, setLbScope] = useState<'qualifiers' | 'finale' | 'overall'>('qualifiers');
  const [lbDbConnected, setLbDbConnected] = useState(false);
  const [rows, setRows] = useState<LeaderboardRow[]>(DOMINATION_LEADERBOARD_QUALIFIERS);
  const [topPlayers, setTopPlayers] = useState<
    Array<{ playerId: string; ign: string; teamTag: string; kills: number; damage: number }>
  >([]);
  const [refreshingLb, setRefreshingLb] = useState(false);
  const [activePoolId, setActivePoolId] = useState<string>('all');
  const [previewSquadCount, setPreviewSquadCount] = useState<number>(
    DOMINATION_SERIES_EVENT.approvedTeamsCount ?? 36
  );

  // Fetch live event details + admin-published teams & pools from DB
  useEffect(() => {
    apiFetch<{ event: TournamentEvent; dbConnected?: boolean }>(
      `/events/${DOMINATION_SERIES_SLUG}`
    )
      .then((res) => {
        if (res.event) {
          setDbConnected(true);
          setEvent(res.event);
          setTeams(res.event.teams || []);
          if (typeof res.event.approvedTeamsCount === 'number' && res.event.approvedTeamsCount > 0) {
            setPreviewSquadCount(res.event.approvedTeamsCount);
          }
        }
      })
      .catch(() => {});
  }, []);

  const loadSeriesLeaderboard = async (scope: 'qualifiers' | 'finale' | 'overall') => {
    setRefreshingLb(true);
    const fallbackRows =
      scope === 'finale'
        ? DOMINATION_LEADERBOARD_FINALE
        : DOMINATION_LEADERBOARD_QUALIFIERS;

    try {
      const apiScope = scope === 'finale' ? 'day-2' : scope === 'qualifiers' ? 'day-1' : 'overall';
      const res = await apiFetch<{
        rows: LeaderboardRow[];
        topPlayers?: Array<{
          playerId: string;
          ign: string;
          teamTag: string;
          kills: number;
          damage: number;
        }>;
        dbConnected: boolean;
      }>(`/leaderboard?eventSlug=${DOMINATION_SERIES_SLUG}&scope=${apiScope}`);
      if (res.dbConnected) {
        setLbDbConnected(true);
        setRows(res.rows || []);
        setTopPlayers(res.topPlayers || []);
      } else {
        setRows(fallbackRows);
      }
    } catch {
      if (!lbDbConnected) setRows(fallbackRows);
    } finally {
      setRefreshingLb(false);
    }
  };

  useEffect(() => {
    loadSeriesLeaderboard(lbScope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lbScope]);

  const filled = event.approvedTeamsCount ?? (dbConnected ? teams.length : 36);
  const pct = Math.min(100, Math.round((filled / (event.slots || 48)) * 100));
  const registrationUrl = event.registrationUrl || DOMINATION_REGISTRATION_URL;

  const pools = dbConnected
    ? event.poolsPublished && event.pools
      ? event.pools
      : []
    : buildTournamentPools(teams, previewSquadCount);
  const visiblePools =
    activePoolId === 'all' ? pools : pools.filter((p) => p.id === activePoolId);

  return (
    <PageShell>
      {/* Sticky Series Section Navigator */}
      <div className="sticky top-16 z-30 border-b border-[var(--sp-line)] bg-[#080607]/90 backdrop-blur-md">
        <div className="sp-container flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            <Link
              href="/events"
              className="mr-2 inline-flex shrink-0 items-center gap-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Events
            </Link>
            {SECTION_LINKS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 transition-colors hover:border-[var(--sp-red)] hover:text-white"
              >
                {sec.label}
              </a>
            ))}
          </div>

          <a
            href={registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sp-clay-pill hidden shrink-0 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] md:inline-flex"
          >
            Register Squad
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* SECTION 01: SERIES HERO & OVERVIEW */}
      <section id="overview" className="relative border-b border-[var(--sp-line)]">
        <div className="relative h-72 w-full overflow-hidden md:h-96">
          <Image
            src={event.bannerUrl || '/images/event-banner-1.jpg'}
            alt={event.title}
            fill
            priority
            className="object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080607] via-[#080607]/65 to-transparent" />
        </div>

        <div className="sp-container relative -mt-36 pb-16">
          <Scroll3DReveal>
            <div className="sp-hud-glass p-6 md:p-10">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={event.status} />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                  <Flame className="h-3 w-3" />
                  THIS WEEK · FRIDAY &amp; SUNDAY
                </span>
              </div>

              <h1
                className="mt-4 text-3xl font-extrabold uppercase tracking-[0.06em] text-[#f3dcdc] md:text-5xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                DOMINATION SERIES:{' '}
                <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--sp-muted)] md:text-base">
                {event.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sp-muted)]">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Calendar className="h-4 w-4 text-[#ffb020]" />
                  Qualifiers: Fri Dec 4 · Finale: Sun Dec 6
                </span>
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Trophy className="h-4 w-4 text-[var(--sp-red)]" />
                  {event.prizePool}
                </span>
                <span className="font-numeric inline-flex items-center gap-1.5 text-white">
                  <Users className="h-4 w-4 text-[#ffb020]" />
                  {filled}/{event.slots} Squads Registered
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-5 border-t border-white/10 pt-6 md:flex-row md:items-center md:justify-between">
                <LiveCountdown
                  targetDate={DOMINATION_QUALIFIERS_ISO}
                  label="Friday Qualifiers Kickoff"
                />

                <div className="flex flex-wrap gap-3">
                  <a
                    href={registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sp-btn-primary"
                  >
                    Register Your Squad
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a href="#leaderboard" className="sp-btn-secondary">
                    Series Leaderboard
                  </a>
                </div>
              </div>

              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </Scroll3DReveal>
        </div>
      </section>

      {/* SECTION 02: FRIDAY QUALIFIERS & SUNDAY FINALE SCHEDULE */}
      <section id="schedule" className="border-b border-[var(--sp-line)] py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <span className="sp-eyebrow text-[#ffb020]">01 // Tournament Timeline</span>
            <h2
              className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              FRIDAY QUALIFIERS &amp;{' '}
              <span className="text-[var(--sp-red)]">SUNDAY FINALE</span>
            </h2>
          </Scroll3DReveal>

          <Scroll3DGrid className="mt-8 grid gap-6 lg:grid-cols-2">
            {DOMINATION_SCHEDULE.map((stage) => (
              <Tilt3DCard key={stage.id} className="h-full">
                <div className="sp-card sp-bracket-tl flex h-full flex-col p-6 md:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                      {stage.dayLabel} · {stage.timeLabel}
                    </span>
                    <span className="font-numeric text-xs font-bold uppercase tracking-widest text-[var(--sp-red)]">
                      {stage.badge}
                    </span>
                  </div>

                  <h3
                    className="mt-4 text-2xl font-bold uppercase tracking-[0.08em] text-white"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--sp-muted)]">
                    {stage.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm text-white/90">
                    {stage.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sp-red)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Tilt3DCard>
            ))}
          </Scroll3DGrid>
        </div>
      </section>

      {/* SECTION 03: OFFICIAL RULE BOOK & POINTS DISTRIBUTION */}
      <section id="rules" className="border-b border-[var(--sp-line)] bg-[#0c0708]/75 py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <span className="sp-eyebrow text-[#ffb020]">02 // Official Rule Book</span>
            <h2
              className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              EXTREME <span className="text-[var(--sp-red)]">RULES</span> &amp; POINTS DISTRIBUTION
            </h2>
          </Scroll3DReveal>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* 4 Rule Book Cards */}
            <Scroll3DGrid className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
              {DOMINATION_RULEBOOK_SECTIONS.map((sec) => (
                <Tilt3DCard key={sec.code} className="h-full">
                  <div className="sp-card sp-bracket-tl h-full p-6">
                    <div className="flex items-center justify-between">
                      <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffb020]">
                        {sec.code}
                      </span>
                      <ShieldAlert className="h-4 w-4 text-[var(--sp-red)]" />
                    </div>
                    <h3
                      className="mt-3 text-lg font-bold uppercase tracking-[0.08em] text-white"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {sec.title}
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--sp-muted)]">
                      {sec.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sp-red)]" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Tilt3DCard>
              ))}
            </Scroll3DGrid>

            {/* Points Distribution, Tie-Breakers & Maps Card */}
            <Scroll3DReveal delay={0.08} className="lg:col-span-4">
              <div className="sp-hud-glass h-full p-6">
                <h3
                  className="text-lg font-bold uppercase tracking-[0.1em] text-[#ffb020]"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  POINTS DISTRIBUTION
                </h3>
                <ul className="mt-4 space-y-2 text-sm">
                  {DOMINATION_SCORING_MATRIX.map((item) => (
                    <li
                      key={item.place}
                      className="flex items-center justify-between border-b border-white/[0.07] pb-1.5 text-[var(--sp-muted)]"
                    >
                      <span>{item.place}</span>
                      <span className="font-numeric font-bold text-white">
                        {item.pts} {item.pts === 1 ? 'pt' : 'pts'}
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between pt-1 font-semibold text-[var(--sp-red)]">
                    <span>Kill Points (Extreme Rules)</span>
                    <span className="font-numeric font-bold">2 pts / kill</span>
                  </li>
                </ul>

                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                    TIE-BREAKER RULES
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--sp-muted)]">
                    {DOMINATION_TIEBREAKERS.map((tb) => (
                      <li key={tb}>{tb}</li>
                    ))}
                  </ul>
                </div>

                {event.maps && event.maps.length > 0 && (
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                      REQUIRED PRE-DOWNLOADED MAPS
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {event.maps.map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#080607] px-3 py-1 text-xs font-semibold text-white"
                        >
                          <MapPin className="h-3 w-3 text-[var(--sp-red)]" />
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-[var(--sp-muted)]">
                  <span className="font-bold uppercase tracking-wider text-white">
                    BIT Sindri Student Initiative:
                  </span>{' '}
                  Built on transparency, integrity, and equal opportunity — by us, for us.
                </div>
              </div>
            </Scroll3DReveal>
          </div>
        </div>
      </section>

      {/* SECTION 04: DEDICATED SERIES LEADERBOARD */}
      <section id="leaderboard" className="border-b border-[var(--sp-line)] py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="sp-eyebrow text-[#ffb020]">
                  <span className="sp-live-dot" />
                  <span>03 // Series Standings</span>
                </div>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  DOMINATION <span className="text-[var(--sp-red)]">LEADERBOARD</span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'qualifiers', label: 'Friday Qualifiers' },
                    { id: 'finale', label: 'Sunday Finale' },
                    { id: 'overall', label: 'Overall' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLbScope(tab.id)}
                    className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                      lbScope === tab.id
                        ? 'sp-clay-pill'
                        : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => loadSeriesLeaderboard(lbScope)}
                  className="sp-btn-secondary !rounded-full !px-3.5 !py-2 !text-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingLb ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            </div>
          </Scroll3DReveal>

          <Scroll3DReveal delay={0.08} className="mt-8">
            {rows.length > 0 ? (
              <>
                <TopThreePodium rows={rows} />
                <div className="mt-6">
                  <LeaderboardTable rows={rows} searchable />
                </div>
              </>
            ) : (
              <div className="sp-hud-glass p-10 text-center text-sm text-[var(--sp-muted)]">
                No match results published for this stage yet. Standings update automatically as
                admins upload post-match screenshots.
              </div>
            )}

            {topPlayers.length > 0 && (
              <div className="mt-10">
                <h3
                  className="text-xl font-bold uppercase tracking-[0.08em] text-white"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {topPlayers.slice(0, 5).map((p, idx) => (
                    <div key={p.playerId} className="sp-card sp-bracket-tl p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-numeric font-bold text-[#ffb020]">#{idx + 1}</span>
                        <span className="font-numeric text-[var(--sp-muted)]">[{p.teamTag}]</span>
                      </div>
                      <p className="mt-2 truncate font-bold text-white">{p.ign}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-numeric text-xs">
                        <span className="font-bold text-[var(--sp-red)]">{p.kills} Kills</span>
                        <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Scroll3DReveal>
        </div>
      </section>

      {/* SECTION 05: DYNAMIC QUALIFIER POOLS */}
      <section id="pools" className="border-b border-[var(--sp-line)] bg-[#0c0708]/75 py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">
                  04 // Dynamic Group Allocation
                </span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  QUALIFIER <span className="text-[var(--sp-red)]">POOLS</span>
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
                  Pools scale automatically with the number of registered squads (max{' '}
                  {event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} squads per pool, 2 matches each) to
                  select {FINALS_QUALIFIER_SLOTS} teams for the Grand Finals.
                </p>
              </div>

              {!dbConnected && (
                <div className="sp-hud-glass flex flex-wrap items-center gap-4 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                      REGISTERED SQUADS PREVIEW
                    </p>
                    <p className="font-numeric text-lg font-bold text-white">
                      {previewSquadCount} Squads &rarr; {pools.length}{' '}
                      {pools.length === 1 ? 'Pool' : 'Pools'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={12}
                      max={72}
                      step={1}
                      aria-label="Preview pool split by registered squad count"
                      value={previewSquadCount}
                      onChange={(e) => {
                        setPreviewSquadCount(Number(e.target.value));
                        setActivePoolId('all');
                      }}
                      className="w-28 cursor-pointer accent-[var(--sp-red)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {pools.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActivePoolId('all')}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                    activePoolId === 'all'
                      ? 'sp-clay-pill'
                      : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                  }`}
                >
                  All Pools ({pools.length})
                </button>
                {pools.map((pool) => (
                  <button
                    key={pool.id}
                    type="button"
                    onClick={() => setActivePoolId(pool.id)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                      activePoolId === pool.id
                        ? 'sp-clay-pill'
                        : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                    }`}
                  >
                    {pool.name} ({pool.squadCount})
                  </button>
                ))}
              </div>
            )}
          </Scroll3DReveal>

          {dbConnected && pools.length === 0 ? (
            <div className="sp-hud-glass mt-8 p-10 text-center">
              <Lock className="mx-auto h-7 w-7 text-[#ffb020]" />
              <h3 className="font-heading mt-3 text-xl text-white">
                QUALIFIER POOLS AWAITING PUBLICATION
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                Group pools depend on verified squad registrations and will appear here as soon as
                tournament admins finalize and publish the draw.
              </p>
            </div>
          ) : (
            <Scroll3DGrid className="mt-8 grid gap-6 md:grid-cols-2">
              {visiblePools.map((pool) => (
                <Tilt3DCard key={pool.id} className="h-full">
                  <div className="sp-card sp-bracket-tl flex h-full flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                      <div className="flex items-center gap-2.5">
                        <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                        <h3
                          className="text-xl font-bold uppercase tracking-[0.1em] text-white"
                          style={{ fontFamily: 'var(--font-heading)' }}
                        >
                          {pool.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                          {pool.squadCount}/{event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} Squads
                        </span>
                        <span className="rounded-full border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[var(--sp-red)]">
                          Top {pool.advancingCount} Advance
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--sp-muted)]">
                      {pool.matchesCount} Battle Royale Matches · Bermuda &amp; Purgatory
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {pool.teams.map((t, idx) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded border border-white/[0.08] bg-[#080607]/80 px-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-numeric text-[10px] font-bold text-[#ffb020]">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate font-semibold text-white">{t.name}</span>
                          </div>
                          <span className="font-numeric ml-2 shrink-0 text-[10px] font-bold text-[var(--sp-red)]">
                            [{t.tag}]
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Tilt3DCard>
              ))}
            </Scroll3DGrid>
          )}
        </div>
      </section>

      {/* SECTION 06: REGISTERED & PUBLISHED SQUADS */}
      <section id="squads" className="py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">05 // Competing Lineups</span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  SERIES <span className="text-[var(--sp-red)]">SQUADS</span>
                </h2>
              </div>
              <a
                href={registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sp-clay-pill px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]"
              >
                Claim Remaining Slot ({Math.max(0, (event.slots || 48) - filled)} Left)
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </Scroll3DReveal>

          {dbConnected && teams.length === 0 ? (
            <div className="sp-hud-glass mt-8 p-10 text-center">
              <Lock className="mx-auto h-7 w-7 text-[#ffb020]" />
              <h3 className="font-heading mt-3 text-xl text-white">
                SQUAD LINEUPS PENDING ADMIN PUBLICATION
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                Registered team cards are reviewed privately by tournament admins and become visible
                here once published.
              </p>
            </div>
          ) : (
            <Scroll3DGrid className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Tilt3DCard key={team.id}>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="sp-card sp-bracket-tl flex items-center justify-between p-5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-base font-bold text-[var(--sp-red)]">
                        {team.tag}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{team.name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#ffb020]">
                          {team.leaderName ? (
                            <>
                              <Crown className="h-3 w-3 shrink-0" />
                              <span>Leader: {team.leaderName}</span>
                            </>
                          ) : (
                            <span>{team.region}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-muted)]" />
                  </Link>
                </Tilt3DCard>
              ))}
            </Scroll3DGrid>
          )}
        </div>
      </section>
    </PageShell>
  );
}
