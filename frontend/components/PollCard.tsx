'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Crown, Flame, Share2, Sparkles, Vote } from 'lucide-react';
import { Poll } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { useAuth } from './AuthProvider';

const SPARK_VECTORS = [
  { x: -115, y: -70, color: '#ff2846', size: 7 },
  { x: -72, y: -102, color: '#ffb020', size: 6 },
  { x: -24, y: -118, color: '#ff6b8b', size: 8 },
  { x: 26, y: -116, color: '#ffb020', size: 7 },
  { x: 76, y: -96, color: '#ff2846', size: 6 },
  { x: 118, y: -64, color: '#ffb020', size: 7 },
  { x: -124, y: 12, color: '#ffb020', size: 6 },
  { x: 126, y: 16, color: '#ff2846', size: 7 },
  { x: -94, y: 66, color: '#ff6b8b', size: 6 },
  { x: -34, y: 84, color: '#ffb020', size: 7 },
  { x: 44, y: 82, color: '#ff2846', size: 6 },
  { x: 98, y: 62, color: '#ffb020', size: 7 },
];

export function PollCard({
  poll: initialPoll,
  light = false,
}: {
  poll: Poll;
  light?: boolean;
}) {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [poll, setPoll] = useState(initialPoll);
  const [selected, setSelected] = useState<string[]>(initialPoll.userOptionIds || []);
  const [submitting, setSubmitting] = useState(false);
  const [justVoted, setJustVoted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setPoll(initialPoll);
    if ((initialPoll.userOptionIds || []).length > 0) {
      setSelected(initialPoll.userOptionIds);
    }
  }, [initialPoll]);

  const hasVoted = poll.userOptionIds.length > 0;
  const maxPct = poll.canSeeResults
    ? Math.max(0, ...poll.options.map((o) => o.percentage || 0))
    : 0;

  const toggleOption = (id: string) => {
    if (hasVoted || poll.isClosed) return;
    if (poll.maxChoices <= 1) {
      setSelected([id]);
    } else {
      setSelected((prev) =>
        prev.includes(id)
          ? prev.filter((x) => x !== id)
          : prev.length < poll.maxChoices
          ? [...prev, id]
          : prev
      );
    }
  };

  const handleVote = async () => {
    if (!user || !selected.length) return;
    setSubmitting(true);
    setError('');
    try {
      await apiFetch(`/polls/${poll.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionIds: selected }),
      });
      const updatedTotal = poll.totalVotes + 1;
      setPoll((prev) => ({
        ...prev,
        userOptionIds: selected,
        totalVotes: updatedTotal,
        canSeeResults: true,
        options: prev.options.map((o) => {
          const votes = (o.votesCount || 0) + (selected.includes(o.id) ? 1 : 0);
          return {
            ...o,
            votesCount: votes,
            percentage: Math.round((votes / updatedTotal) * 100),
          };
        }),
      }));
      setJustVoted(true);
      setTimeout(() => setJustVoted(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit vote');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/polls`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <motion.div
      layout={!prefersReducedMotion}
      className={
        light
          ? 'sp-card-light relative overflow-hidden rounded-2xl p-6'
          : 'sp-card sp-bracket-tl relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#160c10]/95 via-[#0d0709]/98 to-[#080607] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)]'
      }
    >
      {/* Top Radiant Crimson-to-Amber Accent Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[var(--sp-red)] via-[#ffb020] to-transparent opacity-85"
      />

      {/* Ambient Glow on Vote Celebration */}
      <AnimatePresence>
        {justVoted && !prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,40,70,0.28),rgba(255,176,32,0.12)_45%,transparent_75%)]"
          />
        )}
      </AnimatePresence>

      {/* Celebratory Confetti & Shockwave Burst When Vote Is Cast */}
      <AnimatePresence>
        {justVoted && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
          >
            <motion.span
              initial={{ scale: 0.25, opacity: 0.9 }}
              animate={{ scale: 2.8, opacity: 0 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              className="block h-24 w-24 rounded-full border-2 border-[#ffb020]/80 shadow-[0_0_24px_rgba(255,40,70,0.75)]"
            />
            {SPARK_VECTORS.map((spark, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                animate={{
                  x: spark.x,
                  y: spark.y,
                  scale: [0.6, 1.3, 0],
                  opacity: [1, 1, 0],
                  rotate: i % 2 === 0 ? 180 : -180,
                }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-1/2 top-1/2 block rounded-sm"
                style={{
                  width: spark.size,
                  height: spark.size,
                  backgroundColor: spark.color,
                  boxShadow: `0 0 10px ${spark.color}`,
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Top Meta Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)]/45 bg-[var(--sp-red)]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff586e]">
            {!poll.isClosed ? (
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--sp-red)]" />
            ) : (
              <Flame className="h-3 w-3" />
            )}
            {poll.type.replace('_', ' ')} Poll
          </span>
          {!poll.isClosed && (
            <span className="rounded-full border border-[#ffb020]/35 bg-[#ffb020]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
              Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <motion.span
            key={poll.totalVotes}
            initial={prefersReducedMotion ? undefined : { scale: 1.15, color: '#ffb020' }}
            animate={{ scale: 1, color: '#9c8f92' }}
            transition={{ duration: 0.35 }}
            className="font-numeric inline-flex items-center gap-1 text-xs font-semibold"
          >
            <Vote className="h-3.5 w-3.5 text-[#ffb020]" />
            {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
          </motion.span>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share poll"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)] transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
          >
            <Share2 className="h-3 w-3" />
            {copied ? 'Copied!' : 'Share'}
          </button>
        </div>
      </div>

      {/* Poll Question */}
      <h3
        className={`font-heading relative z-10 mt-3.5 text-2xl leading-snug tracking-wide ${
          light ? 'text-[var(--sp-text-on-light)]' : 'text-[#f8eeee]'
        }`}
      >
        {poll.question}
      </h3>

      {/* Interactive Options */}
      <div className="relative z-10 mt-5 space-y-2.5">
        {poll.options.map((opt) => {
          const isPicked = selected.includes(opt.id);
          const isLeader = poll.canSeeResults && maxPct > 0 && opt.percentage === maxPct;

          return (
            <motion.button
              key={opt.id}
              type="button"
              disabled={hasVoted || poll.isClosed}
              onClick={() => toggleOption(opt.id)}
              whileHover={
                !hasVoted && !poll.isClosed && !prefersReducedMotion
                  ? { scale: 1.01, x: 2 }
                  : undefined
              }
              whileTap={
                !hasVoted && !poll.isClosed && !prefersReducedMotion
                  ? { scale: 0.99 }
                  : undefined
              }
              className={`group relative w-full overflow-hidden rounded-xl border px-4 py-3.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default ${
                isPicked
                  ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/12 shadow-[0_0_20px_rgba(255,40,70,0.22)]'
                  : light
                  ? 'border-[#d8d3d3] hover:border-[var(--sp-red)]'
                  : 'border-white/10 bg-white/[0.02] hover:border-[var(--sp-red)]/60 hover:bg-white/[0.04]'
              }`}
            >
              {poll.canSeeResults && (
                <motion.div
                  aria-hidden="true"
                  initial={{ width: 0 }}
                  animate={{ width: `${opt.percentage}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  className={`pointer-events-none absolute inset-y-0 left-0 ${
                    isPicked
                      ? 'bg-gradient-to-r from-[var(--sp-red)]/35 via-[#ff4d63]/25 to-[#ffb020]/20'
                      : 'bg-gradient-to-r from-white/[0.09] to-white/[0.03]'
                  }`}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5 font-semibold text-white">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isPicked
                        ? 'border-[var(--sp-red)] bg-[var(--sp-red)] text-white shadow-[0_0_10px_rgba(255,40,70,0.8)]'
                        : 'border-white/25 bg-black/40 group-hover:border-[var(--sp-red)]/70'
                    }`}
                  >
                    {isPicked && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span className="truncate">{opt.label}</span>
                  {isLeader && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ffb020]/45 bg-[#ffb020]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#ffb020]">
                      <Crown className="h-2.5 w-2.5" />
                      Leading
                    </span>
                  )}
                </span>

                {poll.canSeeResults && (
                  <motion.span
                    key={`${opt.id}-${opt.percentage}`}
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`font-numeric shrink-0 text-xs font-bold ${
                      isPicked ? 'text-[#ffb020]' : 'text-[var(--sp-red)]'
                    }`}
                  >
                    {opt.percentage}%
                  </motion.span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {error && <p className="relative z-10 mt-3 text-xs text-[var(--sp-red)]">{error}</p>}

      {/* Action / Status Footer */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        {!user ? (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ffb020] hover:text-white"
          >
            Sign in to cast your vote &rarr;
          </Link>
        ) : hasVoted ? (
          justVoted ? (
            <motion.div
              initial={!prefersReducedMotion ? { scale: 0.8, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.22)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#ffb020]" />
              Vote Locked In!
            </motion.div>
          ) : null
        ) : poll.isClosed ? (
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-muted)]">
            Poll Closed
          </span>
        ) : (
          <motion.button
            type="button"
            disabled={!selected.length || submitting}
            onClick={handleVote}
            whileHover={!prefersReducedMotion && selected.length ? { scale: 1.03 } : undefined}
            whileTap={!prefersReducedMotion && selected.length ? { scale: 0.96 } : undefined}
            className="sp-clay-pill cursor-pointer px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {submitting ? 'Locking Vote...' : 'Cast Vote'}
          </motion.button>
        )}

        {poll.maxChoices > 1 && !hasVoted && !poll.isClosed && (
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sp-muted)]">
            Pick up to {poll.maxChoices}
          </span>
        )}
      </div>
    </motion.div>
  );
}
