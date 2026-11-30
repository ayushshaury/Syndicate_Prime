'use client';

import React, { useEffect, useRef } from 'react';

export const CORNER_LIGHTS_ENABLED = false;
export const BEAM_INTENSITY = 0.85;
export const BEAM_SWEEP_SPEED = 0.35;

interface CornerLightsProps {
  layer: 'back' | 'front';
  isMobile?: boolean;
  onBeamPulse?: (glowFactor: number) => void;
}

export function CornerLights({
  layer,
  isMobile = false,
  onBeamPulse,
}: CornerLightsProps) {
  const leftBeamRef = useRef<HTMLDivElement>(null);
  const rightBeamRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!CORNER_LIGHTS_ENABLED) return;
    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  useEffect(() => {
    if (!CORNER_LIGHTS_ENABLED) return;
    let rafId = 0;
    let smoothMx = 0;
    let smoothMy = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      smoothMx += (mouseRef.current.x - smoothMx) * 0.05;
      smoothMy += (mouseRef.current.y - smoothMy) * 0.05;

      // Asynchronous sweep (+-4 deg) & opacity pulse (0.5 to 0.9)
      const sweepLeft = Math.sin(t * BEAM_SWEEP_SPEED * 1.0) * 4 + smoothMx * 2.8;
      const sweepRight =
        Math.cos(t * BEAM_SWEEP_SPEED * 0.77 + 1.1) * 4 - smoothMx * 2.8;

      const flickerL = Math.sin(t * 17.3) > 0.96 ? 0.84 : 1;
      const flickerR = Math.cos(t * 13.7) > 0.96 ? 0.86 : 1;

      const opLeft =
        (0.7 + Math.sin(t * 0.92) * 0.2) *
        BEAM_INTENSITY *
        flickerL *
        (layer === 'front' ? 0.24 : 1);
      const opRight =
        (0.7 + Math.cos(t * 0.74 + 0.9) * 0.2) *
        BEAM_INTENSITY *
        flickerR *
        (layer === 'front' ? 0.22 : 1);

      if (leftBeamRef.current) {
        leftBeamRef.current.style.transform = `rotate(${29 + sweepLeft + smoothMy * 1.2}deg)`;
        leftBeamRef.current.style.opacity = String(opLeft);
      }
      if (rightBeamRef.current) {
        rightBeamRef.current.style.transform = `rotate(${-29 + sweepRight - smoothMy * 1.2}deg)`;
        rightBeamRef.current.style.opacity = String(opRight);
      }

      if (onBeamPulse && layer === 'back') {
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.92);
        onBeamPulse(pulse);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [layer, onBeamPulse]);

  if (!CORNER_LIGHTS_ENABLED) return null;

  const isFront = layer === 'front';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        isFront ? 'z-[24]' : 'z-[5]'
      }`}
      style={{ mixBlendMode: 'screen' }}
    >
      {/* Top-Left Crimson Light Shaft */}
      <div
        ref={leftBeamRef}
        className="absolute -left-24 -top-24 origin-top-left will-change-transform"
        style={{
          width: isFront ? '160px' : isMobile ? '280px' : '460px',
          height: '135vh',
          background:
            'linear-gradient(180deg, rgba(255,40,70,0.85) 0%, rgba(255,40,70,0.28) 42%, rgba(255,40,70,0.06) 76%, transparent 100%)',
          filter: isFront ? 'blur(26px)' : 'blur(46px)',
          transform: 'rotate(29deg)',
        }}
      >
        {/* Thin bright core line inside crimson shaft */}
        <div
          className="absolute left-1/2 top-0 h-[85%] w-[2px] -translate-x-1/2"
          style={{
            background:
              'linear-gradient(180deg, #fff1d6 0%, rgba(255,40,70,0.9) 32%, transparent 100%)',
            filter: 'blur(1px)',
          }}
        />
      </div>

      {/* Top-Right Amber Light Shaft */}
      <div
        ref={rightBeamRef}
        className="absolute -right-24 -top-24 origin-top-right will-change-transform"
        style={{
          width: isFront ? '150px' : isMobile ? '260px' : '440px',
          height: '135vh',
          background:
            'linear-gradient(180deg, rgba(255,176,32,0.78) 0%, rgba(255,176,32,0.24) 42%, rgba(255,40,70,0.06) 76%, transparent 100%)',
          filter: isFront ? 'blur(26px)' : 'blur(48px)',
          transform: 'rotate(-29deg)',
        }}
      >
        {/* Thin bright core line inside amber shaft */}
        <div
          className="absolute left-1/2 top-0 h-[85%] w-[2px] -translate-x-1/2"
          style={{
            background:
              'linear-gradient(180deg, #fff1d6 0%, rgba(255,176,32,0.9) 32%, transparent 100%)',
            filter: 'blur(1px)',
          }}
        />
      </div>

      {/* Back-layer only: top-corner anamorphic lens flares & bottom corner HUD glows */}
      {!isFront && (
        <>
          {/* Top-left anamorphic lens flare */}
          <div className="absolute left-4 top-16">
            <div className="h-3 w-3 rounded-full bg-[#fff1d6] shadow-[0_0_20px_6px_rgba(255,40,70,0.9)]" />
            <div
              className="absolute left-1/2 top-1/2 h-[2px] w-44 -translate-x-1/2 -translate-y-1/2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,40,70,0.85) 35%, #fff1d6 50%, rgba(255,40,70,0.85) 65%, transparent 100%)',
              }}
            />
          </div>

          {/* Top-right anamorphic lens flare */}
          <div className="absolute right-4 top-16">
            <div className="h-3 w-3 rounded-full bg-[#fff1d6] shadow-[0_0_20px_6px_rgba(255,176,32,0.85)]" />
            <div
              className="absolute left-1/2 top-1/2 h-[2px] w-44 -translate-x-1/2 -translate-y-1/2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,176,32,0.85) 35%, #fff1d6 50%, rgba(255,176,32,0.85) 65%, transparent 100%)',
              }}
            />
          </div>

          {/* Bottom-left & bottom-right low crimson glows behind HUD corners */}
          <div
            className="absolute -bottom-16 -left-16 h-64 w-80 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,40,70,0.34) 0%, transparent 70%)',
              filter: 'blur(36px)',
            }}
          />
          <div
            className="absolute -bottom-16 -right-16 h-64 w-80 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,40,70,0.32) 0%, rgba(255,176,32,0.12) 45%, transparent 72%)',
              filter: 'blur(36px)',
            }}
          />
        </>
      )}
    </div>
  );
}
