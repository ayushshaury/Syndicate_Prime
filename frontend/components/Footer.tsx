import React from 'react';
import Link from 'next/link';
import { HERO_CONFIG } from '@/lib/heroConfig';

export function Footer() {
  return (
    <footer className="border-t border-[var(--sp-line)] bg-[#080607] py-14 text-[var(--sp-muted)]">
      <div className="sp-container">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3">
              <svg
                viewBox="0 0 32 32"
                className="h-7 w-7 drop-shadow-[0_0_10px_rgba(255,40,70,0.85)]"
                fill="none"
              >
                <path
                  d="M5 5L14 16L5 27M27 5L18 16L27 27"
                  stroke="#ff2846"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 5L16 11L21 5M11 27L16 21L21 27"
                  stroke="#ffb020"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </svg>
              <span
                className="text-lg font-bold uppercase tracking-[0.22em] text-white"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                SYNDICATE <span className="text-[var(--sp-red)]">PRIME</span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed">
              Free-to-enter competitive Free Fire tournaments, verified squad
              rosters, live match leaderboards, and community-driven polls.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {HERO_CONFIG.socials.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-[var(--sp-red)]/35 bg-white/[0.03] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/80 transition-colors hover:border-[var(--sp-red)] hover:text-white"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3
              className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffb020]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/events" className="transition-colors hover:text-white">
                  Events
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="transition-colors hover:text-white">
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link href="/teams" className="transition-colors hover:text-white">
                  Approved Teams
                </Link>
              </li>
              <li>
                <Link href="/pools" className="transition-colors hover:text-white">
                  Qualifier Pools
                </Link>
              </li>
              <li>
                <Link href="/polls" className="transition-colors hover:text-white">
                  Community Polls
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3
              className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffb020]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="transition-colors hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="transition-colors hover:text-white">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center border-t border-[var(--sp-line)] pt-8 text-center">
          <p className="inline-flex flex-wrap items-baseline justify-center gap-2 text-xs text-white sm:text-[13px]">
            <span
              className="font-semibold uppercase tracking-[0.2em]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Krafted with
            </span>
            <span aria-label="love" className="relative top-[2px] text-sm leading-none">
              💖
            </span>
            <span
              className="font-semibold uppercase tracking-[0.2em]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              By
            </span>
            <span
              className="pl-0.5 text-lg font-bold italic leading-none tracking-[0.02em] text-white sm:text-[20px]"
              style={{ fontFamily: 'var(--font-signature)' }}
            >
              Shaurya
            </span>
          </p>

          <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-[var(--sp-muted)]/75">
            &copy; {new Date().getFullYear()} Syndicate Prime. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
