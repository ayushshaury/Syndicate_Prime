'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { HorrorLockOverlay } from '@/components/HorrorLockOverlay';

const GHOST_POOLS = ['POOL A', 'POOL B', 'POOL C', 'POOL D'];

export function LockedPoolsView({ compact = false }: { compact?: boolean }) {
  const pools = compact ? GHOST_POOLS.slice(0, 2) : GHOST_POOLS;

  return (
    <div className="relative grid overflow-hidden rounded-2xl border border-white/10 bg-[#080607]/60">
      {/* Blurred Ghost Pool Cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1 grid select-none content-center gap-5 p-4 opacity-55 blur-[7px] md:grid-cols-2 md:p-6"
      >
        {pools.map((label) => (
          <div key={label} className="sp-card sp-bracket-tl p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                <span className="font-heading text-base font-bold text-white">{label}</span>
              </div>
              <span className="h-4 w-20 rounded-full bg-white/10" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className="flex items-center justify-between rounded border border-white/[0.08] bg-[#080607]/80 px-3 py-2"
                >
                  <div className="h-3 w-20 rounded bg-white/15" />
                  <div className="h-3 w-8 rounded bg-[var(--sp-red)]/30" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <HorrorLockOverlay
        size={compact ? 'md' : 'lg'}
        eyebrow="Pools Sealed"
        leadText="Wait For The"
        fracturedWord="DRAW."
        bleedingLine="No Mercy In The Dark."
        tagline={
          <>
            Qualifier pools reveal{' '}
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
