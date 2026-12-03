'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ExternalLink, FileSpreadsheet, MessageSquare, Trophy, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { DOMINATION_REGISTRATION_URL, DOMINATION_SERIES_SLUG } from '@/lib/dominationSeries';

const STEPS = [
  {
    step: '01',
    title: 'Click Register Now',
    short: 'Start',
    icon: FileSpreadsheet,
    desc: 'All tournament registrations are handled through our official Google Form. Click any "Register Now" button on the site to open the registration form.',
    checklist: [
      'Direct Google Form registration — no separate form portal required',
      '100% free entry — zero hidden fees or slot charges',
      'Mandatory registration path for Domination Series: Extreme Rules Edition',
    ],
    ctaLabel: 'Register Now',
    ctaHref: DOMINATION_REGISTRATION_URL,
  },
  {
    step: '02',
    title: 'Fill Out the Google Form',
    short: 'Submit Form',
    icon: Users,
    desc: 'Complete every field inside the official Google Form with your Team Name, Team Leader contact, valid student/identity numbers, and all 4 mandatory squad players.',
    checklist: [
      'Full 4-player squad required (no unregistered players allowed)',
      'Double-check Free Fire UIDs and leader WhatsApp contact',
      'Ensure Bermuda & Purgatory maps are downloaded by all players',
    ],
    ctaLabel: 'Register Now',
    ctaHref: DOMINATION_REGISTRATION_URL,
  },
  {
    step: '03',
    title: 'Join Official WhatsApp Group',
    short: 'Verify Slot',
    icon: MessageSquare,
    desc: 'After submitting the Google Form, Team Leaders are added to the official Syndicate Prime WhatsApp group for room IDs, passwords, and announcements.',
    checklist: [
      'Admins verify Google Form entries and assign qualifier pools',
      'Max 12 squads per qualifier pool, 2 matches per group',
      'Stay active in the leader group before match kickoff',
    ],
    ctaLabel: 'View Series Hub',
    ctaHref: `/events/${DOMINATION_SERIES_SLUG}`,
  },
  {
    step: '04',
    title: 'Confirm Slot & Drop In',
    short: 'Compete',
    icon: Trophy,
    desc: 'Drop into Bermuda & Purgatory on match day, upload your end-game stats screenshot within 15 minutes, and climb the live Extreme Rules standings.',
    checklist: [
      'Extreme Rules: 15 pts for Booyah + 2 points per kill',
      'Top 12 squads advance to Sunday Grand Finals',
      'Tie-breakers: total kills first, then total damage',
    ],
    ctaLabel: 'View Leaderboard',
    ctaHref: '/leaderboard',
  },
];

export function HowToRegister() {
  const [active, setActive] = useState(0);
  const current = STEPS[active];
  const Icon = current.icon;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-12">
      {/* Left Interactive Step Selector */}
      <div className="space-y-2.5 lg:col-span-5">
        {STEPS.map((item, idx) => {
          const isSelected = idx === active;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActive(idx)}
              className={`group flex w-full items-center justify-between border p-4 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--sp-red)] bg-[var(--sp-panel)]'
                  : 'border-[var(--sp-line)] bg-[var(--sp-deep-black)] hover:border-[var(--sp-muted)]'
              }`}
            >
              <div className="flex items-center gap-4">
                <span
                  className={`font-numeric text-2xl font-bold transition-colors ${
                    isSelected ? 'text-[var(--sp-red)]' : 'text-[var(--sp-muted)] group-hover:text-white'
                  }`}
                >
                  {item.step}
                </span>
                <div>
                  <p className="font-heading text-lg tracking-wide text-white">
                    {item.title}
                  </p>
                  <p className="text-xs uppercase tracking-widest text-[var(--sp-muted)]">
                    Step {idx + 1} of 4 · {item.short}
                  </p>
                </div>
              </div>
              <ArrowRight
                className={`h-4 w-4 transition-transform ${
                  isSelected
                    ? 'translate-x-1 text-[var(--sp-red)]'
                    : 'text-[var(--sp-line)] group-hover:text-white'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Right Interactive Detail Panel */}
      <div className="sp-bracket-tl border border-[var(--sp-line)] bg-[var(--sp-panel)] p-7 md:p-9 lg:col-span-7">
        {/* Progress bar */}
        <div className="h-1 w-full bg-[var(--sp-soft-black)]">
          <div
            className="h-full bg-[var(--sp-red)] transition-all duration-300"
            style={{ width: `${((active + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            <div className="flex items-center justify-between">
              <span className="sp-eyebrow">
                Step {current.step} &middot; {current.short}
              </span>
              <Icon className="h-6 w-6 text-[var(--sp-red)]" />
            </div>

            <h3 className="font-display mt-3 text-3xl text-white md:text-4xl">
              {current.title}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-[var(--sp-muted)] md:text-base">
              {current.desc}
            </p>

            <ul className="mt-6 space-y-2.5 border-t border-[var(--sp-line)] pt-5">
              {current.checklist.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-white">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sp-red)]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7">
              {current.ctaHref.startsWith('http') ? (
                <a
                  href={current.ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn-primary"
                >
                  {current.ctaLabel}
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <Link href={current.ctaHref} className="sp-btn-primary">
                  {current.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
