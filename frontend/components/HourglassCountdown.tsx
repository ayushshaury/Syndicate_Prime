'use client';

import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Volume2, VolumeX } from 'lucide-react';
import { LiveCountdown } from './LiveCountdown';

export const HOURGLASS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const HOURGLASS_CANVAS_SIZE = { width: 150, height: 220 } as const;

const FLIP_DURATION_SEC = 1.6;
const COSMETIC_ROLL_SEC = 1.8;
const ENTRY_DURATION_SEC = 1.15;
const TOTAL_SAND_FILL = 0.72;
const CHAMBER_HEIGHT = 0.96;
const NECK_MARGIN = 0.025;
const LUT_STEPS = 200;
const GRAIN_COUNT = 220;
const PUFF_COUNT = 28;
const MAX_TILT_RAD = THREE.MathUtils.degToRad(35);
const MAX_PARALLAX_RAD = THREE.MathUtils.degToRad(6);

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function outerRadiusAtY(absY: number): number {
  const clamped = Math.max(0, Math.min(1, absY));
  const neckRadius = 0.044;
  const maxRadius = 0.64;
  const bodyNorm = Math.min(1, clamped / 0.88);
  const bell = Math.pow(Math.sin(bodyNorm * (Math.PI / 2)), 1.5);
  let lipTaper = 1;
  if (clamped > 0.88) {
    const lip = (clamped - 0.88) / 0.12;
    lipTaper = 1 - 0.12 * lip * lip;
  }
  return (neckRadius + (maxRadius - neckRadius) * bell) * lipTaper;
}

function innerRadiusAtY(absY: number): number {
  return Math.max(0.018, outerRadiusAtY(absY) - 0.032);
}

interface VolumeLut {
  heights: Float32Array;
  cumVolumes: Float32Array;
  totalVolume: number;
}

function buildUpperVolumeLut(): VolumeLut {
  const heights = new Float32Array(LUT_STEPS + 1);
  const cumVolumes = new Float32Array(LUT_STEPS + 1);
  const yStart = NECK_MARGIN;
  const yEnd = CHAMBER_HEIGHT;
  const dy = (yEnd - yStart) / LUT_STEPS;
  let acc = 0;
  heights[0] = yStart;
  cumVolumes[0] = 0;
  for (let i = 1; i <= LUT_STEPS; i++) {
    const yMid = yStart + (i - 0.5) * dy;
    const r = innerRadiusAtY(yMid);
    acc += Math.PI * r * r * dy;
    heights[i] = yStart + i * dy;
    cumVolumes[i] = acc;
  }
  return { heights, cumVolumes, totalVolume: acc };
}

function buildLowerVolumeLut(): VolumeLut {
  const heights = new Float32Array(LUT_STEPS + 1);
  const cumVolumes = new Float32Array(LUT_STEPS + 1);
  const yStart = -CHAMBER_HEIGHT;
  const yEnd = -NECK_MARGIN;
  const dy = (yEnd - yStart) / LUT_STEPS;
  let acc = 0;
  heights[0] = yStart;
  cumVolumes[0] = 0;
  for (let i = 1; i <= LUT_STEPS; i++) {
    const yMid = yStart + (i - 0.5) * dy;
    const r = innerRadiusAtY(Math.abs(yMid));
    acc += Math.PI * r * r * dy;
    heights[i] = yStart + i * dy;
    cumVolumes[i] = acc;
  }
  return { heights, cumVolumes, totalVolume: acc };
}

function lookupHeightForVolumeFraction(lut: VolumeLut, volFrac: number): number {
  const clamped = Math.max(0, Math.min(1, volFrac));
  const target = clamped * lut.totalVolume;
  const { heights, cumVolumes } = lut;
  let lo = 0;
  let hi = heights.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumVolumes[mid] <= target) lo = mid;
    else hi = mid;
  }
  const v0 = cumVolumes[lo];
  const v1 = cumVolumes[hi];
  const span = v1 - v0;
  const alpha = span > 1e-8 ? (target - v0) / span : 0;
  return heights[lo] + (heights[hi] - heights[lo]) * alpha;
}

function buildGlassLatheGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const samples = 88;
  for (let i = 0; i <= samples; i++) {
    const y = -1.0 + (2.0 * i) / samples;
    pts.push(new THREE.Vector2(outerRadiusAtY(Math.abs(y)), y));
  }
  const geom = new THREE.LatheGeometry(pts, 64);
  geom.computeVertexNormals();
  return geom;
}

function buildChamberSandGeometry(isUpper: boolean): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const samples = 44;
  if (isUpper) {
    pts.push(new THREE.Vector2(0, NECK_MARGIN));
    for (let i = 0; i <= samples; i++) {
      const y = NECK_MARGIN + ((CHAMBER_HEIGHT - NECK_MARGIN) * i) / samples;
      pts.push(new THREE.Vector2(innerRadiusAtY(y), y));
    }
    pts.push(new THREE.Vector2(0, CHAMBER_HEIGHT));
  } else {
    pts.push(new THREE.Vector2(0, -CHAMBER_HEIGHT));
    for (let i = 0; i <= samples; i++) {
      const y = -CHAMBER_HEIGHT + ((CHAMBER_HEIGHT - NECK_MARGIN) * i) / samples;
      pts.push(new THREE.Vector2(innerRadiusAtY(Math.abs(y)), y));
    }
    pts.push(new THREE.Vector2(0, -NECK_MARGIN));
  }
  const geom = new THREE.LatheGeometry(pts, 56);
  geom.computeVertexNormals();
  return geom;
}

