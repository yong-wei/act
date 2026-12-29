import type { TransferFunctionModel } from '@/lib/simulation';

export type LevelTier = 'bronze' | 'silver' | 'gold';
export type BaseControllerId = 'P' | 'PI' | 'PD' | 'PID';
export type ModuleControllerId = 'VFB' | 'FF' | 'SMITH';
export type ControllerId = BaseControllerId | ModuleControllerId;
export type CompensatorKind = 'none' | 'lead' | 'lag' | 'lead_lag';
export type OdysseyStructureId = ControllerId | 'LEAD' | 'LAG' | 'LEAD_LAG' | 'TWO_DOF';
export type HardwareDimension = 'actuator' | 'sensor' | 'avionics';
export type ControlHardwareLevels = Record<HardwareDimension, number>;

export type SignalType = 'step' | 'sequence' | 'ramp' | 'accel' | 'custom';
export type DisturbanceType = 'none' | 'output-step';

export const ODYSSEY_DT = 1 / 60;
export const MAX_INPUT_CHANGES = 4096;
export const CONTROL_BASE_CONTROLLERS: readonly BaseControllerId[] = ['P', 'PI', 'PD', 'PID'];
export const CONTROL_MODULES: readonly ModuleControllerId[] = ['VFB', 'FF', 'SMITH'];
export const HARDWARE_DIMENSIONS: readonly HardwareDimension[] = ['actuator', 'sensor', 'avionics'];

export interface SignalEvent {
  at: number;
  amplitude: number;
}

export interface ReferenceSequenceRandomConfig {
  count: number;
  minAt: number;
  maxAt: number;
  minGap?: number;
  minAmplitude: number;
  maxAmplitude: number;
}

export interface ReferenceSignalConfig {
  type: SignalType;
  base?: number;
  events: SignalEvent[];
  random?: ReferenceSequenceRandomConfig;
  seed?: number;
  rampRate?: number;
  accelRate?: number;
  startSafeDistance?: number;
}

export interface DisturbanceEvent {
  at: number;
  amplitude: number;
  duration?: number;
}

export interface DisturbanceConfig {
  type: DisturbanceType;
  events: DisturbanceEvent[];
  visual?: {
    style: 'turbulence' | 'dark-current';
    direction?: 'up' | 'down';
    intensity?: 'low' | 'mid' | 'high';
  };
}

export interface EnvelopeConfig {
  margin: number;
  stepHoldPx?: number;
  stepRampPx?: number;
  undershootPocketPx?: number;
}

export interface ShipState {
  y: number;
  v: number;
  u: number;
  r: number;
}

export interface RustSimulationState extends ShipState {
  time: number;
  baseOffset: number;
  baseY: number;
  lastBaseY: number;
  plantState: number[];
  delayBuffer: number[];
  integral: number;
  prevError: number;
  speedFeedbackState: number;
  predictorNoDelayState: number[];
  predictorDelayState: number[];
  predictorDelayBuffer: number[];
  predictorNoDelayY: number;
  predictorDelayY: number;
  prevFeedbackY: number | null;
  derivativeState: number;
  lastMode: 'manual' | 'auto' | null;
  compensatorState?: number[];
  setpointFilterState?: number;
  stepIndex?: number;
  saturated?: boolean;
  lastAppliedU?: number;
}

export interface CompensatorConfig {
  kind: CompensatorKind;
  gain: number;
  zeroFreq: number;
  poleFreq: number;
  zeroFreq2?: number;
  poleFreq2?: number;
}

export interface TwoDofConfig {
  enabled: boolean;
  tauR: number;
}

export interface ActuatorConfig {
  maxOutput: number;
  maxRate: number;
}

export interface SensorConfig {
  noiseSigma: number;
  quantizationStep: number;
  seed: number;
}

export interface RustControllerLimits {
  manual?: number;
  p?: number;
  i?: number;
  d?: number;
  vfb?: number;
  ff?: number;
}

export interface ControlParams {
  plantModel: TransferFunctionModel;
  controlRate?: number;
  mode: 'MANUAL' | 'AUTO';
  pid: {
    kp: number;
    ki: number;
    kd: number;
    derivativeTau?: number;
    antiWindup?: boolean;
  };
  speedFeedback?: {
    enabled: boolean;
    tau: number;
    gain?: number;
  };
  feedforward?: {
    enabled: boolean;
    gain: number;
    base?: number;
  };
  smithPredictor?: {
    enabled: boolean;
    delay: number;
  };
  compensator?: CompensatorConfig;
  twoDof?: TwoDofConfig;
  actuator?: ActuatorConfig;
  sensor?: SensorConfig;
  outputLimits?: RustControllerLimits;
  setpointRate?: number;
}

