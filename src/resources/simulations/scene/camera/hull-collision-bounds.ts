import * as THREE from 'three';

import type { VesselCourseKey } from '../../experiments/course-catalog';
import { VESSEL_COURSES } from '../../experiments/course-catalog';
import { getPureCodeShipManifest, type PureCodeShipManifest } from '../../pure-code-ships/loader';

/** 船体局域坐标（沿艏、向右舷、向上为正，单位：m）。 */
export interface ShipLocalPoint {
  readonly alongM: number;
  readonly acrossM: number;
  readonly heightM: number;
}

export interface HullBoxPrimitive {
  readonly kind: 'box';
  readonly alongMin: number;
  readonly alongMax: number;
  readonly acrossMin: number;
  readonly acrossMax: number;
  readonly heightMin: number;
  readonly heightMax: number;
}

export interface HullTaperedPrimitive {
  readonly kind: 'tapered-hull';
  readonly alongMin: number;
  readonly alongMax: number;
  readonly halfBeamMax: number;
  readonly heightMin: number;
  readonly heightMax: number;
  readonly bowPower: number;
  readonly sternPower: number;
}

export type HullColliderPrimitive = HullBoxPrimitive | HullTaperedPrimitive;

export interface VesselHullCollider {
  readonly courseKey: VesselCourseKey;
  readonly primitives: readonly HullColliderPrimitive[];
  readonly overallMinAlongM: number;
  readonly overallMaxAlongM: number;
  readonly overallMinAcrossM: number;
  readonly overallMaxAcrossM: number;
  readonly overallMinHeightM: number;
  readonly overallMaxHeightM: number;
}

export interface HullSdfHit {
  /** 与船体碰撞体表面的有符号距离（>0 在外，<0 在内）。 */
  readonly distance: number;
  /** 指向外部的单位法线（船体局域坐标）。 */
  readonly normal: ShipLocalPoint;
}

export interface HullClearanceResult {
  readonly point: ShipLocalPoint;
  readonly adjusted: boolean;
  readonly minDistanceBefore: number;
}

export interface WorldHullClearanceResult {
  readonly position: THREE.Vector3;
  readonly adjusted: boolean;
  readonly minDistanceBefore: number;
}

export type SafeTrajectoryPlan =
  | { readonly kind: 'linear' }
  | { readonly kind: 'bezier'; readonly control: ShipLocalPoint };

/** 覆盖相机 near=1.0 与斜角近裁剪面的安全净空边距。 */
export const DEFAULT_CAMERA_HULL_MARGIN_M = 3.0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildColliderEnvelope(
  courseKey: VesselCourseKey,
  primitives: readonly HullColliderPrimitive[],
): VesselHullCollider {
  let minA = Infinity;
  let maxA = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  let minH = Infinity;
  let maxH = -Infinity;
  for (const prim of primitives) {
    minA = Math.min(minA, prim.alongMin);
    maxA = Math.max(maxA, prim.alongMax);
    if (prim.kind === 'box') {
      minC = Math.min(minC, prim.acrossMin);
      maxC = Math.max(maxC, prim.acrossMax);
    } else {
      minC = Math.min(minC, -prim.halfBeamMax);
      maxC = Math.max(maxC, prim.halfBeamMax);
    }
    minH = Math.min(minH, prim.heightMin);
    maxH = Math.max(maxH, prim.heightMax);
  }
  return {
    courseKey,
    primitives,
    overallMinAlongM: minA,
    overallMaxAlongM: maxA,
    overallMinAcrossM: minC,
    overallMaxAcrossM: maxC,
    overallMinHeightM: minH,
    overallMaxHeightM: maxH,
  };
}

function buildManifestFallbackCollider(
  courseKey: VesselCourseKey,
  manifest: PureCodeShipManifest,
): VesselHullCollider {
  const minB = manifest.bounds.min;
  const maxB = manifest.bounds.max;
  const alongMin = minB[2] ?? -60;
  const alongMax = maxB[2] ?? 60;
  const acrossMin = -(maxB[0] ?? 15);
  const acrossMax = -(minB[0] ?? -15);
  const heightMin = minB[1] ?? -8;
  const heightMax = maxB[1] ?? 36;
  const halfBeamMax = Math.max(Math.abs(acrossMin), Math.abs(acrossMax));
  const hullDeckHeight = Math.min(heightMax, Math.max(heightMin + 8, (heightMax - heightMin) * 0.35 + heightMin));
  const primitives: HullColliderPrimitive[] = [
    {
      kind: 'tapered-hull',
      alongMin,
      alongMax,
      halfBeamMax,
      heightMin,
      heightMax: hullDeckHeight,
      bowPower: 3.0,
      sternPower: 4.5,
    },
  ];
  if (heightMax > hullDeckHeight + 1) {
    primitives.push({
      kind: 'box',
      alongMin: alongMin * 0.78,
      alongMax: alongMax * 0.72,
      acrossMin: acrossMin * 0.88,
      acrossMax: acrossMax * 0.88,
      heightMin: hullDeckHeight - 0.5,
      heightMax,
    });
  }
  return buildColliderEnvelope(courseKey, primitives);
}