function readSiteAccentColor(): THREE.Color {
  if (typeof window === 'undefined') return new THREE.Color('#ff2846');
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--sp-red').trim();
  try {
    return new THREE.Color(raw || '#ff2846');
  } catch {
    return new THREE.Color('#ff2846');
  }
}

function createGlassShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHover: { value: 0.0 },
      uSweepPhase: { value: -1.5 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uHover;
      uniform float uSweepPhase;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);

        // Pure clear glass center, crisp white-grey fresnel edge only
        float fresnel = pow(1.0 - ndotv, 4.2);

        // Delicate curved white specular streaks
        vec3 L1 = normalize(vec3(-0.78, 0.52, 0.62));
        vec3 L2 = normalize(vec3(0.74, -0.35, 0.58));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 64.0) * 0.45;
        float spec2 = pow(max(dot(N, H2), 0.0), 48.0) * 0.25;

        // Periodic soft white light sweep across curved surface
        float sweepCoord = vLocalPos.x * 0.8 + vLocalPos.y * 0.45;
        float sweepBand = exp(-pow((sweepCoord - uSweepPhase) * 4.5, 2.0)) * (0.14 + fresnel * 0.22);

        float endFade = smoothstep(0.995, 0.91, abs(vLocalPos.y));
        float rimBoost = 1.0 + uHover * 0.35;
        float alpha = clamp((fresnel * 0.46 * rimBoost + spec1 + spec2 + sweepBand) * endFade, 0.0, 0.72);

        vec3 rimCol = vec3(0.86, 0.87, 0.89);
        vec3 whiteCol = vec3(1.0, 1.0, 1.0);
        vec3 color = mix(rimCol, whiteCol, clamp(spec1 + spec2 + sweepBand * 1.4, 0.0, 1.0));
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

