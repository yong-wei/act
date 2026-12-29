import type {
  ControlHardwareLevels,
  ControllerId,
  LevelTier,
  OdysseyInputTrace,
  OdysseyMetrics,
  OdysseyRunConfig,
  OdysseyStructureId,
  RustSimulationRequest,
  RustSimulationResult,
  RustSimulationState,
} from '@/lib/control-engine/odyssey-types';
import {
  buildRuntimeTierConfig,
  getLevelConfigById,
  getLevelModelForSeedVersion,
  getTierConfig,
  getTransferFunctionModel,
  type RuntimeLevelTierConfig,
} from './levels';
import {
  computeReferenceY,
  LevelGenerator,
  SEGMENT_WIDTH,
  SHIP_X_OFFSET,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  type LevelSegment,
} from './level-generator';
import { MAX_INPUT_CHANGES, ODYSSEY_DT, sanitizeUnusedParams } from './input-trace';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  normalizeHardwareLevels,
  type HardwareSpecs,
} from './rules';
import { diagnoseCollision, type CollisionDiagnosisResult } from './collision-diagnosis';

const SETTLING_DWELL_SECONDS = 0.5;
const clampValue = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface TelemetryPoint {
  r: number;
  filteredR?: number;
  y: number;
  rawY?: number;
  u: number;
  distance: number;
  time: number;
  error: number;
  actuatorSaturated?: boolean;
  stepStartTime?: number | null;
  stepTarget?: number;
  stepDirection?: number;
  terms?: {
    p: number;
    i: number;
    d: number;
    vfb: number;
    ff: number;
    compensator?: number;
  };
}

export class TelemetryHistory {
  private points: TelemetryPoint[] = [];
  private listeners = new Set<() => void>();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  append(point: TelemetryPoint) {
    this.points.push(point);
    this.notify();
  }

  clear() {
    this.points.length = 0;
    this.notify();
  }

  getPoints(): readonly TelemetryPoint[] {
    return this.points;
  }
}

export function createInitialRustSimulationState(initialY: number = 200): RustSimulationState {
  return {
    time: 0,
    baseOffset: initialY,
    baseY: initialY,
    lastBaseY: initialY,
    plantState: [],
    delayBuffer: [],
    integral: 0,
    prevError: 0,
    speedFeedbackState: 0,
    predictorNoDelayState: [],
    predictorDelayState: [],
    predictorDelayBuffer: [],
    predictorNoDelayY: initialY,
    predictorDelayY: initialY,
    prevFeedbackY: initialY,
    derivativeState: 0,
    lastMode: 'manual',
    y: initialY,
    v: 0,
    u: 0,
    r: initialY,
  };
}

export function buildRustSimulationRequest(args: {
  dt: number;
  inputCommand: number;
  disturbance: number;
  plantModel: ReturnType<typeof getTransferFunctionModel>;
  mode: 'MANUAL' | 'AUTO';
  pid: {
    kp: number;
    ki: number;
    kd: number;
    derivativeTau?: number;
    antiWindup?: boolean;
  };
  speedFeedback?: { enabled: boolean; tau: number; gain?: number };
  feedforward?: { enabled: boolean; gain: number; base?: number };
  smithPredictor?: { enabled: boolean; delay: number };
  compensator?: OdysseyRunConfig['compensator'];
  twoDof?: OdysseyRunConfig['twoDof'];
  actuator?: HardwareSpecs['actuator'];
  sensor?: HardwareSpecs['sensor'];
  outputLimits?: {
    manual?: number;
    p?: number;
    i?: number;
    d?: number;
    vfb?: number;
    ff?: number;
  };
  controlRate?: number;
  setpointRate?: number;
  state: RustSimulationState;
  stepIndex?: number;
}): RustSimulationRequest {
  return {
    model: {
      type: 'transferFunction',
      coefficientOrder: 'ascending',
      numerator: args.plantModel.numerator,
      denominator: args.plantModel.denominator,
      delay: args.plantModel.delay ?? 0,
    },
    controller: {
      mode: args.mode === 'AUTO' ? 'auto' : 'manual',
      pid: args.pid,
      speedFeedback: args.speedFeedback,
      feedforward: args.feedforward,
      smithPredictor: args.smithPredictor,
      compensator: args.compensator,
      twoDof: args.twoDof,
      actuator: args.actuator,
      sensor: args.sensor,
      limits: args.outputLimits,
      controlRate: args.controlRate,
      setpointRate: args.setpointRate ?? 120,
    },
    state: args.state,
    input: {
      dt: args.dt,
      inputCommand: args.inputCommand,
      disturbance: args.disturbance,
      ...(args.stepIndex !== undefined ? { stepIndex: args.stepIndex } : {}),
    },
  };
}

