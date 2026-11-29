import * as THREE from 'three';

import type { PureCodeShipAssembly, PureShipTelemetryPatch } from './v2.0.0/runtime/index';

export const CONTAINER_WIDTH_M = 2.438;
export const CONTAINER_HEIGHT_M = 2.896;
export const CONTAINER_ROW_PITCH_M = 2.46;
export const CONTAINER_TIER1_Z_M = 19.698;
export const CONTAINER_TIER_PITCH_M = 2.946;
export const CONTAINER_BAY_CENTERS_X = [
  -181, -167.5, -154, -140.5, -110, -96.5, -83, -69.5, -56, -42.5, -29, -15.5,
  -2, 11.5, 25, 38.5, 52, 65.5, 101, 114.5, 128, 141.5, 155, 168.5,
] as const;

const GRID_BAYS = 26;
const GRID_ROWS = 28;
const GRID_TIERS = 16;
const GRID_HALVES = 2;

const CARGO_INSTANCE_RE = /^Cargo\.instances\.([^|]+)\|(\d+)$/;
const CARGO_MARK_RE = /^Cargo\.marks\./;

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
}

export interface VariantShellBuffers {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  faceCount: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(0, Math.min(1, value));
}

function gridIndex(bay: number, row: number, tier: number, half: 0 | 1): number {
  return (((bay * GRID_ROWS + row) * GRID_TIERS + tier) * GRID_HALVES) + half;
}

/**
 * Generates a tileable tangent-space corrugated steel normal map for ISO containers.
 * Safe in both headless Node (DataTexture RGBA bytes) and WebGL2/WebGPU renderers.
 */
