import * as THREE from 'three';

import type { VesselCourseKey } from '../../experiments/course-catalog';
import {
  DEFAULT_CAMERA_HULL_MARGIN_M,
  sampleSafeLocalTrajectory,
  shipLocalOffsetToWorld,
  worldToShipLocalOffset,
  type VesselHullCollider,
} from './hull-collision-bounds';
import type { ShotFrame } from './stay-put';

/** 相对船体局域坐标偏移（单位：米）。沿船艏、向右舷、向上为正。 */
export interface DirectorLocalOffset {
  readonly alongM: number;
  readonly acrossM: number;
  readonly heightM: number;
}

export interface DirectorVisualState {
  readonly active: boolean;
  readonly waterCutaway: boolean;
  readonly waterCutawayFocusOffset?: { readonly alongM: number; readonly acrossM: number };
  readonly waterCutawayRadiusM?: number;
  readonly hullXRay?: boolean;
  readonly focusHighlightKey?: string | null;
  readonly fovDeg?: number;
  readonly allowInterior?: boolean;
}

export interface DirectorKeyframe {
  readonly durationSec: number;
  readonly camera: DirectorLocalOffset;
  readonly target: DirectorLocalOffset;
  readonly holdSec?: number;
  readonly fovDeg?: number;
  readonly waterCutaway?: boolean;
  readonly waterCutawayRadiusM?: number;
  readonly waterCutawayFocusOffset?: { readonly alongM: number; readonly acrossM: number };
  readonly hullXRay?: boolean;
  readonly focusHighlightKey?: string | null;
  /** 明确允许该关键帧进入船体内部（默认 false，自动防穿模绕行）。 */
  readonly allowInterior?: boolean;
  /** 内部队列标记：该段实时回归到当前船舶的标准视角机位。 */
  readonly returnToStandard?: boolean;
}

export interface StepDirectorScript {
  readonly courseKey: VesselCourseKey;
  readonly stepSeq: number;
  readonly title: string;
  /** 模型加载就绪后首次进入场景播放一次的电影级宏观亮相长镜头（每船风格独立）。 */
  readonly heroIntroShots: readonly DirectorKeyframe[];
  /** 点击「运行」时切向本步动作部件的特写序列。 */
  readonly runShots: readonly DirectorKeyframe[];
  /** 视图切换「特写」模式按当前步骤自动匹配的局部焦点机位。 */
  readonly closeupShot: DirectorKeyframe;
  /** 高潮/故障/达标事件触发的串联分镜（可接续当前动作动画平滑摇移至下一个部件）。 */
  readonly eventBeats?: Readonly<Record<string, readonly DirectorKeyframe[]>>;
}

export const IDLE_DIRECTOR_VISUAL_STATE: DirectorVisualState = {
  active: false,
  waterCutaway: false,
  hullXRay: false,
  focusHighlightKey: null,
  fovDeg: 60,
};

export function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * 将船体局域偏移 (alongM, acrossM, heightM) 转换为场景世界坐标。
 * 遵循场景管线航向角 h' = platformHeadingToSceneRad(headingDeg)：
 *   forward = (sin h', 0, cos h')，starboard = (-cos h', 0, sin h')。
 */
export function resolveShipLocalWorldPoint(
  shipPos: { readonly x: number; readonly z: number },
  headingSceneRad: number,
  offset: DirectorLocalOffset,
): THREE.Vector3 {
  const sinH = Math.sin(headingSceneRad);
  const cosH = Math.cos(headingSceneRad);
  return new THREE.Vector3(
    shipPos.x + sinH * offset.alongM - cosH * offset.acrossM,
    offset.heightM,
    shipPos.z + cosH * offset.alongM + sinH * offset.acrossM,
  );
}

/** 将分镜关键帧直接解析为当前船舶位姿对应的 `ShotFrame`。 */
export function resolveDirectorShotFrame(
  shot: Pick<DirectorKeyframe, 'camera' | 'target'>,
  shipPos: { readonly x: number; readonly z: number },
  headingSceneRad: number,
): ShotFrame {
  return {
    position: resolveShipLocalWorldPoint(shipPos, headingSceneRad, shot.camera),
    target: resolveShipLocalWorldPoint(shipPos, headingSceneRad, shot.target),
  };
}

/**
 * 按分镜队列与起始机位，计算当前时刻的相机帧、视场角与强调视觉状态。
 */
