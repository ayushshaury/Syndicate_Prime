import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

export default function AboutPage() {
  return (
    <PageShell>
      <div className="sp-container max-w-4xl py-16">
        <Scroll3DReveal>
          <span className="sp-eyebrow text-[#ffb020]">05 // Our Mission</span>
          <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
            ABOUT <span className="text-[var(--sp-red)]">SYNDICATE PRIME</span>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-[var(--sp-muted)]">
            Syndicate Prime is a student-driven esports organization formed by BIT Sindri
            students—with the vision of creating a competitive yet fair Free Fire esports
            platform for all. Built on transparency, integrity, and equal opportunity, this
            initiative is by us, for us, designed to give new talent a genuine stage to
            compete and rise.
          </p>
        </Scroll3DReveal>

        <Scroll3DGrid className="mt-10 grid gap-6 md:grid-cols-3">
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
            <Tilt3DCard key={item.title} className="h-full">
              <div className="sp-card sp-bracket-tl h-full p-6">
                <h2
                  className="text-lg font-bold uppercase tracking-[0.1em] text-[#ffb020]"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {item.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--sp-muted)]">{item.desc}</p>
              </div>
            </Tilt3DCard>
          ))}
        </Scroll3DGrid>

        <div className="mt-12 border-t border-[var(--sp-line)] pt-8">
          <Link href="/events" className="sp-btn-primary">
            Browse Tournaments
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
