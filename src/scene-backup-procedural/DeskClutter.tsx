import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { QualityTier } from '../types/profile';

interface DeskClutterProps {
  quality: QualityTier;
  brushedBump: THREE.CanvasTexture;
}

export function DeskClutter({ quality, brushedBump }: DeskClutterProps) {
  const highDetail = quality !== 'lite';

  // Coiled charging cable curve leading from laptop right side to desk rear
  const cableGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(1.06, 0.036, -0.18),
      new THREE.Vector3(1.24, 0.022, -0.2),
      new THREE.Vector3(1.36, 0.018, -0.35)
    ];
    // 5 tidy coils
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40;
      const angle = t * Math.PI * 10;
      pts.push(
        new THREE.Vector3(
          1.36 - t * 0.24 + Math.cos(angle) * 0.025,
          0.022 + Math.sin(angle) * 0.018,
          -0.38 - t * 0.85
        )
      );
    }
    pts.push(new THREE.Vector3(1.05, 0.014, -1.52));
    pts.push(new THREE.Vector3(0.95, -0.12, -1.78));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, highDetail ? 96 : 48, 0.013, 8, false);
  }, [highDetail]);

  // Headphone curved headband arc
  const headbandGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.14, 0),
      new THREE.Vector3(-0.28, 0.34, 0.18),
      new THREE.Vector3(0, 0.42, 0.28),
      new THREE.Vector3(0.28, 0.34, 0.18),
      new THREE.Vector3(0.32, 0.14, 0)
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.028, 10, false);
  }, []);

  const stickyGeo = useMemo(() => new RoundedBoxGeometry(0.34, 0.008, 0.34, 1, 0.003), []);

  return (
    <group name="desk-clutter">
      {/* Braided charging cable (laptop -> rear of desk) */}
      <mesh geometry={cableGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#403936" roughness={0.82} metalness={0.08} />
      </mesh>
      {/* USB-C plug collar */}
      <mesh position={[1.05, 0.042, -0.18]} rotation={[0, 0.04, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.09, 12]} />
        <meshStandardMaterial
          color="#c8c2b8"
          roughness={0.28}
          metalness={0.82}
          bumpMap={highDetail ? brushedBump : undefined}
          bumpScale={0.002}
        />
      </mesh>

      {/* Fountain pen resting beside memo pad */}
      <group position={[-0.92, 0.026, -0.82]} rotation={[0, 0.48, 0]}>
        {/* Lacquered body */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.017, 0.62, 16]} />
          <meshPhysicalMaterial
            color="#223142"
            roughness={0.18}
            metalness={0.15}
            clearcoat={0.9}
            clearcoatRoughness={0.12}
          />
        </mesh>
        {/* Gold band */}
        <mesh position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0215, 0.0215, 0.04, 16]} />
          <meshStandardMaterial color="#d8a855" roughness={0.24} metalness={0.86} />
        </mesh>
        {/* Nib cone */}
        <mesh position={[0.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.016, 0.09, 12]} />
          <meshStandardMaterial color="#e0b566" roughness={0.22} metalness={0.9} />
        </mesh>
      </group>

      {/* Eyeglasses resting near memo pad */}
      <group position={[-1.42, 0.02, 1.18]} rotation={[0, 0.42, 0]}>
        {/* Left rim */}
        <mesh position={[-0.16, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.115, 0.011, 10, 28]} />
          <meshStandardMaterial color="#a87c49" roughness={0.28} metalness={0.78} />
        </mesh>
        {/* Right rim */}
        <mesh position={[0.16, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.115, 0.011, 10, 28]} />
          <meshStandardMaterial color="#a87c49" roughness={0.28} metalness={0.78} />
        </mesh>
        {/* Bridge */}
        <mesh position={[0, 0.032, -0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.09, 8]} />
          <meshStandardMaterial color="#a87c49" roughness={0.28} metalness={0.78} />
        </mesh>
        {/* Clear physical lenses */}
        {highDetail && (
          <>
            <mesh position={[-0.16, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.108, 24]} />
              <meshPhysicalMaterial
                color="#ffffff"
                transparent
                opacity={0.22}
                roughness={0.04}
                metalness={0}
                clearcoat={1}
                reflectivity={0.9}
              />
            </mesh>
            <mesh position={[0.16, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.108, 24]} />
              <meshPhysicalMaterial
                color="#ffffff"
                transparent
                opacity={0.22}
                roughness={0.04}
                metalness={0}
                clearcoat={1}
                reflectivity={0.9}
              />
            </mesh>
          </>
        )}
        {/* Folded temple arms */}
        <mesh position={[-0.27, 0.026, -0.22]} rotation={[0, 0.06, Math.PI / 2]} castShadow>
          <boxGeometry args={[0.012, 0.44, 0.012]} />
          <meshStandardMaterial color="#6e4b2a" roughness={0.38} metalness={0.45} />
        </mesh>
        <mesh position={[0.27, 0.026, -0.22]} rotation={[0, -0.06, Math.PI / 2]} castShadow>
          <boxGeometry args={[0.012, 0.44, 0.012]} />
          <meshStandardMaterial color="#6e4b2a" roughness={0.38} metalness={0.45} />
        </mesh>
      </group>

      {/* Studio Over-Ear Headphones resting flat at back-left corner */}
      <group position={[-2.58, 0.02, 1.18]} rotation={[0.0, 0.56, 0]}>
        <group rotation={[-Math.PI / 2 + 0.14, 0, 0]}>
          {/* Headband */}
          <mesh geometry={headbandGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#3c3734" roughness={0.58} metalness={0.18} />
          </mesh>
          {/* Left earcup */}
          <group position={[-0.31, 0.12, 0]} rotation={[0, 0.2, 0.15]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.145, 0.13, 0.09, 24]} />
              <meshStandardMaterial
                color="#4d4844"
                roughness={0.36}
                metalness={0.62}
                bumpMap={highDetail ? brushedBump : undefined}
                bumpScale={0.002}
              />
            </mesh>
            <mesh position={[0.048, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.105, 0.036, 12, 24]} />
              <meshStandardMaterial color="#2a2422" roughness={0.72} metalness={0.06} />
            </mesh>
          </group>
          {/* Right earcup */}
          <group position={[0.31, 0.12, 0]} rotation={[0, -0.2, -0.15]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.145, 0.13, 0.09, 24]} />
              <meshStandardMaterial
                color="#4d4844"
                roughness={0.36}
                metalness={0.62}
                bumpMap={highDetail ? brushedBump : undefined}
                bumpScale={0.002}
              />
            </mesh>
            <mesh position={[-0.048, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.105, 0.036, 12, 24]} />
              <meshStandardMaterial color="#2a2422" roughness={0.72} metalness={0.06} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Two subtle sticky notes resting on the desk mat edge */}
      <mesh
        geometry={stickyGeo}
        position={[-1.08, 0.03, -0.18]}
        rotation={[0, -0.18, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#f5e3a4" roughness={0.92} />
      </mesh>
      <mesh
        geometry={stickyGeo}
        position={[1.38, 0.029, 0.92]}
        rotation={[0, 0.24, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#f2cfba" roughness={0.92} />
      </mesh>
    </group>
  );
}
