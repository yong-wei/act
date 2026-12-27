import * as THREE from 'three';
import type { SceneEnvironmentPreset } from './environment-presets';
import { createPeriodicNoise } from '../periodic-noise';
import { worldSunDirection } from './environment-radiance';

const proceduralSkyTextureCache = new Map<string, THREE.DataTexture>();
let proceduralCloudNoiseTexture: THREE.DataTexture | null = null;
let proceduralSkyCacheRefCount = 0;
const _skyColorScratch = new THREE.Color();
export const HORIZON_HAZE = 0.22;
export const CLOUD_PROJECTION_BIAS = 0.16;
export const CLOUD_SCALE = 0.21;
export const CLOUD_FADE_START = 0.006;
export const CLOUD_FADE_END = 0.085;
export const SKY_DEPTH = 4.3;

export function cloudThresholds({ clouds }: SceneEnvironmentPreset) {
  const center = 0.5 + (0.5 - clouds.coverage) * 0.67;
  return {
    low: Math.max(0.03, center - clouds.softness * 0.33),
    high: Math.min(0.98, center + clouds.softness * 0.32),
  };
}

function hexToLinearRgb(hex: number | string): [number, number, number] {
  _skyColorScratch.set(hex);
  return [_skyColorScratch.r, _skyColorScratch.g, _skyColorScratch.b];
}

function createCloudNoise(base: number, octaves: number, seed: number, gain: number) {
  const layers = Array.from({ length: octaves }, (_, i) => createPeriodicNoise(base * 2 ** i, seed + i * 31, 74.7));
  return (u: number, v: number) => {
    let sum = 0, amp = 1, norm = 0;
    for (const sample of layers) {
      sum += sample(u, v) * amp;
      norm += amp;
      amp *= gain;
    }
    return sum / norm;
  };
}

