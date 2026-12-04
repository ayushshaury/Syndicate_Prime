'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, RefreshCw, Vote } from 'lucide-react';
import { LockedPollView } from '@/components/LockedPollView';
import { PollCard } from '@/components/PollCard';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { Poll } from '@/lib/types';

export default function PollsPage() {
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
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--sp-line)] pb-6">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">Community Polls</span>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                COMMUNITY <span className="text-[var(--sp-red)]">POLLS</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                Back your favorite squad, predict the Domination Series champions, and watch live
                community hype shift in real time.
              </p>
            </div>

            {pollsPublished && polls.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/35 bg-[#ffb020]/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                  <Flame className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                  {polls.length} Active {polls.length === 1 ? 'Poll' : 'Polls'}
                </span>
                <span className="font-numeric inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                  <Vote className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                  {totalVotesCast} Total Votes
                </span>
                <button
                  type="button"
                  onClick={loadPolls}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:border-[var(--sp-red)] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            )}
          </div>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08} className="mt-10">
          {pollsPublished && polls.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {polls.map((poll, idx) => (
                <motion.div
                  key={poll.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.08 }}
                >
                  <PollCard poll={poll} />
                </motion.div>
              ))}
            </div>
          ) : (
            <LockedPollView multiple />
          )}
        </Scroll3DReveal>
      </div>
    </PageShell>
  );
}
