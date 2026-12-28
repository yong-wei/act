/**
 * 按包围盒取景：把整艘模型装进透视相机画面，并断言投影是否落在视口内。
 */
import * as THREE from 'three';

import type { VesselHullCollider } from './hull-collision-bounds';
import { MARINE_WATER_BASE_Y } from '../water/water-datum';
import type { ShotFrame } from './stay-put';

const CORNER_OFFSETS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1],
  [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

export interface IntroInsets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 保留开场分镜的视线，按教学面板、任务栏与提示条之间的区域取景。 */
export function frameVesselIntro(
  frame: ShotFrame, collider: VesselHullCollider | null | undefined,
  ship: { readonly x: number; readonly z: number }, heading: number, fovDeg: number,
  aspect: number, cutaway = false, weight = 1, docks?: IntroInsets,
): ShotFrame {
  if (!collider || !(aspect > 0) || weight <= 0) return frame;
  const forward = frame.target.clone().sub(frame.position);
  const horizontal = Math.hypot(forward.x, forward.z);
  if (horizontal < 1e-6) return frame;
  const half = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
  const leftInset = docks?.left ?? 0, rightInset = docks?.right ?? 0;
  const topInset = docks?.top ?? 0, bottomInset = docks?.bottom ?? 0;
  const centerX = half * aspect * (leftInset - rightInset);
  const centerY = half * (bottomInset - topInset);
  const tanX = half * aspect * Math.max(0.15, 1 - leftInset - rightInset) * 0.85;
  const tanY = half * Math.min(0.72, Math.max(0.15, 1 - topInset - bottomInset) * 0.85);
  // 上下避让用俯仰补偿，不能把低机位镜头整体推入水下。后退方向的垂直分量
  // 限制在水平线或更高；为仰拍保留下半视锥的余量，保证下边界有解。
  const pitch = Math.min(
    Math.atan2(forward.y, horizontal) - Math.atan(centerY),
    Math.atan(tanY * 0.6 - centerY),
  );
  const look = new THREE.Vector3(forward.x / horizontal, 0, forward.z / horizontal);
  const right = new THREE.Vector3(-look.z, 0, look.x);
  look.multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch));
  const up = new THREE.Vector3().crossVectors(right, look);
  const targetDepth = forward.dot(look);
  const pullY = Math.min(centerY, -Math.tan(pitch));
  const drift = centerY - pullY;
  const relative = new THREE.Vector3();
  const sin = Math.sin(heading), cos = Math.cos(heading);
  let retreat = 0;
  for (const body of collider.primitives) {
    const left = body.kind === 'box' ? body.acrossMin : -body.halfBeamMax;
    const starboard = body.kind === 'box' ? body.acrossMax : body.halfBeamMax;
    const bottom = cutaway ? body.heightMin : Math.max(MARINE_WATER_BASE_Y, body.heightMin);
    for (const [i, j, k] of CORNER_OFFSETS) {
      const along = i ? body.alongMax : body.alongMin;
      const across = j ? starboard : left;
      relative.set(ship.x + sin * along - cos * across, k ? body.heightMax : bottom,
        ship.z + cos * along + sin * across).sub(frame.position);
      const depth = relative.dot(look);
      const acrossView = relative.dot(right) + centerX * (targetDepth - depth);
      const aboveView = relative.dot(up) - centerY * depth;
      // 每退一单位深度，上、下两条边界分别多出 tanY ± drift 的空间。
      retreat = Math.max(retreat, Math.abs(acrossView) / tanX - depth,
        (aboveView - tanY * depth) / (tanY + drift),
        (-aboveView - tanY * depth) / (tanY - drift));
    }
  }
  const position = frame.position.clone().addScaledVector(look, -retreat)
    .addScaledVector(up, -pullY * retreat).addScaledVector(right, -centerX * (targetDepth + retreat));
  const target = position.clone().addScaledVector(look, targetDepth + retreat);
  return { position: position.lerp(frame.position, 1 - weight), target: target.lerp(frame.target, 1 - weight) };
}

export function framePerspectiveCameraToBox(
  box: THREE.Box3,
  fovDeg = 45,
  aspect = 16 / 9,
  padding = 1.25,
): ShotFrame {
  const target = box.getCenter(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, 1);
  const fov = THREE.MathUtils.degToRad(fovDeg);
  const halfFov = fov / 2;
  const fitHeight = radius / Math.sin(halfFov);
  const fitWidth = radius / Math.sin(Math.atan(Math.tan(halfFov) * aspect));
  const distance = Math.max(fitHeight, fitWidth) * padding;
  const direction = new THREE.Vector3(1, 0.55, 1).normalize();
  return {
    position: target.clone().addScaledVector(direction, distance),
    target,
  };
}

export function boxProjectsInsideNdc(
  camera: THREE.Camera,
  box: THREE.Box3,
  margin = 0.02,
): boolean {
  if (box.isEmpty()) return false;
  camera.updateMatrixWorld();
  if (camera instanceof THREE.PerspectiveCamera) camera.updateProjectionMatrix();
  const min = box.min;
  const size = box.getSize(new THREE.Vector3());
  const limit = 1 + margin;
  for (const [x, y, z] of CORNER_OFFSETS) {
    const corner = new THREE.Vector3(
      min.x + size.x * x,
      min.y + size.y * y,
      min.z + size.z * z,
    ).project(camera);
    if (
      !Number.isFinite(corner.x)
      || !Number.isFinite(corner.y)
      || corner.x < -limit
      || corner.x > limit
      || corner.y < -limit
      || corner.y > limit
      || corner.z < -1
      || corner.z > 1
    ) {
      return false;
    }
  }
  return true;
}
