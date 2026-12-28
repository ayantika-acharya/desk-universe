import * as THREE from 'three';
import type { ContactItem, Mood, ProjectItem } from '../types/profile';

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c49668';
  ctx.fillRect(0, 0, width, height);

  const plankCount = 4;
  const plankHeight = height / plankCount;
  for (let p = 0; p < plankCount; p += 1) {
    const y0 = p * plankHeight;
    const toneShift = (p % 2 === 0 ? 1 : -1) * 6;
    ctx.fillStyle = `rgb(${196 + toneShift}, ${148 + toneShift}, ${102 + toneShift})`;
    ctx.fillRect(0, y0, width, plankHeight);

    for (let i = 0; i < 42; i += 1) {
      const y = y0 + (i / 42) * plankHeight;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(110, 68, 34, 0.14)' : 'rgba(232, 198, 158, 0.12)';
      ctx.lineWidth = i % 5 === 0 ? 2.2 : 1.1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 24) {
        const wave =
          Math.sin(x * 0.018 + p * 1.7 + i * 0.32) * 3.5 +
          Math.sin(x * 0.045 + i) * 1.2;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(84, 52, 24, 0.16)';
    ctx.fillRect(0, y0 + plankHeight - 1.5, width, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1);
  texture.anisotropy = 4;
  return texture;
}

export function createDeskMatTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e7dcc9';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(120, 96, 68, 0.05)' : 'rgba(255, 250, 240, 0.06)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(120, 96, 68, 0.035)' : 'rgba(255, 250, 240, 0.04)';
    ctx.fillRect(x, 0, 1.5, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 2);
  return texture;
}

