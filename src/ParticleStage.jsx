import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const pointer = new THREE.Vector2(999, 999);
const ARTWORK_SCALE = 0.82;
const SQUARE_HALF = 300;

function curveNoise(seed, t) {
  return Math.sin(t * 0.017 + seed) * 0.5 + Math.sin(t * 0.031 + seed * 1.7) * 0.28;
}

function mountainHeight(x, seed) {
  return (
    Math.sin(x * 0.014 + seed) * 32 +
    Math.sin(x * 0.031 + seed * 1.3) * 17 +
    Math.sin(x * 0.006 + seed * 2.1) * 48
  );
}

function pickColor(palette, index, brightness = 1) {
  const color = palette[index % palette.length].clone();
  color.multiplyScalar(brightness * (0.78 + Math.random() * 0.55));
  return color;
}

function setParticle(positions, colors, sizes, ix, i, x, y, z, color, size = 2.4) {
  positions[ix] = x;
  positions[ix + 1] = y;
  positions[ix + 2] = z;
  colors[ix] = color.r;
  colors[ix + 1] = color.g;
  colors[ix + 2] = color.b;
  sizes[i] = size;
}

function pixelOffset(imageData, x, y) {
  const px = THREE.MathUtils.clamp(Math.round(x), 0, imageData.width - 1);
  const py = THREE.MathUtils.clamp(Math.round(y), 0, imageData.height - 1);
  return (py * imageData.width + px) * 4;
}

function pixelMeta(imageData, x, y) {
  const data = imageData.data;
  const offset = pixelOffset(imageData, x, y);
  const r = data[offset] / 255;
  const g = data[offset + 1] / 255;
  const b = data[offset + 2] / 255;
  const a = data[offset + 3] / 255;
  const lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max - min;

  const rightOffset = pixelOffset(imageData, x + 1, y);
  const downOffset = pixelOffset(imageData, x, y + 1);
  const rightLum = data[rightOffset] / 255 * 0.2126 + data[rightOffset + 1] / 255 * 0.7152 + data[rightOffset + 2] / 255 * 0.0722;
  const downLum = data[downOffset] / 255 * 0.2126 + data[downOffset + 1] / 255 * 0.7152 + data[downOffset + 2] / 255 * 0.0722;
  const edge = THREE.MathUtils.clamp(Math.abs(lum - rightLum) + Math.abs(lum - downLum), 0, 1);

  return { r, g, b, a, lum, saturation, edge };
}

function sampleImageParticle(imageData) {
  let sx = 0;
  let sy = 0;
  let meta = null;

  for (let attempt = 0; attempt < 32; attempt += 1) {
    sx = Math.random() * (imageData.width - 1);
    sy = Math.random() * (imageData.height - 1);
    meta = pixelMeta(imageData, sx, sy);
    const score = 0.05 + meta.lum * 0.22 + meta.saturation * 0.36 + meta.edge * 2.8;
    if (meta.a > 0.2 && Math.random() < score) break;
  }

  const u = sx / (imageData.width - 1);
  const v = sy / (imageData.height - 1);
  const x = (u - 0.5) * 570;
  const y = (0.5 - v) * 570;
  const depthBand = meta.edge > 0.18 ? 250 : meta.lum > 0.68 ? 210 : meta.saturation > 0.25 ? 110 : -80;
  const z = depthBand + meta.edge * 185 + meta.lum * 80 + (Math.random() - 0.5) * 36;
  const color = new THREE.Color(meta.r, meta.g, meta.b);
  color.multiplyScalar(0.72 + meta.edge * 1.8 + meta.lum * 0.62);
  const size = 1.35 + meta.edge * 3.1 + meta.lum * 1.15 + Math.random() * 0.8;

  return { x, y, z, color, size };
}

