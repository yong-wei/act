import { assertFiniteTree, ControlEngineFailure, mapFailure } from './envelope';
import { CONTROL_ENGINE_BUILD_HASH as SIMULATION_BUILD_HASH } from './simulation-identity.generated';
import { loadBrowserVesselPackBundle } from './vessel-pack-browser';
import {
  createBrowserVesselSessionBinding,
  ensureBrowserControlEngine,
  loadVesselWaveAssets,
  type VesselSessionAssets,
} from './wasm-browser';
export type { VesselSessionAssets, VesselWaveAssets } from './wasm-browser';

export interface VesselSensorInstallations {
  gnss_body_m: [number, number, number];
  imu_body_m: [number, number, number];
  speed_log_body_m: [number, number, number];
  wind_body_m: [number, number, number];
  cg_waterline_height_m: number;
}

export interface VesselSessionConfiguration {
  vessel?: string;
  parameterVersion?: string;
  loadingRatio?: number;
  berth?: { stopLineNorthM: number; initialBowDistanceM: number };
  containerVoyage?: { segmentSpeedsMps: [number, number, number, number] };
  cruise?: { statisticsStartS:number;statisticsEndS:number;finFailureTimeS:number|null;failedFinIndex:number|null };
  ice?: { thicknessM:number;flexuralStrengthPa:number;frictionCoefficient:number;contactSegments:64|128 };
  dredger?: { soil: 'sand' | 'clay'; initialDepthM?: number | null; initialSpudDown: boolean;
    initialCablesAttached: boolean; cableBreakTimeS?: number | null; brokenCableIndex: 0 | 1 };
  regularWaveHeightM?: number;
  waveFrequencyBins?: 16 | 32 | 128;
  waveTableProfile?: 'teaching-v1';
  courseEvidence?: { rollWarningDeg: number };
  seed?: number;
  noiseLevel?: 'N0' | 'N1' | 'N2';
  environment?: 'P0' | 'W1' | 'W2' | 'C1' | 'C2' | 'V1' | 'V2' | 'V3' | 'E1' | 'E2';
  environmentOverrides?: { windSpeedMps?: number; windFromDeg?: number; gustSigmaMps?: number;
    currentSpeedMps?: number; currentToDeg?: number;
    wave?: { hs_m: number; tp_s: number; direction_to_deg: number; water_depth_m: number } };
  environmentSwitches?: { wind_force_enabled: boolean; wave_enabled: boolean; current_enabled: boolean };
  secondOrderEnabled?: boolean;
  meanWaveResistanceModel?: 'container_reflection_teaching_v1';
  propulsionPowerBudgetW?: number;
  waterDepthM?: number;
  initialWaterSpeedMps?: number;
  initialRollDeg?: number;
  initialHeadingDeg?: number;
  initialPositionNed?: [number, number, number];
  headingBiasFault?: boolean;
  gnssOutageFault?: boolean;
  driveCutFault?: boolean;
  azimuthJamFault?: boolean;
  sensorInstallations?: VesselSensorInstallations;
}

export interface VesselShaftCommand {
  speed_reference_rad_s: number;
  motor_torque_override_nm: number | null;
  azimuth_rad: number;
  drive_cut: boolean;
  azimuth_jammed: boolean;
  engine_running?: boolean;
}

export interface VesselSurfaceCommand {
  angle_rad: number;
  jammed: boolean;
  enabled: boolean;
}

export interface VesselActuatorCommands {
  shafts: VesselShaftCommand[];
  surfaces: VesselSurfaceCommand[];
}

export interface VesselSessionInput {
  controlMode: 'manual' | 'p' | 'pd' | 'pid';
  pid: { kp: number; ki: number; kd: number };
  targetHeadingDeg: number;
  feedback: 'measurement' | 'estimate';
  actuators: VesselActuatorCommands;
  derivativeFilterTauS?: number;
  headingIntegralTracking?: { enabled: boolean; timeS: number };
  longitudinal?: VesselSpeedPiInput;
  berthPlan?: { brakingDistanceM: number; nodes: Array<{ distanceM: number; speedMps: number }>;
    headingNodes?: Array<{timeS: number; headingDeg: number}> };
  containerSpeed?: VesselContainerSpeedInput;
  cruiseFins?: VesselCruiseFinInput;
  semisubDp?: VesselSemisubDpInput;
  iceHeadingSchedule?: {iceGains:{kp:number;ki:number;kd:number};declaredThicknessM:number};
  dredger?: VesselDredgerInput;
}

