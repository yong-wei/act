import * as THREE from 'three';

import type { FleetShipLivePose } from '../../components/versioned-fleet-ship';

const _euler = new THREE.Euler(0, 0, 0, 'XYZ');
const _scaleVec = new THREE.Vector3(1, 1, 1);
const _rootInvMatrix = new THREE.Matrix4();
const _worldPos = new THREE.Vector3();
const _box = new THREE.Box3();

/**
 * 与 `VersionedFleetShip` 保持逐帧完全一致的世界位姿合成：
 * `position = (x, verticalOffsetY + waterY, z)`，
 * `rotation = Euler(pitchRad, -headingRad + π/2, rollRad, 'XYZ')`。
 * 直接由物理与视觉共用同一 livePoseRef 在同一帧合成，避免因 Suspense 子树先后导致的 1 帧滞后。
 */
export function composeFleetShipWorldTransform(
  pose: Pick<FleetShipLivePose, 'position' | 'headingRad' | 'waterY' | 'pitchRad' | 'rollRad'>,
  verticalOffsetY: number,
  scale: number,
  outPosition: THREE.Vector3,
  outQuaternion: THREE.Quaternion,
  outMatrix?: THREE.Matrix4,
): void {
  outPosition.set(pose.position.x, verticalOffsetY + (pose.waterY ?? 0), pose.position.z);
  _euler.set(pose.pitchRad ?? 0, -pose.headingRad + Math.PI / 2, pose.rollRad ?? 0, 'XYZ');
  outQuaternion.setFromEuler(_euler);
  if (outMatrix) {
    _scaleVec.set(scale, scale, scale);
    outMatrix.compose(outPosition, outQuaternion, _scaleVec);
  }
}

export type ShipNodeAnchorMode = 'box-center' | 'origin';

/**
 * 在已挂载的 `shipRoot`（`fleet-ship-root`）下解析真实命名构件的船体局部锚点。
 *
 * 注意：当船模经 `<primitive scale={scale}>` 挂载时，先 `updateWorldMatrix(true, true)`，
 * 再将节点世界坐标左乘 `shipRoot.matrixWorld` 的逆矩阵。所得局部坐标已内含模型缩放倍率，
 * 直接放入应用了 `composeFleetShipWorldTransform(..., scale=1)` 的外层标注组即可精确贴合，
 * 切勿再次乘以 `scale`；仅当节点尚未挂载而走 `fallbackScaledLocalPos` 时需由调用方按实际 `scale` 传入。
 */
export function resolveShipLocalNodeAnchor(
  shipRoot: THREE.Object3D | null | undefined,
  nodeName: string,
  mode: ShipNodeAnchorMode,
  fallbackScaledLocalPos: readonly [number, number, number],
  outLocalPos: THREE.Vector3,
): boolean {
  if (shipRoot) {
    const node =
      shipRoot.getObjectByName(nodeName) ??
      shipRoot.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(nodeName));
    if (node) {
      shipRoot.updateWorldMatrix(true, true);
      if (mode === 'box-center') {
        _box.setFromObject(node);
        if (!_box.isEmpty()) {
          _box.getCenter(_worldPos);
        } else {
          node.getWorldPosition(_worldPos);
        }
      } else {
        node.getWorldPosition(_worldPos);
      }
      _rootInvMatrix.copy(shipRoot.matrixWorld).invert();
      outLocalPos.copy(_worldPos).applyMatrix4(_rootInvMatrix);
      return true;
    }
  }
  outLocalPos.set(fallbackScaledLocalPos[0], fallbackScaledLocalPos[1], fallbackScaledLocalPos[2]);
  return false;
}

/**
 * 平台 NED 航向角（0 指向正北即世界 `+X`，+90° 指向正东即世界 `+Z`）
 * 转换为局部 `+X` 基准几何体的 `rotation.y` 偏航角：
 * `R_y(-h) * (1, 0, 0) = (cos h, 0, sin h)`。
 */
export function nedHeadingToLocalYawRad(headingRad: number): number {
  return -headingRad;
}

/** 平台 NED 航向角对应的水平单位向量 `(cos h, sin h)`（世界 X-Z 平面）。 */
export function nedDirectionXZ(headingRad: number): { readonly x: number; readonly z: number } {
  return {
    x: Math.cos(headingRad),
    z: Math.sin(headingRad),
  };
}

export interface FinLiftSmootherState {
  smoothedDeg: number;
  active: boolean;
  dirSign: 1 | -1;
}

export interface FinLiftSmootherOutput {
  readonly visible: boolean;
  readonly stalled: boolean;
  readonly dirSign: 1 | -1;
  readonly shaftLen: number;
  readonly coneScale: number;
  readonly absDeg: number;
}

export function createFinLiftSmoother(): FinLiftSmootherState {
  return {
    smoothedDeg: 0,
    active: false,
    dirSign: 1,
  };
}

export interface FinLiftSmootherOptions {
  readonly tauSec?: number;
  readonly activateDeg?: number;
  readonly deactivateDeg?: number;
  readonly stallDeg?: number;
  readonly maxDeg?: number;
  readonly snap?: boolean;
}

function smoothstepRange(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 减摇鳍升力箭头抗高频闪烁平滑器：
 * 1. 一阶指数低通过滤波浪频微颤（`tauSec = 0.08`；暂停或复位时 `snap=true` 瞬时对齐）；
 * 2. 施密特双阈值迟滞死区（`activate=0.35°` / `deactivate=0.15°`），消除零点附近临界通断闪烁；
 * 3. 从零连续生长的杆长与锥头缩放，过零先缩至 0 再反相伸长，消除突跳翻转。
 */
export function stepFinLiftSmoother(
  state: FinLiftSmootherState,
  targetDeg: number,
  dtSec: number,
  options: FinLiftSmootherOptions = {},
): FinLiftSmootherOutput {
  const {
    tauSec = 0.08,
    activateDeg = 0.35,
    deactivateDeg = 0.15,
    stallDeg = 22.5,
    maxDeg = 25,
    snap = false,
  } = options;

  const cleanTarget = Number.isFinite(targetDeg) ? targetDeg : 0;
  if (snap || dtSec <= 0 || tauSec <= 0) {
    state.smoothedDeg = cleanTarget;
  } else {
    const clampedDt = Math.min(dtSec, 0.1);
    const alpha = 1 - Math.exp(-clampedDt / tauSec);
    state.smoothedDeg += (cleanTarget - state.smoothedDeg) * alpha;
  }

  const absDeg = Math.abs(state.smoothedDeg);
  if (!state.active && absDeg >= activateDeg) {
    state.active = true;
  } else if (state.active && absDeg <= deactivateDeg) {
    state.active = false;
  }

  if (absDeg >= deactivateDeg) {
    state.dirSign = state.smoothedDeg >= 0 ? 1 : -1;
  }

  if (!state.active) {
    return {
      visible: false,
      stalled: false,
      dirSign: state.dirSign,
      shaftLen: 0,
      coneScale: 0,
      absDeg,
    };
  }

  const norm = Math.min(1, Math.max(0, (absDeg - deactivateDeg) / Math.max(1e-3, maxDeg - deactivateDeg)));
  const shaftLen = 0.35 + norm * 9.2;
  const coneScale = smoothstepRange(deactivateDeg, 1.4, absDeg);
  return {
    visible: true,
    stalled: absDeg >= stallDeg,
    dirSign: state.dirSign,
    shaftLen,
    coneScale,
    absDeg,
  };
}
