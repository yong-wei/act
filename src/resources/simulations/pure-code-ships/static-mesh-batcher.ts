import * as THREE from 'three';

import {
  classifyShipMeshRenderPolicy,
  isNodeShellCandidate,
  type ShipMeshRenderPolicy,
} from './ship-mesh-policy';
import type { PureCodeShipAssembly } from './v2.4.1/runtime/index';

const DYNAMIC_OR_FOCUS_NODE_RE =
  /^ACT\.|^ACT_|^dynamic$|__mount$|__content$|_joint$|joint_|propeller|prop_port|prop_starboard|prop_[ps]|rudder|stabilizer|^fin_|^pod_[ps]|xl2_pod_|xl2_prop_|thruster|radar|main_gun|ciws|vls_|hq10|hangar_door|vent_fan_rotor|comm_antenna_group|national_flag|heli|derrick|topdrive|cutter|ladder|spud|winch|slosh|cargo\.tank|cargo\.instances|cargo\.marks|xl2_ice_skeg|xl2_crane|crane|amc_out_|propulsion|tj-dredge-|tj-pipe-|tj-spud-|tj_main_carriage|tj-pos-003|tj-winch-|tj-swing-cable-|swing_|tj-anchor-|tj_anchor_|^door_\d+_hinge|^door_\d+\.|^internal_propulsion_plant$|^internal_steering_drive$|^internal_stabilizer_drive$/i;

const IDENTITY = new THREE.Matrix4();
const _posVec = new THREE.Vector3();
const _normVec = new THREE.Vector3();
const _normMat = new THREE.Matrix3();

interface StaticCandidate {
  mesh: THREE.Mesh;
  relMatrix: THREE.Matrix4;
  cid: string;
  usageTag?: 'runtime' | 'teaching-internal';
  compObject: THREE.Object3D;
  material: THREE.Material;
  policy: ShipMeshRenderPolicy;
  isShell: boolean;
  hasIndex: boolean;
  hasUv: boolean;
  colorItemSize: number;
  subStart: number;
  subCount: number;
  sourceMultiMat: THREE.Mesh | null;
}

function isDynamicOrFocusSubtree(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr && curr !== stopAt) {
    if (DYNAMIC_OR_FOCUS_NODE_RE.test(curr.name || '')) return true;
    curr = curr.parent;
  }
  return false;
}

function isBatchableMaterial(mat: THREE.Material | null | undefined): mat is THREE.Material {
  if (!mat) return false;
  if (
    Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ||
    (mat as THREE.ShaderMaterial).isShaderMaterial
  ) {
    return false;
  }
  return true;
}

function materialSignature(mat: THREE.Material): string {
  const anyMat = mat as THREE.MeshPhysicalMaterial & {
    alphaMap?: THREE.Texture | null;
    aoMap?: THREE.Texture | null;
    emissiveMap?: THREE.Texture | null;
    metalnessMap?: THREE.Texture | null;
    normalMap?: THREE.Texture | null;
    roughnessMap?: THREE.Texture | null;
    map?: THREE.Texture | null;
  };
  return [
    mat.type,
    anyMat.color?.getHexString?.() ?? '',
    anyMat.roughness ?? '',
    anyMat.metalness ?? '',
    anyMat.clearcoat ?? '',
    anyMat.clearcoatRoughness ?? '',
    anyMat.normalScale ? `${anyMat.normalScale.x},${anyMat.normalScale.y}` : '',
    anyMat.envMapIntensity ?? '',
    anyMat.flatShading ? 1 : 0,
    mat.opacity,
    mat.transparent ? 1 : 0,
    mat.side,
    mat.vertexColors ? 1 : 0,
    mat.alphaTest,
    mat.depthWrite ? 1 : 0,
    mat.polygonOffset ? 1 : 0,
    mat.polygonOffsetFactor,
    mat.polygonOffsetUnits,
    anyMat.emissive?.getHexString?.() ?? '',
    anyMat.emissiveIntensity ?? '',
    anyMat.map?.uuid ?? '',
    anyMat.normalMap?.uuid ?? '',
    anyMat.roughnessMap?.uuid ?? '',
    anyMat.metalnessMap?.uuid ?? '',
    anyMat.aoMap?.uuid ?? '',
    anyMat.emissiveMap?.uuid ?? '',
    anyMat.alphaMap?.uuid ?? '',
  ].join('|');
}

