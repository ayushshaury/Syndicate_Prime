'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Tunable constants
export const EXPLODE_DISTANCE = 1.15;
export const MAX_ROTATION = Math.PI * 1.15;
export const SHARD_GRID = { x: 8, y: 10, z: 8 };
export const SECTION_HEIGHT = '350vh';

const MODEL_PATH = '/models/operator_hero.glb';
const DRACO_PATH = '/draco/';
const BASE_CAMERA_Z = 1.85;
const MODEL_SCALE = 1.35;

interface BeatCopy {
  step: string;
  heading: string;
  body: string;
}

const TEXT_BEATS: BeatCopy[] = [
  {
    step: '01 // COMPOSITE CHASSIS',
    heading: 'ARMOR ARCHITECTURE',
    body: 'Precision-molded tactical plating engineered for competitive Free Fire contenders.',
  },
  {
    step: '02 // KINETIC SEPARATION',
    heading: 'SHARD DECONSTRUCTION',
    body: 'Scroll-driven structural separation reveals every angled plate and outer contour.',
  },
  {
    step: '03 // SQUAD DEPLOYMENT',
    heading: 'BUILT TO DOMINATE',
    body: 'Reverse scroll locks every piece back into battle-ready formation for Season 01.',
  },
];

let cachedExplodeGltf: Promise<GLTF> | null = null;

function loadExplodeOperatorGltf(): Promise<GLTF> {
  if (!cachedExplodeGltf) {
    cachedExplodeGltf = new Promise<GLTF>((resolve, reject) => {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(DRACO_PATH);

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(MODEL_PATH, resolve, undefined, reject);
    });
  }
  return cachedExplodeGltf;
}

