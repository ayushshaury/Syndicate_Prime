'use client';

import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Lock } from 'lucide-react';

interface HorrorLockOverlayProps {
  eyebrow: string;
  leadText: string;
  fracturedWord: string;
  bleedingLine: string;
  tagline: React.ReactNode;
  size?: 'lg' | 'md';
}

export function HorrorLockOverlay({
  eyebrow,
  leadText,
  fracturedWord,
  bleedingLine,
  tagline,
  size = 'lg',
}: HorrorLockOverlayProps) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = useId().replace(/:/g, '');
  const crackGradId = `spCrackBlood-${rawId}`;
  const dripGradId = `spBloodDrip-${rawId}`;
  const isCompact = size === 'md';

  return (
    <div
      className={`relative z-20 col-start-1 row-start-1 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(7,2,3,0.92)_0%,rgba(5,2,3,0.78)_58%,rgba(5,2,3,0.52)_100%)] text-center backdrop-blur-[2px] ${
        isCompact ? 'min-h-[340px] px-4 py-7' : 'min-h-[420px] px-6 py-10'
      }`}
    >
      {/* Subtle Deep Blood Mist Glow Behind Title */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#61000d]/25 blur-3xl ${
          isCompact ? 'h-48 w-72' : 'h-64 w-[28rem]'
        }`}
      />

      {/* Forged Obsidian & Blood Padlock */}
      <div className="relative flex flex-col items-center">
        <motion.div
          animate={prefersReducedMotion ? undefined : { scale: [1, 1.045, 1] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className={`relative flex items-center justify-center rounded-full border border-[#780e1c]/80 bg-gradient-to-b from-[#1c0609] via-[#0e0305] to-[#050102] shadow-[0_14px_36px_rgba(0,0,0,0.95),0_0_32px_rgba(140,0,20,0.45),inset_0_1px_1px_rgba(255,215,210,0.16)] ${
            isCompact ? 'h-12 w-12' : 'h-16 w-16'
          }`}
        >
          <Lock
            className={`text-[#e8dcd9] drop-shadow-[0_0_10px_rgba(180,10,30,0.75)] ${
              isCompact ? 'h-5 w-5' : 'h-6 w-6'
            }`}
          />
        </motion.div>
        {/* Single subtle blood drop hanging below padlock */}
        <svg aria-hidden="true" viewBox="0 0 16 18" className="-mt-1 h-4 w-4 overflow-visible">
          <path d="M8 0 C8 0 13 8 13 12 A5 5 0 1 1 3 12 C3 8 8 0 8 0 Z" fill="#8a0314" />
          <ellipse cx="6.2" cy="12" rx="1.1" ry="1.8" fill="#e6394e" opacity="0.55" />
        </svg>
      </div>

      {/* Theatrical Tracking Eyebrow */}
      <p
        className={`mt-2.5 font-semibold uppercase tracking-[0.4em] text-[#a81c2e] ${
          isCompact ? 'text-[9px]' : 'text-[10px] tracking-[0.44em]'
        }`}
        style={{ fontFamily: 'var(--font-cinema)' }}
      >
        {eyebrow}
      </p>

      {/* Luxury Horror Headline: Fractured Word + Arterial Dripping Sub-line */}
      <h3 className={`relative select-none uppercase ${isCompact ? 'mt-2.5 max-w-md' : 'mt-4 max-w-4xl'}`}>
        <span
          className={`inline-flex flex-wrap items-baseline justify-center gap-x-2.5 font-bold leading-none tracking-[0.1em] ${
            isCompact
              ? 'text-xl sm:text-2xl md:text-[1.7rem]'
              : 'text-3xl tracking-[0.11em] sm:text-4xl lg:text-[3.25rem]'
          }`}
          style={{ fontFamily: 'var(--font-cinema)' }}
        >
          <span className="bg-gradient-to-b from-[#f3ebe4] via-[#d2c5be] to-[#756563] bg-clip-text text-transparent drop-shadow-[0_8px_22px_rgba(0,0,0,0.98)]">
            {leadText}
          </span>

          {/* Fractured / Cleaved Word with Blood Seeping from the Break */}
          <span className="relative inline-block px-1">
            <span className="invisible">{fracturedWord}</span>

            {/* Upper cleaved shard */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -translate-x-[2px] -translate-y-[1.5px] -rotate-[1.1deg] bg-gradient-to-b from-[#f5ede6] via-[#d7cac3] to-[#8f7b78] bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 42%, 0 64%)' }}
            >
              {fracturedWord}
            </span>

            {/* Lower cleaved shard */}
            <span
              aria-hidden="true"
              className="absolute inset-0 translate-x-[2.5px] translate-y-[2px] rotate-[0.9deg] bg-gradient-to-b from-[#d8cbc4] via-[#a38e8b] to-[#5e4d4b] bg-clip-text text-transparent drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
              style={{ clipPath: 'polygon(0 65%, 100% 43%, 100% 100%, 0 100%)' }}
            >
              {fracturedWord}
            </span>

            {/* Jagged fracture seam + blood oozing out of the crack */}
            <svg
              aria-hidden="true"
              viewBox="0 0 140 60"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -inset-x-1 -top-0.5 h-[135%] w-[108%] overflow-visible"
            >
              <defs>
                <linearGradient id={crackGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d10d27" />
                  <stop offset="60%" stopColor="#7a0010" />
                  <stop offset="100%" stopColor="#380006" />
                </linearGradient>
              </defs>
              <path
                d="M2 37 L38 30 L56 33 L94 24 L138 19"
                fill="none"
                stroke="#050102"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M2 37 L38 30 L56 33 L94 24 L138 19"
                fill="none"
                stroke="#a8081e"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M54 33 C52 40 50 47 52.5 52 C54.5 55.5 58 53 57 48 C56 43 56 37 56 33 Z"
                fill={`url(#${crackGradId})`}
              />
              <path
                d="M93 24 C91.5 31 90 36 92 40 C93.5 42.5 96 41 95.5 37 C95 32 95 27 95 24 Z"
                fill={`url(#${crackGradId})`}
              />
            </svg>
          </span>
        </span>

        {/* Arterial Bleeding Sub-headline with Organic SVG Blood Drips */}
        <span className={`relative mt-2 inline-block px-4 ${isCompact ? 'mb-5' : 'mb-8'}`}>
          <span
            className={`relative z-10 block bg-gradient-to-b from-[#e81c36] via-[#9e0418] to-[#52000a] bg-clip-text font-bold italic leading-[1.05] tracking-[0.08em] text-transparent drop-shadow-[0_4px_24px_rgba(165,0,24,0.65)] ${
              isCompact ? 'text-2xl sm:text-3xl' : 'text-3xl tracking-[0.09em] sm:text-5xl md:text-[3.2rem]'
            }`}
            style={{ fontFamily: 'var(--font-signature)' }}
          >
            {bleedingLine}
          </span>

          <svg
            aria-hidden="true"
            viewBox="0 0 360 56"
            preserveAspectRatio="none"
            className={`pointer-events-none absolute left-0 top-[82%] w-full overflow-visible ${
              isCompact ? 'h-8' : 'h-11'
            }`}
          >
            <defs>
              <linearGradient id={dripGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9e0418" />
                <stop offset="55%" stopColor="#6e000e" />
                <stop offset="100%" stopColor="#2e0004" />
              </linearGradient>
            </defs>
            <path
              d="M62 2 C66 2 69 4 71 8 C70 18 66 28 69 34 C71 38 76 36 74 29 C72 21 75 11 76 4 C76 2 79 2 80 2 Z M107 2 C110 2 112 4 112 7 C110 18 107 39 110.5 47 C113 52 118 49 116 40 C114 30 115 14 117 4 C117 2 119 2 121 2 Z M203 2 C206 2 208 4 208 7 C206 16 204 29 207 35 C209 39 214 37 212 30 C210 22 212 12 214 4 C214 2 216 2 218 2 Z M277 2 C280 2 282 4 282 7 C280 20 276 42 280 51 C282.5 56 288 52 285.5 43 C283 32 285 15 287 4 C287 2 289 2 291 2 Z"
              fill={`url(#${dripGradId})`}
            />
            <circle cx="92" cy="18" r="2.2" fill="#8f0214" />
            <circle cx="152" cy="24" r="2.6" fill="#7a0010" />
            <circle cx="154" cy="34" r="1.4" fill="#a8081e" />
            <circle cx="244" cy="21" r="2" fill="#8f0214" />
            <ellipse cx="70.5" cy="31" rx="1" ry="2.2" fill="#ff7084" opacity="0.55" />
            <ellipse cx="112" cy="44" rx="1.1" ry="2.6" fill="#ff7084" opacity="0.6" />
            <ellipse cx="281.5" cy="47" rx="1.2" ry="2.8" fill="#ff7084" opacity="0.6" />

            {!prefersReducedMotion && (
              <motion.circle
                cx="112.5"
                cy="48"
                r="2.2"
                fill="#a8081e"
                animate={{ cy: [48, 66], opacity: [0.95, 0], r: [2.2, 1.3] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeIn', repeatDelay: 1.4 }}
              />
            )}
            {!prefersReducedMotion && (
              <motion.circle
                cx="282"
                cy="51"
                r="2.4"
                fill="#960518"
                animate={{ cy: [51, 70], opacity: [0.95, 0], r: [2.4, 1.4] }}
                transition={{
                  duration: 3.1,
                  repeat: Infinity,
                  ease: 'easeIn',
                  delay: 1.1,
                  repeatDelay: 1.8,
                }}
              />
            )}
          </svg>
        </span>
      </h3>

      {/* Atmospheric Horror Tagline */}
      <p
        className={`mt-1 italic leading-relaxed tracking-[0.03em] text-[#9c8d8b] drop-shadow-[0_4px_14px_rgba(0,0,0,0.98)] ${
          isCompact ? 'max-w-xs text-sm' : 'max-w-lg text-base sm:text-lg'
        }`}
        style={{ fontFamily: 'var(--font-signature)' }}
      >
        {tagline}
      </p>

      <span
        aria-hidden="true"
        className={`h-[1px] bg-gradient-to-r from-transparent via-[#8a0314] to-transparent ${
          isCompact ? 'mt-3 w-32' : 'mt-5 w-44'
        }`}
      />
    </div>
  );
}
