'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Layers, RefreshCw, Search, Trophy } from 'lucide-react';
import { LockedPoolsView } from '@/components/LockedPoolsView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import {
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
  FINALS_QUALIFIER_SLOTS,
  MAX_SQUADS_PER_POOL,
} from '@/lib/dominationSeries';
import { EventPool, PoolLeaderboard, TournamentEvent } from '@/lib/types';

export default function PoolsPage() {
  const [event, setEvent] = useState<TournamentEvent>(DOMINATION_SERIES_EVENT);
  const [pools, setPools] = useState<EventPool[]>([]);
  const [poolLeaderboards, setPoolLeaderboards] = useState<PoolLeaderboard[]>([]);
  const [poolsPublished, setPoolsPublished] = useState(false);
  const [activePoolId, setActivePoolId] = useState<string>('finals');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadPools = useCallback(async () => {
    setRefreshing(true);
    try {
      const [evRes, lbRes] = await Promise.allSettled([
        apiFetch<{ event?: TournamentEvent; dbConnected?: boolean }>(
          `/events/${DOMINATION_SERIES_SLUG}`
        ),
        apiFetch<{
          leaderboardPublished?: boolean;
          poolLeaderboards?: PoolLeaderboard[];
          dbConnected?: boolean;
        }>(`/leaderboard?eventSlug=${DOMINATION_SERIES_SLUG}&scope=overall`),
      ]);

      if (evRes.status === 'fulfilled' && evRes.value.dbConnected && evRes.value.event) {
        setEvent(evRes.value.event);
        const published = Boolean(evRes.value.event.poolsPublished);
        setPoolsPublished(published);
        setPools(published ? evRes.value.event.pools || [] : []);
      }

      if (lbRes.status === 'fulfilled' && lbRes.value.dbConnected) {
        const lbs = lbRes.value.leaderboardPublished ? lbRes.value.poolLeaderboards || [] : [];
        setPoolLeaderboards(lbs);
        const hasFinals = lbs.some((pl) => pl.rows && pl.rows.length > 0);
        if (!hasFinals) {
          setActivePoolId((prev) => (prev === 'finals' ? 'all' : prev));
        }
      }
    } catch {
      // keep current state on transient refresh error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPools();
    const interval = setInterval(loadPools, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) loadPools();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, [loadPools]);

  const query = search.trim().toLowerCase();
  const finalsSquads = poolLeaderboards
    .flatMap((pl) =>
      pl.rows.slice(0, pl.advancingCount || 4).map((r) => ({
        ...r,
        sourcePool: pl.poolName,
      }))
    )
    .sort((a, b) =>
      b.totalPoints !== a.totalPoints ? b.totalPoints - a.totalPoints : b.kills - a.kills
    );
  const filteredFinalsSquads = query
    ? finalsSquads.filter(
        (s) =>
          s.teamName.toLowerCase().includes(query) ||
          s.teamTag.toLowerCase().includes(query) ||
          s.sourcePool.toLowerCase().includes(query)
      )
    : finalsSquads;

  const basePools =
    activePoolId === 'all'
      ? pools
      : activePoolId === 'finals'
      ? []
      : pools.filter((pool) => pool.id === activePoolId);
  const visiblePools = query
    ? basePools
        .map((pool) => ({
          ...pool,
          teams: pool.teams.filter(
            (t) =>
              t.name.toLowerCase().includes(query) ||
              t.tag.toLowerCase().includes(query) ||
              (t.leaderName || '').toLowerCase().includes(query)
          ),
        }))
        .filter((pool) => pool.teams.length > 0)
    : basePools;

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--sp-line)] pb-6">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">Group Allocation</span>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                QUALIFIER <span className="text-[var(--sp-red)]">POOLS</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
                {event.title} &middot; Max {event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} squads
                per pool, 2 Battle Royale matches per group. Top {FINALS_QUALIFIER_SLOTS} squads
                advance to Grand Finals.
              </p>
            </div>

            {poolsPublished && pools.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--sp-muted)]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Find squad or tag..."
                    className="rounded-full border border-white/15 bg-white/[0.03] py-2 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)] focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={loadPools}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:border-[var(--sp-red)] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            )}
          </div>
        </Scroll3DReveal>

        {poolsPublished && pools.length > 0 ? (
          <>
            <div className="mt-8 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActivePoolId('finals')}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                  activePoolId === 'finals'
                    ? 'sp-clay-pill'
                    : 'border border-[var(--sp-red)]/50 bg-[#1a0509] text-white hover:border-[var(--sp-red)]'
                }`}
              >
                Finals Pool ({finalsSquads.length}/{FINALS_QUALIFIER_SLOTS})
              </button>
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

            {(activePoolId === 'all' || activePoolId === 'finals') && (
              <div className="mt-8">
                <div className="sp-survivor-glass rounded-2xl border border-[var(--sp-red)]/55 p-6 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3">
                      <Trophy className="h-5 w-5 text-[var(--sp-red)]" />
                      <div>
                        <h2
                          className="text-xl font-bold uppercase tracking-[0.1em] text-white md:text-2xl"
                          style={{ fontFamily: 'var(--font-heading)' }}
                        >
                          GRAND FINALS <span className="text-[var(--sp-red)]">POOL</span>
                        </h2>
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--sp-muted)]">
                          Tonight &middot; 7:00 PM &middot; Top 4 from Pool A, Pool B &amp; Pool C
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)]/50 bg-[#25050a] px-3 py-1 font-numeric text-[10px] font-bold uppercase tracking-wider text-white">
                        <span className="sp-blood-dot h-1.5 w-1.5 rounded-full bg-[var(--sp-red)]" />
                        {finalsSquads.length}/{FINALS_QUALIFIER_SLOTS} Qualified
                      </span>
                      <Link
                        href="/leaderboard"
                        className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sp-red)] hover:underline"
                      >
                        Standings
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {filteredFinalsSquads.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed border-[var(--sp-red)]/35 bg-[#080607]/70 p-6 text-center text-xs text-[var(--sp-muted)]">
                      {finalsSquads.length === 0
                        ? 'Grand Finals Pool will lock in the Top 4 squads from Pool A, Pool B, and Pool C once Qualifier standings are published.'
                        : `No Grand Finals squads match "${search}".`}
                    </div>
                  ) : (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredFinalsSquads.map((s, idx) => (
                        <Link
                          key={`finals-pool-${s.teamId}`}
                          href={`/teams/${s.teamSlug}`}
                          className="sp-qualify-row group flex items-center justify-between rounded-xl border border-[var(--sp-red)]/45 px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-[var(--sp-red)]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="font-numeric shrink-0 rounded border border-[var(--sp-red)]/50 bg-black/75 px-2.5 py-1 text-xs font-extrabold tracking-wider text-[var(--sp-red)]">
                              SLOT {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span
                              className="truncate text-base font-bold uppercase tracking-[0.04em] text-white transition-colors group-hover:text-[#ffd6dc] md:text-lg"
                              style={{ fontFamily: 'var(--font-heading)' }}
                            >
                              {s.teamName}
                            </span>
                          </div>
                          <span className="font-numeric ml-3 shrink-0 text-xs font-bold tracking-widest text-white/75">
                            [{s.teamTag}]
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activePoolId !== 'finals' && (visiblePools.length === 0 ? (
              <div className="sp-card mt-8 p-10 text-center text-sm text-[var(--sp-muted)]">
                No squads in published pools match &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {visiblePools.map((pool) => {
                  const lbPool = poolLeaderboards.find(
                    (pl) => pl.groupNo === (pool.groupNo || 1) || pl.poolName === pool.name
                  );
                  const qualifiedIds = new Set(
                    (lbPool?.rows || []).slice(0, 4).map((r) => r.teamId)
                  );
                  const rankByTeamId = new Map(
                    (lbPool?.rows || []).map((r) => [r.teamId, r])
                  );

                  return (
                  <Tilt3DCard key={pool.id} className="h-full">
                    <div className="sp-card sp-bracket-tl flex h-full flex-col p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                        <div className="flex items-center gap-2.5">
                          <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                          <h2
                            className="text-xl font-bold uppercase tracking-[0.1em] text-white"
                            style={{ fontFamily: 'var(--font-heading)' }}
                          >
                            {pool.name}
                          </h2>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                            {pool.squadCount}/{event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} Squads
                          </span>
                          <span className="rounded-full border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[var(--sp-red)]">
                            Top {pool.advancingCount || 4} Qualify
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs uppercase tracking-[0.16em] text-[var(--sp-muted)]">
                          {pool.matchesCount} Battle Royale Matches &middot; Bermuda &amp; Purgatory
                        </p>
                        <Link
                          href={`/leaderboard?pool=${pool.groupNo || 1}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sp-red)] hover:underline"
                        >
                          Pool Standings
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {pool.teams.map((t, idx) => {
                          const isQualifying = qualifiedIds.has(t.id);
                          const lbRow = rankByTeamId.get(t.id);
                          const cardClass = isQualifying
                            ? 'sp-qualify-row flex items-center justify-between rounded border border-[var(--sp-red)]/55 px-3 py-2 text-xs transition-colors hover:border-[var(--sp-red)]'
                            : 'flex items-center justify-between rounded border border-white/[0.08] bg-[#080607]/80 px-3 py-2 text-xs transition-colors hover:border-[var(--sp-red)]/50';

                          return event.teamsPublished ? (
                            <Link
                              key={t.id}
                              href={`/teams/${t.slug}`}
                              className={cardClass}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`font-numeric text-[10px] font-bold ${
                                    isQualifying ? 'text-[var(--sp-red)]' : 'text-white/75'
                                  }`}
                                >
                                  #{String(lbRow?.rank ?? idx + 1).padStart(2, '0')}
                                </span>
                                <span className="truncate font-semibold text-white">{t.name}</span>
                                {isQualifying && (
                                  <Crown className="h-3 w-3 shrink-0 text-[var(--sp-red)]" />
                                )}
                              </div>
                              <span className="font-numeric ml-2 shrink-0 text-[10px] font-bold text-[var(--sp-red)]">
                                {lbRow ? `${lbRow.totalPoints} pts` : `[${t.tag}]`}
                              </span>
                            </Link>
                          ) : (
                            <div key={t.id} className={cardClass}>
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`font-numeric text-[10px] font-bold ${
                                    isQualifying ? 'text-[var(--sp-red)]' : 'text-white/75'
                                  }`}
                                >
                                  #{String(lbRow?.rank ?? idx + 1).padStart(2, '0')}
                                </span>
                                <span className="truncate font-semibold text-white">{t.name}</span>
                                {isQualifying && (
                                  <Crown className="h-3 w-3 shrink-0 text-[var(--sp-red)]" />
                                )}
                              </div>
                              <span className="font-numeric ml-2 shrink-0 text-[10px] font-bold text-[var(--sp-red)]">
                                {lbRow ? `${lbRow.totalPoints} pts` : `[${t.tag}]`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </Tilt3DCard>
                  );
                })}
              </div>
            ))}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0d080a] p-5">
              <p className="text-xs text-[var(--sp-muted)]">
                Want to inspect full squad rosters or live series standings?
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/teams" className="sp-btn-secondary !py-2 !text-xs">
                  Approved Teams
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/events/${DOMINATION_SERIES_SLUG}`}
                  className="sp-btn-primary !py-2 !text-xs"
                >
                  Open Series Hub
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </>
        ) : (
          <Scroll3DReveal delay={0.08} className="mt-10">
            <LockedPoolsView />
          </Scroll3DReveal>
        )}
      </div>
    </PageShell>
  );
}
