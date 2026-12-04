'use client';

import React, { useCallback, useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, RefreshCw, Skull, Vote } from 'lucide-react';
import { LockedPollView } from '@/components/LockedPollView';
import { PollCard } from '@/components/PollCard';
import { PageShell } from '@/components/PageShell';
import { apiFetch } from '@/lib/api';
import { Poll } from '@/lib/types';

const EMBER_SPECS = [
  { left: '8%', top: '18%', delay: 0, duration: 5.2, size: 4 },
  { left: '19%', top: '65%', delay: 1.1, duration: 6.1, size: 3 },
  { left: '34%', top: '28%', delay: 0.6, duration: 4.8, size: 5 },
  { left: '52%', top: '72%', delay: 1.9, duration: 5.8, size: 3 },
  { left: '68%', top: '22%', delay: 0.3, duration: 6.4, size: 4 },
  { left: '81%', top: '58%', delay: 1.5, duration: 5.1, size: 4 },
  { left: '91%', top: '34%', delay: 0.9, duration: 5.9, size: 3 },
];

export default function PollsPage() {
  const prefersReducedMotion = useReducedMotion();
  const rawId = useId().replace(/:/g, '');
  const titleCrackId = `spPollPageCrack-${rawId}`;
  const titleDripId = `spPollPageDrip-${rawId}`;

  const [polls, setPolls] = useState<Poll[]>([]);
  const [pollsPublished, setPollsPublished] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadPolls = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await apiFetch<{
        polls?: Poll[];
        pollsPublished?: boolean;
        dbConnected?: boolean;
      }>('/polls');
      if (res.dbConnected) {
        const published = Boolean(res.pollsPublished);
        setPollsPublished(published);
        setPolls(published ? res.polls || [] : []);
      }
    } catch {
      // keep current state on transient refresh error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPolls();
    const interval = setInterval(loadPolls, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) loadPolls();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, [loadPolls]);

  const totalVotesCast = polls.reduce((sum, p) => sum + (p.totalVotes || 0), 0);

  return (
    <PageShell>
      <div className="relative min-h-[75vh] overflow-hidden bg-[radial-gradient(ellipse_at_top,rgba(97,0,13,0.28)_0%,rgba(12,3,5,0.92)_48%,rgba(8,6,7,1)_100%)]">
        {/* Ambient Floating Blood Embers & Breathing Mist */}
        {!prefersReducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ opacity: [0.18, 0.34, 0.18], scale: [1, 1.08, 1] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#7a0010]/35 blur-3xl"
            />
            <motion.div
              animate={{ opacity: [0.14, 0.28, 0.14], scale: [1.05, 0.96, 1.05] }}
              transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-24 top-40 h-96 w-96 rounded-full bg-[#52000a]/35 blur-3xl"
            />
            {EMBER_SPECS.map((ember, idx) => (
              <motion.span
                key={idx}
                animate={{
                  y: [0, -55, -110],
                  opacity: [0, 0.85, 0],
                  scale: [0.7, 1.2, 0.5],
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

        {/* Background Gothic Skull Watermark */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { y: [0, -8, 0], opacity: [0.04, 0.075, 0.04] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute right-10 top-8 hidden lg:block"
        >
          <Skull className="h-64 w-64 text-[#ff2846]" />
        </motion.div>

        <div className="sp-container relative z-10 py-14">
          {/* Horror Header Section */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="flex flex-col gap-6 border-b border-[#780e1c]/45 pb-8 lg:flex-row lg:items-end lg:justify-between"
          >
            <div>
              {/* Forged Obsidian & Blood Skull Crest */}
              <div className="mb-4 inline-flex items-center gap-3">
                <div className="relative flex flex-col items-center">
                  <motion.div
                    animate={prefersReducedMotion ? undefined : { scale: [1, 1.06, 1] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[#780e1c]/85 bg-gradient-to-b from-[#1f0509] via-[#0e0305] to-[#050102] shadow-[0_10px_28px_rgba(0,0,0,0.95),0_0_24px_rgba(160,0,24,0.45)]"
                  >
                    <Skull className="h-5 w-5 text-[#e8dcd9] drop-shadow-[0_0_10px_rgba(255,40,70,0.75)]" />
                  </motion.div>
                  <svg aria-hidden="true" viewBox="0 0 16 18" className="-mt-1 h-3.5 w-3.5 overflow-visible">
                    <path d="M8 0 C8 0 13 8 13 12 A5 5 0 1 1 3 12 C3 8 8 0 8 0 Z" fill="#8a0314" />
                    <ellipse cx="6.2" cy="12" rx="1" ry="1.6" fill="#ff7084" opacity="0.6" />
                  </svg>
                </div>
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.38em] text-[#b8162c]"
                  style={{ fontFamily: 'var(--font-cinema)' }}
                >
                  Community Polls &middot; Blood Verdict
                </span>
              </div>

              {/* Fractured Luxury Horror Headline */}
              <h1 className="relative select-none uppercase">
                <span
                  className="inline-flex flex-wrap items-baseline gap-x-3 text-4xl font-bold leading-none tracking-[0.1em] sm:text-5xl md:text-6xl"
                  style={{ fontFamily: 'var(--font-cinema)' }}
                >
                  <span className="bg-gradient-to-b from-[#f5ede6] via-[#d7cac3] to-[#7c6664] bg-clip-text text-transparent drop-shadow-[0_8px_22px_rgba(0,0,0,0.98)]">
                    COMMUNITY
                  </span>

                  {/* Fractured POLLS. Word with Blood Oozing From the Seam */}
                  <span className="relative inline-block px-1">
                    <span className="invisible">POLLS.</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 -translate-x-[2px] -translate-y-[1.5px] -rotate-[1deg] bg-gradient-to-b from-[#ff3352] via-[#c40822] to-[#68000d] bg-clip-text text-transparent drop-shadow-[0_4px_14px_rgba(180,0,24,0.6)]"
                      style={{ clipPath: 'polygon(0 0, 100% 0, 100% 42%, 0 64%)' }}
                    >
                      POLLS.
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 translate-x-[2px] translate-y-[2px] rotate-[0.9deg] bg-gradient-to-b from-[#d10d27] via-[#8a0314] to-[#420007] bg-clip-text text-transparent drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
                      style={{ clipPath: 'polygon(0 65%, 100% 43%, 100% 100%, 0 100%)' }}
                    >
                      POLLS.
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 140 60"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute -inset-x-1 -top-0.5 h-[135%] w-[108%] overflow-visible"
                    >
                      <defs>
                        <linearGradient id={titleCrackId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d10d27" />
                          <stop offset="60%" stopColor="#7a0010" />
                          <stop offset="100%" stopColor="#380006" />
                        </linearGradient>
                      </defs>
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
                        stroke="#ff2846"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M54 33 C52 40 50 47 52.5 52 C54.5 55.5 58 53 57 48 C56 43 56 37 56 33 Z"
                        fill={`url(#${titleCrackId})`}
                      />
                      <path
                        d="M93 24 C91.5 31 90 36 92 40 C93.5 42.5 96 41 95.5 37 C95 32 95 27 95 24 Z"
                        fill={`url(#${titleCrackId})`}
                      />
                    </svg>
                  </span>
                </span>
              </h1>

              {/* Arterial Dripping Subtitle */}
              <div className="relative mt-3 inline-block pb-4">
                <p
                  className="bg-gradient-to-b from-[#e81c36] via-[#a30519] to-[#59000b] bg-clip-text text-lg font-bold italic tracking-[0.06em] text-transparent drop-shadow-[0_4px_18px_rgba(165,0,24,0.55)] sm:text-xl"
                  style={{ fontFamily: 'var(--font-signature)' }}
                >
                  Mark Your Champion. Seal Their Fate.
                </p>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 260 32"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute left-0 top-[62%] h-6 w-full overflow-visible"
                >
                  <defs>
                    <linearGradient id={titleDripId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9e0418" />
                      <stop offset="60%" stopColor="#6e000e" />
                      <stop offset="100%" stopColor="#2e0004" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M42 2 C45 2 47 4 47 7 C45 14 43 22 45.5 27 C47 30 51 28 49.5 22 C48 15 50 8 51 3 C51 2 53 2 55 2 Z M156 2 C158 2 160 4 160 6 C158 14 156 24 158.5 29 C160 32 164 30 162.5 24 C161 17 163 9 164 3 C164 2 166 2 168 2 Z M228 2 C230 2 232 4 232 6 C230 11 229 17 231 21 C232.5 23.5 235 22 234 18 C233 13 234 7 235 3 Z"
                    fill={`url(#${titleDripId})`}
                  />
                  {!prefersReducedMotion && (
                    <motion.circle
                      cx="159"
                      cy="30"
                      r="1.8"
                      fill="#b8071e"
                      animate={{ cy: [30, 48], opacity: [0.95, 0], r: [1.8, 1] }}
                      transition={{ duration: 2.7, repeat: Infinity, ease: 'easeIn', repeatDelay: 1.8 }}
                    />
                  )}
                </svg>
              </div>
            </div>

            {pollsPublished && polls.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#780e1c]/70 bg-[#1a0508]/90 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                  <Flame className="h-3.5 w-3.5 text-[#ff2846]" />
                  {polls.length} Active {polls.length === 1 ? 'Poll' : 'Polls'}
                </span>
                <span className="font-numeric inline-flex items-center gap-1.5 rounded-full border border-[#780e1c]/70 bg-[#140407]/90 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#f3ebe4]">
                  <Vote className="h-3.5 w-3.5 text-[#ff2846]" />
                  {totalVotesCast} Total Votes
                </span>
                <button
                  type="button"
                  onClick={loadPolls}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#780e1c]/70 bg-[#140407]/90 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#d7cac3] transition-colors hover:border-[#ff2846] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            )}
          </motion.div>

          <div className="mt-10">
            {pollsPublished && polls.length > 0 ? (
              <div className="grid gap-7 md:grid-cols-2">
                {polls.map((poll, idx) => (
                  <motion.div
                    key={poll.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.45, delay: idx * 0.1, ease: 'easeOut' }}
                  >
                    <PollCard poll={poll} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <LockedPollView multiple />
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
