import {
  CONTROL_BASE_CONTROLLERS,
  MAX_INPUT_CHANGES,
  ODYSSEY_DT,
  type BaseControllerId,
  type CompensatorConfig,
  type ControlHardwareLevels,
  type ControllerId,
  type LevelTier,
  type OdysseyInputChange,
  type OdysseyInputTrace,
  type OdysseyMetrics,
  type OdysseyRunConfig,
  type OdysseyStructureId,
  type TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';
import { CONTROL_ODYSSEY_LEVELS, getTierConfig, type TierRestriction } from './levels';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  calculateOdysseyScore,
  getEffectiveTuningBounds,
  getLegacyParameterCap,
  isValidCompensatorFrequencies,
  normalizeHardwareLevels,
} from './rules';

export { ODYSSEY_DT, MAX_INPUT_CHANGES, calculateOdysseyScore };
export type { OdysseyRunConfig, OdysseyInputChange, OdysseyInputTrace, OdysseyMetrics };

export interface OdysseyValidationContextV2 {
  unlockedStructures: readonly OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  tierRestriction?: TierRestriction;
  arenaAssigned?: boolean;
  allowLegacyV1?: boolean;
  legacyLevels?: Partial<Record<ControllerId, number>>;
}

export type OdysseyValidationAuthority =
  | Partial<Record<ControllerId, number>>
  | OdysseyValidationContextV2;

function isValidationContextV2(
  authority: OdysseyValidationAuthority,
): authority is OdysseyValidationContextV2 {
  return 'unlockedStructures' in authority && Array.isArray(authority.unlockedStructures);
}

export const maximumOdysseySteps = (levelId: string, tier: LevelTier) =>
  Math.ceil((getTierConfig(levelId, tier).distance - 100) / (150 * ODYSSEY_DT));

export function sanitizeUnusedParams(
  config: OdysseyRunConfig,
  options?: {
    allowedBaseControllers?: readonly BaseControllerId[];
    bannedStructures?: readonly OdysseyStructureId[];
  },
): OdysseyRunConfig {
  const banned = new Set(options?.bannedStructures ?? []);
  const controllerId: BaseControllerId = options?.allowedBaseControllers
    && !options.allowedBaseControllers.includes(config.controllerId)
    ? 'P'
    : config.controllerId;

  const hasI = controllerId === 'PI' || controllerId === 'PID';
  const hasD = controllerId === 'PD' || controllerId === 'PID';

  const enableSpeedFeedback = Boolean(config.enableSpeedFeedback) && !banned.has('VFB');
  const enableFeedforward = Boolean(config.enableFeedforward) && !banned.has('FF');
  const enableSmithPredictor = Boolean(config.enableSmithPredictor) && !banned.has('SMITH');
  const twoDofEnabled = Boolean(config.twoDof?.enabled) && !banned.has('TWO_DOF');

  const compensatorKind = config.compensator?.kind ?? 'none';
  const compensatorBanned =
    (compensatorKind === 'lead' && banned.has('LEAD'))
    || (compensatorKind === 'lag' && banned.has('LAG'))
    || (compensatorKind === 'lead_lag' && banned.has('LEAD_LAG'));

  const sanitizedCompensator: CompensatorConfig | undefined =
    !config.compensator || compensatorKind === 'none' || compensatorBanned
      ? (config.compensator ? { kind: 'none', gain: 1, zeroFreq: 1, poleFreq: 1 } : undefined)
      : {
          kind: compensatorKind,
          gain: config.compensator.gain,
          zeroFreq: config.compensator.zeroFreq,
          poleFreq: config.compensator.poleFreq,
          ...(compensatorKind === 'lead_lag'
            ? {
                zeroFreq2: config.compensator.zeroFreq2 ?? config.compensator.zeroFreq,
                poleFreq2: config.compensator.poleFreq2 ?? config.compensator.poleFreq,
              }
            : {}),
        };

  const sanitizedTwoDof: TwoDofConfig | undefined = config.twoDof
    ? {
        enabled: twoDofEnabled,
        tauR: twoDofEnabled ? config.twoDof.tauR : 0,
      }
    : undefined;

  return {
    ...config,
    controllerId,
    pidParams: {
      kp: config.pidParams.kp,
      ki: hasI ? config.pidParams.ki : 0,
      kd: hasD ? config.pidParams.kd : 0,
      ...(config.pidParams.derivativeTau !== undefined
        ? { derivativeTau: hasD ? config.pidParams.derivativeTau : 0.05 }
        : {}),
    },
    extraParams: {
      speedFeedbackTau: enableSpeedFeedback ? config.extraParams.speedFeedbackTau : 0,
      ...(config.extraParams.speedFeedbackGain !== undefined
        ? { speedFeedbackGain: enableSpeedFeedback ? config.extraParams.speedFeedbackGain : 0 }
        : {}),
      feedforwardGain: enableFeedforward ? config.extraParams.feedforwardGain : 0,
      smithDelay: enableSmithPredictor ? config.extraParams.smithDelay : 0,
    },
    enableSpeedFeedback,
    enableFeedforward,
    enableSmithPredictor,
    ...(sanitizedCompensator ? { compensator: sanitizedCompensator } : {}),
    ...(sanitizedTwoDof ? { twoDof: sanitizedTwoDof } : {}),
  };
}

