import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="sp-container max-w-4xl py-16">
      <span className="sp-eyebrow">Our Mission</span>
      <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
        About Syndicate Prime
      </h1>
      <p className="mt-6 text-base leading-relaxed text-[var(--sp-muted)]">
        Syndicate Prime is an independent Free Fire esports tournament organiser
        committed to zero-entry-fee competition, transparent scoring, and fast
        mobile-first experiences for squads everywhere.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            title: 'Free to Enter',
            desc: 'Every Syndicate Prime tournament is 100% free to enter so talent—not entry fees—decides who rises.',
          },
          {
            title: 'Verified Rosters',
            desc: 'Free Fire UID validation and duplicate checks keep brackets fair and competitive.',
          },
          {
            title: 'Live Standings',
            desc: 'Match-by-match placement and elimination tracking published straight to the scoreboard.',
          },
        ].map((item) => (
          <div key={item.title} className="sp-card p-6">
            <h2 className="font-display text-2xl text-white">{item.title}</h2>
            <p className="mt-2 text-sm text-[var(--sp-muted)]">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 border-t border-[var(--sp-line)] pt-8">
        <Link href="/events" className="sp-btn-primary">
          Browse Tournaments
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