export type VesselDredgerMode = 'transit' | 'prepare' | 'spud_hold' | 'cut_swing' | 'pause_cut' | 'recover' | 'exit';
export interface VesselDredgerCommands {
  spudDown: boolean;
  cablesAttached: boolean;
  winchSpeedMps: [number, number];
  depthReferenceM: number;
  ladderAngleReferenceDeg?: number | null;
  cutterRpm: number;
  carriageSpeedMps: number;
}
export interface VesselDredgerInput {
  requestedMode: VesselDredgerMode;
  commands: VesselDredgerCommands;
  automaticSwing: boolean;
  localModel: VesselSpeedPiInput['localModel']['structure'] | {kind: 'nomoto1'; k: number; t_s: number}
    | {kind: 'nomoto2'; k: number; t1_s: number; t2_s: number} | null;
  referenceMps: number;
  halfAngleDeg: number;
  reversalRampS: number;
  kpMultiplier: number;
  tiMultiplier: number;
  entrySpeedMps: number;
  entryHoldS: number;
  safetyFraction: number;
  integralPolicy: 'track' | 'freeze' | 'reset';
  depthFilterTauS: number;
  swayFilterTauS: number;
}
export interface VesselDredgerObservation {
  depthM: number;
  depthRateMps: number;
  cutterEastM: number;
  cutterSwaySpeedMps: number;
  ladderAngleDeg: number;
  ladderRateDegS: number;
  cutterRpm: number;
  cutterTorqueNm: number;
  cutterPowerW: number;
  cuttingPowerW: number;
  cableTensionN: [number, number];
  cableLengthM: [number, number];
  winchSpeedMps: [number, number];
  winchPowerW: [number, number];
  spudContactFraction: number;
  spudReactionN: number;
  spudVerticalTravelM: number;
  carriageM: number;
  hydraulicForceN: number;
  productionM3: number;
  productionRateM3S: number;
  cuttingWorkJ: number;
  positiveWinchWorkJ: number;
  positiveCutterWorkJ: number;
  soilDomainExceeded: boolean;
}
export interface VesselDredgerSample {
  signal: 'Depth' | 'SwaySpeed' | 'LadderAngle' | 'CutterRpm' | 'SpudForce' | 'SpudContact' | 'SpudTravel'
    | {CableTension: number} | {WinchSpeed: number} | {CableLength: number};
  measurement: VesselObservedSample['measurement'];
}
export interface VesselDredgerControlSample {
  observation: VesselDredgerObservation;
  commands: VesselDredgerCommands;
  samples: VesselDredgerSample[];
  mode: VesselDredgerMode;
  referenceMps: number;
  integralMps: number;
  integralFrozen: boolean;
  feedbackAvailable: boolean;
  cableBroken: [boolean, boolean];
  modeEventCount: number;
  chatterEventCount: number;
  reversalCount: number;
}

export interface VesselSemisubDpInput {
  targetPositionM: [number, number];
  targetHeadingDeg: number;
  bandwidthRadS: 0.015 | 0.025 | 0.04;
  integralEnabled: boolean;
  integralTimeS: 100 | 200 | 400;
  feedback: 'raw' | 'low_frequency';
  lowFrequencyCutoffHz: 0.02 | 0.04 | 0.08;
  decoupling: boolean;
  studentModel: { a: number[]; b: number[] } | null;
  windFeedforward: boolean;
  allocation: 'pseudoinverse' | 'sequential_convex';
  axisWeights: [number, number, number];
  energyWeight: number;
  reallocate: boolean;
  navigationLossStrategy: 'predict' | 'freeze_integral' | 'safe_exit';
}

export interface VesselDpDiagnostics {
  ticks: number;
  integralEarth: [number, number, number];
  requestedBody: [number, number, number];
  actualEstimatedBody: [number, number, number];
  positionErrorBody: [number, number, number];
  feedbackPositionHeading: [number, number, number];
  feedbackBodyVelocity: [number, number, number];
  targetPositionM: [number, number];
  targetHeadingDeg: number;
  measuredWindFeedforwardBody: [number, number, number];
  navigationGood: boolean;
  missingNavigationS: number;
  integralFrozen: boolean;
  safeExit: boolean;
  kp: [number, number, number];
  kd: [number, number, number];
  ki: [number, number, number];
  estimatedRollRad: number;
  estimatedPitchRad: number;
  allocation: {
    requestedBody: [number, number, number];
    allocatedBody: [number, number, number];
    residualBody: [number, number, number];
    normalizedResidual: number;
    forcesBodyN: Array<[number, number]>;
    predictedPowerW: number;
    iterations: number;
    feasible: boolean;
    turningWithoutThrust: boolean[];
    commands: VesselActuatorCommands;
  } | null;
}

