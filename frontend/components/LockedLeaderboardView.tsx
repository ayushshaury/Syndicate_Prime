'use client';

import React from 'react';
import { Trophy } from 'lucide-react';
import { HorrorLockOverlay } from '@/components/HorrorLockOverlay';

const PLACEHOLDER_RANKS = [1, 2, 3, 4, 5];

interface LockedLeaderboardViewProps {
  compact?: boolean;
  eyebrow?: string;
  leadText?: string;
  fracturedWord?: string;
  bleedingLine?: string;
  tagline?: React.ReactNode;
}

export function LockedLeaderboardView({
  compact = false,
  eyebrow = 'Standings Sealed',
  leadText = 'Your Ego Is',
  fracturedWord = 'SAFE.',
  bleedingLine = 'For Now.',
  tagline,
}: LockedLeaderboardViewProps) {

  return (
    <div className="relative grid overflow-hidden rounded-2xl border border-white/10 bg-[#080607]/60">
      {/* Cleared & Blurred Structural Leaderboard (Podium + Table preserved, all data cleared) */}
      <div
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 select-none p-3 opacity-65 blur-[7px] sm:p-5"
      >
        {/* Top-3 Podium Skeleton Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((rank) => {
            const isFirst = rank === 1;
            return (
              <div
                key={rank}
                className={`relative flex flex-col justify-between p-5 ${
                  isFirst
                    ? 'sp-hud-glass border-[var(--sp-red)]/60 text-white'
                    : 'sp-card sp-bracket-tl text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-numeric inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                      isFirst
                        ? 'bg-[var(--sp-red)] text-white'
                        : 'border border-[var(--sp-line)] bg-[#080607] text-[#ffb020]'
                    }`}
                  >
                    {isFirst && <Trophy className="h-3 w-3" />}
                    Rank #{rank}
                  </span>
                  <span className="font-numeric text-xs font-bold uppercase tracking-widest text-[var(--sp-muted)]">
                    [--]
                  </span>
                </div>

                <div className="mt-5">
                  <div className="h-6 w-40 rounded bg-white/15" />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-xs">
                  <div>
                    <p className="uppercase tracking-wider text-[var(--sp-muted)]">Booyah</p>
                    <p className="font-numeric mt-0.5 text-base font-bold">—</p>
                  </div>
                  <div>
                    <p className="uppercase tracking-wider text-[var(--sp-muted)]">Kills</p>
                    <p className="font-numeric mt-0.5 text-base font-bold">—</p>
                  </div>
                  <div className="text-right">
                    <p className="uppercase tracking-wider text-[var(--sp-muted)]">Points</p>
                    <p className="font-numeric mt-0.5 text-xl font-bold text-[var(--sp-red)]">—</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Cleared Standings Table */}
        <div className="sp-card mt-6 overflow-hidden">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#080607]/70 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                <th className="w-16 px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Squad</th>
                {!compact && <th className="px-4 py-3.5 text-right">Matches</th>}
                <th className="px-4 py-3.5 text-right">Booyah</th>
                <th className="px-4 py-3.5 text-right">Place Pts</th>
                <th className="px-4 py-3.5 text-right">Kills</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="w-10 px-3 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sp-line)]">
              {PLACEHOLDER_RANKS.map((rank) => {
                const isTop3 = rank <= 3;
                return (
                  <tr
                    key={rank}
                    className={rank === 1 ? 'bg-[var(--sp-red)]/10' : ''}
                  >
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-numeric inline-flex h-7 w-7 items-center justify-center text-xs font-bold ${
                          rank === 1
                            ? 'bg-[var(--sp-red)] text-white'
                            : isTop3
                            ? 'border border-[var(--sp-red)]/40 text-white'
                            : 'text-[var(--sp-muted)]'
                        }`}
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="font-numeric inline-flex h-8 w-11 items-center justify-center border border-white/10 bg-[#080607] text-xs font-bold text-white/30">
                          —
                        </span>
                        <span className="h-3.5 w-32 rounded bg-white/15" />
                      </div>
                    </td>
                    {!compact && (
                      <td className="font-numeric px-4 py-3.5 text-right text-[var(--sp-muted)]">
                        —
                      </td>
                    )}
                    <td className="font-numeric px-4 py-3.5 text-right text-white/40">—</td>
                    <td className="font-numeric px-4 py-3.5 text-right text-white/40">—</td>
                    <td className="font-numeric px-4 py-3.5 text-right text-white/40">—</td>
                    <td className="font-numeric px-4 py-3.5 text-right font-bold text-[var(--sp-red)]/60">
                      —
                    </td>
                    <td className="px-3 py-3.5 text-right text-white/25">—</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <HorrorLockOverlay
        eyebrow={eyebrow}
        leadText={leadText}
        fracturedWord={fracturedWord}
        bleedingLine={bleedingLine}
        tagline={
          tagline ?? (
            <>
              Survive the{' '}
              <span className="font-semibold not-italic text-[#c9142b] drop-shadow-[0_0_12px_rgba(180,0,24,0.65)]">
                bloodbath
              </span>{' '}
              first. Then come see{' '}
              <span className="font-semibold text-[#ede4dc]">how badly you got cooked.</span>
            </>
          )
        }
      />
    </div>
  );
}