function makeLandscapeParticle(i, count, palette) {
  const region = i / count;
  let x = (Math.random() - 0.5) * SQUARE_HALF * 1.9;
  let y = 0;
  let z = 0;
  let color = pickColor(palette, 0);
  let size = 2.2;

  if (region < 0.16) {
    x = (Math.random() - 0.5) * 520;
    y = 92 + Math.random() * 156;
    z = -150 + Math.random() * 42;
    color = pickColor(palette, Math.random() < 0.72 ? 0 : 4, 0.78);
    size = 1.4 + Math.random() * 1.4;
  } else if (region < 0.52) {
    const peaks = [
      [-190, 118, 150, 2.2, 260],
      [-62, 92, 118, 1.5, 230],
      [90, 112, 130, 1.4, 245],
      [205, 88, 110, 1.0, 210],
      [-255, 64, 88, 2.8, 170],
    ];
    const peak = peaks[Math.floor(Math.random() * peaks.length)];
    const px = peak[0] + (Math.random() - 0.5) * peak[2] * 1.25;
    const dx = Math.abs((px - peak[0]) / peak[2]);
    const ridge = Math.max(0, 1 - dx) ** 1.55;
    const terrace = Math.floor(Math.random() * 8) * 9;
    x = px;
    y = -145 + ridge * peak[1] + mountainHeight(px, peak[3]) * 0.34 - terrace + Math.random() * 16;
    z = 36 + ridge * peak[4] + Math.random() * 72;
    color = pickColor(palette, Math.random() < 0.58 ? 2 : Math.random() < 0.84 ? 3 : 0, 1.16);
    size = 1.8 + ridge * 1.8 + Math.random() * 1.1;
  } else if (region < 0.72) {
    const line = Math.floor(Math.random() * 18);
    x = (Math.random() - 0.5) * 545;
    y = -110 + line * 8 + Math.sin(x * 0.022 + line) * 10 + (Math.random() - 0.5) * 6;
    z = -12 + line * 14 + Math.sin(x * 0.011) * 14;
    color = pickColor(palette, Math.random() < 0.6 ? 0 : 2, 1.02);
    size = 1.3 + Math.random() * 1.4;
  } else if (region < 0.84) {
    const band = Math.floor(Math.random() * 7);
    x = -260 + Math.random() * 520;
    y = 30 + band * 18 + Math.sin(x * 0.02 + band) * 8;
    z = 108 + band * 20;
    color = pickColor(palette, Math.random() < 0.62 ? 4 : 0, 1.18);
    size = 1.2 + Math.random() * 1.5;
  } else if (region < 0.93) {
    const frameSide = Math.floor(Math.random() * 4);
    if (frameSide < 2) {
      y = frameSide === 0 ? 268 : -268;
      x = (Math.random() - 0.5) * 560;
    } else {
      x = frameSide === 2 ? -280 : 280;
      y = (Math.random() - 0.5) * 536;
    }
    z = 160 + Math.random() * 36;
    color = pickColor(palette, 0, 1.35);
    size = 1.4 + Math.random() * 1.2;
  } else {
    const house = Math.random() < 0.5 ? [-35, -38] : [135, -92];
    x = house[0] + (Math.random() - 0.5) * 56;
    y = house[1] + (Math.random() - 0.5) * 28;
    z = 220 + Math.random() * 65;
    color = pickColor(palette, Math.random() < 0.68 ? 0 : 4, 1.1);
    size = 1.1 + Math.random() * 1.2;
  }

  return { x, y, z, color, size };
}

