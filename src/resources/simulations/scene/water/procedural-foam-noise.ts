import * as THREE from 'three';

let cachedFoamNoiseTexture: THREE.DataTexture | null = null;
let cachedWaterTileNoiseTexture: THREE.DataTexture | null = null;

function hash2Periodic(ix: number, iy: number, period: number, seed: number): number {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  const v = Math.sin(px * 127.1 + py * 311.7 + seed * 53.3) * 43758.5453123;
  return v - Math.floor(v);
}

function periodicNoise(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2Periodic(ix, iy, cells, seed);
  const b = hash2Periodic(ix + 1, iy, cells, seed);
  const c = hash2Periodic(ix, iy + 1, cells, seed);
  const d = hash2Periodic(ix + 1, iy + 1, cells, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * 为保留水体路径（GerstnerWater / FFTOceanSurface）提供纯代码周期性泡沫噪声贴图，
 * 替代旧光栅泡沫噪声图以实现零外部纹理运行时请求。
 */
export function getProceduralFoamNoiseTexture(): THREE.DataTexture {
  if (cachedFoamNoiseTexture) return cachedFoamNoiseTexture;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row += 1) {
    const v = row / size;
    for (let col = 0; col < size; col += 1) {
      const u = col / size;
      const n1 = periodicNoise(u, v, 8, 1);
      const n2 = periodicNoise(u, v, 16, 7);
      const n3 = periodicNoise(u, v, 32, 19);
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
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row += 1) {
    const v = row / size;
    for (let col = 0; col < size; col += 1) {
      const u = col / size;
      const low = periodicNoise(u, v, 4, 3) * 0.65 + periodicNoise(u, v, 8, 11) * 0.35;
      const mid = periodicNoise(u, v, 16, 17) * 0.6 + periodicNoise(u, v, 32, 29) * 0.4;
      const ridgeA = 1 - Math.abs(periodicNoise(u, v, 12, 41) * 2 - 1);
      const ridgeB = 1 - Math.abs(periodicNoise(u, v, 24, 59) * 2 - 1);
      const web = ridgeA * 0.65 + ridgeB * 0.35;
      const detail = periodicNoise(u, v, 32, 71) * 0.5 + periodicNoise(u, v, 48, 83) * 0.5;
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
