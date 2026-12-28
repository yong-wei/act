import * as THREE from 'three';
import { createPeriodicNoise } from '../periodic-noise';

let cachedFoamNoiseTexture: THREE.DataTexture | null = null;
let cachedWaterTileNoiseTexture: THREE.DataTexture | null = null;

/**
 * 为保留水体路径（GerstnerWater / FFTOceanSurface）提供纯代码周期性泡沫噪声贴图，
 * 替代旧光栅泡沫噪声图以实现零外部纹理运行时请求。
 */
export function getProceduralFoamNoiseTexture(): THREE.DataTexture {
  if (cachedFoamNoiseTexture) return cachedFoamNoiseTexture;
  const size = 128;
  const sample1 = createPeriodicNoise(8, 1, 53.3);
  const sample7 = createPeriodicNoise(16, 7, 53.3);
  const sample19 = createPeriodicNoise(32, 19, 53.3);
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row += 1) {
    const v = row / size;
    for (let col = 0; col < size; col += 1) {
      const u = col / size;
      const n1 = sample1(u, v);
      const n2 = sample7(u, v);
      const n3 = sample19(u, v);
      const ridged = 1 - Math.abs(n2 * 2 - 1);
      const alpha = Math.min(1, Math.max(0, n1 * 0.4 + ridged * 0.35 + n3 * 0.25));
      const byte = Math.round(alpha * 255);
      const idx = (row * size + col) * 4;
      data[idx] = 240;
      data[idx + 1] = 246;
      data[idx + 2] = 250;
      data[idx + 3] = byte;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  cachedFoamNoiseTexture = tex;
  return tex;
}

/**
 * 为水面片元微法线、泡沫细节块与反射波纹提供 256×256 四通道无缝周期噪声贴图，
 * 以硬件线性滤波替代逐像素多层 `mx_noise_float` 计算。
 */
export function getWaterTileNoiseTexture(): THREE.DataTexture {
  if (cachedWaterTileNoiseTexture) return cachedWaterTileNoiseTexture;
  const size = 256;
  const sample3 = createPeriodicNoise(4, 3, 53.3);
  const sample11 = createPeriodicNoise(8, 11, 53.3);
  const sample17 = createPeriodicNoise(16, 17, 53.3);
  const sample29 = createPeriodicNoise(32, 29, 53.3);
  const sample41 = createPeriodicNoise(12, 41, 53.3);
  const sample59 = createPeriodicNoise(24, 59, 53.3);
  const sample71 = createPeriodicNoise(32, 71, 53.3);
  const sample83 = createPeriodicNoise(48, 83, 53.3);
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row += 1) {
    const v = row / size;
    for (let col = 0; col < size; col += 1) {
      const u = col / size;
      const low = sample3(u, v) * 0.65 + sample11(u, v) * 0.35;
      const mid = sample17(u, v) * 0.6 + sample29(u, v) * 0.4;
      const ridgeA = 1 - Math.abs(sample41(u, v) * 2 - 1);
      const ridgeB = 1 - Math.abs(sample59(u, v) * 2 - 1);
      const web = ridgeA * 0.65 + ridgeB * 0.35;
      const detail = sample71(u, v) * 0.5 + sample83(u, v) * 0.5;
      const idx = (row * size + col) * 4;
      data[idx] = Math.round(Math.min(1, Math.max(0, low)) * 255);
      data[idx + 1] = Math.round(Math.min(1, Math.max(0, mid)) * 255);
      data[idx + 2] = Math.round(Math.min(1, Math.max(0, web)) * 255);
      data[idx + 3] = Math.round(Math.min(1, Math.max(0, detail)) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  cachedWaterTileNoiseTexture = tex;
  return tex;
}
