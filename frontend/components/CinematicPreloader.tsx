'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// Plays once per fresh page load/refresh; skipped during client-side navigation back to "/"
let introShownInSession = false;

export function CinematicPreloader() {
  const [visible, setVisible] = useState(() => !introShownInSession);

  const rootRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitingRef.current || !rootRef.current) return;
    exitingRef.current = true;
    introShownInSession = true;

    const tl = gsap.timeline({
      onComplete: () => setVisible(false),
    });

    if (contentRef.current) {
      tl.to(
        contentRef.current,
        {
          opacity: 0,
          y: -10,
          duration: 0.4,
          ease: 'power2.in',
        },
        0
      );
    }

    if (auraRef.current) {
      tl.to(
        auraRef.current,
        {
          scale: 1.12,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.inOut',
        },
        0.05
      );
    }

    if (rootRef.current) {
      tl.to(
        rootRef.current,
        {
          opacity: 0,
          duration: 0.55,
          ease: 'power3.inOut',
        },
        0.2
      );
    }
  }, []);

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const ctx = gsap.context(() => {
      const master = gsap.timeline({
        onComplete: () => {
          triggerExit();
        },
      });

      // Subtle living orbital drift on the crimson-white eclipse halo
      if (auraRef.current) {
        master.fromTo(
          auraRef.current,
          { opacity: 0, scale: 0.94, rotation: -6 },
          { opacity: 1, scale: 1.02, rotation: 6, duration: 2.8, ease: 'power1.inOut' },
          0
        );
      }

      if (logoRef.current) {
        master.fromTo(
          logoRef.current,
          { opacity: 0, scale: 0.85, y: 10 },
          { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: 'power3.out' },
          0.1
        );
      }

      if (titleRef.current) {
        master.fromTo(
          titleRef.current,
          { opacity: 0, y: 12, letterSpacing: '0.26em' },
          { opacity: 1, y: 0, letterSpacing: '0.18em', duration: 0.75, ease: 'power3.out' },
          0.25
        );
      }

      if (subRef.current) {
        master.fromTo(
          subRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' },
          0.45
        );
      }

      if (barRef.current) {
        master.fromTo(
          barRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 2.15, ease: 'power2.inOut' },
          0.2
        );
      }

      master.to({}, { duration: 0.35 });
    }, rootRef);

    return () => {
      ctx.revert();
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, triggerExit]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Syndicate Prime"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black select-none"
    >
      {/* Blurred Crimson & White Eclipse Halo (matching reference lighting in Red) */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[118vmin] w-[118vmin] -translate-x-1/2 -translate-y-1/2"
      >
        {/* Outer blurred crimson-to-white arc */}
        <div
          className="absolute inset-0 rounded-full blur-[56px] sm:blur-[72px]"
          style={{
            background:
              'conic-gradient(from 15deg, rgba(0,0,0,0) 0deg, rgba(255,30,56,0.92) 48deg, rgba(255,255,255,0.98) 78deg, rgba(255,40,70,0.95) 115deg, rgba(185,12,34,0.88) 180deg, rgba(255,35,60,0.82) 248deg, rgba(255,230,235,0.45) 268deg, rgba(0,0,0,0) 315deg, rgba(0,0,0,0) 360deg)',
          }}
        />
        {/* Intense specular white hotspot along upper-right curve */}
        <div
          className="absolute right-[2%] top-[24%] h-[32%] w-[24%] rotate-[18deg] rounded-full blur-[44px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,255,255,0.95) 0%, rgba(255,40,70,0.75) 52%, transparent 80%)',
          }}
        />
        {/* Deep pure-black inner void carving out the crescent halo */}
        <div className="absolute inset-[13%] rounded-full bg-black blur-[32px]" />
      </div>

      {/* Centered Clean Mark + Cinematography Typography + White Loading Bar */}
      <div
        ref={contentRef}
        className="relative z-20 mx-auto flex max-w-2xl flex-col items-center px-6 text-center"
      >
        {/* Crisp Pure White Geometric Syndicate X Mark */}
        <div ref={logoRef} className="mb-7">
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.22)] sm:h-16 sm:w-16"
            fill="currentColor"
            aria-hidden="true"
          >
            <polygon points="10,10 26,10 34,26 24,32" />
            <polygon points="54,10 38,10 14,54 30,54" />
            <polygon points="34,34 44,28 54,54 38,54" />
          </svg>
        </div>

        {/* Clean Cinematic Title */}
        <h2
          ref={titleRef}
          className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-xl font-semibold uppercase tracking-[0.18em] text-transparent sm:text-3xl"
          style={{ fontFamily: 'var(--font-cinema)' }}
        >
          ENGINEERED FOR BIG SCREENS
        </h2>

        {/* Crisp Display Recommendation */}
        <p
          ref={subRef}
          className="mt-2.5 max-w-md text-xs font-medium tracking-[0.06em] text-white/75 sm:text-sm"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          For the full 3D arena &amp; interactive experience, view on a Desktop or Laptop.
        </p>

        {/* Clean Horizontal White Progress Line */}
        <div className="mt-7 h-[2px] w-52 overflow-hidden bg-white/20 sm:w-64">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
          />
        </div>
      </div>

      {/* Subtle Skip Control */}
      <button
        type="button"
        onClick={triggerExit}
        className="absolute bottom-6 right-6 z-30 cursor-pointer text-[10px] font-medium uppercase tracking-[0.28em] text-white/40 transition-colors hover:text-white sm:bottom-8 sm:right-10"
        style={{ fontFamily: 'var(--font-body)' }}
      >
        Skip
      </button>
    </div>
  );
}