export function createContainerCorrugationNormalMap(): THREE.DataTexture {
  const width = 128;
  const height = 64;
  const data = new Uint8Array(width * height * 4);

  const heightProfile = (u: number, v: number): number => {
    if (v < 0.08 || v > 0.92) return 0;
    const phase = u - Math.floor(u);
    if (phase < 0.18) return phase / 0.18;
    if (phase < 0.5) return 1;
    if (phase < 0.68) return (0.68 - phase) / 0.18;
    return 0;
  };

  const epsU = 1 / width;
  const epsV = 1 / height;
  const strength = 0.085;

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const dhdu = (heightProfile(u + epsU, v) - heightProfile(u - epsU, v)) / (2 * epsU);
      const dhdv = (heightProfile(u, v + epsV) - heightProfile(u, v - epsV)) / (2 * epsV);
      let nx = -dhdu * strength;
      let ny = -dhdv * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const offset = (y * width + x) * 4;
      data[offset] = Math.round((nx * 0.5 + 0.5) * 255);
      data[offset + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[offset + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[offset + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

class VariantBufferAccumulator {
  positions: number[] = [];
  normals: number[] = [];
  uvs: number[] = [];
  indices: number[] = [];
  vertexCount = 0;
  faceCount = 0;

  pushQuad(
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    uSpan: number,
    vSpan: number,
  ) {
    const base = this.vertexCount;
    this.positions.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2],
    );
    this.normals.push(
      n[0], n[1], n[2],
      n[0], n[1], n[2],
      n[0], n[1], n[2],
      n[0], n[1], n[2],
    );
    this.uvs.push(
      0, 0,
      uSpan, 0,
      uSpan, vSpan,
      0, vSpan,
    );
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.vertexCount += 4;
    this.faceCount += 1;
  }

  toTyped(): VariantShellBuffers {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      uvs: new Float32Array(this.uvs),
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
      slot.bay <= 0 || slot.bay >= GRID_BAYS - 1 ||
      slot.row <= 0 || slot.row >= GRID_ROWS - 1 ||
      slot.tier <= 0 || slot.tier >= GRID_TIERS - 1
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

    const emitXStripFace = (
      sideCheck: (half: 0 | 1) => boolean,
      emit: (sx0: number, sx1: number) => void,
    ) => {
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
      (sx0, sx1) =>
        acc.pushQuad(
          [sx0, y0, z1],
          [sx1, y0, z1],
          [sx1, y1, z1],
          [sx0, y1, z1],
          [0, 0, 1],
          (sx1 - sx0) / 0.28,
          1,
        ),
    );

    // -Z (floor - hidden when tier === 1 resting on hatch cover)
    if (slot.tier > 1) {
      emitXStripFace(
        (h) => !isOccupied(slot.bay, slot.row, slot.tier - 1, h),
        (sx0, sx1) =>
          acc.pushQuad(
            [sx0, y1, z0],
            [sx1, y1, z0],
            [sx1, y0, z0],
            [sx0, y0, z0],
            [0, 0, -1],
            (sx1 - sx0) / 0.28,
            1,
          ),
      );
    }

    // +Y (port wall)
    emitXStripFace(
      (h) => !isOccupied(slot.bay, slot.row + 1, slot.tier, h),
      (sx0, sx1) =>
        acc.pushQuad(
          [sx1, y1, z0],
          [sx0, y1, z0],
          [sx0, y1, z1],
          [sx1, y1, z1],
          [0, 1, 0],
          (sx1 - sx0) / 0.28,
          1,
        ),
    );

    // -Y (starboard wall)
    emitXStripFace(
      (h) => !isOccupied(slot.bay, slot.row - 1, slot.tier, h),
      (sx0, sx1) =>
        acc.pushQuad(
          [sx0, y0, z0],
          [sx1, y0, z0],
          [sx1, y0, z1],
          [sx0, y0, z1],
          [0, -1, 0],
          (sx1 - sx0) / 0.28,
          1,
        ),
    );

    // +X (fore door/end - always preserve 1.3m bay aisles unless paired 20ft aft half)
    const foreOccluded = slot.is20ft && slot.half === 0 && isOccupied(slot.bay, slot.row, slot.tier, 1);
    if (!foreOccluded) {
      acc.pushQuad(
        [fullX1, y0, z0],
        [fullX1, y1, z0],
        [fullX1, y1, z1],
        [fullX1, y0, z1],
        [1, 0, 0],
        CONTAINER_WIDTH_M / 0.28,
        1,
      );
    }

    // -X (aft door/end - always preserve 1.3m bay aisles unless paired 20ft fore half)
    const aftOccluded = slot.is20ft && slot.half === 1 && isOccupied(slot.bay, slot.row, slot.tier, 0);
    if (!aftOccluded) {
      acc.pushQuad(
        [fullX0, y1, z0],
        [fullX0, y0, z0],
        [fullX0, y0, z1],
        [fullX0, y1, z1],
        [-1, 0, 0],
        CONTAINER_WIDTH_M / 0.28,
        1,
      );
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

function countVisibleSorted(ranks: readonly number[], activeCount: number): number {
  let lo = 0;
  let hi = ranks.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ranks[mid]! < activeCount) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function optimizeMscTessaCargoShell(assembly: PureCodeShipAssembly): void {
  let cargoGroup: THREE.Object3D | null = assembly.registry.get('cargo')?.object ?? null;
  if (!cargoGroup) {
    assembly.root.traverse((obj) => {
      if (!cargoGroup && (obj.name === 'cargo' || obj.name === 'Component.cargo')) {
        cargoGroup = obj;
      }
    });
  }
  if (!cargoGroup) return;

  const instanceMeshes: THREE.InstancedMesh[] = [];
  const markMeshes: THREE.InstancedMesh[] = [];
  cargoGroup.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh || (obj as THREE.InstancedMesh).isInstancedMesh === true) {
      const inst = obj as THREE.InstancedMesh;
      if (CARGO_INSTANCE_RE.test(inst.name)) instanceMeshes.push(inst);
      else if (CARGO_MARK_RE.test(inst.name)) markMeshes.push(inst);
    }
  });
  if (instanceMeshes.length === 0) return;

  const tmpMat = new THREE.Matrix4();
  const slots: ContainerSlotRecord[] = [];
  const variantSampleMaterial = new Map<number, THREE.Material>();

  for (const inst of instanceMeshes) {
    const match = CARGO_INSTANCE_RE.exec(inst.name);
    if (!match) continue;
    const len = Number(match[1]);
    const variant = Number(match[2]);
    if (!variantSampleMaterial.has(variant)) {
      const mat = Array.isArray(inst.material) ? inst.material[0] : inst.material;
      if (mat) variantSampleMaterial.set(variant, mat);
    }
    const is20ft = len < 9;
    for (let i = 0; i < inst.count; i += 1) {
      inst.getMatrixAt(i, tmpMat);
      const x = tmpMat.elements[12]!;
      const y = tmpMat.elements[13]!;
      const z = tmpMat.elements[14]!;
      const bay = findNearestBay(x);
      const row = Math.round(y / CONTAINER_ROW_PITCH_M + 12.5);
      const tier = Math.round((z - CONTAINER_TIER1_Z_M) / CONTAINER_TIER_PITCH_M) + 1;
      const half: -1 | 0 | 1 = is20ft ? (x < CONTAINER_BAY_CENTERS_X[bay - 1]! ? 0 : 1) : -1;
      slots.push({
        bay,
        row,
        tier,
        half,
        is20ft,
        len,
        variant,
        x,
        y,
        z,
        rank: 0,
      });
    }
  }
  if (slots.length === 0) return;

  slots.sort(
    (a, b) =>
      a.tier - b.tier ||
      Math.abs(a.row - 11.5) - Math.abs(b.row - 11.5) ||
      a.bay - b.bay ||
      a.half - b.half,
  );
  const slotRankByKey = new Map<string, number>();
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i]!;
    slot.rank = i;
    const key = `${slot.bay}|${slot.row}|${slot.tier}`;
    if (!slotRankByKey.has(key)) slotRankByKey.set(key, i);
  }

  // Sort brand decal instances by rank once so load ratio changes only update `.count`.
  const preparedMarks: Array<{ mesh: THREE.InstancedMesh; sortedRanks: number[] }> = [];
  const halfMarkOffsetY = CONTAINER_WIDTH_M * 0.5 + 0.014;
  for (const markMesh of markMeshes) {
    const items: Array<{ matrix: THREE.Matrix4; rank: number }> = [];
    for (let i = 0; i < markMesh.count; i += 1) {
      const mat = new THREE.Matrix4();
      markMesh.getMatrixAt(i, mat);
      const x = mat.elements[12]!;
      const y = mat.elements[13]!;
      const z = mat.elements[14]!;
      const bay = findNearestBay(x);
      const tier = Math.round((z - 0.08 - CONTAINER_TIER1_Z_M) / CONTAINER_TIER_PITCH_M) + 1;
      const rowMinus = Math.round((y - halfMarkOffsetY) / CONTAINER_ROW_PITCH_M + 12.5);
      const rowPlus = Math.round((y + halfMarkOffsetY) / CONTAINER_ROW_PITCH_M + 12.5);
      const rank =
        slotRankByKey.get(`${bay}|${rowMinus}|${tier}`) ??
        slotRankByKey.get(`${bay}|${rowPlus}|${tier}`) ??
        0;
      items.push({ matrix: mat, rank });
    }
    items.sort((a, b) => a.rank - b.rank);
    const replacement = new THREE.InstancedMesh(markMesh.geometry, markMesh.material, items.length);
    replacement.name = markMesh.name;
    replacement.userData.componentId = 'cargo';
    replacement.userData.__baseCastShadow = false;
    replacement.castShadow = false;
    replacement.receiveShadow = markMesh.receiveShadow;
    replacement.frustumCulled = false;
    for (let i = 0; i < items.length; i += 1) {
      replacement.setMatrixAt(i, items[i]!.matrix);
    }
    replacement.instanceMatrix.needsUpdate = true;
    const parent = markMesh.parent ?? cargoGroup;
    parent.remove(markMesh);
    parent.add(replacement);
    preparedMarks.push({ mesh: replacement, sortedRanks: items.map((it) => it.rank) });
  }

  const normalMap = createContainerCorrugationNormalMap();
  const shellMaterials = new Map<number, THREE.MeshStandardMaterial>();
  const shellMeshes = new Map<number, THREE.Mesh>();

  for (const [variant, baseMat] of variantSampleMaterial.entries()) {
    const isStd =
      baseMat instanceof THREE.MeshStandardMaterial ||
      (baseMat as THREE.MeshStandardMaterial).isMeshStandardMaterial === true;
    const mat = isStd
      ? (baseMat as THREE.MeshStandardMaterial).clone()
      : new THREE.MeshStandardMaterial({ color: 0x8b3a2b, roughness: 0.65, metalness: 0.15 });
    mat.normalMap = normalMap;
    mat.normalScale = new THREE.Vector2(0.75, 0.75);
    mat.needsUpdate = true;
    shellMaterials.set(variant, mat);

    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.name = `Cargo.instances.exterior.${String(variant).padStart(2, '0')}`;
    mesh.userData.componentId = 'cargo';
    mesh.userData.__baseCastShadow = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    cargoGroup.add(mesh);
    shellMeshes.set(variant, mesh);
  }

  // Remove the 25 high-poly InstancedMeshes and dispose their unique geometries.
  const disposedInstGeos = new Set<THREE.BufferGeometry>();
  for (const inst of instanceMeshes) {
    inst.parent?.remove(inst);
    if (inst.geometry && !disposedInstGeos.has(inst.geometry)) {
      disposedInstGeos.add(inst.geometry);
      inst.geometry.dispose();
    }
  }

  const totalSlots = slots.length;
  const occupancy = new Uint8Array(GRID_BAYS * GRID_ROWS * GRID_TIERS * GRID_HALVES);
  let lastActiveCount = -1;

  const applyLoadRatio = (ratio: number) => {
    const clamped = clamp01(ratio);
    const activeCount = Math.round(totalSlots * clamped);
    if (activeCount === lastActiveCount) return;
    lastActiveCount = activeCount;

    const buffersByVariant = buildContainerExteriorShellBuffers(slots, activeCount, occupancy);
    for (const [variant, mesh] of shellMeshes.entries()) {
      const nextGeo = new THREE.BufferGeometry();
      const buf = buffersByVariant.get(variant);
      if (buf && buf.faceCount > 0) {
        nextGeo.setAttribute('position', new THREE.BufferAttribute(buf.positions, 3));
        nextGeo.setAttribute('normal', new THREE.BufferAttribute(buf.normals, 3));
        nextGeo.setAttribute('uv', new THREE.BufferAttribute(buf.uvs, 2));
        nextGeo.setIndex(new THREE.BufferAttribute(buf.indices, 1));
        mesh.visible = true;
      } else {
        mesh.visible = false;
      }
      const prevGeo = mesh.geometry;
      mesh.geometry = nextGeo;
      prevGeo?.dispose();
    }

    for (const mark of preparedMarks) {
      mark.mesh.count = countVisibleSorted(mark.sortedRanks, activeCount);
    }
  };

  applyLoadRatio(assembly.controlValues.cargoLoadRatio ?? 1);

  const origSetControl = assembly.setControl.bind(assembly);
  const origSetChannel = assembly.rig.setChannel.bind(assembly.rig);
  const origApplyTelemetry = assembly.rig.applyTelemetry.bind(assembly.rig);
  const origAnimatorReset = assembly.animator.reset.bind(assembly.animator);
  const origDispose = assembly.dispose.bind(assembly);

  assembly.setControl = (id: string, value: number) => {
    if (id === 'cargoLoadRatio') {
      assembly.controlValues.cargoLoadRatio = value;
      applyLoadRatio(value);
      return;
    }
    origSetControl(id, value);
  };

  assembly.rig.setChannel = (channelId: string, value: number) => {
    if (channelId === 'cargoLoadRatio') {
      assembly.controlValues.cargoLoadRatio = value;
      applyLoadRatio(value);
      return true;
    }
    return origSetChannel(channelId, value);
  };

  assembly.rig.setCargoLoadRatio = (ratio: number) => {
    if (Number.isFinite(ratio)) {
      assembly.controlValues.cargoLoadRatio = ratio;
      applyLoadRatio(ratio);
    }
  };

  assembly.rig.applyTelemetry = (patch: PureShipTelemetryPatch) => {
    if (typeof patch.cargoLoadRatio === 'number' && Number.isFinite(patch.cargoLoadRatio)) {
      assembly.controlValues.cargoLoadRatio = patch.cargoLoadRatio;
      applyLoadRatio(patch.cargoLoadRatio);
      const { cargoLoadRatio: _ignored, ...rest } = patch;
      origApplyTelemetry(rest);
      return;
    }
    origApplyTelemetry(patch);
  };

  assembly.animator.reset = () => {
    origAnimatorReset();
    applyLoadRatio(assembly.controlValues.cargoLoadRatio ?? 1);
  };

  assembly.dispose = () => {
    for (const mesh of shellMeshes.values()) {
      mesh.geometry?.dispose();
    }
    for (const mat of shellMaterials.values()) {
      mat.normalMap = null;
      mat.dispose();
    }
    normalMap.dispose();
    origDispose();
  };
}