export function getProceduralCloudNoiseTexture(): THREE.DataTexture {
  if (proceduralCloudNoiseTexture) return proceduralCloudNoiseTexture;
  const size = 256;
  const mainField = createCloudNoise(6, 4, 17, 0.52);
  const detailField = createCloudNoise(16, 2, 83, 0.5);
  const warpField = createPeriodicNoise(5, 149, 74.7);
  const cirrusField = createCloudNoise(8, 3, 223, 0.5);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cumulus = mainField(u, v);
      const detail = detailField(u, v);
      const warp = warpField(u, v);
      const cirrus = cirrusField(u, v);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(Math.min(1, Math.max(0, cumulus)) * 255);
      data[idx + 1] = Math.round(Math.min(1, Math.max(0, detail)) * 255);
      data[idx + 2] = Math.round(Math.min(1, Math.max(0, warp)) * 255);
      data[idx + 3] = Math.round(Math.min(1, Math.max(0, cirrus)) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  proceduralCloudNoiseTexture = tex;
  return tex;
}

function srgbFloatToByte(linear: number): number {
  const clamped = Math.min(1, Math.max(0, linear));
  const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(255 * Math.min(1, Math.max(0, srgb)));
}

/**
 * 合成与 TSL 天空半球同源的等距柱状程序化天空辐射贴图，供 PMREM IBL 与水体反射复用（零外部 .webp）。
 */
export function createProceduralSkyRadianceTexture(
  preset: SceneEnvironmentPreset,
  width = 256,
  height = 128,
): THREE.DataTexture {
  const { sky } = preset;
  const sunDir = worldSunDirection(preset);
  const [zr, zg, zb] = hexToLinearRgb(sky.zenithColor);
  const [mr, mg, mb] = hexToLinearRgb(sky.midSkyColor);
  const [hr, hg, hb] = hexToLinearRgb(sky.horizonColor);
  const [nr, ng, nb] = hexToLinearRgb(sky.nadirColor);
  const [mer, meg, meb] = hexToLinearRgb(sky.mieColor);

  const cosInner = Math.cos(sky.sunDiskSize);
  const cosOuter = Math.cos(sky.sunDiskSize * 2.4);
  const rayleighPowerUpper = sky.rayleighPower * 1.35;
  // 环境反射采用起始时刻相同的积云分布。高频阴影与云层漂移只在天穹着色，避免逐帧重算 PMREM。
  const cloudMap = getProceduralCloudNoiseTexture().image;
  const field = cloudMap.data as Uint8Array;
  const cloudAt = (u: number, v: number) => {
    const x = Math.floor((u - Math.floor(u)) * cloudMap.width);
    const y = Math.floor((v - Math.floor(v)) * cloudMap.height);
    return 4 * (x + y * cloudMap.width);
  };
  const [lr, lg, lb] = hexToLinearRgb(preset.clouds.litColor);
  const [sr, sg, sb] = hexToLinearRgb(preset.clouds.shadowColor);
  const { low, high } = cloudThresholds(preset);
  const bandPower = sky.rayleighPower * 0.73;
  const data = new Uint8Array(width * height * 4);

  for (let row = 0; row < height; row += 1) {
    const v = (row + 0.5) / height;
    const elev = (v - 0.5) * Math.PI;
    const dy = Math.sin(elev);
    const cosElev = Math.cos(elev);

    const up = dy > 0 ? dy : 0;
    const tUpper = Math.pow(up, rayleighPowerUpper);
    const tBase = Math.pow(1 - Math.exp(-up * SKY_DEPTH), bandPower);
    const upperR = mr + (zr - mr) * tUpper;
    const upperG = mg + (zg - mg) * tUpper;
    const upperB = mb + (zb - mb) * tUpper;
    let baseR = hr + (upperR - hr) * tBase;
    let baseG = hg + (upperG - hg) * tBase;
    let baseB = hb + (upperB - hb) * tBase;

    if (dy < 0) {
      const belowT = THREE.MathUtils.smoothstep(-dy, 0, 0.35);
      baseR += (nr - baseR) * belowT;
      baseG += (ng - baseG) * belowT;
      baseB += (nb - baseB) * belowT;
    }

    const hazeGlow = Math.exp(-Math.abs(dy) * sky.hazeFalloff);
    const hazeWeight = hazeGlow * HORIZON_HAZE;
    baseR += (hr - baseR) * hazeWeight;
    baseG += (hg - baseG) * hazeWeight;
    baseB += (hb - baseB) * hazeWeight;
    const mieBase = sky.mieIntensity * (0.35 + 0.65 * hazeGlow);

    const scale = preset.clouds.altitudeScale / (up + CLOUD_PROJECTION_BIAS);
    const opacity = THREE.MathUtils.smoothstep(dy, CLOUD_FADE_START, CLOUD_FADE_END)
      * preset.clouds.density * preset.cloudOpacity;
    for (let col = 0; col < width; col += 1) {
      const u = (col + 0.5) / width;
      const phi = (u - 0.5) * Math.PI * 2;
      const dx = cosElev * Math.cos(phi);
      const dz = cosElev * Math.sin(phi);
      const mu = Math.max(0, dx * sunDir.x + dy * sunDir.y + dz * sunDir.z);
      const mie = mieBase * Math.pow(mu, sky.mieExponent);
      const disk = THREE.MathUtils.smoothstep(mu, cosOuter, cosInner) * sky.sunDiskIntensity;
      const solarBoost = mie + disk;
      const idx = (row * width + col) * 4;
      let cloud = 0, shade = 0;
      if (opacity > 0) {
        const u = dx * scale, v = dz * scale;
        const warp = cloudAt(u * 0.085, v * 0.085);
        const main = cloudAt(u * CLOUD_SCALE + (field[warp + 2] / 255 - 0.5) * 0.09,
          v * CLOUD_SCALE + (field[warp] / 255 - 0.5) * 0.09);
        const raw = (0.75 * field[main] + 0.25 * field[main + 1]) / 255;
        cloud = opacity * THREE.MathUtils.smoothstep(raw, low, high);
        shade = Math.min(1, 0.78 - 0.37 * raw + 0.18 * up + 0.22 * mu ** 5);
      }
      data[idx] = srgbFloatToByte((baseR + mer * solarBoost) * (1 - cloud) + (sr + (lr - sr) * shade) * cloud);
      data[idx + 1] = srgbFloatToByte((baseG + meg * solarBoost) * (1 - cloud) + (sg + (lg - sg) * shade) * cloud);
      data[idx + 2] = srgbFloatToByte((baseB + meb * solarBoost) * (1 - cloud) + (sb + (lb - sb) * shade) * cloud);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function getCachedProceduralSkyTexture(preset: SceneEnvironmentPreset): THREE.DataTexture {
  let cached = proceduralSkyTextureCache.get(preset.id);
  if (!cached) {
    cached = createProceduralSkyRadianceTexture(preset);
    proceduralSkyTextureCache.set(preset.id, cached);
  }
  return cached;
}

export function retainProceduralSkyTextureCache(): void {
  proceduralSkyCacheRefCount += 1;
}

export function releaseProceduralSkyTextureCache(): void {
  proceduralSkyCacheRefCount = Math.max(0, proceduralSkyCacheRefCount - 1);
  if (proceduralSkyCacheRefCount === 0) {
    disposeProceduralSkyTextureCache();
  }
}

export function disposeProceduralSkyTextureCache(): void {
  for (const tex of proceduralSkyTextureCache.values()) {
    tex.dispose();
  }
  proceduralSkyTextureCache.clear();
  if (proceduralCloudNoiseTexture) {
    proceduralCloudNoiseTexture.dispose();
    proceduralCloudNoiseTexture = null;
  }
}
