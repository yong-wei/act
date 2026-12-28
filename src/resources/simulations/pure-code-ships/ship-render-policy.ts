import * as THREE from 'three';
import type { PureCodeShipAssembly, PureShipQualityTier } from './loader';
import { classifyShipMeshRenderPolicy, isTeachingInternalNode } from './ship-mesh-policy';

// The flag deforms in place. Lid instances change their local matrices after
// creation. Ordinary props, doors, azipods and cranes move via their parents.
const CHANGING_BOUNDS = /NATIONAL_FLAG|VLS_.*_LIDS|SWING_CABLE|::swing_|_WIRE_SEGMENT/i;

function boundedInLocalFrame(mesh: THREE.Mesh) {
  if (
    (mesh as THREE.SkinnedMesh).isSkinnedMesh ||
    mesh.morphTargetInfluences ||
    mesh.userData.componentId === 'NATIONAL_FLAG' ||
    CHANGING_BOUNDS.test(mesh.name) ||
    !mesh.geometry?.getAttribute('position')
  )
    return false;
  const instanced = mesh as THREE.InstancedMesh;
  let sphere: THREE.Sphere | null;
  if (instanced.isInstancedMesh) {
    if (!instanced.boundingSphere) instanced.computeBoundingSphere();
    sphere = instanced.boundingSphere;
  } else {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    sphere = mesh.geometry.boundingSphere;
  }
  return Boolean(
    sphere && Number.isFinite(sphere.radius) && sphere.radius > 0 && Number.isFinite(sphere.center.lengthSq()),
  );
}

/** Apply once after batching. Use local spheres so a rigid joint can safely move. */
export function prepareShipForRendering(assembly: PureCodeShipAssembly) {
  assembly.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const policy = classifyShipMeshRenderPolicy(mesh);
    obj.userData.__baseCastShadow = policy.castShadow;
    mesh.castShadow = policy.castShadow;
    mesh.receiveShadow = !isTeachingInternalNode(mesh);
    mesh.frustumCulled = boundedInLocalFrame(mesh);
    if (policy.skipReflection) obj.userData.marineSkipReflection = true;
    else delete obj.userData.marineSkipReflection;
  });
}

const localEye = new THREE.Vector3();
const worldScale = new THREE.Vector3();

/** Use the distance to the closest part of the centreline. A stern close-up
 * must not lose detail just because the bow of a 400 m vessel is far away. */
export function updateProjectedShipDetail(
  assembly: PureCodeShipAssembly,
  camera: THREE.Camera,
  drawingHeight: number,
  tier: PureShipQualityTier,
  previous?: PureShipQualityTier,
  inspecting = false,
): PureShipQualityTier {
  let next: PureShipQualityTier = tier;
  if (!inspecting && tier !== 'low') {
    const { root, metadata } = assembly;
    const scale = root.getWorldScale(worldScale).y;
    const projected = Math.abs(camera.projectionMatrix.elements[5]!) * drawingHeight * 0.5;
    let pixelsPerMetre = projected * scale;
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      camera.getWorldPosition(localEye);
      root.worldToLocal(localEye);
      localEye.z -= THREE.MathUtils.clamp(localEye.z, -metadata.loaM * 0.5, metadata.loaM * 0.5);
      pixelsPerMetre = projected / Math.max(1, localEye.length());
    }
    // Hold the previous state in a small band around each transition.
    const fine = previous === 'high' ? 7.2 : 8.6;
    const mid = previous === 'low' ? 3.2 : 2.6;
    if (pixelsPerMetre < mid) next = 'low';
    else if (tier === 'medium' || pixelsPerMetre < fine) next = 'medium';
  }
  if (next !== previous) assembly.rig.setDetailTier(next);
  return next;
}
