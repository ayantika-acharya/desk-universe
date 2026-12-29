import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import type { DeskSection, Mood, ProfileData, QualityTier } from '../types/profile';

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

const MODELS = {
  desk: './models/01_desk_with_mat.glb',
  laptop: './models/02_laptop.glb',
  books: './models/03_book_stack.glb',
  phone: './models/04_smartphone_stand.glb',
  lamp: './models/05_architect_lamp.glb',
  memo: './models/06_memo_pad_pencil.glb',
  mug: './models/07_coffee_mug_coaster.glb',
  plant: './models/08_potted_houseplant.glb',
  cable: './models/09_braided_cable.glb',
  pen: './models/10_fountain_pen.glb',
  glasses: './models/11_eyeglasses.glb',
  headphones: './models/12_studio_headphones.glb',
  stickyNotes: './models/13_sticky_notes.glb'
} as const;

type ModelKey = keyof typeof MODELS;

function enhanceMaterials(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (mat && mat.isMeshStandardMaterial) {
      const cloned = mat.clone();
      cloned.envMapIntensity = 1.25;
      cloned.userData = {
        ...cloned.userData,
        baseEmissiveIntensity: cloned.emissiveIntensity ?? 0,
        baseEmissiveHex: cloned.emissive ? cloned.emissive.getHex() : 0x000000
      };
      mesh.material = cloned;
    }
  });
}

function normalizeAndPlace(
  source: THREE.Object3D,
  opts: {
    x: number;
    z: number;
    rotY?: number;
    targetMaxDim?: number;
    targetWidth?: number;
    alignTopToZero?: boolean;
    surfaceY?: number;
  }
): { obj: THREE.Object3D; baseY: number } {
  const obj = source.clone(true);
  enhanceMaterials(obj);

  obj.rotation.set(0, 0, 0);
  obj.position.set(0, 0, 0);
  obj.scale.setScalar(1);
  obj.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  initialBox.getSize(size);
  initialBox.getCenter(center);

  let scale = 1;
  if (opts.targetWidth && size.x > 0) {
    scale = opts.targetWidth / size.x;
  } else if (opts.targetMaxDim) {
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) scale = opts.targetMaxDim / maxDim;
  }

  obj.scale.setScalar(scale);
  obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  obj.rotation.set(0, opts.rotY ?? 0, 0);
  obj.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(obj);
  const surfaceY = opts.surfaceY ?? 0;

  if (opts.alignTopToZero) {
    obj.position.y += -scaledBox.max.y;
  } else {
    obj.position.y += surfaceY - scaledBox.min.y;
  }

  obj.position.x += opts.x;
  obj.position.z += opts.z;
  obj.updateMatrixWorld(true);

  return { obj, baseY: obj.position.y };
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
        emissiveIntensity: mood === 'night' ? 0.24 : mood === 'sunset' ? 0.18 : 0.1,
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