export interface BuildRustSimulationRequestArgs extends ControlParams {
  dt: number;
  inputCommand: number;
  disturbance: number;
  state: RustSimulationState;
  stepIndex?: number;
}

export interface RustSimulationRequest {
  model: {
    type: 'transferFunction';
    coefficientOrder: 'ascending';
    numerator: number[];
    denominator: number[];
    delay: number;
  };
  controller: {
    mode: 'manual' | 'auto';
    pid: ControlParams['pid'];
    speedFeedback?: ControlParams['speedFeedback'];
    feedforward?: ControlParams['feedforward'];
    smithPredictor?: ControlParams['smithPredictor'];
    compensator?: CompensatorConfig;
    twoDof?: TwoDofConfig;
    actuator?: ActuatorConfig;
    sensor?: SensorConfig;
    limits?: RustControllerLimits;
    controlRate?: number;
    setpointRate?: number;
  };
  state: RustSimulationState;
  input: {
    dt: number;
    inputCommand: number;
    disturbance: number;
    stepIndex?: number;
  };
}

export interface RustSimulationResult {
  state: RustSimulationState;
  sample: {
    time: number;
    reference: number;
    output: number;
    plantOutput: number;
    control: number;
    error: number;
    controllerTerms: {
      p: number;
      i: number;
      d: number;
      vfb: number;
      ff: number;
      compensator?: number;
    };
    smith: {
      enabled: boolean;
      feedbackOutput: number;
      noDelayOutput: number;
      delayOutput: number;
    };
    actuatorSaturated?: boolean;
    rawOutput?: number;
    filteredReference?: number;
  };
}

export interface OdysseyRunConfig {
  controlMode: 'MANUAL' | 'AUTO';
  controllerId: BaseControllerId;
  pidParams: {
    kp: number;
    ki: number;
    kd: number;
    derivativeTau?: number;
  };
  extraParams: {
    speedFeedbackTau: number;
    speedFeedbackGain?: number;
    feedforwardGain: number;
    smithDelay: number;
  };
  enableSpeedFeedback: boolean;
  enableFeedforward: boolean;
  enableSmithPredictor: boolean;
  difficultyScale: number;
  outputLevels?: Record<ControllerId, number>;
  compensator?: CompensatorConfig;
  twoDof?: TwoDofConfig;
  hardwareLevels?: ControlHardwareLevels;
  seedVersion?: 1 | 2;
}

export interface OdysseyInputChange {
  step: number;
  command: number;
  config: OdysseyRunConfig;
}

export interface OdysseyInputTrace {
  version: 1 | 2;
  totalSteps: number;
  seedVersion?: 1 | 2;
  initialInput?: OdysseyRunConfig;
  changes: OdysseyInputChange[];
}

export interface OdysseyMetrics {
  maxOvershoot: number;
  avgRelativeError: number;
  steadyError: number;
  settlingTime: number;
  controlEnergy: number;
  controlSmoothness: number;
}

export interface OdysseyBatchReplayRequest {
  model: {
    type: 'transferFunction';
    coefficientOrder: 'ascending';
    numerator: number[];
    denominator: number[];
    delay: number;
  };
  disturbanceTau: number;
  tierConfig: {
    tier: LevelTier;
    distance: number;
    reference: ReferenceSignalConfig;
    disturbance: DisturbanceConfig;
    envelope: EnvelopeConfig;
    seedVersion: 1 | 2;
  };
  difficultyScale: number;
  hardwareSpecs?: {
    actuator?: ActuatorConfig;
    sensor?: SensorConfig;
    avionicsSlots?: number;
  };
  sensor?: SensorConfig;
  actuator?: ActuatorConfig;
  dt: number;
  trace: {
    version: 1 | 2;
    totalSteps: number;
    initialInput?: OdysseyRunConfig;
    changes: OdysseyInputChange[];
  };
}

export interface OdysseyBatchReplayResult {
  terminal: 'VICTORY' | 'GAME_OVER';
  totalSteps: number;
  metrics: OdysseyMetrics;
  telemetrySampleCount: number;
  finalState: RustSimulationState;
}
