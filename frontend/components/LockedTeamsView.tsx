'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HorrorLockOverlay } from '@/components/HorrorLockOverlay';

const GHOST_TEAMS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function LockedTeamsView({ compact = false }: { compact?: boolean }) {
  const cards = compact ? GHOST_TEAMS.slice(0, 6) : GHOST_TEAMS;

  return (
    <div className="relative grid overflow-hidden rounded-2xl border border-white/10 bg-[#080607]/60">
      {/* Blurred Ghost Roster Grid */}
      <div
        aria-hidden="true"
        className={`pointer-events-none col-start-1 row-start-1 grid select-none content-center gap-4 p-3 opacity-60 blur-[7px] sm:grid-cols-2 sm:p-5 ${
          compact ? '' : 'lg:grid-cols-3'
        }`}
      >
        {cards.map((idx) => (
          <div
            key={idx}
            className="sp-card sp-bracket-tl flex items-center justify-between p-4"
          >
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-11 w-12 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-sm font-bold text-[var(--sp-red)]">
                [--]
              </span>
              <div className="space-y-2">
                <div className="h-4 w-28 rounded bg-white/15" />
                <div className="h-2.5 w-20 rounded bg-white/10" />
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-white/25" />
          </div>
        ))}
      </div>

      <HorrorLockOverlay
        size={compact ? 'md' : 'lg'}
        eyebrow="Rosters Sealed"
        leadText="Scouting Is For"
        fracturedWord="COWARDS."
        bleedingLine="Face Them Blind."
        tagline={
          <>
            Verified squad rosters reveal{' '}
            <span className="font-semibold not-italic text-[#c9142b] drop-shadow-[0_0_12px_rgba(180,0,24,0.65)]">
              6 hours before match commencement
            </span>
            .
          </>
        }
      />
    </div>
  );
}