function makeStarryParticle(i, count, palette) {
  const region = i / count;
  let x = 0;
  let y = 0;
  let z = 0;
  let color = pickColor(palette, 2);
  let size = 2.1;

  const swirls = [
    [6, 58, 116, 0],
    [168, 138, 52, 1.1],
    [-170, 142, 42, 2.4],
    [70, 162, 34, 3.2],
    [-46, -18, 52, 4.1],
  ];

  if (region < 0.5) {
    const swirl = swirls[Math.floor(Math.random() * swirls.length)];
    const radius = Math.random() * swirl[2];
    const angle = radius * 0.065 + Math.random() * Math.PI * 2 + swirl[3];
    x = swirl[0] + Math.cos(angle) * radius * 1.25 + (Math.random() - 0.5) * 7;
    y = swirl[1] + Math.sin(angle) * radius * 0.72 + (Math.random() - 0.5) * 7;
    z = -70 + radius * 0.7 + Math.sin(angle) * 38;
    color = pickColor(palette, Math.random() < 0.42 ? 0 : Math.random() < 0.78 ? 1 : 4, 1.18);
    size = 1.5 + Math.random() * 2.1;
  } else if (region < 0.66) {
    const stars = [[176, 128, 40], [-172, 126, 25], [72, 154, 22], [-50, 78, 20], [0, 136, 18], [-108, 38, 15]];
    const star = stars[Math.floor(Math.random() * stars.length)];
    const r = Math.sqrt(Math.random()) * star[2];
    const a = Math.random() * Math.PI * 2;
    x = star[0] + Math.cos(a) * r;
    y = star[1] + Math.sin(a) * r;
    z = 108 + (1 - r / star[2]) * 120;
    color = pickColor(palette, Math.random() < 0.86 ? 0 : 3, 1.42);
    size = 1.9 + Math.random() * 2.5;
  } else if (region < 0.8) {
    y = -210 + Math.random() * 182;
    const heightRatio = (y + 210) / 182;
    const width = 24 + heightRatio * 58;
    x = -205 + (Math.random() - 0.5) * width + Math.sin(y * 0.06) * 10;
    z = 185 + heightRatio * 130;
    color = pickColor(palette, 2, 0.46);
    size = 1.8 + Math.random() * 2.1;
  } else if (region < 0.92) {
    const row = Math.floor(Math.random() * 8);
    x = -110 + Math.random() * 330;
    y = -206 + row * 16 + Math.sin(x * 0.035) * 8;
    z = 42 + row * 24;
    color = pickColor(palette, Math.random() < 0.62 ? 1 : 0, 0.82);
    size = 1.3 + Math.random() * 1.6;
  } else {
    const frameSide = Math.floor(Math.random() * 4);
    x = frameSide < 2 ? (Math.random() - 0.5) * 560 : frameSide === 2 ? -280 : 280;
    y = frameSide < 2 ? frameSide === 0 ? 268 : -268 : (Math.random() - 0.5) * 536;
    z = 150 + Math.random() * 40;
    color = pickColor(palette, Math.random() < 0.75 ? 0 : 4, 1.12);
    size = 1.2 + Math.random() * 1.2;
  }

  return { x, y, z, color, size };
}