const CRUISE_HULL_COLLIDER = buildColliderEnvelope('cruise', [
  {
    kind: 'tapered-hull',
    alongMin: -161.6,
    alongMax: 161.8,
    halfBeamMax: 18.6,
    heightMin: -8.3,
    heightMax: 23.6,
    bowPower: 3.5,
    sternPower: 5.0,
  },
  {
    kind: 'box',
    alongMin: -158.6,
    alongMax: 140.5,
    acrossMin: -23.5,
    acrossMax: 23.5,
    heightMin: 10.4,
    heightMax: 67.5,
  },
  {
    kind: 'box',
    alongMin: -107.7,
    alongMax: 95.4,
    acrossMin: -17.3,
    acrossMax: 17.3,
    heightMin: 47.0,
    heightMax: 84.2,
  },
]);

const DRILLING_HULL_COLLIDER = buildColliderEnvelope('drilling', [
  { kind: 'box', alongMin: -57.0, alongMax: 57.0, acrossMin: -39.4, acrossMax: -19.1, heightMin: -19.0, heightMax: -10.2 },
  { kind: 'box', alongMin: -57.0, alongMax: 57.0, acrossMin: 19.1, acrossMax: 39.4, heightMin: -19.0, heightMax: -10.2 },
  { kind: 'box', alongMin: 20.6, alongMax: 38.0, acrossMin: -39.2, acrossMax: -20.6, heightMin: -10.5, heightMax: 12.3 },
  { kind: 'box', alongMin: -38.0, alongMax: -20.6, acrossMin: -39.2, acrossMax: -20.6, heightMin: -10.5, heightMax: 12.3 },
  { kind: 'box', alongMin: 20.6, alongMax: 38.0, acrossMin: 20.6, acrossMax: 39.2, heightMin: -10.5, heightMax: 12.3 },
  { kind: 'box', alongMin: -38.0, alongMax: -20.6, acrossMin: 20.6, acrossMax: 39.2, heightMin: -10.5, heightMax: 12.3 },
  { kind: 'box', alongMin: -41.2, alongMax: 41.2, acrossMin: -40.1, acrossMax: 40.1, heightMin: 10.4, heightMax: 24.1 },
  { kind: 'box', alongMin: 25.9, alongMax: 54.1, acrossMin: 12.7, acrossMax: 41.1, heightMin: 19.5, heightMax: 26.5 },
  { kind: 'box', alongMin: -25.8, alongMax: 12.5, acrossMin: -20.9, acrossMax: 11.5, heightMin: 19.5, heightMax: 119.1 },
]);

const DESTROYER_HULL_COLLIDER = buildColliderEnvelope('destroyer', [
  {
    kind: 'tapered-hull',
    alongMin: -89.9,
    alongMax: 89.8,
    halfBeamMax: 10.5,
    heightMin: -7.9,
    heightMax: 8.2,
    bowPower: 3.2,
    sternPower: 4.5,
  },
  { kind: 'box', alongMin: -66.5, alongMax: 42.0, acrossMin: -9.8, acrossMax: 9.8, heightMin: 7.0, heightMax: 21.5 },
  { kind: 'box', alongMin: 8.0, alongMax: 24.0, acrossMin: -4.0, acrossMax: 4.0, heightMin: 20.5, heightMax: 39.2 },
]);

const LNG_HULL_COLLIDER = buildColliderEnvelope('lng', [
  {
    kind: 'tapered-hull',
    alongMin: -149.6,
    alongMax: 149.6,
    halfBeamMax: 24.2,
    heightMin: -11.6,
    heightMax: 15.5,
    bowPower: 3.3,
    sternPower: 4.8,
  },
  { kind: 'box', alongMin: -94.0, alongMax: 108.0, acrossMin: -20.5, acrossMax: 20.5, heightMin: 14.0, heightMax: 26.5 },
  { kind: 'box', alongMin: -132.0, alongMax: -98.0, acrossMin: -18.0, acrossMax: 18.0, heightMin: 14.5, heightMax: 47.0 },
]);

