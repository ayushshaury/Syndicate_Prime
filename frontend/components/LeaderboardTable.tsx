'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Search } from 'lucide-react';
import { LeaderboardRow } from '@/lib/types';

function getSampleMatchBreakdown(row: LeaderboardRow) {
  const maps = ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine'];
  const count = Math.max(1, Math.min(4, row.matchesPlayed || 2));
  return Array.from({ length: count }).map((_, idx) => {
    const kills = Math.max(1, Math.round(row.kills / count) + (idx === 0 ? 1 : 0));
    const place = idx === 0 && row.booyahs > 0 ? 1 : ((row.rank + idx) % 6) + 1;
    const placePts = place === 1 ? 12 : Math.max(0, 11 - place);
    return {
      matchNo: idx + 1,
      map: maps[idx % maps.length],
      placement: place,
      kills,
      points: placePts + kills,
    };
  });
}

export function LeaderboardTable({
  rows,
  compact = false,
  searchable = false,
  qualifyingCount = 0,
}: {
  rows: LeaderboardRow[];
  compact?: boolean;
  searchable?: boolean;
  qualifyingCount?: number;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#080405]/80 p-8 text-center text-sm text-[var(--sp-muted)]">
        No match standings published yet.
      </div>
    );
  }

  const filtered = query.trim()
    ? rows.filter(
        (r) =>
          r.teamName.toLowerCase().includes(query.toLowerCase()) ||
          r.teamTag.toLowerCase().includes(query.toLowerCase())
      )
    : rows;

  const colSpanCount = compact ? 10 : 11;

  return (
    <div>
      {searchable && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find squad or tag..."
              className="w-full rounded-full border border-white/10 bg-white/[0.03] py-1.5 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)] focus:outline-none"
            />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
            Tap any squad for M1 &amp; M2 splits
          </span>
        </div>
      )}

      <div className="relative overflow-x-auto rounded-xl border border-white/[0.08] bg-[#070304]/85 backdrop-blur-md">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--sp-red)]/60 to-transparent"
        />
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] bg-black/50 text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">
              <th className="w-16 px-4 py-3 text-[var(--sp-red)]">Rank</th>
              <th className="px-4 py-3">Squad</th>
              {!compact && <th className="px-4 py-3 text-right">Matches</th>}
              <th className="px-4 py-3 text-right">M1</th>
              <th className="px-4 py-3 text-right">M2</th>
              <th className="px-4 py-3 text-right">Booyah</th>
              <th className="px-4 py-3 text-right">Place</th>
              <th className="px-4 py-3 text-right">Kills</th>
              <th className="px-4 py-3 text-right">Damage</th>
              <th className="px-4 py-3 text-right text-white">Total</th>
              <th className="w-10 px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((row, rowIdx) => {
              const isQualifying = qualifyingCount > 0 && row.rank <= qualifyingCount;
              const showCutoffAfter =
                qualifyingCount > 0 &&
                row.rank === qualifyingCount &&
                rowIdx < filtered.length - 1;
              const isExpanded = expandedId === row.teamId;
              const match1 =
                row.matchHistory?.find((m) => m.matchNo === 1) ?? row.matchHistory?.[0];
              const match2 =
                row.matchHistory?.find((m) => m.matchNo === 2) ?? row.matchHistory?.[1];
              const teamDamage =
                row.totalDamage ??
                row.matchHistory?.reduce((sum, m) => sum + (m.damage || 0), 0) ??
                0;
              const breakdown = isExpanded
                ? row.matchHistory && row.matchHistory.length > 0
                  ? row.matchHistory
                  : getSampleMatchBreakdown(row)
                : [];

              return (
                <React.Fragment key={row.teamId}>
                  <motion.tr
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 360,
                      damping: 28,
                      delay: Math.min(rowIdx, 12) * 0.025,
                    }}
                    onClick={() => setExpandedId(isExpanded ? null : row.teamId)}
                    className={`group cursor-pointer transition-colors duration-200 hover:bg-[#1a0509]/70 ${
                      isQualifying
                        ? 'sp-qualify-row'
                        : row.rank === 1
                        ? 'bg-[var(--sp-red)]/[0.08]'
                        : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`font-numeric inline-flex items-center text-xs font-extrabold tracking-wider ${
                          row.rank === 1
                            ? 'text-[var(--sp-red)] drop-shadow-[0_0_8px_rgba(255,40,70,0.65)]'
                            : isQualifying
                            ? 'text-white'
                            : 'text-[var(--sp-muted)]'
                        }`}
                      >
                        #{String(row.rank).padStart(2, '0')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/teams/${row.teamSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex flex-wrap items-center gap-2.5 font-semibold text-white transition-colors group-hover:text-[#ffd6dc]"
                      >
                        <span className="font-numeric inline-flex h-6 min-w-[2.4rem] items-center justify-center rounded border border-white/10 bg-black/70 px-1.5 text-[11px] font-bold text-[var(--sp-red)]">
                          {row.teamTag}
                        </span>
                        <span className="tracking-wide">{row.teamName}</span>
                        {isQualifying && (
                          <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-white/75">
                            <span className="sp-blood-dot h-1.5 w-1.5 rounded-full bg-[var(--sp-red)]" />
                            Finals
                          </span>
                        )}
                      </Link>
                    </td>
                    {!compact && (
                      <td className="font-numeric px-4 py-3 text-right text-xs text-[var(--sp-muted)]">
                        {row.matchesPlayed}
                      </td>
                    )}
                    <td
                      className={`font-numeric px-4 py-3 text-right text-xs font-semibold ${
                        match1?.placement === 1 ? 'text-[var(--sp-red)]' : 'text-white/85'
                      }`}
                    >
                      {match1?.placement ? `#${match1.placement}` : '—'}
                    </td>
                    <td
                      className={`font-numeric px-4 py-3 text-right text-xs font-semibold ${
                        match2?.placement === 1 ? 'text-[var(--sp-red)]' : 'text-white/85'
                      }`}
                    >
                      {match2?.placement ? `#${match2.placement}` : '—'}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-xs font-semibold text-white">
                      {row.booyahs}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-xs text-[var(--sp-muted)]">
                      {row.placementPoints}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-xs font-semibold text-white">
                      {row.kills}
                    </td>
                    <td className="font-numeric px-4 py-3 text-right text-xs text-[var(--sp-muted)]">
                      {teamDamage}
                    </td>
                    <td
                      className={`font-numeric px-4 py-3 text-right text-sm font-extrabold ${
                        row.rank === 1 || isQualifying ? 'text-[var(--sp-red)]' : 'text-white'
                      }`}
                    >
                      {row.totalPoints}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                        className="inline-flex"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-colors ${
                            isExpanded ? 'text-[var(--sp-red)]' : 'text-[var(--sp-muted)]'
                          }`}
                        />
                      </motion.div>
                    </td>
                  </motion.tr>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <tr className="bg-black/65">
                        <td colSpan={colSpanCount} className="p-0">
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                            className="overflow-hidden"
                          >
                            <div className="grid gap-3 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
                              {breakdown.map((m, idx) => (
                                <motion.div
                                  key={`${m.matchNo}-${idx}`}
                                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 350,
                                    damping: 25,
                                    delay: idx * 0.04,
                                  }}
                                  className="rounded-lg border border-white/[0.08] bg-[#0b0406] p-3 text-xs"
                                >
                                  <div className="flex items-center justify-between text-[var(--sp-muted)]">
                                    <span className="font-bold uppercase tracking-wider text-white">
                                      Match {m.matchNo}
                                    </span>
                                    <span className="text-[11px] uppercase tracking-wider text-[var(--sp-red)]">
                                      {m.map}
                                    </span>
                                  </div>
                                  <div className="mt-2 flex items-center justify-between font-numeric">
                                    <span className="text-white/85">Place #{m.placement}</span>
                                    <span className="text-white/85">{m.kills} Kills</span>
                                    <span className="font-bold text-[var(--sp-red)]">
                                      {m.points} pts
                                    </span>
                                  </div>
                                  {'playerStats' in m &&
                                    Array.isArray(m.playerStats) &&
                                    m.playerStats.length > 0 && (
                                      <div className="mt-2 space-y-1 border-t border-white/[0.08] pt-2 text-[11px] text-[var(--sp-muted)]">
                                        {m.playerStats.map((ps) => (
                                          <div
                                            key={ps.ign}
                                            className="flex items-center justify-between"
                                          >
                                            <span className="truncate">{ps.ign}</span>
                                            <span className="font-numeric font-semibold text-white">
                                              {ps.kills}K
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                </motion.div>
                              ))}
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>

                  {showCutoffAfter && (
                    <tr>
                      <td colSpan={colSpanCount} className="p-0">
                        <div className="relative flex items-center justify-center py-2">
                          <span
                            aria-hidden="true"
                            className="sp-blood-hairline pointer-events-none absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 opacity-75"
                          />
                          <span
                            className="relative z-10 bg-[#070304] px-4 text-[10px] font-bold uppercase tracking-[0.26em] text-[#f2eae3]"
                            style={{ fontFamily: 'var(--font-cinema)' }}
                          >
                            Top {qualifyingCount} Advance &middot; Cutoff Line
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
