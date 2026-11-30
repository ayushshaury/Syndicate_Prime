import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-[var(--sp-line)] bg-[var(--sp-black)] py-14 text-[var(--sp-muted)]">
      <div className="sp-container">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center bg-[var(--sp-red)] font-display text-lg text-white">
                SP
              </span>
              <span className="font-display text-2xl tracking-wider text-white">
                SYNDICATE <span className="text-[var(--sp-red)]">PRIME</span>
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed">
              Free-to-enter competitive Free Fire tournaments, verified squad
              rosters, live match leaderboards, and community-driven polls.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/events" className="hover:text-white">
                  Events
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="hover:text-white">
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link href="/teams" className="hover:text-white">
                  Approved Teams
                </Link>
              </li>
              <li>
                <Link href="/polls" className="hover:text-white">
                  Community Polls
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-white">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--sp-line)] pt-6 text-xs md:flex-row md:items-center md:justify-between">
          <p>
            &copy; {new Date().getFullYear()} Syndicate Prime. All rights reserved.
          </p>
          <p className="text-[var(--sp-muted)]">
            Independent esports organiser. Not affiliated with or endorsed by Garena or Free Fire.
          </p>
        </div>
      </div>
    </footer>
  );
}
