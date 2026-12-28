import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import type { DeskSection, Mood, ProfileData, QualityTier } from '../types/profile';
import { DeskDiorama } from './DeskDiorama';
import { StudioBackdrop } from './StudioBackdrop';

interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<'overview' | DeskSection, CameraPreset> = {
  overview: { pos: [0.35, 3.85, 7.65], target: [0, 0.65, -0.15] },
  laptop: { pos: [0.65, 1.55, 2.95], target: [0.32, 0.68, -0.15] },
  books: { pos: [-1.4, 1.65, 2.75], target: [-1.75, 0.42, 0.35] },
  phone: { pos: [1.9, 1.28, 2.55], target: [2.25, 0.48, 0.45] },
  memo: { pos: [-1.05, 1.58, 0.95], target: [-1.35, 0.14, -0.95] }
};

function CameraRig({
  activeSection,
  reducedMotion
}: {
  activeSection: DeskSection | null;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useEffect(() => {
    const key = activeSection ?? 'overview';
    const base = CAMERA_PRESETS[key];
    const isNarrow = size.width / Math.max(size.height, 1) < 0.95;

    const targetPos: [number, number, number] =
      key === 'overview' && isNarrow
        ? [0.25, 4.9, 10.6]
        : isNarrow
          ? [base.pos[0] - 0.15, base.pos[1] + 0.65, base.pos[2] + 1.3]
          : base.pos;

    const targetLook: [number, number, number] = isNarrow
      ? [base.target[0] - 0.18, base.target[1] - 0.15, base.target[2]]
      : base.target;

    const duration = reducedMotion ? 0 : 0.9;
    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: targetPos[0],
      y: targetPos[1],
      z: targetPos[2],
      duration,
      ease: 'power3.inOut'
    });

    const controls = controlsRef.current;
    if (controls) {
      gsap.killTweensOf(controls.target);
      gsap.to(controls.target, {
        x: targetLook[0],
        y: targetLook[1],
        z: targetLook[2],
        duration,
        ease: 'power3.inOut',
        onUpdate: () => controls.update()
      });
    }
  }, [activeSection, camera, size.width, size.height, reducedMotion]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.2}
      maxDistance={12}
      minPolarAngle={0.42}
      maxPolarAngle={Math.PI / 2 - 0.08}
      minAzimuthAngle={-0.78}
      maxAzimuthAngle={0.78}
      enabled={!activeSection}
    />
  );
}

const FOG_COLORS: Record<Mood, string> = {
  day: '#f5ede0',
  sunset: '#322436',
  night: '#10192b'
};

export interface DeskSceneCanvasProps {
  mood: Mood;
  quality: QualityTier;
  rainEnabled: boolean;
  profileData: ProfileData;
  activeSection: DeskSection | null;
  focusRunning: boolean;
  reducedMotion: boolean;
  onHoverChange: (id: string | null, label: string) => void;
  onSelectSection: (section: DeskSection) => void;
  onCycleMood: () => void;
  onToggleFocus: () => void;
  onPlantRustle: () => void;
}

export function DeskSceneCanvas(props: DeskSceneCanvasProps) {
  const { mood, quality, rainEnabled, reducedMotion, activeSection } = props;

  const lightConfig = useMemo(() => {
    if (mood === 'night') {
      return { hemi: 0.34, sun: 0.38, rim: 0.85, sunColor: '#9fb8de', rimColor: '#6f8ec9' };
    }
    if (mood === 'sunset') {
      return { hemi: 0.58, sun: 1.05, rim: 0.65, sunColor: '#ffae78', rimColor: '#b584c4' };
    }
    return { hemi: 0.95, sun: 1.55, rim: 0.45, sunColor: '#fff0d4', rimColor: '#9fb8de' };
  }, [mood]);

  const maxDpr = quality === 'ultra' ? 2 : quality === 'balanced' ? 1.75 : 1.25;
  const shadowSize = quality === 'ultra' ? 2048 : quality === 'balanced' ? 1536 : 1024;
  const showContactShadows = quality !== 'lite';
  const enablePost = !reducedMotion && quality !== 'lite';
  const enableDoF = enablePost && quality === 'ultra' && Boolean(activeSection);

  return (
    <Canvas
      shadows
      dpr={[1, maxDpr]}
      camera={{ position: CAMERA_PRESETS.overview.pos, fov: 36, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: mood === 'day' ? 1.05 : 1.08,
        powerPreference: 'high-performance'
      }}
      className="relative z-[1] block h-full w-full touch-manipulation"
    >
      <fog attach="fog" args={[FOG_COLORS[mood], 13, 28]} />

      {/* Offline-safe procedural Studio Environment */}
      <Environment resolution={256} frames={1} environmentIntensity={mood === 'night' ? 0.35 : 0.65}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 8, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[12, 8, 1]}
          color="#fff4e0"
        />
        <Lightformer
          form="circle"
          intensity={1.6}
          position={[7, 4, -2]}
          scale={5}
          color={mood === 'sunset' ? '#ffbc8a' : '#d6e6ff'}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[-6, 3, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 6, 1]}
          color="#ffe3c2"
        />
      </Environment>

      {/* Main lighting rig */}
      <hemisphereLight args={['#fff8ec', '#cab092', lightConfig.hemi]} />
      <directionalLight
        color={lightConfig.sunColor}
        intensity={lightConfig.sun}
        position={[5.5, 8.5, 5.2]}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight color={lightConfig.rimColor} intensity={lightConfig.rim} position={[-5.5, 4.2, -4.5]} />

      <StudioBackdrop mood={mood} rainEnabled={rainEnabled} reducedMotion={reducedMotion} />
      <DeskDiorama {...props} />

      {showContactShadows && (
        <ContactShadows
          position={[0, 0.004, 0]}
          opacity={mood === 'day' ? 0.34 : 0.46}
          scale={8.2}
          blur={quality === 'ultra' ? 2.2 : 2.8}
          far={2.6}
          resolution={quality === 'ultra' ? 512 : 256}
          frames={1}
        />
      )}

      <CameraRig activeSection={props.activeSection} reducedMotion={reducedMotion} />

      {enablePost && (
        <EffectComposer multisampling={quality === 'ultra' ? 4 : 0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.9}
            intensity={mood === 'night' ? 0.56 : mood === 'sunset' ? 0.38 : 0.16}
          />
          {enableDoF ? (
            <DepthOfField focusDistance={0.055} focalLength={0.04} bokehScale={2.2} />
          ) : (
            <></>
          )}
          <Vignette offset={0.28} darkness={mood === 'night' ? 0.48 : 0.22} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
