/**
 * 周期性值噪声。格点与随机种子无关的采样顺序不应改变结果。重复一行和一列，
 * 使绘制整张图时只为每个格点计算一次散列，双线性插值保持原来的精度和相位。
 */
export function createPeriodicNoise(cells: number, seed: number, seedScale: number) {
  const stride = cells + 1;
  const lattice = new Float64Array(stride * stride);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const hash = Math.sin(x * 127.1 + y * 311.7 + seed * seedScale) * 43758.5453123;
      lattice[y * stride + x] = hash - Math.floor(hash);
    }
    lattice[y * stride + cells] = lattice[y * stride];
  }
  lattice.copyWithin(cells * stride, 0, stride);
  return (u: number, v: number) => {
    const x = (u - Math.floor(u)) * cells;
    const y = (v - Math.floor(v)) * cells;
    const ix = Math.floor(x),
      iy = Math.floor(y);
    const fx = x - ix,
      fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx),
      uy = fy * fy * (3 - 2 * fy);
    const i = ix + iy * stride;
    const a = lattice[i],
      b = lattice[i + 1];
    const c = lattice[i + stride],
      d = lattice[i + stride + 1];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
}