export function evaluateDirectorTimeline(args: {
  readonly keyframes: readonly DirectorKeyframe[];
  readonly elapsedSec: number;
  readonly startFrame: ShotFrame;
  readonly startFovDeg?: number;
  readonly shipPos: { readonly x: number; readonly z: number };
  readonly headingSceneRad: number;
  readonly resolveStandardFrame?: () => ShotFrame;
  readonly hullCollider?: VesselHullCollider | null;
  readonly hullMarginM?: number;
}): {
  readonly frame: ShotFrame;
  readonly visual: DirectorVisualState;
  readonly completed: boolean;
} {
  const {
    keyframes,
    elapsedSec,
    startFrame,
    startFovDeg = 60,
    shipPos,
    headingSceneRad,
    resolveStandardFrame,
    hullCollider = null,
    hullMarginM = DEFAULT_CAMERA_HULL_MARGIN_M,
  } = args;
  if (keyframes.length === 0) {
    return { frame: startFrame, visual: IDLE_DIRECTOR_VISUAL_STATE, completed: true };
  }

  let cursor = 0;
  let prevPos = startFrame.position;
  let prevTarget = startFrame.target;
  let prevFov = startFovDeg;

  for (let i = 0; i < keyframes.length; i += 1) {
    const kf = keyframes[i];
    const moveDur = Math.max(0.2, kf.durationSec);
    const holdDur = Math.max(0, kf.holdSec ?? 0);
    const segEnd = cursor + moveDur + holdDur;
    const endFrame =
      kf.returnToStandard && resolveStandardFrame
        ? resolveStandardFrame()
        : resolveDirectorShotFrame(kf, shipPos, headingSceneRad);
    const endFov = kf.fovDeg ?? 60;

    if (elapsedSec <= segEnd || i === keyframes.length - 1) {
      const localElapsed = Math.max(0, elapsedSec - cursor);
      const tMove = localElapsed >= moveDur ? 1 : easeInOutCubic(localElapsed / moveDur);
      let position: THREE.Vector3;
      if (hullCollider && !kf.allowInterior) {
        const prevLocal = worldToShipLocalOffset(prevPos, shipPos, headingSceneRad);
        const endLocal = worldToShipLocalOffset(endFrame.position, shipPos, headingSceneRad);
        const safeLocal = sampleSafeLocalTrajectory(prevLocal, endLocal, tMove, hullCollider, hullMarginM);
        position = shipLocalOffsetToWorld(shipPos, headingSceneRad, safeLocal);
      } else {
        position = prevPos.clone().lerp(endFrame.position, tMove);
      }
      const target = prevTarget.clone().lerp(endFrame.target, tMove);
      const fovDeg = prevFov + (endFov - prevFov) * tMove;
      const completed = i === keyframes.length - 1 && elapsedSec >= segEnd;
      return {
        frame: { position, target },
        visual: {
          active: !completed,
          waterCutaway: Boolean(kf.waterCutaway),
          waterCutawayFocusOffset: kf.waterCutawayFocusOffset,
          waterCutawayRadiusM: kf.waterCutawayRadiusM,
          hullXRay: Boolean(kf.hullXRay),
          focusHighlightKey: kf.focusHighlightKey ?? null,
          fovDeg,
          allowInterior: Boolean(kf.allowInterior),
        },
        completed,
      };
    }

    cursor = segEnd;
    prevPos = endFrame.position;
    prevTarget = endFrame.target;
    prevFov = endFov;
  }

  return { frame: startFrame, visual: IDLE_DIRECTOR_VISUAL_STATE, completed: true };
}

/** 爱达·魔都号（323m 巨轮泰坦尼克式低空仰拍滑掠长镜头） */
const CRUISE_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 68,
    camera: { alongM: 215, acrossM: -48, heightM: 4.5 },
    target: { alongM: 88, acrossM: 0, heightM: 28 },
    waterCutaway: false,
  },
  {
    durationSec: 2.3,
    holdSec: 0.35,
    fovDeg: 62,
    camera: { alongM: 105, acrossM: -64, heightM: 46 },
    target: { alongM: 12, acrossM: 0, heightM: 26 },
    waterCutaway: false,
  },
  {
    durationSec: 2.7,
    holdSec: 0.45,
    fovDeg: 54,
    camera: { alongM: -115, acrossM: 122, heightM: 56 },
    target: { alongM: -32, acrossM: 0, heightM: 22 },
    waterCutaway: false,
  },
];

/** 海洋石油 981（环太平洋式深海重型钻井平台立柱垂直爬升 + 水下 8 推透视全景） */
const DRILLING_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 70,
    camera: { alongM: 92, acrossM: 76, heightM: 3.2 },
    target: { alongM: 0, acrossM: 0, heightM: 24 },
    waterCutaway: true,
    waterCutawayRadiusM: 145,
  },
  {
    durationSec: 2.3,
    holdSec: 0.35,
    fovDeg: 62,
    camera: { alongM: 48, acrossM: 52, heightM: 68 },
    target: { alongM: 0, acrossM: 0, heightM: 18 },
    waterCutaway: true,
    waterCutawayRadiusM: 145,
  },
  {
    durationSec: 2.6,
    holdSec: 0.5,
    fovDeg: 56,
    camera: { alongM: -112, acrossM: 128, heightM: 108 },
    target: { alongM: 0, acrossM: 0, heightM: -8 },
    waterCutaway: true,
    waterCutawayRadiusM: 145,
    focusHighlightKey: 'thrusters',
  },
];