interface SlicedCandidateData {
  candidate: StaticCandidate;
  vertexIndices: number[] | null;
  indexData: number[] | null;
  nonIndexedStart: number;
  vertCount: number;
}

function prepareSlice(item: StaticCandidate): SlicedCandidateData | null {
  const geo = item.mesh.geometry;
  const posAttr = geo.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  if (!Number.isFinite(item.subCount)) {
    return {
      candidate: item,
      vertexIndices: null,
      indexData: null,
      nonIndexedStart: 0,
      vertCount: posAttr.count,
    };
  }

  if (item.hasIndex && geo.index) {
    const end = Math.min(geo.index.count, item.subStart + item.subCount);
    if (end <= item.subStart) return null;
    const remap = new Map<number, number>();
    const vertexIndices: number[] = [];
    const indexData: number[] = [];
    for (let k = item.subStart; k < end; k += 1) {
      const oldV = geo.index.getX(k);
      let mapped = remap.get(oldV);
      if (mapped === undefined) {
        mapped = vertexIndices.length;
        remap.set(oldV, mapped);
        vertexIndices.push(oldV);
      }
      indexData.push(mapped);
    }
    if (vertexIndices.length === 0) return null;
    return {
      candidate: item,
      vertexIndices,
      indexData,
      nonIndexedStart: 0,
      vertCount: vertexIndices.length,
    };
  }

  const end = Math.min(posAttr.count, item.subStart + item.subCount);
  const count = Math.max(0, end - item.subStart);
  if (count === 0) return null;
  return {
    candidate: item,
    vertexIndices: null,
    indexData: null,
    nonIndexedStart: item.subStart,
    vertCount: count,
  };
}

