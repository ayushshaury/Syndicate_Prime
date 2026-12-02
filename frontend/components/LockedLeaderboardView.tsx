'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Lock, Trophy } from 'lucide-react';

const PLACEHOLDER_RANKS = [1, 2, 3, 4, 5];

export function LockedLeaderboardView({ compact = false }: { compact?: boolean }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080607]/60 p-3 sm:p-5">
      {/* Cleared & Blurred Structural Leaderboard (Podium + Table preserved, all data cleared) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none opacity-65 blur-[7px]"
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

      {/* Centered Luxury Horror Lock + Fractured Bleeding Typography Overlay */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(7,2,3,0.93)_0%,rgba(5,2,3,0.8)_58%,rgba(5,2,3,0.48)_100%)] px-6 py-10 text-center backdrop-blur-[2px]">
        {/* Subtle Deep Blood Mist Glow Behind Title */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#61000d]/25 blur-3xl"
        />

        {/* Forged Obsidian & Blood Padlock */}
        <div className="relative flex flex-col items-center">
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [1, 1.045, 1] }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#780e1c]/80 bg-gradient-to-b from-[#1c0609] via-[#0e0305] to-[#050102] shadow-[0_14px_36px_rgba(0,0,0,0.95),0_0_32px_rgba(140,0,20,0.45),inset_0_1px_1px_rgba(255,215,210,0.16)]"
          >
            <Lock className="h-6 w-6 text-[#e8dcd9] drop-shadow-[0_0_10px_rgba(180,10,30,0.75)]" />
          </motion.div>
          {/* Single subtle blood drop hanging below padlock */}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 18"
            className="-mt-1 h-4 w-4 overflow-visible"
          >
            <path
              d="M8 0 C8 0 13 8 13 12 A5 5 0 1 1 3 12 C3 8 8 0 8 0 Z"
              fill="#8a0314"
            />
            <ellipse cx="6.2" cy="12" rx="1.1" ry="1.8" fill="#e6394e" opacity="0.55" />
          </svg>
        </div>

        {/* Theatrical Tracking Eyebrow */}
        <p
          className="mt-3 text-[10px] font-semibold uppercase tracking-[0.44em] text-[#a81c2e]"
          style={{ fontFamily: 'var(--font-cinema)' }}
        >
          Standings Sealed
        </p>

        {/* Luxury Horror Headline: Fractured "SAFE." + Bleeding "FOR NOW." */}
        <h3 className="relative mt-4 max-w-3xl select-none uppercase">
          <span
            className="inline-flex flex-wrap items-baseline justify-center gap-x-3 text-3xl font-bold leading-none tracking-[0.11em] sm:text-5xl md:text-[3.6rem]"
            style={{ fontFamily: 'var(--font-cinema)' }}
          >
            <span className="bg-gradient-to-b from-[#f3ebe4] via-[#d2c5be] to-[#756563] bg-clip-text text-transparent drop-shadow-[0_8px_22px_rgba(0,0,0,0.98)]">
              Your Ego Is
            </span>

            {/* Fractured / Cleaved Word with Blood Seeping from the Break */}
            <span className="relative inline-block px-1">
              {/* Invisible layout spacer */}
              <span className="invisible">SAFE.</span>

              {/* Upper cleaved shard */}
              <span
                aria-hidden="true"
                className="absolute inset-0 -translate-x-[2px] -translate-y-[1.5px] -rotate-[1.1deg] bg-gradient-to-b from-[#f5ede6] via-[#d7cac3] to-[#8f7b78] bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 42%, 0 64%)' }}
              >
                SAFE.
              </span>

              {/* Lower cleaved shard */}
              <span
                aria-hidden="true"
                className="absolute inset-0 translate-x-[2.5px] translate-y-[2px] rotate-[0.9deg] bg-gradient-to-b from-[#d8cbc4] via-[#a38e8b] to-[#5e4d4b] bg-clip-text text-transparent drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
                style={{ clipPath: 'polygon(0 65%, 100% 43%, 100% 100%, 0 100%)' }}
              >
                SAFE.
              </span>

              {/* Jagged fracture seam + blood oozing out of the crack */}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 60"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -inset-x-1 -top-0.5 h-[135%] w-[108%] overflow-visible"
              >
                <defs>
                  <linearGradient id="spCrackBlood" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d10d27" />
                    <stop offset="60%" stopColor="#7a0010" />
                    <stop offset="100%" stopColor="#380006" />
                  </linearGradient>
                </defs>
                {/* Razor diagonal slash through word */}
                <path
                  d="M2 37 L38 30 L56 33 L94 24 L138 19"
                  fill="none"
                  stroke="#050102"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M2 37 L38 30 L56 33 L94 24 L138 19"
                  fill="none"
                  stroke="#a8081e"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Blood spill dripping directly out of fracture */}
                <path
                  d="M54 33 C52 40 50 47 52.5 52 C54.5 55.5 58 53 57 48 C56 43 56 37 56 33 Z"
                  fill="url(#spCrackBlood)"
                />
                <path
                  d="M93 24 C91.5 31 90 36 92 40 C93.5 42.5 96 41 95.5 37 C95 32 95 27 95 24 Z"
                  fill="url(#spCrackBlood)"
                />
              </svg>
            </span>
          </span>

          {/* Arterial Bleeding "FOR NOW." with Organic SVG Blood Drips */}
          <span className="relative mt-2 inline-block px-4 pb-8">
            <span
              className="relative z-10 block bg-gradient-to-b from-[#e81c36] via-[#9e0418] to-[#470008] bg-clip-text text-3xl font-bold italic tracking-[0.09em] text-transparent drop-shadow-[0_4px_24px_rgba(165,0,24,0.65)] sm:text-5xl md:text-[3.35rem]"
              style={{ fontFamily: 'var(--font-signature)' }}
            >
              For Now.
            </span>

            {/* Blood Spills & Dripping Tendrils Hanging from Text */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 56"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-1 left-0 h-12 w-full overflow-visible"
            >
              <defs>
                <linearGradient id="spBloodDrip" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c40822" />
                  <stop offset="52%" stopColor="#7a0010" />
                  <stop offset="100%" stopColor="#330005" />
                </linearGradient>
              </defs>

              {/* Pooled crimson smears along letter baseline */}
              <path
                d="M28 4 Q48 11 66 4 L72 4 C70 15 66 28 69 34 C71 38 76 36 74 29 C72 21 75 11 77 4 Q96 10 112 4 C110 18 107 39 110.5 47 C113 52 118 49 116 40 C114 30 115 14 117 4 Q165 9 208 4 C206 16 204 29 207 35 C209 39 214 37 212 30 C210 22 212 12 214 4 Q252 10 282 4 C280 20 276 42 280 51 C282.5 56 288 52 285.5 43 C283 32 285 15 287 4 Q314 9 334 4 Z"
                fill="url(#spBloodDrip)"
              />

              {/* Secondary fine splatter & droplets */}
              <circle cx="92" cy="18" r="2.2" fill="#8f0214" />
              <circle cx="152" cy="24" r="2.6" fill="#7a0010" />
              <circle cx="154" cy="34" r="1.4" fill="#a8081e" />
              <circle cx="244" cy="21" r="2" fill="#8f0214" />

              {/* Specular wet blood glints */}
              <ellipse cx="70.5" cy="31" rx="1" ry="2.2" fill="#ff7084" opacity="0.55" />
              <ellipse cx="112" cy="44" rx="1.1" ry="2.6" fill="#ff7084" opacity="0.6" />
              <ellipse cx="281.5" cy="47" rx="1.2" ry="2.8" fill="#ff7084" opacity="0.6" />

              {/* Slow animated falling blood droplet */}
              {!prefersReducedMotion && (
                <motion.circle
                  cx="112.5"
                  cy="48"
                  r="2.2"
                  fill="#a8081e"
                  animate={{ cy: [48, 66], opacity: [0.95, 0], r: [2.2, 1.3] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeIn', repeatDelay: 1.4 }}
                />
              )}
              {!prefersReducedMotion && (
                <motion.circle
                  cx="282"
                  cy="51"
                  r="2.4"
                  fill="#960518"
                  animate={{ cy: [51, 70], opacity: [0.95, 0], r: [2.4, 1.4] }}
                  transition={{ duration: 3.1, repeat: Infinity, ease: 'easeIn', delay: 1.1, repeatDelay: 1.8 }}
                />
              )}
            </svg>
          </span>
        </h3>

        {/* Atmospheric Horror Tagline */}
        <p
          className="mt-1 max-w-lg text-base italic leading-relaxed tracking-[0.03em] text-[#9c8d8b] drop-shadow-[0_4px_14px_rgba(0,0,0,0.98)] sm:text-lg"
          style={{ fontFamily: 'var(--font-signature)' }}
        >
          Survive the{' '}
          <span className="font-semibold not-italic text-[#c9142b] drop-shadow-[0_0_12px_rgba(180,0,24,0.65)]">
            bloodbath
          </span>{' '}
          first. Then come see{' '}
          <span className="font-semibold text-[#ede4dc]">
            how badly you got cooked.
          </span>
        </p>

        <span
          aria-hidden="true"
          className="mt-5 h-[1px] w-44 bg-gradient-to-r from-transparent via-[#8a0314] to-transparent"
        />
      </div>
    </div>
  );
}