function buildCruiseStepScript(seq: number): StepDirectorScript {
  const finCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 42,
    camera: { alongM: -4.5, acrossM: 29.5, heightM: -6.4 },
    target: { alongM: -15.25, acrossM: 20.2, heightM: -5.6 },
    waterCutaway: true,
    waterCutawayRadiusM: 95,
    waterCutawayFocusOffset: { alongM: -15.25, acrossM: 20.2 },
    focusHighlightKey: 'stabilizers',
  };

  const bowRollHorizonShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 48,
    camera: { alongM: 248, acrossM: 0, heightM: 18 },
    target: { alongM: 0, acrossM: 0, heightM: 14 },
    waterCutaway: false,
    focusHighlightKey: null,
  };

  const podTurnCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: -156, acrossM: 22, heightM: -7.2 },
    target: { alongM: -136, acrossM: 0, heightM: -6.0 },
    waterCutaway: true,
    waterCutawayRadiusM: 95,
    waterCutawayFocusOffset: { alongM: -136, acrossM: 0 },
    focusHighlightKey: 'pods',
  };

  const finFaultBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.4,
      holdSec: 3.0,
      fovDeg: 42,
      camera: { alongM: -4.5, acrossM: -29.5, heightM: -6.4 },
      target: { alongM: -15.25, acrossM: -20.2, heightM: -5.6 },
      waterCutaway: true,
      waterCutawayRadiusM: 95,
      waterCutawayFocusOffset: { alongM: -15.25, acrossM: -20.2 },
      hullXRay: true,
      focusHighlightKey: 'stabilizer-port',
    },
    {
      durationSec: 1.6,
      holdSec: 0.4,
      fovDeg: 42,
      camera: { alongM: -4.5, acrossM: 29.5, heightM: -6.4 },
      target: { alongM: -15.25, acrossM: 20.2, heightM: -5.6 },
      waterCutaway: true,
      waterCutawayRadiusM: 95,
      waterCutawayFocusOffset: { alongM: -15.25, acrossM: 20.2 },
      hullXRay: true,
      focusHighlightKey: 'stabilizer-starboard',
    },
  ];

  if (seq === 1) {
    return {
      courseKey: 'cruise',
      stepSeq: seq,
      title: '邮轮第 1 步：水下减摇鳍与双吊舱特写',
      heroIntroShots: CRUISE_HERO_INTRO_SHOTS,
      runShots: [finCloseup],
      closeupShot: finCloseup,
    };
  }
  if (seq === 2 || seq === 5 || seq === 6) {
    return {
      courseKey: 'cruise',
      stepSeq: seq,
      title: `邮轮第 ${seq} 步：鳍关工况船艏横摇衰减与共振观测`,
      heroIntroShots: CRUISE_HERO_INTRO_SHOTS,
      runShots: [bowRollHorizonShot],
      closeupShot: finCloseup,
    };
  }
  if (seq >= 11 && seq <= 13) {
    return {
      courseKey: 'cruise',
      stepSeq: seq,
      title: `邮轮第 ${seq} 步：船艉双吊舱全回转转向特写`,
      heroIntroShots: CRUISE_HERO_INTRO_SHOTS,
      runShots: [podTurnCloseup],
      closeupShot: podTurnCloseup,
    };
  }
  if (seq === 19) {
    return {
      courseKey: 'cruise',
      stepSeq: seq,
      title: '邮轮第 19 步：左鳍卡零故障与右鳍补偿串联特写',
      heroIntroShots: CRUISE_HERO_INTRO_SHOTS,
      runShots: [finCloseup],
      closeupShot: finFaultBeat[0],
      eventBeats: { 'fin-fault': finFaultBeat },
    };
  }
  return {
    courseKey: 'cruise',
    stepSeq: seq,
    title: `邮轮第 ${seq} 步：水下减摇鳍作动与抗摇闭环特写`,
    heroIntroShots: CRUISE_HERO_INTRO_SHOTS,
    runShots: [finCloseup],
    closeupShot: finCloseup,
  };
}

