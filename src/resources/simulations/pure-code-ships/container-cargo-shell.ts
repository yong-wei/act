import * as THREE from 'three';

import type { PureCodeShipAssembly } from './v2.4.2/runtime/index';

export const CONTAINER_WIDTH_M = 2.438;
export const CONTAINER_HEIGHT_M = 2.896;
export const CONTAINER_ROW_PITCH_M = 2.46;
export const CONTAINER_TIER1_Z_M = 19.698;
export const CONTAINER_TIER_PITCH_M = 2.946;
export const CONTAINER_BAY_CENTERS_X = [
  -181, -167.5, -154, -140.5, -110, -96.5, -83, -69.5, -56, -42.5, -29, -15.5, -2, 11.5, 25, 38.5, 52, 65.5,
  101, 114.5, 128, 141.5, 155, 168.5,
] as const;

const GRID_BAYS = 26;
const GRID_ROWS = 28;
const GRID_TIERS = 16;
const GRID_HALVES = 2;

const CARGO_INSTANCE_RE = /^Cargo\.instances\.([^|]+)\|(\d+)$/;

export interface ContainerSlotRecord {
  bay: number;
  row: number;
  tier: number;
  half: -1 | 0 | 1;
  is20ft: boolean;
  len: number;
  variant: number;
  x: number;
  y: number;
  z: number;
  rank: number;
  tint?: [number, number, number];
}

export interface VariantShellBuffers {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  faceCount: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(0, Math.min(1, value));
}

function gridIndex(bay: number, row: number, tier: number, half: 0 | 1): number {
  return ((bay * GRID_ROWS + row) * GRID_TIERS + tier) * GRID_HALVES + half;
}

class VariantBufferAccumulator {
  positions: number[] = [];
  normals: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  vertexCount = 0;
  faceCount = 0;

  pushQuad(
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    slot: ContainerSlotRecord,
  ) {
    const base = this.vertexCount;
    this.positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
    this.normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    // Match the four padded strips in the v2.4 panel atlas. A half-exposed
    // 40-foot box still uses its original span, so corrugations stay continuous.
    const band = n[0] < 0 ? 2 : n[0] > 0 ? 3 : slot.is20ft ? 1 : 0;
    const tint = slot.tint ?? [1, 1, 1];
    for (const [x, y, z] of [p0, p1, p2, p3]) {
      const u =
        0.5 +
        (n[0] ? (n[0] * (y - slot.y)) / CONTAINER_WIDTH_M : ((n[1] > 0 ? -1 : 1) * (x - slot.x)) / slot.len);
      const v = 0.5 + (n[2] ? (y - slot.y) / CONTAINER_WIDTH_M : (z - slot.z) / CONTAINER_HEIGHT_M);
      this.uvs.push(0.003 + 0.994 * u, band * 0.25 + 0.008 + 0.234 * v);
      this.colors.push(tint[0], tint[1], tint[2]);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.vertexCount += 4;
    this.faceCount += 1;
  }

  toTyped(): VariantShellBuffers {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      uvs: new Float32Array(this.uvs),
      colors: new Float32Array(this.colors),
      indices: new Uint32Array(this.indices),
      faceCount: this.faceCount,
    };
  }
}

/**
 * Computes only the exposed outer quads of active container slots,
 * culling interior occluded faces while preserving inter-bay lashing aisles.
 */
