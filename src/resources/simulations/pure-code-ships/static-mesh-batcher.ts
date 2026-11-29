import * as THREE from 'three';

import {
  classifyShipMeshRenderPolicy,
  isNodeShellCandidate,
  type ShipMeshRenderPolicy,
} from './ship-mesh-policy';
import type { PureCodeShipAssembly } from './v2.0.0/runtime/index';

const DYNAMIC_OR_FOCUS_NODE_RE =
  /^ACT\.|^ACT_|^dynamic$|__mount$|__content$|_joint$|joint_|propeller|prop_port|prop_starboard|prop_[ps]|rudder|stabilizer|^fin_|^pod_[ps]|xl2_pod_|xl2_prop_|thruster|radar|main_gun|ciws|vls_|hq10|hangar_door|vent_fan_rotor|comm_antenna_group|national_flag|heli|derrick|topdrive|cutter|ladder|spud|winch|slosh|cargo\.tank|cargo\.instances|cargo\.marks|xl2_ice_skeg|xl2_crane|crane|amc_out_|propulsion|tj-dredge-|tj-pipe-|tj-spud-|tj_main_carriage|tj-pos-003|tj-winch-|tj-swing-cable-|swing_|tj-anchor-|tj_anchor_|^door_\d+_hinge|^door_\d+\./i;

interface StaticCandidate {
  mesh: THREE.Mesh;
  relMatrix: THREE.Matrix4;
  cid: string;
  compObject: THREE.Object3D;
  material: THREE.Material;
  policy: ShipMeshRenderPolicy;
  isShell: boolean;
  hasIndex: boolean;
  hasUv: boolean;
  colorItemSize: number;
}

function isDynamicOrFocusSubtree(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr && curr !== stopAt) {
    if (DYNAMIC_OR_FOCUS_NODE_RE.test(curr.name || '')) return true;
    curr = curr.parent;
  }
  return false;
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

function mergeCandidatesGeometry(candidates: readonly StaticCandidate[]): THREE.BufferGeometry | null {
  const first = candidates[0];
  if (!first) return null;

  const prepared: THREE.BufferGeometry[] = [];
  let totalVerts = 0;
  let totalIndices = 0;

  for (const item of candidates) {
    const cloned = item.mesh.geometry.clone();
    cloned.applyMatrix4(item.relMatrix);
    if (!cloned.getAttribute('normal')) {
      cloned.computeVertexNormals();
    }
    const pos = cloned.getAttribute('position');
    if (!pos) {
      cloned.dispose();
      continue;
    }
    totalVerts += pos.count;
    if (first.hasIndex && cloned.index) {
      totalIndices += cloned.index.count;
    }
    prepared.push(cloned);
  }

  if (prepared.length < 2 || totalVerts === 0) {
    for (const g of prepared) g.dispose();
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

  for (const geo of prepared) {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    const col = geo.getAttribute('color');
    const count = pos.count;

    for (let i = 0; i < count; i += 1) {
      const dst3 = (vOffset + i) * 3;
      positions[dst3] = pos.getX(i);
      positions[dst3 + 1] = pos.getY(i);
      positions[dst3 + 2] = pos.getZ(i);

      normals[dst3] = nor.getX(i);
      normals[dst3 + 1] = nor.getY(i);
      normals[dst3 + 2] = nor.getZ(i);

      if (uvs && uv) {
        const dst2 = (vOffset + i) * 2;
        uvs[dst2] = uv.getX(i);
        uvs[dst2 + 1] = uv.getY(i);
      }
      if (colors && col) {
        const dstC = (vOffset + i) * colorSize;
        colors[dstC] = col.getX(i);
        if (colorSize >= 2) colors[dstC + 1] = col.getY(i);
        if (colorSize >= 3) colors[dstC + 2] = col.getZ(i);
        if (colorSize >= 4) colors[dstC + 3] = col.getW(i);
      }
    }

    if (indices && geo.index) {
      const srcIdx = geo.index;
      for (let i = 0; i < srcIdx.count; i += 1) {
        indices[iOffset + i] = srcIdx.getX(i) + vOffset;
      }
      iOffset += srcIdx.count;
    }

    vOffset += count;
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors && colorSize > 0) merged.setAttribute('color', new THREE.BufferAttribute(colors, colorSize));
  if (indices) merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

export function batchStaticPureCodeShipMeshes(assembly: PureCodeShipAssembly): {
  mergedMeshes: number;
  createdBuckets: number;
} {
  assembly.root.updateMatrixWorld(true);

  const compInverseWorld = new Map<string, THREE.Matrix4>();
  const buckets = new Map<string, StaticCandidate[]>();

  assembly.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!(obj instanceof THREE.Mesh) && mesh.isMesh !== true) return;
    if (obj instanceof THREE.InstancedMesh || (obj as THREE.InstancedMesh).isInstancedMesh === true) return;
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (!mesh.visible) return;
    if (Array.isArray(mesh.material) || !mesh.material) return;
    if (
      Object.prototype.hasOwnProperty.call(mesh.material, 'onBeforeCompile') ||
      (mesh.material as THREE.ShaderMaterial).isShaderMaterial
    ) return;
    if (!mesh.geometry?.attributes?.position) return;
    if (isDynamicOrFocusSubtree(mesh, assembly.root)) return;

    const cid = assembly.registry.findComponentId(mesh);
    if (!cid || DYNAMIC_OR_FOCUS_NODE_RE.test(cid)) return;
    const compEntry = assembly.registry.get(cid);
    if (!compEntry) return;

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

    const bucketKey = [
      cid,
      materialSignature(mesh.material),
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
      compObject: compEntry.object,
      material: mesh.material,
      policy,
      isShell,
      hasIndex,
      hasUv,
      colorItemSize,
    });
  });

  let mergedMeshes = 0;
  let createdBuckets = 0;
  let bucketCounter = 0;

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
    batchedMesh.userData.__batchedPolicy = {
      castShadow: first.policy.castShadow,
      skipReflection: first.policy.skipReflection,
    };
    batchedMesh.userData.__baseCastShadow = first.policy.castShadow;
    batchedMesh.castShadow = first.policy.castShadow;
    batchedMesh.receiveShadow = true;
    batchedMesh.frustumCulled = false;
    if (first.policy.skipReflection) {
      batchedMesh.userData.marineSkipReflection = true;
    }

    first.compObject.add(batchedMesh);

    for (const item of entries) {
      item.mesh.parent?.remove(item.mesh);
      item.mesh.geometry?.dispose();
    }

    mergedMeshes += entries.length;
    createdBuckets += 1;
  }

  return { mergedMeshes, createdBuckets };
}