function makeSunriseParticle(i, count, palette) {
  const region = i / count;
  let x = (Math.random() - 0.5) * 540;
  let y = 0;
  let z = 0;
  let color = pickColor(palette, 2);
  let size = 2;

  if (region < 0.19) {
    y = 70 + Math.random() * 150;
    z = -135 + Math.random() * 52;
    color = pickColor(palette, Math.random() < 0.5 ? 3 : 4, 0.74);
    size = 1.4 + Math.random() * 1.5;
  } else if (region < 0.33) {
    const r = Math.sqrt(Math.random()) * 31;
    const a = Math.random() * Math.PI * 2;
    x = 72 + Math.cos(a) * r;
    y = 60 + Math.sin(a) * r;
    z = 170 + (1 - r / 31) * 120;
    color = pickColor(palette, 0, 1.48);
    size = 2.1 + Math.random() * 2.7;
  } else if (region < 0.68) {
    const line = Math.floor(Math.random() * 22);
    x = (Math.random() - 0.5) * 540;
    y = 18 - line * 10 + Math.sin(x * 0.026 + line) * (4 + line * 0.3);
    z = 0 + line * 15 + Math.sin(x * 0.012) * 20;
    color = pickColor(palette, Math.random() < 0.58 ? 2 : Math.random() < 0.82 ? 4 : 1, 1.02);
    size = 1.3 + Math.random() * 1.5;
  } else if (region < 0.82) {
    const refl = Math.random();
    x = 72 + (Math.random() - 0.5) * (34 + refl * 105);
    y = 26 - refl * 212 + Math.sin(refl * 30) * 8;
    z = 146 + refl * 105;
    color = pickColor(palette, Math.random() < 0.82 ? 0 : 1, 1.3);
    size = 1.5 + Math.random() * 1.9;
  } else if (region < 0.93) {
    const boat = Math.random() < 0.65 ? [0, -160, 84] : [-170, -82, 58];
    const t = Math.random();
    x = boat[0] + (t - 0.5) * boat[2];
    y = boat[1] + Math.sin(t * Math.PI) * 10 + (Math.random() - 0.5) * 7;
    z = 190 + Math.random() * 65;
    color = pickColor(palette, 3, 0.34);
    size = 1.8 + Math.random() * 1.6;
  } else {
    const frameSide = Math.floor(Math.random() * 4);
    x = frameSide < 2 ? (Math.random() - 0.5) * 560 : frameSide === 2 ? -280 : 280;
    y = frameSide < 2 ? frameSide === 0 ? 268 : -268 : (Math.random() - 0.5) * 536;
    z = 150 + Math.random() * 42;
    color = pickColor(palette, Math.random() < 0.72 ? 1 : 4, 1.14);
    size = 1.2 + Math.random() * 1.2;
  }

  return { x, y, z, color, size };
}

function buildArtworkParticles(count, artwork, imageData) {
  const positions = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const palette = artwork.palette.map((hex) => new THREE.Color(hex));

  for (let i = 0; i < count; i += 1) {
    const ix = i * 3;
    const u = Math.random();
    const v = Math.random();
    const x = (u - 0.5) * 720;
    let y = 0;
    let z = 0;
    let color = palette[Math.floor(Math.random() * palette.length)].clone();
    let size = 2.4;

    if (imageData) {
      ({ x: positions[ix], y, z, color, size } = sampleImageParticle(imageData));
    } else if (artwork.form === 'starry') {
      ({ x: positions[ix], y, z, color, size } = makeStarryParticle(i, count, palette));
    } else if (artwork.form === 'sunrise') {
      ({ x: positions[ix], y, z, color, size } = makeSunriseParticle(i, count, palette));
    } else {
      ({ x: positions[ix], y, z, color, size } = makeLandscapeParticle(i, count, palette));
    }

    positions[ix + 1] = y;
    positions[ix + 2] = z;

    const layerPush = THREE.MathUtils.clamp((z + 160) / 420, 0.2, 1.7);
    scatter[ix] = positions[ix] + (Math.random() - 0.5) * 740 * layerPush;
    scatter[ix + 1] = positions[ix + 1] + (Math.random() - 0.5) * 520 * layerPush;
    scatter[ix + 2] = positions[ix + 2] + (Math.random() - 0.5) * 760 * layerPush + z * 0.65;

    colors[ix] = color.r;
    colors[ix + 1] = color.g;
    colors[ix + 2] = color.b;
    sizes[i] = size;
    seeds[i] = Math.random() * 1000;
  }

  return { positions, scatter, colors, sizes, seeds };
}

function makeLinePoints(points, out) {
  for (let i = 0; i < points.length - 1; i += 1) {
    out.push(points[i][0], points[i][1], points[i][2], points[i + 1][0], points[i + 1][1], points[i + 1][2]);
  }
}

function waveLine(startX, endX, y, z, amplitude, steps, phase = 0) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(startX, endX, t);
    points.push([x, y + Math.sin(t * Math.PI * 4 + phase) * amplitude, z + Math.sin(t * Math.PI * 2 + phase) * amplitude * 0.9]);
  }
  return points;
}