export function createBookSpineTexture(
  label: string,
  bgHex: string,
  textHex = '#f8f2e7'
): THREE.CanvasTexture {
  const canvas = createCanvas(512, 128);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(255, 244, 224, 0.28)';
  ctx.fillRect(36, 0, 10, 128);
  ctx.fillRect(466, 0, 10, 128);

  ctx.fillStyle = textHex;
  ctx.font = '600 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createNoteTexture(name = 'Ayantika'): THREE.CanvasTexture {
  const canvas = createCanvas(256, 320);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcf6e8';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = 'rgba(205, 118, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(42, 320);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(92, 122, 158, 0.24)';
  ctx.lineWidth = 1.5;
  for (let y = 56; y < 300; y += 26) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(240, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#3c3024';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText('Now / Notes', 52, 46);
  ctx.fillStyle = 'rgba(68, 52, 38, 0.48)';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText(`— ${name.split(' ')[0]}`, 52, 74);

  ctx.fillStyle = 'rgba(68, 52, 38, 0.34)';
  ctx.fillRect(52, 102, 124, 5);
  ctx.fillRect(52, 128, 102, 5);
  ctx.fillRect(52, 154, 148, 5);
  ctx.fillRect(52, 180, 84, 5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createCeramicTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f5ede0';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i += 1) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 0.7 + rand() * 1.6;
    ctx.fillStyle =
      rand() > 0.4 ? 'rgba(130, 94, 64, 0.28)' : 'rgba(92, 66, 44, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPosterTexture(mood: Mood): THREE.CanvasTexture {
  const canvas = createCanvas(256, 320);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = mood === 'day' ? '#fbf5ea' : '#262d42';
  ctx.fillRect(0, 0, 256, 320);

  // Soft minimal Bauhaus sun & arch print
  ctx.fillStyle = mood === 'sunset' ? '#f39c6b' : mood === 'night' ? '#f0b25a' : '#c26d51';
  ctx.beginPath();
  ctx.arc(128, 120, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = mood === 'day' ? '#3d5a80' : '#4a6491';
  roundRect(ctx, 56, 170, 144, 110, 14);
  ctx.fill();

  ctx.fillStyle = mood === 'day' ? '#2a2018' : '#f6eee1';
  ctx.globalAlpha = 0.7;
  ctx.font = '600 14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MAKE GOOD THINGS', 128, 304);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createLaptopScreenController() {
  const canvas = createCanvas(640, 400);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = ({
    mood = 'day' as Mood,
    projects = [] as ProjectItem[],
    name = 'Ayantika Acharya',
    tick = 0
  }) => {
    const ctx = canvas.getContext('2d')!;
    const isDark = mood !== 'day';
    const bg = mood === 'sunset' ? '#281d2c' : isDark ? '#152036' : '#fbf4e8';
    const bar = mood === 'sunset' ? '#36253b' : isDark ? '#1c2a44' : '#efe3ce';
    const card = mood === 'sunset' ? '#3d2a42' : isDark ? '#21314f' : '#ffffff';
    const ink = isDark ? '#f6efe2' : '#2c221a';
    const muted = mood === 'sunset' ? '#d8b5b0' : isDark ? '#a7b8d4' : '#736050';
    const accent = mood === 'sunset' ? '#f39c6b' : isDark ? '#f0b25a' : '#355278';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 400);

    // Top window bar
    ctx.fillStyle = bar;
    ctx.fillRect(0, 0, 640, 42);
    ['#e07a5f', '#f2cc8f', '#81b29a'].forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(24 + idx * 18, 21, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = muted;
    ctx.font = '500 13px ui-monospace, monospace';
    ctx.fillText('desk-universe / projects', 92, 26);

    // Subtle blinking terminal line in top right
    const showCursor = tick % 2 === 0;
    ctx.fillStyle = accent;
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`npm run dev${showCursor ? ' _' : '  '}`, 616, 26);
    ctx.textAlign = 'left';

    // Greeting header
    ctx.fillStyle = ink;
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('Selected Work', 34, 92);
    ctx.fillStyle = muted;
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillText(`${name} — click laptop to open`, 34, 118);

    // Up to 3 mini project cards
    const shown = projects.slice(0, 3);
    const list = shown.length
      ? shown
      : [
          { title: 'Project One', category: 'Web App' },
          { title: 'Project Two', category: 'Creative' },
          { title: 'Project Three', category: 'Design' }
        ];

    list.forEach((proj, idx) => {
      const x = 34 + idx * 194;
      const y = 148;
      const w = 180;
      const h = 210;

      ctx.fillStyle = card;
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.globalAlpha = idx === 0 ? 0.92 : idx === 1 ? 0.72 : 0.52;
      roundRect(ctx, x + 14, y + 14, w - 28, 72, 10);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = ink;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText((proj.title || 'Project').slice(0, 17), x + 14, y + 116);

      ctx.fillStyle = muted;
      ctx.font = '500 12px ui-monospace, monospace';
      ctx.fillText((proj.category || 'Demo').slice(0, 15), x + 14, y + 140);

      // Animated subtle activity bar
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.25;
      roundRect(ctx, x + 14, y + 166, w - 28, 6, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
      const pulseW = 36 + ((idx * 29 + tick * 14) % 80);
      roundRect(ctx, x + 14, y + 166, Math.min(pulseW, w - 28), 6, 3);
      ctx.fill();
    });

    texture.needsUpdate = true;
  };

  draw({});
  return { texture, draw };
}

export function createPhoneScreenController() {
  const canvas = createCanvas(256, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = ({
    mood = 'day' as Mood,
    contact = [] as ContactItem[]
  }) => {
    const ctx = canvas.getContext('2d')!;
    const isDark = mood !== 'day';
    const bg = mood === 'sunset' ? '#2c1f30' : isDark ? '#16233a' : '#faf3e6';
    const card = mood === 'sunset' ? '#3f2c44' : isDark ? '#243554' : '#ffffff';
    const ink = isDark ? '#f6efe2' : '#2c221a';
    const accent = mood === 'sunset' ? '#f39c6b' : isDark ? '#f0b25a' : '#355278';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = '#1b1d22';
    roundRect(ctx, 88, 16, 80, 18, 9);
    ctx.fill();

    // Live local time
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '600 48px system-ui, sans-serif';
    ctx.fillText(timeStr, 128, 110);

    ctx.fillStyle = accent;
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillText('SAY HELLO', 128, 144);

    const rows = contact.length
      ? contact.slice(0, 4)
      : [
          { label: 'Email' },
          { label: 'GitHub' },
          { label: 'LinkedIn' },
          { label: 'Resume' }
        ];

    ctx.textAlign = 'left';
    rows.forEach((item, idx) => {
      const y = 186 + idx * 68;
      ctx.fillStyle = card;
      roundRect(ctx, 26, y, 204, 52, 14);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(54, y + 26, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ink;
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillText((item.label || 'Link').slice(0, 14), 78, y + 32);
    });

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.35;
    roundRect(ctx, 84, 486, 88, 6, 3);
    ctx.fill();
    ctx.globalAlpha = 1;

    texture.needsUpdate = true;
  };

  draw({});
  return { texture, draw };
}
