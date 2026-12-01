'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Play } from 'lucide-react';
import { HERO_CONFIG } from '@/lib/heroConfig';
import { Nav } from './Nav';
import { SocialRail } from './SocialRail';
import { Particles } from './Particles';
import { HeroCharacter, type HeroScrollState } from './HeroCharacter';
import { HudBar } from './HudBar';
import { CornerLights } from './CornerLights';
import { Sparks } from './Sparks';

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const topMetaRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const scrollStateRef = useRef<HeroScrollState>({
    yaw: 0,
    pitch: 0,
    scale: 1,
    cameraZ: 1.65,
    cameraY: 0.04,
    fov: 34,
  });

  const [isMobile, setIsMobile] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);

  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(window.innerWidth < 1024);
      setIsTouch(window.matchMedia('(pointer: coarse)').matches);
    };
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  // Lenis smooth scroll + GSAP ScrollTrigger sync
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Entrance animations + ScrollTrigger scrub
  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Nav fades down
      if (navRef.current) {
        gsap.fromTo(
          navRef.current,
          { y: -24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, ease: 'power3.out' }
        );
      }

      // 2. Title letters stagger in with quick glitch/flicker
      const chars = gsap.utils.toArray<HTMLElement>('.sp-title-char');
      if (chars.length > 0) {
        gsap.fromTo(
          chars,
          { opacity: 0, y: 26, skewX: 8 },
          {
            opacity: 1,
            y: 0,
            skewX: 0,
            duration: 0.45,
            stagger: 0.04,
            ease: 'power2.out',
            onComplete: () => {
              gsap.to(chars, {
                opacity: 0.72,
                duration: 0.05,
                yoyo: true,
                repeat: 1,
                stagger: 0.02,
              });
            },
          }
        );
      }

      // 3. HUD bar slides up
      if (hudRef.current) {
        gsap.fromTo(
          hudRef.current,
          { y: 42, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.75, delay: 0.25, ease: 'power3.out' }
        );
      }

      // 4. ScrollTrigger 3D scrub choreography for model camera, title, flanking columns, and HUD bar
      if (heroRef.current) {
        gsap.to(scrollStateRef.current, {
          yaw: (22 * Math.PI) / 180,
          pitch: (-5 * Math.PI) / 180,
          scale: 1.14,
          cameraZ: 1.32,
          cameraY: 0.16,
          fov: 29,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        if (titleWrapRef.current) {
          gsap.fromTo(
            titleWrapRef.current,
            { y: 0, rotationX: 0, scale: 1, opacity: 1 },
            {
              y: -110,
              rotationX: 18,
              scale: 0.94,
              opacity: 0.25,
              transformPerspective: 1000,
              ease: 'none',
              immediateRender: false,
              overwrite: 'auto',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        if (leftColRef.current) {
          gsap.fromTo(
            leftColRef.current,
            { x: 0, y: 0, rotationY: 0, opacity: 1 },
            {
              x: -44,
              y: -24,
              rotationY: 12,
              opacity: 0,
              transformPerspective: 900,
              ease: 'none',
              immediateRender: false,
              overwrite: 'auto',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: '65% top',
                scrub: true,
              },
            }
          );
        }

        if (rightColRef.current) {
          gsap.fromTo(
            rightColRef.current,
            { x: 0, y: 0, rotationY: 0, opacity: 1 },
            {
              x: 44,
              y: -24,
              rotationY: -12,
              opacity: 0,
              transformPerspective: 900,
              ease: 'none',
              immediateRender: false,
              overwrite: 'auto',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: '65% top',
                scrub: true,
              },
            }
          );
        }

        if (topMetaRef.current) {
          gsap.fromTo(
            topMetaRef.current,
            { y: 0, opacity: 1 },
            {
              y: -28,
              opacity: 0,
              ease: 'none',
              immediateRender: false,
              overwrite: 'auto',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: '50% top',
                scrub: true,
              },
            }
          );
        }

        if (hudRef.current) {
          gsap.fromTo(
            hudRef.current,
            { y: 0, rotationX: 0, opacity: 1 },
            {
              y: 110,
              rotationX: -14,
              opacity: 0,
              transformPerspective: 1000,
              ease: 'none',
              immediateRender: false,
              overwrite: 'auto',
              scrollTrigger: {
                trigger: heroRef.current,
                start: 'top top',
                end: '70% top',
                scrub: true,
              },
            }
          );
        }
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  // Mouse pointer tracking for opposite parallax on giant title
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (isTouch) return;
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;

    if (titleWrapRef.current) {
      gsap.to(titleWrapRef.current, {
        x: -nx * 18,
        duration: 0.55,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  const scrollToNext = () => {
    const next = document.getElementById('next-section');
    if (!next) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(next, { offset: -16 });
    } else {
      next.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const titleLetters = HERO_CONFIG.brand.shortTitle.split('');

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#080607] pt-16 lg:min-h-screen"
    >
      {/* Hidden SVG feTurbulence filter for distressed/grunge title texture */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="sp-grunge" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="3"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Background overlays: subtle film grain, vignette, ember particles */}
      <CornerLights layer="back" isMobile={isMobile} />
      <div aria-hidden="true" className="sp-film-grain pointer-events-none absolute inset-0 z-[8]" />
      <div aria-hidden="true" className="sp-vignette pointer-events-none absolute inset-0 z-[8]" />
      <Particles isMobile={isMobile} />
      <Sparks layer="back" isMobile={isMobile} burstTrigger={burstTrigger} />
      <CornerLights layer="front" isMobile={isMobile} />
      <Sparks layer="front" isMobile={isMobile} burstTrigger={burstTrigger} />

      {/* Top Navigation & Left Vertical Social Rail */}
      <Nav ref={navRef} onRegisterHover={() => setBurstTrigger((n) => n + 1)} />
      <SocialRail onScrollDown={scrollToNext} />

      {/* Main Hero Stage (no z-index so children interleave cleanly with back/front beams & sparks) */}
      <div className="relative mx-auto flex w-full max-w-[1680px] flex-1 flex-col justify-between px-5 pt-4 md:px-10 lg:pl-20 lg:pr-10">
        {/* Top Meta Row */}
        <div ref={topMetaRef} className="relative z-30 flex items-start justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sp-red)] shadow-[0_0_8px_#ff2846]" />
            <span
              className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/80 sm:text-[11px] sm:tracking-[0.34em]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {HERO_CONFIG.topMeta.leftLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-right sm:gap-4">
            <div
              className="text-[9px] font-semibold uppercase leading-tight tracking-[0.18em] text-white/75 sm:text-[11px] sm:tracking-[0.26em]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              <div>{HERO_CONFIG.topMeta.rightLine1}</div>
              <div className="text-white">{HERO_CONFIG.topMeta.rightLine2}</div>
            </div>
            <div className="flex flex-col items-end gap-1 sm:gap-1.5">
              <span
                className="text-xl font-extrabold leading-none text-[var(--sp-red)] drop-shadow-[0_0_10px_rgba(255,40,70,0.75)] sm:text-2xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {HERO_CONFIG.topMeta.slideNumber}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: HERO_CONFIG.topMeta.totalBars }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-[3px] transition-all ${
                      i < HERO_CONFIG.topMeta.activeBar
                        ? 'w-4 bg-[var(--sp-red)] shadow-[0_0_6px_#ff2846] sm:w-5'
                        : 'w-2 bg-white/25 sm:w-2.5'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center Stage: Giant Title BEHIND + 3D Character IN FRONT + Flanking Columns */}
        <div className="relative flex flex-1 flex-col items-center justify-center py-2 lg:py-0">
          {/* Giant Distressed Title BEHIND character */}
          <div
            ref={titleWrapRef}
            className="pointer-events-none absolute top-[12%] z-10 flex w-full select-none justify-center sm:top-[14%] lg:top-[16%]"
          >
            <h1
              aria-label={HERO_CONFIG.brand.shortTitle}
              className="flex justify-center whitespace-nowrap text-center text-[clamp(3.2rem,17vw,7rem)] uppercase leading-[0.86] tracking-[-0.02em] text-[#f3dcdc] lg:text-[18vw]"
              style={{
                fontFamily: 'var(--font-display)',
                filter: 'url(#sp-grunge)',
                textShadow: '0 6px 24px rgba(0, 0, 0, 0.75)',
              }}
            >
              {titleLetters.map((char, idx) => (
                <span key={`${char}-${idx}`} className="sp-title-char inline-block">
                  {char}
                </span>
              ))}
            </h1>
          </div>

          {/* 3D Operator Character centered IN FRONT of title, fading behind HUD bar */}
          <div className="pointer-events-none relative z-20 -mb-16 mt-2 h-[50svh] min-h-[340px] max-h-[470px] w-full max-w-[540px] sm:h-[56svh] lg:-mb-20 lg:mt-0 lg:h-[74vh] lg:max-h-[760px] lg:max-w-[680px]">
            <HeroCharacter
              scrollStateRef={scrollStateRef}
              isMobile={isMobile}
              isTouch={isTouch}
            />
          </div>

          {/* Two Text Columns Flanking the Character (side-by-side on mobile too, matching PC) */}
          <div className="relative z-30 -mt-4 grid w-full grid-cols-2 items-end gap-3 pb-2 md:gap-6 lg:pointer-events-none lg:absolute lg:bottom-[10%] lg:left-0 lg:right-0 lg:mt-0 lg:flex lg:items-end lg:justify-between lg:pb-0">
            {/* Left Column */}
            <div ref={leftColRef} className="pointer-events-auto max-w-[300px]">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-red)] drop-shadow-[0_0_10px_rgba(255,40,70,0.45)] sm:text-sm sm:tracking-[0.22em] md:text-base"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {HERO_CONFIG.leftColumn.heading}
              </h2>
              <p
                className="mt-1.5 text-[10px] leading-snug text-[var(--sp-muted)] sm:mt-2 sm:text-xs sm:leading-relaxed md:text-sm"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONFIG.leftColumn.body}
              </p>
              <Link
                href={HERO_CONFIG.leftColumn.buttonHref}
                className="sp-clay-outline mt-2.5 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.14em] sm:mt-4 sm:px-5 sm:py-2.5 sm:text-[11px] sm:tracking-[0.22em]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                <span className="text-[var(--sp-red)]">&#187;</span>
                {HERO_CONFIG.leftColumn.buttonLabel}
                <span className="text-[var(--sp-amber)]">&#187;</span>
              </Link>
            </div>

            {/* Right Column */}
            <div ref={rightColRef} className="pointer-events-auto max-w-[300px] justify-self-end text-right">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-red)] drop-shadow-[0_0_10px_rgba(255,40,70,0.45)] sm:text-sm sm:tracking-[0.22em] md:text-base"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {HERO_CONFIG.rightColumn.heading}
              </h2>
              <p
                className="mt-1.5 text-[10px] leading-snug text-[var(--sp-muted)] sm:mt-2 sm:text-xs sm:leading-relaxed md:text-sm"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {HERO_CONFIG.rightColumn.body}
              </p>
              <Link
                href={HERO_CONFIG.rightColumn.buttonHref}
                className="sp-clay-outline mt-2.5 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.14em] sm:mt-4 sm:px-5 sm:py-2.5 sm:text-[11px] sm:tracking-[0.22em]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                <Play className="h-3 w-3 fill-[var(--sp-red)] text-[var(--sp-red)] sm:h-3.5 sm:w-3.5" />
                {HERO_CONFIG.rightColumn.buttonLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Glassmorphic HUD Bar */}
      <HudBar ref={hudRef} onScrollNext={scrollToNext} />
    </section>
  );
}
