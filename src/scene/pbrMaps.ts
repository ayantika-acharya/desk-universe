import * as THREE from 'three';

function createCanvas(size = 512): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function seededRand(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Paired wood bump + roughness map so oak tabletop catches directional light
 * along grain fibers and plank seams like real varnished timber.
 */
export function createWoodPBRMaps(resolution = 512) {
  const bumpCanvas = createCanvas(resolution);
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, resolution, resolution);

  const roughCanvas = createCanvas(resolution);
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, resolution, resolution);

  const plankCount = 4;
  const plankH = resolution / plankCount;
  const rand = seededRand(101);

  for (let p = 0; p < plankCount; p += 1) {
    const y0 = p * plankH;
    // Slight plank-to-plank sheen variance
    const baseRough = Math.floor(155 + (rand() - 0.5) * 28);
    rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
    rCtx.fillRect(0, y0, resolution, plankH);

    // Fine wood grain pores
    for (let i = 0; i < 90; i += 1) {
      const y = y0 + (i / 90) * plankH;
      const depth = rand();
      const bVal = Math.floor(105 + depth * 55);
      const rVal = Math.floor(138 + depth * 64);

      bCtx.strokeStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.lineWidth = 1 + depth * 1.4;
      bCtx.beginPath();

      rCtx.strokeStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.lineWidth = 1 + depth * 1.4;
      rCtx.beginPath();

      for (let x = 0; x <= resolution; x += 24) {
        const wave =
          Math.sin(x * 0.018 + p * 1.7 + i * 0.28) * 3.2 +
          Math.sin(x * 0.052 + i) * 1.1;
        if (x === 0) {
          bCtx.moveTo(x, y + wave);
          rCtx.moveTo(x, y + wave);
        } else {
          bCtx.lineTo(x, y + wave);
          rCtx.lineTo(x, y + wave);
        }
      }
      bCtx.stroke();
      rCtx.stroke();
    }

    // Crisp recessed plank seam
    bCtx.fillStyle = '#282828';
    bCtx.fillRect(0, y0 + plankH - 2, resolution, 2);
    rCtx.fillStyle = '#eaeaea';
    rCtx.fillRect(0, y0 + plankH - 2, resolution, 2);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 1);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.5, 1);

  return { bumpMap, roughnessMap };
}

/**
 * Woven linen bump map for the desk mat.
 */
export function createLinenBumpMap(size = 256): THREE.CanvasTexture {
  const c = createCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#a8a8a8' : '#585858';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(200,200,200,0.45)' : 'rgba(60,60,60,0.35)';
    ctx.fillRect(x, 0, 1.5, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

/**
 * Fine micro-grain bump map for brushed aluminum, terracotta, cork, or cloth covers.
 */
export function createMicroGrainMap(
  seed = 77,
  streaks = false,
  size = 256
): THREE.CanvasTexture {
  const c = createCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(seed);

  if (streaks) {
    // Anisotropic brushed metal streaks
    for (let y = 0; y < size; y += 1) {
      const v = Math.floor(110 + rand() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else {
    for (let i = 0; i < 4200; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.6 + rand() * 1.4;
      const v = Math.floor(92 + rand() * 78);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, r, r);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Horizontal stacked paper page edges texture for realistic book blocks.
 */
export function createPagesEdgeMap(size = 256): THREE.CanvasTexture {
  const c = createCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe5d2';
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(303);

  for (let y = 0; y < size; y += 2) {
    const shade = Math.floor(210 + rand() * 34);
    ctx.fillStyle = `rgb(${shade}, ${shade - 10}, ${shade - 26})`;
    ctx.fillRect(0, y, size, 1.2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Subtle cork coaster color + bump texture.
 */
export function createCorkTexture(size = 256): THREE.CanvasTexture {
  const c = createCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a87d54';
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(505);

  for (let i = 0; i < 650; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 6;
    const h = 1.5 + rand() * 3.5;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(130, 88, 52, 0.36)' : 'rgba(204, 162, 118, 0.32)';
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