function buildDrillingStepScript(seq: number): StepDirectorScript {
  const underwaterThrustersShot: DirectorKeyframe = {
    durationSec: 1.8,
    holdSec: 0.4,
    fovDeg: 52,
    camera: { alongM: 76, acrossM: 68, heightM: -23 },
    target: { alongM: 20, acrossM: 12, heightM: -21 },
    waterCutaway: true,
    waterCutawayRadiusM: 145,
    hullXRay: true,
    focusHighlightKey: 'thrusters',
  };

  const dpAllocationShot: DirectorKeyframe = {
    durationSec: 1.7,
    holdSec: 0.4,
    fovDeg: 58,
    camera: { alongM: -125, acrossM: 125, heightM: 145 },
    target: { alongM: 0, acrossM: 0, heightM: -6 },
    waterCutaway: true,
    waterCutawayRadiusM: 140,
    focusHighlightKey: 'thrusters',
  };

  const t2FaultBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.5,
      holdSec: 3.2,
      fovDeg: 46,
      camera: { alongM: 60, acrossM: 50, heightM: -22 },
      target: { alongM: 46.4, acrossM: 34.8, heightM: -21.48 },
      waterCutaway: true,
      waterCutawayRadiusM: 145,
      hullXRay: true,
      focusHighlightKey: 'thruster-2',
    },
    {
      durationSec: 1.5,
      holdSec: 0.4,
      fovDeg: 56,
      camera: { alongM: -115, acrossM: 115, heightM: 110 },
      target: { alongM: 0, acrossM: 0, heightM: -8 },
      waterCutaway: true,
      waterCutawayRadiusM: 145,
      focusHighlightKey: 'thrusters',
    },
  ];

  const edsBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.4,
      holdSec: 2.8,
      fovDeg: 48,
      camera: { alongM: -42, acrossM: 46, heightM: 58 },
      target: { alongM: 0, acrossM: 0, heightM: 48 },
      waterCutaway: false,
      hullXRay: false,
      focusHighlightKey: 'derrick',
    },
  ];

  if (seq <= 5) {
    return {
      courseKey: 'drilling',
      stepSeq: seq,
      title: `981 第 ${seq} 步：水下 8 台推进器与浮筒透视特写`,
      heroIntroShots: DRILLING_HERO_INTRO_SHOTS,
      runShots: [underwaterThrustersShot],
      closeupShot: underwaterThrustersShot,
    };
  }
  if (seq === 15 || seq === 16) {
    return {
      courseKey: 'drilling',
      stepSeq: seq,
      title: `981 第 ${seq} 步：T2 故障与 7 推容错分配特写`,
      heroIntroShots: DRILLING_HERO_INTRO_SHOTS,
      runShots: [dpAllocationShot],
      closeupShot: t2FaultBeat[0],
      eventBeats: { 't2-fault': t2FaultBeat },
    };
  }
  if (seq === 19) {
    return {
      courseKey: 'drilling',
      stepSeq: seq,
      title: '981 第 19 步：T2 故障与 EDS 井架脱离串联特写',
      heroIntroShots: DRILLING_HERO_INTRO_SHOTS,
      runShots: [dpAllocationShot],
      closeupShot: t2FaultBeat[0],
      eventBeats: {
        't2-fault': t2FaultBeat,
        'eds-active': edsBeat,
      },
    };
  }
  return {
    courseKey: 'drilling',
    stepSeq: seq,
    title: `981 第 ${seq} 步：动力定位俯瞰与推力矢量特写`,
    heroIntroShots: DRILLING_HERO_INTRO_SHOTS,
    runShots: [dpAllocationShot],
    closeupShot: dpAllocationShot,
  };
}

/** 055 型驱逐舰（180m 锐利剪浪舰艏贴水掠过 + 一体化桅杆与武备甲板巡礼） */
const DESTROYER_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 66,
    camera: { alongM: 122, acrossM: -38, heightM: 5.5 },
    target: { alongM: 32, acrossM: 0, heightM: 14 },
    waterCutaway: false,
  },
  {
    durationSec: 2.2,
    holdSec: 0.35,
    fovDeg: 58,
    camera: { alongM: 48, acrossM: -52, heightM: 34 },
    target: { alongM: 10, acrossM: 0, heightM: 14 },
    waterCutaway: false,
    focusHighlightKey: 'weapon-gun',
  },
  {
    durationSec: 2.5,
    holdSec: 0.4,
    fovDeg: 54,
    camera: { alongM: -115, acrossM: 76, heightM: 42 },
    target: { alongM: -18, acrossM: 0, heightM: 10 },
    waterCutaway: false,
  },
];

/** 长恒系列 LNG 运输船（299m 四座薄膜型液舱纵深低空掠过 + 艉部双桨透视收尾） */
const LNG_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 64,
    camera: { alongM: 188, acrossM: 58, heightM: 8 },
    target: { alongM: 40, acrossM: 0, heightM: 18 },
    waterCutaway: false,
  },
  {
    durationSec: 2.3,
    holdSec: 0.35,
    fovDeg: 58,
    camera: { alongM: 60, acrossM: 92, heightM: 54 },
    target: { alongM: 10, acrossM: 0, heightM: 20 },
    waterCutaway: false,
    hullXRay: true,
    focusHighlightKey: 'lng-tanks',
  },
  {
    durationSec: 2.6,
    holdSec: 0.45,
    fovDeg: 54,
    camera: { alongM: -195, acrossM: -95, heightM: 62 },
    target: { alongM: -20, acrossM: 0, heightM: 16 },
    waterCutaway: false,
  },
];

/** MSC Tessa 超大型集装箱船（400m 巨型积木堆箱群拉升 + 前置驾驶台威压构图） */
const CONTAINER_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 65,
    camera: { alongM: 248, acrossM: -74, heightM: 12 },
    target: { alongM: 75, acrossM: 0, heightM: 32 },
    waterCutaway: false,
  },
  {
    durationSec: 2.4,
    holdSec: 0.35,
    fovDeg: 58,
    camera: { alongM: 85, acrossM: -135, heightM: 68 },
    target: { alongM: 0, acrossM: 0, heightM: 24 },
    waterCutaway: false,
    focusHighlightKey: 'cargo-stacks',
  },
  {
    durationSec: 2.7,
    holdSec: 0.45,
    fovDeg: 54,
    camera: { alongM: -258, acrossM: 135, heightM: 84 },
    target: { alongM: -25, acrossM: 0, heightM: 22 },
    waterCutaway: false,
  },
];

