import * as THREE from 'three';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createWoodTexture() {
  const width = 512;
  const height = 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c49668';
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal oak planks
  const plankCount = 4;
  const plankHeight = height / plankCount;
  for (let p = 0; p < plankCount; p += 1) {
    const y0 = p * plankHeight;
    const toneShift = (p % 2 === 0 ? 1 : -1) * 6;
    ctx.fillStyle = `rgb(${196 + toneShift}, ${148 + toneShift}, ${102 + toneShift})`;
    ctx.fillRect(0, y0, width, plankHeight);

    // Wood grain waves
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

    // Soft plank seam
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

export function createDeskMatTexture() {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e7dcc9';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven linen grain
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

export function createBookSpineTexture(label, bgHex, textHex = '#f8f2e7') {
  const canvas = createCanvas(512, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  // Decorative bands near edges
  ctx.fillStyle = 'rgba(255, 244, 224, 0.28)';
  ctx.fillRect(36, 0, 10, 128);
  ctx.fillRect(466, 0, 10, 128);

  ctx.fillStyle = textHex;
  ctx.font = '600 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createNoteTexture() {
  const canvas = createCanvas(256, 320);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcf6e8';
  ctx.fillRect(0, 0, 256, 320);

  // Margin line
  ctx.strokeStyle = 'rgba(205, 118, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(42, 320);
  ctx.stroke();

  // Horizontal ruled lines
  ctx.strokeStyle = 'rgba(92, 122, 158, 0.26)';
  ctx.lineWidth = 1.5;
  for (let y = 52; y < 300; y += 26) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(240, y);
    ctx.stroke();
  }

  // Little doodle lines (placeholder notes)
  ctx.fillStyle = 'rgba(68, 52, 38, 0.55)';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Ideas', 54, 46);
  ctx.fillStyle = 'rgba(68, 52, 38, 0.35)';
  ctx.fillRect(54, 68, 124, 5);
  ctx.fillRect(54, 94, 92, 5);
  ctx.fillRect(54, 120, 146, 5);
  ctx.fillRect(54, 146, 76, 5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createCeramicTexture() {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f5ede0';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle artisanal stoneware speckles
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i += 1) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 0.7 + rand() * 1.6;
    ctx.fillStyle = rand() > 0.4 ? 'rgba(130, 94, 64, 0.28)' : 'rgba(92, 66, 44, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createLaptopScreenTexture() {
  const canvas = createCanvas(640, 400);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = ({ isNight = false, projects = [], name = 'Your Name' } = {}) => {
    const ctx = canvas.getContext('2d');
    const bg = isNight ? '#152036' : '#fbf4e8';
    const card = isNight ? '#21314f' : '#ffffff';
    const ink = isNight ? '#f6efe2' : '#2c221a';
    const muted = isNight ? '#a7b8d4' : '#736050';
    const accent = isNight ? '#f0b25a' : '#3d5a80';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 400);

    // Top window bar
    ctx.fillStyle = isNight ? '#1c2a44' : '#efe3ce';
    ctx.fillRect(0, 0, 640, 42);
    ['#e07a5f', '#f2cc8f', '#81b29a'].forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(24 + idx * 18, 21, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = muted;
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillText('projects / portfolio', 92, 26);

    // Greeting header
    ctx.fillStyle = ink;
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText(`Selected Work`, 36, 94);
    ctx.fillStyle = muted;
    ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${name} — click laptop to open`, 36, 120);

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
      const x = 36 + idx * 194;
      const y = 152;
      const w = 178;
      const h = 196;

      ctx.fillStyle = card;
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();

      // Card accent strip
      ctx.fillStyle = accent;
      ctx.globalAlpha = idx === 0 ? 0.92 : idx === 1 ? 0.72 : 0.55;
      roundRect(ctx, x + 14, y + 14, w - 28, 72, 10);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = ink;
      ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
      const title = (proj.title || 'Project').slice(0, 16);
      ctx.fillText(title, x + 14, y + 118);

      ctx.fillStyle = muted;
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillText((proj.category || 'Demo').slice(0, 14), x + 14, y + 142);

      // Faux progress bar line
      ctx.fillStyle = accent;
      ctx.fillRect(x + 14, y + 164, 54, 4);
    });

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createPhoneScreenTexture() {
  const canvas = createCanvas(256, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = ({ isNight = false, contact = [] } = {}) => {
    const ctx = canvas.getContext('2d');
    const bg = isNight ? '#16233a' : '#faf3e6';
    const card = isNight ? '#243554' : '#ffffff';
    const ink = isNight ? '#f6efe2' : '#2c221a';
    const accent = isNight ? '#f0b25a' : '#3d5a80';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    // Status notch pill
    ctx.fillStyle = '#1b1d22';
    roundRect(ctx, 88, 16, 80, 18, 9);
    ctx.fill();

    // Time
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = '600 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(isNight ? '21:40' : '10:24', 128, 108);

    ctx.fillStyle = accent;
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('SAY HELLO', 128, 142);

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
      ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(item.label || 'Link', 78, y + 32);
    });

    // Bottom home bar
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.35;
    roundRect(ctx, 84, 486, 88, 6, 3);
    ctx.fill();
    ctx.globalAlpha = 1;

    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

function roundRect(ctx, x, y, w, h, r) {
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
