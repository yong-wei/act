#!/usr/bin/env node
/**
 * Control Odyssey Nano Banana Art Post-Processing Pipeline
 *
 * Converts raw generated JPG/PNG art assets into production-ready WebP assets:
 * 1. Chroma-key background removal (edge flood-fill + safe interior key hole punch)
 * 2. Edge color despill (zero magenta/green fringes on dark ocean backgrounds)
 * 3. Uniform bounding-box alignment for Evo 1..5 submersibles (512x256 transparent WebP)
 * 4. Seamless horizontal wrap-blended panoramic sector backgrounds
 * 5. Seamless 2D tileable rock/ice wall textures
 * 6. 3x2 / 2x2 sprite-sheet slicing for modules, corals, reefs, vents, icicles, and marine life
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const RAW_DIR =
  process.env.ODYSSEY_ART_RAW_DIR
  || '/Users/YW/.gemini/antigravity/brain/519c4d77-45d5-48e0-b456-4f9de644731c/scratch/odyssey-art-raw';
const OUT_ROOT = path.resolve(process.cwd(), 'public/assets/control-odyssey');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta > 1e-5) {
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

/**
 * Evaluate how strongly a pixel matches the target chroma-key background.
 * Returns { isKey: boolean, softAlpha: number (0..1 where 0 = fully bg) }.
 */
function measureKeyMatch(r, g, b, mode, strict = false) {
  const { h, s, v } = rgbToHsv(r, g, b);
  if (mode === 'magenta') {
    const hueDist = Math.min(Math.abs(h - 300), 360 - Math.abs(h - 300));
    const magDom = Math.min(r, b) - g;
    if (strict) {
      return {
        isKey: hueDist < 22 && s > 0.65 && v > 0.55 && magDom > 85,
        softAlpha: 1,
      };
    }
    const isCore = hueDist < 34 && s > 0.42 && v > 0.35 && magDom > 45;
    if (isCore) return { isKey: true, softAlpha: 0 };
    // Semi-transparent transition zone near edges
    if (hueDist < 42 && s > 0.22 && magDom > 14) {
      const strength = Math.min(1, Math.max(0, (magDom - 14) / 55));
      return { isKey: false, softAlpha: 1 - strength };
    }
    return { isKey: false, softAlpha: 1 };
  }

  // mode === 'green' (#00FF00)
  const hueDist = Math.min(Math.abs(h - 120), 360 - Math.abs(h - 120));
  const greenDom = g - Math.max(r, b);
  if (strict) {
    return {
      isKey: hueDist < 24 && s > 0.62 && v > 0.5 && greenDom > 85,
      softAlpha: 1,
    };
  }
  const isCore = hueDist < 36 && s > 0.42 && v > 0.32 && greenDom > 45;
  if (isCore) return { isKey: true, softAlpha: 0 };
  if (hueDist < 46 && s > 0.2 && greenDom > 14) {
    const strength = Math.min(1, Math.max(0, (greenDom - 14) / 55));
    return { isKey: false, softAlpha: 1 - strength };
  }
  return { isKey: false, softAlpha: 1 };
}

/**
 * Chroma-key removal with BFS flood-fill from image border + optional strict interior
 * pocket removal + edge despill.
 */
