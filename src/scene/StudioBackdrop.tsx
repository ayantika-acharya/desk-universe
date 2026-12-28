import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import type { Mood } from '../types/profile';
import { createPosterTexture } from './textures';

interface StudioBackdropProps {
  mood: Mood;
  rainEnabled: boolean;
  reducedMotion: boolean;
}

const WALL_COLOR: Record<Mood, string> = {
  day: '#eee2ce',
  sunset: '#3e2c40',
  night: '#18243a'
};

const SKY_COLOR: Record<Mood, string> = {
  day: '#b7d7f0',
  sunset: '#d9856c',
  night: '#0e1930'
};

const SHAFT_COLOR: Record<Mood, string> = {
  day: '#fff0cc',
  sunset: '#ffae78',
  night: '#91b4eb'
};

export function StudioBackdrop({ mood, rainEnabled, reducedMotion }: StudioBackdropProps) {
  const dustRef = useRef<THREE.Points>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);

  const posterTex = useMemo(() => createPosterTexture(mood), [mood]);

  const shelfGeo = useMemo(() => new RoundedBoxGeometry(2.4, 0.1, 0.56, 3, 0.02), []);
  const frameGeo = useMemo(() => new RoundedBoxGeometry(0.95, 1.18, 0.06, 2, 0.015), []);

  // Floating dust motes in the warm studio air
  const dustPositions = useMemo(() => {
    const count = 42;
    const arr = new Float32Array(count * 3);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (rand() - 0.5) * 8;
      arr[i * 3 + 1] = 0.4 + rand() * 3.8;
      arr[i * 3 + 2] = -2.2 + rand() * 3.8;
    }
    return arr;
  }, []);

  // Stars visible through window at sunset / night
  const starPositions = useMemo(() => {
    const count = 28;
    const arr = new Float32Array(count * 3);
    let seed = 919;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = 1.65 + (rand() - 0.5) * 2.2;
      arr[i * 3 + 1] = 1.9 + (rand() - 0.5) * 2.0;
      arr[i * 3 + 2] = -3.38;
    }
    return arr;
  }, []);

  // Rain streaks on the window pane
  const rainDrops = useMemo(() => {
    const count = 34;
    const drops: { x: number; y: number; speed: number; len: number }[] = [];
    let seed = 2026;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i += 1) {
      drops.push({
        x: 1.65 + (rand() - 0.5) * 2.1,
        y: 0.9 + rand() * 2.2,
        speed: 1.8 + rand() * 1.4,
        len: 0.14 + rand() * 0.14
      });
    }
    return drops;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;

    if (dustRef.current) {
      dustRef.current.rotation.y = Math.sin(t * 0.08) * 0.06;
      dustRef.current.position.y = Math.sin(t * 0.25) * 0.06;
    }

    if (rainEnabled && rainRef.current) {
      for (let i = 0; i < rainDrops.length; i += 1) {
        const drop = rainDrops[i];
        drop.y -= drop.speed * delta;
        if (drop.y < 0.78) {
          drop.y = 3.05;
        }
        dummy.position.set(drop.x, drop.y, -3.26);
        dummy.scale.set(1, drop.len * 5, 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const trimColor = mood === 'day' ? '#faf4e9' : mood === 'sunset' ? '#573d55' : '#263653';
  const showStars = mood === 'night' || mood === 'sunset';

  return (
    <group name="studio-backdrop">
      {/* Back room wall */}
      <mesh position={[0, 1.35, -3.55]} receiveShadow>
        <planeGeometry args={[18, 8.6]} />
        <meshStandardMaterial color={WALL_COLOR[mood]} roughness={0.95} metalness={0.0} />
      </mesh>

      {/* Subtle baseboard / wainscoting rail */}
      <mesh position={[0, -0.45, -3.48]} receiveShadow>
        <boxGeometry args={[18, 0.14, 0.12]} />
        <meshStandardMaterial color={trimColor} roughness={0.8} />
      </mesh>

      {/* Ground floor subtle shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.6, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <shadowMaterial opacity={mood === 'day' ? 0.14 : 0.26} />
      </mesh>

      {/* Mullioned Studio Window on the right */}
      <group position={[1.65, 1.9, -3.42]}>
        {/* Outer frame */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.55, 2.55, 0.14]} />
          <meshStandardMaterial color={trimColor} roughness={0.72} />
        </mesh>

        {/* Sky backing plane */}
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[2.28, 2.28]} />
          <meshBasicMaterial color={SKY_COLOR[mood]} />
        </mesh>

        {/* Sun / Moon orb outside window */}
        <mesh
          position={[
            mood === 'day' ? 0.52 : mood === 'sunset' ? -0.3 : 0.45,
            mood === 'day' ? 0.55 : mood === 'sunset' ? -0.25 : 0.5,
            0.03
          ]}
        >
          <circleGeometry args={[mood === 'night' ? 0.22 : 0.34, 32]} />
          <meshBasicMaterial
            color={mood === 'day' ? '#fff4d2' : mood === 'sunset' ? '#ffd0a1' : '#f7f1dd'}
            toneMapped={false}
          />
        </mesh>

        {/* Mullion bars */}
        <mesh position={[0, 0, 0.09]}>
          <boxGeometry args={[0.07, 2.34, 0.08]} />
          <meshStandardMaterial color={trimColor} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.18, 0.09]}>
          <boxGeometry args={[2.34, 0.07, 0.08]} />
          <meshStandardMaterial color={trimColor} roughness={0.72} />
        </mesh>
        {/* Window sill */}
        <mesh position={[0, -1.32, 0.18]}>
          <boxGeometry args={[2.8, 0.1, 0.34]} />
          <meshStandardMaterial color={trimColor} roughness={0.68} />
        </mesh>
      </group>

      {/* Stars outside the window at Dusk/Night */}
      {showStars && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color="#fff6e0"
            size={mood === 'night' ? 0.055 : 0.038}
            transparent
            opacity={mood === 'night' ? 0.9 : 0.45}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
      )}

      {/* Optional Rain Streaks on windowpane */}
      {rainEnabled && (
        <instancedMesh ref={rainRef} args={[undefined, undefined, rainDrops.length]}>
          <boxGeometry args={[0.012, 0.06, 0.01]} />
          <meshBasicMaterial
            color={mood === 'day' ? '#dcebf7' : '#b7cbed'}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </instancedMesh>
      )}

      {/* Soft translucent window light shaft */}
      <mesh position={[1.2, 0.9, -1.85]} rotation={[-0.22, -0.35, 0.25]}>
        <planeGeometry args={[2.3, 3.6]} />
        <meshBasicMaterial
          color={SHAFT_COLOR[mood]}
          transparent
          opacity={mood === 'day' ? 0.07 : mood === 'sunset' ? 0.09 : 0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floating wooden shelf on the left */}
      <group position={[-1.75, 2.05, -3.15]}>
        <mesh geometry={shelfGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#8f6239" roughness={0.76} />
        </mesh>
        {/* Tiny decorative books on shelf */}
        <mesh position={[-0.78, 0.28, 0]} castShadow>
          <boxGeometry args={[0.16, 0.46, 0.34]} />
          <meshStandardMaterial color="#3d5a80" roughness={0.72} />
        </mesh>
        <mesh position={[-0.59, 0.25, 0]} castShadow>
          <boxGeometry args={[0.14, 0.4, 0.32]} />
          <meshStandardMaterial color="#c26d51" roughness={0.72} />
        </mesh>
        <mesh position={[-0.41, 0.22, 0.02]} rotation={[0, 0, -0.14]} castShadow>
          <boxGeometry args={[0.13, 0.36, 0.3]} />
          <meshStandardMaterial color="#5f7d65" roughness={0.72} />
        </mesh>
        {/* Framed mini poster resting on shelf */}
        <group position={[0.42, 0.64, -0.14]} rotation={[-0.08, -0.06, 0]}>
          <mesh geometry={frameGeo} castShadow>
            <meshStandardMaterial color="#6b4322" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0, 0.036]}>
            <planeGeometry args={[0.8, 1.02]} />
            <meshStandardMaterial map={posterTex} roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* Subtle floating dust motes */}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={mood === 'day' ? '#ffe7b8' : mood === 'sunset' ? '#ffd2a6' : '#c9d8f5'}
          size={0.045}
          transparent
          opacity={mood === 'night' ? 0.35 : 0.48}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
