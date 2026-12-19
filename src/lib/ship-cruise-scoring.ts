import type { ClassroomShipCruiseGainBand } from '@/features/interactive/classroom-runtime/types';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import type {
  InteractiveRuntimeActivityCardManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type {
  ControlAnalysisRequest,
  StaticShipCruiseMode,
  StaticShipCruiseRequest,
  StaticShipCruiseResult,
} from '@/resources/control-system/analysis/types';

export type ShipCruiseEngineeringFix =
  | 'dist_ff_plus_fb'
  | 'sensor_smoothing'
  | 'target_ff_only'
  | 'increase_k_only'
  | 'other';

export interface ShipCruiseParsedSubmission {
  controlMode: StaticShipCruiseMode;
  k: number;
  conflictIdentified: boolean;
  engineeringFix: ShipCruiseEngineeringFix;
  hasFeedbackMode: boolean;
  rawFix: string;
}

export interface ShipCruiseServerEvaluation {
  scoringVersion: 'ship-cruise-server-v1';
  controlMode: StaticShipCruiseMode;
  hasFeedbackMode: boolean;
  k: number;
  gainBand: ClassroomShipCruiseGainBand | null;
  windExtraDrop: number;
  absDeltaU: number;
  windSatisfied: boolean;
  noiseSatisfied: boolean;
  conflictRecognized: boolean;
  engineeringFix: ShipCruiseEngineeringFix;
  validFix: boolean;
  isCorrect: boolean;
  score: number;
  misconceptionTag?: string;
}

const VALID_MODES = new Set<StaticShipCruiseMode>([
  'open_loop_fixed',
  'prop_negative',
  'ff_disturbance',
  'target_ff_plus_fb',
  'dist_ff_plus_fb',
]);

const BOUNDARY_EPS = 1e-9;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseControlMode(raw: unknown): StaticShipCruiseMode | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim();
  if (VALID_MODES.has(normalized as StaticShipCruiseMode)) {
    return normalized as StaticShipCruiseMode;
  }
  return null;
}

function parseStrictEngineeringFix(raw: unknown): ShipCruiseEngineeringFix | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'dist_ff_plus_fb') return 'dist_ff_plus_fb';
  if (normalized === 'sensor_smoothing') return 'sensor_smoothing';
  if (normalized === 'target_ff_only') return 'target_ff_only';
  if (normalized === 'increase_k_only') return 'increase_k_only';
  if (normalized === 'other') return 'other';
  return null;
}

function parseStrictConflictIdentified(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (
      normalized === 'true'
      || normalized === 'yes'
      || normalized === '1'
      || normalized === 'impossible'
      || normalized === 'conflict'
      || normalized === 'conflict_identified'
    ) {
      return true;
    }
    if (
      normalized === 'false'
      || normalized === 'no'
      || normalized === '0'
      || normalized === 'no_conflict'
      || normalized === 'none'
    ) {
      return false;
    }
  }
  return null;
}

function parseStrictNonNegativeNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

function parseKeyValueTokenString(raw: string): Record<string, unknown> | null {
  const parts = raw.split(/\s*\|\s*/).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  const kv: Record<string, unknown> = {};
  let hasKv = false;
  for (const part of parts) {
    const eq = part.match(/^([a-zA-Z0-9_]+)\s*[:=]\s*(.+)$/);
    if (eq?.[1] && eq[2] !== undefined) {
      kv[eq[1]] = eq[2].trim();
      hasKv = true;
    }
  }
  if (hasKv) return kv;

  // Ordered serialization fallback produced when object values are joined by `normalizeManifestSubmissionAnswers`:
  // inspect tokens for known modes, fixes, numbers, and booleans.
  let controlMode: StaticShipCruiseMode | null = null;
  let k: number | null = null;
  let conflictIdentified: boolean | null = null;
  let engineeringFix: ShipCruiseEngineeringFix | null = null;
  for (const token of parts) {
    const mode = parseControlMode(token);
    if (mode && !controlMode) {
      controlMode = mode;
      continue;
    }
    const fix = parseStrictEngineeringFix(token);
    if (fix !== null && !engineeringFix) {
      engineeringFix = fix;
      continue;
    }
    const conflict = parseStrictConflictIdentified(token);
    if (conflict !== null && conflictIdentified === null) {
      conflictIdentified = conflict;
      continue;
    }
    const num = parseStrictNonNegativeNumber(token);
    if (num !== null && k === null) {
      k = num;
    }
  }
  if (!controlMode && k === null && conflictIdentified === null && !engineeringFix) {
    return null;
  }
  return {
    ...(controlMode ? { controlMode } : {}),
    ...(k !== null ? { k } : {}),
    ...(conflictIdentified !== null ? { conflictIdentified } : {}),
    ...(engineeringFix ? { engineeringFix } : {}),
  };
}

