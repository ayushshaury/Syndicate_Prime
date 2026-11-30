'use client';

import React, { useEffect, useRef } from 'react';

export const SPARKS_ENABLED = false;
export const SPARK_RATE = 28;
export const SPARK_MAX = 90;

interface SparkParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  driftPhase: number;
  size: number;
  life: number;
  maxLife: number;
  inBeam: boolean;
}

interface SparksProps {
  layer: 'back' | 'front';
  isMobile: boolean;
  burstTrigger?: number;
}

export function Sparks({ layer, isMobile, burstTrigger = 0 }: SparksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const burstQueueRef = useRef(0);

  // Trigger burst on mount (hero appears) & whenever burstTrigger increments (REGISTER NOW hover)
  useEffect(() => {
    if (!SPARKS_ENABLED) return;
    burstQueueRef.current += layer === 'front' ? 8 : 18;
  }, [burstTrigger, layer]);

  useEffect(() => {
    if (!SPARKS_ENABLED) return;
    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: e.clientX / window.innerWidth,
        y: e.clientY / window.innerHeight,
      };
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  useEffect(() => {
    if (!SPARKS_ENABLED) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const maxSparks =
      layer === 'front'
        ? isMobile
          ? 16
          : Math.round(SPARK_MAX * 0.4)
        : isMobile
          ? 34
          : SPARK_MAX;

    const rate =
      layer === 'front'
        ? isMobile
          ? SPARK_RATE * 0.25
          : SPARK_RATE * 0.4
        : isMobile
          ? SPARK_RATE * 0.5
          : SPARK_RATE;

    const sparks: SparkParticle[] = [];

    const spawnSpark = (corner?: 'tl' | 'tr' | 'bl' | 'br') => {
      if (sparks.length >= maxSparks) return;

      const pick =
        corner ??
        (Math.random() < 0.78
          ? Math.random() < 0.5
            ? 'tl'
            : 'tr'
          : Math.random() < 0.5
            ? 'bl'
            : 'br');

      const speed = (layer === 'front' ? 230 : 180) + Math.random() * 240;
      let x = 0;
      let y = 0;
      let angle = 0;

      if (pick === 'tl') {
        x = Math.random() * 70;
        y = 30 + Math.random() * 70;
        angle = ((28 + (Math.random() - 0.5) * 18) * Math.PI) / 180;
      } else if (pick === 'tr') {
        x = width - Math.random() * 70;
        y = 30 + Math.random() * 70;
        angle = ((152 + (Math.random() - 0.5) * 18) * Math.PI) / 180;
      } else if (pick === 'bl') {
        x = Math.random() * 90;
        y = height - Math.random() * 60;
        angle = ((-32 + (Math.random() - 0.5) * 20) * Math.PI) / 180;
      } else {
        x = width - Math.random() * 90;
        y = height - Math.random() * 60;
        angle = ((-148 + (Math.random() - 0.5) * 20) * Math.PI) / 180;
      }

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx,
        vy,
        driftPhase: Math.random() * Math.PI * 2,
        size: (layer === 'front' ? 0.5 : 0.7) + Math.random() * (layer === 'front' ? 1.4 : 1.8),
        life: 0,
        maxLife: 0.6 + Math.random() * 1.0,
        inBeam: pick === 'tl' || pick === 'tr',
      });
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    let spawnAccumulator = 0;
    let nextBurstIn = 2 + Math.random() * 2;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Continuous emission
      spawnAccumulator += rate * dt;
      while (spawnAccumulator >= 1) {
        spawnSpark();
        spawnAccumulator -= 1;
      }

      // Periodic corner burst every 2 to 4 seconds (15-25 sparks)
      nextBurstIn -= dt;
      if (nextBurstIn <= 0) {
        nextBurstIn = 2 + Math.random() * 2;
        const burstCorner = Math.random() < 0.5 ? 'tl' : 'tr';
        const count = layer === 'front' ? 8 : 15 + Math.floor(Math.random() * 11);
        for (let i = 0; i < count; i++) {
          spawnSpark(burstCorner);
        }
      }

      // Queued bursts (entrance / hover)
      if (burstQueueRef.current > 0) {
        const corner = Math.random() < 0.5 ? 'tl' : 'tr';
        const batch = Math.min(burstQueueRef.current, 24);
        for (let i = 0; i < batch; i++) {
          spawnSpark(corner);
        }
        burstQueueRef.current = 0;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      const mx = mouseRef.current.x * width;
      const my = mouseRef.current.y * height;

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        s.prevX = s.x;
        s.prevY = s.y;

        // Slight curved drift + gentle mouse deflection
        const drift = Math.sin(s.life * 6 + s.driftPhase) * 28;
        const dx = mx - s.x;
        const dy = my - s.y;
        const distSq = dx * dx + dy * dy;
        let deflectX = 0;
        let deflectY = 0;
        if (distSq > 900 && distSq < 90000) {
          deflectX = (dx / Math.sqrt(distSq)) * 38 * dt;
          deflectY = (dy / Math.sqrt(distSq)) * 38 * dt;
        }

        s.vx += deflectX;
        s.vy += deflectY;
        s.x += (s.vx + drift) * dt;
        s.y += s.vy * dt;

        const progress = s.life / s.maxLife;
        const alpha = (1 - progress) * (s.inBeam ? 0.95 : 0.65);

        // Color progression: white-hot (#fff1d6) -> amber (#ffb020) -> crimson (#ff2846)
        const strokeColor =
          progress < 0.25
            ? `rgba(255, 241, 214, ${alpha})`
            : progress < 0.6
              ? `rgba(255, 176, 32, ${alpha})`
              : `rgba(255, 40, 70, ${alpha})`;

        const glowColor =
          progress < 0.45
            ? `rgba(255, 176, 32, ${alpha * 0.24})`
            : `rgba(255, 40, 70, ${alpha * 0.24})`;

        // Fake glow with wider, low-alpha streak (no heavy shadowBlur)
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = s.size * 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Crisp hot core streak
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile, layer]);

  if (!SPARKS_ENABLED) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${
        layer === 'front' ? 'z-[26]' : 'z-[15]'
      }`}
    />
  );
}
