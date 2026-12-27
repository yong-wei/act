import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

let slopes: DataTexture | undefined;

/**
 * 风纹的两个斜率频带打包成 RG / BA。只调制水面光照，绝不进入位移、船体姿态或海况采样。
 * 波数为整数，整张纹理在两个方向上都严格周期延拓。每个频率查同一个余弦表。
 */
export function getCapillarySlopeTexture(): DataTexture {
  if (slopes) return slopes;
  const size = 256;
  const mask = size - 1;
  const table = Float32Array.from({ length: size }, (_, i) => Math.cos((i * 2 * Math.PI) / size));
  const field = new Float32Array(size * size * 4);
  for (let i = 0; i < 48; i++) {
    const small = i >= 24;
    const angle = Math.sin(2.399963 * i) * (small ? 0.92 : 0.68);
    const k = small ? 21 + ((i * 17) % 32) : 5 + ((i * 7) % 15);
    const kx = Math.round(k * Math.cos(angle));
    const kz = Math.round(k * Math.sin(angle));
    const scale = (0.74 + 0.21 * Math.sin(1.835 * i)) / Math.hypot(kx, kz);
    const dx = kx * scale,
      dz = kz * scale;
    for (let y = 0; y < size; y++) {
      let phase = kz * y + i * (i + 13) * 29;
      let j = 4 * y * size + (small ? 2 : 0);
      for (let x = 0; x < size; x++, j += 4, phase += kx) {
        const amplitude = table[phase & mask];
        field[j] += dx * amplitude;
        field[j + 1] += dz * amplitude;
      }
    }
  }
  const bytes = new Uint8ClampedArray(field.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = 127.5 + 16 * field[i];
  const texture = new DataTexture(new Uint8Array(bytes.buffer), size, size);
  texture.name = 'marine-optical-slopes';
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  slopes = texture;
  return texture;
}
