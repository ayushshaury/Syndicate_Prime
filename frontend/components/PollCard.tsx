'use client';

import React, { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Crown, Flame, Share2, Skull, Vote } from 'lucide-react';
import { Poll } from '@/lib/types';
import { apiFetch } from '@/lib/api';

function getGuestVoterId(): string {
  if (typeof window === 'undefined') return 'ssr';
  const key = 'sp_voter_id';
  let id = window.localStorage.getItem(key);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

const BLOOD_BURST_SHARDS = [
  { x: -130, y: -78, color: '#ff2846', size: 8, rot: -35 },
  { x: -85, y: -118, color: '#b8071e', size: 7, rot: 25 },
  { x: -28, y: -135, color: '#ff526b', size: 9, rot: -15 },
  { x: 32, y: -130, color: '#f5ede6', size: 7, rot: 40 },
  { x: 92, y: -110, color: '#ff2846', size: 8, rot: -55 },
  { x: 136, y: -70, color: '#9e0418', size: 7, rot: 20 },
  { x: -145, y: 10, color: '#b8071e', size: 7, rot: -80 },
  { x: 146, y: 14, color: '#ff2846', size: 8, rot: 75 },
  { x: -112, y: 78, color: '#b8071e', size: 6, rot: 45 },
  { x: -46, y: 98, color: '#ff2846', size: 8, rot: -20 },
  { x: 52, y: 96, color: '#b8071e', size: 7, rot: 30 },
  { x: 118, y: 74, color: '#ff526b', size: 7, rot: -40 },
  { x: -64, y: -42, color: '#f5ede6', size: 5, rot: 15 },
  { x: 68, y: -38, color: '#ff2846', size: 6, rot: -25 },
  { x: -16, y: 112, color: '#9e0418', size: 7, rot: 10 },
  { x: 18, y: -76, color: '#ff7084', size: 5, rot: 55 },
];

export function PollCard({
  poll: initialPoll,
  light = false,
}: {
  poll: Poll;
  light?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = useId().replace(/:/g, '');
  const cardDripGradId = `spPollDrip-${rawId}`;

  const [poll, setPoll] = useState(initialPoll);
  const [selected, setSelected] = useState<string[]>(initialPoll.userOptionIds || []);
  const [submitting, setSubmitting] = useState(false);
  const [justVoted, setJustVoted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let localVoted: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(`sp_poll_vote_${initialPoll.id}`);
        if (raw) localVoted = JSON.parse(raw);
      } catch {
        // ignore storage parse error
      }
    }
    const mergedUserIds =
      (initialPoll.userOptionIds || []).length > 0 ? initialPoll.userOptionIds : localVoted;
    setPoll({ ...initialPoll, userOptionIds: mergedUserIds });
    if (mergedUserIds.length > 0) {
      setSelected(mergedUserIds);
    }
  }, [initialPoll]);

  const hasVoted = poll.userOptionIds.length > 0;
  const maxPct = poll.canSeeResults
    ? Math.max(0, ...poll.options.map((o) => o.percentage || 0))
    : 0;

  const toggleOption = (id: string) => {
    if (hasVoted || poll.isClosed || submitting) return;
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
    if (!selected.length || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const voterId = getGuestVoterId();
      await apiFetch(`/polls/${poll.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionIds: selected, voterId }),
      });
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(`sp_poll_vote_${poll.id}`, JSON.stringify(selected));
        } catch {
          // ignore storage quota
        }
      }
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
      setTimeout(() => setJustVoted(false), 3200);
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
      whileHover={!prefersReducedMotion ? { y: -3 } : undefined}
      transition={{ duration: 0.25 }}
      className={
        light
          ? 'sp-card-light relative overflow-hidden rounded-2xl p-6'
          : 'relative overflow-hidden rounded-2xl border border-[#780e1c]/60 bg-gradient-to-b from-[#170508]/95 via-[#0c0204]/98 to-[#060102] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88),0_0_34px_rgba(140,0,20,0.2)]'
      }
    >
      {/* Top Crimson Fracture Edge + Dripping Blood */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#ff2846] via-[#9e0418] to-transparent"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 360 28"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 top-0 z-10 h-6 w-full overflow-visible opacity-90"
      >
        <defs>
          <linearGradient id={cardDripGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b8071e" />
            <stop offset="65%" stopColor="#6e000e" />
            <stop offset="100%" stopColor="#2c0004" />
          </linearGradient>
        </defs>
        <path
          d="M28 0 C31 0 33 2 33 5 C32 10 30 17 32 21 C33.5 23.5 36.5 22 35.5 17 C34.5 12 36 5 37 0 Z M132 0 C134 0 136 2 136 4 C135 9 133 14 135 17 C136.5 19 139 18 138 14 C137 10 138 4 139 0 Z M264 0 C267 0 269 2 269 5 C268 12 265 20 267.5 24 C269.5 27 273 25 271.5 19 C270 13 272 5 273 0 Z"
          fill={`url(#${cardDripGradId})`}
        />
        {!prefersReducedMotion && (
          <motion.circle
            cx="33.5"
            cy="22"
            r="1.6"
            fill="#b8071e"
            animate={{ cy: [22, 42], opacity: [0.95, 0], r: [1.6, 0.9] }}
            transition={{ duration: 2.9, repeat: Infinity, ease: 'easeIn', repeatDelay: 2.2 }}
          />
        )}
        {!prefersReducedMotion && (
          <motion.circle
            cx="269"
            cy="25"
            r="1.8"
            fill="#9e0418"
            animate={{ cy: [25, 48], opacity: [0.95, 0], r: [1.8, 1] }}
            transition={{
              duration: 3.3,
              repeat: Infinity,
              ease: 'easeIn',
              delay: 1.4,
              repeatDelay: 2.5,
            }}
          />
        )}
      </svg>

      {/* Subtle Watermark Skull in Corner */}
      <Skull
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 -right-5 h-36 w-36 rotate-[-14deg] text-[#ff2846]/[0.045]"
      />

      {/* While Casting Animation Overlay */}
      <AnimatePresence>
        {submitting && !prefersReducedMotion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#090204]/75 backdrop-blur-[2px]"
          >
            <motion.div
              animate={{ scale: [1, 1.18, 1], rotate: [0, -6, 6, 0] }}
              transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-16 w-16 items-center justify-center rounded-full border border-[#ff2846]/80 bg-[#240409] shadow-[0_0_32px_rgba(255,40,70,0.75)]"
            >
              <Skull className="h-8 w-8 text-[#ff2846]" />
            </motion.div>
            <p
              className="mt-3 text-xs font-bold uppercase tracking-[0.34em] text-[#f3ebe4]"
              style={{ fontFamily: 'var(--font-cinema)' }}
            >
              Sealing Your Verdict...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dramatic Crimson Skull Stamp & Blood Burst When Vote Is Cast */}
      <AnimatePresence>
        {justVoted && !prefersReducedMotion && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.95, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.6, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_45%,rgba(255,40,70,0.34),rgba(138,3,20,0.2)_45%,transparent_75%)]"
            />

            {/* Diagonal Crimson Slash Flash */}
            <motion.div
              aria-hidden="true"
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '130%', opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-y-0 left-0 z-30 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#ff2846]/45 to-transparent blur-sm"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
            >
              {/* Double Shockwave Rings */}
              <motion.span
                initial={{ scale: 0.2, opacity: 0.95 }}
                animate={{ scale: 3.1, opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="block h-24 w-24 rounded-full border-2 border-[#ff2846] shadow-[0_0_30px_rgba(255,40,70,0.85)]"
              />
              <motion.span
                initial={{ scale: 0.2, opacity: 0.85 }}
                animate={{ scale: 2.3, opacity: 0 }}
                transition={{ duration: 0.75, delay: 0.08, ease: 'easeOut' }}
                className="absolute inset-0 block h-24 w-24 rounded-full border border-[#f5ede6]/70"
              />

              {/* Central Stamped Skull Emblem */}
              <motion.div
                initial={{ scale: 2.3, opacity: 0, rotate: -14 }}
                animate={{ scale: [2.3, 0.9, 1.04, 1], opacity: [0, 1, 1, 0], rotate: 0 }}
                transition={{ duration: 1.5, times: [0, 0.25, 0.7, 1], ease: 'easeOut' }}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#ff2846] bg-[#1a0307]/95 shadow-[0_0_36px_rgba(255,40,70,0.9)]"
              >
                <Skull className="h-8 w-8 text-[#f5ede6] drop-shadow-[0_0_12px_rgba(255,40,70,0.95)]" />
              </motion.div>

              {/* Arterial Blood & Ember Shards */}
              {BLOOD_BURST_SHARDS.map((shard, i) => (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                  animate={{
                    x: shard.x,
                    y: [0, shard.y, shard.y + 22],
                    scale: [0.7, 1.35, 0],
                    opacity: [1, 1, 0],
                    rotate: shard.rot,
                  }}
                  transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-1/2 top-1/2 block rounded-full"
                  style={{
                    width: shard.size,
                    height: shard.size * 1.25,
                    backgroundColor: shard.color,
                    boxShadow: `0 0 12px ${shard.color}`,
                  }}
                />
              ))}
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Top Meta Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#780e1c]/80 bg-[#2b0409]/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff4d63]">
            {!poll.isClosed ? (
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2846] shadow-[0_0_8px_#ff2846]" />
            ) : (
              <Skull className="h-3 w-3" />
            )}
            {poll.type.replace('_', ' ')} Poll
          </span>
          {!poll.isClosed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#ff2846]/45 bg-[#240409] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#f5ede6]">
              <Flame className="h-2.5 w-2.5 text-[#ff2846]" />
              Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <motion.span
            key={poll.totalVotes}
            initial={prefersReducedMotion ? undefined : { scale: 1.2, color: '#ff2846' }}
            animate={{ scale: 1, color: '#b5a2a0' }}
            transition={{ duration: 0.35 }}
            className="font-numeric inline-flex items-center gap-1 text-xs font-semibold"
          >
            <Vote className="h-3.5 w-3.5 text-[#ff2846]" />
            {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
          </motion.span>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share poll"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#780e1c]/50 bg-[#140507] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#b5a2a0] transition-colors hover:border-[#ff2846] hover:text-white"
          >
            <Share2 className="h-3 w-3" />
            {copied ? 'Copied!' : 'Share'}
          </button>
        </div>
      </div>

      {/* Horror Question Typography */}
      <h3
        className={`relative z-10 mt-4 bg-gradient-to-b from-[#f5ede6] via-[#e2d2cc] to-[#9b8380] bg-clip-text text-xl font-bold uppercase leading-snug tracking-[0.06em] text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] sm:text-2xl ${
          light ? '!text-[var(--sp-text-on-light)]' : ''
        }`}
        style={{ fontFamily: 'var(--font-cinema)' }}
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
              disabled={hasVoted || poll.isClosed || submitting}
              onClick={() => toggleOption(opt.id)}
              whileHover={
                !hasVoted && !poll.isClosed && !prefersReducedMotion
                  ? { scale: 1.012, x: 3 }
                  : undefined
              }
              whileTap={
                !hasVoted && !poll.isClosed && !prefersReducedMotion
                  ? { scale: 0.988 }
                  : undefined
              }
              className={`group relative w-full overflow-hidden rounded-xl border px-4 py-3.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default ${
                isPicked
                  ? 'border-[#ff2846]/90 bg-[#2b060c]/80 shadow-[0_0_24px_rgba(255,40,70,0.28)]'
                  : light
                  ? 'border-[#d8d3d3] hover:border-[var(--sp-red)]'
                  : 'border-white/10 bg-[#0d0406]/85 hover:border-[#ff2846]/55 hover:bg-[#190609]/90'
              }`}
            >
              {poll.canSeeResults && (
                <motion.div
                  aria-hidden="true"
                  initial={{ width: 0 }}
                  animate={{ width: `${opt.percentage}%` }}
                  transition={{ type: 'spring', stiffness: 110, damping: 18 }}
                  className={`pointer-events-none absolute inset-y-0 left-0 ${
                    isPicked
                      ? 'bg-gradient-to-r from-[#b8071e]/55 via-[#8a0314]/45 to-[#ff2846]/25'
                      : 'bg-gradient-to-r from-[#5c0714]/40 to-[#240408]/20'
                  }`}
                >
                  {opt.percentage > 0 && (
                    <span className="absolute inset-y-0 right-0 w-[2px] bg-[#ff2846]/70 shadow-[0_0_8px_#ff2846]" />
                  )}
                </motion.div>
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5 font-semibold text-[#f3e9e7]">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isPicked
                        ? 'border-[#ff2846] bg-[#9e0418] text-white shadow-[0_0_14px_rgba(255,40,70,0.85)]'
                        : 'border-white/20 bg-black/55 text-white/35 group-hover:border-[#ff2846]/70 group-hover:text-[#ff4d63]'
                    }`}
                  >
                    <Skull className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{opt.label}</span>
                  {isLeader && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ff2846]/55 bg-[#2a0409] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#f5ede6]">
                      <Crown className="h-2.5 w-2.5 text-[#ff2846]" />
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
                      isPicked ? 'text-white' : 'text-[#ff4d63]'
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

      {error && <p className="relative z-10 mt-3 text-xs text-[#ff4d63]">{error}</p>}

      {/* Action / Status Footer */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#780e1c]/35 pt-4">
        {hasVoted ? (
          justVoted ? (
            <motion.div
              initial={!prefersReducedMotion ? { scale: 0.75, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#ff2846]/60 bg-[#3a050d]/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f5ede6] shadow-[0_0_20px_rgba(255,40,70,0.4)]"
            >
              <Skull className="h-3.5 w-3.5 text-[#ff2846]" />
              Fate Sealed!
            </motion.div>
          ) : null
        ) : poll.isClosed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sp-muted)]">
            <Skull className="h-3.5 w-3.5 text-[#780e1c]" />
            Poll Closed
          </span>
        ) : (
          <motion.button
            type="button"
            disabled={!selected.length || submitting}
            onClick={handleVote}
            whileHover={!prefersReducedMotion && selected.length ? { scale: 1.04 } : undefined}
            whileTap={!prefersReducedMotion && selected.length ? { scale: 0.95 } : undefined}
            className="sp-clay-pill cursor-pointer px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Skull className="h-3.5 w-3.5" />
            {submitting ? 'Sealing Verdict...' : 'Cast Vote'}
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
