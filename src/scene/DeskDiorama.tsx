import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import gsap from 'gsap';
import type { DeskSection, Mood, ProfileData, QualityTier } from '../types/profile';
import { createWoodTexture } from './textures';
import { createLinenBumpMap, createWoodPBRMaps } from './pbrMaps';

export interface DeskDioramaProps {
  mood: Mood;
  quality: QualityTier;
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

const GLB_URL = './models/studio3d_all.glb';

function placeOnSurface(
  obj: THREE.Object3D,
  x: number,
  z: number,
  rotY = 0,
  scale = 1,
  surfaceY = 0
): number {
  obj.scale.setScalar(scale);
  obj.rotation.set(0, rotY, 0);
  obj.position.set(x, 0, z);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  obj.position.y += surfaceY - box.min.y;
  obj.updateMatrixWorld(true);
  return obj.position.y;
}

function enhanceMaterials(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (mat && mat.isMeshStandardMaterial) {
      const cloned = mat.clone();
      cloned.envMapIntensity = 1.35;
      cloned.userData = {
        ...cloned.userData,
        baseEmissiveIntensity: cloned.emissiveIntensity ?? 0,
        baseEmissiveHex: cloned.emissive ? cloned.emissive.getHex() : 0x000000
      };
      mesh.material = cloned;
    }
  });
}

function applyHoverGlow(obj: THREE.Object3D | null, active: boolean, mood: Mood, reducedMotion: boolean) {
  if (!obj) return;
  const glowHex = mood === 'night' ? 0xf0b25a : mood === 'sunset' ? 0xffa670 : 0x5c85b8;
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (!mat || !mat.emissive) return;
    if (active) {
      mat.emissive.setHex(glowHex);
      gsap.to(mat, {
        emissiveIntensity: mood === 'night' ? 0.24 : mood === 'sunset' ? 0.18 : 0.11,
        duration: reducedMotion ? 0 : 0.24,
        overwrite: true
      });
    } else {
      gsap.to(mat, {
        emissiveIntensity: mat.userData?.baseEmissiveIntensity ?? 0,
        duration: reducedMotion ? 0 : 0.28,
        overwrite: true,
        onComplete: () => {
          mat.emissive.setHex(mat.userData?.baseEmissiveHex ?? 0x000000);
        }
      });
    }
  });
}

function StudioGlbContent({
  mood,
  activeSection,
  reducedMotion,
  onHoverChange,
  onSelectSection,
  onCycleMood
}: Pick<
  DeskDioramaProps,
  'mood' | 'activeSection' | 'reducedMotion' | 'onHoverChange' | 'onSelectSection' | 'onCycleMood'
>) {
  const { scene } = useGLTF(GLB_URL);
  const [hovered, setHovered] = useState<string | null>(null);

  // Clone and arrange each named assembly flush onto the desk surface (y = 0)
  const parts = useMemo(() => {
    const rootClone = scene.clone(true);
    const monitor = rootClone.getObjectByName('Ultrawide_Monitor') || null;
    const tower = rootClone.getObjectByName('PC_Tower') || null;
    const keyboard = rootClone.getObjectByName('Mechanical_Keyboard') || null;
    const mouse = rootClone.getObjectByName('Ergonomic_Mouse') || null;
    const headphones = rootClone.getObjectByName('Headphone_Stand_And_Headphones') || null;

    const list: Array<{
      id: 'laptop' | 'books' | 'phone' | 'memo' | 'lamp';
      label: string;
      obj: THREE.Object3D;
      baseY: number;
    }> = [];

    if (monitor) {
      monitor.removeFromParent();
      enhanceMaterials(monitor);
      const baseY = placeOnSurface(monitor, -0.05, -0.68, 0.0, 0.88, 0);
      list.push({ id: 'laptop', label: 'Monitor · Projects', obj: monitor, baseY });
    }
    if (tower) {
      tower.removeFromParent();
      enhanceMaterials(tower);
      const baseY = placeOnSurface(tower, 2.48, -0.44, -0.22, 0.88, 0);
      list.push({ id: 'lamp', label: 'PC Tower · Lighting Mood', obj: tower, baseY });
    }
    if (keyboard) {
      keyboard.removeFromParent();
      enhanceMaterials(keyboard);
      const baseY = placeOnSurface(keyboard, -0.18, 0.72, 0.02, 0.96, 0.024);
      list.push({ id: 'books', label: 'Keyboard · Skills', obj: keyboard, baseY });
    }
    if (mouse) {
      mouse.removeFromParent();
      enhanceMaterials(mouse);
      const baseY = placeOnSurface(mouse, 1.38, 0.74, -0.08, 0.96, 0.024);
      list.push({ id: 'memo', label: 'Mouse · About / Now', obj: mouse, baseY });
    }
    if (headphones) {
      headphones.removeFromParent();
      enhanceMaterials(headphones);
      const baseY = placeOnSurface(headphones, -2.35, -0.18, 0.42, 0.92, 0);
      list.push({ id: 'phone', label: 'Headphones · Contact', obj: headphones, baseY });
    }

    return list;
  }, [scene]);

  const refMap = useRef<Record<string, THREE.Object3D>>({});

  useEffect(() => {
    parts.forEach((p) => {
      refMap.current[p.id] = p.obj;
      const isActive = hovered === p.id && !activeSection;
      const lift = p.id === 'lamp' ? 0.03 : 0.065;
      gsap.to(p.obj.position, {
        y: isActive ? p.baseY + (reducedMotion ? 0 : lift) : p.baseY,
        duration: reducedMotion ? 0 : 0.32,
        ease: isActive ? 'back.out(1.6)' : 'power2.out'
      });
      applyHoverGlow(p.obj, isActive, mood, reducedMotion);
    });
  }, [hovered, activeSection, mood, parts, reducedMotion]);

  const isNight = mood === 'night';
  const isSunset = mood === 'sunset';

  return (
    <group name="studio3d-workstation">
      {parts.map((part) => (
        <primitive
          key={part.id}
          object={part.obj}
          onPointerOver={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            if (activeSection) return;
            setHovered(part.id);
            onHoverChange(part.id, part.label);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(null);
            onHoverChange(null, '');
            document.body.style.cursor = '';
          }}
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            if (part.id === 'lamp') onCycleMood();
            else onSelectSection(part.id);
          }}
        />
      ))}

      {/* Subtle ambient bounce light emanating from the PC tower / desk horizon at dusk & night */}
      <pointLight
        color={isSunset ? '#ffb178' : '#f0b66a'}
        intensity={isNight ? 5.2 : isSunset ? 2.6 : 0.3}
        distance={7.5}
        decay={2}
        position={[2.15, 1.15, -0.15]}
      />
      {/* Cool screen glow bouncing subtly onto keyboard and desk mat */}
      <pointLight
        color={isNight ? '#82aaff' : '#dce8ff'}
        intensity={isNight ? 3.2 : isSunset ? 1.4 : 0.45}
        distance={5.5}
        decay={2}
        position={[0, 1.1, 0.15]}
      />
    </group>
  );
}