export interface VesselCruiseFinInput {
  enabled:boolean;
  model:{inertiaKgM2:number;dampingNmSRad:number;stiffnessNmRad:number};
  dampingRatio:number;
  stiffnessFraction:number;
  lowPassCutoffHz:number;
  notch:{centerHz:number;bandwidthHz:number}|null;
}

export interface VesselCruiseComfort {
  sampleCadenceS:number;
  statisticsWindowS:[number,number];
  physicsSamples:number;
  durationS:number;
  rollRmsDeg:number|null;
  rollPeakDeg:number;
  rollRateRmsDegS:number|null;
  rollRatePeakDegS:number;
  positivePropulsionWorkJ:number;
  finServoElectricWorkJ:number;
  comfortInterpretation:'teaching_proxy_unweighted';
  passengers:Array<{
    positionBodyM:[number,number,number];
    accelerationBodyMps2:[number,number,number];
    specificForceBodyMps2:[number,number,number];
    accelerationNedMps2:[number,number,number];
    horizontalAccelerationRmsMps2:number|null;
    horizontalAccelerationPeakMps2:number;
    accelerationRmsMps2:number|null;
    accelerationPeakMps2:number;
    jerkRmsMps3:number|null;
  }>;
}

export interface VesselScheduledSpeedModel {
  loadingRatio: number;
  operatingModel: VesselSpeedPiInput['localModel'];
}

export interface VesselContainerSpeedInput {
  models: [VesselScheduledSpeedModel, VesselScheduledSpeedModel, VesselScheduledSpeedModel];
  referenceMps: number;
  fixedModelIndex: number;
  schedulingEnabled: boolean;
  bumpless: boolean;
  kpMultiplier: number;
  tiMultiplier: number;
  antiWindup: boolean;
  filterTauS: 0.2 | 1 | 3;
  feedback: 'water' | 'ground';
  losLookaheadM: number | null;
}

export interface VesselSpeedPiInput {
  localModel: {
    structure: { kind: 'fopdt'; k: number; t_s: number; delay_s: number };
    speedMps: number;
    shaftReferenceRpm: number;
  };
  referenceMps: number;
  kpMultiplier: number;
  tiMultiplier: number;
  antiWindup: boolean;
  smithEnabled: boolean;
  filterTauS: number;
  additionalCommandDelayS: 0 | 5;
}

export interface VesselSpeedControlDiagnostics {
  referenceMps?: number;
  ticks: number;
  gains: { kpRpmPerMps: number; tiS: number; lambdaS: number; trackingTimeS: number };
  filteredMeasurementMps: number | null;
  feedbackMps: number | null;
  modelWithoutDelayDeltaMps: number;
  modelWithDelayDeltaMps: number;
  errorMps: number;
  integralRpm: number;
  integralRateRpmPerS: number;
  unsaturatedRpm: number;
  requestedRpm: number;
  appliedRpm: number;
  feedbackAvailable: boolean;
  integralFrozen: boolean;
}

export interface VesselActuatorState {
  propeller_shaft_speed_rad_s: number[];
  control_surface_angles_rad: number[];
  azimuth_angles_rad: number[];
  motor_torques_nm: number[];
  motor_torque_demand_nm: number[];
  shaft_reference_speed_rad_s: number[];
  positive_motor_work_j: number[];
  motor_work_j: number[];
  propeller_work_j: number[];
  shaft_friction_work_j: number[];
  control_surface_work_j: number[];
  fuel?: VesselFuelState;
}

export interface VesselFuelState {
  fuel_kg: number;
  positive_propeller_work_j: number;
  negative_propeller_work_j: number;
  engine_work_j: number;
}

export interface VesselTruthState {
  position_ned: [number, number, number];
  quaternion: [number, number, number, number];
  body_velocity: [number, number, number, number, number, number];
  radiation_states: number[];
  actuator_states: VesselActuatorState;
  specialist_states: number[];
}