const CONTAINER_HULL_COLLIDER = buildColliderEnvelope('container', [
  {
    kind: 'tapered-hull',
    alongMin: -200.1,
    alongMax: 200.0,
    halfBeamMax: 31.4,
    heightMin: -16.6,
    heightMax: 19.5,
    bowPower: 3.4,
    sternPower: 5.0,
  },
  { kind: 'box', alongMin: -188.0, alongMax: 176.0, acrossMin: -30.0, acrossMax: 30.0, heightMin: 18.0, heightMax: 42.5 },
  { kind: 'box', alongMin: 70.0, alongMax: 96.0, acrossMin: -30.0, acrossMax: 30.0, heightMin: 18.0, heightMax: 66.2 },
  { kind: 'box', alongMin: -136.0, alongMax: -114.0, acrossMin: -13.0, acrossMax: 13.0, heightMin: 18.0, heightMax: 63.0 },
]);

const ICEBREAKER_HULL_COLLIDER = buildColliderEnvelope('icebreaker', [
  {
    kind: 'tapered-hull',
    alongMin: -63.1,
    alongMax: 61.3,
    halfBeamMax: 12.1,
    heightMin: -8.4,
    heightMax: 12.5,
    bowPower: 3.0,
    sternPower: 4.6,
  },
  { kind: 'box', alongMin: -34.0, alongMax: 30.0, acrossMin: -11.5, acrossMax: 11.5, heightMin: 11.5, heightMax: 26.0 },
  { kind: 'box', alongMin: 12.0, alongMax: 26.0, acrossMin: -5.0, acrossMax: 5.0, heightMin: 25.0, heightMax: 41.5 },
]);

const DREDGER_HULL_COLLIDER = buildColliderEnvelope('dredger', [
  {
    kind: 'tapered-hull',
    alongMin: -60.0,
    alongMax: 44.0,
    halfBeamMax: 11.6,
    heightMin: -7.5,
    heightMax: 7.2,
    bowPower: 2.8,
    sternPower: 4.6,
  },
  { kind: 'box', alongMin: 12.0, alongMax: 38.0, acrossMin: -11.0, acrossMax: 11.0, heightMin: 6.5, heightMax: 24.0 },
  { kind: 'box', alongMin: 38.0, alongMax: 79.2, acrossMin: -5.0, acrossMax: 5.0, heightMin: -4.0, heightMax: 16.5 },
  { kind: 'box', alongMin: -57.0, alongMax: -51.0, acrossMin: -11.0, acrossMax: 11.0, heightMin: -8.0, heightMax: 28.0 },
]);

const COLLIDER_CACHE = new Map<VesselCourseKey, VesselHullCollider>([
  ['destroyer', DESTROYER_HULL_COLLIDER],
  ['lng', LNG_HULL_COLLIDER],
  ['container', CONTAINER_HULL_COLLIDER],
  ['cruise', CRUISE_HULL_COLLIDER],
  ['drilling', DRILLING_HULL_COLLIDER],
  ['icebreaker', ICEBREAKER_HULL_COLLIDER],
  ['dredger', DREDGER_HULL_COLLIDER],
]);

/** 获取指定实验船型的复合船壳碰撞包络（纯代码 manifest 自动适配全部 7 船）。 */
export function getVesselHullCollider(courseKey: VesselCourseKey): VesselHullCollider {
  const cached = COLLIDER_CACHE.get(courseKey);
  if (cached) return cached;
  const manifest = getPureCodeShipManifest(VESSEL_COURSES[courseKey].logicalModelId);
  const built = buildManifestFallbackCollider(courseKey, manifest);
  COLLIDER_CACHE.set(courseKey, built);
  return built;
}

/**
 * 将世界坐标逆变换至船体局域坐标 `(alongM, acrossM, heightM)`，
 * 与 `resolveShipLocalWorldPoint` 严格正交互逆。
 */
export function worldToShipLocalOffset(
  worldPos: THREE.Vector3 | { readonly x: number; readonly y: number; readonly z: number },
  shipPos: { readonly x: number; readonly z: number },
  headingSceneRad: number,
): ShipLocalPoint {
  const dx = worldPos.x - shipPos.x;
  const dz = worldPos.z - shipPos.z;
  const sinH = Math.sin(headingSceneRad);
  const cosH = Math.cos(headingSceneRad);
  return {
    alongM: dx * sinH + dz * cosH,
    acrossM: -dx * cosH + dz * sinH,
    heightM: worldPos.y,
  };
}

