import { BufferGeometry, Float32BufferAttribute } from 'three';

export const SHIP_SURFACE_CELL_METERS = 2;

/** 单一网格：船周细化，粗细边界共享顶点，没有重叠水面或 T 接缝。 */
export function createMarineSurfaceGeometry(
  domain: number,
  backgroundResolution: number,
  nearCellMeters = SHIP_SURFACE_CELL_METERS,
) {
  const half = domain / 2;
  const levels = [
    { extent: Math.min(256, half), cell: nearCellMeters },
    { extent: Math.min(512, half), cell: Math.max(4, nearCellMeters * 2) },
    { extent: half, cell: Math.max(8, domain / backgroundResolution, nearCellMeters * 4) },
  ].filter((level, i, all) => i === 0 || level.extent > all[i - 1].extent);
  const positions: number[] = [], indices: number[] = [], vertices = new Map<number, number>();
  const vertex = (x: number, z: number) => {
    // 顶点落在以半个最小单元为步长的格点上，避免在热循环中分配字符串。
    const key = (x + half) * (domain + 2) * 2 / nearCellMeters + (z + half);
    const old = vertices.get(key);
    if (old !== undefined) return old;
    const id = positions.length / 3; vertices.set(key, id); positions.push(x, 0, z); return id;
  };
  for (let level = 0; level < levels.length; level++) {
    const { extent, cell } = levels[level];
    const inner = level ? levels[level - 1].extent : 0;
    const fine = level ? levels[level - 1].cell : cell;
    for (let z = -extent; z < extent; z += cell) for (let x = -extent; x < extent; x += cell) {
      if (inner && x >= -inner && x < inner && z >= -inner && z < inner) continue;
      const corners = [[x, z], [x, z + cell], [x + cell, z + cell], [x + cell, z]];
      const edge: number[] = [];
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4];
        edge.push(vertex(a[0], a[1]));
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const shared = inner && ((Math.abs(mx) === inner && Math.abs(mz) < inner)
          || (Math.abs(mz) === inner && Math.abs(mx) < inner));
        if (shared) for (let offset = fine; offset < cell; offset += fine) {
          edge.push(vertex(a[0] + (b[0] - a[0]) * offset / cell, a[1] + (b[1] - a[1]) * offset / cell));
        }
      }
      if (edge.length === 4) indices.push(edge[0], edge[1], edge[2], edge[0], edge[2], edge[3]);
      else {
        const center = vertex(x + cell / 2, z + cell / 2);
        for (let i = 0; i < edge.length; i++) indices.push(center, edge[i], edge[(i + 1) % edge.length]);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

/** 与近场同心的四边环，中央无三角形。四边的内圈顶点逐点接上近场，避免远海覆盖浪谷。 */
export function createMarineFarGeometry(domain: number, segments: number) {
  const half = domain / 2;
  const horizon = 30000;
  const positions: number[] = [], indices: number[] = [];
  const coordinates = (x: number, z: number) => {
    positions.push(x * half, 0, z * half, x * horizon, 0, z * horizon);
  };
  for (let i = 0; i < segments; i++) {
    const step = 2 * i / segments;
    coordinates(-1, step - 1);
  }
  for (let i = 0; i < segments; i++) coordinates(2 * i / segments - 1, 1);
  for (let i = 0; i < segments; i++) coordinates(1, 1 - 2 * i / segments);
  for (let i = 0; i < segments; i++) coordinates(1 - 2 * i / segments, -1);
  for (let i = 0; i < 8 * segments; i += 2) {
    const next = (i + 2) % (8 * segments);
    indices.push(i, i + 1, next + 1, i, next + 1, next);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