/** 雪龙 2 号极地破冰船（双向破冰船艏特写起镜 -> 飞行甲板直升机 -> 水下双吊舱透视） */
const ICEBREAKER_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 67,
    camera: { alongM: 94, acrossM: 36, heightM: 5.0 },
    target: { alongM: 28, acrossM: 0, heightM: 12 },
    waterCutaway: true,
    waterCutawayRadiusM: 70,
  },
  {
    durationSec: 2.2,
    holdSec: 0.35,
    fovDeg: 60,
    camera: { alongM: 18, acrossM: 56, heightM: 34 },
    target: { alongM: -10, acrossM: 0, heightM: 14 },
    waterCutaway: true,
    waterCutawayRadiusM: 70,
    focusHighlightKey: 'helicopter',
  },
  {
    durationSec: 2.5,
    holdSec: 0.4,
    fovDeg: 55,
    camera: { alongM: -92, acrossM: -52, heightM: 36 },
    target: { alongM: -22, acrossM: 0, heightM: 8 },
    waterCutaway: false,
  },
];

/** 天鲸号绞吸挖泥船（船艏长臂绞刀桥架俯冲 + 左右锚缆绞车与艉部双钢桩工业长镜头） */
const DREDGER_HERO_INTRO_SHOTS: readonly DirectorKeyframe[] = [
  {
    durationSec: 0.2,
    fovDeg: 64,
    camera: { alongM: 102, acrossM: -34, heightM: 9 },
    target: { alongM: 58, acrossM: 0, heightM: 9 },
    waterCutaway: true,
    waterCutawayRadiusM: 75,
    focusHighlightKey: 'cutter',
  },
  {
    durationSec: 2.2,
    holdSec: 0.35,
    fovDeg: 58,
    camera: { alongM: 36, acrossM: -48, heightM: 28 },
    target: { alongM: 12, acrossM: 0, heightM: 10 },
    waterCutaway: true,
    waterCutawayRadiusM: 75,
    focusHighlightKey: 'winches',
  },
  {
    durationSec: 2.5,
    holdSec: 0.4,
    fovDeg: 54,
    camera: { alongM: -88, acrossM: 54, heightM: 38 },
    target: { alongM: -20, acrossM: 0, heightM: 10 },
    waterCutaway: false,
    focusHighlightKey: 'spuds',
  },
];

function buildDestroyerStepScript(seq: number): StepDirectorScript {
  const rudderPropCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: -104, acrossM: 22, heightM: -5.2 },
    target: { alongM: -84.5, acrossM: 0, heightM: -3.5 },
    waterCutaway: true,
    waterCutawayRadiusM: 65,
    waterCutawayFocusOffset: { alongM: -84.5, acrossM: 0 },
    focusHighlightKey: 'rudders',
  };

  const bowTurningShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 50,
    camera: { alongM: 128, acrossM: 48, heightM: 22 },
    target: { alongM: 12, acrossM: 0, heightM: 9 },
    waterCutaway: false,
    focusHighlightKey: 'rudders',
  };

  const tacticalCourseShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 54,
    camera: { alongM: -118, acrossM: 88, heightM: 72 },
    target: { alongM: 15, acrossM: 0, heightM: 6 },
    waterCutaway: false,
    focusHighlightKey: 'rudders',
  };

  const weaponShowcaseBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.4,
      holdSec: 2.4,
      fovDeg: 44,
      camera: { alongM: 84, acrossM: 26, heightM: 18 },
      target: { alongM: 64, acrossM: 0, heightM: 10.5 },
      waterCutaway: false,
      focusHighlightKey: 'weapon-gun',
    },
    {
      durationSec: 1.4,
      holdSec: 2.2,
      fovDeg: 44,
      camera: { alongM: 52, acrossM: -24, heightM: 20 },
      target: { alongM: 37.5, acrossM: 0, heightM: 11.8 },
      waterCutaway: false,
      focusHighlightKey: 'weapon-ciws',
    },
  ];

  if (seq <= 4) {
    return {
      courseKey: 'destroyer',
      stepSeq: seq,
      title: `055 第 ${seq} 步：水下双舵随动与转艏因果通道特写`,
      heroIntroShots: DESTROYER_HERO_INTRO_SHOTS,
      runShots: [rudderPropCloseup],
      closeupShot: rudderPropCloseup,
    };
  }
  if (seq >= 5 && seq <= 7) {
    return {
      courseKey: 'destroyer',
      stepSeq: seq,
      title: `055 第 ${seq} 步：大幅值操舵掉速横倾与多航速舰艏姿态`,
      heroIntroShots: DESTROYER_HERO_INTRO_SHOTS,
      runShots: [bowTurningShot],
      closeupShot: rudderPropCloseup,
    };
  }
  if (seq >= 8 && seq <= 12) {
    return {
      courseKey: 'destroyer',
      stepSeq: seq,
      title: `055 第 ${seq} 步：航向闭环操舵与饱和抗扰双舵特写`,
      heroIntroShots: DESTROYER_HERO_INTRO_SHOTS,
      runShots: [rudderPropCloseup],
      closeupShot: rudderPropCloseup,
      eventBeats: { 'weapon-showcase': weaponShowcaseBeat },
    };
  }
  if (seq >= 13 && seq <= 15) {
    return {
      courseKey: 'destroyer',
      stepSeq: seq,
      title: `055 第 ${seq} 步：横流漂角、波频摇荡与滤波减振轨迹俯瞰`,
      heroIntroShots: DESTROYER_HERO_INTRO_SHOTS,
      runShots: [tacticalCourseShot],
      closeupShot: rudderPropCloseup,
      eventBeats: { 'weapon-showcase': weaponShowcaseBeat },
    };
  }
  return {
    courseKey: 'destroyer',
    stepSeq: seq,
    title: `055 第 ${seq} 步：综合航向控制与武备达标串联展示`,
    heroIntroShots: DESTROYER_HERO_INTRO_SHOTS,
    runShots: [bowTurningShot],
    closeupShot: rudderPropCloseup,
    eventBeats: { 'weapon-showcase': weaponShowcaseBeat },
  };
}

