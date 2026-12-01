import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Hero } from '@/components/Hero';
import { CinematicPreloader } from '@/components/CinematicPreloader';
import { ExplodeShowcase } from '@/components/ExplodeShowcase';
import { HomeLiveContent } from '@/components/HomeLiveContent';
import { HowToRegister } from '@/components/HowToRegister';
import { FaqAccordion } from '@/components/FaqAccordion';
import { Scroll3DReveal } from '@/components/Scroll3D';

export default function HomePage() {
  return (
    <div>
      {/* 0. Cinematic First-Load Experience & Display Recommendation */}
      <CinematicPreloader />

      {/* 1. Cyber-Neon 3D Hero */}
      <Hero />

      {/* 1b. Pinned 3D Armor Shard Explosion Showcase */}
      <ExplodeShowcase />

      {/* 2-5. Live DB-backed Events, Leaderboard, Teams & Poll */}
      <div id="next-section">
        <HomeLiveContent />
      </div>

      {/* 6. Interactive How to Register Stepper */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-black)] py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <span className="sp-eyebrow">05 // Compete for Free</span>
            <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
              How to Register
            </h2>
          </Scroll3DReveal>
          <Scroll3DReveal delay={0.08} rotateX={12}>
            <HowToRegister />
          </Scroll3DReveal>
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-20">
        <div className="sp-container max-w-4xl">
          <Scroll3DReveal>
            <span className="sp-eyebrow">06 // Rules &amp; Info</span>
            <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
              Frequently Asked Questions
            </h2>
          </Scroll3DReveal>
          <Scroll3DReveal delay={0.08} rotateX={12} className="mt-8">
            <FaqAccordion />
          </Scroll3DReveal>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="bg-[#080607] py-16 text-white">
        <Scroll3DReveal rotateX={14}>
          <div className="sp-container">
            <div className="sp-hud-glass flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-12">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">07 // Enter Now</span>
                <h2 className="font-display mt-2 text-4xl text-[#f3dcdc] md:text-5xl">
                  READY TO CLAIM YOUR SLOT?
                </h2>
                <p className="mt-2 text-sm font-medium text-[var(--sp-muted)] md:text-base">
                  Registration for Syndicate Prime Showdown Season 1 is open now — 100% free to enter.
                </p>
              </div>
              <Link
                href="/events/syndicate-prime-showdown-s1/register"
                className="sp-clay-pill shrink-0 px-7 py-4 text-xs font-bold uppercase tracking-[0.2em]"
              >
                Register Squad Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Scroll3DReveal>
      </section>
    </div>
  );
}
