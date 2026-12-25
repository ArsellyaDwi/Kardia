import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createNoise2D(seed: number, gridSize = 24) {
  const rng = seededRandom(seed);
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();

  const sample = (x: number, y: number): number => {
    const gx = ((x % gridSize) + gridSize) % gridSize;
    const gy = ((y % gridSize) + gridSize) % gridSize;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = (x0 + 1) % gridSize;
    const y1 = (y0 + 1) % gridSize;
    const sx = gx - x0;
    const sy = gy - y0;
    const ux = sx * sx * (3 - 2 * sx);
    const uy = sy * sy * (3 - 2 * sy);
    const a = grid[y0 * gridSize + x0];
    const b = grid[y0 * gridSize + x1];
    const c = grid[y1 * gridSize + x0];
    const d = grid[y1 * gridSize + x1];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  return (u: number, v: number, octaves = 4): number => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += sample(u * gridSize * freq, v * gridSize * freq) * amp;
      norm += amp;
      freq *= 2;
      amp *= 0.5;
    }
    return val / norm;
  };
}

// Sobel heightfield -> tangent-space normal map
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 3.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return srcData[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return out;
}

// Draws realistic recursive branching surface capillaries & micro-veins onto albedo + height + roughness
function paintCapillaryTree(
  actx: CanvasRenderingContext2D,
  hctx: CanvasRenderingContext2D,
  rctx: CanvasRenderingContext2D,
  size: number,
  seed: number,
  branches: number,
  primaryColor: string,
  secondaryColor: string,
  baseWidth = 2.0,
) {
  const rng = seededRandom(seed);

  const drawTwig = (x: number, y: number, ang: number, len: number, width: number, depth: number) => {
    if (depth <= 0 || len < 4) return;
    let cx = x;
    let cy = y;
    let ca = ang;
    const steps = 6;
    const segLen = len / steps;

    actx.strokeStyle = depth >= 2 ? primaryColor : secondaryColor;
    actx.lineWidth = width;
    actx.lineCap = 'round';
    hctx.strokeStyle = `rgba(232,232,232,${0.18 + depth * 0.08})`;
    hctx.lineWidth = width * 1.15;
    hctx.lineCap = 'round';
    rctx.strokeStyle = 'rgba(42,42,42,0.45)';
    rctx.lineWidth = width * 1.25;

    actx.beginPath();
    hctx.beginPath();
    rctx.beginPath();
    actx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    rctx.moveTo(cx, cy);

    for (let s = 0; s < steps; s++) {
      ca += (rng() - 0.5) * 0.65;
      cx += Math.cos(ca) * segLen;
      cy += Math.sin(ca) * segLen;
      actx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
      rctx.lineTo(cx, cy);
    }
    actx.stroke();
    hctx.stroke();
    rctx.stroke();

    // Fork 1–2 finer capillaries
    const forks = depth > 1 ? 2 : 1;
    for (let f = 0; f < forks; f++) {
      const forkAng = ca + (f === 0 ? 1 : -1) * (0.35 + rng() * 0.45);
      drawTwig(cx, cy, forkAng, len * (0.58 + rng() * 0.22), Math.max(0.5, width * 0.58), depth - 1);
    }
  };

  for (let i = 0; i < branches; i++) {
    drawTwig(
      rng() * size,
      rng() * size,
      rng() * Math.PI * 2,
      size * (0.14 + rng() * 0.14),
      baseWidth * (0.85 + rng() * 0.5),
      3,
    );
  }
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeat = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface OrganicTissueMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function makeTriCanvas(size: number) {
  const a = document.createElement('canvas');
  const h = document.createElement('canvas');
  const r = document.createElement('canvas');
  a.width = a.height = h.width = h.height = r.width = r.height = size;
  return {
    a,
    h,
    r,
    actx: a.getContext('2d')!,
    hctx: h.getContext('2d')!,
    rctx: r.getContext('2d')!,
  };
}

// ---------------------------------------------------------------------------
// 512px Rich Striated Myocardium / Visceral Muscle Texture + Branching Vessels
// ---------------------------------------------------------------------------
export function createMyocardiumMaps(
  maxAnisotropy: number,
  seed: number,
  baseRgb: [number, number, number],
  fatTint = 0.18,
): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(seed, 16);
  const fbmFine = createNoise2D(seed + 41, 32);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = fbm(u * 2, v * 2, 4);
      const fine = fbmFine(u * 4, v * 4, 3);
      const macro = fbm(u, v, 3);
      const fiberWave = Math.sin((u * 14 + v * 9 + warp * 1.8) * Math.PI * 2) * 0.5 + 0.5;
      const fiber = fiberWave * 0.42 + fine * 0.58;
      const fatMask = Math.max(0, (macro - 0.62) * 2.8) * fatTint;

      // Deep realistic crevice darkening + bright glossy muscle crowns
      const shade = 0.64 + fiber * 0.48 + (macro - 0.5) * 0.24;
      const cr = baseRgb[0] * shade * (1 - fatMask) + 214 * fatMask;
      const cg = baseRgb[1] * shade * (1 - fatMask) + 170 * fatMask;
      const cb = baseRgb[2] * shade * (1 - fatMask) + 104 * fatMask;

      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(cr)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(cg)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(cb)));
      aImg.data[i + 3] = 255;

      const hVal = Math.max(0, Math.min(255, Math.round(52 + fiber * 155 + fatMask * 42)));
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hVal;
      hImg.data[i + 3] = 255;

      // Wet specular variation (slick wet tissue glistening vs matte fat)
      const rVal = Math.max(30, Math.min(185, Math.round(48 + (1 - fiber) * 56 + fatMask * 48)));
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  paintCapillaryTree(
    actx,
    hctx,
    rctx,
    size,
    seed + 777,
    24,
    `rgba(${Math.max(18, baseRgb[0] - 58)}, ${Math.max(6, baseRgb[1] - 32)}, ${Math.max(10, baseRgb[2] - 28)}, 0.56)`,
    `rgba(${Math.max(25, baseRgb[0] - 34)}, ${Math.max(10, baseRgb[1] - 22)}, ${Math.max(12, baseRgb[2] - 18)}, 0.36)`,
    2.4,
  );

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 3.9), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Vascular Tunica Texture with Vasa Vasorum Micro-Capillaries
// ---------------------------------------------------------------------------
export function createVesselMaps(
  maxAnisotropy: number,
  seed: number,
  baseRgb: [number, number, number],
): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(seed, 18);
  const fbm2 = createNoise2D(seed + 53, 30);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbm(u * 2, v * 2, 4);
      const fine = fbm2(u * 3, v * 3, 2);
      const ring = Math.sin(u * Math.PI * 26 + n * 2.4) * 0.5 + 0.5;
      const shade = 0.72 + n * 0.32 + ring * 0.14 + (fine - 0.5) * 0.12;

      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(baseRgb[0] * shade)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(baseRgb[1] * shade)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(baseRgb[2] * shade)));
      aImg.data[i + 3] = 255;

      const hVal = Math.round(78 + ring * 78 + n * 65 + fine * 28);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = Math.min(255, hVal);
      hImg.data[i + 3] = 255;

      const rVal = Math.round(48 + (1 - n) * 46);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  paintCapillaryTree(
    actx,
    hctx,
    rctx,
    size,
    seed + 311,
    14,
    'rgba(78, 12, 22, 0.48)',
    'rgba(105, 18, 28, 0.28)',
    1.8,
  );

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 2.2), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Ultra-Detailed Brain Cortex (Deep Gyri & Sulci + Pial Capillary Web)
// ---------------------------------------------------------------------------
export function createBrainCortexMaps(maxAnisotropy: number): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(3131, 12);
  const fbm2 = createNoise2D(6262, 18);
  const fbmFine = createNoise2D(9191, 32);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Domain-warped organic worm-like gyri & deep dark crimson sulci
      const wx = fbm(u * 2, v * 2, 4) * 1.45;
      const wy = fbm2(u * 2 + 0.37, v * 2 + 0.19, 4) * 1.45;
      const n1 = Math.sin((u * 5.0 + wx * 1.9) * Math.PI * 2);
      const n2 = Math.cos((v * 5.0 + wy * 1.9) * Math.PI * 2);
      const ridgeRaw = Math.abs(n1 * 0.55 + n2 * 0.45);
      const sulcus = Math.pow(Math.min(1, ridgeRaw * 1.55), 0.48);
      const micro = fbmFine(u * 3, v * 3, 2);

      // Deep dark maroon-plum inside sulci, warm glistening rosy-tan on gyri crowns
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.round(92 + sulcus * 134 + (micro - 0.5) * 16);
      aImg.data[i + 1] = Math.round(36 + sulcus * 116 + (micro - 0.5) * 14);
      aImg.data[i + 2] = Math.round(40 + sulcus * 102 + (micro - 0.5) * 12);
      aImg.data[i + 3] = 255;

      const hVal = Math.max(0, Math.min(255, Math.round(12 + sulcus * 234 + (micro - 0.5) * 18)));
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hVal;
      hImg.data[i + 3] = 255;

      // Wet arachnoid membrane glistens on crowns, slightly matte inside deep fissures
      const rVal = Math.round(118 - sulcus * 68);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Branching bright crimson & venous blue pial vessels following cortex
  paintCapillaryTree(actx, hctx, rctx, size, 4412, 22, 'rgba(130, 18, 28, 0.72)', 'rgba(175, 36, 44, 0.42)', 2.1);
  paintCapillaryTree(actx, hctx, rctx, size, 8821, 12, 'rgba(42, 48, 108, 0.42)', 'rgba(58, 62, 120, 0.25)', 1.5);

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 5.5), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Polygonal Pleural Lobule Lung Maps (Anthracotic Septa + Spongy Alveoli)
// ---------------------------------------------------------------------------
export function createLungMaps(maxAnisotropy: number): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(4411, 20);
  const fbm2 = createNoise2D(4499, 36);
  const rng = seededRandom(5512);

  // Pre-generate seamless Voronoi seeds for realistic polygonal secondary lung lobules
  const cellCount = 86;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < cellCount; i++) pts.push([rng(), rng()]);

  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let d1 = 9;
      let d2 = 9;
      for (let k = 0; k < cellCount; k++) {
        let dx = Math.abs(u - pts[k][0]);
        let dy = Math.abs(v - pts[k][1]);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const edge = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 28.0);
      const n1 = fbm(u * 2, v * 2, 4);
      const n2 = fbm2(u * 4, v * 4, 2);

      // Dark slate-burgundy interlobular septa outlining rosy pink spongy lobules!
      const septa = edge < 0.25 ? edge / 0.25 : 1.0;
      const speck = n2 > 0.72 ? 0.65 : 1.0;

      const i = (y * size + x) * 4;
      aImg.data[i] = Math.round(((162 + n1 * 56) * septa + 48 * (1 - septa)) * speck);
      aImg.data[i + 1] = Math.round(((84 + n1 * 48) * septa + 32 * (1 - septa)) * speck);
      aImg.data[i + 2] = Math.round(((94 + n1 * 44) * septa + 44 * (1 - septa)) * speck);
      aImg.data[i + 3] = 255;

      const hVal = Math.round(45 + septa * 145 + n1 * 48 + n2 * 18);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = Math.min(255, hVal);
      hImg.data[i + 3] = 255;

      const rVal = Math.round(112 - septa * 48 + (1 - n1) * 32);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  paintCapillaryTree(actx, hctx, rctx, size, 9912, 22, 'rgba(95, 22, 34, 0.54)', 'rgba(130, 38, 48, 0.34)', 1.7);

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 3.8), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Liver Hepatic Lobules & Wet Glisson Capsule
// ---------------------------------------------------------------------------
export function createLiverMaps(maxAnisotropy: number): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(6088, 22);
  const fbm2 = createNoise2D(6199, 44);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm(u * 2, v * 2, 4);
      const speckle = fbm2(u * 4, v * 4, 2);
      const shade = 0.72 + macro * 0.42 + (speckle - 0.5) * 0.16;

      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(122 * shade)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(34 * shade)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(32 * shade)));
      aImg.data[i + 3] = 255;

      const hVal = Math.round(105 + macro * 78 + speckle * 48);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = Math.min(255, hVal);
      hImg.data[i + 3] = 255;

      const rVal = Math.round(36 + (1 - macro) * 46);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  paintCapillaryTree(actx, hctx, rctx, size, 6611, 14, 'rgba(62, 10, 14, 0.5)', 'rgba(84, 16, 20, 0.28)', 1.6);

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 2.0), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Aged Anatomical Ivory Cortical Bone + Haversian Pores + Sutures
// ---------------------------------------------------------------------------
export function createBoneMaps(maxAnisotropy: number): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(7177, 16);
  const poreNoise = createNoise2D(7299, 36);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbm(u * 2, v * 2, 4);
      const streak = fbm(u * 1.5, v * 6, 3);
      const pore = poreNoise(u * 5, v * 5, 2);
      const pit = pore > 0.72 ? (pore - 0.72) * 140 : 0;

      const base = 178 + n * 58 + (streak - 0.5) * 16 - pit;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(base)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(base * 0.94 - (1 - n) * 8)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(base * 0.81 - (1 - n) * 14)));
      aImg.data[i + 3] = 255;

      const hVal = Math.max(0, Math.min(255, Math.round(135 + n * 70 + streak * 25 - pit * 1.8)));
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hVal;
      hImg.data[i + 3] = 255;

      const rVal = Math.round(115 + (1 - n) * 68 + pit * 0.5);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = Math.min(220, rVal);
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 2.4), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Glossy Eye Sclera with Realistic Red Conjunctival Capillaries
// ---------------------------------------------------------------------------
export function createScleraMaps(maxAnisotropy: number): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(1921, 12);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbm(u * 2, v * 2, 3);
      const pink = Math.max(0, (n - 0.55) * 0.8);
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.round(244 - pink * 10);
      aImg.data[i + 1] = Math.round(238 - pink * 36);
      aImg.data[i + 2] = Math.round(232 - pink * 38);
      aImg.data[i + 3] = 255;
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = Math.round(128 + n * 24);
      hImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 32;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  paintCapillaryTree(actx, hctx, rctx, size, 3031, 20, 'rgba(182, 32, 38, 0.65)', 'rgba(210, 62, 68, 0.36)', 1.5);

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, 1.4), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

