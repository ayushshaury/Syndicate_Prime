'use client';

import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { HERO_CONFIG } from '@/lib/heroConfig';

function SocialIcon({ id }: { id: string }) {
  switch (id) {
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
  }
}

export function SocialRail({ onScrollDown }: { onScrollDown?: () => void }) {
  return (
    <aside
      aria-label="Social and scroll rail"
      className="fixed bottom-8 left-4 top-20 z-30 hidden w-10 flex-col items-center justify-between py-4 lg:flex xl:left-7"
    >
      {/* Top: Grid icon + small red square */}
      <div className="flex flex-col items-center gap-4">
        <LayoutGrid className="h-4 w-4 text-white/75" />
        <span className="h-2 w-2 bg-[var(--sp-red)] shadow-[0_0_8px_rgba(255,40,70,0.9)]" />
      </div>

      {/* Middle: Rotated FOLLOW US + stacked social icons */}
      <div className="flex flex-col items-center gap-5">
        <span
          className="origin-center -rotate-90 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.32em] text-white/60"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          FOLLOW US
        </span>

        <div className="mt-4 flex flex-col items-center gap-3.5">
          {HERO_CONFIG.socials.map((s) => (
            <a
              key={s.id}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              aria-label={s.label}
              className="text-white/60 transition-all hover:scale-110 hover:text-[var(--sp-red)] hover:drop-shadow-[0_0_8px_rgba(255,40,70,0.8)]"
            >
              <SocialIcon id={s.id} />
            </a>
          ))}
        </div>
      </div>

      {/* Bottom: Vertical line + rotated SCROLL DOWN + glowing red dot */}
      <button
        type="button"
        onClick={onScrollDown}
        className="group flex cursor-pointer flex-col items-center gap-5"
        aria-label="Scroll down"
      >
        <span className="h-12 w-[1px] bg-gradient-to-b from-transparent via-white/30 to-[var(--sp-red)]" />
        <span
          className="origin-center -rotate-90 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.32em] text-white/55 transition-colors group-hover:text-white"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          SCROLL DOWN
        </span>
        <span className="mt-4 h-2.5 w-2.5 rounded-full bg-[var(--sp-red)] shadow-[0_0_12px_rgba(255,40,70,1)] transition-transform group-hover:scale-125" />
      </button>
    </aside>
  );
}
