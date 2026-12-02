'use client';

import React from 'react';
import { LockedPollView } from '@/components/LockedPollView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';

export default function PollsPage() {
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
          </p>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08} className="mt-10">
          <LockedPollView multiple />
        </Scroll3DReveal>
      </div>
    </PageShell>
  );
}