function createSandShaderMaterial(isUpper: boolean, accent: THREE.Color): THREE.ShaderMaterial {
  const colDark = accent.clone().multiplyScalar(0.42);
  const colMid = accent.clone();
  const colLight = accent.clone().lerp(new THREE.Color(1, 1, 1), 0.26);
  const colCap = accent.clone().lerp(new THREE.Color(1, 1, 1), 0.34);

  return new THREE.ShaderMaterial({
    uniforms: {
      uCutY: { value: isUpper ? 0.55 : -0.55 },
      uDeformAmp: { value: 0.0 },
      uDeformFlatten: { value: 0.0 },
      uIsUpper: { value: isUpper ? 1.0 : -1.0 },
      uPivotY: { value: 0.0 },
      uColDark: { value: colDark },
      uColMid: { value: colMid },
      uColLight: { value: colLight },
      uColCap: { value: colCap },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uCutY;
      uniform float uDeformAmp;
      uniform float uDeformFlatten;
      uniform float uIsUpper;
      uniform float uPivotY;
      uniform vec3 uColDark;
      uniform vec3 uColMid;
      uniform vec3 uColLight;
      uniform vec3 uColCap;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;

      float hash13(vec3 p3) {
        p3 = fract(p3 * 0.1031);
        p3 += dot(p3, p3.zyx + 31.32);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        float relY = vWorldPos.y - uPivotY;
        float radialXZ = length(vWorldPos.xz);
        float effectiveCut = uCutY;

        if (uIsUpper > 0.0) {
          float funnel = (1.0 - smoothstep(0.02, 0.42, radialXZ)) * uDeformAmp * (1.0 - uDeformFlatten);
          effectiveCut = uCutY - funnel;
        } else {
          float mound = (1.0 - smoothstep(0.0, 0.46, radialXZ)) * uDeformAmp * (1.0 - uDeformFlatten);
          effectiveCut = uCutY + mound;
        }

        if (relY > effectiveCut) {
          discard;
        }

        float grainFine = hash13(floor(vLocalPos * 220.0));
        float grainCoarse = hash13(floor(vLocalPos * 90.0));
        float grain = (grainFine - 0.5) * 0.1 + (grainCoarse - 0.5) * 0.05;

        if (!gl_FrontFacing) {
          vec3 capColor = uColCap + vec3(grain * 0.85, grain * 0.45, grain * 0.45);
          gl_FragColor = vec4(clamp(capColor, 0.0, 1.0), 1.0);
          return;
        }

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.4, 0.88, 0.62));
        float diff = clamp(dot(N, L) * 0.55 + 0.45, 0.0, 1.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        float heightGrad = smoothstep(-0.96, 0.96, relY);

        vec3 baseCol = mix(uColDark, uColMid, clamp(diff * 0.72 + heightGrad * 0.36, 0.0, 1.0));
        baseCol = mix(baseCol, uColLight, fresnel * 0.5);
        baseCol += vec3(grain, grain * 0.5, grain * 0.5);

        gl_FragColor = vec4(clamp(baseCol, 0.0, 1.0), 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

function createStreamShaderMaterial(accent: THREE.Color): THREE.ShaderMaterial {
  const lightCol = accent.clone().lerp(new THREE.Color(1, 1, 1), 0.32);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uColMid: { value: accent.clone() },
      uColLight: { value: lightCol },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColMid;
      uniform vec3 uColLight;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        float flow = hash12(vec2(floor(vUv.x * 8.0), floor(vUv.y * 80.0 + uTime * 22.0)));
        vec3 sandRed = mix(uColMid, uColLight, flow);
        float edgeAlpha = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        gl_FragColor = vec4(sandRed, clamp(edgeAlpha * 0.9, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

class SandAudioController {
  private ctx: AudioContext | null = null;
  private trickleGain: GainNode | null = null;
  private detailGain: GainNode | null = null;
  private sloshGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private disposed = false;
  private unlocked = false;

  private ensureGraph(): boolean {
    if (this.disposed || typeof window === 'undefined') return false;
    if (this.ctx) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const durationSec = 3.0;
    const frameCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, frameCount, ctx.sampleRate);

    // Build stereo granular noise: discrete decaying silica clicks + subtle airy bed
    const ch0 = buffer.getChannelData(0);
    const ch1 = buffer.getChannelData(1);
    const decaySamples = Math.max(24, Math.floor(ctx.sampleRate * 0.0028));

    let envL = 0;
    let envR = 0;
    let prevAirL = 0;
    let prevAirR = 0;

    for (let i = 0; i < frameCount; i++) {
      // Soft high-passed air bed
      const wL = Math.random() * 2 - 1;
      const wR = Math.random() * 2 - 1;
      const airL = wL - prevAirL * 0.72;
      const airR = wR - prevAirR * 0.72;
      prevAirL = wL;
      prevAirR = wR;

      // Stochastic silica micro-grains (slight L/R skew so grains sit naturally in stereo field)
      if (Math.random() < 0.014) {
        const amp = 0.22 + Math.random() * 0.65;
        const skew = 0.65 + Math.random() * 0.35;
        if (Math.random() < 0.5) {
          envL = Math.max(envL, amp * skew);
          envR = Math.max(envR, amp * 0.45);
        } else {
          envR = Math.max(envR, amp * skew);
          envL = Math.max(envL, amp * 0.45);
        }
      }

      const grainL = (Math.random() * 2 - 1) * envL;
      const grainR = (Math.random() * 2 - 1) * envR;
      envL *= Math.exp(-3.2 / decaySamples);
      envR *= Math.exp(-3.2 / decaySamples);

      ch0[i] = Math.max(-0.95, Math.min(0.95, airL * 0.09 + grainL * 0.85));
      ch1[i] = Math.max(-0.95, Math.min(0.95, airR * 0.09 + grainR * 0.85));
    }

    const master = ctx.createGain();
    master.gain.value = 0;

    // Gentle thin-glass bulb warmth & harshness tame
    const glassResonance = ctx.createBiquadFilter();
    glassResonance.type = 'peaking';
    glassResonance.frequency.value = 2400;
    glassResonance.Q.value = 1.5;
    glassResonance.gain.value = 2.5;

    const airCutoff = ctx.createBiquadFilter();
    airCutoff.type = 'lowpass';
    airCutoff.frequency.value = 8400;
    airCutoff.Q.value = 0.7;

    master.connect(glassResonance);
    glassResonance.connect(airCutoff);
    airCutoff.connect(ctx.destination);

    // Layer 1: Primary gentle falling sand trickle
    const trickleSrc = ctx.createBufferSource();
    trickleSrc.buffer = buffer;
    trickleSrc.loop = true;
    trickleSrc.playbackRate.value = 1.0;

    const trickleHP = ctx.createBiquadFilter();
    trickleHP.type = 'highpass';
    trickleHP.frequency.value = 1800;

    const trickleBP = ctx.createBiquadFilter();
    trickleBP.type = 'bandpass';
    trickleBP.frequency.value = 4100;
    trickleBP.Q.value = 0.85;

    const trickleGain = ctx.createGain();
    trickleGain.gain.value = 0;

    trickleSrc.connect(trickleHP);
    trickleHP.connect(trickleBP);
    trickleBP.connect(trickleGain);
    trickleGain.connect(master);

    // Layer 2: Incommensurate-rate upper sparkle grains (prevents any loop periodicity)
    const detailSrc = ctx.createBufferSource();
    detailSrc.buffer = buffer;
    detailSrc.loop = true;
    detailSrc.playbackRate.value = 0.79;

    const detailBP = ctx.createBiquadFilter();
    detailBP.type = 'bandpass';
    detailBP.frequency.value = 5900;
    detailBP.Q.value = 1.3;

    const detailGain = ctx.createGain();
    detailGain.gain.value = 0;

    detailSrc.connect(detailBP);
    detailBP.connect(detailGain);
    detailGain.connect(master);

    // Layer 3: Bulk sand slide along curved glass when tilted / rolled / flipped
    const sloshSrc = ctx.createBufferSource();
    sloshSrc.buffer = buffer;
    sloshSrc.loop = true;
    sloshSrc.playbackRate.value = 0.62;

    const sloshBP = ctx.createBiquadFilter();
    sloshBP.type = 'bandpass';
    sloshBP.frequency.value = 1450;
    sloshBP.Q.value = 1.05;

    const sloshGain = ctx.createGain();
    sloshGain.gain.value = 0;

    sloshSrc.connect(sloshBP);
    sloshBP.connect(sloshGain);
    sloshGain.connect(master);

    trickleSrc.start(0);
    detailSrc.start(0, 0.9);
    sloshSrc.start(0, 1.7);

    this.ctx = ctx;
    this.masterGain = master;
    this.trickleGain = trickleGain;
    this.detailGain = detailGain;
    this.sloshGain = sloshGain;
    this.sources = [trickleSrc, detailSrc, sloshSrc];
    this.unlocked = ctx.state === 'running';
    return true;
  }

  public async unlock(): Promise<void> {
    if (this.disposed) return;
    if (!this.ensureGraph() || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    this.unlocked = this.ctx.state === 'running';
  }

  public update(active: boolean, streamIntensity: number, sloshIntensity: number): void {
    if (this.disposed || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') {
      this.unlocked = false;
      return;
    }
    this.unlocked = true;
    const now = this.ctx.currentTime;

    if (!active) {
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // Whisper-soft overall presence so real sand trickle feels ambient and tactile
    const safeStream = Math.max(0, Math.min(1.5, streamIntensity));
    const safeSlosh = Math.max(0, Math.min(1.0, sloshIntensity));

    this.masterGain.gain.setTargetAtTime(1.0, now, 0.14);
    this.trickleGain?.gain.setTargetAtTime(safeStream * 0.017, now, 0.1);
    this.detailGain?.gain.setTargetAtTime(safeStream * 0.0085, now, 0.1);
    this.sloshGain?.gain.setTargetAtTime(safeSlosh * 0.038, now, 0.055);
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public silence(): void {
    if (this.disposed || !this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const src of this.sources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes on unmount
      }
    }
    this.sources = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.trickleGain = null;
    this.detailGain = null;
    this.sloshGain = null;
  }
}

interface GrainParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bounced: boolean;
  scale: number;
}

interface DustPuff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface InteractionState {
  dragging: boolean;
  hovering: boolean;
  pointerX: number;
  pointerY: number;
  tiltX: number;
  tiltZ: number;
  velX: number;
  velZ: number;
  rollActive: boolean;
  rollElapsed: number;
}

interface HourglassRigProps {
  targetDate: string;
  reducedMotion: boolean;
  inView: boolean;
  interactionRef: React.MutableRefObject<InteractionState>;
  sandAudioRef: React.MutableRefObject<SandAudioController | null>;
  audioEnabledRef: React.MutableRefObject<boolean>;
  onCountdownEnd: () => void;
}

function HourglassRig({
  targetDate,
  reducedMotion,
  inView,
  interactionRef,
  sandAudioRef,
  audioEnabledRef,
  onCountdownEnd,
}: HourglassRigProps) {
  const groupRef = useRef<THREE.Group>(null);
  const streamRef = useRef<THREE.Mesh>(null);
  const moundRef = useRef<THREE.Mesh>(null);
  const grainMeshRef = useRef<THREE.InstancedMesh>(null);
  const puffMeshRef = useRef<THREE.InstancedMesh>(null);

  const upperLut = useMemo(() => buildUpperVolumeLut(), []);
  const lowerLut = useMemo(() => buildLowerVolumeLut(), []);
  const accentColor = useMemo(() => readSiteAccentColor(), []);

  const {
    glassGeom,
    upperSandGeom,
    lowerSandGeom,
    streamGeom,
    moundGeom,
    grainGeom,
    puffGeom,
    glassMat,
    upperSandMat,
    lowerSandMat,
    streamMat,
    grainMat,
    puffMat,
  } = useMemo(() => {
    const lightSand = accentColor.clone().lerp(new THREE.Color(1, 1, 1), 0.25);
    return {
      glassGeom: buildGlassLatheGeometry(),
      upperSandGeom: buildChamberSandGeometry(true),
      lowerSandGeom: buildChamberSandGeometry(false),
      streamGeom: new THREE.CylinderGeometry(0.01, 0.012, 1, 10, 1, true),
      moundGeom: new THREE.ConeGeometry(0.08, 0.048, 22),
      grainGeom: new THREE.SphereGeometry(0.009, 6, 5),
      puffGeom: new THREE.SphereGeometry(0.014, 5, 4),
      glassMat: createGlassShaderMaterial(),
      upperSandMat: createSandShaderMaterial(true, accentColor),
      lowerSandMat: createSandShaderMaterial(false, accentColor),
      streamMat: createStreamShaderMaterial(accentColor),
      grainMat: new THREE.MeshBasicMaterial({ color: lightSand }),
      puffMat: new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    };
  }, [accentColor]);

  useEffect(() => {
    return () => {
      glassGeom.dispose();
      upperSandGeom.dispose();
      lowerSandGeom.dispose();
      streamGeom.dispose();
      moundGeom.dispose();
      grainGeom.dispose();
      puffGeom.dispose();
      glassMat.dispose();
      upperSandMat.dispose();
      lowerSandMat.dispose();
      streamMat.dispose();
      grainMat.dispose();
      puffMat.dispose();
    };
  }, [
    glassGeom,
    upperSandGeom,
    lowerSandGeom,
    streamGeom,
    moundGeom,
    grainGeom,
    puffGeom,
    glassMat,
    upperSandMat,
    lowerSandMat,
    streamMat,
    grainMat,
    puffMat,
  ]);

  const grainsRef = useRef<GrainParticle[]>([]);
  const puffsRef = useRef<DustPuff[]>([]);
  if (grainsRef.current.length === 0) {
    for (let i = 0; i < GRAIN_COUNT; i++) {
      grainsRef.current.push({
        x: (Math.random() - 0.5) * 0.016,
        y: -Math.random() * 0.5,
        z: (Math.random() - 0.5) * 0.016,
        vx: (Math.random() - 0.5) * 0.05,
        vy: -(0.35 + Math.random() * 0.45),
        vz: (Math.random() - 0.5) * 0.05,
        bounced: false,
        scale: 0.65 + Math.random() * 0.55,
      });
    }
    for (let i = 0; i < PUFF_COUNT; i++) {
      puffsRef.current.push({
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.35,
      });
    }
  }

  const flipStateRef = useRef<{ started: boolean; elapsed: number; done: boolean }>({
    started: false,
    elapsed: 0,
    done: false,
  });
  const entryStateRef = useRef<{ started: boolean; elapsed: number; done: boolean }>({
    started: false,
    elapsed: 0,
    done: false,
  });

  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const neckWorldVec = useMemo(() => new THREE.Vector3(), []);
  const hoverSmoothedRef = useRef(0);
  const sweepTimerRef = useRef(0);
  const puffCursorRef = useRef(0);
  const prevAudioRef = useRef<{ rotX: number; rotZ: number; lastMs: number; sloshSmoothed: number }>({
    rotX: 0.06,
    rotZ: 0,
    lastMs: 0,
    sloshSmoothed: 0,
  });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const nowMs = Date.now();
    const targetMs = new Date(targetDate).getTime();
    const remMs = Math.max(0, targetMs - nowMs);
    const remainingFrac = Math.max(0, Math.min(1, remMs / HOURGLASS_WINDOW_MS));
    const lastMinute = remMs > 0 && remMs < 60_000;

    const interact = interactionRef.current;

    // 1. Entry animation (once when in view; skipped under reduced motion)
    const entry = entryStateRef.current;
    if (reducedMotion) {
      entry.started = true;
      entry.done = true;
    } else if (inView && !entry.started) {
      entry.started = true;
      entry.elapsed = 0;
    }
    let entryScale = 1;
    let entrySpinZ = 0;
    if (entry.started && !entry.done) {
      entry.elapsed = Math.min(ENTRY_DURATION_SEC, entry.elapsed + dt);
      const p = easeOutCubic(entry.elapsed / ENTRY_DURATION_SEC);
      entryScale = 0.25 + 0.75 * p;
      entrySpinZ = (1 - p) * Math.PI;
      if (entry.elapsed >= ENTRY_DURATION_SEC) {
        entry.done = true;
        entryScale = 1;
        entrySpinZ = 0;
      }
    }

    // 2. Real countdown end 180-degree Z flip (once, no loop)
    const flip = flipStateRef.current;
    if (remMs <= 0 && !flip.started) {
      flip.started = true;
      flip.elapsed = 0;
    }
    let flipProgress = 0;
    if (flip.started && !flip.done) {
      if (reducedMotion) {
        flip.done = true;
        flipProgress = 1;
        onCountdownEnd();
      } else {
        flip.elapsed = Math.min(FLIP_DURATION_SEC, flip.elapsed + dt);
        flipProgress = flip.elapsed / FLIP_DURATION_SEC;
        if (flip.elapsed >= FLIP_DURATION_SEC) {
          flip.done = true;
          flipProgress = 1;
          onCountdownEnd();
        }
      }
    } else if (flip.done) {
      flipProgress = 1;
    }

    const easedFlip = easeInOutCubic(flipProgress);
    const flipAngleZ = easedFlip * Math.PI;
    const isFlipping = flip.started && !flip.done;
    const wobbleAmp = isFlipping ? Math.sin(flipProgress * Math.PI) : 0;

    // 3. Cosmetic 360-degree roll on click/tap
    let cosmeticRollZ = 0;
    let rollProgress = 0;
    if (!reducedMotion && interact.rollActive) {
      interact.rollElapsed = Math.min(COSMETIC_ROLL_SEC, interact.rollElapsed + dt);
      rollProgress = interact.rollElapsed / COSMETIC_ROLL_SEC;
      cosmeticRollZ = easeInOutCubic(rollProgress) * Math.PI * 2;
      if (interact.rollElapsed >= COSMETIC_ROLL_SEC) {
        interact.rollActive = false;
        interact.rollElapsed = 0;
        cosmeticRollZ = 0;
      }
    }

    // 4. Damped spring recovery after drag release
    if (!reducedMotion && !interact.dragging) {
      const targetParallaxX = interact.hovering ? interact.pointerY * MAX_PARALLAX_RAD : 0;
      const targetParallaxZ = interact.hovering ? -interact.pointerX * MAX_PARALLAX_RAD : 0;

      const stiffness = 68;
      const damping = 7.2;
      const ax = (targetParallaxX - interact.tiltX) * stiffness - interact.velX * damping;
      const az = (targetParallaxZ - interact.tiltZ) * stiffness - interact.velZ * damping;
      interact.velX += ax * dt;
      interact.velZ += az * dt;
      interact.tiltX = THREE.MathUtils.clamp(interact.tiltX + interact.velX * dt, -MAX_TILT_RAD, MAX_TILT_RAD);
      interact.tiltZ = THREE.MathUtils.clamp(interact.tiltZ + interact.velZ * dt, -MAX_TILT_RAD, MAX_TILT_RAD);
    }

    // 5. Idle float, breathing tilt (<2 deg), and subtle last-minute vibration
    const bobY = reducedMotion ? 0 : Math.sin(t * 1.05) * 0.03;
    const breatheX = reducedMotion ? 0 : Math.sin(t * 0.85) * THREE.MathUtils.degToRad(1.3);
    const breatheZ = reducedMotion ? 0 : Math.cos(t * 0.68) * THREE.MathUtils.degToRad(1.1);
    const vibeX = !reducedMotion && lastMinute ? Math.sin(t * 46) * 0.005 : 0;
    const vibeRot = !reducedMotion && lastMinute ? Math.cos(t * 52) * 0.008 : 0;

    const totalRotZ = entrySpinZ + flipAngleZ + cosmeticRollZ + interact.tiltZ + breatheZ + vibeRot;
    const totalRotX =
      0.06 +
      interact.tiltX +
      breatheX +
      wobbleAmp * Math.sin(flipProgress * Math.PI * 2.0) * 0.14;
    const totalRotY = wobbleAmp * Math.cos(flipProgress * Math.PI * 1.5) * 0.18;

    if (groupRef.current) {
      groupRef.current.position.set(vibeX, bobY, 0);
      groupRef.current.scale.setScalar(entryScale);
      groupRef.current.rotation.set(totalRotX, totalRotY, totalRotZ);
    }

    // Hover & glass sweep uniforms
    hoverSmoothedRef.current = THREE.MathUtils.lerp(
      hoverSmoothedRef.current,
      !reducedMotion && interact.hovering ? 1 : 0,
      Math.min(1, dt * 6)
    );
    sweepTimerRef.current = (sweepTimerRef.current + dt) % 5.5;
    const sweepProgress = Math.min(1, sweepTimerRef.current / 1.4);
    glassMat.uniforms.uHover.value = hoverSmoothedRef.current;
    glassMat.uniforms.uSweepPhase.value = reducedMotion ? -2.0 : -1.2 + sweepProgress * 2.4;

    // 6. Conservation of volume + smooth world-space cut through tilt / roll / flip
    const upperVolFrac = remainingFrac * TOTAL_SAND_FILL;
    const lowerVolFrac = (1 - remainingFrac) * TOTAL_SAND_FILL;

    const uprightUpperCut = lookupHeightForVolumeFraction(upperLut, upperVolFrac);
    const invertedUpperCut = lookupHeightForVolumeFraction(lowerLut, upperVolFrac);
    const uprightLowerCut = lookupHeightForVolumeFraction(lowerLut, lowerVolFrac);
    const invertedLowerCut = lookupHeightForVolumeFraction(upperLut, lowerVolFrac);

    const netAngle = totalRotZ;
    const cosNet = Math.cos(netAngle);
    const sinNet = Math.abs(Math.sin(netAngle));
    const tiltFactor = 1 - Math.max(0, cosNet);

    const upperWorldCut =
      cosNet >= 0
        ? uprightUpperCut * cosNet + 0.04 * sinNet
        : invertedUpperCut * Math.abs(cosNet) + 0.04 * sinNet;

    const lowerWorldCut =
      cosNet >= 0
        ? uprightLowerCut * cosNet + 0.1 * sinNet
        : invertedLowerCut * Math.abs(cosNet) + 0.1 * sinNet;

    const deformFlatten = Math.max(
      wobbleAmp,
      Math.min(1, tiltFactor * 1.6 + (Math.abs(interact.tiltZ) + Math.abs(interact.tiltX)) * 1.5)
    );
    const funnelAmp =
      remainingFrac > 0.01 ? (1 - THREE.MathUtils.smoothstep(remainingFrac, 0.0, 0.55)) * 0.17 : 0;
    const moundAmp =
      remainingFrac > 0.01
        ? 0.03 + 0.078 * THREE.MathUtils.smoothstep(1 - remainingFrac, 0.0, 0.32)
        : 0.025;

    upperSandMat.uniforms.uPivotY.value = bobY;
    upperSandMat.uniforms.uCutY.value = remainingFrac > 0.002 && !flip.started ? upperWorldCut : -5.0;
    upperSandMat.uniforms.uDeformAmp.value = funnelAmp;
    upperSandMat.uniforms.uDeformFlatten.value = deformFlatten;

    lowerSandMat.uniforms.uPivotY.value = bobY;
    lowerSandMat.uniforms.uCutY.value = lowerWorldCut;
    lowerSandMat.uniforms.uDeformAmp.value = moundAmp;
    lowerSandMat.uniforms.uDeformFlatten.value = deformFlatten;

    // 7. World-space falling stream + landing mound + instanced grains & dust puffs
    const streamActive =
      remMs > 0 && entry.done && !flip.started && !interact.rollActive && Math.abs(sinNet) < 0.72;

    if (groupRef.current) {
      neckWorldVec.set(0, 0, 0);
      groupRef.current.localToWorld(neckWorldVec);
    } else {
      neckWorldVec.set(0, bobY, 0);
    }

    const landingWorldY = bobY + lowerWorldCut + moundAmp * (1 - deformFlatten) * 0.58;
    const streamThickness = (lastMinute ? 1.38 : 1.0) * (1 + Math.sin(t * 2.2) * 0.14);

    if (streamRef.current) {
      streamRef.current.visible = streamActive;
      if (streamActive) {
        const len = Math.max(0.03, neckWorldVec.y - landingWorldY);
        streamRef.current.scale.set(streamThickness, len, streamThickness);
        streamRef.current.position.set(neckWorldVec.x, landingWorldY + len * 0.5, neckWorldVec.z);
        streamMat.uniforms.uTime.value = t;
      }
    }

    if (moundRef.current) {
      moundRef.current.visible = streamActive;
      if (streamActive) {
        moundRef.current.position.set(neckWorldVec.x, landingWorldY - 0.015, neckWorldVec.z);
      }
    }

    // Instanced falling grains with gravity, jitter, and soft pile bounce
    if (grainMeshRef.current) {
      grainMeshRef.current.visible = streamActive && !reducedMotion;
      if (streamActive && !reducedMotion) {
        const grains = grainsRef.current;
        const puffs = puffsRef.current;
        for (let i = 0; i < GRAIN_COUNT; i++) {
          const g = grains[i];
          g.vy -= 2.6 * dt;
          g.vx += (Math.random() - 0.5) * 0.14 * dt;
          g.vz += (Math.random() - 0.5) * 0.14 * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.z += g.vz * dt;

          if (g.y <= landingWorldY) {
            if (!g.bounced) {
              g.bounced = true;
              g.y = landingWorldY + 0.004;
              g.vy = 0.22 + Math.random() * 0.24;
              g.vx = (Math.random() - 0.5) * 0.32;
              g.vz = (Math.random() - 0.5) * 0.32;

              // Trigger subtle dust puff at impact point
              if (Math.random() < 0.25) {
                const pIdx = puffCursorRef.current % PUFF_COUNT;
                puffCursorRef.current += 1;
                puffs[pIdx].x = g.x;
                puffs[pIdx].y = landingWorldY + 0.012;
                puffs[pIdx].z = g.z;
                puffs[pIdx].vx = (Math.random() - 0.5) * 0.26;
                puffs[pIdx].vy = 0.1 + Math.random() * 0.14;
                puffs[pIdx].vz = (Math.random() - 0.5) * 0.26;
                puffs[pIdx].life = 0;
                puffs[pIdx].maxLife = 0.28 + Math.random() * 0.2;
              }
            } else {
              // Respawn at tilted neck in world space
              g.bounced = false;
              g.x = neckWorldVec.x + (Math.random() - 0.5) * 0.014;
              g.y = neckWorldVec.y - 0.01 - Math.random() * 0.04;
              g.z = neckWorldVec.z + (Math.random() - 0.5) * 0.014;
              g.vx = (Math.random() - 0.5) * 0.035;
              g.vy = -(0.22 + Math.random() * 0.28);
              g.vz = (Math.random() - 0.5) * 0.035;
            }
          }

          if (g.y > neckWorldVec.y + 0.04 || g.y < -CHAMBER_HEIGHT) {
            g.bounced = false;
            g.x = neckWorldVec.x + (Math.random() - 0.5) * 0.014;
            g.y = neckWorldVec.y - 0.01 - Math.random() * 0.35;
            g.z = neckWorldVec.z + (Math.random() - 0.5) * 0.014;
            g.vx = (Math.random() - 0.5) * 0.035;
            g.vy = -(0.22 + Math.random() * 0.28);
            g.vz = (Math.random() - 0.5) * 0.035;
          }

          dummyObj.position.set(g.x, g.y, g.z);
          dummyObj.scale.setScalar(g.scale);
          dummyObj.updateMatrix();
          grainMeshRef.current.setMatrixAt(i, dummyObj.matrix);
        }
        grainMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Impact dust puffs
    if (puffMeshRef.current) {
      puffMeshRef.current.visible = streamActive && !reducedMotion;
      if (streamActive && !reducedMotion) {
        const puffs = puffsRef.current;
        for (let i = 0; i < PUFF_COUNT; i++) {
          const p = puffs[i];
          if (p.life < p.maxLife) {
            p.life += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            const s = (1 - p.life / p.maxLife) * 1.1;
            dummyObj.position.set(p.x, p.y, p.z);
            dummyObj.scale.setScalar(Math.max(0.01, s));
          } else {
            dummyObj.position.set(0, -99, 0);
            dummyObj.scale.setScalar(0.001);
          }
          dummyObj.updateMatrix();
          puffMeshRef.current.setMatrixAt(i, dummyObj.matrix);
        }
        puffMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 8. Soft procedural sand sound telemetry (throttled ~18 Hz)
    const audioState = prevAudioRef.current;
    const rotDelta = Math.hypot(totalRotX - audioState.rotX, totalRotZ - audioState.rotZ);
    audioState.rotX = totalRotX;
    audioState.rotZ = totalRotZ;
    const angularSpeed = dt > 0 ? rotDelta / dt : 0;
    const instantSlosh =
      angularSpeed > 0.14 ? Math.min(1, (angularSpeed - 0.14) * 0.32) : 0;
    audioState.sloshSmoothed = THREE.MathUtils.lerp(
      audioState.sloshSmoothed,
      instantSlosh,
      Math.min(1, dt * 8)
    );

    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowPerf - audioState.lastMs >= 55) {
      audioState.lastMs = nowPerf;
      const streamLevel = streamActive
        ? (lastMinute ? 1.32 : 0.92 + Math.sin(t * 2.2) * 0.08)
        : 0;
      sandAudioRef.current?.update(
        audioEnabledRef.current && inView && !reducedMotion,
        streamLevel,
        audioState.sloshSmoothed
      );
    }
  });

  return (
    <>
      <ambientLight intensity={1.15} color="#ffffff" />
      <directionalLight position={[1.5, 2.5, 2.2]} intensity={1.15} color="#ffffff" />

      {/* Rotating/Tilting Glass & Chambers */}
      <group ref={groupRef}>
        <mesh geometry={upperSandGeom} material={upperSandMat} renderOrder={1} />
        <mesh geometry={lowerSandGeom} material={lowerSandMat} renderOrder={1} />
        <mesh geometry={glassGeom} material={glassMat} renderOrder={4} />
      </group>

      {/* World-Aligned Stream, Mound & Grains (always fall straight down) */}
      <mesh ref={streamRef} geometry={streamGeom} material={streamMat} renderOrder={2} />
      <mesh ref={moundRef} geometry={moundGeom} material={lowerSandMat} renderOrder={2} />
      <instancedMesh
        ref={grainMeshRef}
        args={[grainGeom, grainMat, GRAIN_COUNT]}
        renderOrder={3}
        frustumCulled={false}
      />
      <instancedMesh
        ref={puffMeshRef}
        args={[puffGeom, puffMat, PUFF_COUNT]}
        renderOrder={3}
        frustumCulled={false}
      />
    </>
  );
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function HourglassCountdown({
  targetDate,
  label = 'Qualifiers Kickoff',
  standalone = false,
}: {
  targetDate: string;
  label?: string;
  standalone?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [isLive, setIsLive] = useState(() => new Date(targetDate).getTime() <= Date.now());
  const [soundMuted, setSoundMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const sandAudioRef = useRef<SandAudioController | null>(null);
  const audioEnabledRef = useRef(true);

  useEffect(() => {
    audioEnabledRef.current = !soundMuted && inView && tabVisible && !reducedMotion;
    if (!audioEnabledRef.current) {
      sandAudioRef.current?.silence();
    }
  }, [soundMuted, inView, tabVisible, reducedMotion]);

  const unlockSandAudio = useCallback(() => {
    if (reducedMotion || !webglReady) return;
    if (!sandAudioRef.current) {
      sandAudioRef.current = new SandAudioController();
    }
    void sandAudioRef.current.unlock().then(() => {
      if (sandAudioRef.current?.isUnlocked()) {
        setAudioUnlocked(true);
      }
    });
  }, [reducedMotion, webglReady]);

  useEffect(() => {
    return () => {
      sandAudioRef.current?.dispose();
      sandAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!webglReady || reducedMotion || soundMuted || audioUnlocked) return;
    const onFirstGesture = () => {
      unlockSandAudio();
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, once: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture, { capture: true });
      window.removeEventListener('keydown', onFirstGesture, { capture: true });
    };
  }, [webglReady, reducedMotion, soundMuted, audioUnlocked, unlockSandAudio]);

  const handleToggleSound = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (reducedMotion) return;
    if (!audioUnlocked || soundMuted) {
      setSoundMuted(false);
      unlockSandAudio();
      return;
    }
    setSoundMuted(true);
    sandAudioRef.current?.silence();
  };

  const dragOriginRef = useRef<{ x: number; y: number; moved: number; active: boolean }>({
    x: 0,
    y: 0,
    moved: 0,
    active: false,
  });

  const interactionRef = useRef<InteractionState>({
    dragging: false,
    hovering: false,
    pointerX: 0,
    pointerY: 0,
    tiltX: 0,
    tiltZ: 0,
    velX: 0,
    velZ: 0,
    rollActive: false,
    rollElapsed: 0,
  });

  useEffect(() => {
    setWebglReady(hasWebGLSupport());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const fallbackNode = <LiveCountdown targetDate={targetDate} label={label} />;

  if (!webglReady) {
    return <div ref={containerRef}>{fallbackNode}</div>;
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    if (!soundMuted) {
      unlockSandAudio();
    }
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      moved: 0,
      active: true,
    };
    interactionRef.current.dragging = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      interactionRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      interactionRef.current.pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }

    if (!reducedMotion && dragOriginRef.current.active) {
      const dx = e.clientX - dragOriginRef.current.x;
      const dy = e.clientY - dragOriginRef.current.y;
      dragOriginRef.current.moved += Math.hypot(dx, dy);
      dragOriginRef.current.x = e.clientX;
      dragOriginRef.current.y = e.clientY;

      interactionRef.current.tiltZ = THREE.MathUtils.clamp(
        interactionRef.current.tiltZ - dx * 0.008,
        -MAX_TILT_RAD,
        MAX_TILT_RAD
      );
      interactionRef.current.tiltX = THREE.MathUtils.clamp(
        interactionRef.current.tiltX + dy * 0.008,
        -MAX_TILT_RAD,
        MAX_TILT_RAD
      );
      interactionRef.current.velX = 0;
      interactionRef.current.velZ = 0;
    }
  };

  const handlePointerUp = () => {
    if (!dragOriginRef.current.active) return;
    const wasClick = dragOriginRef.current.moved < 6;
    dragOriginRef.current.active = false;
    interactionRef.current.dragging = false;

    if (wasClick && !reducedMotion && !interactionRef.current.rollActive) {
      interactionRef.current.rollActive = true;
      interactionRef.current.rollElapsed = 0;
    }
  };

  const canvasNode = (
    <CanvasErrorBoundary fallback={fallbackNode}>
      <div
        data-interactive-hourglass="true"
        onClick={(e) => e.stopPropagation()}
        onPointerEnter={() => {
          interactionRef.current.hovering = true;
        }}
        onPointerLeave={() => {
          interactionRef.current.hovering = false;
          dragOriginRef.current.active = false;
          interactionRef.current.dragging = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          touchAction: 'pan-y',
          ...(standalone
            ? { width: '100%', height: '100%' }
            : { width: HOURGLASS_CANVAS_SIZE.width, height: HOURGLASS_CANVAS_SIZE.height }),
        }}
        className="relative cursor-grab select-none active:cursor-grabbing"
        aria-hidden="true"
      >
        <Canvas
          frameloop={inView && tabVisible ? (reducedMotion ? 'demand' : 'always') : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.02, 3.72], fov: 38, near: 0.1, far: 20 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <HourglassRig
            targetDate={targetDate}
            reducedMotion={reducedMotion}
            inView={inView}
            interactionRef={interactionRef}
            sandAudioRef={sandAudioRef}
            audioEnabledRef={audioEnabledRef}
            onCountdownEnd={() => setIsLive(true)}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );

  const soundActive = !soundMuted && audioUnlocked && !reducedMotion;
  const soundToggleButton = !reducedMotion ? (
    <button
      type="button"
      data-interactive-hourglass="true"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={handleToggleSound}
      title={soundActive ? 'Mute hourglass sand sound' : 'Enable subtle sand sound'}
      aria-label={soundActive ? 'Mute hourglass sand sound' : 'Enable subtle sand sound'}
      aria-pressed={soundActive}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
        soundActive
          ? 'border-[var(--sp-red)]/55 bg-[#12090b]/75 text-white/85 hover:border-[var(--sp-red)]'
          : 'border-white/15 bg-black/45 text-white/45 hover:border-white/40 hover:text-white/85'
      }`}
    >
      {soundActive ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
    </button>
  ) : null;

  if (standalone) {
    return (
      <div ref={containerRef} className="relative h-full w-full">
        {canvasNode}
        {soundToggleButton && (
          <div className="absolute right-2 top-2 z-20">{soundToggleButton}</div>
        )}
        {isLive && (
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
            <span className="sp-live-dot" />
            LIVE
          </span>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="inline-flex flex-wrap items-center gap-4">
      {canvasNode}
      <div className="flex flex-col items-start gap-2">
        <LiveCountdown targetDate={targetDate} label={label} />
        {isLive && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
            <span className="sp-live-dot" />
            LIVE
          </span>
        )}
      </div>
    </div>
  );
}

export default HourglassCountdown;