export type VesselSensorSignal =
  | 'Heading' | 'YawRate' | 'North' | 'East' | 'SpeedLog' | 'RollRate' | 'PitchRate'
  | 'SpecificForceX' | 'SpecificForceY' | 'SpecificForceZ' | 'WindSpeed' | 'WindDirection'
  | { SurfaceEncoder: number } | { AzimuthEncoder: number } | { ShaftSpeed: number };

export interface VesselObservedSample {
  signal: VesselSensorSignal;
  measurement: {
    t_sample_s: number;
    t_arrive_s: number;
    value: number | null;
    quality: 'Good' | 'Missing' | 'Undefined';
  };
}

export interface VesselSessionFrame {
  dredgerFineMetrics?: {samples: number; durationS: number; hardViolationDurationS: number;
    soilDomainViolationDurationS: number; maximumLadderRateDegS: number; maximumCutterRpm: number;
    maximumCutterPowerW: number; maximumWinchPowerW: number; maximumCableTensionN: number;
    maximumSpudReactionN: number};
  dredger?: VesselDredgerControlSample;
  dredgerEvents?: Array<{timeS: number; kind: string; component: number}>;
  dredgerController?: {ticks: number; mode: VesselDredgerMode; tripLatched: boolean;
    entryElapsedS: number; overloadElapsedS: number; invalidElapsedS: number;
    filteredDepthM: number | null; filteredSwayMps: number | null;
    events: Array<{timeS: number; kind: string; component: number}>} | null;
  dredgerSamples?: VesselDredgerSample[];
  iceContact?: VesselIceDiagnostics;
  iceScene?: {
    frontsNorthM: number[];
    thicknessM: number;
    floes: Array<{ positionNed: [number, number, number]; quaternion: [number, number, number, number];
      widthM: number; lengthM: number }>;
  };
  dpController?: VesselDpDiagnostics;
  propulsorThrustN?: number[];
  liquidObservation?: VesselLiquidObservation;
  headingReferenceDeg?: number;
  cruiseComfort?:VesselCruiseComfort;
  cruiseController?:{
    estimatedRollRad:number;estimatedPitchRad:number;filteredRollRad:number;filteredRollRateRadS:number;
    requestedMomentNm:number;availableMomentNm:number;allocatedMomentNm:number;anglesRad:[number,number];
    measurementGood:boolean;lowSpeedAuthority:boolean;samples:number;
  };
  schema: 'act.vessel-session.v1';
  modelVersion: 'sixdof-session-v1' | 'sixdof-session-v2';
  parameterHash: string;
  timeS: number;
  physicsTicks: number;
  controllerTicks: number;
  paused: boolean;
  truth: VesselTruthState;
  attitudeDeg: { roll: number; pitch: number; heading: number };
  waterVelocityBody: [number, number, number, number, number, number];
  controlSamples: VesselControlSample[];
  fineStepSamples?: VesselFineStepPoint[];
  fineStepWindowSampleCount?: number;
  fineStepMetrics?: {sampleCadenceS:number;algorithm:string;rollWarningDeg:number;
    eventWindowBeforeS:number;eventWindowAfterS:number;values:VesselFineStepMetrics};
  parameters: {
    dredger?: {grade: 'T'; waterDepthM: number; soilLaw: string; ladderLengthM: number;
      ladderEquivalentMassKg: number; cutterRadiusM: number; cutterPowerLimitW: number;
      winchPowerLimitW: number; pumpEnergyIncluded: false; initialSwingRadiusM: number};
    windAreasM2?: {frontal: number; lateral: number};
    liquidModalFrequenciesHz?:number[];
    liquidDepthM?:number;
    rollInertiaKgM2?:number;
    massKg: number;
    draftM: number;
    lengthM: number;
    beamM: number;
    cgAboveWaterlineM: number;
    geometricGmTransverseM: number | null;
    effectiveGmTransverseM: number | null;
    effectiveInertia: [number, number, number];
    shaftConfigurations: Array<{ ratedRpm: number; maximumPowerW: number; diameterM: number;
      positionBodyM: [number, number, number]; azimuthAvailable: boolean }>;
    surfaceConfigurations: Array<{ normalBody: [number, number, number]; maximumAngleDeg: number;
      maximumRateDegS: number; areaM2: number }>;
  };
  dynamics?: {
    nu_dot: [number, number, number, number, number, number];
    position_dot_ned: [number, number, number];
    quaternion_dot: [number, number, number, number];
    euler_rates: [number, number, number];
    external_components?: Record<'tau_hull_viscous' | 'tau_actuator' | 'tau_wind' | 'tau_wave_1' | 'tau_wave_2' | 'tau_special',
      [number, number, number, number, number, number]>;
    breakdown: Record<'coriolis_rb' | 'coriolis_added_mass' | 'radiation' | 'restoring' | 'current_inertia' | 'external',
      [number, number, number, number, number, number]>;
  } | null;
  observer: {
    position_heading: [number, number, number];
    body_velocity: [number, number, number];
    wave_integral: [number, number, number];
    wave_motion: [number, number, number];
    bias_earth: [number, number, number];
    parameters: { mass_diagonal: number[]; damping_diagonal: number[]; wave_frequency_rad_s: number };
  };
  input: VesselSessionInput;
  heldCommands: VesselActuatorCommands;
  waveModel?: {
    firstOrderLoaded: boolean;
    firstOrderEnabled: boolean;
    secondOrderLoaded: boolean;
    secondOrderEnabled: boolean;
    waterDepthM: number;
    meanForwardSpeedMps: number;
    firstOrderMetadataHash: string;
    fullDifferenceMetadataHash: string | null;
  };
  meanWaveResistance?: {
    model: 'container_reflection_teaching_v1'; grade: 'T'; enabled: boolean;
    inReferenceDomain: boolean; resistanceN: number;
    loadBody: [number, number, number, number, number, number];
    definition: Record<string, unknown>;
  };
  longitudinalController?: VesselSpeedControlDiagnostics;
  containerController?: {
    ticks: number;
    requestedReferenceMps: number;
    slewedReferenceMps: number;
    filteredWaterSpeedMps: number | null;
    filteredFeedbackMps: number | null;
    errorMps: number;
    modelWeights: [number, number, number];
    outsideIdentifiedDomain: boolean;
    gains: VesselSpeedControlDiagnostics['gains'];
    operatingReferenceRpm: number;
    integralRpm: number;
    integralRateRpmPerS: number;
    unsaturatedRpm: number;
    commandRpm: number;
    integralFrozen: boolean;
  };
  containerSpeedFeedback?: 'water_speed_log' | 'gnss_low_frequency_estimate' | null;
  containerVoyage?: {
    progress: {
      lastTimeS: number;
      northM: number;
      eastM: number;
      maximumCrossTrackM: number;
      maximumRollDeg: number;
      headingReferenceDeg: number;
      finalSegmentHeadingIntegralDegS: number;
      finalSegmentDurationS: number;
      termination: { reason: 'arrived' | 'time_limit'; timeS: number; finalWaterSpeedMps: number } | null;
    };
    segmentIndex: number;
    meanFinalHeadingErrorDeg: number;
    rollWarning: boolean;
    eligibleForFuelComparison: boolean;
  };
  hydrodynamicDepthM?: number;
  teachingFuel?: {
    state: VesselFuelState;
    rates: {
      signed_shaft_power_w: number;
      load_fraction: number;
      sfoc_g_per_kwh: number;
      engine_power_w: number;
      fuel_kg_per_s: number;
      running: boolean;
    };
    model: {
      rated_shaft_power_w: number;
      auxiliary_power_w: number;
      efficiency: number;
      load_fractions: number[];
      sfoc_g_per_kwh: number[];
    };
    positiveMotorWorkJ: number;
    motorBrakingWorkJ: number;
  };
  propulsionPower?: {
    budgetW: number;
    shaftMechanicalPowerW: number[];
    positiveMechanicalPowerW: number;
    positiveMechanicalWorkJ: number;
  };
  berth?: {
    bowClearanceM: number;
    northGroundSpeedMps: number;
    termination: {
      reason: 'stop_line_crossed' | 'time_limit';
      timeS: number;
      bowClearanceM: number;
    } | null;
  };
  samples: VesselObservedSample[];
  liquidCargo: {
    within_small_amplitude: boolean;
    wall_heights_m: number[];
    wall_height_rates_mps: number[];
    coupled_additional_energy_j: number;
    mass_partition: {
      liquid_mass_kg: number;
      fixed_mass_kg: number;
      fixed_center_body_m: [number, number, number];
      fixed_inertia_about_own_cg_kg_m2: number[][];
    };
  } | null;
  headingController: {
    integralOutputDeg: number;
    derivativeDegS: number;
    previousMeasurementDeg: number | null;
    previousMeasurementTimeS: number | null;
    errorDeg: number;
    unsaturatedDeg: number;
    commandDeg: number;
    integralRateDegS: number;
    integralFrozen: boolean;
    feedbackAvailable: boolean;
  } | null;
}

