import type { VesselCourseKey } from '../experiments/course-catalog';
import type { BindingTelemetrySource } from '../components/semantic-bindings-rig';

export type StepVisualLinkageCategory =
  | 'heading-weapon'
  | 'lng-berthing-slosh'
  | 'container-loading'
  | 'cruise-stabilizer'
  | 'drilling-dp'
  | 'icebreaker-polar'
  | 'dredger-workcycle';

export interface BerthRingVisualState {
  readonly visible: boolean;
  readonly distanceM: number | null;
  readonly tone: 'safe' | 'caution' | 'danger';
}

export interface StepVisualLinkageInput {
  readonly timeS?: number;
  readonly advancing?: boolean;
  readonly speedMps?: number;
  readonly rudderDeg?: number;
  readonly rudderPortDeg?: number;
  readonly rudderStarboardDeg?: number;
  readonly shaftRpm?: number;
  readonly propPortRpm?: number;
  readonly propStarboardRpm?: number;
  readonly attainedCount?: number;
  readonly azipod?: BindingTelemetrySource['azipod'];
  readonly thrusters?: BindingTelemetrySource['thrusters'];
  readonly loadingRatio?: number;
  readonly liquidDepthM?: number;
  readonly sloshHeightM?: number;
  readonly rollRad?: number;
  readonly bowDistanceM?: number | null;
  readonly finPortDeg?: number;
  readonly finStarboardDeg?: number;
  readonly finPortStuck?: boolean;
  readonly faultThrusterIds?: readonly number[];
  readonly edsTriggered?: boolean;
  readonly iceModeEnabled?: boolean;
  readonly iceThicknessM?: number;
  readonly dredgerMode?: string;
  readonly cutterRpm?: number;
  readonly cutterPhaseRad?: number;
  readonly ladderAngleRad?: number;
  readonly carriageM?: number;
  readonly tripLatched?: boolean;
  readonly swaySpeedMps?: number;
}

export interface StepVisualLinkageSnapshot {
  readonly courseKey: VesselCourseKey;
  readonly stepSeq: number;
  readonly category: StepVisualLinkageCategory;
  readonly bindingPatch: BindingTelemetrySource;
  readonly sedimentPlumeIntensity?: number;
  readonly iceCoverage?: number;
  readonly berthRing?: BerthRingVisualState;
}

const DESTROYER_STEP_SHOWCASES = [
  'main_gun_sweep',
  'ciws_1130_fire',
  'vls_forward_ripple',
  'vls_aft_ripple',
  'hq10_sweep',
  'hangar_doors',
  'showcase_all',
] as const;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function normalizeStepSeq(stepSeq: number): number {
  if (!Number.isFinite(stepSeq)) return 1;
  return Math.min(20, Math.max(1, Math.round(stepSeq)));
}

function resolveContainerLoadRatio(seq: number, loadingRatio?: number): number {
  if (typeof loadingRatio === 'number' && Number.isFinite(loadingRatio)) {
    return clamp(loadingRatio, 0.1, 1);
  }
  if (seq === 2 || seq === 5 || seq === 8 || seq === 14) return seq === 2 ? 0.2 : 0.9;
  if (seq === 19) return 0.8;
  return 0.6;
}

function resolveLngFillRatio(seq: number, liquidDepthM?: number): number {
  if (typeof liquidDepthM === 'number' && Number.isFinite(liquidDepthM) && liquidDepthM > 0) {
    return clamp(liquidDepthM / 26, 0.15, 0.98);
  }
  if (seq === 12 || seq === 14) return 0.3;
  if (seq === 19) return 0.95;
  return 0.7;
}

/**
 * 7×20 教学步骤只读视觉联动映射：
 * 仅消费课程步序与仿真快照，输出纯代码船模/场景装饰的视觉状态，不写入物理或评分状态。
 */
