'use client';

import React from 'react';
import { HorrorLockOverlay } from '@/components/HorrorLockOverlay';

export function LockedPollView({ multiple = false }: { multiple?: boolean }) {
  const cardCount = multiple ? 2 : 1;

  return (
    <div className="relative grid overflow-hidden rounded-2xl border border-white/10 bg-[#080607]/60">
      {/* Blurred Ghost Poll Card(s) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none col-start-1 row-start-1 grid select-none content-center gap-6 p-3 opacity-60 blur-[7px] sm:p-5 ${
          multiple ? 'md:grid-cols-2' : ''
        }`}
      >
        {Array.from({ length: cardCount }).map((_, cardIdx) => (
          <div key={cardIdx} className="sp-card sp-bracket-tl p-5">
            <div className="flex items-center justify-between">
              <div className="h-5 w-24 rounded-full bg-[var(--sp-red)]/25" />
              <div className="h-3 w-16 rounded bg-white/15" />
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-5 w-4/5 rounded bg-white/15" />
              <div className="h-5 w-3/5 rounded bg-white/10" />
            </div>
            <div className="mt-5 space-y-2.5">
              {[72, 54, 40, 26].map((pct) => (
                <div
                  key={pct}
                  className="relative overflow-hidden rounded border border-white/10 bg-[#080607]/85 px-3.5 py-2.5"
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[var(--sp-red)]/20"
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative flex items-center justify-between">
                    <div className="h-3 w-28 rounded bg-white/15" />
                    <span className="font-numeric text-xs text-white/30">—%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <HorrorLockOverlay
        size={multiple ? 'lg' : 'md'}
        eyebrow="Oracle Sealed"
        leadText="Save Your"
        fracturedWord="HYPE."
        bleedingLine="Bleed First."
        tagline={
          <>
            Live match predictions open{' '}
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