export function isShipCruiseFeedbackMode(mode: StaticShipCruiseMode): boolean {
  return mode === 'prop_negative'
    || mode === 'target_ff_plus_fb'
    || mode === 'dist_ff_plus_fb';
}

export function classifyShipCruiseGainBand(k: number): ClassroomShipCruiseGainBand {
  if (k <= 6.0 + BOUNDARY_EPS) return 'le_6';
  if (k >= 9.5 - BOUNDARY_EPS) return 'ge_9_5';
  return 'between_6_and_9_5';
}

/**
 * Parse a `parameter.set` submission for Lesson 1-1 `ship_cruise_static_lab`.
 * Handles structured objects, JSON strings, and key=value / pipe-joined tokens.
 */
export function parseShipCruiseParameterAnswer(rawAnswer: unknown): ShipCruiseParsedSubmission | null {
  let obj: Record<string, unknown> | null = asRecord(rawAnswer);
  if (!obj && typeof rawAnswer === 'string') {
    const trimmed = rawAnswer.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('{')) {
      try {
        obj = asRecord(JSON.parse(trimmed));
      } catch {
        obj = null;
      }
    }
    if (!obj) {
      obj = parseKeyValueTokenString(trimmed);
    }
  }
  if (!obj) return null;

  const nested = asRecord(obj.parameterSnapshots) ?? asRecord(obj.extraEvidence);
  const controlMode =
    parseControlMode(obj.controlMode)
    ?? parseControlMode(obj.mode)
    ?? parseControlMode(nested?.controlMode)
    ?? parseControlMode(nested?.mode);
  if (!controlMode) return null;

  const hasFeedbackMode = isShipCruiseFeedbackMode(controlMode);
  const rawK = obj.k ?? obj.K ?? obj.feedbackGainK ?? nested?.k ?? nested?.K ?? nested?.feedbackGainK;
  const parsedK = parseStrictNonNegativeNumber(rawK);
  if (parsedK === null) return null;
  const k = parsedK;

  const rawConflict =
    obj.conflictIdentified
    ?? obj.conflict
    ?? obj.singleKConflictIdentified
    ?? nested?.conflictIdentified;
  const conflictIdentified = parseStrictConflictIdentified(rawConflict);
  if (conflictIdentified === null) return null;

  const rawFixValue =
    obj.engineeringFix
    ?? obj.fix
    ?? obj.improvementStrategy
    ?? obj.solution
    ?? nested?.engineeringFix;
  const engineeringFix = parseStrictEngineeringFix(rawFixValue);
  if (!engineeringFix) return null;
  const rawFix = String(rawFixValue).trim();

  return {
    controlMode,
    k,
    conflictIdentified,
    engineeringFix,
    hasFeedbackMode,
    rawFix,
  };
}

function buildStaticShipCruiseAnalysisRequest(staticShipCruise: StaticShipCruiseRequest): ControlAnalysisRequest {
  return {
    runtimeMode: 'analysis',
    caseId: 'server-ship-cruise-scoring',
    plant: {
      numerator: [2],
      denominator: [1, 1],
      coefficientOrder: 'descending',
    },
    structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
    outputs: ['static_ship_cruise'],
    feedbackMode: 'open_loop',
    includeTeachingAnnotations: false,
    timeRange: { start: 0, end: 1, samples: 2 },
    frequencyRange: { min: 0.1, max: 1, samples: 2 },
    rootLocus: { minGain: 0.1, maxGain: 1, samples: 2, currentGain: 1 },
    staticShipCruise,
  };
}

function runServerStaticCruiseWasm(req: StaticShipCruiseRequest): StaticShipCruiseResult {
  const analysis = computeControlAnalysisServer(buildStaticShipCruiseAnalysisRequest(req));
  if (!analysis.staticShipCruise) {
    throw new Error('WASM static_ship_cruise result missing from server control engine');
  }
  return analysis.staticShipCruise;
}

/**
 * Authoritatively evaluate a Lesson 1-1 `ship_cruise_static_lab` `parameter.set`
 * submission exclusively via the server Rust/WASM engine (zero TS control math).
 */
