'use client';

import React, { useState } from 'react';
import { Poll } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { Check, Share2 } from 'lucide-react';
import Link from 'next/link';

export function PollCard({
  poll: initialPoll,
  light = false,
}: {
  poll: Poll;
  light?: boolean;
}) {
  const { user } = useAuth();
  const [poll, setPoll] = useState(initialPoll);
  const [selected, setSelected] = useState<string[]>(initialPoll.userOptionIds || []);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const hasVoted = poll.userOptionIds.length > 0;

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
    <div className={light ? 'sp-card-light p-6' : 'sp-card sp-bracket-tl p-6'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-red)]">
          {poll.type.replace('_', ' ')} Poll
        </span>
        <div className="flex items-center gap-3">
          <span className="font-numeric text-xs text-[var(--sp-muted)]">
            {poll.totalVotes} votes
          </span>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share poll"
            className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--sp-muted)] hover:text-[var(--sp-red)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>
      </div>

      <h3
        className={`font-heading mt-2 text-2xl ${
          light ? 'text-[var(--sp-text-on-light)]' : 'text-white'
        }`}
      >
        {poll.question}
      </h3>

      <div className="mt-5 space-y-2.5">
        {poll.options.map((opt) => {
          const isPicked = selected.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={hasVoted || poll.isClosed}
              onClick={() => toggleOption(opt.id)}
              className={`relative w-full overflow-hidden border px-4 py-3 text-left text-sm transition-all cursor-pointer disabled:cursor-default ${
                isPicked
                  ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/10'
                  : light
                  ? 'border-[#d8d3d3] hover:border-[var(--sp-red)]'
                  : 'border-[var(--sp-line)] hover:border-[var(--sp-red)]'
              }`}
            >
              {poll.canSeeResults && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--sp-red)]/18 transition-all duration-500"
                  style={{ width: `${opt.percentage}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold">
                  {isPicked && <Check className="h-4 w-4 text-[var(--sp-red)]" />}
                  {opt.label}
                </span>
                {poll.canSeeResults && (
                  <span className="font-numeric text-xs font-bold text-[var(--sp-red)]">
                    {opt.percentage}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {error && <p className="mt-3 text-xs text-[var(--sp-red)]">{error}</p>}

      <div className="mt-5 flex items-center justify-between">
        {!user ? (
          <Link href="/login" className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)] hover:underline">
            Sign in to vote &rarr;
          </Link>
        ) : hasVoted ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
            <Check className="h-3.5 w-3.5" />
            Vote recorded
          </span>
        ) : poll.isClosed ? (
          <span className="text-xs uppercase tracking-wider text-[var(--sp-muted)]">
            Poll closed
          </span>
        ) : (
          <button
            type="button"
            disabled={!selected.length || submitting}
            onClick={handleVote}
            className="sp-btn-primary !py-2 !px-4 !text-xs disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Cast Vote'}
          </button>
        )}
      </div>
    </div>
  );
}
