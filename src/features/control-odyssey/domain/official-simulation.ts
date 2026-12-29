import {
  CONTROL_BASE_CONTROLLERS,
  ODYSSEY_DT,
  type BaseControllerId,
  type ControlHardwareLevels,
  type ControllerId,
  type LevelTier,
  type OdysseyBatchReplayRequest,
  type OdysseyMetrics,
  type OdysseyRunConfig,
  type OdysseyStructureId,
} from '@/lib/control-engine/odyssey-types';
import { replayControlOdysseyRunServer } from '@/lib/control-engine/server';
import {
  buildRuntimeTierConfig,
  getLevelModelForSeedVersion,
  getTierConfig,
  getTransferFunctionModel,
} from './levels';
import {
  maximumOdysseySteps,
  validateOdysseyInputTrace,
  type OdysseyValidationAuthority,
} from './input-trace';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  getHardwareSpecs,
  getLegacyParameterCap,
  normalizeHardwareLevels,
} from './rules';

export interface ComputeOfficialOdysseyTelemetryInput {
  levelId: string;
  tier?: string;
  controllerId?: ControllerId;
  controlMode?: string;
  pidParams?: { kp: number; ki: number; kd: number; derivativeTau?: number };
  extraParams?: {
    speedFeedbackTau: number;
    speedFeedbackGain?: number;
    feedforwardGain: number;
    smithDelay?: number;
  };
  enableSpeedFeedback?: boolean;
  enableFeedforward?: boolean;
  enableSmithPredictor?: boolean;
  compensator?: OdysseyRunConfig['compensator'];
  twoDof?: OdysseyRunConfig['twoDof'];
  difficultyScale?: number;
  controllerLevels?: Record<ControllerId, number>;
  unlockedStructures?: readonly OdysseyStructureId[];
  hardwareLevels?: ControlHardwareLevels;
  seedVersion?: 1 | 2;
}

export interface OfficialOdysseyTelemetry extends OdysseyMetrics, Record<string, unknown> {
  officialTelemetrySource: 'server-rust-simulation';
}

const finiteNumber = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const isBaseControllerId = (controllerId: ControllerId | undefined): controllerId is BaseControllerId =>
  Boolean(controllerId && CONTROL_BASE_CONTROLLERS.includes(controllerId as BaseControllerId));

const readControllerLevel = (levels: Record<ControllerId, number>, controllerId: ControllerId) =>
  Math.max(0, Math.floor(finiteNumber(levels[controllerId], 0)));

export const buildOfficialOdysseyReplayControllerConfig = (input: {
  controllerId?: ControllerId;
  pidParams?: { kp: number; ki: number; kd: number };
  extraParams?: { speedFeedbackTau: number; feedforwardGain: number; smithDelay?: number };
  enableSpeedFeedback?: boolean;
  enableFeedforward?: boolean;
  enableSmithPredictor?: boolean;
  controllerLevels: Record<ControllerId, number>;
}) => {
  const requestedControllerId = isBaseControllerId(input.controllerId) ? input.controllerId : 'P';
  const controllerId: BaseControllerId =
    requestedControllerId === 'P' || readControllerLevel(input.controllerLevels, requestedControllerId) > 0
      ? requestedControllerId
      : 'P';
  const pidParams = input.pidParams ?? { kp: 1, ki: 0, kd: 0 };
  const extraParams = input.extraParams ?? {
    speedFeedbackTau: 0.05,
    feedforwardGain: 0.05,
    smithDelay: 0.1,
  };
  const hasI = controllerId === 'PI' || controllerId === 'PID';
  const hasD = controllerId === 'PD' || controllerId === 'PID';
  const pCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'P'));
  const iCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'PI'));
  const dCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'PD'));
  const vfbCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'VFB'));
  const ffCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'FF'));
  const smithCap = getLegacyParameterCap(readControllerLevel(input.controllerLevels, 'SMITH'));

  return {
    controllerId,
    pid: {
      kp: clampValue(finiteNumber(pidParams.kp, 1), 0, pCap),
      ki: hasI ? clampValue(finiteNumber(pidParams.ki, 0), 0, iCap) : 0,
      kd: hasD ? clampValue(finiteNumber(pidParams.kd, 0), 0, dCap) : 0,
    },
    extraParams: {
      speedFeedbackTau: clampValue(finiteNumber(extraParams.speedFeedbackTau, 0.05), 0, vfbCap),
      feedforwardGain: clampValue(finiteNumber(extraParams.feedforwardGain, 0.05), 0, ffCap),
      smithDelay: clampValue(finiteNumber(extraParams.smithDelay, 0.1), 0, smithCap),
    },
    enableSpeedFeedback: Boolean(input.enableSpeedFeedback) && vfbCap > 0,
    enableFeedforward: Boolean(input.enableFeedforward) && ffCap > 0,
    enableSmithPredictor: Boolean(input.enableSmithPredictor) && smithCap > 0,
  };
};