export function shipLocalOffsetToWorld(
  shipPos: { readonly x: number; readonly z: number },
  headingSceneRad: number,
  offset: ShipLocalPoint,
): THREE.Vector3 {
  const sinH = Math.sin(headingSceneRad);
  const cosH = Math.cos(headingSceneRad);
  return new THREE.Vector3(
    shipPos.x + sinH * offset.alongM - cosH * offset.acrossM,
    offset.heightM,
    shipPos.z + cosH * offset.alongM + sinH * offset.acrossM,
  );
}

function evaluateBoxPrimitiveSdf(
  alongM: number,
  acrossM: number,
  heightM: number,
  alongMin: number,
  alongMax: number,
  acrossMin: number,
  acrossMax: number,
  heightMin: number,
  heightMax: number,
): HullSdfHit {
  const ca = (alongMin + alongMax) * 0.5;
  const ha = Math.max(0.01, (alongMax - alongMin) * 0.5);
  const cc = (acrossMin + acrossMax) * 0.5;
  const hc = Math.max(0.01, (acrossMax - acrossMin) * 0.5);
  const ch = (heightMin + heightMax) * 0.5;
  const hh = Math.max(0.01, (heightMax - heightMin) * 0.5);

  const da = alongM - ca;
  const dc = acrossM - cc;
  const dh = heightM - ch;

  const qa = Math.abs(da) - ha;
  const qc = Math.abs(dc) - hc;
  const qh = Math.abs(dh) - hh;

  const oa = Math.max(qa, 0);
  const oc = Math.max(qc, 0);
  const oh = Math.max(qh, 0);
  const outDist = Math.hypot(oa, oc, oh);

  if (outDist > 1e-7) {
    return {
      distance: outDist,
      normal: {
        alongM: ((da >= 0 ? 1 : -1) * oa) / outDist,
        acrossM: ((dc >= 0 ? 1 : -1) * oc) / outDist,
        heightM: ((dh >= 0 ? 1 : -1) * oh) / outDist,
      },
    };
  }

  const maxInside = Math.max(qa, qc, qh);
  if (qa >= qc && qa >= qh) {
    return { distance: maxInside, normal: { alongM: da >= 0 ? 1 : -1, acrossM: 0, heightM: 0 } };
  }
  if (qc >= qa && qc >= qh) {
    return { distance: maxInside, normal: { alongM: 0, acrossM: dc >= 0 ? 1 : -1, heightM: 0 } };
  }
  return { distance: maxInside, normal: { alongM: 0, acrossM: 0, heightM: dh >= 0 ? 1 : -1 } };
}

function resolveTaperedHalfBeam(prim: HullTaperedPrimitive, alongM: number): number {
  const mid = (prim.alongMin + prim.alongMax) * 0.5;
  if (alongM >= mid) {
    const bowLen = Math.max(1, prim.alongMax - mid);
    const u = clamp((alongM - mid) / bowLen, 0, 1);
    return prim.halfBeamMax * Math.max(0.08, 1 - Math.pow(u, prim.bowPower));
  }
  const sternLen = Math.max(1, mid - prim.alongMin);
  const u = clamp((mid - alongM) / sternLen, 0, 1);
  return prim.halfBeamMax * Math.max(0.12, 1 - Math.pow(u, prim.sternPower));
}

function evaluatePrimitiveSdf(prim: HullColliderPrimitive, p: ShipLocalPoint): HullSdfHit {
  if (prim.kind === 'box') {
    return evaluateBoxPrimitiveSdf(
      p.alongM,
      p.acrossM,
      p.heightM,
      prim.alongMin,
      prim.alongMax,
      prim.acrossMin,
      prim.acrossMax,
      prim.heightMin,
      prim.heightMax,
    );
  }
  const hb = resolveTaperedHalfBeam(prim, p.alongM);
  return evaluateBoxPrimitiveSdf(
    p.alongM,
    p.acrossM,
    p.heightM,
    prim.alongMin,
    prim.alongMax,
    -hb,
    hb,
    prim.heightMin,
    prim.heightMax,
  );
}

