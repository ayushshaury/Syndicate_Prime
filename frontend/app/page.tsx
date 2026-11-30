import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { HeroSection } from '@/components/HeroSection';
import { HomeLiveContent } from '@/components/HomeLiveContent';
import { HowToRegister } from '@/components/HowToRegister';
import { FaqAccordion } from '@/components/FaqAccordion';

export default function HomePage() {
  return (
    <div>
      {/* 1. Editorial Hero */}
      <HeroSection />

      {/* 2-5. Live DB-backed Events, Leaderboard, Teams & Poll */}
      <HomeLiveContent />

      {/* 6. Interactive How to Register Stepper */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-black)] py-20">
        <div className="sp-container">
          <span className="sp-eyebrow">05 // Compete for Free</span>
          <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
            How to Register
          </h2>
          <HowToRegister />
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-20">
        <div className="sp-container max-w-4xl">
          <span className="sp-eyebrow">06 // Rules &amp; Info</span>
          <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8">
            <FaqAccordion />
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="bg-[var(--sp-red)] py-16 text-white">
        <div className="sp-container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-4xl md:text-5xl">
              READY TO CLAIM YOUR SLOT?
            </h2>
            <p className="mt-2 text-sm font-medium text-white/90 md:text-base">
              Registration for Syndicate Prime Showdown Season 1 is open now — 100% free to enter.
            </p>
          </div>
          <Link
            href="/events/syndicate-prime-showdown-s1/register"
            className="inline-flex items-center gap-2 bg-[#080808] px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition-transform hover:-translate-y-0.5"
          >
            Register Squad Now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