useGLTF.preload(GLB_URL);

export function DeskDiorama(props: DeskDioramaProps) {
  const { mood, quality } = props;
  const useMaps = quality !== 'lite';
  const mapRes = quality === 'ultra' ? 1024 : 512;

  const woodTex = useMemo(() => createWoodTexture(), []);
  const woodPBR = useMemo(() => createWoodPBRMaps(mapRes), [mapRes]);
  const linenBump = useMemo(() => createLinenBumpMap(256), []);

  const geos = useMemo(
    () => ({
      deskTop: new RoundedBoxGeometry(7.2, 0.22, 3.8, 4, 0.06),
      deskApron: new RoundedBoxGeometry(6.2, 0.32, 3.1, 3, 0.03),
      drawerFront: new RoundedBoxGeometry(2.2, 0.22, 0.08, 3, 0.025),
      deskMat: new RoundedBoxGeometry(3.6, 0.024, 1.6, 3, 0.012)
    }),
    []
  );

  const isNight = mood === 'night';

  return (
    <group name="desk-world">
      {/* Grounded architectural studio desk surface at y = 0 */}
      <group name="studio-desk">
        <mesh geometry={geos.deskTop} position={[0, -0.11, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={woodTex}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.014}
            roughnessMap={useMaps ? woodPBR.roughnessMap : undefined}
            roughness={isNight ? 0.62 : 0.72}
            metalness={0.05}
            envMapIntensity={1.1}
          />
        </mesh>
        <mesh geometry={geos.deskApron} position={[0, -0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#6f4828"
            roughness={0.78}
            metalness={0.04}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.008}
          />
        </mesh>
        <mesh geometry={geos.drawerFront} position={[0, -0.36, 1.56]} castShadow receiveShadow>
          <meshStandardMaterial
            map={woodTex}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.01}
            roughness={0.72}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, -0.36, 1.64]}>
          <sphereGeometry args={[0.055, 18, 12]} />
          <meshStandardMaterial color="#d4a657" roughness={0.26} metalness={0.88} />
        </mesh>
        {[
          [-2.9, -1.35],
          [2.9, -1.35],
          [-2.9, 1.35],
          [2.9, 1.35]
        ].map(([x, z], i) => (
          <mesh
            key={i}
            position={[x, -1.42, z]}
            rotation={[z < 0 ? 0.05 : -0.05, 0, x < 0 ? -0.06 : 0.06]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.11, 0.075, 2.4, 16]} />
            <meshStandardMaterial color="#6f4828" roughness={0.78} metalness={0.04} />
          </mesh>
        ))}

        {/* Woven charcoal studio desk mat underneath keyboard & mouse */}
        <mesh geometry={geos.deskMat} position={[0.2, 0.012, 0.72]} receiveShadow>
          <meshStandardMaterial
            color="#2c3038"
            bumpMap={useMaps ? linenBump : undefined}
            bumpScale={0.009}
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
      </group>

      {/* Studio3D GLB workstation */}
      <Suspense fallback={null}>
        <StudioGlbContent
          mood={props.mood}
          activeSection={props.activeSection}
          reducedMotion={props.reducedMotion}
          onHoverChange={props.onHoverChange}
          onSelectSection={props.onSelectSection}
          onCycleMood={props.onCycleMood}
        />
      </Suspense>
    </group>
  );
}
