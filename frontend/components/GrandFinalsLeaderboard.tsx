'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Crown, Search, Skull } from 'lucide-react';
import { LeaderboardRow } from '@/lib/types';
import { TopPlayerEntry } from './PoolLeaderboardView';
import { LeaderboardTable } from './LeaderboardTable';

interface GrandFinalsLeaderboardProps {
  rows: LeaderboardRow[];
  topPlayers?: TopPlayerEntry[];
  compact?: boolean;
}

const FINALS_EMBERS = [
  { left: '10%', top: '24%', delay: 0, duration: 4.8, size: 4 },
  { left: '24%', top: '38%', delay: 1.2, duration: 5.4, size: 3 },
  { left: '42%', top: '18%', delay: 0.5, duration: 4.5, size: 3 },
  { left: '62%', top: '22%', delay: 1.6, duration: 5.2, size: 4 },
  { left: '78%', top: '36%', delay: 0.8, duration: 4.9, size: 3 },
  { left: '90%', top: '20%', delay: 2.0, duration: 5.6, size: 4 },
];

function LaurelWreathSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 36" fill="none" aria-hidden="true" className={className}>
      <path
        d="M15 29C9.5 26 6 20 6 13.5C6 9.5 8 6.5 10.5 5M14 25C10.5 23 8.5 19.5 8.5 15.5M12.5 19.5C9.5 18.5 8 16 8 13M12 14C9.5 13 8.5 10.8 9 8.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M33 29C38.5 26 42 20 42 13.5C42 9.5 40 6.5 37.5 5M34 25C37.5 23 39.5 19.5 39.5 15.5M35.5 19.5C38.5 18.5 40 16 40 13M36 14C38.5 13 39.5 10.8 39 8.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PodiumRankColumn({
  row,
  place,
}: {
  row: LeaderboardRow | undefined;
  place: 1 | 2 | 3;
}) {
  if (!row) {
    return <div className="flex-1" />;
  }

  const isFirst = place === 1;
  const isSecond = place === 2;

  const pillarHeight = isFirst
    ? 'h-48 sm:h-56'
    : isSecond
    ? 'h-36 sm:h-44'
    : 'h-28 sm:h-36';

  const pillarGradient = isFirst
    ? 'from-[#ff2846] via-[#8b0016] to-[#050102]'
    : isSecond
    ? 'from-[#a60c22] via-[#3a020a] to-[#050102]'
    : 'from-[#7a0717] via-[#260207] to-[#050102]';

  const delay = isFirst ? 0.06 : isSecond ? 0.16 : 0.24;

  return (
    <motion.div
      initial={{ opacity: 0, y: 34, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22, delay }}
      className={`flex flex-1 flex-col items-center ${isFirst ? 'z-20' : 'z-10'}`}
    >
      {/* Floating Black / Red / White Squad Crest above pillar */}
      <Link
        href={`/teams/${row.teamSlug}`}
        className="group mb-3 flex flex-col items-center text-center"
      >
        <motion.div
          whileHover={{ y: -5, scale: 1.06 }}
          transition={{ type: 'spring', stiffness: 380, damping: 20 }}
          className={`relative flex items-center justify-center rounded-2xl transition-shadow ${
            isFirst
              ? 'h-16 w-16 border-2 border-white/85 bg-gradient-to-b from-[#2c0309] via-[#110204] to-[#040102] shadow-[0_0_36px_rgba(255,40,70,0.65),0_12px_28px_rgba(0,0,0,0.95)] sm:h-20 sm:w-20'
              : 'h-14 w-14 border border-white/25 bg-gradient-to-b from-[#1a0307] to-[#060102] shadow-[0_10px_24px_rgba(0,0,0,0.85),0_0_18px_rgba(185,21,44,0.28)] group-hover:border-[#ff2846] sm:h-16 sm:w-16'
          }`}
        >
          {isFirst && (
            <span className="absolute -top-3.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-[#ff2846] shadow-[0_0_16px_rgba(255,40,70,0.95)]">
              <Crown className="h-3.5 w-3.5 text-white" />
            </span>
          )}
          <span
            className={`font-numeric font-extrabold tracking-wider ${
              isFirst
                ? 'text-base text-white drop-shadow-[0_0_10px_rgba(255,40,70,0.8)] sm:text-lg'
                : 'text-xs text-[#f5ede6] sm:text-sm'
            }`}
          >
            {row.teamTag}
          </span>
          {/* Subtle blood drop hanging beneath #1 badge */}
          {isFirst && (
            <svg
              aria-hidden="true"
              viewBox="0 0 12 16"
              className="pointer-events-none absolute -bottom-3 h-3.5 w-3"
            >
              <path d="M6 0 C6 0 10 6 10 10 A4 4 0 1 1 2 10 C2 6 6 0 6 0 Z" fill="#b8071e" />
            </svg>
          )}
        </motion.div>

        <p
          className={`mt-3 max-w-[120px] truncate font-bold uppercase tracking-[0.05em] text-white transition-colors group-hover:text-[#ff2846] sm:max-w-[175px] ${
            isFirst ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
          }`}
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          {row.teamName}
        </p>
        <p className="font-numeric mt-0.5 text-xs font-extrabold text-white sm:text-sm">
          {row.totalPoints}{' '}
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff2846]">
            PTS
          </span>
        </p>
      </Link>

      {/* Stepped Chamfered Black & Blood Pillar */}
      <div
        className={`relative w-full overflow-hidden rounded-t-xl border-x border-white/15 bg-gradient-to-b ${pillarGradient} ${pillarHeight} shadow-[0_-12px_40px_rgba(255,40,70,0.28)]`}
        style={{
          clipPath: isFirst
            ? 'polygon(6% 0%, 94% 0%, 100% 10%, 100% 100%, 0% 100%, 0% 10%)'
            : 'polygon(8% 0%, 92% 0%, 100% 12%, 100% 100%, 0% 100%, 0% 12%)',
        }}
      >
        {/* Crisp white & crimson specular top bevel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/85 to-transparent"
        />

        {/* Deep obsidian center shadow & blood sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(255,255,255,0.2),transparent_52%)]"
        />

        <div className="relative z-10 flex flex-col items-center pt-4 sm:pt-5">
          {/* 3-star rank accent */}
          <div className="flex items-center gap-1 text-[9px] text-white/85">
            <span>&#9733;</span>
            <span className="-translate-y-0.5 text-[11px] text-white">&#9733;</span>
            <span>&#9733;</span>
          </div>

          <div className="relative mt-1 flex items-center justify-center">
            {isFirst && (
              <LaurelWreathSvg className="h-14 w-16 text-white/45 sm:h-16 sm:w-20" />
            )}
            <span
              className={`font-display select-none leading-none text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] ${
                isFirst ? 'absolute text-4xl sm:text-5xl' : 'text-3xl text-white/85 sm:text-4xl'
              }`}
            >
              {place}
            </span>
          </div>

          <p className="font-numeric mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
            {row.kills}K &middot; {row.booyahs}B
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export function GrandFinalsLeaderboard({
  rows,
  topPlayers = [],
  compact = false,
}: GrandFinalsLeaderboardProps) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = useId().replace(/:/g, '');
  const dripGradId = `spFinalsDrip-${rawId}`;
  const crackGradId = `spFinalsCrack-${rawId}`;
  const [viewTab, setViewTab] = useState<'standings' | 'table' | 'fraggers'>('standings');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  if (!rows || rows.length === 0) {
    return null;
  }

  const first = rows[0];
  const second = rows[1];
  const third = rows[2];

  const remainingRows = query.trim()
    ? rows.filter(
        (r) =>
          r.teamName.toLowerCase().includes(query.toLowerCase()) ||
          r.teamTag.toLowerCase().includes(query.toLowerCase())
      )
    : rows.slice(3);

  const tabs = [
    { id: 'standings' as const, label: 'Finals Standings' },
    { id: 'table' as const, label: 'M1–M6 Breakdown' },
    ...(topPlayers.length > 0
      ? [{ id: 'fraggers' as const, label: `Top Fraggers (${topPlayers.length})` }]
      : []),
  ];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#780e1c]/65 bg-[#040102] shadow-[0_32px_90px_rgba(0,0,0,0.95),0_0_50px_rgba(140,0,20,0.22)]">
      {/* Pitch-Black + Arterial Crimson Radial Spotlight & Sunburst */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[470px] bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,40,70,0.36)_0%,rgba(120,0,18,0.26)_42%,rgba(4,1,2,0)_76%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-35"
        style={{
          background:
            'repeating-conic-gradient(from 180deg at 50% 6%, rgba(255,40,70,0.2) 0deg 9deg, transparent 9deg 25deg)',
          maskImage: 'linear-gradient(to bottom, black 22%, transparent 96%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 22%, transparent 96%)',
        }}
      />

      {/* Ambient Floating Blood Embers */}
      {!prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {FINALS_EMBERS.map((ember, idx) => (
            <motion.span
              key={idx}
              animate={{
                y: [0, -48, -95],
                opacity: [0, 0.85, 0],
                scale: [0.7, 1.15, 0.5],
              }}
              transition={{
                duration: ember.duration,
                repeat: Infinity,
                delay: ember.delay,
                ease: 'easeOut',
              }}
              className="absolute rounded-full bg-[#ff2846] shadow-[0_0_10px_#ff2846]"
              style={{
                left: ember.left,
                top: ember.top,
                width: ember.size,
                height: ember.size,
              }}
            />
          ))}
        </div>
      )}

      {/* Subtle Gothic Skull Watermarks in Corners */}
      <Skull
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 top-6 h-40 w-40 rotate-[14deg] text-[#ff2846]/[0.05]"
      />
      <Skull
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 top-10 h-44 w-44 -rotate-[14deg] text-white/[0.03]"
      />

      {/* Top Crimson Fracture Edge + Dripping Blood SVG */}
      <span
        aria-hidden="true"
        className="sp-blood-hairline pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 600 32"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 top-0 z-20 h-7 w-full overflow-visible opacity-90"
      >
        <defs>
          <linearGradient id={dripGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9112b" />
            <stop offset="60%" stopColor="#7a0011" />
            <stop offset="100%" stopColor="#2c0005" />
          </linearGradient>
        </defs>
        <path
          d="M52 0 C55 0 57 3 57 6 C56 13 54 21 56 26 C58 29 61 27 60 21 C59 15 61 6 62 0 Z M184 0 C186 0 188 2 188 5 C187 10 185 16 187 20 C189 22 191 20 190 15 C189 10 191 5 192 0 Z M418 0 C421 0 423 3 423 6 C422 13 419 22 421.5 27 C423.5 30 427 28 425.5 21 C424 14 426 6 427 0 Z M540 0 C542 0 544 2 544 4 C543 9 541 15 543 18 C544.5 20 547 19 546 15 C545 11 546 4 547 0 Z"
          fill={`url(#${dripGradId})`}
        />
        {!prefersReducedMotion && (
          <>
            <motion.circle
              cx="57.5"
              cy="27"
              r="1.7"
              fill="#b8071e"
              animate={{ cy: [27, 52], opacity: [0.95, 0], r: [1.7, 0.9] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeIn', repeatDelay: 2.0 }}
            />
            <motion.circle
              cx="423"
              cy="28"
              r="1.8"
              fill="#9e0418"
              animate={{ cy: [28, 56], opacity: [0.95, 0], r: [1.8, 1] }}
              transition={{
                duration: 3.1,
                repeat: Infinity,
                ease: 'easeIn',
                delay: 1.2,
                repeatDelay: 2.4,
              }}
            />
          </>
        )}
      </svg>

      {/* Syndicate Prime Horror-Blood Header */}
      <div className="relative z-10 flex flex-col items-center px-6 pt-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/75 px-3.5 py-1">
          <span className="sp-blood-dot h-2 w-2 rounded-full bg-[var(--sp-red)]" />
          <span
            className="text-[10px] font-bold uppercase tracking-[0.26em] text-white"
            style={{ fontFamily: 'var(--font-cinema)' }}
          >
            Syndicate Prime &middot; Grand Finals
          </span>
        </div>

        <h2
          className="relative mt-4 max-w-3xl text-2xl font-bold uppercase leading-tight tracking-[0.08em] sm:text-4xl"
          style={{ fontFamily: 'var(--font-cinema)' }}
        >
          <span className="bg-gradient-to-b from-[#ffffff] via-[#e2d2cc] to-[#8a7573] bg-clip-text text-transparent drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]">
            DOMINATION SERIES:{' '}
          </span>
          <span className="relative inline-block text-[#ff2846] drop-shadow-[0_0_24px_rgba(255,40,70,0.6)]">
            EXTREME RULES EDITION
            {/* Jagged Crimson Blood Slash Through Title */}
            <svg
              aria-hidden="true"
              viewBox="0 0 280 24"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -inset-x-2 top-1/2 h-6 w-[calc(100%+16px)] -translate-y-1/2 overflow-visible"
            >
              <defs>
                <linearGradient id={crackGradId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8a0314" stopOpacity="0.2" />
                  <stop offset="35%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="65%" stopColor="#ff2846" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#5c000b" stopOpacity="0.25" />
                </linearGradient>
              </defs>
              <path
                d="M4 16 L76 11 L122 14 L196 8 L276 5"
                fill="none"
                stroke={`url(#${crackGradId})`}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h2>

        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.22em] text-white/65">
          Grand Finale Standings &middot; 12 Survivors &middot; 6 Maps
        </p>
      </div>

      {/* 3-Column Stepped Black & Blood Podium (2 - 1 - 3) */}
      <div className="relative z-10 mx-auto mt-8 flex max-w-3xl items-end gap-2 px-4 sm:gap-4 sm:px-8">
        <PodiumRankColumn row={second} place={2} />
        <PodiumRankColumn row={first} place={1} />
        <PodiumRankColumn row={third} place={3} />
      </div>

      {/* Overlapping Pitch-Black Obsidian Bottom Sheet */}
      <div className="relative z-20 -mt-8 rounded-t-3xl border-t border-white/20 bg-[#060203]/96 px-4 pb-6 pt-5 shadow-[0_-20px_60px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:px-7">
        {/* Top white-to-crimson sheet rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#ff2846]/80 to-transparent"
        />

        {/* Sheet Tabs + Optional Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/85 p-1">
            {tabs.map((t) => {
              const isActive = viewTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setViewTab(t.id)}
                  className={`relative cursor-pointer rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
                    isActive ? 'text-white' : 'text-[var(--sp-muted)] hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`finals-sheet-tab-${rawId}`}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#7a0012] via-[#ff2846] to-[#9e0418] shadow-[0_0_18px_rgba(255,40,70,0.5)]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          {viewTab === 'standings' && !compact && (
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter finalist..."
                className="w-full rounded-full border border-white/15 bg-black/60 py-1.5 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Sheet Body */}
        <AnimatePresence mode="wait">
          {viewTab === 'standings' && (
            <motion.div
              key="standings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="mt-4 space-y-2.5"
            >
              {remainingRows.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--sp-muted)]">
                  {query.trim()
                    ? `No Grand Finals squads match "${query}".`
                    : 'Top 3 finalists displayed on the podium above.'}
                </div>
              ) : (
                remainingRows.map((row, idx) => {
                  const isExpanded = expandedId === row.teamId;
                  const teamDamage =
                    row.totalDamage ??
                    row.matchHistory?.reduce((sum, m) => sum + (m.damage || 0), 0) ??
                    0;
                  return (
                    <motion.div
                      key={row.teamId}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 26,
                        delay: idx * 0.035,
                      }}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#120407] via-[#0a0305] to-[#060203] transition-all hover:border-[#ff2846]/60 hover:shadow-[0_0_24px_rgba(255,40,70,0.16)]"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setExpandedId(isExpanded ? null : row.teamId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedId(isExpanded ? null : row.teamId);
                          }
                        }}
                        className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          {/* Black/Red/White Laurel Rank Crest */}
                          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ff2846]/35 bg-black">
                            <LaurelWreathSvg className="h-8 w-8 text-[#ff2846]/55" />
                            <span className="font-numeric absolute text-xs font-extrabold text-white">
                              {row.rank}
                            </span>
                          </div>

                          {/* Squad Tag Crest */}
                          <Link
                            href={`/teams/${row.teamSlug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-numeric hidden h-10 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#1a0308] text-xs font-bold text-[#ff2846] hover:border-[#ff2846] sm:flex"
                          >
                            {row.teamTag}
                          </Link>

                          <div className="min-w-0">
                            <Link
                              href={`/teams/${row.teamSlug}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block truncate text-sm font-bold uppercase tracking-[0.04em] text-white hover:text-[#ff2846] sm:text-base"
                              style={{ fontFamily: 'var(--font-heading)' }}
                            >
                              {row.teamName}
                            </Link>
                            <p className="font-numeric mt-0.5 truncate text-[11px] text-white/60">
                              <span className="text-[#ff4d63]">[{row.teamTag}]</span> &middot;{' '}
                              {row.kills} Kills &middot; {row.booyahs} Booyah &middot; {teamDamage}{' '}
                              DMG
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-numeric text-base font-extrabold text-white sm:text-lg">
                            {row.totalPoints}{' '}
                            <span className="text-[10px] font-bold text-[#ff2846]">PTS</span>
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-white/50 transition-transform ${
                              isExpanded ? 'rotate-180 text-[#ff2846]' : ''
                            }`}
                          />
                        </div>
                      </div>

                      <AnimatePresence initial={false}>
                        {isExpanded && row.matchHistory && row.matchHistory.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                            className="overflow-hidden border-t border-white/[0.08] bg-black/75"
                          >
                            <div className="grid gap-2.5 p-4 sm:grid-cols-3 lg:grid-cols-6">
                              {row.matchHistory.map((m, mIdx) => (
                                <div
                                  key={`${m.matchNo}-${mIdx}`}
                                  className="rounded-lg border border-white/10 bg-[#0b0305] p-2.5 text-xs"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-white/60">
                                    <span className="font-bold text-white">M{m.matchNo}</span>
                                    <span className="text-[#ff2846]">{m.map}</span>
                                  </div>
                                  <div className="font-numeric mt-1.5 flex items-center justify-between text-[11px]">
                                    <span className="text-white/90">#{m.placement}</span>
                                    <span className="text-white/90">{m.kills}K</span>
                                    <span className="font-bold text-[#ff2846]">
                                      {m.points}p
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })
              )}
            </motion.div>
          )}

          {viewTab === 'table' && (
            <motion.div
              key="table"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="mt-4"
            >
              <LeaderboardTable rows={rows} searchable={!compact} compact={compact} />
            </motion.div>
          )}

          {viewTab === 'fraggers' && (
            <motion.div
              key="fraggers"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              {topPlayers.map((p, idx) => (
                <div
                  key={p.playerId}
                  className={`sp-survivor-glass relative rounded-xl border p-4 ${
                    idx === 0
                      ? 'border-[#ff2846] shadow-[0_12px_30px_rgba(255,40,70,0.28)]'
                      : 'border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-numeric font-extrabold ${
                        idx === 0 ? 'text-[#ff2846]' : 'text-white'
                      }`}
                    >
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-numeric text-[10px] font-bold text-[#ff2846]">
                      [{p.teamTag}]
                    </span>
                  </div>
                  <p
                    className="mt-2 truncate text-sm font-bold uppercase text-white"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {p.ign}
                  </p>
                  <div className="font-numeric mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                    <span className="font-extrabold text-[#ff2846]">{p.kills} Kills</span>
                    <span className="text-white/60">{p.damage} DMG</span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
