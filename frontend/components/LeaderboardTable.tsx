'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Crown, Search } from 'lucide-react';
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
      <div className="sp-card p-8 text-center text-sm text-[var(--sp-muted)]">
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

  return (
    <div>
      {searchable && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter squad or tag..."
              className="w-full rounded-full border border-[var(--sp-red)]/30 bg-white/[0.04] py-2 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
            />
          </div>
          <span className="text-[11px] uppercase tracking-widest text-[#ffb020]">
            Click any row for match breakdown
          </span>
        </div>
      )}

      <div className="sp-card overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#080607]/70 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
              <th className="w-16 px-4 py-3.5">Rank</th>
              <th className="px-4 py-3.5">Squad</th>
              {!compact && <th className="px-4 py-3.5 text-right">Matches</th>}
              <th className="px-4 py-3.5 text-right">M1 Place</th>
              <th className="px-4 py-3.5 text-right">M2 Place</th>
              <th className="px-4 py-3.5 text-right">Booyah</th>
              <th className="px-4 py-3.5 text-right">Place Pts</th>
              <th className="px-4 py-3.5 text-right">Kills</th>
              <th className="px-4 py-3.5 text-right">Damage</th>
              <th className="px-4 py-3.5 text-right">Total</th>
              <th className="w-10 px-3 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sp-line)]">
            {filtered.map((row, rowIdx) => {
              const isTop3 = row.rank <= 3;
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
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : row.teamId)}
                    style={
                      isQualifying
                        ? { animationDelay: `${Math.min(row.rank - 1, 3) * 70}ms` }
                        : undefined
                    }
                    className={`cursor-pointer transition-colors hover:bg-[var(--sp-soft-black)]/65 ${
                      isQualifying
                        ? 'sp-qualify-row'
                        : row.rank === 1
                        ? 'bg-[var(--sp-red)]/10'
                        : ''
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-numeric inline-flex h-7 w-7 items-center justify-center text-xs font-bold ${
                          row.rank === 1
                            ? 'bg-gradient-to-br from-[var(--sp-red)] to-[#ffb020] text-white shadow-[0_0_12px_rgba(255,40,70,0.5)]'
                            : isQualifying
                            ? 'border border-[#ffb020]/70 bg-[#ffb020]/15 text-[#ffb020] shadow-[0_0_10px_rgba(255,176,32,0.25)]'
                            : isTop3
                            ? 'border border-[var(--sp-red)] text-white'
                            : 'text-[var(--sp-muted)]'
                        }`}
                      >
                        #{row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/teams/${row.teamSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex flex-wrap items-center gap-2.5 font-semibold text-white hover:text-[var(--sp-red)]"
                      >
                        <span className="inline-flex h-7 w-10 items-center justify-center border border-[var(--sp-line)] bg-[var(--sp-black)] font-numeric text-xs font-bold text-[var(--sp-red)]">
                          {row.teamTag}
                        </span>
                        <span>{row.teamName}</span>
                        {isQualifying && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#ffb020]">
                            <Crown className="h-2.5 w-2.5" />
                            Finals Qualifier
                          </span>
                        )}
                      </Link>
                    </td>
                    {!compact && (
                      <td className="font-numeric px-4 py-3.5 text-right text-[var(--sp-muted)]">
                        {row.matchesPlayed}
                      </td>
                    )}
                    <td className="font-numeric px-4 py-3.5 text-right font-semibold text-[#ffb020]">
                      {match1?.placement ? `#${match1.placement}` : '—'}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right font-semibold text-[#ffb020]">
                      {match2?.placement ? `#${match2.placement}` : '—'}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right font-semibold text-white">
                      {row.booyahs}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right text-[var(--sp-muted)]">
                      {row.placementPoints}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right text-white">
                      {row.kills}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right text-[var(--sp-muted)]">
                      {teamDamage}
                    </td>
                    <td className="font-numeric px-4 py-3.5 text-right text-base font-bold text-[var(--sp-red)]">
                      {row.totalPoints}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <ChevronDown
                        className={`h-4 w-4 text-[var(--sp-muted)] transition-transform ${
                          isExpanded ? 'rotate-180 text-[var(--sp-red)]' : ''
                        }`}
                      />
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[var(--sp-black)]/80">
                      <td colSpan={compact ? 10 : 11} className="px-6 py-4">
                        <div className="grid gap-2 sm:grid-cols-4">
                          {breakdown.map((m, idx) => (
                            <div
                              key={`${m.matchNo}-${idx}`}
                              className="rounded border border-[var(--sp-line)] bg-[var(--sp-deep-black)] p-3 text-xs"
                            >
                              <div className="flex items-center justify-between text-[var(--sp-muted)]">
                                <span className="font-bold uppercase tracking-wider text-white">
                                  Match {m.matchNo}
                                </span>
                                <span>{m.map}</span>
                              </div>
                              <div className="mt-2 flex items-center justify-between font-numeric">
                                <span>Place #{m.placement}</span>
                                <span>{m.kills} Kills</span>
                                <span className="font-bold text-[var(--sp-red)]">
                                  {m.points} pts
                                </span>
                              </div>
                              {'playerStats' in m &&
                                Array.isArray(m.playerStats) &&
                                m.playerStats.length > 0 && (
                                  <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-[11px] text-[var(--sp-muted)]">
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
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}

                  {showCutoffAfter && (
                    <tr className="bg-gradient-to-r from-[var(--sp-red)]/15 via-[#ffb020]/15 to-[var(--sp-red)]/15">
                      <td
                        colSpan={compact ? 10 : 11}
                        className="border-y border-[#ffb020]/40 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#ffb020]"
                      >
                        &#9650; Top {qualifyingCount} Squads Above Qualify for Grand Finals &#9650;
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
