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
import {
  cloudThresholds, getProceduralCloudNoiseTexture, CLOUD_FADE_END, CLOUD_FADE_START,
  CLOUD_PROJECTION_BIAS, CLOUD_SCALE, HORIZON_HAZE, SKY_DEPTH,
} from './sky-textures';

export {
  createProceduralSkyRadianceTexture,
  getCachedProceduralSkyTexture,
  getProceduralCloudNoiseTexture,
  retainProceduralSkyTextureCache,
  releaseProceduralSkyTextureCache,
  disposeProceduralSkyTextureCache,
} from './sky-textures';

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
      pow(up, float(sky.rayleighPower * 1.35)),
    );
    const skyBase = mix(
      vec3(horizon.r, horizon.g, horizon.b),
      upperBand,
      pow(float(1).sub(exp(up.mul(-SKY_DEPTH))), float(sky.rayleighPower * 0.73)),
    ).toVar();

    const belowT = smoothstep(0.0, 0.35, max(dir.y.negate(), 0.0));
    skyBase.assign(mix(skyBase, vec3(nadir.r, nadir.g, nadir.b), belowT));

    const hazeGlow = exp(abs(dir.y).negate().mul(sky.hazeFalloff));
    skyBase.assign(mix(skyBase, vec3(horizon.r, horizon.g, horizon.b), hazeGlow.mul(HORIZON_HAZE)));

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
    const skyCoord = dir.xz.div(max(dir.y, 0.0).add(CLOUD_PROJECTION_BIAS)).mul(clouds.altitudeScale);
    const driftMain = vec2(uTime.mul(clouds.windSpeed), uTime.mul(clouds.windSpeed * 0.28));
    const driftCirrus = vec2(uTime.mul(clouds.windSpeed * 1.65), uTime.mul(-clouds.windSpeed * 0.18));

    const warpSample = texture(cloudNoise, skyCoord.mul(0.085).add(driftMain.mul(0.06)));
    const warpOffset = warpSample.br.sub(0.5).mul(2.0);
    const pMainUv = skyCoord.mul(CLOUD_SCALE).add(driftMain.mul(0.12)).add(warpOffset.mul(0.045));

    const mainSample = texture(cloudNoise, pMainUv);
    const fine = texture(cloudNoise, pMainUv.mul(4.7).add(mainSample.ab.mul(0.048)).sub(driftMain.mul(0.23)));
    const wisps = texture(cloudNoise, pMainUv.mul(vec2(11.7, 7.8)).add(fine.br.mul(0.081)));
    const cumulusRaw = mix(mainSample.r, mainSample.g, 0.25)
      .add(fine.g.sub(0.5).mul(0.26)).add(wisps.r.sub(0.5).mul(0.14));

    const { low, high } = cloudThresholds(preset);
    const cumulusAlpha = smoothstep(low, high, cumulusRaw).mul(clouds.density);
    // 朝太阳方向再采一层云密度。在迎光边缘形成亮边，让云底保留柔和的背光。
    const upstream = texture(cloudNoise, pMainUv.add(sunDir.xz.mul(0.035))).r;
    const edgeLight = cumulusRaw.sub(upstream).mul(1.65).clamp(-0.35, 0.44);

    const pCirrusUv = skyCoord.mul(vec2(0.43, 0.14)).add(driftCirrus.mul(0.12)).add(fine.br.mul(0.035));
    const cirrusRaw = texture(cloudNoise, pCirrusUv).a;
    const cirrusAlpha = smoothstep(0.48, 0.88, cirrusRaw).mul(clouds.cirrusWeight);

    const horizonFade = smoothstep(CLOUD_FADE_START, CLOUD_FADE_END, dir.y);
    const zenithWeight = smoothstep(0.2, 0.9, dir.y);
    const combinedAlpha = cumulusAlpha.add(cirrusAlpha.mul(float(1.0).sub(cumulusAlpha)))
      .mul(horizonFade)
      .mul(preset.cloudOpacity)
      .clamp(0.0, 0.96);

    const mu = max(dot(dir, sunDir), 0.0);
    const silverLining = pow(mu, float(8.0)).mul(0.58).mul(cumulusAlpha.oneMinus());
    const shadeT = float(0.78).sub(cumulusRaw.mul(0.37)).add(zenithWeight.mul(0.18))
      .add(edgeLight).add(silverLining).clamp(0.04, 1.0);
    const cloudRgb = mix(
      vec3(shadow.r, shadow.g, shadow.b),
      vec3(lit.r, lit.g, lit.b),
      shadeT,
    );

    const sunlitEdge = edgeLight.max(0).mul(pow(mu, float(6.0))).mul(0.72);
    const litEdges = cloudRgb.add(vec3(lit.r, lit.g, lit.b).mul(sunlitEdge));
    return vec4(litEdges, combinedAlpha.mul(float(1).sub(pow(mu, 1200).mul(0.66))));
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
  const radialSegs = 1280;
  const heightSegs = 2;
  const baseDepthY = -45;
  const peakBase = preset.horizon.peakHeightMeters * (0.75 + preset.horizonY * 0.85);
  const seed = preset.horizon.ridgeSeed;
  const sil = preset.horizon.silhouette;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let col = 0; col <= radialSegs; col += 1) {
    const theta = (col / radialSegs) * Math.PI * 2;
    const ridge = 0.83 * ridgedNoise1D(theta, seed, 5)
      + 0.17 * ridgedNoise1D(theta * 4, seed + 53, 4);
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
      const pull = (1 - frac) * (190 + 250 * ridgedNoise1D(theta, seed + 17, 4));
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
  material.side = THREE.FrontSide;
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
    const ridges = texture(getProceduralCloudNoiseTexture(), dir.xz.mul(11.4).add(dir.y.mul(4.1))).rg;
    const litSlope = elev.mul(0.6).add(ridges.x.mul(0.5)).add(sunRim);
    const terrain = mix(vec3(ridgeCol.r, ridgeCol.g, ridgeCol.b), vec3(peakCol.r, peakCol.g, peakCol.b),
      litSlope.clamp(0.0, 1.0)).mul(ridges.y.mul(0.35).add(0.8));
    const faded = mix(terrain, aerialTarget, distFactor.mul(float(1.0).sub(elev.mul(0.35))));
    const baseFeather = smoothstep(-0.003, 0.0025, dir.y);
    const alpha = baseFeather.mul(preset.horizonOpacity).mul(elev.mul(0.28).add(0.72));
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