function hashCell(cx: number, cy: number, cz: number): number {
  const n = Math.sin(cx * 127.1 + cy * 311.7 + cz * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Converts a geometry into non-indexed triangles grouped into chunky spatial-grid shards
 * with per-vertex aShardCenter, aShardNormal, and aRand attributes.
 */
function buildShardGeometry(
  sourceGeom: THREE.BufferGeometry,
  grid: { x: number; y: number; z: number }
): THREE.BufferGeometry {
  const geom = sourceGeom.index ? sourceGeom.toNonIndexed() : sourceGeom.clone();
  if (!geom.getAttribute('normal')) {
    geom.computeVertexNormals();
  }

  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = geom.getAttribute('normal') as THREE.BufferAttribute;
  const vertCount = posAttr.count;
  const triCount = Math.floor(vertCount / 3);

  geom.computeBoundingBox();
  const bbox = geom.boundingBox ?? new THREE.Box3();
  const size = new THREE.Vector3();
  bbox.getSize(size);
  const eps = 1e-5;
  const sx = Math.max(size.x, eps);
  const sy = Math.max(size.y, eps);
  const sz = Math.max(size.z, eps);

  interface ShardAccum {
    sumCenter: THREE.Vector3;
    sumNormal: THREE.Vector3;
    triIndices: number[];
    rand: number;
  }

  const shards = new Map<string, ShardAccum>();
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const triCenter = new THREE.Vector3();
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  const n2 = new THREE.Vector3();
  const triNormal = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const i1 = t * 3 + 1;
    const i2 = t * 3 + 2;

    v0.fromBufferAttribute(posAttr, i0);
    v1.fromBufferAttribute(posAttr, i1);
    v2.fromBufferAttribute(posAttr, i2);
    triCenter.copy(v0).add(v1).add(v2).multiplyScalar(1 / 3);

    n0.fromBufferAttribute(normAttr, i0);
    n1.fromBufferAttribute(normAttr, i1);
    n2.fromBufferAttribute(normAttr, i2);
    triNormal.copy(n0).add(n1).add(n2);
    if (triNormal.lengthSq() > 0) triNormal.normalize();

    const gx = Math.min(
      grid.x - 1,
      Math.max(0, Math.floor(((triCenter.x - bbox.min.x) / sx) * grid.x))
    );
    const gy = Math.min(
      grid.y - 1,
      Math.max(0, Math.floor(((triCenter.y - bbox.min.y) / sy) * grid.y))
    );
    const gz = Math.min(
      grid.z - 1,
      Math.max(0, Math.floor(((triCenter.z - bbox.min.z) / sz) * grid.z))
    );

    const key = `${gx}_${gy}_${gz}`;
    let shard = shards.get(key);
    if (!shard) {
      shard = {
        sumCenter: new THREE.Vector3(),
        sumNormal: new THREE.Vector3(),
        triIndices: [],
        rand: hashCell(gx, gy, gz),
      };
      shards.set(key, shard);
    }

    shard.sumCenter.add(triCenter);
    shard.sumNormal.add(triNormal);
    shard.triIndices.push(t);
  }

  const aShardCenter = new Float32Array(vertCount * 3);
  const aShardNormal = new Float32Array(vertCount * 3);
  const aRand = new Float32Array(vertCount);

  shards.forEach((shard) => {
    const count = shard.triIndices.length;
    const avgCenter = shard.sumCenter.divideScalar(count);
    const avgNormal =
      shard.sumNormal.lengthSq() > 1e-6
        ? shard.sumNormal.normalize()
        : new THREE.Vector3(0, 1, 0);

    for (const t of shard.triIndices) {
      for (let k = 0; k < 3; k++) {
        const vi = t * 3 + k;
        aShardCenter[vi * 3] = avgCenter.x;
        aShardCenter[vi * 3 + 1] = avgCenter.y;
        aShardCenter[vi * 3 + 2] = avgCenter.z;

        aShardNormal[vi * 3] = avgNormal.x;
        aShardNormal[vi * 3 + 1] = avgNormal.y;
        aShardNormal[vi * 3 + 2] = avgNormal.z;

        aRand[vi] = shard.rand;
      }
    }
  });

  geom.setAttribute('aShardCenter', new THREE.BufferAttribute(aShardCenter, 3));
  geom.setAttribute('aShardNormal', new THREE.BufferAttribute(aShardNormal, 3));
  geom.setAttribute('aRand', new THREE.BufferAttribute(aRand, 1));

  return geom;
}

/**
 * Patches an existing MeshStandardMaterial in-place via onBeforeCompile
 * so vertices & normals explode/rotate on the GPU with darkened back faces.
 */
function patchExplodeMaterial(
  originalMat: THREE.Material,
  uniformsOut: Array<{ value: number }>,
  modelCenter: THREE.Vector3
): THREE.Material {
  const mat = originalMat.clone();
  mat.side = THREE.DoubleSide;

  if (mat instanceof THREE.MeshStandardMaterial) {
    const progressUniform = { value: 0 };
    uniformsOut.push(progressUniform);

    mat.customProgramCacheKey = () => 'sp-explode-shard-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uProgress = progressUniform;
      shader.uniforms.uExplodeDistance = { value: EXPLODE_DISTANCE };
      shader.uniforms.uMaxRotation = { value: MAX_ROTATION };
      shader.uniforms.uModelCenter = { value: modelCenter };

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aShardCenter;
        attribute vec3 aShardNormal;
        attribute float aRand;
        uniform float uProgress;
        uniform float uExplodeDistance;
        uniform float uMaxRotation;
        uniform vec3 uModelCenter;

        float easeOutCubic(float t) {
          float p = 1.0 - clamp(t, 0.0, 1.0);
          return 1.0 - p * p * p;
        }

        vec3 rotateAxisAngle(vec3 v, vec3 axis, float angle) {
          float c = cos(angle);
          float s = sin(angle);
          return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
        }

        vec3 getShardAxis(vec3 center, float rnd) {
          vec3 ax = vec3(
            sin(rnd * 43.17 + center.x * 7.3),
            cos(rnd * 91.53 + center.y * 5.9),
            sin(rnd * 27.83 + center.z * 8.1)
          );
          return length(ax) > 0.0001 ? normalize(ax) : vec3(0.0, 1.0, 0.0);
        }`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 spAxisN = getShardAxis(aShardCenter, aRand);
        float spAngleN = uProgress * uMaxRotation * (0.45 + 0.55 * aRand);
        objectNormal = rotateAxisAngle(objectNormal, spAxisN, spAngleN);`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 spAxis = getShardAxis(aShardCenter, aRand);
        float spAngle = uProgress * uMaxRotation * (0.45 + 0.55 * aRand);
        vec3 localOffset = transformed - aShardCenter;
        vec3 rotatedPos = rotateAxisAngle(localOffset, spAxis, spAngle);

        vec3 radialVec = aShardCenter - uModelCenter;
        vec3 radialDir = length(radialVec) > 0.0001 ? normalize(radialVec) : vec3(0.0, 1.0, 0.0);
        vec3 normDir = length(aShardNormal) > 0.0001 ? normalize(aShardNormal) : vec3(0.0, 1.0, 0.0);
        vec3 jitter = vec3(
          sin(aRand * 61.3) * 0.14,
          cos(aRand * 37.9) * 0.14,
          sin(aRand * 19.7) * 0.14
        );
        vec3 dir = normalize(radialDir * 0.7 + normDir * 0.3 + jitter);
        float eased = easeOutCubic(uProgress);
        vec3 explodeOffset = dir * eased * (0.3 + aRand * 0.9) * uExplodeDistance;

        transformed = aShardCenter + rotatedPos + explodeOffset;`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (!gl_FrontFacing) {
          diffuseColor.rgb *= 0.25;
        }`
      );
    };
  }

  return mat;
}