async function chromaKeyBuffer(inputSharp, options) {
  const {
    mode = 'magenta',
    removeInteriorHoles = true,
    erodeEdgePixels = 1,
  } = options;

  const { data, info } = await inputSharp
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const total = width * height;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const tryEnqueue = (idx) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const o = idx * 4;
    const match = measureKeyMatch(data[o], data[o + 1], data[o + 2], mode, false);
    if (match.isKey) {
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  // Seed flood-fill from all 4 borders
  for (let x = 0; x < width; x++) {
    tryEnqueue(x);
    tryEnqueue((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(y * width);
    tryEnqueue(y * width + (width - 1));
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % width;
    const cy = (cur - cx) / width;
    if (cx > 0) tryEnqueue(cur - 1);
    if (cx + 1 < width) tryEnqueue(cur + 1);
    if (cy > 0) tryEnqueue(cur - width);
    if (cy + 1 < height) tryEnqueue(cur + width);
  }

  // Optional strict pass for interior truss holes (e.g. Evo 1 truss frame & claw gaps)
  if (removeInteriorHoles) {
    const holeQueue = new Int32Array(total);
    let hHead = 0;
    let hTail = 0;
    for (let idx = 0; idx < total; idx++) {
      if (isBg[idx]) continue;
      const o = idx * 4;
      if (measureKeyMatch(data[o], data[o + 1], data[o + 2], mode, true).isKey) {
        isBg[idx] = 1;
        holeQueue[hTail++] = idx;
      }
    }
    // Expand strict interior holes slightly into soft key fringe
    while (hHead < hTail) {
      const cur = holeQueue[hHead++];
      const cx = cur % width;
      const cy = (cur - cx) / width;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx + 1 < width ? cur + 1 : -1,
        cy > 0 ? cur - width : -1,
        cy + 1 < height ? cur + width : -1,
      ];
      for (const nIdx of neighbors) {
        if (nIdx < 0 || isBg[nIdx]) continue;
        const o = nIdx * 4;
        if (measureKeyMatch(data[o], data[o + 1], data[o + 2], mode, false).isKey) {
          isBg[nIdx] = 1;
          holeQueue[hTail++] = nIdx;
        }
      }
    }
  }

  // Apply alpha + soft edge feathering + color despill
  const out = Buffer.from(data);
  const nearBg = new Uint8Array(total);

  for (let idx = 0; idx < total; idx++) {
    if (isBg[idx]) {
      out[idx * 4 + 3] = 0;
      continue;
    }
    const cx = idx % width;
    const cy = (idx - cx) / width;
    let bgNeighbors = 0;
    for (let dy = -2; dy <= 2; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= height) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= width) continue;
        if (isBg[ny * width + nx]) bgNeighbors++;
      }
    }
    if (bgNeighbors > 0) {
      nearBg[idx] = Math.min(255, bgNeighbors);
    }
  }

  for (let idx = 0; idx < total; idx++) {
    if (isBg[idx]) continue;
    const o = idx * 4;
    let r = out[o];
    let g = out[o + 1];
    let b = out[o + 2];

    if (nearBg[idx] > 0) {
      const match = measureKeyMatch(r, g, b, mode, false);
      if (match.softAlpha < 0.99) {
        const nextAlpha = Math.round(out[o + 3] * match.softAlpha);
        out[o + 3] = nextAlpha;
      } else if (erodeEdgePixels > 0 && nearBg[idx] >= 10) {
        // Gentle edge AA on 1px silhouette fringe
        out[o + 3] = Math.round(out[o + 3] * 0.72);
      }

      // Despill key color bleeding along dark/neutral borders
      if (mode === 'magenta') {
        const minRB = Math.min(r, b);
        if (minRB > g + 8) {
          const spill = (minRB - g) * 0.85;
          r = Math.max(0, Math.round(r - spill));
          b = Math.max(0, Math.round(b - spill));
        }
      } else {
        const maxRB = Math.max(r, b);
        if (g > maxRB + 8) {
          const spill = (g - maxRB) * 0.85;
          g = Math.max(0, Math.round(g - spill));
        }
      }
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
    }
  }

  return sharp(out, { raw: { width, height, channels: 4 } });
}

/**
 * Trim transparent bounding box and place cleanly inside target WxH canvas.
 */