function DeskGlbScene({
  mood,
  activeSection,
  focusRunning,
  reducedMotion,
  onHoverChange,
  onSelectSection,
  onCycleMood,
  onToggleFocus,
  onPlantRustle
}: Omit<DeskDioramaProps, 'quality' | 'profileData'>) {
  const urls = useMemo(() => Object.values(MODELS), []);
  const gltfs = useGLTF(urls) as Array<{ scene: THREE.Group }>;

  const scenes = useMemo(() => {
    const keys = Object.keys(MODELS) as ModelKey[];
    const map = {} as Record<ModelKey, THREE.Group>;
    keys.forEach((key, idx) => {
      map[key] = gltfs[idx].scene;
    });
    return map;
  }, [gltfs]);

  const [hovered, setHovered] = useState<string | null>(null);
  const [plantImpulse, setPlantImpulse] = useState(0);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const spotTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(1.2, 0, 0.25);
    return obj;
  }, []);

  const layout = useMemo(() => {
    // Align desk top near y = 0 so every prop rests cleanly on top
    const desk = normalizeAndPlace(scenes.desk, {
      x: 0,
      z: 0,
      targetWidth: 6.8,
      alignTopToZero: true
    });

    const laptop = normalizeAndPlace(scenes.laptop, {
      x: 0.05,
      z: 0.16,
      rotY: 0.04,
      targetMaxDim: 2.05,
      surfaceY: 0
    });

    const books = normalizeAndPlace(scenes.books, {
      x: -2.02,
      z: 0.45,
      rotY: 0.34,
      targetMaxDim: 1.4,
      surfaceY: 0
    });

    const phone = normalizeAndPlace(scenes.phone, {
      x: 2.08,
      z: 0.56,
      rotY: -0.46,
      targetMaxDim: 0.95,
      surfaceY: 0
    });

    const lamp = normalizeAndPlace(scenes.lamp, {
      x: -2.35,
      z: -0.92,
      rotY: 0.36,
      targetMaxDim: 1.9,
      surfaceY: 0
    });

    const memo = normalizeAndPlace(scenes.memo, {
      x: -1.35,
      z: -0.98,
      rotY: 0.22,
      targetMaxDim: 0.96,
      surfaceY: 0
    });

    const mug = normalizeAndPlace(scenes.mug, {
      x: 1.48,
      z: -0.78,
      rotY: -0.65,
      targetMaxDim: 0.72,
      surfaceY: 0
    });

    const plant = normalizeAndPlace(scenes.plant, {
      x: 2.38,
      z: -0.82,
      targetMaxDim: 1.15,
      surfaceY: 0
    });

    const cable = normalizeAndPlace(scenes.cable, {
      x: 1.18,
      z: -0.75,
      targetMaxDim: 1.35,
      surfaceY: 0
    });

    const pen = normalizeAndPlace(scenes.pen, {
      x: -0.82,
      z: -0.82,
      rotY: 0.48,
      targetMaxDim: 0.68,
      surfaceY: 0
    });

    const glasses = normalizeAndPlace(scenes.glasses, {
      x: -1.32,
      z: 1.18,
      rotY: 0.42,
      targetMaxDim: 0.68,
      surfaceY: 0
    });

    const headphones = normalizeAndPlace(scenes.headphones, {
      x: -2.55,
      z: 1.12,
      rotY: 0.56,
      targetMaxDim: 0.92,
      surfaceY: 0
    });

    const stickyNotes = normalizeAndPlace(scenes.stickyNotes, {
      x: 1.38,
      z: 0.92,
      rotY: 0.18,
      targetMaxDim: 0.72,
      surfaceY: 0
    });

    return {
      desk,
      laptop,
      books,
      phone,
      lamp,
      memo,
      mug,
      plant,
      cable,
      pen,
      glasses,
      headphones,
      stickyNotes
    };
  }, [scenes]);

  const interactiveItems = useMemo(
    () => [
      { id: 'laptop', label: 'Projects', item: layout.laptop, lift: 0.075 },
      { id: 'books', label: 'Skills', item: layout.books, lift: 0.075 },
      { id: 'phone', label: 'Contact', item: layout.phone, lift: 0.075 },
      { id: 'lamp', label: 'Lighting Mood', item: layout.lamp, lift: 0.035 },
      { id: 'memo', label: 'About / Now', item: layout.memo, lift: 0.065 },
      { id: 'mug', label: focusRunning ? 'Pause Focus' : 'Start Focus (25m)', item: layout.mug, lift: 0.055 },
      { id: 'plant', label: 'Rustle Leaf', item: layout.plant, lift: 0.02 }
    ],
    [layout, focusRunning]
  );

  useEffect(() => {
    interactiveItems.forEach(({ id, item, lift }) => {
      const isActive = hovered === id && !activeSection;
      gsap.to(item.obj.position, {
        y: isActive ? item.baseY + (reducedMotion ? 0 : lift) : item.baseY,
        duration: reducedMotion ? 0 : 0.3,
        ease: isActive ? 'back.out(1.6)' : 'power2.out'
      });
      applyHoverGlow(item.obj, isActive, mood, reducedMotion);
    });
  }, [hovered, activeSection, mood, interactiveItems, reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const elapsed = state.clock.elapsedTime;

    // Gentle rising steam puffs over the coffee mug
    const steamSpeed = focusRunning ? 0.95 : 0.55;
    const steamOpacity = focusRunning ? 0.42 : 0.22;
    steamRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = i * 2.1;
      const cycle = (elapsed * steamSpeed + phase) % 3;
      mesh.position.y = 0.52 + cycle * (focusRunning ? 0.34 : 0.24);
      mesh.position.x = Math.sin(elapsed * 1.6 + phase) * 0.05;
      const s = (focusRunning ? 0.85 : 0.7) + cycle * 0.35;
      mesh.scale.setScalar(s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, steamOpacity * (1 - cycle / 3));
    });

    // Playful rustle impulse on the potted plant
    if (plantImpulse > 0.005) {
      setPlantImpulse((v) => Math.max(0, v - delta * 2.2));
    }
    const sway = Math.sin(elapsed * 1.15) * 0.012;
    const rustle = Math.sin(elapsed * 22) * 0.07 * plantImpulse;
    layout.plant.obj.rotation.z = sway + rustle;
  });

  const handleClick = (id: string) => {
    if (id === 'lamp') {
      onCycleMood();
    } else if (id === 'mug') {
      onToggleFocus();
    } else if (id === 'plant') {
      setPlantImpulse(1);
      onPlantRustle();
    } else {
      onSelectSection(id as DeskSection);
    }
  };

  const isNight = mood === 'night';
  const isSunset = mood === 'sunset';
  const lampSpotIntensity = isNight ? 18.0 : isSunset ? 10.5 : 1.0;

  return (
    <group name="desk-world">
      {/* Grounded desk with mat */}
      <primitive object={layout.desk.obj} />

      {/* Interactive hero GLB models */}
      {interactiveItems.map(({ id, label, item }) => (
        <primitive
          key={id}
          object={item.obj}
          onPointerOver={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            if (activeSection) return;
            setHovered(id);
            onHoverChange(id, label);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(null);
            onHoverChange(null, '');
            document.body.style.cursor = '';
          }}
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            handleClick(id);
          }}
        />
      ))}

      {/* Desk clutter GLB props */}
      <primitive object={layout.cable.obj} />
      <primitive object={layout.pen.obj} />
      <primitive object={layout.glasses.obj} />
      <primitive object={layout.headphones.obj} />
      <primitive object={layout.stickyNotes.obj} />

      {/* Rising steam puffs anchored above coffee mug */}
      <group position={[1.48, 0, -0.78]}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              steamRefs.current[i] = el;
            }}
            position={[(i - 1) * 0.04, 0.56 + i * 0.14, 0]}
          >
            <sphereGeometry args={[0.055, 12, 10]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.22} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Warm desk lamp spotlight */}
      <primitive object={spotTarget} />
      <spotLight
        color={isSunset ? '#ffc086' : '#ffcf87'}
        intensity={lampSpotIntensity}
        distance={10}
        angle={Math.PI / 3.1}
        penumbra={0.65}
        decay={1.3}
        position={[-1.9, 1.75, -0.72]}
        target={spotTarget}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Subtle screen bounce glow at dusk & night */}
      <pointLight
        color={isNight ? '#82aaff' : '#dce8ff'}
        intensity={isNight ? 2.6 : isSunset ? 1.2 : 0.35}
        distance={5.5}
        decay={2}
        position={[0.05, 0.9, 0.25]}
      />
    </group>
  );
}

Object.values(MODELS).forEach((url) => useGLTF.preload(url));

export function DeskDiorama(props: DeskDioramaProps) {
  return (
    <Suspense fallback={null}>
      <DeskGlbScene
        mood={props.mood}
        activeSection={props.activeSection}
        focusRunning={props.focusRunning}
        reducedMotion={props.reducedMotion}
        onHoverChange={props.onHoverChange}
        onSelectSection={props.onSelectSection}
        onCycleMood={props.onCycleMood}
        onToggleFocus={props.onToggleFocus}
        onPlantRustle={props.onPlantRustle}
      />
    </Suspense>
  );
}