/** 计算局域点对复合船壳碰撞体的最小有符号距离及外推单位法线。 */
export function evaluateHullSdf(collider: VesselHullCollider, point: ShipLocalPoint): HullSdfHit {
  let best: HullSdfHit = {
    distance: Infinity,
    normal: { alongM: 0, acrossM: 1, heightM: 0 },
  };
  for (const prim of collider.primitives) {
    const hit = evaluatePrimitiveSdf(prim, point);
    if (hit.distance < best.distance) {
      best = hit;
    }
  }
  return best;
}

/** 对局域相机坐标执行最多 4 轮多体最小穿透外推，确保所有碰撞体满足安全边距。 */
export function resolveLocalHullClearance(
  collider: VesselHullCollider,
  point: ShipLocalPoint,
  marginM = DEFAULT_CAMERA_HULL_MARGIN_M,
): HullClearanceResult {
  const initial = evaluateHullSdf(collider, point);
  if (initial.distance >= marginM) {
    return { point, adjusted: false, minDistanceBefore: initial.distance };
  }

  let currAlong = point.alongM;
  let currAcross = point.acrossM;
  let currHeight = point.heightM;

  for (let iter = 0; iter < 4; iter += 1) {
    const hit = evaluateHullSdf(collider, { alongM: currAlong, acrossM: currAcross, heightM: currHeight });
    if (hit.distance >= marginM) break;
    const push = marginM - hit.distance + 0.02;
    currAlong += hit.normal.alongM * push;
    currAcross += hit.normal.acrossM * push;
    currHeight += hit.normal.heightM * push;
  }

  return {
    point: { alongM: currAlong, acrossM: currAcross, heightM: currHeight },
    adjusted: true,
    minDistanceBefore: initial.distance,
  };
}

/** 将世界坐标下的相机位置限制在复合船壳碰撞体安全边距之外（保留显式豁免入口）。 */
export function resolveWorldHullClearance(
  collider: VesselHullCollider,
  worldPos: THREE.Vector3,
  shipPos: { readonly x: number; readonly z: number },
  headingSceneRad: number,
  marginM = DEFAULT_CAMERA_HULL_MARGIN_M,
): WorldHullClearanceResult {
  const local = worldToShipLocalOffset(worldPos, shipPos, headingSceneRad);
  const resolved = resolveLocalHullClearance(collider, local, marginM);
  if (!resolved.adjusted) {
    return { position: worldPos, adjusted: false, minDistanceBefore: resolved.minDistanceBefore };
  }
  return {
    position: shipLocalOffsetToWorld(shipPos, headingSceneRad, resolved.point),
    adjusted: true,
    minDistanceBefore: resolved.minDistanceBefore,
  };
}

function evalQuadBezierLocal(
  start: ShipLocalPoint,
  control: ShipLocalPoint,
  end: ShipLocalPoint,
  t: number,
): ShipLocalPoint {
  const omt = 1 - t;
  const w0 = omt * omt;
  const w1 = 2 * omt * t;
  const w2 = t * t;
  return {
    alongM: w0 * start.alongM + w1 * control.alongM + w2 * end.alongM,
    acrossM: w0 * start.acrossM + w1 * control.acrossM + w2 * end.acrossM,
    heightM: w0 * start.heightM + w1 * control.heightM + w2 * end.heightM,
  };
}

function localDist(a: ShipLocalPoint, b: ShipLocalPoint): number {
  return Math.hypot(a.alongM - b.alongM, a.acrossM - b.acrossM, a.heightM - b.heightM);
}