export interface ReplayOdysseyInputArgs {
  levelId: string;
  tier: string;
  inputTrace: unknown;
  controllerLevels?: Record<ControllerId, number>;
  unlockedStructures?: readonly OdysseyStructureId[];
  hardwareLevels?: ControlHardwareLevels;
  arenaAssigned?: boolean;
  allowLegacyV1?: boolean;
  seedVersion?: 1 | 2;
}

export function replayOdysseyInput(input: ReplayOdysseyInputArgs) {
  const authority: OdysseyValidationAuthority = input.unlockedStructures
    ? {
        unlockedStructures: input.unlockedStructures,
        hardwareLevels: normalizeHardwareLevels(input.hardwareLevels),
        tierRestriction: getTierConfig(input.levelId, input.tier as LevelTier).restriction,
        arenaAssigned: input.arenaAssigned,
        allowLegacyV1: input.allowLegacyV1 ?? true,
        legacyLevels: input.controllerLevels,
      }
    : (input.controllerLevels ?? {});

  const trace = validateOdysseyInputTrace(input.inputTrace, input.levelId, input.tier, authority);
  const tier = input.tier as LevelTier;
  const seedVersion: 1 | 2 = trace.seedVersion ?? input.seedVersion ?? (trace.version === 2 ? 2 : 1);
  const tierConfig = buildRuntimeTierConfig(getTierConfig(input.levelId, tier), input.levelId, seedVersion);
  const versionedPlant = getLevelModelForSeedVersion(input.levelId, seedVersion);
  const plantModel = getTransferFunctionModel(versionedPlant.model);

  const isV2 = trace.version === 2;
  const effectiveHardware = input.arenaAssigned
    ? ARENA_STANDARD_HARDWARE_LEVELS
    : normalizeHardwareLevels(input.hardwareLevels);
  const hardwareSpecs = isV2
    ? getHardwareSpecs(
        effectiveHardware,
        tierConfig.restriction,
        tier,
        tierConfig.reference.seed ?? 20261228,
      )
    : undefined;

  const firstDifficultyScale = trace.changes[0]?.config.difficultyScale ?? 1;

  // Populate legacy outputLevels if v1 trace omits per-change outputLevels
  const changes = !isV2 && input.controllerLevels
    ? trace.changes.map((change) => ({
        ...change,
        config: {
          ...change.config,
          outputLevels: change.config.outputLevels ?? input.controllerLevels,
        },
      }))
    : trace.changes;

  const request: OdysseyBatchReplayRequest = {
    model: {
      type: 'transferFunction',
      coefficientOrder: 'ascending',
      numerator: plantModel.numerator,
      denominator: plantModel.denominator,
      delay: plantModel.delay ?? 0,
    },
    disturbanceTau: versionedPlant.disturbanceTau,
    tierConfig: {
      tier,
      distance: tierConfig.distance,
      reference: tierConfig.reference,
      disturbance: tierConfig.disturbance,
      envelope: tierConfig.envelope,
      seedVersion,
    },
    difficultyScale: firstDifficultyScale,
    ...(hardwareSpecs
      ? {
          hardwareSpecs: {
            actuator: hardwareSpecs.actuator,
            sensor: hardwareSpecs.sensor,
            avionicsSlots: hardwareSpecs.avionicsSlots,
          },
          actuator: hardwareSpecs.actuator,
          sensor: hardwareSpecs.sensor,
        }
      : {}),
    dt: ODYSSEY_DT,
    trace: {
      version: trace.version,
      totalSteps: trace.totalSteps,
      ...(trace.initialInput ? { initialInput: trace.initialInput } : {}),
      changes,
    },
  };

  const result = replayControlOdysseyRunServer(request);
  if (result.terminal !== 'VICTORY' || result.totalSteps !== trace.totalSteps) {
    throw new Error('运行未合法通关，请重新完成关卡。');
  }

  return { metrics: result.metrics, trace, finalState: result.finalState };
}

