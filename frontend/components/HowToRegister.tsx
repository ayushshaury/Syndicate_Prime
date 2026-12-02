'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ShieldCheck, Trophy, Users, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const STEPS = [
  {
    step: '01',
    title: 'Create Captain Account',
    short: 'Sign Up',
    icon: ShieldCheck,
    desc: 'Register your captain profile with an email address. Your account lets you submit rosters, track approvals, and vote in community polls.',
    checklist: [
      'Instant email-based public sign-up',
      '100% free — no entry fee or hidden passes',
      'Track pending, waitlisted, or approved slots in real time',
    ],
    ctaLabel: 'Create Account',
    ctaHref: '/signup',
  },
  {
    step: '02',
    title: 'Select Open Tournament',
    short: 'Pick Event',
    icon: Trophy,
    desc: 'Browse upcoming Free Fire events, inspect map pools (Bermuda, Purgatory, Kalahari), check slot availability, and review tournament rules.',
    checklist: [
      'Filter by Registration Open, Live, or Completed',
      'View prize pool breakdown & match schedule',
      'Check squad size & allowed substitutes per event',
    ],
    ctaLabel: 'Browse Events',
    ctaHref: '/events',
  },
  {
    step: '03',
    title: 'Submit Verified Roster',
    short: 'Add Squad',
    icon: Users,
    desc: 'Enter your Team Name, 2–5 character Tag, and 4 main players (plus optional substitutes) with their exact numeric Free Fire UIDs.',
    checklist: [
      'Automatic duplicate UID & conflict detection',
      'Assign roles: IGL, Rusher, Support, Sniper, Flex',
      'Real names & ages remain strictly admin-only',
    ],
    ctaLabel: 'Register Squad',
    ctaHref: '/events/syndicate-prime-showdown-s1/register',
  },
  {
    step: '04',
    title: 'Confirm Slot & Drop In',
    short: 'Compete',
    icon: Zap,
    desc: 'Once approved by Syndicate Prime admins, your squad receives an official slot number and appears on public team & leaderboard pages.',
    checklist: [
      '12 placement points for Booyah + 1 pt per kill',
      'Live match-by-match scoreboard updates',
      'Top-three podium recognition & prize eligibility',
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
              <Link href={current.ctaHref} className="sp-btn-primary">
                {current.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