/** 规划起终点之间的安全船体局域曲线：未穿船走直线，跨舷/穿壳自动走水下龙骨或船侧绕行贝塞尔。 */
export function planSafeLocalTrajectory(
  startLocal: ShipLocalPoint,
  endLocal: ShipLocalPoint,
  collider: VesselHullCollider,
  marginM = DEFAULT_CAMERA_HULL_MARGIN_M,
): SafeTrajectoryPlan {
  let linearMinDist = Infinity;
  for (let i = 1; i <= 9; i += 1) {
    const s = i / 10;
    const p: ShipLocalPoint = {
      alongM: startLocal.alongM + (endLocal.alongM - startLocal.alongM) * s,
      acrossM: startLocal.acrossM + (endLocal.acrossM - startLocal.acrossM) * s,
      heightM: startLocal.heightM + (endLocal.heightM - startLocal.heightM) * s,
    };
    const d = evaluateHullSdf(collider, p).distance;
    if (d < linearMinDist) linearMinDist = d;
  }
  if (linearMinDist >= marginM) {
    return { kind: 'linear' };
  }

  const midAlong = (startLocal.alongM + endLocal.alongM) * 0.5;
  const midAcross = (startLocal.acrossM + endLocal.acrossM) * 0.5;
  const midHeight = (startLocal.heightM + endLocal.heightM) * 0.5;

  const candidates: Array<{ mid: ShipLocalPoint; isKeel: boolean }> = [];
  if (startLocal.heightM <= 2 && endLocal.heightM <= 2) {
    candidates.push({
      isKeel: true,
      mid: {
        alongM: midAlong,
        acrossM: midAcross,
        heightM: collider.overallMinHeightM - marginM - 6.5,
      },
    });
  }
  candidates.push(
    {
      isKeel: false,
      mid: {
        alongM: midAlong,
        acrossM: collider.overallMaxAcrossM + marginM + 14,
        heightM: midHeight,
      },
    },
    {
      isKeel: false,
      mid: {
        alongM: midAlong,
        acrossM: collider.overallMinAcrossM - marginM - 14,
        heightM: midHeight,
      },
    },
    {
      isKeel: false,
      mid: {
        alongM: midAlong,
        acrossM: midAcross,
        heightM: collider.overallMaxHeightM + marginM + 12,
      },
    },
    {
      isKeel: false,
      mid: {
        alongM: collider.overallMaxAlongM + marginM + 18,
        acrossM: midAcross,
        heightM: midHeight,
      },
    },
    {
      isKeel: false,
      mid: {
        alongM: collider.overallMinAlongM - marginM - 18,
        acrossM: midAcross,
        heightM: midHeight,
      },
    },
  );

  const bothDeepUnderwater = startLocal.heightM < -1 && endLocal.heightM < -1;
  let bestSafe: { control: ShipLocalPoint; length: number } | null = null;
  let fallback: { control: ShipLocalPoint; minDist: number } | null = null;

  for (const cand of candidates) {
    const control: ShipLocalPoint = {
      alongM: 2 * cand.mid.alongM - 0.5 * (startLocal.alongM + endLocal.alongM),
      acrossM: 2 * cand.mid.acrossM - 0.5 * (startLocal.acrossM + endLocal.acrossM),
      heightM: 2 * cand.mid.heightM - 0.5 * (startLocal.heightM + endLocal.heightM),
    };
    let candMinDist = Infinity;
    for (let i = 1; i <= 9; i += 1) {
      const pt = evalQuadBezierLocal(startLocal, control, endLocal, i / 10);
      const d = evaluateHullSdf(collider, pt).distance;
      if (d < candMinDist) candMinDist = d;
    }
    const approxLen = localDist(startLocal, cand.mid) + localDist(cand.mid, endLocal);

    if (candMinDist >= marginM) {
      if (cand.isKeel && bothDeepUnderwater) {
        return { kind: 'bezier', control };
      }
      if (!bestSafe || approxLen < bestSafe.length) {
        bestSafe = { control, length: approxLen };
      }
    }
    if (!fallback || candMinDist > fallback.minDist) {
      fallback = { control, minDist: candMinDist };
    }
  }

  if (bestSafe) return { kind: 'bezier', control: bestSafe.control };
  if (fallback) return { kind: 'bezier', control: fallback.control };
  return { kind: 'linear' };
}

/** 采样安全绕船轨迹上的 `t ∈ [0, 1]` 位置，并在末尾附加单点净空兜底。 */
export function sampleSafeLocalTrajectory(
  startLocal: ShipLocalPoint,
  endLocal: ShipLocalPoint,
  t: number,
  collider: VesselHullCollider,
  marginM = DEFAULT_CAMERA_HULL_MARGIN_M,
): ShipLocalPoint {
  const clampedT = clamp(t, 0, 1);
  const plan = planSafeLocalTrajectory(startLocal, endLocal, collider, marginM);
  const raw: ShipLocalPoint =
    plan.kind === 'bezier'
      ? evalQuadBezierLocal(startLocal, plan.control, endLocal, clampedT)
      : {
          alongM: startLocal.alongM + (endLocal.alongM - startLocal.alongM) * clampedT,
          acrossM: startLocal.acrossM + (endLocal.acrossM - startLocal.acrossM) * clampedT,
          heightM: startLocal.heightM + (endLocal.heightM - startLocal.heightM) * clampedT,
        };
  return resolveLocalHullClearance(collider, raw, marginM).point;
}