function buildLngStepScript(seq: number): StepDirectorScript {
  const sternPropRudderCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: -176, acrossM: 36, heightM: -7.5 },
    target: { alongM: -141.5, acrossM: 0, heightM: -6.8 },
    waterCutaway: true,
    waterCutawayRadiusM: 95,
    waterCutawayFocusOffset: { alongM: -141.5, acrossM: 0 },
    focusHighlightKey: 'propellers',
  };

  const tankSloshXRayShot: DirectorKeyframe = {
    durationSec: 1.7,
    holdSec: 0.4,
    fovDeg: 50,
    camera: { alongM: 46, acrossM: 72, heightM: 46 },
    target: { alongM: 10, acrossM: 0, heightM: 20 },
    waterCutaway: false,
    hullXRay: true,
    focusHighlightKey: 'lng-tanks',
  };

  const bowBerthingApproachShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 52,
    camera: { alongM: 225, acrossM: 78, heightM: 58 },
    target: { alongM: 140, acrossM: 0, heightM: 4 },
    waterCutaway: false,
    focusHighlightKey: 'propellers',
  };

  const reverseBrakeBeat: readonly DirectorKeyframe[] = [
    {
      ...sternPropRudderCloseup,
      durationSec: 1.5,
      holdSec: 2.8,
      hullXRay: true,
      focusHighlightKey: 'propellers',
    },
  ];

  const sloshAlertBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.5,
      holdSec: 3.0,
      fovDeg: 46,
      camera: { alongM: 35, acrossM: 58, heightM: 38 },
      target: { alongM: 23, acrossM: 0, heightM: 24.5 },
      waterCutaway: false,
      hullXRay: true,
      focusHighlightKey: 'lng-slosh',
    },
  ];

  if (seq <= 6) {
    return {
      courseKey: 'lng',
      stepSeq: seq,
      title: `LNG 第 ${seq} 步：双轴大惯性推进与反车制动水下特写`,
      heroIntroShots: LNG_HERO_INTRO_SHOTS,
      runShots: [sternPropRudderCloseup],
      closeupShot: sternPropRudderCloseup,
      ...(seq === 5 || seq === 6 ? { eventBeats: { 'reverse-brake': reverseBrakeBeat } } : {}),
    };
  }
  if (seq >= 7 && seq <= 9) {
    return {
      courseKey: 'lng',
      stepSeq: seq,
      title: `LNG 第 ${seq} 步：船艏靠泊减速引导环与剩余安全距离俯瞰`,
      heroIntroShots: LNG_HERO_INTRO_SHOTS,
      runShots: [bowBerthingApproachShot],
      closeupShot: sternPropRudderCloseup,
      eventBeats: { 'reverse-brake': reverseBrakeBeat },
    };
  }
  if (seq >= 12 && seq <= 15) {
    return {
      courseKey: 'lng',
      stepSeq: seq,
      title: `LNG 第 ${seq} 步：船壳半剖薄膜液舱晃荡幅值与平滑转向特写`,
      heroIntroShots: LNG_HERO_INTRO_SHOTS,
      runShots: [tankSloshXRayShot],
      closeupShot: tankSloshXRayShot,
      eventBeats: { 'slosh-alert': sloshAlertBeat },
    };
  }
  if (seq >= 16) {
    return {
      courseKey: 'lng',
      stepSeq: seq,
      title: `LNG 第 ${seq} 步：风流扰动靠泊与液舱晃荡双约束协同俯瞰`,
      heroIntroShots: LNG_HERO_INTRO_SHOTS,
      runShots: [bowBerthingApproachShot],
      closeupShot: tankSloshXRayShot,
      eventBeats: { 'slosh-alert': sloshAlertBeat, 'reverse-brake': reverseBrakeBeat },
    };
  }
  return {
    courseKey: 'lng',
    stepSeq: seq,
    title: `LNG 第 ${seq} 步：纵向航速 PI 与史密斯时滞补偿推进特写`,
    heroIntroShots: LNG_HERO_INTRO_SHOTS,
    runShots: [sternPropRudderCloseup],
    closeupShot: sternPropRudderCloseup,
  };
}