export function buildContainerExteriorShellBuffers(
  slots: readonly ContainerSlotRecord[],
  activeCount: number,
  reusableOccupancy?: Uint8Array,
): Map<number, VariantShellBuffers> {
  const count = Math.max(0, Math.min(slots.length, activeCount));
  const occ = reusableOccupancy ?? new Uint8Array(GRID_BAYS * GRID_ROWS * GRID_TIERS * GRID_HALVES);
  occ.fill(0);

  for (let i = 0; i < count; i += 1) {
    const slot = slots[i]!;
    if (
      slot.bay <= 0 ||
      slot.bay >= GRID_BAYS - 1 ||
      slot.row <= 0 ||
      slot.row >= GRID_ROWS - 1 ||
      slot.tier <= 0 ||
      slot.tier >= GRID_TIERS - 1
    ) {
      continue;
    }
    if (slot.is20ft) {
      occ[gridIndex(slot.bay, slot.row, slot.tier, slot.half === 1 ? 1 : 0)] = 1;
    } else {
      occ[gridIndex(slot.bay, slot.row, slot.tier, 0)] = 1;
      occ[gridIndex(slot.bay, slot.row, slot.tier, 1)] = 1;
    }
  }

  const accumulators = new Map<number, VariantBufferAccumulator>();
  const getAcc = (variant: number) => {
    let acc = accumulators.get(variant);
    if (!acc) {
      acc = new VariantBufferAccumulator();
      accumulators.set(variant, acc);
    }
    return acc;
  };

  const halfY = CONTAINER_WIDTH_M * 0.5;
  const halfZ = CONTAINER_HEIGHT_M * 0.5;

  const isOccupied = (bay: number, row: number, tier: number, half: 0 | 1): boolean => {
    if (bay <= 0 || bay >= GRID_BAYS || row <= 0 || row >= GRID_ROWS || tier <= 0 || tier >= GRID_TIERS) {
      return false;
    }
    return occ[gridIndex(bay, row, tier, half)] === 1;
  };

  for (let i = 0; i < count; i += 1) {
    const slot = slots[i]!;
    const acc = getAcc(slot.variant);
    const y0 = slot.y - halfY;
    const y1 = slot.y + halfY;
    const z0 = slot.z - halfZ;
    const z1 = slot.z + halfZ;
    const fullX0 = slot.x - slot.len * 0.5;
    const fullX1 = slot.x + slot.len * 0.5;

    const emitXStripFace = (sideCheck: (half: 0 | 1) => boolean, emit: (sx0: number, sx1: number) => void) => {
      if (slot.is20ft) {
        if (sideCheck(slot.half === 1 ? 1 : 0)) emit(fullX0, fullX1);
        return;
      }
      const exp0 = sideCheck(0);
      const exp1 = sideCheck(1);
      if (!exp0 && !exp1) return;
      if (exp0 && exp1) {
        emit(fullX0, fullX1);
      } else if (exp0) {
        emit(fullX0, slot.x);
      } else {
        emit(slot.x, fullX1);
      }
    };

    // +Z (roof)
    emitXStripFace(
      (h) => !isOccupied(slot.bay, slot.row, slot.tier + 1, h),
      (sx0, sx1) => acc.pushQuad([sx0, y0, z1], [sx1, y0, z1], [sx1, y1, z1], [sx0, y1, z1], [0, 0, 1], slot),
    );

    // -Z (floor - hidden when tier === 1 resting on hatch cover)
    if (slot.tier > 1) {
      emitXStripFace(
        (h) => !isOccupied(slot.bay, slot.row, slot.tier - 1, h),
        (sx0, sx1) =>
          acc.pushQuad([sx0, y1, z0], [sx1, y1, z0], [sx1, y0, z0], [sx0, y0, z0], [0, 0, -1], slot),
      );
    }

    // +Y (port wall)
    emitXStripFace(
      (h) => !isOccupied(slot.bay, slot.row + 1, slot.tier, h),
      (sx0, sx1) => acc.pushQuad([sx1, y1, z0], [sx0, y1, z0], [sx0, y1, z1], [sx1, y1, z1], [0, 1, 0], slot),
    );

    // -Y (starboard wall)
    emitXStripFace(
      (h) => !isOccupied(slot.bay, slot.row - 1, slot.tier, h),
      (sx0, sx1) => acc.pushQuad([sx0, y0, z0], [sx1, y0, z0], [sx1, y0, z1], [sx0, y0, z1], [0, -1, 0], slot),
    );

    // +X (fore door/end - always preserve 1.3m bay aisles unless paired 20ft aft half)
    const foreOccluded = slot.is20ft && slot.half === 0 && isOccupied(slot.bay, slot.row, slot.tier, 1);
    if (!foreOccluded) {
      acc.pushQuad([fullX1, y0, z0], [fullX1, y1, z0], [fullX1, y1, z1], [fullX1, y0, z1], [1, 0, 0], slot);
    }

    // -X (aft door/end - always preserve 1.3m bay aisles unless paired 20ft fore half)
    const aftOccluded = slot.is20ft && slot.half === 1 && isOccupied(slot.bay, slot.row, slot.tier, 0);
    if (!aftOccluded) {
      acc.pushQuad([fullX0, y1, z0], [fullX0, y0, z0], [fullX0, y0, z1], [fullX0, y1, z1], [-1, 0, 0], slot);
    }
  }

  const result = new Map<number, VariantShellBuffers>();
  for (const [variant, acc] of accumulators.entries()) {
    result.set(variant, acc.toTyped());
  }
  return result;
}

function findNearestBay(x: number): number {
  let bestBay = 1;
  let bestDist = Infinity;
  for (let b = 0; b < CONTAINER_BAY_CENTERS_X.length; b += 1) {
    const dist = Math.abs(x - CONTAINER_BAY_CENTERS_X[b]!);
    if (dist < bestDist) {
      bestDist = dist;
      bestBay = b + 1;
    }
  }
  return bestBay;
}

/**
 * Only replace the stacked box geometry. The ship rig still owns the load order,
 * mark instance counts and materials. Its disposer traverses the new meshes too.
 */