// ---------------------------------------------------------------------------
// 512px Rich Layered Radial Iris with Stroma Crypts & Collarette Ring
// ---------------------------------------------------------------------------
export function createIrisTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const rng = seededRandom(9944);

  // Dark limbal outer ring -> rich hazel-amber/deep teal-blue stroma
  const g = ctx.createRadialGradient(cx, cy, 36, cx, cy, 254);
  g.addColorStop(0.0, '#3a2210');
  g.addColorStop(0.24, '#7d5228');
  g.addColorStop(0.36, '#396f8c');
  g.addColorStop(0.76, '#1a425e');
  g.addColorStop(0.92, '#0d2233');
  g.addColorStop(1.0, '#04080c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Hundreds of fine wavy fibrous radial trabeculae
  for (let i = 0; i < 420; i++) {
    const a = (i / 420) * Math.PI * 2 + (rng() - 0.5) * 0.025;
    ctx.strokeStyle =
      rng() > 0.38
        ? `rgba(138, 206, 238, ${0.18 + rng() * 0.28})`
        : `rgba(218, 168, 96, ${0.16 + rng() * 0.24})`;
    ctx.lineWidth = 0.8 + rng() * 1.9;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    const midR = 128 + (rng() - 0.5) * 26;
    const midA = a + (rng() - 0.5) * 0.05;
    ctx.quadraticCurveTo(
      cx + Math.cos(midA) * midR,
      cy + Math.sin(midA) * midR,
      cx + Math.cos(a) * (205 + rng() * 34),
      cy + Math.sin(a) * (205 + rng() * 34),
    );
    ctx.stroke();
  }

  // Dark Fuchs crypt pits around mid-iris
  for (let k = 0; k < 28; k++) {
    const a = rng() * Math.PI * 2;
    const r = 105 + rng() * 88;
    ctx.fillStyle = 'rgba(6, 16, 26, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4 + rng() * 8, 2 + rng() * 4, a, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, maxAnisotropy, false);
}

// ---------------------------------------------------------------------------
// 512px Mucosal / Lobulated Parenchyma Maps (Stomach, Intestines, Pancreas, Kidney)
// ---------------------------------------------------------------------------
export function createMucosaMaps(
  maxAnisotropy: number,
  seed: number,
  baseRgb: [number, number, number],
  bumpStrength = 2.6,
  capillaries = 16,
): OrganicTissueMaps {
  const size = 512;
  const fbm = createNoise2D(seed, 16);
  const fbmFine = createNoise2D(seed + 83, 36);
  const { a, h, r, actx, hctx, rctx } = makeTriCanvas(size);
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbm(u * 2, v * 2, 4);
      const fine = fbmFine(u * 4, v * 4, 3);
      const rugae = Math.sin((u * 10 + n * 2.2) * Math.PI * 2) * 0.5 + 0.5;
      const bump = rugae * 0.35 + fine * 0.45 + n * 0.2;
      const shade = 0.68 + bump * 0.48;

      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(baseRgb[0] * shade)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(baseRgb[1] * shade)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(baseRgb[2] * shade)));
      aImg.data[i + 3] = 255;

      const hVal = Math.round(35 + bump * 205);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = Math.min(255, hVal);
      hImg.data[i + 3] = 255;

      const rVal = Math.round(36 + (1 - bump) * 62);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  if (capillaries > 0) {
    paintCapillaryTree(
      actx,
      hctx,
      rctx,
      size,
      seed + 503,
      capillaries + 6,
      `rgba(${Math.max(20, baseRgb[0] - 58)}, ${Math.max(8, baseRgb[1] - 32)}, ${Math.max(8, baseRgb[2] - 28)}, 0.52)`,
      `rgba(${Math.max(30, baseRgb[0] - 30)}, ${Math.max(12, baseRgb[1] - 18)}, ${Math.max(12, baseRgb[2] - 14)}, 0.30)`,
      1.8,
    );
  }

  return {
    map: finalizeTexture(a, true, maxAnisotropy, true),
    normalMap: finalizeTexture(heightToNormalCanvas(h, bumpStrength + 0.65), false, maxAnisotropy, true),
    roughnessMap: finalizeTexture(r, false, maxAnisotropy, true),
  };
}

export function createMedicalStageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  return finalizeTexture(canvas, true, maxAnisotropy, false);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  g.addColorStop(0.45, 'rgba(0, 0, 0, 0.36)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
