'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Crown, Flame, Layers, Sparkles, Trophy } from 'lucide-react';
import { LeaderboardRow, PoolLeaderboard } from '@/lib/types';
import { LeaderboardTable } from './LeaderboardTable';

interface PoolLeaderboardViewProps {
  poolLeaderboards?: PoolLeaderboard[];
  rows?: LeaderboardRow[];
  compact?: boolean;
  searchable?: boolean;
  defaultPool?: string;
}

function buildFallbackPools(rows: LeaderboardRow[]): PoolLeaderboard[] {
  return [1, 2, 3].map((gNo) => {
    const letter = String.fromCharCode(64 + gNo);
    const poolRows = rows
      .filter((r) => (r.groupNo || 1) === gNo)
      .map((r, idx) => ({
        ...r,
        rank: idx + 1,
        groupNo: gNo,
        poolName: `Pool ${letter}`,
        qualified: idx + 1 <= 4,
      }));
    return {
      id: `pool-${letter.toLowerCase()}`,
      groupNo: gNo,
      poolName: `Pool ${letter}`,
      advancingCount: 4,
      squadCount: poolRows.length,
      rows: poolRows,
    };
  });
}

function TopFourQualifiersGrid({
  rows,
  poolName,
  advancingCount = 4,
}: {
  rows: LeaderboardRow[];
  poolName: string;
  advancingCount?: number;
}) {
  const topFour = rows.slice(0, advancingCount);
  if (topFour.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
          <Crown className="h-4 w-4 text-[#ffb020]" />
          <span>{poolName} &middot; Qualifying for Grand Finals</span>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sp-muted)]">
          Top {advancingCount} Advance
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {topFour.map((row, idx) => {
          const isFirst = row.rank === 1;
          return (
            <Link
              key={row.teamId}
              href={`/teams/${row.teamSlug}`}
              style={{ animationDelay: `${idx * 90}ms` }}
              className={`sp-qualify-card group flex flex-col justify-between rounded-xl border p-4 transition-transform duration-300 hover:-translate-y-1 ${
                isFirst
                  ? 'border-[var(--sp-red)]/80 bg-gradient-to-br from-[#23060b] via-[#12070a] to-[#080607]'
                  : 'border-[#ffb020]/45 bg-gradient-to-br from-[#190a0d] via-[#0d0709] to-[#080607]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-numeric inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${
                    isFirst
                      ? 'bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020] text-white shadow-[0_0_14px_rgba(255,40,70,0.55)]'
                      : 'border border-[#ffb020]/60 bg-[#ffb020]/15 text-[#ffb020]'
                  }`}
                >
                  {isFirst ? <Trophy className="h-3 w-3" /> : <Flame className="h-3 w-3" />}
                  #{row.rank}
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Qualifying
                </span>
              </div>

              <div className="mt-4">
                <p className="font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sp-red)]">
                  [{row.teamTag}]
                </p>
                <h4
                  className="mt-0.5 truncate text-lg font-bold uppercase tracking-[0.04em] text-white transition-colors group-hover:text-[#ffb020]"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {row.teamName}
                </h4>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-[11px]">
                <div>
                  <p className="uppercase tracking-wider text-[var(--sp-muted)]">Booyah</p>
                  <p className="font-numeric font-bold text-white">{row.booyahs}</p>
                </div>
                <div>
                  <p className="uppercase tracking-wider text-[var(--sp-muted)]">Kills</p>
                  <p className="font-numeric font-bold text-white">{row.kills}</p>
                </div>
                <div className="text-right">
                  <p className="uppercase tracking-wider text-[var(--sp-muted)]">Points</p>
                  <p className="font-numeric text-base font-bold text-[#ffb020]">
                    {row.totalPoints}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function PoolLeaderboardView({
  poolLeaderboards,
  rows = [],
  compact = false,
  searchable = false,
  defaultPool = 'all',
}: PoolLeaderboardViewProps) {
  const pools = useMemo(() => {
    if (poolLeaderboards && poolLeaderboards.length > 0) {
      return poolLeaderboards;
    }
    return buildFallbackPools(rows);
  }, [poolLeaderboards, rows]);

  const [selectedPool, setSelectedPool] = useState<string>(defaultPool);

  const visiblePools = useMemo(() => {
    if (selectedPool === 'all') return pools;
    return pools.filter((p) => String(p.groupNo) === selectedPool);
  }, [pools, selectedPool]);

  return (
    <div className="space-y-6">
      {/* Finals Qualification Callout Banner */}
      <div className="relative overflow-hidden rounded-xl border border-[#ffb020]/35 bg-gradient-to-r from-[#1d060a] via-[#120709] to-[#1a0d05] px-5 py-4 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[var(--sp-red)] via-[#ffb020] to-[var(--sp-red)] opacity-85"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ffb020]/45 bg-[#ffb020]/15 text-[#ffb020]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                Grand Finals Qualification Rule
              </p>
              <p className="mt-0.5 text-xs text-white/90 sm:text-sm">
                The <strong className="text-[#ffb020]">Top 4 Teams</strong> from each of the 3
                Qualifier Pools (<strong className="text-white">Pool A, Pool B &amp; Pool C</strong>
                ) will qualify for the <strong className="text-[var(--sp-red)]">Grand Finals</strong>
                .
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-3 py-1 font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-white">
            <Trophy className="h-3.5 w-3.5 text-[#ffb020]" />
            12 Finals Slots Total
          </span>
        </div>
      </div>

      {/* Pool Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedPool('all')}
          className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
            selectedPool === 'all'
              ? 'sp-clay-pill'
              : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
          }`}
        >
          All {pools.length} Pools
        </button>

        {pools.map((pool) => {
          const isActive = selectedPool === String(pool.groupNo);
          return (
            <button
              key={pool.id}
              type="button"
              onClick={() => setSelectedPool(String(pool.groupNo))}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                isActive
                  ? 'sp-clay-pill'
                  : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
              }`}
            >
              {pool.poolName} ({pool.rows.length})
            </button>
          );
        })}
      </div>

      {/* Pool Leaderboard Sections */}
      <div className="space-y-10">
        {visiblePools.map((pool) => {
          const advancing = pool.advancingCount || 4;
          const displayRows = compact && selectedPool === 'all' ? pool.rows.slice(0, 6) : pool.rows;

          return (
            <div
              key={pool.id}
              className="rounded-2xl border border-white/10 bg-[#0a0608]/85 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.45)] md:p-6"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--sp-red)]/45 bg-[var(--sp-red)]/15 text-[var(--sp-red)]">
                    <Layers className="h-4 w-4" />
                  </span>
                  <div>
                    <h3
                      className="text-xl font-bold uppercase tracking-[0.08em] text-white md:text-2xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {pool.poolName} <span className="text-[var(--sp-red)]">Standings</span>
                    </h3>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                      {pool.squadCount > 0 ? `${pool.squadCount} Squads` : 'Qualifier Group'} &middot;
                      Top {advancing} Teams Qualify for Finals
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                  <Crown className="h-3.5 w-3.5" />
                  Top {advancing} Qualify
                </span>
              </div>

              {pool.rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-[#080607]/70 p-8 text-center">
                  <p className="text-sm font-semibold text-white">
                    {pool.poolName} Standings Awaiting Match Results
                  </p>
                  <p className="mt-1 text-xs text-[var(--sp-muted)]">
                    Once {pool.poolName} match scores are saved in Admin, the Top {advancing}{' '}
                    Finals-qualifying squads will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <TopFourQualifiersGrid
                    rows={pool.rows}
                    poolName={pool.poolName}
                    advancingCount={advancing}
                  />
                  <LeaderboardTable
                    rows={displayRows}
                    compact={compact}
                    searchable={searchable}
                    qualifyingCount={advancing}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
