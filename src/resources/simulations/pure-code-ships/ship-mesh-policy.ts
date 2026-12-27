import * as THREE from 'three';

export const ACTUATOR_NAME_RE =
  /fin|prop|rudder|pod|thruster|derrick|slosh|tank|winch|cutter|spud|gun|vls|hq10|hangar|radar|heli|topdrive|indicator/i;
export const SHELL_NAME_RE =
  /hull|deck|super|cabin|house|bridge|bulwark|funnel|coaming|sponsor|pontoon|column|bracing|shell|casing/i;
export const TINY_DETAIL_NAME_RE =
  /chair|table|furniture|railing|handrail|stanchion|bollard|cleat|ladder|lifebuoy|sensor|lamp|antenna|indicator|pane|window|grill|vent|pipe|valve/i;
export const FINE_OUTFITTING_NAME_RE =
  /lashing\.(ladders|guardrails)|mooring-cable|perimeter-rail|twistlock|balcony_chair|balcony_table|am_inst_(chair|table|lounger|planter|sofa|bin|lifering)/i;

function estimateMeshTriangleCount(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  if (!geo) return 0;
  if (geo.index) return Math.floor(geo.index.count / 3);
  const pos = geo.getAttribute?.('position') ?? geo.attributes?.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

export interface ShipMeshRenderPolicy {
  castShadow: boolean;
  skipReflection: boolean;
}

function isThreeMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  return obj instanceof THREE.Mesh || (obj as THREE.Mesh).isMesh === true;
}

function isThreeInstancedMesh(obj: THREE.Object3D): obj is THREE.InstancedMesh {
  return obj instanceof THREE.InstancedMesh || (obj as THREE.InstancedMesh).isInstancedMesh === true;
}

export function isTeachingInternalNode(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.usageTag === 'teaching-internal') return true;
    curr = curr.parent;
  }
  return false;
}

export function classifyShipMeshRenderPolicy(obj: THREE.Object3D): ShipMeshRenderPolicy {
  if (!isThreeMesh(obj)) {
    return { castShadow: false, skipReflection: false };
  }
  const preset = obj.userData?.__batchedPolicy as ShipMeshRenderPolicy | undefined;
  if (preset && typeof preset.castShadow === 'boolean' && typeof preset.skipReflection === 'boolean') {
    return preset;
  }
  if (isTeachingInternalNode(obj)) {
    return { castShadow: false, skipReflection: true };
  }
  const name = obj.name || '';
  if (obj.userData.marineDetail || FINE_OUTFITTING_NAME_RE.test(name) || /^Cargo\.marks\./.test(name)) {
    return { castShadow: false, skipReflection: true };
  }
  if (SHELL_NAME_RE.test(name) || /^Cargo\.instances\.exterior\./.test(name)) {
    return { castShadow: true, skipReflection: false };
  }
  const tris = estimateMeshTriangleCount(obj);
  const isTinyDetailName = TINY_DETAIL_NAME_RE.test(name);
  const isMicroGeometry = tris > 0 && tris <= 48;
  const isSmallInstancedProp = isThreeInstancedMesh(obj) && tris > 0 && tris <= 64;
  if (isTinyDetailName || isMicroGeometry || isSmallInstancedProp) {
    return { castShadow: false, skipReflection: true };
  }
  return { castShadow: true, skipReflection: false };
}

export function isNodeShellCandidate(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  let matchedShell = false;
  while (curr) {
    if (curr.userData?.usageTag === 'teaching-internal') return false;
    const name = curr.name || '';
    if (ACTUATOR_NAME_RE.test(name)) return false;
    if (SHELL_NAME_RE.test(name)) matchedShell = true;
    curr = curr.parent;
  }
  return matchedShell || obj.name === '';
}