function mergeCandidatesGeometry(candidates: readonly StaticCandidate[]): THREE.BufferGeometry | null {
  const first = candidates[0];
  if (!first) return null;

  const slices: SlicedCandidateData[] = [];
  let totalVerts = 0;
  let totalIndices = 0;

  for (const item of candidates) {
    const slice = prepareSlice(item);
    if (!slice) continue;
    totalVerts += slice.vertCount;
    if (first.hasIndex) {
      totalIndices += slice.indexData
        ? slice.indexData.length
        : (item.mesh.geometry.index?.count ?? 0);
    }
    slices.push(slice);
  }

  if (slices.length < 2 || totalVerts === 0) {
    return null;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = first.hasUv ? new Float32Array(totalVerts * 2) : null;
  const colorSize = first.colorItemSize;
  const colors = colorSize > 0 ? new Float32Array(totalVerts * colorSize) : null;
  const indices = first.hasIndex
    ? totalVerts > 65535
      ? new Uint32Array(totalIndices)
      : new Uint16Array(totalIndices)
    : null;

  let vOffset = 0;
  let iOffset = 0;

  for (const slice of slices) {
    const item = slice.candidate;
    const geo = item.mesh.geometry;
    const posAttr = geo.getAttribute('position');
    let norAttr = geo.getAttribute('normal');
    if (!norAttr) {
      geo.computeVertexNormals();
      norAttr = geo.getAttribute('normal');
    }
    const uvAttr = geo.getAttribute('uv');
    const colAttr = geo.getAttribute('color');
    _normMat.getNormalMatrix(item.relMatrix);

    if (!slice.vertexIndices && item.relMatrix.equals(IDENTITY)
      && posAttr instanceof THREE.BufferAttribute && posAttr.array instanceof Float32Array && posAttr.itemSize === 3
      && norAttr instanceof THREE.BufferAttribute && norAttr.array instanceof Float32Array && norAttr.itemSize === 3
      && (!uvs || (uvAttr instanceof THREE.BufferAttribute && uvAttr.array instanceof Float32Array && uvAttr.itemSize === 2))
      && (!colors || (colAttr instanceof THREE.BufferAttribute && colAttr.array instanceof Float32Array))) {
      const from = slice.nonIndexedStart;
      const to = from + slice.vertCount;
      positions.set(posAttr.array.subarray(from * 3, to * 3), vOffset * 3);
      normals.set(norAttr.array.subarray(from * 3, to * 3), vOffset * 3);
      if (uvs && uvAttr) uvs.set(uvAttr.array.subarray(from * 2, to * 2), vOffset * 2);
      if (colors && colAttr) colors.set(colAttr.array.subarray(from * colorSize, to * colorSize), vOffset * colorSize);
    } else if (slice.vertexIndices) {
      const vis = slice.vertexIndices;
      for (let i = 0; i < vis.length; i += 1) {
        const srcVi = vis[i]!;
        const dst3 = (vOffset + i) * 3;
        _posVec.fromBufferAttribute(posAttr, srcVi).applyMatrix4(item.relMatrix);
        positions[dst3] = _posVec.x;
        positions[dst3 + 1] = _posVec.y;
        positions[dst3 + 2] = _posVec.z;

        if (norAttr) {
          _normVec.fromBufferAttribute(norAttr, srcVi).applyMatrix3(_normMat).normalize();
          normals[dst3] = _normVec.x;
          normals[dst3 + 1] = _normVec.y;
          normals[dst3 + 2] = _normVec.z;
        } else {
          normals[dst3 + 1] = 1;
        }

        if (uvs && uvAttr) {
          const dst2 = (vOffset + i) * 2;
          uvs[dst2] = uvAttr.getX(srcVi);
          uvs[dst2 + 1] = uvAttr.getY(srcVi);
        }
        if (colors && colAttr) {
          const dstC = (vOffset + i) * colorSize;
          colors[dstC] = colAttr.getX(srcVi);
          if (colorSize >= 2) colors[dstC + 1] = colAttr.getY(srcVi);
          if (colorSize >= 3) colors[dstC + 2] = colAttr.getZ(srcVi);
          if (colorSize >= 4) colors[dstC + 3] = colAttr.getW(srcVi);
        }
      }
    } else {
      const start = slice.nonIndexedStart;
      const count = slice.vertCount;
      for (let i = 0; i < count; i += 1) {
        const srcVi = start + i;
        const dst3 = (vOffset + i) * 3;
        _posVec.fromBufferAttribute(posAttr, srcVi).applyMatrix4(item.relMatrix);
        positions[dst3] = _posVec.x;
        positions[dst3 + 1] = _posVec.y;
        positions[dst3 + 2] = _posVec.z;

        if (norAttr) {
          _normVec.fromBufferAttribute(norAttr, srcVi).applyMatrix3(_normMat).normalize();
          normals[dst3] = _normVec.x;
          normals[dst3 + 1] = _normVec.y;
          normals[dst3 + 2] = _normVec.z;
        } else {
          normals[dst3 + 1] = 1;
        }

        if (uvs && uvAttr) {
          const dst2 = (vOffset + i) * 2;
          uvs[dst2] = uvAttr.getX(srcVi);
          uvs[dst2 + 1] = uvAttr.getY(srcVi);
        }
        if (colors && colAttr) {
          const dstC = (vOffset + i) * colorSize;
          colors[dstC] = colAttr.getX(srcVi);
          if (colorSize >= 2) colors[dstC + 1] = colAttr.getY(srcVi);
          if (colorSize >= 3) colors[dstC + 2] = colAttr.getZ(srcVi);
          if (colorSize >= 4) colors[dstC + 3] = colAttr.getW(srcVi);
        }
      }
    }

    if (indices) {
      if (slice.indexData) {
        for (let i = 0; i < slice.indexData.length; i += 1) {
          indices[iOffset + i] = slice.indexData[i]! + vOffset;
        }
        iOffset += slice.indexData.length;
      } else if (geo.index) {
        const srcIdx = geo.index;
        for (let i = 0; i < srcIdx.count; i += 1) {
          indices[iOffset + i] = srcIdx.getX(i) + vOffset;
        }
        iOffset += srcIdx.count;
      }
    }

    vOffset += slice.vertCount;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors && colorSize > 0) merged.setAttribute('color', new THREE.BufferAttribute(colors, colorSize));
  if (indices) merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

export function batchStaticPureCodeShipMeshes(assembly: PureCodeShipAssembly): {
  mergedMeshes: number;
  createdBuckets: number;
} {
  assembly.root.updateMatrixWorld(true);

  const signatures = new Map<THREE.Material, string>();
  const compInverseWorld = new Map<string, THREE.Matrix4>();
  const buckets = new Map<string, StaticCandidate[]>();
  const multiMatBuckets = new Map<THREE.Mesh, Set<string>>();

  assembly.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!(obj instanceof THREE.Mesh) && mesh.isMesh !== true) return;
    if (obj instanceof THREE.InstancedMesh || (obj as THREE.InstancedMesh).isInstancedMesh === true) return;
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) return;
    if ((!mesh.visible && !mesh.userData.marineDetail) || mesh.children.length || mesh.morphTargetInfluences) return;
    if (!mesh.material || !mesh.geometry?.attributes?.position) return;
    if (isDynamicOrFocusSubtree(mesh, assembly.root)) return;

    const cid = assembly.registry.findComponentId(mesh);
    if (!cid || DYNAMIC_OR_FOCUS_NODE_RE.test(cid)) return;
    const compEntry = assembly.registry.get(cid);
    if (!compEntry || mesh === compEntry.object || compEntry.usageTag === 'teaching-internal') return;

    let invWorld = compInverseWorld.get(cid);
    if (!invWorld) {
      invWorld = compEntry.object.matrixWorld.clone().invert();
      compInverseWorld.set(cid, invWorld);
    }
    const relMatrix = new THREE.Matrix4().multiplyMatrices(invWorld, mesh.matrixWorld);
    if (relMatrix.determinant() <= 1e-9) return;

    const policy = classifyShipMeshRenderPolicy(mesh);
    const isShell = isNodeShellCandidate(mesh);
    const hasIndex = Boolean(mesh.geometry.index);
    const hasUv = Boolean(mesh.geometry.getAttribute('uv'));
    const colorAttr = mesh.geometry.getAttribute('color');
    const colorItemSize = colorAttr ? colorAttr.itemSize : 0;

    const pushCandidate = (
      mat: THREE.Material,
      subStart: number,
      subCount: number,
      sourceMultiMat: THREE.Mesh | null,
    ) => {
      let signature = signatures.get(mat);
      if (signature === undefined) {
        signature = materialSignature(mat);
        signatures.set(mat, signature);
      }
      const bucketKey = [
        cid,
        compEntry.usageTag ?? 'runtime',
        mesh.userData.marineDetail ?? 0,
        mesh.visible ? 'shown' : 'hidden',
        signature,
        isShell ? 'S' : 'N',
        policy.castShadow ? 'C' : 'nC',
        policy.skipReflection ? 'sR' : 'R',
        hasIndex ? 'I' : 'U',
        hasUv ? 'uv' : 'noUv',
        `c${colorItemSize}`,
      ].join('::');

      let list = buckets.get(bucketKey);
      if (!list) {
        list = [];
        buckets.set(bucketKey, list);
      }
      list.push({
        mesh,
        relMatrix,
        cid,
        usageTag: compEntry.usageTag,
        compObject: compEntry.object,
        material: mat,
        policy,
        isShell,
        hasIndex,
        hasUv,
        colorItemSize,
        subStart,
        subCount,
        sourceMultiMat,
      });
      return bucketKey;
    };

    if (!Array.isArray(mesh.material)) {
      if (!isBatchableMaterial(mesh.material)) return;
      pushCandidate(mesh.material, 0, Infinity, null);
      return;
    }

    // 多材质静态网格拆组合批：只有所有非空组均满足可合批材质且所在桶均 >= 2 时才合批替换。
    const groups = mesh.geometry.groups;
    if (!groups || groups.length === 0) return;
    const nonEmptyGroups = groups.filter((g) => g.count > 0);
    if (nonEmptyGroups.length === 0) return;

    const matsArray = mesh.material;
    for (const g of nonEmptyGroups) {
      const gMat = matsArray[g.materialIndex ?? 0];
      if (!isBatchableMaterial(gMat)) return;
    }

    const keys = new Set<string>();
    for (const g of nonEmptyGroups) {
      const gMat = matsArray[g.materialIndex ?? 0]!;
      const key = pushCandidate(gMat, g.start, g.count, mesh);
      keys.add(key);
    }
    multiMatBuckets.set(mesh, keys);
  });

  // 不动点剪枝：任何 multi-mat 源网格若有任一子组所在桶不足 2 项，则撤回其全部子组避免局部删重。
  let changed = true;
  while (changed) {
    changed = false;
    for (const [multiMesh, keys] of multiMatBuckets.entries()) {
      let allMergeable = true;
      for (const k of keys) {
        const list = buckets.get(k);
        if (!list || list.length < 2) {
          allMergeable = false;
          break;
        }
      }
      if (!allMergeable) {
        for (const k of keys) {
          const list = buckets.get(k);
          if (!list) continue;
          const filtered = list.filter((item) => item.sourceMultiMat !== multiMesh);
          if (filtered.length !== list.length) {
            buckets.set(k, filtered);
          }
        }
        multiMatBuckets.delete(multiMesh);
        changed = true;
      }
    }
  }

  let mergedMeshes = 0;
  let createdBuckets = 0;
  let bucketCounter = 0;
  const removedMeshes = new Set<THREE.Mesh>();
  const retired = new Set<THREE.BufferGeometry>();

  for (const entries of buckets.values()) {
    if (entries.length < 2) continue;
    const mergedGeo = mergeCandidatesGeometry(entries);
    if (!mergedGeo) continue;

    const first = entries[0]!;
    bucketCounter += 1;
    const prefix = first.isShell ? 'BatchedShell' : 'BatchedStatic';
    const batchedMesh = new THREE.Mesh(mergedGeo, first.material);
    batchedMesh.name = `${prefix}.${first.cid}.${bucketCounter}`;
    batchedMesh.userData.componentId = first.cid;
    batchedMesh.userData.marineDetail = first.mesh.userData.marineDetail ?? 0;
    batchedMesh.visible = first.mesh.visible;
    if (first.usageTag) {
      batchedMesh.userData.usageTag = first.usageTag;
    }
    batchedMesh.userData.__batchedPolicy = {
      castShadow: first.policy.castShadow,
      skipReflection: first.policy.skipReflection,
    };
    batchedMesh.userData.__baseCastShadow = first.policy.castShadow;
    batchedMesh.castShadow = first.policy.castShadow;
    batchedMesh.receiveShadow = true;
    batchedMesh.frustumCulled = true;
    if (first.policy.skipReflection) {
      batchedMesh.userData.marineSkipReflection = true;
    }

    first.compObject.add(batchedMesh);

    for (const item of entries) {
      if (!removedMeshes.has(item.mesh)) {
        removedMeshes.add(item.mesh);
        item.mesh.parent?.remove(item.mesh);
        retired.add(item.mesh.geometry);
        mergedMeshes += 1;
      }
    }

    createdBuckets += 1;
  }

  // Multiple instances may share the original geometry with an unbatched
  // sibling. Leave those live buffers under assembly ownership.
  if (retired.size) {
    assembly.root.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) retired.delete((obj as THREE.Mesh).geometry);
    });
    for (const geo of retired) geo.dispose();
  }
  return { mergedMeshes, createdBuckets };
}
