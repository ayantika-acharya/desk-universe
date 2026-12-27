import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { buildDeskWorld } from './deskObjects.js';

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

const CAMERA_PRESETS = {
  overview: {
    pos: { x: 0.35, y: 4.15, z: 7.45 },
    target: { x: 0.0, y: 0.45, z: 0.05 }
  },
  laptop: {
    pos: { x: 0.55, y: 1.55, z: 2.95 },
    target: { x: 0.35, y: 0.68, z: -0.15 }
  },
  books: {
    pos: { x: -1.4, y: 1.65, z: 2.75 },
    target: { x: -1.75, y: 0.42, z: 0.35 }
  },
  phone: {
    pos: { x: 1.95, y: 1.25, z: 2.55 },
    target: { x: 2.25, y: 0.48, z: 0.45 }
  }
};

export function createDeskScene({
  canvas,
  onHoverChange,
  onSelectObject,
  onToggleTheme,
  reducedMotion = false
}) {
  const scene = new THREE.Scene();
  const fogColorDay = new THREE.Color('#f6efe2');
  const fogColorNight = new THREE.Color('#131c2e');
  scene.background = fogColorDay.clone();
  scene.fog = new THREE.Fog(fogColorDay.clone(), 12, 26);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(
    CAMERA_PRESETS.overview.pos.x,
    CAMERA_PRESETS.overview.pos.y,
    CAMERA_PRESETS.overview.pos.z
  );

  // Lighting rig
  const hemiLight = new THREE.HemisphereLight(0xfff8ec, 0xcab092, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 1.55);
  sunLight.position.set(5.5, 8.5, 5.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 24;
  const d = 5.5;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x9fb8de, 0.45);
  rimLight.position.set(-5.5, 4.2, -4.5);
  scene.add(rimLight);

  // Build desk & props
  const world = buildDeskWorld();
  scene.add(world.root);

  const lookTarget = new THREE.Vector3(
    CAMERA_PRESETS.overview.target.x,
    CAMERA_PRESETS.overview.target.y,
    CAMERA_PRESETS.overview.target.z
  );
  const baseCamPos = { ...CAMERA_PRESETS.overview.pos };
  const pointer = new THREE.Vector2(0, 0);
  const smoothPointer = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(10, 10);

  let isPointerInside = false;
  let hoveredId = null;
  let focusedId = null;
  let isNight = false;
  let currentProfile = null;
  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function getResponsivePreset(key) {
    const base = CAMERA_PRESETS[key] || CAMERA_PRESETS.overview;
    const aspect = camera.aspect;
    const isNarrow = aspect < 0.95;
    if (key === 'overview' && isNarrow) {
      return {
        pos: { x: 0.25, y: 5.2, z: 10.6 },
        target: { x: 0, y: 0.35, z: 0.1 }
      };
    }
    if (key !== 'overview' && isNarrow) {
      return {
        pos: { x: base.pos.x - 0.15, y: base.pos.y + 0.65, z: base.pos.z + 1.3 },
        target: { x: base.target.x - 0.22, y: base.target.y - 0.2, z: base.target.z }
      };
    }
    return base;
  }

  function resize() {
    if (disposed) return;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();

    if (!focusedId) {
      const preset = getResponsivePreset('overview');
      baseCamPos.x = preset.pos.x;
      baseCamPos.y = preset.pos.y;
      baseCamPos.z = preset.pos.z;
      lookTarget.set(preset.target.x, preset.target.y, preset.target.z);
    }
  }

  function setHover(nextId) {
    if (hoveredId === nextId) return;
    if (hoveredId && world.interactables[hoveredId]) {
      const prev = world.interactables[hoveredId];
      gsap.to(prev.group.position, {
        y: prev.group.userData.baseY,
        duration: reducedMotion ? 0 : 0.32,
        ease: 'power2.out'
      });
      gsap.to(prev.glowMat, {
        opacity: 0,
        duration: reducedMotion ? 0 : 0.28,
        ease: 'power2.out'
      });
    }

    hoveredId = nextId;
    if (hoveredId && world.interactables[hoveredId]) {
      const next = world.interactables[hoveredId];
      const lift = hoveredId === 'lamp' ? 0.04 : 0.095;
      gsap.to(next.group.position, {
        y: next.group.userData.baseY + (reducedMotion ? 0 : lift),
        duration: reducedMotion ? 0 : 0.34,
        ease: 'back.out(1.6)'
      });
      gsap.to(next.glowMat, {
        opacity: isNight ? 0.42 : 0.28,
        duration: reducedMotion ? 0 : 0.26,
        ease: 'power2.out'
      });
      onHoverChange?.(hoveredId, next.label);
    } else {
      onHoverChange?.(null, '');
    }
  }

  function updateRaycast() {
    if (!isPointerInside || focusedId) {
      setHover(null);
      return;
    }
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(world.interactiveGroups, true);
    const id = hits.length > 0 ? hits[0].object.userData.interactiveId : null;
    setHover(id || null);
  }

  function focusObject(id) {
    if (id === 'lamp') {
      onToggleTheme?.();
      return;
    }
    if (!id || !CAMERA_PRESETS[id]) {
      resetView();
      return;
    }

    focusedId = id;
    setHover(null);
    const preset = getResponsivePreset(id);
    const duration = reducedMotion ? 0 : 0.95;

    gsap.killTweensOf(baseCamPos);
    gsap.killTweensOf(lookTarget);

    gsap.to(baseCamPos, {
      x: preset.pos.x,
      y: preset.pos.y,
      z: preset.pos.z,
      duration,
      ease: 'power3.inOut'
    });
    gsap.to(lookTarget, {
      x: preset.target.x,
      y: preset.target.y,
      z: preset.target.z,
      duration,
      ease: 'power3.inOut'
    });
  }

  function resetView() {
    focusedId = null;
    const preset = getResponsivePreset('overview');
    const duration = reducedMotion ? 0 : 0.85;

    gsap.killTweensOf(baseCamPos);
    gsap.killTweensOf(lookTarget);

    gsap.to(baseCamPos, {
      x: preset.pos.x,
      y: preset.pos.y,
      z: preset.pos.z,
      duration,
      ease: 'power3.inOut'
    });
    gsap.to(lookTarget, {
      x: preset.target.x,
      y: preset.target.y,
      z: preset.target.z,
      duration,
      ease: 'power3.inOut'
    });
  }

  function setTheme(nextIsNight) {
    isNight = Boolean(nextIsNight);
    const duration = reducedMotion ? 0 : 0.75;

    const targetBg = isNight ? fogColorNight : fogColorDay;
    gsap.to(scene.background, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration
    });
    gsap.to(scene.fog.color, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration
    });

    gsap.to(hemiLight, {
      intensity: isNight ? 0.34 : 0.95,
      duration
    });
    gsap.to(sunLight, {
      intensity: isNight ? 0.42 : 1.55,
      duration
    });
    gsap.to(rimLight, {
      intensity: isNight ? 0.85 : 0.45,
      duration
    });
    gsap.to(world.lamp.spotLight, {
      intensity: isNight ? 18.0 : 0.9,
      duration
    });
    gsap.to(world.lamp.bulbMat, {
      emissiveIntensity: isNight ? 2.4 : 0.45,
      duration
    });
    gsap.to(world.lamp.coneMat, {
      opacity: isNight ? 0.14 : 0,
      duration
    });
    gsap.to(world.interactables.laptop.screenMat, {
      emissiveIntensity: isNight ? 0.72 : 0.32,
      duration
    });
    gsap.to(world.interactables.phone.screenMat, {
      emissiveIntensity: isNight ? 0.76 : 0.34,
      duration
    });

    updateScreenTextures();
  }

  function updateScreenTextures() {
    world.laptopScreen.draw({
      isNight,
      projects: currentProfile?.projects || [],
      name: currentProfile?.profile?.name || 'Your Name'
    });
    world.phoneScreen.draw({
      isNight,
      contact: currentProfile?.contact || []
    });
  }

  function setProfileData(profile) {
    currentProfile = profile;
    updateScreenTextures();
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    isPointerInside = true;
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointer.set(x, y);
    pointerNdc.set(x, y);
    updateRaycast();
  }

  function onPointerLeave() {
    isPointerInside = false;
    pointer.set(0, 0);
    setHover(null);
  }

  function onCanvasClick(e) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(world.interactiveGroups, true);
    if (!hits.length) return;

    const id = hits[0].object.userData.interactiveId;
    if (id === 'lamp') {
      onToggleTheme?.();
    } else if (id) {
      onSelectObject?.(id);
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('click', onCanvasClick);
  window.addEventListener('resize', resize);

  resize();

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    // Gentle cursor-following parallax (bounded, never runaway)
    const targetPx = reducedMotion || focusedId ? 0 : pointer.x;
    const targetPy = reducedMotion || focusedId ? 0 : pointer.y;
    smoothPointer.x += (targetPx - smoothPointer.x) * 0.06;
    smoothPointer.y += (targetPy - smoothPointer.y) * 0.06;

    const parallaxX = smoothPointer.x * 0.52;
    const parallaxY = smoothPointer.y * 0.24;

    camera.position.set(
      baseCamPos.x + parallaxX,
      baseCamPos.y + parallaxY,
      baseCamPos.z
    );
    camera.lookAt(lookTarget);

    // Subtle cosy ambient life (skipped under reduced motion)
    if (!reducedMotion) {
      world.mug.steamPuffs.forEach(({ mesh, phase }) => {
        const cycle = (elapsed * 0.55 + phase) % 3;
        mesh.position.y = 0.48 + cycle * 0.24;
        mesh.position.x = Math.sin(elapsed * 1.4 + phase) * 0.05;
        const s = 0.7 + cycle * 0.35;
        mesh.scale.setScalar(s);
        mesh.material.opacity = Math.max(0, 0.24 * (1 - cycle / 3));
      });

      world.plant.leaves.forEach((pivot, idx) => {
        pivot.rotation.z = Math.sin(elapsed * 1.1 + idx * 0.9) * 0.035;
      });
    }

    renderer.render(scene, camera);
  }

  animate();

  function dispose() {
    disposed = true;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('click', onCanvasClick);
    window.removeEventListener('resize', resize);

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          m.dispose();
        });
      }
    });
    envTexture.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return {
    focusObject,
    resetView,
    setTheme,
    setProfileData,
    dispose
  };
}
