import { useEffect, useMemo, useRef } from 'react';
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

// Precisely framed for the arranged studio3d_all.glb assemblies
const CAMERA_PRESETS: Record<'overview' | DeskSection, CameraPreset> = {
  overview: { pos: [0.38, 2.95, 7.65], target: [0.05, 0.78, -0.1] },
  laptop: { pos: [0.55, 1.55, 3.25], target: [0.42, 1.12, -0.68] },
  books: { pos: [0.22, 1.92, 2.8], target: [0.15, 0.14, 0.72] },
  phone: { pos: [-1.52, 1.48, 2.85], target: [-1.95, 0.88, -0.18] },
  memo: { pos: [1.95, 1.38, 2.25], target: [1.38, 0.12, 0.74] }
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
        ? [0.2, 3.9, 11.4]
        : isNarrow
          ? [base.pos[0], base.pos[1] + 0.65, base.pos[2] + 1.5]
          : base.pos;

    const targetLook: [number, number, number] = isNarrow
      ? [base.target[0], base.target[1] - 0.15, base.target[2]]
      : base.target;

    const duration = reducedMotion ? 0 : 0.92;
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
      maxDistance={12.5}
      minPolarAngle={0.38}
      maxPolarAngle={Math.PI / 2 - 0.08}
      minAzimuthAngle={-0.82}
      maxAzimuthAngle={0.82}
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

  // Hyperrealistic multi-point ambient lighting calibrated per mood
  const lightConfig = useMemo(() => {
    if (mood === 'night') {
      return {
        hemiSky: '#3b5888',
        hemiGround: '#1a1622',
        hemi: 0.42,
        sun: 0.62,
        sunColor: '#9fc0ff',
        rim: 1.55,
        rimColor: '#769cf0',
        envIntensity: 0.48,
        exposure: 1.12,
        softboxKey: '#6e94d8',
        softboxFill: '#2f456e',
        overhead: '#516c9e'
      };
    }
    if (mood === 'sunset') {
      return {
        hemiSky: '#ffd8b8',
        hemiGround: '#4a312e',
        hemi: 0.68,
        sun: 1.45,
        sunColor: '#ffb074',
        rim: 1.15,
        rimColor: '#c48fd6',
        envIntensity: 0.68,
        exposure: 1.08,
        softboxKey: '#ffbe8a',
        softboxFill: '#8b73a8',
        overhead: '#ffe2cc'
      };
    }
    return {
      hemiSky: '#fff8ec',
      hemiGround: '#c9a986',
      hemi: 0.92,
      sun: 1.95,
      sunColor: '#fff1dc',
      rim: 0.85,
      rimColor: '#b5d2fc',
      envIntensity: 0.82,
      exposure: 1.06,
      softboxKey: '#fff2de',
      softboxFill: '#cfe2ff',
      overhead: '#ffffff'
    };
  }, [mood]);

  const maxDpr = quality === 'ultra' ? 2 : quality === 'balanced' ? 1.75 : 1.25;
  const shadowSize = quality === 'ultra' ? 2048 : quality === 'balanced' ? 1536 : 1024;
  const showContactShadows = quality !== 'lite';
  const enablePost = !reducedMotion && quality !== 'lite';
  const enableDoF = enablePost && quality === 'ultra' && Boolean(activeSection);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, maxDpr]}
      camera={{ position: CAMERA_PRESETS.overview.pos, fov: 35, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: lightConfig.exposure,
        powerPreference: 'high-performance'
      }}
      className="relative z-[1] block h-full w-full touch-manipulation"
    >
      <fog attach="fog" args={[FOG_COLORS[mood], 13, 28]} />

      {/* Hyperrealistic procedural IBL studio softbox dome */}
      <Environment
        resolution={quality === 'ultra' ? 512 : 256}
        frames={1}
        environmentIntensity={lightConfig.envIntensity}
      >
        {/* Overhead diffused skylight bank */}
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[0, 8.5, 1.2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 9, 1]}
          color={lightConfig.overhead}
        />
        {/* Large warm window key softbox */}
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[7.5, 4.2, 3.2]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[9, 6, 1]}
          color={lightConfig.softboxKey}
        />
        {/* Cool architectural fill softbox */}
        <Lightformer
          form="rect"
          intensity={1.65}
          position={[-7.5, 3.4, 2.5]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[8.5, 5.5, 1]}
          color={lightConfig.softboxFill}
        />
        {/* Crisp rear rim strip light */}
        <Lightformer
          form="rect"
          intensity={2.1}
          position={[0, 3.8, -7.2]}
          scale={[14, 1.6, 1]}
          color={lightConfig.rimColor}
        />
        {/* Warm desk-level bounce ring */}
        <Lightformer
          form="ring"
          intensity={0.75}
          position={[0, -3.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={12}
          color={lightConfig.hemiGround}
        />
      </Environment>

      {/* Physically balanced ambient + directional lighting rig */}
      <hemisphereLight args={[lightConfig.hemiSky, lightConfig.hemiGround, lightConfig.hemi]} />
      <directionalLight
        color={lightConfig.sunColor}
        intensity={lightConfig.sun}
        position={[5.2, 8.6, 5.4]}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5.2}
        shadow-camera-right={5.2}
        shadow-camera-top={5.2}
        shadow-camera-bottom={-5.2}
        shadow-bias={-0.00035}
        shadow-normalBias={0.018}
        shadow-radius={3.2}
      />
      <directionalLight
        color={lightConfig.rimColor}
        intensity={lightConfig.rim}
        position={[-5.2, 4.4, -4.8]}
      />

      <StudioBackdrop mood={mood} rainEnabled={rainEnabled} reducedMotion={reducedMotion} />
      <DeskDiorama {...props} />

      {/* Grounded ray-traced-look ambient occlusion contact shadows */}
      {showContactShadows && (
        <ContactShadows
          position={[0, 0.004, 0]}
          opacity={mood === 'day' ? 0.38 : 0.56}
          scale={8.6}
          blur={quality === 'ultra' ? 2.1 : 2.6}
          far={2.8}
          resolution={quality === 'ultra' ? 512 : 256}
          frames={1}
        />
      )}

      <CameraRig activeSection={props.activeSection} reducedMotion={reducedMotion} />

      {enablePost && (
        <EffectComposer multisampling={quality === 'ultra' ? 4 : 0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.92}
            intensity={mood === 'night' ? 0.52 : mood === 'sunset' ? 0.34 : 0.14}
          />
          {enableDoF ? (
            <DepthOfField focusDistance={0.055} focalLength={0.04} bokehScale={2.0} />
          ) : (
            <></>
          )}
          <Vignette offset={0.28} darkness={mood === 'night' ? 0.44 : 0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