export async function evaluateShipCruiseSubmissionViaWasm(
  rawAnswer: unknown,
): Promise<ShipCruiseServerEvaluation | null> {
  const parsed = parseShipCruiseParameterAnswer(rawAnswer);
  if (!parsed) return null;

  const isDisturbanceFf = parsed.controlMode === 'ff_disturbance' || parsed.controlMode === 'dist_ff_plus_fb';
  const wasmResult = runServerStaticCruiseWasm({
    mode: parsed.controlMode,
    targetSpeedKnots: 10,
    nominalCoeffA: 2,
    actualCoeffA: 2,
    windDisturbanceD: -1,
    measuredDisturbanceDHat: isDisturbanceFf ? -1 : 0,
    feedbackGainK: parsed.k,
    noiseStepDn: 0.2,
    constantBiasN: 0,
    windDropLimit: 0.1,
    noiseDuLimit: 1.2,
  });

  const gainBand = parsed.hasFeedbackMode ? classifyShipCruiseGainBand(parsed.k) : null;

  let validFix = false;
  if (parsed.engineeringFix === 'dist_ff_plus_fb') {
    const verifyDistComposite = runServerStaticCruiseWasm({
      mode: 'dist_ff_plus_fb',
      targetSpeedKnots: 10,
      nominalCoeffA: 2,
      actualCoeffA: 2,
      windDisturbanceD: -1,
      measuredDisturbanceDHat: -1,
      feedbackGainK: parsed.k,
      noiseStepDn: 0.2,
      constantBiasN: 0,
      windDropLimit: 0.1,
      noiseDuLimit: 1.2,
    });
    validFix =
      parsed.k >= 0
      && parsed.k <= 6.0 + BOUNDARY_EPS
      && verifyDistComposite.windConstraintMet
      && verifyDistComposite.noiseConstraintMet;
  } else if (parsed.engineeringFix === 'sensor_smoothing') {
    const verifySmoothing = runServerStaticCruiseWasm({
      mode: parsed.controlMode === 'target_ff_plus_fb' ? 'target_ff_plus_fb' : 'prop_negative',
      targetSpeedKnots: 10,
      nominalCoeffA: 2,
      actualCoeffA: 2,
      windDisturbanceD: -1,
      measuredDisturbanceDHat: 0,
      feedbackGainK: parsed.k,
      noiseStepDn: 0.2,
      constantBiasN: 0,
      windDropLimit: 0.1,
      noiseDuLimit: 1.2,
    });
    validFix =
      parsed.k >= 9.5 - BOUNDARY_EPS
      && verifySmoothing.windConstraintMet;
  }

  const isCorrect = parsed.conflictIdentified && validFix;

  let misconceptionTag: string | undefined;
  if (!isCorrect) {
    if (parsed.engineeringFix === 'target_ff_only') {
      misconceptionTag = 'target_ff_solves_noise_myth';
    } else if (parsed.engineeringFix === 'increase_k_only' || (!parsed.conflictIdentified && parsed.k >= 9.5 - BOUNDARY_EPS)) {
      misconceptionTag = 'infinite_gain_myth';
    } else if (parsed.engineeringFix === 'dist_ff_plus_fb' && !validFix) {
      misconceptionTag = 'missing_disturbance_ff_condition';
    }
  }

  return {
    scoringVersion: 'ship-cruise-server-v1',
    controlMode: parsed.controlMode,
    hasFeedbackMode: parsed.hasFeedbackMode,
    k: parsed.k,
    gainBand,
    windExtraDrop: wasmResult.windExtraDrop,
    absDeltaU: wasmResult.noiseAbsDeltaU,
    windSatisfied: wasmResult.windConstraintMet,
    noiseSatisfied: wasmResult.noiseConstraintMet,
    conflictRecognized: parsed.conflictIdentified,
    engineeringFix: parsed.engineeringFix,
    validFix,
    isCorrect,
    score: isCorrect ? 1 : 0,
    ...(misconceptionTag ? { misconceptionTag } : {}),
  };
}

export function isShipCruiseCard(
  step: InteractiveRuntimeStepManifest | null | undefined,
  card: InteractiveRuntimeActivityCardManifest,
): boolean {
  if (card.responseKind !== 'parameter.set') return false;
  const hasShipScene = step?.modules.some((mod) => {
    const payload = asRecord(mod.payload);
    return payload?.scene === 'ship_cruise_static_lab';
  });
  if (hasShipScene) return true;
  const fieldKeys = new Set((card.parameterFields ?? []).map((f) => f.key));
  return fieldKeys.has('controlMode') || fieldKeys.has('engineeringFix') || fieldKeys.has('conflictIdentified');
}