function NeutralEnvironmentRig() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.8;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface ExplodeRigProps {
  scrollStateRef: React.MutableRefObject<{
    rawProgress: number;
    explodeProgress: number;
  }>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
  isTouch: boolean;
  reducedMotion: boolean;
  onLoaded: () => void;
}

function ExplodeRig({
  scrollStateRef,
  mouseRef,
  isMobile,
  isTouch,
  reducedMotion,
  onLoaded,
}: ExplodeRigProps) {
  const { gl, camera } = useThree();
  const pivotRef = useRef<THREE.Group>(null);
  const uniformsRef = useRef<Array<{ value: number }>>([]);
  const [explodeScene, setExplodeScene] = useState<THREE.Group | null>(null);

  const mouseYawRef = useRef(0);
  const mousePitchRef = useRef(0);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  useEffect(() => {
    let active = true;
    const createdGeoms: THREE.BufferGeometry[] = [];
    const createdMats: THREE.Material[] = [];
    const uniforms: Array<{ value: number }> = [];

    const grid = isMobile ? { x: 5, y: 6, z: 5 } : SHARD_GRID;
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    loadExplodeOperatorGltf()
      .then((gltf) => {
        if (!active) return;

        const cloned = gltf.scene.clone(true);

        // Normalize to 1 unit tall centered at origin
        const box = new THREE.Box3().setFromObject(cloned);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const normScale = size.y > 0 ? 1 / size.y : 1;
        cloned.scale.multiplyScalar(normScale);
        cloned.position.set(
          -center.x * normScale,
          -center.y * normScale,
          -center.z * normScale
        );

        cloned.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const shardGeom = buildShardGeometry(obj.geometry, grid);
            createdGeoms.push(shardGeom);
            obj.geometry = shardGeom;
            obj.frustumCulled = false;

            const meshCenter = new THREE.Vector3();
            shardGeom.boundingBox?.getCenter(meshCenter);

            const origMats = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];

            const patchedMats = origMats.map((m) => {
              const patched = patchExplodeMaterial(m, uniforms, meshCenter);
              createdMats.push(patched);

              const record = patched as unknown as Record<string, unknown>;
              for (const key of Object.keys(record)) {
                const value = record[key];
                if (value instanceof THREE.Texture) {
                  value.anisotropy = maxAnisotropy;
                  value.needsUpdate = true;
                }
              }
              return patched;
            });

            obj.material = Array.isArray(obj.material)
              ? patchedMats
              : patchedMats[0];
          }
        });

        uniformsRef.current = uniforms;
        setExplodeScene(cloned);
        onLoadedRef.current();
      })
      .catch((err) => {
        console.error('[ExplodeShowcase] Failed to load model:', err);
      });

    return () => {
      active = false;
      for (const g of createdGeoms) g.dispose();
      for (const m of createdMats) m.dispose();
    };
  }, [gl, isMobile]);

  const maxMouseYaw = useMemo(() => THREE.MathUtils.degToRad(18), []);
  const maxMousePitch = useMemo(() => THREE.MathUtils.degToRad(6), []);
  const explodeTurnMax = useMemo(() => THREE.MathUtils.degToRad(25), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const { rawProgress, explodeProgress } = scrollStateRef.current;

    const targetExplode = reducedMotion ? 0 : explodeProgress;
    for (const u of uniformsRef.current) {
      u.value = THREE.MathUtils.damp(u.value, targetExplode, 7, delta);
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      // Camera pulls back ~15% during explosion
      const targetCamZ = BASE_CAMERA_Z * (1 + targetExplode * 0.15);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 6, delta);
    }

    if (pivotRef.current) {
      const targetX = isTouch || reducedMotion ? 0 : mouseRef.current.x;
      const targetY = isTouch || reducedMotion ? 0 : mouseRef.current.y;

      mouseYawRef.current = THREE.MathUtils.damp(
        mouseYawRef.current,
        targetX * maxMouseYaw,
        4,
        delta
      );
      mousePitchRef.current = THREE.MathUtils.damp(
        mousePitchRef.current,
        -targetY * maxMousePitch,
        4,
        delta
      );

      // Slow idle rotation during 0..0.15, plus ~25 deg turn during explosion
      const idleSpin = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.14;
      const scrollTurn = reducedMotion
        ? 0
        : THREE.MathUtils.clamp((rawProgress - 0.15) / 0.6, 0, 1) * explodeTurnMax;

      pivotRef.current.rotation.y = idleSpin + scrollTurn + mouseYawRef.current;
      pivotRef.current.rotation.x = mousePitchRef.current;
    }
  });

  return (
    <>
      <directionalLight position={[1.6, 2.0, 2.6]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-1.8, 0.8, 2.2]} intensity={0.5} color="#ffffff" />

      {explodeScene && (
        <group
          ref={pivotRef}
          position={[isMobile ? 0 : 0.28, -0.04, 0]}
          scale={MODEL_SCALE}
        >
          <primitive object={explodeScene} />
        </group>
      )}
    </>
  );
}