export function resolveStepVisualLinkage(
  courseKey: VesselCourseKey,
  stepSeq: number,
  input: StepVisualLinkageInput = {},
): StepVisualLinkageSnapshot {
  const seq = normalizeStepSeq(stepSeq);
  const timeS = Number.isFinite(input.timeS) ? Math.max(0, input.timeS!) : 0;
  const speedMps = Number.isFinite(input.speedMps) ? input.speedMps! : 0;
  const rudderDeg = Number.isFinite(input.rudderDeg) ? input.rudderDeg! : 0;
  const advancing = input.advancing ?? false;

  switch (courseKey) {
    case 'destroyer': {
      const attainedCount = input.attainedCount ?? 0;
      const weaponShowcaseId = attainedCount > 0
        ? DESTROYER_STEP_SHOWCASES[(seq - 1) % DESTROYER_STEP_SHOWCASES.length]
        : null;
      return {
        courseKey,
        stepSeq: seq,
        category: 'heading-weapon',
        bindingPatch: {
          rudderDeg,
          rudderPortDeg: input.rudderPortDeg ?? rudderDeg,
          rudderStarboardDeg: input.rudderStarboardDeg ?? rudderDeg,
          speedMps,
          propPortRpm: input.propPortRpm,
          propStarboardRpm: input.propStarboardRpm,
          attainedCount,
          advancing,
          ambientActive: true,
          weaponShowcaseId,
        },
      };
    }

    case 'container': {
      const cargoLoadRatio = resolveContainerLoadRatio(seq, input.loadingRatio);
      return {
        courseKey,
        stepSeq: seq,
        category: 'container-loading',
        bindingPatch: {
          rudderDeg,
          speedMps,
          propRpm: input.shaftRpm ?? input.propPortRpm,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          cargoLoadRatio,
        },
      };
    }

    case 'lng': {
      const tankFillRatio = resolveLngFillRatio(seq, input.liquidDepthM);
      const sloshHeightM = Math.max(0, input.sloshHeightM ?? 0);
      const rollInfluence = (input.rollRad ?? 0) * 0.6;
      const sloshOscillation = advancing
        ? Math.sin(timeS * 1.4) * clamp(sloshHeightM / 2.2, 0, 0.35)
        : 0;
      const tankSloshTiltRad = clamp(rollInfluence + sloshOscillation, -0.45, 0.45);
      const isBerthingStep = [7, 8, 9, 16, 17, 18].includes(seq);
      const bowDistanceM = input.bowDistanceM ?? null;
      const visible = isBerthingStep || bowDistanceM !== null;
      const tone: BerthRingVisualState['tone'] = bowDistanceM === null
        ? 'safe'
        : bowDistanceM < 15
          ? 'danger'
          : bowDistanceM < 60
            ? 'caution'
            : 'safe';
      // 步骤 6 反车制动（或倒车工况）：尊重真实负 RPM / 负航速以反转双桨
      const shaftRpm = input.shaftRpm;
      return {
        courseKey,
        stepSeq: seq,
        category: 'lng-berthing-slosh',
        bindingPatch: {
          rudderDeg,
          rudderPortDeg: rudderDeg,
          rudderStarboardDeg: rudderDeg,
          speedMps,
          propPortRpm: shaftRpm ?? input.propPortRpm,
          propStarboardRpm: shaftRpm ?? input.propStarboardRpm,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          tankFillRatio,
          sloshHeightM,
          tankSloshTiltRad,
        },
        berthRing: { visible, distanceM: bowDistanceM, tone },
      };
    }

    case 'cruise': {
      const finFaultTriggered = Boolean(input.finPortStuck) || (seq === 19 && timeS >= 180);
      const rawPortFin = input.finPortDeg ?? rudderDeg * 0.5;
      const finPortDeg = finFaultTriggered ? 0 : rawPortFin;
      const finStarboardDeg = input.finStarboardDeg ?? -rawPortFin;
      return {
        courseKey,
        stepSeq: seq,
        category: 'cruise-stabilizer',
        bindingPatch: {
          rudderDeg: 0,
          speedMps,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          azipod: input.azipod,
          finPortDeg,
          finStarboardDeg,
          finPortFault: finFaultTriggered,
          finStarboardFault: false,
          faultComponentIds: finFaultTriggered ? ['stabilizers'] : [],
        },
      };
    }

    case 'drilling': {
      const defaultThrusterFault = (seq === 15 || seq === 16 || seq === 19) && timeS >= 180 ? [2] : [];
      const faultThrusterIds = input.faultThrusterIds ?? defaultThrusterFault;
      const edsActive = Boolean(input.edsTriggered) || (seq === 19 && timeS >= 420);
      const topDriveTravelM = edsActive
        ? 22
        : 6 + 7 * (0.5 + 0.5 * Math.sin(timeS * 0.35));
      return {
        courseKey,
        stepSeq: seq,
        category: 'drilling-dp',
        bindingPatch: {
          rudderDeg: 0,
          speedMps,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          thrusters: input.thrusters,
          topDriveTravelM,
          edsActive,
          faultThrusterIds,
          faultComponentIds: edsActive ? ['derrick', 'thrusters'] : faultThrusterIds.length > 0 ? ['thrusters'] : [],
        },
      };
    }

    case 'icebreaker': {
      const inPolarIceSteps = seq >= 8 && seq <= 19;
      const heliRotorActive = seq <= 7;
      // 课步默认值只供无遥测的预览使用。实况的开阔水面或零冰厚必须清空浮冰。
      const previewCoverage = inPolarIceSteps ? (seq >= 12 ? 0.65 : 0.42) : 0;
      const iceCoverage = input.iceModeEnabled === undefined && input.iceThicknessM === undefined
        ? previewCoverage
        : input.iceModeEnabled === false ? 0 : clamp((input.iceThicknessM ?? 0) / 1.5, 0, 1);
      return {
        courseKey,
        stepSeq: seq,
        category: 'icebreaker-polar',
        bindingPatch: {
          rudderDeg: 0,
          speedMps,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          azipod: input.azipod,
          heliRotorActive,
        },
        iceCoverage,
      };
    }

    case 'dredger': {
      const mode = input.dredgerMode ?? (seq <= 2 ? 'Transit' : seq <= 7 ? 'SpudHold' : 'CutSwing');
      const cutterRpm = Math.max(0, input.cutterRpm ?? 0);
      const cableBroken = Boolean(input.tripLatched) || (seq === 18 && timeS >= 180);
      const spudPortTravelM = mode === 'Transit' ? 2.5 : -2.2;
      const spudStarboardTravelM = mode === 'CutSwing' ? -1.8 : 2.2;
      const swayPhase = advancing ? Math.sin(timeS * 0.4) * 1.4 : 0;
      const winchPortRad = (input.swaySpeedMps ?? 0) * timeS * 0.18;
      const winchStarboardRad = -winchPortRad;
      const isCuttingStep = seq >= 9 && seq !== 18;
      const sedimentPlumeIntensity = cableBroken
        ? 0.14
        : mode === 'Transit' || seq <= 8
          ? 0.12
          : isCuttingStep
            ? clamp(0.45 + (cutterRpm / 35) * 0.55, 0.4, 1)
            : 0.25;
      return {
        courseKey,
        stepSeq: seq,
        category: 'dredger-workcycle',
        bindingPatch: {
          rudderDeg,
          speedMps,
          attainedCount: input.attainedCount ?? 0,
          advancing,
          ambientActive: true,
          cutterRpm: cableBroken ? 0 : cutterRpm,
          cutterPhaseRad: input.cutterPhaseRad,
          ladderAngleRad: input.ladderAngleRad,
          spudPortTravelM,
          spudStarboardTravelM,
          carriageTravelM: typeof input.carriageM === 'number' && Number.isFinite(input.carriageM)
            ? input.carriageM
            : 6 + swayPhase,
          winchPortRad,
          winchStarboardRad,
          winchCableBrokenPort: cableBroken,
          winchCableBrokenStarboard: false,
          faultComponentIds: cableBroken ? ['winches'] : [],
        },
        sedimentPlumeIntensity,
      };
    }
  }
}

/**
 * 计算 LNG 靠泊目标 3D 引导环在场景中的位置。
 * 遵循平台 NED 航向约定 forward = (cos h, 0, sin h)，确保引导环始终位于船艏正前方。
 */
export function resolveBerthTargetRingPosition(
  shipPosition: { readonly x: number; readonly z: number },
  headingDeg: number,
  distanceM: number | null,
): readonly [number, number, number] {
  const dist = typeof distanceM === 'number' && Number.isFinite(distanceM)
    ? Math.max(25, distanceM) + 150
    : 240;
  const radHeading = (headingDeg * Math.PI) / 180;
  return [
    shipPosition.x + Math.cos(radHeading) * dist,
    -0.55,
    shipPosition.z + Math.sin(radHeading) * dist,
  ];
}
