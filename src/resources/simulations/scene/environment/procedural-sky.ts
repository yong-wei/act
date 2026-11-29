import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import {
  Fn,
  abs,
  dot,
  exp,
  float,
  max,
  mix,
  normalize,
  positionLocal,
  pow,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';

import type { SceneEnvironmentPreset } from './environment-presets';
import { worldSunDirection } from './environment-radiance';

const proceduralSkyTextureCache = new Map<string, THREE.DataTexture>();
let proceduralCloudNoiseTexture: THREE.DataTexture | null = null;
let proceduralSkyCacheRefCount = 0;
const _skyColorScratch = new THREE.Color();

function hexToLinearRgb(hex: number | string): [number, number, number] {
  _skyColorScratch.set(hex);
  return [_skyColorScratch.r, _skyColorScratch.g, _skyColorScratch.b];
}

function periodicHash2D(ix: number, iz: number, period: number, seed: number): number {
  const px = ((ix % period) + period) % period;
  const pz = ((iz % period) + period) % period;
  const n = Math.sin(px * 127.1 + pz * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicValueNoise2D(x: number, z: number, period: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = periodicHash2D(ix, iz, period, seed);
  const b = periodicHash2D(ix + 1, iz, period, seed);
  const c = periodicHash2D(ix, iz + 1, period, seed);
  const d = periodicHash2D(ix + 1, iz + 1, period, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function periodicFbm2D(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
  gain = 0.52,
): number {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i += 1) {
    sum += periodicValueNoise2D(u * period, v * period, period, seed + i * 31) * amp;
    norm += amp;
    amp *= gain;
    period *= 2;
  }
  return sum / Math.max(norm, 1e-6);
}

export function getProceduralCloudNoiseTexture(): THREE.DataTexture {
  if (proceduralCloudNoiseTexture) return proceduralCloudNoiseTexture;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cumulus = periodicFbm2D(u, v, 6, 4, 17, 0.52);
      const detail = periodicFbm2D(u, v, 16, 2, 83, 0.5);
      const warp = periodicValueNoise2D(u * 5, v * 5, 5, 149);
      const cirrus = periodicFbm2D(u, v, 8, 3, 223, 0.5);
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

function hash2D(x: number, z: number, seed: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedNoise1D(angle: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 3;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    const cx = Math.cos(angle * freq + seed * 0.37) * freq;
    const cz = Math.sin(angle * freq + seed * 0.91) * freq;
    const v = 1 - Math.abs(valueNoise2D(cx, cz, seed + i * 19) * 2 - 1);
    sum += v * v * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / Math.max(norm, 1e-6);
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
  const rayleighPowerUpper = sky.rayleighPower * 1.6;
  const data = new Uint8Array(width * height * 4);

  for (let row = 0; row < height; row += 1) {
    const v = (row + 0.5) / height;
    const elev = (v - 0.5) * Math.PI;
    const dy = Math.sin(elev);
    const cosElev = Math.cos(elev);

    const up = dy > 0 ? dy : 0;
    const tUpper = Math.pow(up, rayleighPowerUpper);
    const tBase = Math.pow(up, sky.rayleighPower);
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
    const hazeWeight = hazeGlow * 0.42;
    baseR += (hr - baseR) * hazeWeight;
    baseG += (hg - baseG) * hazeWeight;
    baseB += (hb - baseB) * hazeWeight;
    const mieBase = sky.mieIntensity * (0.35 + 0.65 * hazeGlow);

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
      data[idx] = srgbFloatToByte(baseR + mer * solarBoost);
      data[idx + 1] = srgbFloatToByte(baseG + meg * solarBoost);
      data[idx + 2] = srgbFloatToByte(baseB + meb * solarBoost);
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

/**
 * 纯代码 TSL 物理大气散射穹顶材质（Rayleigh + Mie + 太阳盘，兼容 WebGPU 与 WebGL2）。
 */
export function createProceduralSkyMaterial(preset: SceneEnvironmentPreset): MeshBasicNodeMaterial {
  const { sky } = preset;
  const sunVec = worldSunDirection(preset);
  const zenith = new THREE.Color(sky.zenithColor);
  const mid = new THREE.Color(sky.midSkyColor);
  const horizon = new THREE.Color(sky.horizonColor);
  const nadir = new THREE.Color(sky.nadirColor);
  const mieCol = new THREE.Color(sky.mieColor);

  const cosInner = Math.cos(sky.sunDiskSize);
  const cosOuter = Math.cos(sky.sunDiskSize * 2.4);

  const material = new MeshBasicNodeMaterial();
  material.side = THREE.BackSide;
  material.depthWrite = false;
  material.fog = false;
  material.toneMapped = false;
  material.transparent = preset.skyOpacity < 0.999;
  material.opacity = preset.skyOpacity;

  material.fragmentNode = Fn(() => {
    const dir = normalize(positionLocal);
    const sunDir = vec3(sunVec.x, sunVec.y, sunVec.z);
    const up = max(dir.y, 0.0);

    const upperBand = mix(
      vec3(mid.r, mid.g, mid.b),
      vec3(zenith.r, zenith.g, zenith.b),
      pow(up, float(sky.rayleighPower * 1.6)),
    );
    const skyBase = mix(
      vec3(horizon.r, horizon.g, horizon.b),
      upperBand,
      pow(up, float(sky.rayleighPower)),
    ).toVar();

    const belowT = smoothstep(0.0, 0.35, max(dir.y.negate(), 0.0));
    skyBase.assign(mix(skyBase, vec3(nadir.r, nadir.g, nadir.b), belowT));

    const hazeGlow = exp(abs(dir.y).negate().mul(sky.hazeFalloff));
    skyBase.assign(mix(skyBase, vec3(horizon.r, horizon.g, horizon.b), hazeGlow.mul(0.42)));

    const mu = max(dot(dir, sunDir), 0.0);
    const mie = pow(mu, float(sky.mieExponent)).mul(sky.mieIntensity).mul(float(0.35).add(hazeGlow.mul(0.65)));
    const disk = smoothstep(cosOuter, cosInner, mu).mul(sky.sunDiskIntensity);
    const solar = vec3(mieCol.r, mieCol.g, mieCol.b).mul(mie.add(disk));

    return vec4(skyBase.add(solar), float(preset.skyOpacity));
  })();

  return material;
}

/**
 * 纯代码 TSL 多层程序化云穹顶（积云 + 卷云双层域名扭曲 FBM，天顶无空洞，随时间平滑漂移）。
 */
export function createProceduralCloudMaterial(preset: SceneEnvironmentPreset) {
  const { clouds } = preset;
  const sunVec = worldSunDirection(preset);
  const lit = new THREE.Color(clouds.litColor);
  const shadow = new THREE.Color(clouds.shadowColor);
  const cloudNoise = getProceduralCloudNoiseTexture();
  const uTime = uniform(0);

  const material = new MeshBasicNodeMaterial();
  material.side = THREE.BackSide;
  material.transparent = true;
  material.depthWrite = false;
  material.fog = false;
  material.toneMapped = false;

  material.fragmentNode = Fn(() => {
    const dir = normalize(positionLocal);
    const sunDir = vec3(sunVec.x, sunVec.y, sunVec.z);

    // 天顶连续共形投影：dir.y = 1（90°天顶）连续平滑，无极点空洞与挤压。
    const skyCoord = dir.xz.div(max(dir.y, 0.0).add(0.24)).mul(clouds.altitudeScale);
    const driftMain = vec2(uTime.mul(clouds.windSpeed), uTime.mul(clouds.windSpeed * 0.28));
    const driftCirrus = vec2(uTime.mul(clouds.windSpeed * 1.65), uTime.mul(-clouds.windSpeed * 0.18));

    const warpSample = texture(cloudNoise, skyCoord.mul(0.085).add(driftMain.mul(0.06)));
    const warpOffset = warpSample.br.sub(0.5).mul(2.0);
    const pMainUv = skyCoord.mul(0.14).add(driftMain.mul(0.12)).add(warpOffset.mul(0.045));

    const mainSample = texture(cloudNoise, pMainUv);
    const cumulusRaw = mix(mainSample.r, mainSample.g, 0.25);

    const lowThresh = Math.max(0.05, 1.0 - clouds.coverage - clouds.softness * 0.5);
    const highThresh = Math.min(0.98, 1.0 - clouds.coverage + clouds.softness * 0.65);
    const cumulusAlpha = smoothstep(lowThresh, highThresh, cumulusRaw).mul(clouds.density);

    const pCirrusUv = skyCoord.mul(vec2(0.32, 0.11)).add(driftCirrus.mul(0.12));
    const cirrusRaw = texture(cloudNoise, pCirrusUv).a;
    const cirrusAlpha = smoothstep(0.48, 0.88, cirrusRaw).mul(clouds.cirrusWeight);

    const horizonFade = smoothstep(0.015, 0.19, dir.y);
    const zenithWeight = smoothstep(0.2, 0.9, dir.y);
    const combinedAlpha = cumulusAlpha.add(cirrusAlpha.mul(float(1.0).sub(cumulusAlpha)))
      .mul(horizonFade)
      .mul(preset.cloudOpacity)
      .clamp(0.0, 0.96);

    const mu = max(dot(dir, sunDir), 0.0);
    const silverLining = pow(mu, float(5.0)).mul(0.38);
    const shadeT = cumulusRaw.mul(0.75).add(zenithWeight.mul(0.25)).add(silverLining).clamp(0.0, 1.0);
    const cloudRgb = mix(
      vec3(shadow.r, shadow.g, shadow.b),
      vec3(lit.r, lit.g, lit.b),
      shadeT,
    );

    return vec4(cloudRgb, combinedAlpha);
  })();

  return { material, uTime };
}

/**
 * 纯代码 3D 远景海岸山脉与岛链（替代 env-*-alpha.webp 广告牌，按预设轮廓与大气雾融合）。
 */
export function createProceduralHorizonRing(preset: SceneEnvironmentPreset): {
  geometry: THREE.BufferGeometry;
  material: MeshBasicNodeMaterial;
  dispose: () => void;
} {
  const radius = 9100 * preset.scale;
  const radialSegs = 240;
  const heightSegs = 4;
  const baseDepthY = -45;
  const peakBase = preset.horizon.peakHeightMeters * (0.75 + preset.horizonY * 0.85);
  const seed = preset.horizon.ridgeSeed;
  const sil = preset.horizon.silhouette;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let col = 0; col <= radialSegs; col += 1) {
    const theta = (col / radialSegs) * Math.PI * 2;
    const ridge = ridgedNoise1D(theta, seed, 4);
    const archMod = 0.5 + 0.5 * Math.sin(theta * 3 + seed * 0.21);
    const islandGate = sil === 'island-chain'
      ? Math.max(0, Math.sin(theta * 5 + seed * 0.13) * 0.72 + Math.cos(theta * 2 - seed * 0.07) * 0.45)
      : sil === 'rocky-stacks'
        ? Math.max(0, Math.sin(theta * 7 + seed * 0.19) * 0.8 + 0.15)
        : 0.42 + 0.58 * archMod;

    let topY = peakBase * ridge * Math.max(0, islandGate);
    if (sil === 'coastal-city' && topY > 12) {
      const cityBlock = Math.floor(((col % 18) / 18) * 5) / 5;
      topY = Math.max(topY * 0.85, peakBase * 0.42 * archMod * (0.4 + 0.6 * cityBlock));
    } else if (sil === 'harbor-coast') {
      topY *= 0.88;
    }

    const submerged = topY <= 10;
    const effectiveTop = submerged ? -95 : topY;
    const effectiveBase = submerged ? -110 : baseDepthY;

    for (let ring = 0; ring <= heightSegs; ring += 1) {
      const frac = ring / heightSegs;
      const y = effectiveBase + (effectiveTop - effectiveBase) * frac;
      const pull = (1 - frac) * 260;
      const rx = Math.cos(theta) * (radius + pull);
      const rz = Math.sin(theta) * (radius + pull);
      positions.push(rx, y, rz);
    }
  }

  const stride = heightSegs + 1;
  for (let col = 0; col < radialSegs; col += 1) {
    for (let ring = 0; ring < heightSegs; ring += 1) {
      const a = col * stride + ring;
      const b = (col + 1) * stride + ring;
      const c = (col + 1) * stride + (ring + 1);
      const d = col * stride + (ring + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const ridgeCol = new THREE.Color(preset.horizon.ridgeColor);
  const peakCol = new THREE.Color(preset.horizon.peakColor);
  const fogCol = new THREE.Color(preset.fog.color);
  const horizonCol = new THREE.Color(preset.sky.horizonColor);
  const sunVec = worldSunDirection(preset);

  const material = new MeshBasicNodeMaterial();
  material.side = THREE.DoubleSide;
  material.transparent = true;
  material.depthWrite = false;
  material.fog = false;
  material.toneMapped = false;

  const distFactor = smoothstep(0.0, 1.0, float(preset.horizon.hazeBlend));
  const aerialTarget = mix(vec3(horizonCol.r, horizonCol.g, horizonCol.b), vec3(fogCol.r, fogCol.g, fogCol.b), 0.55);

  material.fragmentNode = Fn(() => {
    const dir = normalize(positionLocal);
    const sunDir = vec3(sunVec.x, sunVec.y, sunVec.z);
    const sunRim = max(dot(dir, sunDir), 0.0).mul(0.28);
    const elev = smoothstep(-0.002, 0.032, dir.y);
    const terrain = mix(vec3(ridgeCol.r, ridgeCol.g, ridgeCol.b), vec3(peakCol.r, peakCol.g, peakCol.b), elev.add(sunRim).clamp(0.0, 1.0));
    const faded = mix(terrain, aerialTarget, distFactor.mul(float(1.0).sub(elev.mul(0.35))));
    const baseFeather = smoothstep(-0.003, 0.0025, dir.y);
    const alpha = baseFeather.mul(preset.horizonOpacity);
    return vec4(faded, alpha);
  })();

  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