async function saveNormalizedSprite(rgbaSharp, outPath, targetW, targetH, paddingRatio = 0.04) {
  const { data, info } = await rgbaSharp.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error(`Empty alpha bounding box when processing ${outPath}`);
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropped = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .png()
    .toBuffer();

  const innerW = Math.max(16, Math.round(targetW * (1 - paddingRatio * 2)));
  const innerH = Math.max(16, Math.round(targetH * (1 - paddingRatio * 2)));

  const fitted = await sharp(cropped)
    .resize(innerW, innerH, { fit: 'inside', kernel: 'lanczos3' })
    .png()
    .toBuffer({ resolveWithObject: true });

  const left = Math.round((targetW - fitted.info.width) / 2);
  const top = Math.round((targetH - fitted.info.height) / 2);

  ensureDir(path.dirname(outPath));
  await sharp({
    create: {
      width: targetW,
      height: targetH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: fitted.data, left, top }])
    .webp({ quality: 90, alphaQuality: 100, effort: 5 })
    .toFile(outPath);

  console.log(`  ✓ ${path.relative(process.cwd(), outPath)} (${targetW}x${targetH}, src crop ${cropW}x${cropH})`);
}

/**
 * Create a horizontally seamless loopable panorama by blending left/right edges
 * with a cosine cross-fade across a 10% seam strip.
 */
async function processSeamlessPanorama(rawFile, outPath, targetW = 1440, targetH = 720) {
  const srcPath = path.join(RAW_DIR, rawFile);
  if (!fs.existsSync(srcPath)) {
    console.warn(`  ! Skip missing panorama: ${rawFile}`);
    return;
  }

  const overlap = Math.round(targetW * 0.12);
  const resizedW = targetW + overlap;
  const { data, info } = await sharp(srcPath)
    .resize(resizedW, targetH, { fit: 'cover', position: 'centre', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(targetW * targetH * 4);
  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const dstIdx = (y * targetW + x) * 4;
      if (x < overlap) {
        // Blend right tail into left head so x=0 matches x=targetW-1 smoothly
        const t = x / overlap;
        const wLeft = 0.5 - 0.5 * Math.cos(Math.PI * t); // 0 -> 1
        const wRight = 1 - wLeft; // 1 -> 0
        const leftIdx = (y * resizedW + x) * 4;
        const rightIdx = (y * resizedW + (targetW + x)) * 4;
        out[dstIdx] = Math.round(data[leftIdx] * wLeft + data[rightIdx] * wRight);
        out[dstIdx + 1] = Math.round(data[leftIdx + 1] * wLeft + data[rightIdx + 1] * wRight);
        out[dstIdx + 2] = Math.round(data[leftIdx + 2] * wLeft + data[rightIdx + 2] * wRight);
        out[dstIdx + 3] = 255;
      } else {
        const srcIdx = (y * resizedW + x) * 4;
        out[dstIdx] = data[srcIdx];
        out[dstIdx + 1] = data[srcIdx + 1];
        out[dstIdx + 2] = data[srcIdx + 2];
        out[dstIdx + 3] = 255;
      }
    }
  }

  ensureDir(path.dirname(outPath));
  await sharp(out, { raw: { width: targetW, height: targetH, channels: 4 } })
    .webp({ quality: 84, effort: 5 })
    .toFile(outPath);

  console.log(`  ✓ ${path.relative(process.cwd(), outPath)} (${targetW}x${targetH}, seamless X)`);
}

/**
 * Make a square rock/ice texture seamlessly tileable in both X and Y via cosine cross-fade.
 */