export interface VesselFineStepPoint {
  timeS:number;
  positionNedM:[number,number,number];
  attitudeDeg:[number,number,number];
  bodyVelocitySi:[number,number,number,number,number,number];
  surfaceDeg:number[];shaftRpm:number[];azimuthDeg:number[];motorPowerW:number[];
}

export interface VesselFineStepMetrics {
  lng?: {
    physicsSamples:number;maximumCornerHeightM:number;cornerHeightSquaredIntegralM2S:number;
    outsideLiquidDomainDurationS:number;liquidDepthM:number;finalHeadingDeg:number;
    finalNorthGroundSpeedMps:number;finalBowClearanceM:number|null;
    final60sLateralMaximumM:number;lateralWindowDurationS:number;
  };
  physicsSamples:number;maximumRollDeg:number;maximumPitchDeg:number;maximumYawRateDegS:number;
  maximumSurfaceAngleDeg:number;maximumSurfaceRateDegS:number;maximumShaftPowerW:number;
  maximumPositiveSystemPowerW:number;rollWarningDurationS:number;surfaceAngleViolationS:number;
  surfaceRateViolationS:number;shaftPowerViolationS:number;systemPowerViolationS:number;
  shaftSpeedViolationS:number;surfaceSaturationDurationS:number;positiveMotorWorkJ:number;
}