function buildContainerStepScript(seq: number): StepDirectorScript {
  const sternPropRudderCloseup: DirectorKeyframe = {
    durationSec: 1.7,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: -232, acrossM: 44, heightM: -9.5 },
    target: { alongM: -191.5, acrossM: 0, heightM: -8.8 },
    waterCutaway: true,
    waterCutawayRadiusM: 110,
    waterCutawayFocusOffset: { alongM: -191.5, acrossM: 0 },
    focusHighlightKey: 'propellers',
  };

  const cargoStackProfileShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 50,
    camera: { alongM: 42, acrossM: 128, heightM: 40 },
    target: { alongM: 0, acrossM: 0, heightM: 22 },
    waterCutaway: false,
    focusHighlightKey: 'cargo-stacks',
  };

  const windVoyageOverviewShot: DirectorKeyframe = {
    durationSec: 1.7,
    holdSec: 0.4,
    fovDeg: 54,
    camera: { alongM: 242, acrossM: 148, heightM: 86 },
    target: { alongM: 20, acrossM: 0, heightM: 24 },
    waterCutaway: false,
    focusHighlightKey: 'cargo-stacks',
  };

  const rollWarningBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.5,
      holdSec: 2.8,
      fovDeg: 48,
      camera: { alongM: 18, acrossM: 112, heightM: 32 },
      target: { alongM: 0, acrossM: 0, heightM: 24 },
      waterCutaway: false,
      focusHighlightKey: 'cargo-stacks',
    },
  ];

  if (seq === 2 || seq === 5 || seq === 8 || seq === 19) {
    return {
      courseKey: 'container',
      stepSeq: seq,
      title: `集装箱船第 ${seq} 步：变装载吃水变化与甲板箱堆正横侧景`,
      heroIntroShots: CONTAINER_HERO_INTRO_SHOTS,
      runShots: [cargoStackProfileShot],
      closeupShot: cargoStackProfileShot,
      eventBeats: { 'roll-warning': rollWarningBeat },
    };
  }
  if (seq >= 11) {
    return {
      courseKey: 'container',
      stepSeq: seq,
      title: `集装箱船第 ${seq} 步：风浪受风面耦合与准点节能航次俯瞰`,
      heroIntroShots: CONTAINER_HERO_INTRO_SHOTS,
      runShots: [windVoyageOverviewShot],
      closeupShot: cargoStackProfileShot,
      eventBeats: { 'roll-warning': rollWarningBeat },
    };
  }
  return {
    courseKey: 'container',
    stepSeq: seq,
    title: `集装箱船第 ${seq} 步：主桨推进轴功率与变质量动态水下特写`,
    heroIntroShots: CONTAINER_HERO_INTRO_SHOTS,
    runShots: [sternPropRudderCloseup],
    closeupShot: sternPropRudderCloseup,
  };
}

function buildIcebreakerStepScript(seq: number): StepDirectorScript {
  const azipodCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: -78, acrossM: 22, heightM: -5.8 },
    target: { alongM: -54.7, acrossM: 0, heightM: -5.3 },
    waterCutaway: true,
    waterCutawayRadiusM: 60,
    waterCutawayFocusOffset: { alongM: -54.7, acrossM: 0 },
    focusHighlightKey: 'ice-pods',
  };

  const bowIceBreakShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 48,
    camera: { alongM: 88, acrossM: 30, heightM: 12 },
    target: { alongM: 52, acrossM: 0, heightM: 1.5 },
    waterCutaway: false,
    focusHighlightKey: 'ice-skegs',
  };

  const helideckOpenWaterShot: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 50,
    camera: { alongM: -58, acrossM: 44, heightM: 30 },
    target: { alongM: -22, acrossM: 0, heightM: 15 },
    waterCutaway: false,
    focusHighlightKey: 'helicopter',
  };

  const iceContactBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.3,
      holdSec: 2.2,
      fovDeg: 46,
      camera: { alongM: 86, acrossM: 28, heightM: 11 },
      target: { alongM: 54, acrossM: 0, heightM: 1.0 },
      waterCutaway: false,
      focusHighlightKey: 'ice-skegs',
    },
    {
      ...azipodCloseup,
      durationSec: 1.6,
      holdSec: 1.8,
    },
  ];

  if (seq <= 5) {
    return {
      courseKey: 'icebreaker',
      stepSeq: seq,
      title: `雪龙 2 号第 ${seq} 步：水下双 Azipod 全回转吊舱与开水航向控制特写`,
      heroIntroShots: ICEBREAKER_HERO_INTRO_SHOTS,
      runShots: [azipodCloseup],
      closeupShot: azipodCloseup,
    };
  }
  if (seq === 6 || seq === 7) {
    return {
      courseKey: 'icebreaker',
      stepSeq: seq,
      title: `雪龙 2 号第 ${seq} 步：开水低速机动与飞行甲板助航参考视角`,
      heroIntroShots: ICEBREAKER_HERO_INTRO_SHOTS,
      runShots: [helideckOpenWaterShot],
      closeupShot: azipodCloseup,
    };
  }
  return {
    courseKey: 'icebreaker',
    stepSeq: seq,
    title: `雪龙 2 号第 ${seq} 步：浮冰区船艏破碎碰撞与吊舱增载串联特写`,
    heroIntroShots: ICEBREAKER_HERO_INTRO_SHOTS,
    runShots: [bowIceBreakShot],
    closeupShot: azipodCloseup,
    eventBeats: { 'ice-contact': iceContactBeat },
  };
}