async function makeTileableTexture(inputSharp, outPath, tileSize = 256) {
  const overlap = Math.round(tileSize * 0.18);
  const workSize = tileSize + overlap;
  const { data } = await inputSharp
    .resize(workSize, workSize, { fit: 'cover', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Horizontal seamless fold
  const hOut = Buffer.alloc(tileSize * workSize * 4);
  for (let y = 0; y < workSize; y++) {
    for (let x = 0; x < tileSize; x++) {
      const dst = (y * tileSize + x) * 4;
      if (x < overlap) {
        const t = x / overlap;
        const w1 = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const w2 = 1 - w1;
        const s1 = (y * workSize + x) * 4;
        const s2 = (y * workSize + (tileSize + x)) * 4;
        hOut[dst] = Math.round(data[s1] * w1 + data[s2] * w2);
        hOut[dst + 1] = Math.round(data[s1 + 1] * w1 + data[s2 + 1] * w2);
        hOut[dst + 2] = Math.round(data[s1 + 2] * w1 + data[s2 + 2] * w2);
        hOut[dst + 3] = 255;
      } else {
        const s = (y * workSize + x) * 4;
        hOut[dst] = data[s];
        hOut[dst + 1] = data[s + 1];
        hOut[dst + 2] = data[s + 2];
        hOut[dst + 3] = 255;
      }
    }
  }

  // Vertical seamless fold
  const vOut = Buffer.alloc(tileSize * tileSize * 4);
  for (let y = 0; y < tileSize; y++) {
    for (let x = 0; x < tileSize; x++) {
      const dst = (y * tileSize + x) * 4;
      if (y < overlap) {
        const t = y / overlap;
        const w1 = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const w2 = 1 - w1;
        const s1 = (y * tileSize + x) * 4;
        const s2 = ((tileSize + y) * tileSize + x) * 4;
        vOut[dst] = Math.round(hOut[s1] * w1 + hOut[s2] * w2);
        vOut[dst + 1] = Math.round(hOut[s1 + 1] * w1 + hOut[s2 + 1] * w2);
        vOut[dst + 2] = Math.round(hOut[s1 + 2] * w1 + hOut[s2 + 2] * w2);
        vOut[dst + 3] = 255;
      } else {
        const s = (y * tileSize + x) * 4;
        vOut[dst] = hOut[s];
        vOut[dst + 1] = hOut[s + 1];
        vOut[dst + 2] = hOut[s + 2];
        vOut[dst + 3] = 255;
      }
    }
  }

  ensureDir(path.dirname(outPath));
  await sharp(vOut, { raw: { width: tileSize, height: tileSize, channels: 4 } })
    .webp({ quality: 86, effort: 5 })
    .toFile(outPath);
  console.log(`  ✓ ${path.relative(process.cwd(), outPath)} (${tileSize}x${tileSize}, seamless XY)`);
}

async function sliceSpriteGrid(rawFile, cols, rows, cells, mode) {
  const srcPath = path.join(RAW_DIR, rawFile);
  if (!fs.existsSync(srcPath)) {
    console.warn(`  ! Skip missing sheet: ${rawFile}`);
    return;
  }
  const meta = await sharp(srcPath).metadata();
  const cellW = Math.floor(meta.width / cols);
  const cellH = Math.floor(meta.height / rows);

  for (const cell of cells) {
    const left = Math.round(cell.col * cellW);
    const top = Math.round(cell.row * cellH);
    const w = Math.min(cellW, meta.width - left);
    const h = Math.min(cellH, meta.height - top);

    const tile = sharp(srcPath).extract({ left, top, width: w, height: h });
    const keyed = await chromaKeyBuffer(tile, {
      mode: cell.mode ?? mode,
      removeInteriorHoles: cell.removeInteriorHoles ?? true,
    });
    await saveNormalizedSprite(
      keyed,
      path.join(OUT_ROOT, cell.out),
      cell.targetW ?? 220,
      cell.targetH ?? 220,
      cell.paddingRatio ?? 0.05,
    );
  }
}

async function main() {
  console.log(`[odyssey-art] Reading raw assets from: ${RAW_DIR}`);
  console.log(`[odyssey-art] Writing WebP assets to:  ${OUT_ROOT}\n`);

  // 1. Hero key art
  const heroSrc = path.join(RAW_DIR, 'hero-fendouzhe-abyss.jpg');
  if (fs.existsSync(heroSrc)) {
    const heroOut = path.join(OUT_ROOT, 'sectors/hero-fendouzhe-abyss.webp');
    ensureDir(path.dirname(heroOut));
    await sharp(heroSrc)
      .resize(1440, 810, { fit: 'cover', kernel: 'lanczos3' })
      .webp({ quality: 86, effort: 5 })
      .toFile(heroOut);
    console.log(`  ✓ ${path.relative(process.cwd(), heroOut)} (1440x810)`);
  }

  // 2. Five panoramic sector backgrounds (seamless horizontal loop)
  console.log('\n[1/5] Processing 5 panoramic sector backgrounds...');
  const panoramas = [
    ['bg-shallow-bay.jpg', 'sectors/bg-shallow-bay.webp'],
    ['bg-thermocline-shelf.jpg', 'sectors/bg-thermocline-shelf.webp'],
    ['bg-abyssal-trench.jpg', 'sectors/bg-abyssal-trench.webp'],
    ['bg-hydrothermal-vent.jpg', 'sectors/bg-hydrothermal-vent.webp'],
    ['bg-polar-ice-rift.jpg', 'sectors/bg-polar-ice-rift.webp'],
  ];
  for (const [raw, out] of panoramas) {
    await processSeamlessPanorama(raw, path.join(OUT_ROOT, out), 1440, 720);
  }

  // 3. Rock / ice / dry-dock textures (3x2 grid)
  console.log('\n[2/5] Processing 6 tileable rock/ice/dry-dock textures...');
  const rockSheet = path.join(RAW_DIR, 'sheet-rock-textures.jpg');
  if (fs.existsSync(rockSheet)) {
    const meta = await sharp(rockSheet).metadata();
    const cellW = Math.floor(meta.width / 3);
    const cellH = Math.floor(meta.height / 2);
    const insetX = Math.round(cellW * 0.03);
    const insetY = Math.round(cellH * 0.03);
    const rockCells = [
      { col: 0, row: 0, out: 'sectors/rock-shallow-bay.webp' },
      { col: 1, row: 0, out: 'sectors/rock-thermocline-shelf.webp' },
      { col: 2, row: 0, out: 'sectors/rock-abyssal-trench.webp' },
      { col: 0, row: 1, out: 'sectors/rock-hydrothermal-vent.webp' },
      { col: 1, row: 1, out: 'sectors/rock-polar-ice-rift.webp' },
      { col: 2, row: 1, out: 'sectors/rock-drydock.webp' },
    ];
    for (const c of rockCells) {
      const tile = sharp(rockSheet).extract({
        left: c.col * cellW + insetX,
        top: c.row * cellH + insetY,
        width: cellW - insetX * 2,
        height: cellH - insetY * 2,
      });
      await makeTileableTexture(tile, path.join(OUT_ROOT, c.out), 256);
    }
  }

  // 4. Evo 1..5 submersible hulls (uniform 512x256 transparent WebP)
  console.log('\n[3/5] Processing 5 submersible hull evolutions...');
  const hulls = [
    { raw: 'hull-evo-1.jpg', out: 'submersible/hull-evo-1.webp', mode: 'magenta', removeInteriorHoles: true },
    { raw: 'hull-evo-2.jpg', out: 'submersible/hull-evo-2.webp', mode: 'magenta', removeInteriorHoles: true },
    { raw: 'hull-evo-3.jpg', out: 'submersible/hull-evo-3.webp', mode: 'green', removeInteriorHoles: true },
    { raw: 'hull-evo-4.jpg', out: 'submersible/hull-evo-4.webp', mode: 'magenta', removeInteriorHoles: true },
    { raw: 'hull-evo-5.jpg', out: 'submersible/hull-evo-5.webp', mode: 'magenta', removeInteriorHoles: true },
  ];
  for (const hull of hulls) {
    const srcPath = path.join(RAW_DIR, hull.raw);
    if (!fs.existsSync(srcPath)) {
      console.warn(`  ! Skip missing hull: ${hull.raw}`);
      continue;
    }
    const keyed = await chromaKeyBuffer(sharp(srcPath), {
      mode: hull.mode,
      removeInteriorHoles: hull.removeInteriorHoles,
    });
    await saveNormalizedSprite(keyed, path.join(OUT_ROOT, hull.out), 512, 256, 0.04);
  }

  // 5. Submersible modular attachments (3x2 sheet)
  console.log('\n[4/5] Processing 6 submersible modular attachments...');
  await sliceSpriteGrid(
    'sheet-submersible-modules.jpg',
    3,
    2,
    [
      { col: 0, row: 0, out: 'submersible/canard-lead.webp', targetW: 192, targetH: 128 },
      { col: 1, row: 0, out: 'submersible/canard-lag.webp', targetW: 192, targetH: 128 },
      { col: 2, row: 0, out: 'submersible/canard-lead-lag.webp', targetW: 192, targetH: 128 },
      { col: 0, row: 1, out: 'submersible/module-vfb.webp', targetW: 192, targetH: 96 },
      { col: 1, row: 1, out: 'submersible/module-pumpjet.webp', targetW: 192, targetH: 128 },
      { col: 2, row: 1, out: 'submersible/module-arm.webp', targetW: 224, targetH: 128 },
    ],
    'magenta',
  );

  // 6. Five sector coral/reef/vent/icicle/creature prop sheets (2x2 each)
  console.log('\n[5/5] Processing 5 sector environmental prop & marine-life sheets...');
  await sliceSpriteGrid(
    'sheet-props-shallow.jpg',
    2,
    2,
    [
      { col: 0, row: 0, out: 'props/shallow-staghorn.webp', targetW: 220, targetH: 220 },
      { col: 1, row: 0, out: 'props/shallow-seafan.webp', targetW: 220, targetH: 220 },
      { col: 0, row: 1, out: 'props/shallow-kelp.webp', targetW: 220, targetH: 240 },
      { col: 1, row: 1, out: 'props/shallow-turtle.webp', targetW: 220, targetH: 140 },
    ],
    'green',
  );

  await sliceSpriteGrid(
    'sheet-props-thermocline.jpg',
    2,
    2,
    [
      { col: 0, row: 0, out: 'props/thermocline-sponge.webp', targetW: 220, targetH: 220 },
      { col: 1, row: 0, out: 'props/thermocline-crinoid.webp', targetW: 220, targetH: 220 },
      { col: 0, row: 1, out: 'props/thermocline-shipwreck.webp', targetW: 240, targetH: 180 },
      { col: 1, row: 1, out: 'props/thermocline-jellyfish.webp', targetW: 180, targetH: 240 },
    ],
    'magenta',
  );

  await sliceSpriteGrid(
    'sheet-props-abyssal.jpg',
    2,
    2,
    [
      { col: 0, row: 0, out: 'props/abyssal-combjelly.webp', targetW: 180, targetH: 240 },
      { col: 1, row: 0, out: 'props/abyssal-seapen.webp', targetW: 220, targetH: 220 },
      { col: 0, row: 1, out: 'props/abyssal-basaltspire.webp', targetW: 220, targetH: 220 },
      { col: 1, row: 1, out: 'props/abyssal-anglerfish.webp', targetW: 220, targetH: 160 },
    ],
    'magenta',
  );

  await sliceSpriteGrid(
    'sheet-props-hydrothermal.jpg',
    2,
    2,
    [
      { col: 0, row: 0, out: 'props/hydrothermal-smoker.webp', targetW: 220, targetH: 240 },
      { col: 1, row: 0, out: 'props/hydrothermal-tubeworm.webp', targetW: 220, targetH: 220 },
      { col: 0, row: 1, out: 'props/hydrothermal-ventrock.webp', targetW: 220, targetH: 180 },
      { col: 1, row: 1, out: 'props/hydrothermal-shrimp.webp', targetW: 192, targetH: 128 },
    ],
    'green',
  );

  await sliceSpriteGrid(
    'sheet-props-polar.jpg',
    2,
    2,
    [
      { col: 0, row: 0, out: 'props/polar-icicle.webp', targetW: 220, targetH: 220 },
      { col: 1, row: 0, out: 'props/polar-crystal.webp', targetW: 220, targetH: 220 },
      { col: 0, row: 1, out: 'props/polar-seaangel.webp', targetW: 180, targetH: 180 },
      { col: 1, row: 1, out: 'props/polar-beacon.webp', targetW: 240, targetH: 240 },
    ],
    'magenta',
  );

  console.log('\n[odyssey-art] Done!');
}

main().catch((error) => {
  console.error('[odyssey-art] Failed:', error);
  process.exit(1);
});