export function computeOfficialOdysseyTelemetry(
  input: ComputeOfficialOdysseyTelemetryInput,
): OfficialOdysseyTelemetry {
  if (input.controlMode === 'MANUAL') {
    throw new Error('Manual Odyssey runs require input trace replay before official Arena submission.');
  }
  const tier: LevelTier = ['bronze', 'silver', 'gold'].includes(String(input.tier))
    ? (input.tier as LevelTier)
    : 'bronze';
  const seedVersion: 1 | 2 = input.seedVersion ?? (input.unlockedStructures ? 2 : 1);
  const tierConfig = buildRuntimeTierConfig(getTierConfig(input.levelId, tier), input.levelId, seedVersion);
  const versionedPlant = getLevelModelForSeedVersion(input.levelId, seedVersion);
  const plantModel = getTransferFunctionModel(versionedPlant.model);
  const difficultyScale = finiteNumber(input.difficultyScale, 1);
  const totalSteps = maximumOdysseySteps(input.levelId, tier);

  const isV2 = Boolean(input.unlockedStructures || input.hardwareLevels);
  let config: OdysseyRunConfig;
  let hardwareSpecs: ReturnType<typeof getHardwareSpecs> | undefined;

  if (isV2) {
    const hardwareLevels = normalizeHardwareLevels(input.hardwareLevels ?? ARENA_STANDARD_HARDWARE_LEVELS);
    hardwareSpecs = getHardwareSpecs(
      hardwareLevels,
      tierConfig.restriction,
      tier,
      tierConfig.reference.seed ?? 20261228,
    );
    const controllerId = isBaseControllerId(input.controllerId) ? input.controllerId : 'P';
    const hasI = controllerId === 'PI' || controllerId === 'PID';
    const hasD = controllerId === 'PD' || controllerId === 'PID';
    config = {
      controlMode: 'AUTO',
      controllerId,
      pidParams: {
        kp: clampValue(finiteNumber(input.pidParams?.kp, 1), 0, 10),
        ki: hasI ? clampValue(finiteNumber(input.pidParams?.ki, 0), 0, 5) : 0,
        kd: hasD ? clampValue(finiteNumber(input.pidParams?.kd, 0), 0, 5) : 0,
        ...(input.pidParams?.derivativeTau !== undefined
          ? { derivativeTau: clampValue(finiteNumber(input.pidParams.derivativeTau, 0.05), 0.01, 0.5) }
          : {}),
      },
      extraParams: {
        speedFeedbackTau: input.enableSpeedFeedback
          ? clampValue(finiteNumber(input.extraParams?.speedFeedbackTau, 0.05), 0.02, 1.5)
          : 0,
        ...(input.extraParams?.speedFeedbackGain !== undefined
          ? {
              speedFeedbackGain: input.enableSpeedFeedback
                ? clampValue(finiteNumber(input.extraParams.speedFeedbackGain, 1), 0, 4)
                : 0,
            }
          : {}),
        feedforwardGain: input.enableFeedforward
          ? clampValue(finiteNumber(input.extraParams?.feedforwardGain, 0), 0, 2)
          : 0,
        smithDelay: input.enableSmithPredictor
          ? clampValue(finiteNumber(input.extraParams?.smithDelay, 0), 0, 2)
          : 0,
      },
      enableSpeedFeedback: Boolean(input.enableSpeedFeedback),
      enableFeedforward: Boolean(input.enableFeedforward),
      enableSmithPredictor: Boolean(input.enableSmithPredictor),
      ...(input.compensator ? { compensator: input.compensator } : {}),
      ...(input.twoDof ? { twoDof: input.twoDof } : {}),
      difficultyScale,
      hardwareLevels,
      seedVersion,
    };
  } else {
    const legacyLevels = input.controllerLevels ?? {
      P: 5,
      PI: 5,
      PD: 5,
      PID: 5,
      VFB: 5,
      FF: 5,
      SMITH: 5,
    };
    const c = buildOfficialOdysseyReplayControllerConfig({
      controllerId: input.controllerId,
      pidParams: input.pidParams,
      extraParams: input.extraParams,
      enableSpeedFeedback: input.enableSpeedFeedback,
      enableFeedforward: input.enableFeedforward,
      enableSmithPredictor: input.enableSmithPredictor,
      controllerLevels: legacyLevels,
    });
    config = {
      controlMode: 'AUTO',
      controllerId: c.controllerId,
      pidParams: c.pid,
      extraParams: { ...c.extraParams, smithDelay: c.extraParams.smithDelay },
      enableSpeedFeedback: c.enableSpeedFeedback,
      enableFeedforward: c.enableFeedforward,
      enableSmithPredictor: c.enableSmithPredictor,
      difficultyScale,
      outputLevels: legacyLevels,
    };
  }

  const request: OdysseyBatchReplayRequest = {
    model: {
      type: 'transferFunction',
      coefficientOrder: 'ascending',
      numerator: plantModel.numerator,
      denominator: plantModel.denominator,
      delay: plantModel.delay ?? 0,
    },
    disturbanceTau: versionedPlant.disturbanceTau,
    tierConfig: {
      tier,
      distance: tierConfig.distance,
      reference: tierConfig.reference,
      disturbance: tierConfig.disturbance,
      envelope: tierConfig.envelope,
      seedVersion,
    },
    difficultyScale,
    ...(hardwareSpecs
      ? {
          hardwareSpecs: {
            actuator: hardwareSpecs.actuator,
            sensor: hardwareSpecs.sensor,
            avionicsSlots: hardwareSpecs.avionicsSlots,
          },
          actuator: hardwareSpecs.actuator,
          sensor: hardwareSpecs.sensor,
        }
      : {}),
    dt: ODYSSEY_DT,
    trace: {
      version: isV2 ? 2 : 1,
      totalSteps,
      changes: [{ step: 0, command: 0, config }],
    },
  };

  const result = replayControlOdysseyRunServer(request);
  if (result.terminal !== 'VICTORY') {
    throw new Error('Server-side Odyssey replay did not complete without corridor collision.');
  }

  return {
    ...result.metrics,
    officialTelemetrySource: 'server-rust-simulation',
  };
}