function validateLegacyV1Trace(
  trace: OdysseyInputTrace,
  levelId: string,
  tier: LevelTier,
  levels: Partial<Record<ControllerId, number>>,
): OdysseyInputTrace {
  const fail = (): never => {
    throw new Error('运行输入记录无效，请重新完成关卡。');
  };
  const inRange = (v: unknown, maximum: number, minimum = 0) =>
    typeof v === 'number' && Number.isFinite(v) && v >= minimum && v <= maximum;
  const controllerIds: ControllerId[] = ['P', 'PI', 'PD', 'PID', 'VFB', 'FF', 'SMITH'];
  const cap = (id: ControllerId) => getLegacyParameterCap(levels[id] ?? 0);

  let previous = -1;
  let expectedDifficultyScale: number | null = null;

  for (const change of trace.changes) {
    if (
      !change
      || !Number.isInteger(change.step)
      || change.step <= previous
      || change.step >= trace.totalSteps
      || ![-1, 0, 1].includes(change.command)
    ) {
      fail();
    }
    previous = change.step;
    const c = change.config;
    if (
      !c
      || !['MANUAL', 'AUTO'].includes(c.controlMode)
      || !CONTROL_BASE_CONTROLLERS.includes(c.controllerId)
      || (levels[c.controllerId] ?? 0) < 1
      || !c.pidParams
      || !c.extraParams
      || !inRange(c.difficultyScale, 1.3, 0.7)
    ) {
      fail();
    }
    if (expectedDifficultyScale === null) {
      expectedDifficultyScale = c.difficultyScale;
    } else if (Math.abs(c.difficultyScale - expectedDifficultyScale) > 1e-9) {
      fail();
    }

    for (const key of ['enableSpeedFeedback', 'enableFeedforward', 'enableSmithPredictor'] as const) {
      if (typeof c[key] !== 'boolean') fail();
    }
    if (c.outputLevels) {
      for (const id of controllerIds) {
        if (
          !Number.isInteger(c.outputLevels[id])
          || c.outputLevels[id] < 0
          || c.outputLevels[id] > (levels[id] ?? 0)
        ) {
          fail();
        }
      }
      if (c.outputLevels.P < 1) fail();
    }
    const hasI = c.controllerId === 'PI' || c.controllerId === 'PID';
    const hasD = c.controllerId === 'PD' || c.controllerId === 'PID';
    if (
      !inRange(c.pidParams.kp, cap('P'))
      || !inRange(c.pidParams.ki, cap('PI'))
      || !inRange(c.pidParams.kd, cap('PD'))
      || (hasI && (levels.PI ?? 0) < 1)
      || (hasD && (levels.PD ?? 0) < 1)
    ) {
      fail();
    }
    for (const [enabled, key, id] of [
      ['enableSpeedFeedback', 'speedFeedbackTau', 'VFB'],
      ['enableFeedforward', 'feedforwardGain', 'FF'],
      ['enableSmithPredictor', 'smithDelay', 'SMITH'],
    ] as const) {
      if (!inRange(c.extraParams[key], cap(id)) || (c[enabled] && (levels[id] ?? 0) < 1)) {
        fail();
      }
    }
  }
  if (trace.changes[0]?.step !== 0) fail();

  return {
    version: 1,
    totalSteps: trace.totalSteps,
    seedVersion: 1,
    changes: trace.changes.map(({ step, command, config }) => ({
      step,
      command,
      config: {
        controlMode: config.controlMode,
        controllerId: config.controllerId,
        pidParams: {
          kp: config.pidParams.kp,
          ki: config.pidParams.ki,
          kd: config.pidParams.kd,
        },
        extraParams: {
          speedFeedbackTau: config.extraParams.speedFeedbackTau,
          feedforwardGain: config.extraParams.feedforwardGain,
          smithDelay: config.extraParams.smithDelay,
        },
        enableSpeedFeedback: config.enableSpeedFeedback,
        enableFeedforward: config.enableFeedforward,
        enableSmithPredictor: config.enableSmithPredictor,
        difficultyScale: config.difficultyScale,
        ...(config.outputLevels
          ? {
              outputLevels: Object.fromEntries(
                controllerIds.map((id) => [id, config.outputLevels![id]]),
              ) as Record<ControllerId, number>,
            }
          : {}),
      },
    })),
  };
}