interface StepInfo {
  at: number;
  amplitude: number;
  target: number;
}

interface MetricsState {
  maxOvershoot: number;
  avgRelativeErrorSum: number;
  avgRelativeErrorTime: number;
  steadySumY: number;
  steadySumR: number;
  steadyTime: number;
  elapsedTime: number;
  controlEnergySum: number;
  controlVariationSum: number;
  previousControlU: number;
  settlingCandidateAt: number | null;
  settlingTime: number | null;
}

interface StepState {
  base: number;
  steps: StepInfo[];
  currentIndex: number;
  currentAmplitude: number;
  currentTarget: number;
  currentStartTime: number | null;
  direction: number;
  peak: number | null;
}

export interface OdysseyExecutionOptionsV2 {
  unlockedStructures: readonly OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  seedVersion?: 1 | 2;
  sensorSeed?: number;
  arenaAssigned?: boolean;
}

function isLegacyLevelsMap(
  input: Record<ControllerId, number> | OdysseyExecutionOptionsV2,
): input is Record<ControllerId, number> {
  return !('unlockedStructures' in input);
}

function sameRunConfig(a: OdysseyRunConfig | null, b: OdysseyRunConfig): boolean {
  if (!a) return false;
  if (
    a.controlMode !== b.controlMode
    || a.controllerId !== b.controllerId
    || a.enableSpeedFeedback !== b.enableSpeedFeedback
    || a.enableFeedforward !== b.enableFeedforward
    || a.enableSmithPredictor !== b.enableSmithPredictor
    || a.difficultyScale !== b.difficultyScale
    || a.pidParams.kp !== b.pidParams.kp
    || a.pidParams.ki !== b.pidParams.ki
    || a.pidParams.kd !== b.pidParams.kd
    || a.pidParams.derivativeTau !== b.pidParams.derivativeTau
    || a.extraParams.speedFeedbackTau !== b.extraParams.speedFeedbackTau
    || a.extraParams.speedFeedbackGain !== b.extraParams.speedFeedbackGain
    || a.extraParams.feedforwardGain !== b.extraParams.feedforwardGain
    || a.extraParams.smithDelay !== b.extraParams.smithDelay
  ) {
    return false;
  }
  const ac = a.compensator;
  const bc = b.compensator;
  if (Boolean(ac) !== Boolean(bc)) return false;
  if (ac && bc) {
    if (
      ac.kind !== bc.kind
      || ac.gain !== bc.gain
      || ac.zeroFreq !== bc.zeroFreq
      || ac.poleFreq !== bc.poleFreq
      || ac.zeroFreq2 !== bc.zeroFreq2
      || ac.poleFreq2 !== bc.poleFreq2
    ) {
      return false;
    }
  }
  const at = a.twoDof;
  const bt = b.twoDof;
  if (Boolean(at) !== Boolean(bt)) return false;
  if (at && bt && (at.enabled !== bt.enabled || at.tauR !== bt.tauR)) return false;

  if (Boolean(a.outputLevels) !== Boolean(b.outputLevels)) return false;
  if (a.outputLevels && b.outputLevels) {
    for (const k of Object.keys(a.outputLevels) as ControllerId[]) {
      if (a.outputLevels[k] !== b.outputLevels[k]) return false;
    }
  }
  return true;
}

const buildStepTimeline = (reference: {
  type: string;
  base?: number;
  events: { at: number; amplitude: number }[];
}) => {
  const base = reference.base ?? VIEWPORT_HEIGHT / 2;
  if (!['step', 'sequence', 'custom'].includes(reference.type)) {
    return { base, steps: [] as StepInfo[] };
  }
  const sorted = [...reference.events].sort((a, b) => a.at - b.at);
  let cumulative = 0;
  const steps = sorted.map((event) => {
    cumulative += event.amplitude;
    return { at: event.at, amplitude: event.amplitude, target: base + cumulative };
  });
  return { base, steps };
};

