export * from './domain/public-api';

export type {
  ActuatorConfig,
  BaseControllerId,
  CompensatorConfig,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
  DisturbanceConfig,
  DisturbanceEvent,
  DisturbanceType,
  EnvelopeConfig,
  HardwareDimension,
  LevelTier,
  ModuleControllerId,
  OdysseyInputChange,
  OdysseyInputTrace,
  OdysseyMetrics,
  OdysseyRunConfig,
  OdysseyStructureId,
  ReferenceSequenceRandomConfig,
  ReferenceSignalConfig,
  RustSimulationResult,
  RustSimulationState,
  SensorConfig,
  SignalEvent,
  SignalType,
  TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';

import type {
  BaseControllerId,
  CompensatorConfig,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
  LevelTier,
  OdysseyInputTrace,
  OdysseyMetrics,
  OdysseyStructureId,
  TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';

export interface LegacyMigrationNotice {
  refundedCredits: number;
  breakdown: Partial<Record<ControllerId, number>>;
  acknowledged: boolean;
  migratedAt: string;
}

export type ControlBestScores = Record<
  string,
  {
    overall: number;
    tiers: Partial<Record<LevelTier, number>>;
  }
>;

export interface ControlProfileSnapshot {
  credits: number;
  unlockedStructures: OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  tierProgress: Record<string, LevelTier>;
  bestScores: ControlBestScores;
  legacyMigrationNotice: LegacyMigrationNotice | null;
}

export interface LeaderboardEntry {
  rank: number;
  userName: string;
  userImage?: string | null;
  score: number;
  metrics: Record<string, unknown> | null;
  tier?: LevelTier;
  createdAt: Date;
}

export interface ControlConfigSnapshot {
  score: number;
  createdAt: string;
  config: {
    tier?: LevelTier;
    controlMode?: string;
    controllerId?: ControllerId;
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
    compensator?: CompensatorConfig;
    twoDof?: TwoDofConfig;
    difficultyScale?: number;
  };
  metrics?: Record<string, unknown> | null;
}

export interface GhostTraceSample {
  distance: number;
  y: number;
  r?: number;
  time?: number;
}

export interface GhostAppearanceSnapshot {
  controlMode: 'MANUAL' | 'AUTO';
  controllerId: BaseControllerId;
  compensatorKind: CompensatorKind;
  enableFeedforward: boolean;
  enableSpeedFeedback: boolean;
  enableSmithPredictor: boolean;
  enableTwoDof: boolean;
  hardwareLevels: ControlHardwareLevels;
}

export interface PersonalBestGhostReplay {
  samples: GhostTraceSample[];
  appearance: GhostAppearanceSnapshot | null;
}

export interface ControlAiHistory {
  content: string;
  updatedAt: string;
}

export interface AiRecommendedParams {
  controllerId?: BaseControllerId;
  pidParams?: {
    kp: number;
    ki: number;
    kd: number;
    derivativeTau?: number;
  };
  enableSpeedFeedback?: boolean;
  enableFeedforward?: boolean;
  enableSmithPredictor?: boolean;
  extraParams?: {
    speedFeedbackTau?: number;
    speedFeedbackGain?: number;
    feedforwardGain?: number;
    smithDelay?: number;
  };
  compensator?: CompensatorConfig;
  twoDof?: TwoDofConfig;
}

export interface ControlAiAdviceResponse {
  content: string;
  updatedAt: string;
  credits: number;
  recommendedParams: AiRecommendedParams | null;
}

export type ArenaBridgeStatus =
  | 'not_applicable'
  | 'pending'
  | 'succeeded'
  | 'failed_retryable'
  | 'failed_permanent';

export interface SubmitOdysseyRunInput {
  runId: string;
  tier: LevelTier;
  controllerId?: BaseControllerId;
  controlMode?: 'AUTO' | 'MANUAL';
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
  compensator?: CompensatorConfig;
  twoDof?: TwoDofConfig;
  difficultyScale?: number;
  arenaTaskId?: string;
  arenaAssigned?: boolean;
  publicationId?: string;
  inputTrace?: OdysseyInputTrace;
  ghostSamples?: GhostTraceSample[];
}

export type SubmitOdysseyRunResult =
  | {
      status: 'completed';
      id: string;
      runId: string;
      simulationRunId: string;
      score: number;
      metrics: OdysseyMetrics & Record<string, unknown>;
      arenaAssigned: boolean;
      arenaBridgeStatus: ArenaBridgeStatus;
      arenaBridgeReason?: string;
      arenaSubmissionId?: string;
      creditsEarned: number;
      firstClearBonus?: number;
      runReward?: {
        creditsEarned: number;
        firstClearBonus: number;
      };
      credits?: number;
      tierProgress?: Record<string, LevelTier>;
      completedAt: string;
    }
  | {
      status: 'pending';
      runId: string;
      retryAfterMs: number;
    }
  | {
      status: 'failed';
      errorCode: string;
      message: string;
    };
