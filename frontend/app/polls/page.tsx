'use client';

import React, { useEffect, useState } from 'react';
import { PollCard } from '@/components/PollCard';
import { apiFetch } from '@/lib/api';
import { SAMPLE_POLLS } from '@/lib/sampleData';
import { Poll } from '@/lib/types';

export default function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>(SAMPLE_POLLS);

  useEffect(() => {
    apiFetch<{ polls: Poll[]; dbConnected: boolean }>('/polls')
      .then((res) => {
        if (res.dbConnected && res.polls.length > 0) {
          setPolls(res.polls);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="sp-container py-14">
      <span className="sp-eyebrow">Community Voice</span>
      <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
        Community Polls
      </h1>
      <p className="mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
        Predict match winners, vote for tournament MVPs, and shape upcoming events.
        Sign in to cast your vote.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {polls.map((poll) => (
          <PollCard key={poll.id} poll={poll} />
        ))}
      </div>
    </div>
  );
}