export function optimizeMscTessaCargoShell(assembly: PureCodeShipAssembly): void {
  const cargo = assembly.registry.get('cargo')?.object;
  if (!cargo) return;

  const sources: THREE.InstancedMesh[] = [];
  const groups = new Map<string, number>();
  const meshByFinish = new Map<number, THREE.Mesh>();
  const slots: ContainerSlotRecord[] = [];
  const tmp = new THREE.Matrix4();
  const tint = new THREE.Color();
  cargo.traverse((obj) => {
    const inst = obj as THREE.InstancedMesh;
    if (!inst.isInstancedMesh) return;
    const match = CARGO_INSTANCE_RE.exec(inst.name);
    if (!match) return;
    const paint = inst.material as THREE.MeshStandardMaterial;
    const ranks: number[] = inst.userData.cargoRanks;
    if (!paint.isMeshStandardMaterial || !paint.userData.cargoPanels || ranks?.length !== inst.count) {
      throw new Error('Unexpected released container panel layout');
    }
    sources.push(inst);
    const key = [paint.map?.uuid, paint.normalMap?.uuid, paint.roughness, paint.metalness].join('|');
    let variant = groups.get(key);
    if (variant === undefined) {
      variant = groups.size;
      groups.set(key, variant);
      const material = paint.clone();
      material.color.setScalar(1);
      material.vertexColors = true;
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.name = `Cargo.instances.exterior.${variant}`;
      mesh.userData.componentId = 'cargo';
      mesh.userData.usageTag = 'runtime';
      mesh.castShadow = mesh.receiveShadow = true;
      meshByFinish.set(variant, mesh);
    }
    const len = Number(match[1]);
    const is20ft = len < 9;
    for (let i = 0; i < inst.count; i++) {
      inst.getMatrixAt(i, tmp);
      const x = tmp.elements[12]!;
      const y = tmp.elements[13]!;
      const z = tmp.elements[14]!;
      const bay = findNearestBay(x);
      const rank = ranks[i]!;
      if (inst.instanceColor) inst.getColorAt(i, tint);
      else tint.setScalar(1);
      tint.multiply(paint.color);
      slots[rank] = {
        bay,
        rank,
        variant,
        x,
        y,
        z,
        len,
        is20ft,
        half: is20ft ? (x < CONTAINER_BAY_CENTERS_X[bay - 1]! ? 0 : 1) : -1,
        row: Math.round(y / CONTAINER_ROW_PITCH_M + 12.5),
        tier: Math.round((z - CONTAINER_TIER1_Z_M) / CONTAINER_TIER_PITCH_M) + 1,
        tint: [tint.r, tint.g, tint.b],
      };
    }
  });
  if (!sources.length) return;
  if (
    slots.length !== sources.reduce((n, inst) => n + inst.count, 0) ||
    slots.findIndex((slot) => !slot) !== -1
  ) {
    throw new Error('Missing container rank');
  }

  const retired = new Set<THREE.BufferGeometry>();
  for (const inst of sources) {
    inst.removeFromParent();
    inst.dispose();
    retired.add(inst.geometry);
  }
  for (const geo of retired) geo.dispose();
  for (const mesh of meshByFinish.values()) cargo.add(mesh);

  const occupancy = new Uint8Array(GRID_BAYS * GRID_ROWS * GRID_TIERS * GRID_HALVES);
  let previous = -1;
  function syncBoxes() {
    const count = Math.round(slots.length * clamp01(assembly.controlValues.cargoLoadRatio ?? 1));
    if (count === previous) return;
    const buffers = buildContainerExteriorShellBuffers(slots, count, occupancy);
    for (const [variant, mesh] of meshByFinish) {
      const buf = buffers.get(variant);
      const geometry = new THREE.BufferGeometry();
      mesh.visible = !!buf?.faceCount;
      if (buf && buf.faceCount) {
        geometry.setAttribute('position', new THREE.BufferAttribute(buf.positions, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(buf.normals, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(buf.uvs, 2));
        geometry.setAttribute('color', new THREE.BufferAttribute(buf.colors, 3));
        geometry.setIndex(new THREE.BufferAttribute(buf.indices, 1));
        geometry.computeBoundingSphere();
      }
      mesh.geometry.dispose();
      mesh.geometry = geometry;
    }
    previous = count;
  }

  const { rig, setControl } = assembly;
  const { setChannel, setCargoLoadRatio, applyTelemetry } = rig;
  assembly.setControl = (id, value) => {
    setControl(id, value);
    if (id === 'cargoLoadRatio') syncBoxes();
  };
  rig.setChannel = (id, value) => {
    const result = setChannel(id, value);
    if (id === 'cargoLoadRatio') syncBoxes();
    return result;
  };
  rig.setCargoLoadRatio = (ratio) => {
    setCargoLoadRatio(ratio);
    syncBoxes();
  };
  rig.applyTelemetry = (patch) => {
    applyTelemetry(patch);
    if (patch.cargoLoadRatio !== undefined) syncBoxes();
  };
  syncBoxes();
}