function buildDredgerStepScript(seq: number): StepDirectorScript {
  const cutterLadderCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: 98, acrossM: 26, heightM: 12 },
    target: { alongM: 68, acrossM: 0, heightM: 8 },
    waterCutaway: true,
    waterCutawayRadiusM: 72,
    waterCutawayFocusOffset: { alongM: 70, acrossM: 0 },
    focusHighlightKey: 'cutter',
  };

  const spudCarriageCloseup: DirectorKeyframe = {
    durationSec: 1.6,
    holdSec: 0.4,
    fovDeg: 48,
    camera: { alongM: -82, acrossM: 28, heightM: 16 },
    target: { alongM: -54, acrossM: 0, heightM: 6 },
    waterCutaway: true,
    waterCutawayRadiusM: 62,
    waterCutawayFocusOffset: { alongM: -54, acrossM: 0 },
    focusHighlightKey: 'spuds',
  };

  const winchSwingCloseup: DirectorKeyframe = {
    durationSec: 1.5,
    holdSec: 0.4,
    fovDeg: 46,
    camera: { alongM: 56, acrossM: 28, heightM: 18 },
    target: { alongM: 36, acrossM: 0, heightM: 7 },
    waterCutaway: false,
    focusHighlightKey: 'winches',
  };

  const cableSnapBeat: readonly DirectorKeyframe[] = [
    {
      durationSec: 1.3,
      holdSec: 2.6,
      fovDeg: 42,
      camera: { alongM: 48, acrossM: 24, heightM: 14 },
      target: { alongM: 36, acrossM: 7.8, heightM: 7.3 },
      waterCutaway: false,
      focusHighlightKey: 'winch-port',
    },
    {
      ...cutterLadderCloseup,
      durationSec: 1.5,
      holdSec: 1.6,
      focusHighlightKey: 'cutter',
    },
  ];

  if (seq <= 3) {
    return {
      courseKey: 'dredger',
      stepSeq: seq,
      title: `天鲸号第 ${seq} 步：自航转锚桩台车下插与反力建立特写`,
      heroIntroShots: DREDGER_HERO_INTRO_SHOTS,
      runShots: [spudCarriageCloseup],
      closeupShot: spudCarriageCloseup,
    };
  }
  if (seq >= 4 && seq <= 6) {
    return {
      courseKey: 'dredger',
      stepSeq: seq,
      title: `天鲸号第 ${seq} 步：左右横移绞车锚缆对称牵引特写`,
      heroIntroShots: DREDGER_HERO_INTRO_SHOTS,
      runShots: [winchSwingCloseup],
      closeupShot: winchSwingCloseup,
    };
  }
  if (seq >= 7 && seq <= 12) {
    return {
      courseKey: 'dredger',
      stepSeq: seq,
      title: `天鲸号第 ${seq} 步：绞刀头下放切深与砂黏土层切削特写`,
      heroIntroShots: DREDGER_HERO_INTRO_SHOTS,
      runShots: [cutterLadderCloseup],
      closeupShot: cutterLadderCloseup,
    };
  }
  if (seq >= 13 && seq <= 15) {
    return {
      courseKey: 'dredger',
      stepSeq: seq,
      title: `天鲸号第 ${seq} 步：平滑横移换向斜坡与风流绞车张力平衡特写`,
      heroIntroShots: DREDGER_HERO_INTRO_SHOTS,
      runShots: [winchSwingCloseup],
      closeupShot: winchSwingCloseup,
    };
  }
  return {
    courseKey: 'dredger',
    stepSeq: seq,
    title: `天鲸号第 ${seq} 步：浪致切厚波动与断缆抬刀安全保护串联特写`,
    heroIntroShots: DREDGER_HERO_INTRO_SHOTS,
    runShots: [cutterLadderCloseup],
    closeupShot: cutterLadderCloseup,
    eventBeats: { 'cable-snap': cableSnapBeat },
  };
}

export const DESTROYER_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildDestroyerStepScript(idx + 1),
);

export const LNG_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildLngStepScript(idx + 1),
);

export const CONTAINER_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildContainerStepScript(idx + 1),
);

export const CRUISE_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildCruiseStepScript(idx + 1),
);

export const DRILLING_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildDrillingStepScript(idx + 1),
);

export const ICEBREAKER_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildIcebreakerStepScript(idx + 1),
);

export const DREDGER_DIRECTOR_SCRIPTS: readonly StepDirectorScript[] = Array.from(
  { length: 20 },
  (_, idx) => buildDredgerStepScript(idx + 1),
);

export function getStepDirectorScript(
  courseKey: VesselCourseKey,
  stepSeq: number,
): StepDirectorScript | null {
  const clamped = Math.min(20, Math.max(1, Math.round(Number.isFinite(stepSeq) ? stepSeq : 1)));
  switch (courseKey) {
    case 'destroyer':
      return DESTROYER_DIRECTOR_SCRIPTS[clamped - 1];
    case 'lng':
      return LNG_DIRECTOR_SCRIPTS[clamped - 1];
    case 'container':
      return CONTAINER_DIRECTOR_SCRIPTS[clamped - 1];
    case 'cruise':
      return CRUISE_DIRECTOR_SCRIPTS[clamped - 1];
    case 'drilling':
      return DRILLING_DIRECTOR_SCRIPTS[clamped - 1];
    case 'icebreaker':
      return ICEBREAKER_DIRECTOR_SCRIPTS[clamped - 1];
    case 'dredger':
      return DREDGER_DIRECTOR_SCRIPTS[clamped - 1];
  }
}