export interface VesselLiquidObservation {
  modeHeightsM:number[];
  cornerHeightsM:number[];
  modalFrequenciesHz:number[];
  liquidDepthM:number;
  withinSmallAmplitude:boolean;
}

export interface VesselControlSample {
  dredger?: VesselDredgerControlSample;
  ice?: VesselIceDiagnostics;
  dp?: VesselDpDiagnostics;
  estimatedControlLoadBody?: [number, number, number];
  propulsorThrustN?: number[];
  cruise?: VesselSessionFrame['cruiseController'];
  liquid?: VesselLiquidObservation;
  longitudinal?: VesselSpeedControlDiagnostics;
  container?: VesselSessionFrame['containerController'];
  bowClearanceM?: number;
  timeS: number;
  truth: VesselTruthState;
  observer: VesselSessionFrame['observer'];
  attitudeDeg: VesselSessionFrame['attitudeDeg'];
  waterVelocityBody: VesselSessionFrame['waterVelocityBody'];
  targetHeadingDeg: number;
  heldCommands: VesselActuatorCommands;
  samples: VesselObservedSample[];
  dynamics: VesselSessionFrame['dynamics'];
}

export interface VesselIceDiagnostics {
  brokenAreaM2:number;
  floeCount:number;
  loadBody:[number,number,number,number,number,number];
  contactCount:number;
  crushingWorkJ:number;
  frictionWorkJ:number;
  fractureWorkJ:number;
  waterDissipationJ:number;
  contactBodyWorkJ:number;
  contactFloeWorkJ:number;
  characteristicLengthM:number;
}

export interface VesselSession {
  readonly runtimeVersion?:string;
  read(): VesselSessionFrame;
  advance(seconds: number, input?: VesselSessionInput): VesselSessionFrame;
  setPaused(paused: boolean): void;
  snapshot(): string;
  restore(snapshot: string): void;
  reset(): void;
  dispose(): void;
}

function parseFrame(raw: string): VesselSessionFrame {
  const result = JSON.parse(raw) as VesselSessionFrame;
  assertFiniteTree(result, 'computeVirtualSimulationStep');
  if (result.schema !== 'act.vessel-session.v1') {
    throw new ControlEngineFailure({
      state: 'error', category: 'session-schema', message: '仿真状态版本不匹配。', retryable: false,
    });
  }
  return result;
}

