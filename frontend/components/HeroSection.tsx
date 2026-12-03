'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Crosshair, Trophy, Users } from 'lucide-react';
import { DOMINATION_REGISTRATION_URL } from '@/lib/dominationSeries';
import { LiveCountdown } from './LiveCountdown';

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const targetKickoff = useMemo(
    () => new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    []
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
    setOffset({ x, y });
  };

  const handleMouseLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="sp-grid-bg relative overflow-hidden border-b border-[var(--sp-line)] bg-[var(--sp-black)]"
    >
      {/* Subtle radial crimson glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-0 h-[560px] w-[560px] rounded-full opacity-25 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #F02B35 0%, transparent 70%)' }}
      />

      <div className="sp-container relative grid min-h-[calc(100vh-4rem)] items-center gap-10 py-12 lg:grid-cols-12 lg:py-16">
        {/* Left Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="z-10 lg:col-span-7"
        >
          <div className="sp-eyebrow">
            <span className="sp-live-dot" />
            <span>Free-to-Enter Free Fire Esports</span>
          </div>

          <h1
            className="font-display mt-5 text-white"
            style={{ fontSize: 'clamp(3rem, 7.2vw, 6.75rem)' }}
          >
            DROP IN.
            <br />
            DOMINATE THE <span className="text-[var(--sp-red)]">SYNDICATE</span>.
          </h1>

          <p className="mt-6 max-w-xl text-base font-medium leading-relaxed text-[var(--sp-muted)] md:text-lg">
            Zero entry fees. Verified Free Fire squads, live match-by-match
            standings, and high-stakes community tournaments engineered for
            serious competitors.
          </p>

          <div className="mt-6">
            <LiveCountdown targetDate={targetKickoff} label="Showdown S1 Kickoff" />
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={DOMINATION_REGISTRATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="sp-btn-primary"
            >
              Register Now
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link href="/events" className="sp-btn-secondary">
              Explore Events
            </Link>
          </div>

          {/* Compact Tournament Stats */}
          <div className="mt-12 grid max-w-lg grid-cols-3 border-t border-[var(--sp-line)] pt-6">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                <Trophy className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                Events
              </div>
              <p className="font-numeric mt-1 text-2xl font-bold text-white md:text-3xl">
                24+
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                <Users className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                Squads
              </div>
              <p className="font-numeric mt-1 text-2xl font-bold text-white md:text-3xl">
                640+
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                <Crosshair className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                Players
              </div>
              <p className="font-numeric mt-1 text-2xl font-bold text-white md:text-3xl">
                2.8K+
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Flat Editorial Artwork */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="relative lg:col-span-5"
        >
          <div className="relative mx-auto max-w-[460px]">
            {/* Thin geometric red outline frames */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 -top-3 h-full w-full border border-[var(--sp-red)]/70"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 -left-3 h-24 w-24 border-b-2 border-l-2 border-[var(--sp-red)]"
            />

            <div
              className="sp-bracket-tl relative aspect-[3/4] w-full overflow-hidden border border-[var(--sp-line)] bg-[var(--sp-deep-black)] transition-transform duration-200 ease-out"
              style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
              }}
            >
              <Image
                src="/images/hero-esports.jpg"
                alt="Syndicate Prime tactical esports competitor"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 460px"
                className="object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent opacity-85"
              />
              <div className="absolute left-4 top-4 border border-white/15 bg-[#080808]/85 px-2.5 py-1 font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                SP // 01-PRIME
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs uppercase tracking-widest text-white">
                <span className="font-semibold">Season 01 // Open Qualifiers</span>
                <span className="font-numeric font-bold text-[var(--sp-red)]">
                  FREE ENTRY
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Thin Editorial Marquee */}
      <div className="overflow-hidden border-t border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-2.5">
        <div className="sp-marquee-track gap-10 text-xs font-bold uppercase tracking-[0.2em] text-[var(--sp-muted)]">
          {[1, 2].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span>SYNDICATE PRIME SHOWDOWN S1 — REGISTRATION OPEN</span>
              <span className="text-[var(--sp-red)]">{"///"}</span>
              <span>FREE TO ENTER · 48 SQUADS</span>
              <span className="text-[var(--sp-red)]">{"///"}</span>
              <span>CRIMSON CLASH INVITATIONAL — LIVE STANDINGS</span>
              <span className="text-[var(--sp-red)]">{"///"}</span>
              <span>12 PTS BOOYAH · 1 PT PER KILL</span>
              <span className="text-[var(--sp-red)]">{"///"}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
