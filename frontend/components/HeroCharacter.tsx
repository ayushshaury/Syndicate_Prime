'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Tweakable framing constants (waist-up hero framing)
export const MODEL_SCALE = 1.88;
export const MODEL_Y = -0.56;
export const CAMERA_Z = 1.65;
export const MODEL_ROTATION_Y = 0;

const MODEL_PATH = '/models/operator_hero.glb';
const DRACO_PATH = '/draco/';

export interface HeroScrollState {
  yaw: number;
  pitch: number;
  scale: number;
  cameraZ: number;
  cameraY: number;
  fov: number;
}

let cachedGltfPromise: Promise<GLTF> | null = null;

function loadOperatorGltf(onProgress?: (pct: number) => void): Promise<GLTF> {
  if (!cachedGltfPromise) {
    cachedGltfPromise = new Promise<GLTF>((resolve, reject) => {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(DRACO_PATH);

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        MODEL_PATH,
        (gltf) => resolve(gltf),
        (xhr) => {
          if (xhr.total > 0 && onProgress) {
            onProgress(Math.min(100, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        (err) => reject(err)
      );
    });
  }
  return cachedGltfPromise;
}

if (typeof window !== 'undefined') {
  void loadOperatorGltf();
}

function EnvironmentRig() {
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

interface CharacterRigProps {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollStateRef: React.MutableRefObject<HeroScrollState>;
  isTouch: boolean;
  onLoaded: () => void;
  onProgress: (pct: number) => void;
}

function CharacterRig({
  mouseRef,
  scrollStateRef,
  isTouch,
  onLoaded,
  onProgress,
}: CharacterRigProps) {
  const { gl, camera } = useThree();
  const pivotRef = useRef<THREE.Group>(null);

  const mouseYawRef = useRef(0);
  const mousePitchRef = useRef(0);

  const [normalizedScene, setNormalizedScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let active = true;
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    loadOperatorGltf(onProgress)
      .then((gltf) => {
        if (!active) return;

        const cloned = gltf.scene.clone(true);

        // Measure with THREE.Box3, auto-scale to 1 unit tall, and offset by negative center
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

        // Keep original GLB materials untouched; only set max texture anisotropy
        cloned.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if (!mat) continue;
              const record = mat as unknown as Record<string, unknown>;
              for (const key of Object.keys(record)) {
                const value = record[key];
                if (value instanceof THREE.Texture) {
                  value.anisotropy = maxAnisotropy;
                  value.needsUpdate = true;
                }
              }
            }
          }
        });

        setNormalizedScene(cloned);
        onLoaded();
      })
      .catch((err) => {
        console.error('[HeroCharacter] Failed to load operator_hero.glb:', err);
      });

    return () => {
      active = false;
    };
  }, [gl, onLoaded, onProgress]);

  const maxYaw = useMemo(() => THREE.MathUtils.degToRad(30), []);
  const maxPitch = useMemo(() => THREE.MathUtils.degToRad(8), []);
  const maxIdleYaw = useMemo(() => THREE.MathUtils.degToRad(10), []);

  useFrame((state, delta) => {
    const pivot = pivotRef.current;
    const t = state.clock.getElapsedTime();
    const {
      yaw: scrollYaw,
      pitch: scrollPitch,
      scale: scrollScale,
      cameraZ,
      cameraY,
      fov,
    } = scrollStateRef.current;

    // Cinematic 3D camera dolly & elevation during scroll
    if (camera instanceof THREE.PerspectiveCamera) {
      const camLerp = Math.min(1, delta * 7);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, cameraZ, camLerp);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, cameraY, camLerp);
      if (Math.abs(camera.fov - fov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, fov, camLerp);
        camera.updateProjectionMatrix();
      }
    }

    const targetX = isTouch ? 0 : mouseRef.current.x;
    const targetY = isTouch ? 0 : mouseRef.current.y;

    mouseYawRef.current = THREE.MathUtils.damp(
      mouseYawRef.current,
      targetX * maxYaw,
      4,
      delta
    );
    mousePitchRef.current = THREE.MathUtils.damp(
      mousePitchRef.current,
      -targetY * maxPitch,
      4,
      delta
    );

    const idleYaw = Math.sin(t * 0.85) * maxIdleYaw;

    if (pivot) {
      // Single source of truth for final rotation
      pivot.rotation.y = MODEL_ROTATION_Y + mouseYawRef.current + idleYaw + scrollYaw;
      pivot.rotation.x = mousePitchRef.current + scrollPitch;

      // Gentle idle float & breathing
      const floatY = Math.sin(t * 1.45) * 0.008;
      const breathScale = 1 + Math.sin(t * 2.1) * 0.006;
      pivot.position.y = MODEL_Y + floatY;

      const finalScale = MODEL_SCALE * scrollScale;
      pivot.scale.set(finalScale, finalScale * breathScale, finalScale);
    }
  });

  return (
    <>
      {/* Pure neutral white key light from front-top-right */}
      <directionalLight position={[1.4, 1.8, 2.5]} intensity={1.5} color="#ffffff" />

      {/* Weak neutral white fill from front-left */}
      <directionalLight position={[-1.6, 0.7, 2.2]} intensity={0.5} color="#ffffff" />

      {normalizedScene && (
        <group ref={pivotRef} position={[0, MODEL_Y, 0]} scale={MODEL_SCALE}>
          <primitive object={normalizedScene} />
        </group>
      )}
    </>
  );
}

interface HeroCharacterProps {
  scrollStateRef: React.MutableRefObject<HeroScrollState>;
  isMobile: boolean;
  isTouch: boolean;
}

export function HeroCharacter({
  scrollStateRef,
  isTouch,
}: HeroCharacterProps) {
  const mouseRef = useRef({ x: 0, y: 0 });
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // Global window mousemove listener so UI overlays never block pointer tracking
  useEffect(() => {
    if (isTouch) return;
    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [isTouch]);

  const handleLoaded = () => {
    setProgress(100);
    setLoaded(true);
  };

  return (
    <div className="pointer-events-none relative h-full w-full overflow-visible">
      {/* Progress loader */}
      {!loaded && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          <div className="w-40 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-1 bg-white transition-all duration-150"
              style={{ width: `${Math.max(12, progress)}%` }}
            />
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-[0.26em] text-white/80"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            LOADING {progress}%
          </span>
        </div>
      )}

      {/* Canvas with bottom gradient mask fade behind HUD bar */}
      <div
        className={`h-full w-full transition-opacity duration-700 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          maskImage: 'linear-gradient(to bottom, black 74%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 74%, transparent 100%)',
        }}
      >
        <Canvas
          frameloop="always"
          dpr={[1, 2]}
          camera={{ position: [0, 0.04, CAMERA_Z], fov: 34, near: 0.1, far: 30 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <EnvironmentRig />

          <Suspense fallback={null}>
            <CharacterRig
              mouseRef={mouseRef}
              scrollStateRef={scrollStateRef}
              isTouch={isTouch}
              onLoaded={handleLoaded}
              onProgress={setProgress}
            />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