const finalizeStepOvershoot = (metrics: MetricsState, step: StepState) => {
  const amplitude = Math.abs(step.currentAmplitude);
  if (!amplitude || step.peak === null) return;

  let overshootRatio = 0;
  if (step.direction > 0) {
    overshootRatio = (step.peak - step.currentTarget) / amplitude;
  } else if (step.direction < 0) {
    overshootRatio = (step.currentTarget - step.peak) / amplitude;
  }
  if (overshootRatio > 0) {
    metrics.maxOvershoot = Math.max(metrics.maxOvershoot, overshootRatio * 100);
  }
};

const updateSettling = (metrics: MetricsState, step: StepState, error: number) => {
  const amplitude = Math.abs(step.currentAmplitude);
  if (!amplitude || step.currentStartTime === null) return;

  const tolerance = Math.max(4, amplitude * 0.05);
  if (error <= tolerance) {
    metrics.settlingCandidateAt ??= metrics.elapsedTime;
    if (metrics.elapsedTime - metrics.settlingCandidateAt >= SETTLING_DWELL_SECONDS) {
      metrics.settlingTime = Math.max(0, metrics.settlingCandidateAt - step.currentStartTime);
    }
    return;
  }

  metrics.settlingCandidateAt = null;
  metrics.settlingTime = null;
};

const readSettlingTime = (metrics: MetricsState, step: StepState) => {
  if (metrics.settlingTime !== null) return metrics.settlingTime;
  if (step.currentStartTime !== null) {
    return Math.max(0, metrics.elapsedTime - step.currentStartTime);
  }
  return metrics.elapsedTime;
};

/** Odyssey progression and metrics; supplied Rust executor owns all physics. */
export class OdysseyExecution {
  readonly tierConfig: RuntimeLevelTierConfig;
  readonly levelConfig;
  readonly plantModel;
  readonly telemetry = new TelemetryHistory();
  readonly hardwareSpecs: HardwareSpecs | null;
  readonly isV2: boolean;

  state = createInitialRustSimulationState(VIEWPORT_HEIGHT / 2);
  scrollX = 0;
  autoOffset = 0;
  displayR = VIEWPORT_HEIGHT / 2;
  terminal: 'VICTORY' | 'GAME_OVER' | null = null;
  segments: LevelSegment[] = [];
  trace: OdysseyInputTrace;
  lastSample: RustSimulationResult['sample'] | null = null;
  collisionDiagnosis: CollisionDiagnosisResult | null = null;

  private readonly legacyLevels: Record<ControllerId, number> | null;
  private readonly v2Options: OdysseyExecutionOptionsV2 | null;
  private readonly disturbanceTau: number;
  private lastCommand: number | null = null;
  private lastConfig: OdysseyRunConfig | null = null;
  private traceOverflow = false;
  private levelGenerator = new LevelGenerator();
  private difficultyScale: number | null = null;
  private disturbance = 0;
  private lastControlMode: OdysseyRunConfig['controlMode'] | null = null;
  private saturatedSteps = 0;
  private metrics: MetricsState = {
    maxOvershoot: 0,
    avgRelativeErrorSum: 0,
    avgRelativeErrorTime: 0,
    steadySumY: 0,
    steadySumR: 0,
    steadyTime: 0,
    elapsedTime: 0,
    controlEnergySum: 0,
    controlVariationSum: 0,
    previousControlU: 0,
    settlingCandidateAt: null,
    settlingTime: null,
  };
  private step: StepState;

  constructor(
    levelId: string,
    tier: LevelTier,
    levelsOrOptions: Record<ControllerId, number> | OdysseyExecutionOptionsV2,
  ) {
    this.levelConfig = getLevelConfigById(levelId);
    const rawTier = getTierConfig(levelId, tier);

    let resolvedSeedVersion: 1 | 2;
    if (isLegacyLevelsMap(levelsOrOptions)) {
      this.isV2 = false;
      this.legacyLevels = levelsOrOptions;
      this.v2Options = null;
      this.hardwareSpecs = null;
      resolvedSeedVersion = 1;
      this.tierConfig = buildRuntimeTierConfig(rawTier, levelId, 1);
      this.trace = { version: 1, totalSteps: 0, seedVersion: 1, changes: [] };
    } else {
      this.isV2 = true;
      this.legacyLevels = null;
      this.v2Options = levelsOrOptions;
      resolvedSeedVersion = levelsOrOptions.seedVersion ?? 2;
      this.tierConfig = buildRuntimeTierConfig(rawTier, levelId, resolvedSeedVersion);
      const effectiveHw = levelsOrOptions.arenaAssigned
        ? ARENA_STANDARD_HARDWARE_LEVELS
        : normalizeHardwareLevels(levelsOrOptions.hardwareLevels);
      this.hardwareSpecs = getHardwareSpecs(
        effectiveHw,
        this.tierConfig.restriction,
        tier,
        levelsOrOptions.sensorSeed ?? (this.tierConfig.reference.seed ?? 20261228),
      );
      this.trace = { version: 2, totalSteps: 0, seedVersion: resolvedSeedVersion, changes: [] };
    }

    const versionedPlant = getLevelModelForSeedVersion(levelId, resolvedSeedVersion);
    this.disturbanceTau = versionedPlant.disturbanceTau;
    this.plantModel = getTransferFunctionModel(versionedPlant.model);
    const { base, steps } = buildStepTimeline(this.tierConfig.reference);
    this.step = {
      base,
      steps,
      currentIndex: -1,
      currentAmplitude: 0,
      currentTarget: base,
      currentStartTime: null,
      direction: 0,
      peak: null,
    };
  }

