'use client';

import React, { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { DOMINATION_REGISTRATION_URL } from '@/lib/dominationSeries';

interface FaqItem {
  q: string;
  a: React.ReactNode;
}

const FAQS: FaqItem[] = [
  {
    q: 'How do we register our squad for the tournament?',
    a: (
      <span>
        All registrations must be completed through our official Google Form. Simply click{' '}
        <a
          href={DOMINATION_REGISTRATION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-[var(--sp-red)] underline underline-offset-4 hover:text-white"
        >
          Register Now
          <ExternalLink className="h-3.5 w-3.5" />
        </a>{' '}
        and fill out the Google Form with your 4-player squad details and valid student/identity numbers. Once submitted, your Team Leader will be added to the official WhatsApp group.
      </span>
    ),
  },
  {
    q: 'Are Syndicate Prime tournaments really free to enter?',
    a: 'Yes. Every official Syndicate Prime Free Fire tournament is 100% free to enter. No entry fees, no hidden slot charges.',
  },
  {
    q: 'How many players do we need to register a squad?',
    a: 'A full Free Fire squad requires 4 mandatory main players (with zero unregistered players allowed). Every player must have a valid numeric Free Fire UID and pre-downloaded Bermuda & Purgatory maps.',
  },
  {
    q: 'How is the leaderboard scored?',
    a: 'Under Domination Series: Extreme Rules Edition, 1st place (Booyah) earns 15 placement points, 2nd earns 12, 3rd earns 10, down to 8th place (1 pt), plus 2 points per elimination. Tie-breakers check total kills first, then total damage.',
  },
  {
    q: 'Can we edit our roster after submitting?',
    a: 'Captains can request approved adjustments with Syndicate Prime admins through the official tournament WhatsApp group before the roster lock deadline.',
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
