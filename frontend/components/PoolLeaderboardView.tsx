'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Crown, Crosshair, Skull } from 'lucide-react';
import { LeaderboardRow, PoolLeaderboard } from '@/lib/types';
import { LeaderboardTable } from './LeaderboardTable';

export interface TopPlayerEntry {
  playerId: string;
  ign: string;
  realName?: string;
  teamName?: string;
  teamTag: string;
  teamSlug?: string;
  kills: number;
  damage: number;
  matchesPlayed?: number;
}

interface PoolLeaderboardViewProps {
  poolLeaderboards?: PoolLeaderboard[];
  rows?: LeaderboardRow[];
  topPlayers?: TopPlayerEntry[];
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

function SurvivorPhysicsCard({
  row,
  index,
}: {
  row: LeaderboardRow;
  index: number;
}) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const isFirst = row.rank === 1;

  // Cursor-tracking spring physics for 3D tilt + blood spotlight
  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);

  const springConfig = { stiffness: 260, damping: 22, mass: 0.65 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);

  const rotateX = useTransform(smoothY, [0, 1], [7, -7]);
  const rotateY = useTransform(smoothX, [0, 1], [-8, 8]);
  const spotX = useTransform(smoothX, [0, 1], [0, 100]);
  const spotY = useTransform(smoothY, [0, 1], [0, 100]);

  const spotlightBg = useMotionTemplate`radial-gradient(240px circle at ${spotX}% ${spotY}%, rgba(255, 40, 70, 0.22), rgba(139, 0, 22, 0.08) 45%, transparent 75%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width);
    rawY.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    rawX.set(0.5);
    rawY.set(0.5);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.93 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 24,
        mass: 0.8,
        delay: index * 0.065,
      }}
      style={{ perspective: 900 }}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        whileHover={{ y: -6, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      >
        <Link
          ref={cardRef}
          href={`/teams/${row.teamSlug}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className={`sp-survivor-glass group relative flex flex-col justify-between rounded-xl border p-4 transition-colors duration-300 ${
            isFirst
              ? 'border-[var(--sp-red)]/70 shadow-[0_14px_38px_rgba(255,40,70,0.2)]'
              : 'border-white/10 hover:border-[var(--sp-red)]/50'
          }`}
        >
          {/* Reactive cursor blood aura */}
          <motion.span
            aria-hidden="true"
            style={{ background: spotlightBg }}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />

          {/* Razor blood accent top line */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
              isFirst
                ? 'bg-gradient-to-r from-[#6e0012] via-[var(--sp-red)] to-white/80'
                : 'bg-gradient-to-r from-transparent via-[#9e0b22]/80 to-transparent'
            }`}
          />

          {/* Ghost rank numeral watermark */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 right-2 select-none font-display text-6xl leading-none text-white/[0.04] transition-transform duration-500 group-hover:scale-110 group-hover:text-[var(--sp-red)]/[0.08]"
          >
            {String(row.rank).padStart(2, '0')}
          </span>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`font-numeric text-xs font-extrabold tracking-widest ${
                  isFirst ? 'text-[var(--sp-red)]' : 'text-white/90'
                }`}
              >
                #{String(row.rank).padStart(2, '0')}
              </span>
              {isFirst && <Crown className="h-3.5 w-3.5 text-[var(--sp-red)]" />}
            </div>

            <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-white/75">
              <span className="sp-blood-dot h-1.5 w-1.5 rounded-full bg-[var(--sp-red)]" />
              Finals Bound
            </span>
          </div>

          <div className="relative z-10 mt-4">
            <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]">
              [{row.teamTag}]
            </span>
            <h4
              className="mt-0.5 truncate text-base font-bold uppercase tracking-[0.04em] text-white transition-colors group-hover:text-[#ffd6dc] sm:text-lg"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              {row.teamName}
            </h4>
          </div>

          <div className="relative z-10 mt-4 flex items-baseline justify-between border-t border-white/[0.07] pt-3">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-muted)]">
              <span>
                <strong className="font-numeric text-white">{row.kills}</strong> K
              </span>
              <span>
                <strong className="font-numeric text-white">{row.booyahs}</strong> B
              </span>
            </div>

            <div className="text-right">
              <span
                className={`font-numeric text-xl font-extrabold leading-none ${
                  isFirst ? 'text-[var(--sp-red)]' : 'text-white'
                }`}
              >
                {row.totalPoints}
              </span>
              <span className="ml-1 text-[10px] font-bold uppercase tracking-widest text-[var(--sp-muted)]">
                PTS
              </span>
            </div>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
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
        <div className="flex items-center gap-2">
          <span className="sp-blood-dot h-2 w-2 rounded-full bg-[var(--sp-red)]" />
          <span
            className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#f2eae3]"
            style={{ fontFamily: 'var(--font-cinema)' }}
          >
            {poolName} &middot; Top {advancingCount} Survivors
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
          Advancing to Grand Finals
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {topFour.map((row, idx) => (
          <SurvivorPhysicsCard key={row.teamId} row={row} index={idx} />
        ))}
      </div>
    </div>
  );
}

export function PoolLeaderboardView({
  poolLeaderboards,
  rows = [],
  topPlayers = [],
  compact = false,
  searchable = false,
  defaultPool = 'all',
}: PoolLeaderboardViewProps) {
  const tabInstanceId = useId();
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

  const tabs = useMemo(
    () => [
      { id: 'all', label: pools.length === 1 ? pools[0].poolName : `All ${pools.length} Pools`, count: pools.length === 1 ? pools[0].rows.length : (null as number | null) },
      ...(pools.length > 1
        ? pools.map((p) => ({
            id: String(p.groupNo),
            label: p.poolName,
            count: p.rows.length,
          }))
        : []),
      ...(topPlayers.length > 0
        ? [{ id: 'fraggers', label: 'Top Fraggers', count: topPlayers.length }]
        : []),
    ],
    [pools, topPlayers.length]
  );

  return (
    <div className="space-y-8">
      {/* Sleek Horror-Blood Protocol Strip (lightweight editorial header, no heavy box) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="relative py-3"
      >
        <span
          aria-hidden="true"
          className="sp-blood-hairline pointer-events-none absolute inset-x-0 top-0 h-[1px]"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <Skull className="h-4 w-4 shrink-0 text-[var(--sp-red)]" />
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span
                className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]"
                style={{ fontFamily: 'var(--font-cinema)' }}
              >
                Bloodbath Cut
              </span>
              <p className="text-xs text-white/85 sm:text-sm">
                Top <strong className="text-white">4 squads</strong> from{' '}
                <span className="text-white/95">Pool A, Pool B &amp; Pool C</span> survive to{' '}
                <strong className="text-[var(--sp-red)]">Grand Finals</strong>.
              </p>
            </div>
          </div>

          <span className="font-numeric inline-flex items-center gap-2 rounded-full border border-[#780e1c]/70 bg-[#0d0306] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
            <span className="sp-blood-dot h-1.5 w-1.5 rounded-full bg-[var(--sp-red)]" />
            12 Finals Slots
          </span>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"
        />
      </motion.div>

      {/* Spring-Physics Sliding Pool Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#080405]/90 p-1 backdrop-blur-md">
        {tabs.map((tab) => {
          const isActive = selectedPool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedPool(tab.id)}
              className={`relative cursor-pointer rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${
                isActive ? 'text-white' : 'text-[var(--sp-muted)] hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={`pool-tab-pill-${tabInstanceId}`}
                  transition={{ type: 'spring', stiffness: 450, damping: 32, mass: 0.75 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-[#8b0016] via-[var(--sp-red)] to-[#b9152c] shadow-[0_0_20px_rgba(255,40,70,0.45)]"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`font-numeric text-[10px] ${
                      isActive ? 'text-white/90' : 'text-white/45'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Pool Sections with AnimatePresence Spring Transitions */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={selectedPool}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="space-y-12"
        >
          {selectedPool === 'fraggers' ? (
            <section className="relative">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#780e1c]/45 pb-3">
                <div className="flex items-baseline gap-3">
                  <h3
                    className="flex items-center gap-2.5 text-2xl font-extrabold uppercase tracking-[0.06em] text-white md:text-3xl"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    <Crosshair className="h-5 w-5 text-[var(--sp-red)]" />
                    TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
                  </h3>
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)]">
                    Individual Elimination Leaders
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]">
                  Ranked by Kills &amp; Damage
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {topPlayers.map((p, idx) => {
                  const isFirst = idx === 0;
                  return (
                    <motion.div
                      key={p.playerId}
                      initial={{ opacity: 0, y: 18, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 24,
                        delay: idx * 0.04,
                      }}
                      whileHover={{ y: -5, scale: 1.02 }}
                      className={`sp-survivor-glass relative rounded-xl border p-4 ${
                        isFirst
                          ? 'border-[var(--sp-red)]/70 shadow-[0_12px_32px_rgba(255,40,70,0.2)]'
                          : 'border-white/10 hover:border-[var(--sp-red)]/45'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-2 right-2 select-none font-display text-5xl leading-none text-white/[0.04]"
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="relative z-10 flex items-center justify-between text-xs">
                        <span
                          className={`font-numeric font-extrabold ${
                            isFirst ? 'text-[var(--sp-red)]' : 'text-white'
                          }`}
                        >
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                          [{p.teamTag}]
                        </span>
                      </div>
                      <p
                        className="relative z-10 mt-2.5 truncate text-base font-bold uppercase text-white"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        {p.ign}
                      </p>
                      {p.realName && p.realName.toLowerCase() !== p.ign.toLowerCase() && (
                        <p className="relative z-10 truncate text-[11px] text-[var(--sp-muted)]">
                          {p.realName}
                        </p>
                      )}
                      <div className="relative z-10 mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5 font-numeric text-xs">
                        <span className="font-extrabold text-[var(--sp-red)]">
                          {p.kills} Kills
                        </span>
                        <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          ) : (
            visiblePools.map((pool) => {
            const advancing = pool.advancingCount || 4;
            const displayRows =
              compact && selectedPool === 'all' ? pool.rows.slice(0, 6) : pool.rows;

            return (
              <section key={pool.id} className="relative">
                {/* Clean Editorial Pool Header */}
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#780e1c]/45 pb-3">
                  <div className="flex items-baseline gap-3">
                    <h3
                      className="text-2xl font-extrabold uppercase tracking-[0.06em] text-white md:text-3xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {pool.poolName}
                    </h3>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)]">
                      {pool.squadCount > 0 ? `${pool.squadCount} Squads` : 'Qualifier Bracket'}
                    </span>
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]">
                    Top {advancing} Qualify &rarr; Finals
                  </span>
                </div>

                {pool.rows.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#780e1c]/45 bg-[#080305]/60 px-6 py-10 text-center">
                    <p
                      className="text-sm font-bold uppercase tracking-[0.14em] text-[#f2eae3]"
                      style={{ fontFamily: 'var(--font-cinema)' }}
                    >
                      {pool.poolName} &middot; Awaiting Bloodshed
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--sp-muted)]">
                      Match 1 (Bermuda) &amp; Match 2 (Purgatory) standings will populate here once
                      scored.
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
              </section>
            );
          })
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
