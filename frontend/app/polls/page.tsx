'use client';

import React, { useEffect, useState } from 'react';
import { PollCard } from '@/components/PollCard';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { Poll } from '@/lib/types';

export default function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ polls: Poll[]; dbConnected: boolean }>('/polls')
      .then((res) => {
        if (res.dbConnected) {
          setPolls(res.polls || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <span className="sp-eyebrow text-[#ffb020]">Community Polls</span>
          <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
            COMMUNITY <span className="text-[var(--sp-red)]">POLLS</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
            Predict match winners, vote for tournament MVPs, and shape upcoming events.
            Sign in to cast your vote.
          </p>
        </Scroll3DReveal>

        {polls.length === 0 ? (
          <div className="sp-hud-glass mt-10 p-10 text-center text-sm text-[var(--sp-muted)]">
            {loading ? 'Loading community polls...' : 'No active community polls right now.'}
          </div>
        ) : (
          <Scroll3DGrid className="mt-10 grid gap-6 md:grid-cols-2">
            {polls.map((poll) => (
              <Tilt3DCard key={poll.id}>
                <PollCard poll={poll} />
              </Tilt3DCard>
            ))}
          </Scroll3DGrid>
        )}
      </div>
    </PageShell>
  );
}
