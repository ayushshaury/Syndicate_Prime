'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// Plays once per fresh page load/refresh; skipped during client-side navigation back to "/"
let introShownInSession = false;

export function CinematicPreloader() {
  const [visible, setVisible] = useState(() => !introShownInSession);

  const rootRef = useRef<HTMLDivElement>(null);
  const auraWrapRef = useRef<HTMLDivElement>(null);
  const auraCanvasRef = useRef<HTMLCanvasElement>(null);
  const contentWrapRef = useRef<HTMLDivElement>(null);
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
          scale: 1.05,
          y: -12,
          duration: 0.42,
          ease: 'power2.in',
        },
        0
      );
    }

    if (auraWrapRef.current) {
      tl.to(
        auraWrapRef.current,
        {
          scale: 1.18,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.inOut',
        },
        0.04
      );
    }

    if (rootRef.current) {
      tl.to(
        rootRef.current,
        {
          opacity: 0,
          duration: 0.52,
          ease: 'power3.inOut',
        },
        0.18
      );
    }
  }, []);

  // Pre-bake the blurred crimson-white eclipse halo once onto a generously padded GPU canvas so scale/rotate/parallax run at 60+ fps without edge clipping
  useEffect(() => {
    if (!visible) return;
    const canvas = auraCanvasRef.current;
    if (!canvas) return;
    const size = 768;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = size / 2;
    const cy = size / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.filter = 'blur(32px)';

    // Outer crimson conic arc kept well within canvas padding so blur never hits texture bounds
    const conic = ctx.createConicGradient((15 * Math.PI) / 180, cx, cy);
    conic.addColorStop(0.0, 'rgba(0,0,0,0)');
    conic.addColorStop(0.13, 'rgba(255,30,56,0.92)');
    conic.addColorStop(0.22, 'rgba(255,255,255,0.98)');
    conic.addColorStop(0.32, 'rgba(255,40,70,0.95)');
    conic.addColorStop(0.5, 'rgba(185,12,34,0.88)');
    conic.addColorStop(0.69, 'rgba(255,35,60,0.82)');
    conic.addColorStop(0.75, 'rgba(255,230,235,0.45)');
    conic.addColorStop(0.88, 'rgba(0,0,0,0)');
    conic.addColorStop(1.0, 'rgba(0,0,0,0)');

    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = conic;
    ctx.fill();

    // Specular white hotspot on upper-right curve
    const spotX = cx + size * 0.215;
    const spotY = cy - size * 0.1;
    const spotGrad = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, size * 0.135);
    spotGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
    spotGrad.addColorStop(0.45, 'rgba(255,40,70,0.72)');
    spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(spotX, spotY, size * 0.135, 0, Math.PI * 2);
    ctx.fill();

    // Inner black void carving out the crescent halo
    ctx.filter = 'blur(18px)';
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.212, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft radial alpha feather before the canvas border so rotation/scale never reveals a straight edge
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const maskGrad = ctx.createRadialGradient(cx, cy, size * 0.34, cx, cy, size * 0.485);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }, [visible]);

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

      // Smooth orbital rotation & scale zoom on pre-baked eclipse halo
      if (auraWrapRef.current) {
        gsap.set(auraWrapRef.current, { xPercent: -50, yPercent: -50 });
        master.fromTo(
          auraWrapRef.current,
          { opacity: 0, scale: 0.9, rotation: -10 },
          { opacity: 1, scale: 1.06, rotation: 10, duration: 2.6, ease: 'power1.inOut' },
          0
        );
      }

      // Cinematic scale-in depth on main centerpiece
      if (contentRef.current) {
        master.fromTo(
          contentRef.current,
          { scale: 0.94 },
          { scale: 1.02, duration: 2.6, ease: 'none' },
          0
        );
      }

      if (logoRef.current) {
        master.fromTo(
          logoRef.current,
          { opacity: 0, scale: 0.78, y: 12 },
          { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'power3.out' },
          0.08
        );
      }

      if (titleRef.current) {
        master.fromTo(
          titleRef.current,
          { opacity: 0, scale: 0.95, y: 14 },
          { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: 'power3.out' },
          0.2
        );
      }

      if (subRef.current) {
        master.fromTo(
          subRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' },
          0.38
        );
      }

      if (barRef.current) {
        master.fromTo(
          barRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 2.0, ease: 'power2.inOut' },
          0.22
        );
      }

      master.to({}, { duration: 0.3 });
    }, rootRef);

    return () => {
      ctx.revert();
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, triggerExit]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    if (auraWrapRef.current) {
      gsap.to(auraWrapRef.current, {
        x: -nx * 20,
        y: -ny * 14,
        duration: 0.65,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
    if (contentWrapRef.current) {
      gsap.to(contentWrapRef.current, {
        x: nx * 12,
        y: ny * 8,
        duration: 0.65,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      onMouseMove={handleMouseMove}
      role="status"
      aria-live="polite"
      aria-label="Loading Syndicate Prime"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black select-none"
      style={{ willChange: 'opacity' }}
    >
      {/* Pre-baked Crimson & White Eclipse Halo (generously padded canvas + radial feather prevents edge clipping) */}
      <div
        ref={auraWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[196vmin] w-[196vmin]"
        style={{ opacity: 0, willChange: 'transform, opacity' }}
      >
        <canvas ref={auraCanvasRef} className="h-full w-full" />
      </div>

      {/* Centered Clean Mark + Cinematography Typography + White Loading Bar */}
      <div
        ref={contentWrapRef}
        className="relative z-20 mx-auto max-w-2xl px-6 text-center"
        style={{ willChange: 'transform' }}
      >
        <div
          ref={contentRef}
          className="flex flex-col items-center"
          style={{ willChange: 'transform, opacity' }}
        >
          <div ref={logoRef} className="mb-7" style={{ opacity: 0, willChange: 'transform, opacity' }}>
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

          <h2
            ref={titleRef}
            className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-xl font-semibold uppercase tracking-[0.18em] text-transparent sm:text-3xl"
            style={{
              fontFamily: 'var(--font-cinema)',
              opacity: 0,
              willChange: 'transform, opacity',
            }}
          >
            ENGINEERED FOR BIG SCREENS
          </h2>

          <p
            ref={subRef}
            className="mt-2.5 max-w-md text-xs font-medium tracking-[0.06em] text-white/75 sm:text-sm"
            style={{
              fontFamily: 'var(--font-body)',
              opacity: 0,
              willChange: 'transform, opacity',
            }}
          >
            For the full 3D arena &amp; interactive experience, view on a Desktop or Laptop.
          </p>

          {/* Smooth GPU-scaled White Progress Bar starting cleanly at 0% */}
          <div className="mt-7 h-[2px] w-52 overflow-hidden bg-white/20 sm:w-64">
            <div
              ref={barRef}
              className="h-full w-full origin-left bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
              style={{ transform: 'scaleX(0)', willChange: 'transform' }}
            />
          </div>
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
