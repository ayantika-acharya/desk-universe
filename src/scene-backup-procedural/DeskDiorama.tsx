import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import gsap from 'gsap';
import type { DeskSection, Mood, ProfileData, QualityTier } from '../types/profile';
import {
  createBookSpineTexture,
  createCeramicTexture,
  createDeskMatTexture,
  createLaptopScreenController,
  createNoteTexture,
  createPhoneScreenController,
  createRadialGlowTexture,
  createWoodTexture
} from './textures';
import {
  createCorkTexture,
  createLinenBumpMap,
  createMicroGrainMap,
  createPagesEdgeMap,
  createWoodPBRMaps
} from './pbrMaps';
import { DeskClutter } from './DeskClutter';
import { GlbSlot } from './GlbSlot';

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

function useHoverLift(
  ref: React.RefObject<THREE.Group | null>,
  baseY: number,
  liftAmount: number,
  isHovered: boolean,
  reducedMotion: boolean
) {
  useEffect(() => {
    const group = ref.current;
    if (!group) return;
    gsap.to(group.position, {
      y: isHovered ? baseY + (reducedMotion ? 0 : liftAmount) : baseY,
      duration: reducedMotion ? 0 : 0.34,
      ease: isHovered ? 'back.out(1.7)' : 'power2.out'
    });
  }, [ref, baseY, liftAmount, isHovered, reducedMotion]);
}