export async function createVesselSimulationSessionBrowser(
  configuration: VesselSessionConfiguration = {},
  assets?: VesselSessionAssets,
): Promise<VesselSession> {
  const [, waveAssets, packAssets] = await Promise.all([
    ensureBrowserControlEngine(),
    assets?.firstOrderMetadata !== undefined ? Promise.resolve(undefined) : loadVesselWaveAssets(configuration),
    assets?.packBundleJson !== undefined ? Promise.resolve(undefined) : loadBrowserVesselPackBundle(configuration),
  ]);
  const fullDifferenceMetadata = assets?.fullDifferenceMetadata ?? waveAssets?.fullDifferenceMetadata;
  const fullDifferenceData = assets?.fullDifferenceData ?? waveAssets?.fullDifferenceData;
  const mergedAssets: VesselSessionAssets | undefined = packAssets
    ? {
        ...assets,
        ...(assets?.packBundleBytes !== undefined
          ? { packBundleBytes: assets.packBundleBytes }
          : assets?.packBundleJson !== undefined
            ? { packBundleJson: assets.packBundleJson }
            : packAssets.packBundleBytes !== undefined
              ? { packBundleBytes: packAssets.packBundleBytes }
              : { packBundleJson: packAssets.packBundleJson }),
        firstOrderMetadata: assets?.firstOrderMetadata ?? waveAssets?.firstOrderMetadata ?? packAssets.firstOrderMetadata,
        firstOrderData: assets?.firstOrderData ?? waveAssets?.firstOrderData ?? packAssets.firstOrderData,
        ...(fullDifferenceMetadata !== undefined ? { fullDifferenceMetadata } : {}),
        ...(fullDifferenceData !== undefined ? { fullDifferenceData } : {}),
      }
    : (assets ?? waveAssets);
  let native: ReturnType<typeof createBrowserVesselSessionBinding>;
  try {
    native = mergedAssets
      ? createBrowserVesselSessionBinding(JSON.stringify(configuration), mergedAssets)
      : createBrowserVesselSessionBinding(JSON.stringify(configuration));
  } catch (error) {
    throw mapFailure(typeof error === 'string' ? new Error(error) : error);
  }
  let disposed = false;
  let cachedParameters: VesselSessionFrame['parameters'] | null = null;
  let lastInputJson: string | null = null;
  let lastInputObject: VesselSessionFrame['input'] | null = null;
  const resetFrameCaches = () => {
    cachedParameters = null;
    lastInputJson = null;
    lastInputObject = null;
  };
  function invoke<T>(work: () => T): T {
    if (disposed) {
      throw new ControlEngineFailure({
        state: 'error', category: 'session-disposed', message: '这次仿真已经结束。', retryable: false,
      });
    }
    try {
      return work();
    } catch (error) {
      throw mapFailure(typeof error === 'string' ? new Error(error) : error);
    }
  }
  return {
    runtimeVersion: SIMULATION_BUILD_HASH,
    read: () => invoke(() => {
      try {
        const frame = parseFrame(native.read());
        cachedParameters = frame.parameters;
        lastInputObject = frame.input;
        lastInputJson = JSON.stringify(frame.input);
        return frame;
      } catch (error) {
        resetFrameCaches();
        throw error;
      }
    }),
    advance: (seconds, input) => invoke(() => {
      let pendingInputJson: string | null = null;
      let effectiveInputJson = '';
      if (input !== undefined) {
        const nextJson = JSON.stringify(input);
        if (seconds > 0 && nextJson === lastInputJson) {
          effectiveInputJson = '';
        } else {
          effectiveInputJson = nextJson;
          pendingInputJson = nextJson;
        }
      }
      const useCompact = cachedParameters !== null && typeof native.advanceCompact === 'function';
      try {
        const raw = useCompact
          ? native.advanceCompact(seconds, effectiveInputJson)
          : native.advance(seconds, effectiveInputJson);
        const frame = parseFrame(raw);
        if (useCompact && cachedParameters !== null) {
          frame.parameters = cachedParameters;
        } else {
          cachedParameters = frame.parameters;
        }
        if (effectiveInputJson === '' && lastInputObject !== null) {
          frame.input = lastInputObject;
        } else {
          lastInputObject = frame.input;
          if (pendingInputJson !== null) {
            lastInputJson = pendingInputJson;
          }
        }
        return frame;
      } catch (error) {
        resetFrameCaches();
        throw error;
      }
    }),
    setPaused: (paused) => invoke(() => native.setPaused(paused)),
    snapshot: () => invoke(() => native.snapshot()),
    restore: (snapshot) => invoke(() => {
      resetFrameCaches();
      native.restore(snapshot);
    }),
    reset: () => invoke(() => {
      resetFrameCaches();
      native.reset();
    }),
    dispose: () => {
      if (disposed) return;
      disposed = true;
      resetFrameCaches();
      native.free();
    },
  };
}