export function ExplodeShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollStateRef = useRef({ rawProgress: 0, explodeProgress: 0 });

  const [isMobile, setIsMobile] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeBeat, setActiveBeat] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const handleLoaded = useCallback(() => {
    setLoaded(true);
  }, []);

  useEffect(() => {
    const updateDevice = () => {
      setIsMobile(window.innerWidth < 1024);
      setIsTouch(window.matchMedia('(pointer: coarse)').matches);
      setReducedMotion(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    };
    updateDevice();
    window.addEventListener('resize', updateDevice);
    return () => window.removeEventListener('resize', updateDevice);
  }, []);

  useEffect(() => {
    if (isTouch || reducedMotion) return;
    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [isTouch, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !pinRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        pin: pinRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          // 0..0.15 assembled, 0.15..0.75 explode, 0.75..1 hold exploded
          const explode = THREE.MathUtils.clamp((p - 0.15) / 0.6, 0, 1);

          scrollStateRef.current.rawProgress = p;
          scrollStateRef.current.explodeProgress = explode;

          setProgressPct(Math.round(explode * 100));
          if (p < 0.33) {
            setActiveBeat(0);
          } else if (p < 0.67) {
            setActiveBeat(1);
          } else {
            setActiveBeat(2);
          }
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      style={reducedMotion ? undefined : { height: SECTION_HEIGHT }}
      className="relative w-full border-b border-[var(--sp-line)] bg-[#080607]"
    >
      <div
        ref={pinRef}
        className={`relative flex w-full items-center overflow-hidden ${
          reducedMotion ? 'min-h-screen py-20' : 'h-screen'
        }`}
      >
        <div className="mx-auto grid h-full w-full max-w-[1680px] grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:pl-24 lg:pr-12">
          {/* Left: 3 Short Text Beats */}
          <div className="relative z-20 flex flex-col justify-center lg:col-span-5">
            {reducedMotion ? (
              <div className="space-y-8">
                {TEXT_BEATS.map((beat) => (
                  <div key={beat.step} className="border-l-2 border-[#ff2846] pl-4">
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#ffb020]"
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      {beat.step}
                    </p>
                    <h2
                      className="mt-1.5 text-2xl font-extrabold uppercase tracking-[0.12em] text-[#ff2846]"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {beat.heading}
                    </h2>
                    <p
                      className="mt-2 max-w-md text-sm leading-relaxed text-[var(--sp-muted)] md:text-base"
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      {beat.body}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div className="mb-6 flex items-center gap-3">
                  <span
                    className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#ffb020]"
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    SEPARATION // {String(progressPct).padStart(3, '0')}%
                  </span>
                  <div className="h-[2px] w-28 overflow-hidden bg-white/10">
                    <div
                      className="h-full bg-[#ff2846] transition-all duration-75"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="relative min-h-[170px]">
                  {TEXT_BEATS.map((beat, idx) => {
                    const visible = idx === activeBeat;
                    return (
                      <div
                        key={beat.step}
                        className={`transition-all duration-500 ${
                          visible
                            ? 'relative translate-y-0 opacity-100'
                            : 'pointer-events-none absolute inset-0 translate-y-4 opacity-0'
                        }`}
                      >
                        <p
                          className="text-xs font-bold uppercase tracking-[0.28em] text-[#ffb020]"
                          style={{ fontFamily: 'var(--font-body)' }}
                        >
                          {beat.step}
                        </p>
                        <h2
                          className="mt-2 text-2xl font-extrabold uppercase tracking-[0.12em] text-[#ff2846] md:text-4xl"
                          style={{ fontFamily: 'var(--font-heading)' }}
                        >
                          {beat.heading}
                        </h2>
                        <p
                          className="mt-3 max-w-md text-base leading-relaxed text-[var(--sp-muted)] md:text-lg"
                          style={{ fontFamily: 'var(--font-body)' }}
                        >
                          {beat.body}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 flex items-center gap-2">
                  {TEXT_BEATS.map((beat, idx) => (
                    <span
                      key={beat.step}
                      className={`h-[3px] transition-all duration-300 ${
                        idx === activeBeat
                          ? 'w-10 bg-[#ff2846]'
                          : 'w-4 bg-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right/Center: Exploding 3D Model Canvas */}
          <div className="relative h-[52vh] w-full lg:col-span-7 lg:h-[84vh]">
            {!loaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
              </div>
            )}

            <Canvas
              frameloop="always"
              dpr={isMobile ? [1, 1.5] : [1, 2]}
              camera={{ position: [0, 0, BASE_CAMERA_Z], fov: 36, near: 0.1, far: 30 }}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.0,
                outputColorSpace: THREE.SRGBColorSpace,
              }}
            >
              <NeutralEnvironmentRig />
              <Suspense fallback={null}>
                <ExplodeRig
                  scrollStateRef={scrollStateRef}
                  mouseRef={mouseRef}
                  isMobile={isMobile}
                  isTouch={isTouch}
                  reducedMotion={reducedMotion}
                  onLoaded={handleLoaded}
                />
              </Suspense>
            </Canvas>
          </div>
        </div>
      </div>
    </section>
  );
}
