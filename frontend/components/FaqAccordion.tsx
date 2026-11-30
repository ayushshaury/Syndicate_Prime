'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Are Syndicate Prime tournaments really free to enter?',
    a: 'Yes. Every official Syndicate Prime Free Fire tournament is 100% free to enter. No entry fees, no hidden slot charges.',
  },
  {
    q: 'How many players do we need to register a squad?',
    a: 'A standard Free Fire squad requires 4 main players and allows up to 2 optional substitutes (depending on the event settings). Every player must have a valid numeric Free Fire UID.',
  },
  {
    q: 'How is the leaderboard scored?',
    a: 'By default, 1st place (Booyah) earns 12 placement points, 2nd earns 9, 3rd earns 8, down to 10th place (1 pt), plus 1 point per elimination. Tie-breakers check Booyahs, placement points, kill points, and last match placement.',
  },
  {
    q: 'Can we edit our roster after submitting?',
    a: 'Yes, captains can view their registration status and manage updates from My Account before the admin roster lock deadline.',
  },
  {
    q: 'Is Syndicate Prime affiliated with Garena?',
    a: 'No. Syndicate Prime is an independent esports tournament organiser and is not affiliated with or endorsed by Garena or Free Fire.',
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[var(--sp-line)] border border-[var(--sp-line)] bg-[var(--sp-panel)]">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[var(--sp-soft-black)]/50 cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <span className="font-numeric text-xs font-bold text-[var(--sp-red)]">
                  0{idx + 1}
                </span>
                <span className="font-heading text-lg tracking-wide text-white">
                  {item.q}
                </span>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[var(--sp-red)] transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[var(--sp-line)]/60 bg-[var(--sp-black)]/50 px-6 py-4 pl-14 text-sm leading-relaxed text-[var(--sp-muted)]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
