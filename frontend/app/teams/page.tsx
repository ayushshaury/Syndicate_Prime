'use client';

import React from 'react';
import { LockedTeamsView } from '@/components/LockedTeamsView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';

export default function TeamsPage() {
  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="border-b border-[var(--sp-line)] pb-6">
            <span className="sp-eyebrow text-[#ffb020]">Published Rosters</span>
            <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
              APPROVED <span className="text-[var(--sp-red)]">TEAMS</span>
            </h1>
          </div>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08} className="mt-10">
          <LockedTeamsView />
        </Scroll3DReveal>
      </div>
    </PageShell>
  );
}