function validateV2Trace(
  trace: OdysseyInputTrace,
  ctx: OdysseyValidationContextV2,
): OdysseyInputTrace {
  const fail = (): never => {
    throw new Error('运行输入记录无效，请重新完成关卡。');
  };
  const inRange = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

  const effectiveHardware = ctx.arenaAssigned
    ? ARENA_STANDARD_HARDWARE_LEVELS
    : normalizeHardwareLevels(ctx.hardwareLevels);
  const bounds = getEffectiveTuningBounds(
    ctx.unlockedStructures,
    effectiveHardware,
    ctx.tierRestriction,
  );
  const unlockedSet = new Set<OdysseyStructureId>(ctx.unlockedStructures);
  unlockedSet.add('P');
  const bannedSet = new Set<OdysseyStructureId>(bounds.bannedStructures);

  let previous = -1;
  let expectedDifficultyScale: number | null = null;
  const sanitizedChanges: OdysseyInputChange[] = [];

  for (const change of trace.changes) {
    if (
      !change
      || !Number.isInteger(change.step)
      || change.step <= previous
      || change.step >= trace.totalSteps
      || ![-1, 0, 1].includes(change.command)
    ) {
      fail();
    }
    previous = change.step;
    const c = change.config;
    if (
      !c
      || !['MANUAL', 'AUTO'].includes(c.controlMode)
      || !CONTROL_BASE_CONTROLLERS.includes(c.controllerId)
      || !unlockedSet.has(c.controllerId)
      || bannedSet.has(c.controllerId)
      || !c.pidParams
      || !c.extraParams
      || !inRange(c.difficultyScale, 0.7, 1.3)
    ) {
      fail();
    }
    if (ctx.arenaAssigned) {
      if (c.controlMode !== 'AUTO') fail();
      if (change.command !== 0) fail();
      if (Math.abs(c.difficultyScale - 1) > 1e-9) fail();
    }
    if (expectedDifficultyScale === null) {
      expectedDifficultyScale = c.difficultyScale;
    } else if (Math.abs(c.difficultyScale - expectedDifficultyScale) > 1e-9) {
      fail();
    }

    for (const key of ['enableSpeedFeedback', 'enableFeedforward', 'enableSmithPredictor'] as const) {
      if (typeof c[key] !== 'boolean') fail();
    }

    const hasI = c.controllerId === 'PI' || c.controllerId === 'PID';
    const hasD = c.controllerId === 'PD' || c.controllerId === 'PID';

    if (!inRange(c.pidParams.kp, bounds.kp[0], bounds.kp[1])) fail();
    if (hasI) {
      if (!inRange(c.pidParams.ki, bounds.ki[0], bounds.ki[1])) fail();
    } else if (c.pidParams.ki !== 0) {
      fail();
    }
    if (hasD) {
      if (!inRange(c.pidParams.kd, bounds.kd[0], bounds.kd[1])) fail();
    } else if (c.pidParams.kd !== 0) {
      fail();
    }
    if (c.pidParams.derivativeTau !== undefined) {
      if (hasD) {
        if (!inRange(c.pidParams.derivativeTau, bounds.derivativeTau[0], bounds.derivativeTau[1])) {
          fail();
        }
      } else if (!inRange(c.pidParams.derivativeTau, 0.01, 0.5)) {
        fail();
      }
    }

    const auxModules = [
      ['VFB', c.enableSpeedFeedback] as const,
      ['FF', c.enableFeedforward] as const,
      ['SMITH', c.enableSmithPredictor] as const,
      ['TWO_DOF', Boolean(c.twoDof?.enabled)] as const,
    ];
    let enabledAuxCount = 0;
    for (const [id, enabled] of auxModules) {
      if (enabled) {
        if (!unlockedSet.has(id) || bannedSet.has(id)) fail();
        enabledAuxCount += 1;
      }
    }
    if (enabledAuxCount > bounds.avionicsSlots) fail();

    if (c.enableSpeedFeedback) {
      if (!inRange(c.extraParams.speedFeedbackTau, bounds.speedFeedbackTau[0], bounds.speedFeedbackTau[1])) {
        fail();
      }
      if (
        c.extraParams.speedFeedbackGain !== undefined
        && !inRange(c.extraParams.speedFeedbackGain, bounds.speedFeedbackGain[0], bounds.speedFeedbackGain[1])
      ) {
        fail();
      }
    } else {
      if (c.extraParams.speedFeedbackTau !== 0) fail();
      if (c.extraParams.speedFeedbackGain !== undefined && c.extraParams.speedFeedbackGain !== 0) fail();
    }

    if (c.enableFeedforward) {
      if (!inRange(c.extraParams.feedforwardGain, bounds.feedforwardGain[0], bounds.feedforwardGain[1])) {
        fail();
      }
    } else if (c.extraParams.feedforwardGain !== 0) {
      fail();
    }

    if (c.enableSmithPredictor) {
      if (!inRange(c.extraParams.smithDelay, bounds.smithDelay[0], bounds.smithDelay[1])) {
        fail();
      }
    } else if (c.extraParams.smithDelay !== 0) {
      fail();
    }

    if (c.twoDof) {
      if (typeof c.twoDof.enabled !== 'boolean') fail();
      if (c.twoDof.enabled) {
        if (!inRange(c.twoDof.tauR, bounds.twoDofTauR[0], bounds.twoDofTauR[1])) fail();
      } else if (c.twoDof.tauR !== 0) {
        fail();
      }
    }

    if (c.compensator && c.compensator.kind !== 'none') {
      const compStruct: OdysseyStructureId =
        c.compensator.kind === 'lead'
          ? 'LEAD'
          : c.compensator.kind === 'lag'
            ? 'LAG'
            : c.compensator.kind === 'lead_lag'
              ? 'LEAD_LAG'
              : fail();
      if (!unlockedSet.has(compStruct) || bannedSet.has(compStruct)) fail();
      if (
        !inRange(c.compensator.gain, bounds.compensatorGain[0], bounds.compensatorGain[1])
        || !inRange(c.compensator.zeroFreq, bounds.compensatorFreq[0], bounds.compensatorFreq[1])
        || !inRange(c.compensator.poleFreq, bounds.compensatorFreq[0], bounds.compensatorFreq[1])
      ) {
        fail();
      }
      if (c.compensator.kind === 'lead_lag') {
        if (
          c.compensator.zeroFreq2 === undefined
          || c.compensator.poleFreq2 === undefined
          || !inRange(c.compensator.zeroFreq2, bounds.compensatorFreq[0], bounds.compensatorFreq[1])
          || !inRange(c.compensator.poleFreq2, bounds.compensatorFreq[0], bounds.compensatorFreq[1])
        ) {
          fail();
        }
      }
      if (!isValidCompensatorFrequencies(c.compensator)) {
        fail();
      }
    }

    if (c.hardwareLevels) {
      const hw = normalizeHardwareLevels(c.hardwareLevels);
      if (
        hw.actuator > effectiveHardware.actuator
        || hw.sensor > effectiveHardware.sensor
        || hw.avionics > effectiveHardware.avionics
      ) {
        fail();
      }
    }

    const sanitized = sanitizeUnusedParams(c, {
      allowedBaseControllers: bounds.allowedBaseControllers,
      bannedStructures: bounds.bannedStructures,
    });
    sanitizedChanges.push({
      step: change.step,
      command: change.command,
      config: {
        ...sanitized,
        hardwareLevels: effectiveHardware,
        seedVersion: 2,
      },
    });
  }

  if (trace.changes[0]?.step !== 0) fail();

  if (ctx.arenaAssigned && sanitizedChanges.length > 1) {
    const baselineKey = JSON.stringify(sanitizedChanges[0].config);
    for (let i = 1; i < sanitizedChanges.length; i += 1) {
      if (JSON.stringify(sanitizedChanges[i].config) !== baselineKey) {
        fail();
      }
    }
  }

  return {
    version: 2,
    totalSteps: trace.totalSteps,
    seedVersion: 2,
    changes: sanitizedChanges,
  };
}