  getLockedDifficultyScale(): number | null {
    return this.difficultyScale;
  }

  prepareTerrain(difficultyScale: number, extraRenderLookahead = 0) {
    if (this.difficultyScale !== null && Math.abs(this.difficultyScale - difficultyScale) > 1e-9) {
      throw new Error('difficultyScale 不可在运行途中变更。');
    }
    if (this.difficultyScale === null) {
      this.levelGenerator.reset();
      this.segments = [];
      this.difficultyScale = difficultyScale;
    }
    const lookaheadWidth = Math.max(VIEWPORT_WIDTH, VIEWPORT_WIDTH + Math.max(0, extraRenderLookahead));
    this.segments.push(
      ...this.levelGenerator.generateSegments(
        this.scrollX + lookaheadWidth,
        this.tierConfig.distance,
        this.tierConfig.reference,
        {
          ...this.tierConfig.envelope,
          margin: Math.max(20, this.tierConfig.envelope.margin * difficultyScale),
        },
        this.tierConfig.disturbance,
      ),
    );
    this.segments = this.segments.filter((segment) => segment.x + SEGMENT_WIDTH > this.scrollX - 100);
  }

  advance(
    config: OdysseyRunConfig,
    command: number,
    execute: (request: RustSimulationRequest) => RustSimulationResult,
  ): boolean {
    if (this.terminal) return false;

    if (this.difficultyScale !== null && Math.abs(this.difficultyScale - config.difficultyScale) > 1e-9) {
      throw new Error('difficultyScale 不可在运行途中变更。');
    }

    const effectiveConfig = this.isV2 && this.v2Options
      ? sanitizeUnusedParams(config, {
          allowedBaseControllers: getEffectiveTuningBounds(
            this.v2Options.unlockedStructures,
            this.hardwareSpecs?.effectiveLevels ?? ARENA_STANDARD_HARDWARE_LEVELS,
            this.tierConfig.restriction,
          ).allowedBaseControllers,
          bannedStructures: this.tierConfig.restriction?.bannedStructures,
        })
      : config;

    if (this.lastCommand !== command || !sameRunConfig(this.lastConfig, effectiveConfig)) {
      if (this.trace.changes.length < MAX_INPUT_CHANGES) {
        this.trace.changes.push({
          step: this.trace.totalSteps,
          command,
          config: structuredClone(effectiveConfig),
        });
      } else {
        this.traceOverflow = true;
      }
      this.lastCommand = command;
      this.lastConfig = structuredClone(effectiveConfig);
    }

    const stepIndex = this.trace.totalSteps;
    this.trace.totalSteps += 1;

    if (this.lastControlMode !== effectiveConfig.controlMode) {
      this.autoOffset = 0;
      this.lastControlMode = effectiveConfig.controlMode;
    }

    const dt = ODYSSEY_DT;
    this.scrollX += 150 * dt;
    const worldX = this.scrollX + SHIP_X_OFFSET;
    const referenceY = computeReferenceY(this.tierConfig.reference, worldX);
    const raw = this.tierConfig.disturbance.type === 'output-step'
      ? this.tierConfig.disturbance.events.reduce(
          (sum, event) =>
            worldX >= event.at && worldX <= event.at + (event.duration ?? 160)
              ? sum + event.amplitude
              : sum,
          0,
        )
      : 0;
    const tau = Math.max(this.disturbanceTau, 0.2);
    this.disturbance += (raw - this.disturbance) * Math.min(dt / (tau + dt), 1);

    if (effectiveConfig.controlMode === 'AUTO') {
      this.autoOffset = clampValue(this.autoOffset + command * 120 * dt, -160, 160);
      this.state.r = clampValue(referenceY + this.autoOffset, 0, VIEWPORT_HEIGHT);
    }

    const hasI = effectiveConfig.controllerId === 'PI' || effectiveConfig.controllerId === 'PID';
    const hasD = effectiveConfig.controllerId === 'PD' || effectiveConfig.controllerId === 'PID';
    const auto = effectiveConfig.controlMode === 'AUTO';

    let stepResult: RustSimulationResult;
    if (this.isV2 && this.hardwareSpecs) {
      stepResult = execute(
        buildRustSimulationRequest({
          dt,
          inputCommand: auto ? 0 : command,
          disturbance: this.disturbance,
          state: this.state,
          plantModel: this.plantModel,
          mode: effectiveConfig.controlMode,
          pid: {
            kp: effectiveConfig.pidParams.kp,
            ki: hasI ? effectiveConfig.pidParams.ki : 0,
            kd: hasD ? effectiveConfig.pidParams.kd : 0,
            derivativeTau: effectiveConfig.pidParams.derivativeTau ?? 0.05,
            antiWindup: this.hardwareSpecs.antiWindup,
          },
          speedFeedback: {
            enabled: effectiveConfig.enableSpeedFeedback,
            tau: effectiveConfig.extraParams.speedFeedbackTau,
            gain: effectiveConfig.extraParams.speedFeedbackGain ?? 1.0,
          },
          feedforward: {
            enabled: effectiveConfig.enableFeedforward,
            gain: effectiveConfig.extraParams.feedforwardGain,
            base: VIEWPORT_HEIGHT / 2,
          },
          smithPredictor: {
            enabled: effectiveConfig.enableSmithPredictor,
            delay: effectiveConfig.extraParams.smithDelay,
          },
          compensator: effectiveConfig.compensator,
          twoDof: effectiveConfig.twoDof,
          actuator: this.hardwareSpecs.actuator,
          sensor: this.hardwareSpecs.sensor,
          stepIndex,
        }),
      );
    } else {
      const outputLevels = effectiveConfig.outputLevels ?? this.legacyLevels!;
      stepResult = execute(
        buildRustSimulationRequest({
          dt,
          inputCommand: auto ? 0 : command,
          disturbance: this.disturbance,
          state: this.state,
          plantModel: this.plantModel,
          mode: effectiveConfig.controlMode,
          pid: {
            kp: effectiveConfig.pidParams.kp,
            ki: hasI ? effectiveConfig.pidParams.ki : 0,
            kd: hasD ? effectiveConfig.pidParams.kd : 0,
          },
          speedFeedback: {
            enabled: effectiveConfig.enableSpeedFeedback,
            tau: effectiveConfig.extraParams.speedFeedbackTau,
          },
          feedforward: {
            enabled: effectiveConfig.enableFeedforward,
            gain: effectiveConfig.extraParams.feedforwardGain,
            base: VIEWPORT_HEIGHT / 2,
          },
          smithPredictor: {
            enabled: effectiveConfig.enableSmithPredictor,
            delay: effectiveConfig.extraParams.smithDelay,
          },
          outputLimits: {
            manual: Math.max(1, outputLevels.P ?? 1),
            p: auto ? Math.max(1, outputLevels.P ?? 1) : 0,
            i: auto && hasI ? Math.max(0, outputLevels.PI ?? 0) : 0,
            d: auto && hasD ? Math.max(0, outputLevels.PD ?? 0) : 0,
            vfb: auto && effectiveConfig.enableSpeedFeedback ? Math.max(0, outputLevels.VFB ?? 0) : 0,
            ff: auto && effectiveConfig.enableFeedforward ? Math.max(0, outputLevels.FF ?? 0) : 0,
          },
        }),
      );
    }

    this.lastSample = stepResult.sample;
    this.state = stepResult.state;
    // Match playable viewport clamp before next Rust step and collision test.
    this.state.y = clampValue(this.state.y, 0, VIEWPORT_HEIGHT);

    if (stepResult.sample.actuatorSaturated) {
      this.saturatedSteps += 1;
    }

    const metrics = this.metrics;
    const step = this.step;
    metrics.elapsedTime += dt;
    metrics.controlEnergySum += this.state.u * this.state.u * dt;
    metrics.controlVariationSum += Math.abs(this.state.u - metrics.previousControlU);
    metrics.previousControlU = this.state.u;

    while (
      step.currentIndex + 1 < step.steps.length
      && worldX >= step.steps[step.currentIndex + 1].at
    ) {
      finalizeStepOvershoot(metrics, step);
      const current = step.steps[++step.currentIndex];
      step.currentAmplitude = current.amplitude;
      step.currentTarget = current.target;
      step.currentStartTime = metrics.elapsedTime;
      step.direction = Math.sign(current.amplitude);
      step.peak = this.state.y;
      metrics.settlingCandidateAt = null;
      metrics.settlingTime = null;
    }
    if (step.currentAmplitude !== 0 && step.peak !== null) {
      step.peak = step.direction > 0
        ? Math.max(step.peak, this.state.y)
        : Math.min(step.peak, this.state.y);
    }

    const error = Math.abs(this.state.y - referenceY);
    const amplitude = Math.abs(step.currentAmplitude) || Math.abs(referenceY - step.base);
    if (amplitude > 0.001) {
      metrics.avgRelativeErrorSum += (error / amplitude) * dt;
      metrics.avgRelativeErrorTime += dt;
    }
    updateSettling(metrics, step, error);
    if (worldX >= this.tierConfig.distance - 500) {
      metrics.steadySumY += this.state.y * dt;
      metrics.steadySumR += referenceY * dt;
      metrics.steadyTime += dt;
    }

    this.prepareTerrain(effectiveConfig.difficultyScale);
    const segment = this.segments.find(
      (item) => item.x <= worldX && item.x + SEGMENT_WIDTH > worldX,
    );
    this.displayR = auto ? this.state.r : segment?.gapCenter ?? VIEWPORT_HEIGHT / 2;

    this.telemetry.append({
      r: referenceY,
      filteredR: stepResult.sample.filteredReference,
      y: stepResult.sample.output,
      rawY: this.state.y,
      u: this.state.u,
      distance: worldX,
      time: metrics.elapsedTime,
      error,
      actuatorSaturated: stepResult.sample.actuatorSaturated,
      stepStartTime: step.currentStartTime,
      stepTarget: step.currentTarget,
      stepDirection: step.direction,
      terms: stepResult.sample.controllerTerms,
    });

    if (!segment || this.state.y - 8 < segment.topY || this.state.y + 8 > segment.bottomY) {
      this.terminal = 'GAME_OVER';
      this.collisionDiagnosis = diagnoseCollision({
        levelId: this.levelConfig.id,
        plantLabel: this.levelConfig.plantLabel,
        worldX,
        shipY: this.state.y,
        shipV: this.state.v,
        referenceY,
        segment: segment ?? null,
        referenceConfig: this.tierConfig.reference,
        disturbanceConfig: this.tierConfig.disturbance,
        config: effectiveConfig,
        actuatorSaturationRatio: this.saturatedSteps / Math.max(1, this.trace.totalSteps),
      });
    } else if (worldX >= this.tierConfig.distance) {
      this.terminal = 'VICTORY';
    }

    if (this.terminal) {
      finalizeStepOvershoot(metrics, step);
    }
    return this.terminal === null;
  }

  getInputTrace(): OdysseyInputTrace | null {
    return this.traceOverflow ? null : this.trace;
  }

  getMetrics(): OdysseyMetrics {
    const m = this.metrics;
    const avgR = m.steadyTime > 0 ? m.steadySumR / m.steadyTime : 0;
    const avgY = m.steadyTime > 0 ? m.steadySumY / m.steadyTime : 0;
    const time = Math.max(m.elapsedTime, 1);
    return {
      maxOvershoot: m.maxOvershoot,
      avgRelativeError:
        m.avgRelativeErrorTime > 0 ? (m.avgRelativeErrorSum / m.avgRelativeErrorTime) * 100 : 0,
      steadyError:
        m.steadyTime > 0 && Math.abs(avgR) > 0.001
          ? (Math.abs(avgY - avgR) / Math.abs(avgR)) * 100
          : 0,
      settlingTime: readSettlingTime(m, this.step),
      controlEnergy: m.controlEnergySum / time,
      controlSmoothness: m.controlVariationSum / time,
    };
  }
}