function BookMesh({
  width,
  height,
  depth,
  color,
  label,
  position,
  rotationY,
  pagesTex,
  clothBump
}: {
  width: number;
  height: number;
  depth: number;
  color: string;
  label: string;
  position: [number, number, number];
  rotationY: number;
  pagesTex: THREE.CanvasTexture;
  clothBump?: THREE.CanvasTexture;
}) {
  const spineTex = useMemo(() => createBookSpineTexture(label, color), [label, color]);
  const bottomGeo = useMemo(() => new RoundedBoxGeometry(width, 0.032, depth, 2, 0.01), [width, depth]);
  const pagesGeo = useMemo(
    () => new RoundedBoxGeometry(width - 0.06, height - 0.056, depth - 0.08, 2, 0.012),
    [width, height, depth]
  );
  const spineGeo = useMemo(() => new RoundedBoxGeometry(width, height, 0.05, 3, 0.016), [width, height]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={bottomGeo} position={[0, 0.016, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.76}
          metalness={0.04}
          bumpMap={clothBump}
          bumpScale={0.008}
        />
      </mesh>
      <mesh geometry={bottomGeo} position={[0, height - 0.016, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.76}
          metalness={0.04}
          bumpMap={clothBump}
          bumpScale={0.008}
        />
      </mesh>
      <mesh geometry={pagesGeo} position={[0.01, height / 2, -0.02]} castShadow receiveShadow>
        <meshStandardMaterial
          map={pagesTex}
          roughness={0.92}
          metalness={0}
          bumpMap={pagesTex}
          bumpScale={0.006}
        />
      </mesh>
      <mesh geometry={spineGeo} position={[0, height / 2, depth / 2 - 0.02]} castShadow receiveShadow>
        <meshStandardMaterial
          map={spineTex}
          roughness={0.7}
          metalness={0.05}
          bumpMap={clothBump}
          bumpScale={0.006}
        />
      </mesh>
    </group>
  );
}

export function DeskDiorama({
  mood,
  quality,
  profileData,
  activeSection,
  focusRunning,
  reducedMotion,
  onHoverChange,
  onSelectSection,
  onCycleMood,
  onToggleFocus,
  onPlantRustle
}: DeskDioramaProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [plantImpulse, setPlantImpulse] = useState(0);

  const laptopRef = useRef<THREE.Group>(null);
  const booksRef = useRef<THREE.Group>(null);
  const phoneRef = useRef<THREE.Group>(null);
  const lampRef = useRef<THREE.Group>(null);
  const switchRef = useRef<THREE.Mesh>(null);
  const memoRef = useRef<THREE.Group>(null);
  const mugRef = useRef<THREE.Group>(null);
  const leafRefs = useRef<(THREE.Group | null)[]>([]);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const keysRef = useRef<THREE.InstancedMesh>(null);
  const spotTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(1.65, 0, 0.35);
    return obj;
  }, []);

  // Textures & PBR Maps
  const mapRes = quality === 'ultra' ? 1024 : 512;
  const woodTex = useMemo(() => createWoodTexture(), []);
  const woodPBR = useMemo(() => createWoodPBRMaps(mapRes), [mapRes]);
  const linenBump = useMemo(() => createLinenBumpMap(256), []);
  const brushedBump = useMemo(() => createMicroGrainMap(77, true, 256), []);
  const grainBump = useMemo(() => createMicroGrainMap(91, false, 256), []);
  const pagesTex = useMemo(() => createPagesEdgeMap(256), []);
  const corkTex = useMemo(() => createCorkTexture(256), []);
  const deskMatTex = useMemo(() => createDeskMatTexture(), []);
  const ceramicTex = useMemo(() => createCeramicTexture(), []);
  const radialGlowTex = useMemo(() => createRadialGlowTexture(), []);
  const noteTex = useMemo(
    () => createNoteTexture(profileData.profile.name),
    [profileData.profile.name]
  );
  const useMaps = quality !== 'lite';

  const laptopScreen = useMemo(() => createLaptopScreenController(), []);
  const phoneScreen = useMemo(() => createPhoneScreenController(), []);

  // Shared RoundedBox geometries
  const geos = useMemo(() => {
    return {
      deskTop: new RoundedBoxGeometry(6.8, 0.22, 3.6, 4, 0.06),
      deskApron: new RoundedBoxGeometry(6.0, 0.32, 3.0, 3, 0.03),
      drawerFront: new RoundedBoxGeometry(2.2, 0.22, 0.08, 3, 0.025),
      deskMat: new RoundedBoxGeometry(3.2, 0.024, 1.9, 3, 0.012),
      laptopBase: new RoundedBoxGeometry(2.05, 0.085, 1.38, 4, 0.032),
      laptopTray: new RoundedBoxGeometry(1.76, 0.015, 0.68, 2, 0.008),
      keyCap: new RoundedBoxGeometry(0.112, 0.022, 0.112, 2, 0.008),
      trackpad: new RoundedBoxGeometry(0.58, 0.012, 0.36, 2, 0.006),
      laptopLid: new RoundedBoxGeometry(2.05, 1.32, 0.068, 4, 0.028),
      laptopBezel: new RoundedBoxGeometry(1.94, 1.2, 0.018, 2, 0.012),
      phoneBase: new RoundedBoxGeometry(0.68, 0.09, 0.54, 3, 0.025),
      phoneStand: new RoundedBoxGeometry(0.54, 0.42, 0.06, 3, 0.02),
      phoneSlab: new RoundedBoxGeometry(0.46, 0.88, 0.052, 4, 0.024),
      memoPad: new RoundedBoxGeometry(0.76, 0.045, 0.94, 2, 0.01)
    };
  }, []);

  // Lathe geometries for Lamp, Pot, Mug
  const lampBaseGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.46, 0),
          new THREE.Vector2(0.44, 0.08),
          new THREE.Vector2(0.32, 0.14),
          new THREE.Vector2(0.12, 0.16),
          new THREE.Vector2(0.01, 0.16)
        ],
        28
      ),
    []
  );
  const lampShadeGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.02, 0.36),
          new THREE.Vector2(0.14, 0.35),
          new THREE.Vector2(0.2, 0.18),
          new THREE.Vector2(0.38, -0.06),
          new THREE.Vector2(0.42, -0.12),
          new THREE.Vector2(0.39, -0.12),
          new THREE.Vector2(0.17, 0.16),
          new THREE.Vector2(0.02, 0.31)
        ],
        28
      ),
    []
  );
  const potGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.26, 0),
          new THREE.Vector2(0.35, 0.48),
          new THREE.Vector2(0.39, 0.5),
          new THREE.Vector2(0.39, 0.59),
          new THREE.Vector2(0.32, 0.59),
          new THREE.Vector2(0.29, 0.5)
        ],
        24
      ),
    []
  );
  const leafGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.14, 0.22, 0.0, 0.52);
    shape.quadraticCurveTo(-0.14, 0.22, 0, 0);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2
    });
  }, []);
  const mugBodyGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.01, 0.032),
          new THREE.Vector2(0.21, 0.032),
          new THREE.Vector2(0.24, 0.08),
          new THREE.Vector2(0.25, 0.44),
          new THREE.Vector2(0.23, 0.46),
          new THREE.Vector2(0.21, 0.44),
          new THREE.Vector2(0.2, 0.08),
          new THREE.Vector2(0.01, 0.08)
        ],
        28
      ),
    []
  );
  const mugHandleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.23, 0.38, 0),
      new THREE.Vector3(0.37, 0.34, 0),
      new THREE.Vector3(0.37, 0.16, 0),
      new THREE.Vector3(0.23, 0.13, 0)
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.034, 10, false);
  }, []);

  // Populate instanced keyboard keys
  useEffect(() => {
    const mesh = keysRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 12; c += 1) {
        dummy.position.set(-0.75 + c * 0.136, 0.103, -0.36 + r * 0.145);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  // Update dynamic Laptop & Phone screen textures regularly (live clock + terminal pulse)
  useEffect(() => {
    let tick = 0;
    const drawAll = () => {
      laptopScreen.draw({
        mood,
        projects: profileData.projects,
        name: profileData.profile.name,
        tick
      });
      phoneScreen.draw({
        mood,
        contact: profileData.contact
      });
      tick += 1;
    };
    drawAll();
    const id = window.setInterval(drawAll, reducedMotion ? 15000 : 1200);
    return () => window.clearInterval(id);
  }, [mood, profileData, laptopScreen, phoneScreen, reducedMotion]);

  // Tactile hover lifts
  useHoverLift(laptopRef, 0.024, 0.085, hovered === 'laptop' && !activeSection, reducedMotion);
  useHoverLift(booksRef, 0, 0.085, hovered === 'books' && !activeSection, reducedMotion);
  useHoverLift(phoneRef, 0, 0.085, hovered === 'phone' && !activeSection, reducedMotion);
  useHoverLift(lampRef, 0, 0.035, hovered === 'lamp' && !activeSection, reducedMotion);
  useHoverLift(memoRef, 0, 0.07, hovered === 'memo' && !activeSection, reducedMotion);
  useHoverLift(mugRef, 0, 0.06, hovered === 'mug' && !activeSection, reducedMotion);

  const handleEnter = (id: string, label: string) => {
    if (activeSection) return;
    setHovered(id);
    onHoverChange(id, label);
    document.body.style.cursor = 'pointer';
  };

  const handleLeave = () => {
    setHovered(null);
    onHoverChange(null, '');
    document.body.style.cursor = '';
  };

  const triggerLampClick = () => {
    if (switchRef.current && !reducedMotion) {
      gsap.fromTo(
        switchRef.current.position,
        { y: 0.12 },
        { y: 0.09, duration: 0.08, yoyo: true, repeat: 1, ease: 'power2.inOut' }
      );
    }
    onCycleMood();
  };

  const triggerPlantClick = () => {
    setPlantImpulse(1);
    onPlantRustle();
  };

  // Living ambient animation (steam + leaves + rustle decay)
  useFrame((state, delta) => {
    if (reducedMotion) return;
    const elapsed = state.clock.elapsedTime;

    const steamSpeed = focusRunning ? 0.95 : 0.55;
    const steamOpacity = focusRunning ? 0.42 : 0.24;
    steamRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = i * 2.1;
      const cycle = (elapsed * steamSpeed + phase) % 3;
      mesh.position.y = 0.48 + cycle * (focusRunning ? 0.34 : 0.24);
      mesh.position.x = Math.sin(elapsed * 1.6 + phase) * 0.055;
      const s = (focusRunning ? 0.85 : 0.7) + cycle * 0.35;
      mesh.scale.setScalar(s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, steamOpacity * (1 - cycle / 3));
    });

    if (plantImpulse > 0.005) {
      setPlantImpulse((v) => Math.max(0, v - delta * 2.2));
    }

    leafRefs.current.forEach((pivot, idx) => {
      if (!pivot) return;
      const sway = Math.sin(elapsed * 1.15 + idx * 0.9) * 0.032;
      const rustle = Math.sin(elapsed * 22 + idx * 1.7) * 0.11 * plantImpulse;
      pivot.rotation.z = sway + rustle;
    });
  });

  const isNight = mood === 'night';
  const isSunset = mood === 'sunset';
  const lampSpotIntensity = isNight ? 18.5 : isSunset ? 11.0 : 1.0;
  const bulbEmissive = isNight ? 2.6 : isSunset ? 1.85 : 0.4;
  const screenEmissive = isNight ? 0.82 : isSunset ? 0.6 : 0.32;
  const glowColor = isNight ? '#f0b25a' : isSunset ? '#f39c6b' : '#d6a45c';

  return (
    <group name="desk-world">
      {/* Desk */}
      <group name="desk">
        <mesh geometry={geos.deskTop} position={[0, -0.11, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={woodTex}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.014}
            roughnessMap={useMaps ? woodPBR.roughnessMap : undefined}
            roughness={useMaps ? 0.92 : 0.72}
            metalness={0.04}
          />
        </mesh>
        <mesh geometry={geos.deskApron} position={[0, -0.36, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#7b512e"
            roughness={0.78}
            metalness={0.04}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.008}
          />
        </mesh>
        <mesh geometry={geos.drawerFront} position={[0, -0.36, 1.52]} castShadow receiveShadow>
          <meshStandardMaterial
            map={woodTex}
            bumpMap={useMaps ? woodPBR.bumpMap : undefined}
            bumpScale={0.01}
            roughness={0.72}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, -0.36, 1.6]}>
          <sphereGeometry args={[0.055, 18, 12]} />
          <meshStandardMaterial color="#d4a657" roughness={0.28} metalness={0.86} />
        </mesh>
        {[
          [-2.75, -1.25],
          [2.75, -1.25],
          [-2.75, 1.25],
          [2.75, 1.25]
        ].map(([x, z], i) => (
          <mesh
            key={i}
            position={[x, -1.42, z]}
            rotation={[z < 0 ? 0.05 : -0.05, 0, x < 0 ? -0.06 : 0.06]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.11, 0.075, 2.4, 16]} />
            <meshStandardMaterial color="#7b512e" roughness={0.78} metalness={0.04} />
          </mesh>
        ))}
        {/* Woven linen desk mat */}
        <mesh geometry={geos.deskMat} position={[0.05, 0.012, 0.18]} receiveShadow>
          <meshStandardMaterial
            map={deskMatTex}
            bumpMap={useMaps ? linenBump : undefined}
            bumpScale={0.008}
            roughness={0.95}
            metalness={0}
          />
        </mesh>
      </group>

      {/* Tiny realism clutter (headphones, glasses, fountain pen, braided cable, sticky notes) */}
      <DeskClutter quality={quality} brushedBump={brushedBump} />

      {/* LAPTOP → Projects */}
      <group
        ref={laptopRef}
        position={[0.05, 0.024, 0.16]}
        rotation={[0, 0.04, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('laptop', 'Projects');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSection('laptop');
        }}
      >
        <mesh geometry={geos.laptopBase} position={[0, 0.0425, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#d9d4cb"
            roughness={0.3}
            metalness={0.72}
            bumpMap={useMaps ? brushedBump : undefined}
            bumpScale={0.002}
          />
        </mesh>
        <mesh geometry={geos.laptopTray} position={[0, 0.088, -0.14]} castShadow receiveShadow>
          <meshStandardMaterial color="#b7b0a6" roughness={0.5} metalness={0.4} />
        </mesh>
        <instancedMesh ref={keysRef} args={[geos.keyCap, undefined, 48]} castShadow receiveShadow>
          <meshStandardMaterial color="#3b3532" roughness={0.65} metalness={0.12} />
        </instancedMesh>
        <mesh geometry={geos.trackpad} position={[0, 0.089, 0.42]} receiveShadow>
          <meshStandardMaterial color="#c5bfb6" roughness={0.4} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.105, -0.66]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 1.56, 16]} />
          <meshStandardMaterial color="#22262e" roughness={0.48} metalness={0.25} />
        </mesh>
        <group position={[0, 0.105, -0.66]} rotation={[-0.24, 0, 0]}>
          <mesh geometry={geos.laptopLid} position={[0, 0.66, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#d9d4cb" roughness={0.34} metalness={0.62} />
          </mesh>
          <mesh geometry={geos.laptopBezel} position={[0, 0.66, 0.032]}>
            <meshStandardMaterial color="#22262e" roughness={0.46} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.66, 0.044]}>
            <planeGeometry args={[1.82, 1.1]} />
            <meshPhysicalMaterial
              map={laptopScreen.texture}
              emissive="#fff2db"
              emissiveMap={laptopScreen.texture}
              emissiveIntensity={screenEmissive}
              roughness={0.14}
              metalness={0.04}
              clearcoat={useMaps ? 0.85 : 0}
              clearcoatRoughness={0.08}
            />
          </mesh>
        </group>
        {/* Soft radial hover halo */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[2.8, 2.0]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color={glowColor}
            transparent
            opacity={hovered === 'laptop' && !activeSection ? 0.48 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* BOOKS → Skills */}
      <group
        ref={booksRef}
        position={[-2.02, 0, 0.45]}
        rotation={[0, 0.34, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('books', 'Skills');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSection('books');
        }}
      >
        <BookMesh width={1.36} height={0.24} depth={0.96} color="#3d5a80" label="LANGUAGES" position={[0, 0, 0]} rotationY={0.14} pagesTex={pagesTex} clothBump={useMaps ? grainBump : undefined} />
        <BookMesh width={1.24} height={0.21} depth={0.88} color="#c26d51" label="TOOLS & UI" position={[0.03, 0.24, -0.02]} rotationY={-0.18} pagesTex={pagesTex} clothBump={useMaps ? grainBump : undefined} />
        <BookMesh width={1.12} height={0.19} depth={0.8} color="#5f7d65" label="LEARNING" position={[-0.02, 0.45, 0.02]} rotationY={0.06} pagesTex={pagesTex} clothBump={useMaps ? grainBump : undefined} />
        <mesh position={[0.18, 0.56, 0.44]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.06, 0.015, 0.28]} />
          <meshStandardMaterial color="#e6a853" roughness={0.8} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color="#7ca2c9"
            transparent
            opacity={hovered === 'books' && !activeSection ? 0.5 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* PHONE → Contact */}
      <group
        ref={phoneRef}
        position={[2.08, 0, 0.56]}
        rotation={[0, -0.46, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('phone', 'Contact');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSection('phone');
        }}
      >
        <mesh geometry={geos.phoneBase} position={[0, 0.045, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#8f6239" roughness={0.72} metalness={0.05} />
        </mesh>
        <mesh geometry={geos.phoneStand} position={[0, 0.24, -0.14]} rotation={[-0.32, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#8f6239" roughness={0.72} metalness={0.05} />
        </mesh>
        <group position={[0, 0.49, -0.02]} rotation={[-0.32, 0, 0]}>
          <mesh geometry={geos.phoneSlab} castShadow receiveShadow>
            <meshStandardMaterial color="#262e3d" roughness={0.3} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0, 0.028]}>
            <planeGeometry args={[0.41, 0.82]} />
            <meshPhysicalMaterial
              map={phoneScreen.texture}
              emissive="#fff3de"
              emissiveMap={phoneScreen.texture}
              emissiveIntensity={screenEmissive}
              roughness={0.12}
              metalness={0.04}
              clearcoat={useMaps ? 0.92 : 0}
              clearcoatRoughness={0.06}
            />
          </mesh>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color={glowColor}
            transparent
            opacity={hovered === 'phone' && !activeSection ? 0.5 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* LAMP → 3-Mood Cycle */}
      <group
        ref={lampRef}
        position={[-2.35, 0, -0.92]}
        rotation={[0, 0.36, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('lamp', 'Lighting Mood');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          triggerLampClick();
        }}
      >
        <mesh geometry={lampBaseGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#3b4d66" roughness={0.44} metalness={0.42} />
        </mesh>
        <mesh ref={switchRef} position={[0.24, 0.12, 0.14]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
          <meshStandardMaterial color="#d9a756" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[-0.12, 0.62, -0.06]} rotation={[-0.1, 0, 0.24]} castShadow>
          <cylinderGeometry args={[0.032, 0.036, 1.05, 14]} />
          <meshStandardMaterial color="#dfd3be" roughness={0.42} metalness={0.32} />
        </mesh>
        <mesh position={[-0.24, 1.12, -0.11]} castShadow>
          <sphereGeometry args={[0.068, 16, 12]} />
          <meshStandardMaterial color="#d9a756" roughness={0.3} metalness={0.76} />
        </mesh>
        <mesh position={[0.12, 1.44, 0.02]} rotation={[0.24, 0, -0.84]} castShadow>
          <cylinderGeometry args={[0.028, 0.032, 0.96, 14]} />
          <meshStandardMaterial color="#dfd3be" roughness={0.42} metalness={0.32} />
        </mesh>
        <group position={[0.48, 1.72, 0.14]} rotation={[0.16, 0, -0.62]}>
          <mesh geometry={lampShadeGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#3b4d66" roughness={0.44} metalness={0.42} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.12, 18]} />
            <meshStandardMaterial color="#d9a756" roughness={0.3} metalness={0.76} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.11, 18, 14]} />
            <meshStandardMaterial
              color="#fff5de"
              emissive="#ffc870"
              emissiveIntensity={bulbEmissive}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>
          {/* Warm cone halo at dusk / night */}
          <mesh position={[0, -1.04, 0]}>
            <coneGeometry args={[1.18, 2.15, 28, 1, true]} />
            <meshBasicMaterial
              color={isSunset ? '#ffb77a' : '#ffd289'}
              transparent
              opacity={isNight ? 0.13 : isSunset ? 0.08 : 0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>

        <primitive object={spotTarget} />
        <spotLight
          color={isSunset ? '#ffc086' : '#ffcf87'}
          intensity={lampSpotIntensity}
          distance={10}
          angle={Math.PI / 3.1}
          penumbra={0.65}
          decay={1.3}
          position={[0.55, 1.72, 0.18]}
          target={spotTarget}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[1.65, 1.65]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color="#f5bd69"
            transparent
            opacity={hovered === 'lamp' && !activeSection ? 0.52 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* MEMO PAD → About / Now */}
      <group
        ref={memoRef}
        position={[-1.35, 0, -0.98]}
        rotation={[0, 0.22, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('memo', 'About / Now');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSection('memo');
        }}
      >
        <mesh geometry={geos.memoPad} position={[0, 0.0225, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={noteTex} roughness={0.9} />
        </mesh>
        <mesh position={[0.04, 0.068, 0.28]} rotation={[0, 0.35, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 6]} />
          <meshStandardMaterial color="#e6ad52" roughness={0.58} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[1.45, 1.45]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color="#e6b87d"
            transparent
            opacity={hovered === 'memo' && !activeSection ? 0.45 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* COFFEE MUG → Focus Timer */}
      <group
        ref={mugRef}
        position={[1.48, 0, -0.78]}
        rotation={[0, -0.65, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('mug', focusRunning ? 'Pause Focus' : 'Start Focus (25m)');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFocus();
        }}
      >
        <GlbSlot
          url="./models/mug.glb"
          fallback={
            <>
              <mesh position={[0, 0.016, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.32, 0.32, 0.032, 24]} />
                <meshStandardMaterial
                  map={corkTex}
                  bumpMap={useMaps ? grainBump : undefined}
                  bumpScale={0.012}
                  roughness={0.94}
                />
              </mesh>
              <mesh geometry={mugBodyGeo} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={ceramicTex}
                  roughness={0.22}
                  metalness={0.04}
                  clearcoat={useMaps ? 0.78 : 0}
                  clearcoatRoughness={0.14}
                />
              </mesh>
              <mesh geometry={mugHandleGeo} castShadow>
                <meshPhysicalMaterial
                  map={ceramicTex}
                  roughness={0.22}
                  metalness={0.04}
                  clearcoat={useMaps ? 0.78 : 0}
                  clearcoatRoughness={0.14}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.39, 0]}>
                <circleGeometry args={[0.205, 24]} />
                <meshPhysicalMaterial
                  color="#4b2e1b"
                  roughness={0.1}
                  metalness={0.05}
                  clearcoat={useMaps ? 0.9 : 0}
                  clearcoatRoughness={0.08}
                />
              </mesh>
            </>
          }
        />
        {/* Rising steam puffs */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              steamRefs.current[i] = el;
            }}
            position={[(i - 1) * 0.05, 0.52 + i * 0.14, 0]}
          >
            <sphereGeometry args={[0.06, 12, 10]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.24} depthWrite={false} />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[1.15, 1.15]} />
          <meshBasicMaterial
            map={radialGlowTex}
            color="#f0b25a"
            transparent
            opacity={hovered === 'mug' || focusRunning ? 0.42 : 0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* PLANT → Playful living sway & rustle */}
      <group
        position={[2.38, 0, -0.82]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('plant', 'Rustle Leaf');
        }}
        onPointerOut={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          triggerPlantClick();
        }}
      >
        <GlbSlot
          url="./models/plant.glb"
          fallback={
            <>
              <mesh geometry={potGeo} castShadow receiveShadow>
                <meshStandardMaterial
                  color="#c27051"
                  roughness={0.86}
                  metalness={0.02}
                  bumpMap={useMaps ? grainBump : undefined}
                  bumpScale={0.014}
                />
              </mesh>
              <mesh position={[0, 0.49, 0]}>
                <cylinderGeometry args={[0.31, 0.28, 0.08, 18]} />
                <meshStandardMaterial color="#453123" roughness={0.96} />
              </mesh>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                const angle = (i / 7) * Math.PI * 2 + 0.2;
                const greens = ['#587a59', '#678e67', '#4b6b4d'];
                const scale = 0.78 + (i % 2) * 0.28;
                return (
                  <group
                    key={i}
                    ref={(el) => {
                      leafRefs.current[i] = el;
                    }}
                    position={[0, 0.5, 0]}
                    rotation={[0, angle, 0]}
                  >
                    <mesh
                      geometry={leafGeo}
                      rotation={[0.34 + (i % 3) * 0.18, 0, 0]}
                      scale={scale}
                      castShadow
                    >
                      <meshPhysicalMaterial
                        color={greens[i % greens.length]}
                        roughness={0.56}
                        metalness={0.02}
                        clearcoat={useMaps ? 0.24 : 0}
                        clearcoatRoughness={0.35}
                      />
                    </mesh>
                  </group>
                );
              })}
            </>
          }
        />
      </group>
    </group>
  );
}