function circleLine(cx, cy, cz, radiusX, radiusY, steps = 72, turns = 1) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2 * turns;
    points.push([cx + Math.cos(a) * radiusX, cy + Math.sin(a) * radiusY, cz + Math.sin(a * 0.7) * 18]);
  }
  return points;
}

function buildGuideGeometry(artwork) {
  const linePositions = [];

  const add = (points) => makeLinePoints(points, linePositions);
  const addFrame = () => {
    add([[-282, 282, 20], [282, 282, 20], [282, -282, 20], [-282, -282, 20], [-282, 282, 20]]);
  };

  if (artwork.form === 'starry') {
    addFrame();
    add(circleLine(6, 58, 35, 190, 92, 150, 1.15));
    add(circleLine(176, 128, 145, 48, 38, 96, 1.45));
    add(circleLine(-172, 126, 120, 30, 26, 72, 1.4));
    add(circleLine(72, 154, 120, 26, 21, 64, 1.3));
    add([[-236, -222, 220], [-218, -118, 260], [-205, -20, 320], [-186, -128, 260], [-170, -222, 220]]);
    for (let row = 0; row < 8; row += 1) add(waveLine(-120, 230, -205 + row * 16, 36 + row * 24, 4, 38, row));
  } else if (artwork.form === 'sunrise') {
    addFrame();
    add(circleLine(72, 60, 170, 34, 34, 80, 1));
    for (let row = 0; row < 20; row += 1) add(waveLine(-270, 270, 18 - row * 10, 12 + row * 16, 4 + row * 0.3, 54, row * 0.7));
    for (let row = 0; row < 10; row += 1) add(waveLine(42 - row * 7, 116 + row * 8, 24 - row * 20, 140 + row * 12, 4, 24, row));
    add([[-42, -162, 220], [0, -143, 250], [42, -162, 220], [-42, -162, 220]]);
    [-176, -92, -12, 78, 170, 228].forEach((x) => add([[x, -30, 80], [x + 8, 112, 105]]));
  } else {
    addFrame();
    add(waveLine(-265, 265, 118, -70, 10, 62, 0.8));
    add([[-245, -155, 140], [-205, 36, 260], [-176, 118, 325], [-138, -132, 150]]);
    add([[-132, -160, 95], [-82, -4, 220], [-46, 78, 285], [10, -138, 130]]);
    add([[42, -152, 95], [96, 8, 230], [140, 100, 300], [192, -142, 120]]);
    add([[178, -146, 90], [220, -4, 200], [262, 60, 250], [278, -126, 105]]);
    for (let row = 0; row < 16; row += 1) add(waveLine(-260, 260, -116 + row * 9, -10 + row * 14, 4, 48, row * 0.5));
    add([[-50, -54, 230], [-22, -22, 255], [8, -54, 230], [-50, -54, 230]]);
    add([[112, -106, 230], [138, -78, 250], [166, -106, 230], [112, -106, 230]]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  return geometry;
}

function buildImageGuideGeometry(imageData) {
  const linePositions = [];
  const samples = 1600;

  for (let i = 0; i < samples; i += 1) {
    let sx = Math.random() * (imageData.width - 1);
    let sy = Math.random() * (imageData.height - 1);
    let meta = pixelMeta(imageData, sx, sy);

    for (let attempt = 0; attempt < 18 && meta.edge < 0.12; attempt += 1) {
      sx = Math.random() * (imageData.width - 1);
      sy = Math.random() * (imageData.height - 1);
      meta = pixelMeta(imageData, sx, sy);
    }

    if (meta.edge < 0.06) continue;

    const u = sx / (imageData.width - 1);
    const v = sy / (imageData.height - 1);
    const x = (u - 0.5) * 570;
    const y = (0.5 - v) * 570;
    const z = 220 + meta.edge * 220 + meta.lum * 80;
    const angle = Math.atan2(
      pixelMeta(imageData, sx, sy + 1).lum - pixelMeta(imageData, sx, sy - 1).lum,
      pixelMeta(imageData, sx + 1, sy).lum - pixelMeta(imageData, sx - 1, sy).lum,
    ) + Math.PI * 0.5;
    const length = 6 + meta.edge * 28;
    linePositions.push(
      x - Math.cos(angle) * length,
      y - Math.sin(angle) * length,
      z,
      x + Math.cos(angle) * length,
      y + Math.sin(angle) * length,
      z + meta.edge * 18,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  return geometry;
}

function getImageData(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const width = 380;
      const height = 380;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#030302';
      ctx.fillRect(0, 0, width, height);
      const scale = Math.max(width / image.width, height / image.height);
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;
      ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      resolve(ctx.getImageData(0, 0, width, height));
    };
    image.onerror = () => resolve(null);
    image.src = encodeURI(src);
  });
}

export default function ParticleStage({ artwork, customImage, settings, mode, rhythm, gesture, paused, mood }) {
  const hostRef = useRef(null);
  const runtimeRef = useRef({});
  const controlRef = useRef({ settings, mode, rhythm, gesture, paused, mood });
  controlRef.current = { settings, mode, rhythm, gesture, paused, mood };

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime.glow || !mood?.trigger) return;
    runtime.moodBurst = 1;
    runtime.moodTint.set(mood.tint || '#f1c66b');
    runtime.guideLines?.material.color.set(mood.line || mood.tint || '#f1c66b');
    runtime.glow.color.set(mood.tint || '#f1c66b');
  }, [mood?.trigger, mood?.tint, mood?.line]);

  useEffect(() => {
    const host = hostRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.setClearColor(0x030302, 1);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050403, 0.0014);
    const camera = new THREE.PerspectiveCamera(58, host.clientWidth / host.clientHeight, 1, 2200);
    camera.position.set(0, 0, 660);

    const starGeometry = new THREE.BufferGeometry();
    const starCount = 1300;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const ix = i * 3;
      starPositions[ix] = (Math.random() - 0.5) * 1800;
      starPositions[ix + 1] = (Math.random() - 0.5) * 1000;
      starPositions[ix + 2] = -420 + (Math.random() - 0.5) * 900;
      const c = new THREE.Color(Math.random() < 0.75 ? '#d7aa3d' : '#e8f5d1');
      starColors[ix] = c.r;
      starColors[ix + 1] = c.g;
      starColors[ix + 2] = c.b;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 0.58, depthWrite: false }),
    );
    scene.add(stars);

    const geometry = new THREE.BufferGeometry();
    const material = new THREE.PointsMaterial({
      size: 2.6,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geometry, material);
    points.scale.set(ARTWORK_SCALE, ARTWORK_SCALE, 1);
    scene.add(points);

    const guideLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: 0xf1c96b,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    guideLines.scale.set(ARTWORK_SCALE, ARTWORK_SCALE, 1);
    scene.add(guideLines);

    const glow = new THREE.PointLight(0xf1c66b, 6, 1500);
    glow.position.set(0, 120, 360);
    scene.add(glow);
    scene.add(new THREE.AmbientLight(0x6b7259, 1.2));

    runtimeRef.current = {
      renderer,
      scene,
      camera,
      geometry,
      material,
      points,
      guideLines,
      stars,
      host,
      current: null,
      target: null,
      scatter: null,
      colors: null,
      sizes: null,
      seeds: null,
      frame: 0,
      mouseDown: false,
      rotationTarget: new THREE.Vector2(0, 0),
      rotationCurrent: new THREE.Vector2(0, 0),
      lastPointer: new THREE.Vector2(0, 0),
      baseColors: null,
      moodBurst: 0,
      moodTint: new THREE.Color('#f1c66b'),
      glow,
    };

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const movePointer = (event) => {
      const rect = host.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 820;
      pointer.y = (0.5 - (event.clientY - rect.top) / rect.height) * 520;
      const runtime = runtimeRef.current;
      if (runtime.mouseDown && !controlRef.current.gesture) {
        const dx = event.clientX - runtime.lastPointer.x;
        const dy = event.clientY - runtime.lastPointer.y;
        runtime.rotationTarget.y += dx * 0.005;
        runtime.rotationTarget.x += dy * 0.0035;
        runtime.rotationTarget.x = THREE.MathUtils.clamp(runtime.rotationTarget.x, -0.72, 0.72);
      }
      runtime.lastPointer.set(event.clientX, event.clientY);
    };

    const down = (event) => {
      runtimeRef.current.mouseDown = true;
      runtimeRef.current.lastPointer.set(event.clientX, event.clientY);
      movePointer(event);
    };
    const up = () => {
      runtimeRef.current.mouseDown = false;
    };
    const wheel = (event) => {
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.28, 420, 980);
    };

    window.addEventListener('resize', resize);
    host.addEventListener('pointermove', movePointer);
    host.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    host.addEventListener('wheel', wheel, { passive: true });

    let animationId = 0;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const runtime = runtimeRef.current;
      const controls = controlRef.current;
      if (!runtime.current || controls.paused) {
        renderer.render(scene, camera);
        return;
      }

      runtime.frame += 1;
      const activeSettings = controls.settings;
      const rangeScale = activeSettings.range / 220;
      const depthScale = activeSettings.depth / 300;
      const time = runtime.frame * (activeSettings.speed / 70);
      const beat = controls.rhythm ? Math.max(0, Math.sin(time * 0.08)) ** 5 : 0;
      const positions = geometry.attributes.position.array;
      const source = runtime.current;
      const target = runtime.target;
      const scatter = runtime.scatter;
      const seeds = runtime.seeds;
      const scanAmount = controls.mode === 'scan' ? 1 : 0;
      const moodSpread = controls.mood.spread || 1;
      const pulse = controls.mood.pulse || 1;
      const energy = controls.mood.energy || 1;
      runtime.moodBurst = Math.max(0, runtime.moodBurst * 0.94 - 0.002);
      const moodBurst = runtime.moodBurst;

      for (let i = 0; i < positions.length / 3; i += 1) {
        const ix = i * 3;
        const seed = seeds[i];
        const wave = Math.sin(time * 0.018 + seed) * activeSettings.range * 0.018 * energy;
        const idleDepth = (depthScale - 1) * Math.sin(seed * 0.73) * 28;
        const targetX = THREE.MathUtils.lerp(target[ix], scatter[ix], scanAmount * 0.34 * rangeScale * moodSpread);
        const targetY = THREE.MathUtils.lerp(target[ix + 1], scatter[ix + 1], scanAmount * 0.42 * rangeScale * moodSpread);
        const targetZ =
          THREE.MathUtils.lerp(target[ix + 2], scatter[ix + 2], scanAmount * 0.48 * depthScale * moodSpread) +
          idleDepth;

        let x = targetX + Math.sin(seed + time * 0.013) * wave;
        let y = targetY + Math.cos(seed * 1.7 + time * 0.014) * wave;
        let z = targetZ + Math.sin(seed * 0.8 + time * 0.02) * wave * 2.4 * depthScale;

        if ((controls.rhythm && beat > 0.02) || moodBurst > 0.01) {
          const burst = (beat * 44 + moodBurst * 92) * pulse;
          x += Math.sin(seed) * burst;
          y += Math.cos(seed * 1.5) * burst;
          z += Math.sin(seed * 2.1) * burst * 1.9;
        }

        if (controls.gesture) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 19000) {
            const force = (1 - distSq / 19000) * (runtime.mouseDown ? -72 : 86);
            const angle = Math.atan2(dy, dx) + (runtime.mouseDown ? Math.PI * 0.5 : 0);
            x += Math.cos(angle) * force;
            y += Math.sin(angle) * force;
            z += force * 0.85;
          }
        }

        source[ix] += (x - source[ix]) * 0.045;
        source[ix + 1] += (y - source[ix + 1]) * 0.045;
        source[ix + 2] += (z - source[ix + 2]) * 0.045;
        positions[ix] = source[ix];
        positions[ix + 1] = source[ix + 1];
        positions[ix + 2] = source[ix + 2];
      }

      geometry.attributes.position.needsUpdate = true;
      if (runtime.baseColors && geometry.attributes.color) {
        const colorArray = geometry.attributes.color.array;
        const baseColors = runtime.baseColors;
        const tintMix = THREE.MathUtils.clamp(0.1 + moodBurst * 0.55 + Math.abs(Math.sin(time * 0.018)) * 0.08, 0, 0.72);
        for (let i = 0; i < colorArray.length; i += 3) {
          colorArray[i] = THREE.MathUtils.lerp(baseColors[i], runtime.moodTint.r, tintMix);
          colorArray[i + 1] = THREE.MathUtils.lerp(baseColors[i + 1], runtime.moodTint.g, tintMix);
          colorArray[i + 2] = THREE.MathUtils.lerp(baseColors[i + 2], runtime.moodTint.b, tintMix);
        }
        geometry.attributes.color.needsUpdate = true;
      }
      material.size = 1.8 + (activeSettings.density / 30000) * 1.4 + beat * 2.0;
      material.opacity = THREE.MathUtils.clamp((0.72 + beat * 0.24 + moodBurst * 0.22) * (controls.mood.brightness || 1), 0.32, 1);
      runtime.rotationCurrent.lerp(runtime.rotationTarget, 0.08);
      points.rotation.y = runtime.rotationCurrent.y + Math.sin(time * 0.002) * 0.09 * rangeScale;
      points.rotation.x = runtime.rotationCurrent.x + Math.sin(time * 0.0013) * 0.035 * depthScale;
      guideLines.rotation.copy(points.rotation);
      guideLines.material.opacity = THREE.MathUtils.clamp((controls.mode === 'scan' ? 0.72 : 0.48) + moodBurst * 0.32, 0.3, 0.92);
      guideLines.scale.z = 1 + scanAmount * 0.65 * depthScale;
      glow.intensity = 6 + moodBurst * 9 + beat * 4;
      glow.color.lerp(runtime.moodTint, 0.08);
      stars.rotation.y += 0.00045;
      stars.material.opacity = 0.4 + beat * 0.28 + moodBurst * 0.28;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      host.removeEventListener('pointermove', movePointer);
      host.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      host.removeEventListener('wheel', wheel);
      geometry.dispose();
      material.dispose();
      guideLines.geometry.dispose();
      guideLines.material.dispose();
      starGeometry.dispose();
      stars.material.dispose();
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const runtime = runtimeRef.current;
    if (!runtime.geometry) return;

    const imageSource = artwork.id === 'custom' ? customImage : artwork.imageSrc;
    getImageData(imageSource).then((imageData) => {
      if (cancelled) return;
      const count = Math.max(6000, Math.min(30000, Math.round(settings.density)));
      const data = buildArtworkParticles(count, artwork, imageData);
      runtime.current = new Float32Array(data.scatter);
      runtime.target = data.positions;
      runtime.scatter = data.scatter;
      runtime.colors = data.colors;
      runtime.baseColors = new Float32Array(data.colors);
      runtime.sizes = data.sizes;
      runtime.seeds = data.seeds;
      runtime.geometry.setAttribute('position', new THREE.BufferAttribute(runtime.current, 3));
      runtime.geometry.setAttribute('color', new THREE.BufferAttribute(runtime.colors, 3));
      runtime.geometry.computeBoundingSphere();
      runtime.guideLines.geometry.dispose();
      runtime.guideLines.geometry = imageData ? buildImageGuideGeometry(imageData) : buildGuideGeometry(artwork);
    });

    return () => {
      cancelled = true;
    };
  }, [artwork, customImage, settings.density]);

  return <div className="stage" ref={hostRef} aria-label="Interactive particle artwork" />;
}