export function validateOdysseyInputTrace(
  value: unknown,
  levelId: string,
  tier: unknown,
  authority: OdysseyValidationAuthority,
): OdysseyInputTrace {
  const fail = (): never => {
    throw new Error('运行输入记录无效，请重新完成关卡。');
  };
  if (
    !CONTROL_ODYSSEY_LEVELS.some((level) => level.id === levelId)
    || !['bronze', 'silver', 'gold'].includes(String(tier))
  ) {
    fail();
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
  const trace = value as OdysseyInputTrace;
  const typedTier = tier as LevelTier;

  if (
    (trace.version !== 1 && trace.version !== 2)
    || !Number.isInteger(trace.totalSteps)
    || trace.totalSteps < 1
    || trace.totalSteps > maximumOdysseySteps(levelId, typedTier)
    || !Array.isArray(trace.changes)
    || !trace.changes.length
    || trace.changes.length > MAX_INPUT_CHANGES
  ) {
    fail();
  }

  if (isValidationContextV2(authority)) {
    if (trace.version === 1) {
      if (authority.allowLegacyV1 === false) return fail();
      const legacyLevels = authority.legacyLevels;
      if (!legacyLevels || (legacyLevels.P ?? 0) < 1) return fail();
      return validateLegacyV1Trace(trace, levelId, typedTier, legacyLevels);
    }
    const resolvedAuthority: OdysseyValidationContextV2 = {
      ...authority,
      tierRestriction: authority.tierRestriction ?? getTierConfig(levelId, typedTier).restriction,
    };
    return validateV2Trace(trace, resolvedAuthority);
  }

  if (trace.version !== 1) fail();
  return validateLegacyV1Trace(trace, levelId, typedTier, authority);
}
