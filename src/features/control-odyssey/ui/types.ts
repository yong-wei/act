import type {
  BaseControllerId,
  CompensatorConfig,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
  HardwareDimension,
  LevelTier,
  OdysseyInputTrace,
  OdysseyMetrics,
  OdysseyStructureId,
  TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';
import type {
  GhostAppearanceSnapshot,
  GhostTraceSample,
} from '@/resources/interactive-learning/control-odyssey/store/game-store';

export type { GhostAppearanceSnapshot };

export interface PersonalBestGhostReplay {
  samples: GhostTraceSample[];
  appearance: GhostAppearanceSnapshot | null;
}

export interface ControlBestScoreEntry {
  overall: number;
  tiers: Partial<Record<LevelTier, number>>;
}

export type ControlBestScores = Record<string, ControlBestScoreEntry>;

export interface LegacyMigrationNotice {
  refundedCredits: number;
  breakdown: Partial<Record<ControllerId, number>>;
  acknowledged: boolean;
  migratedAt: string;
}

export interface ControlProfileSnapshot {
  credits: number;
  unlockedStructures: OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  tierProgress: Record<string, LevelTier>;
  bestScores?: ControlBestScores;
  legacyMigrationNotice: LegacyMigrationNotice | null;
}

export interface LeaderboardEntry {
  rank: number;
  userName: string;
  userImage?: string | null;
  score: number;
  metrics: {
    maxOvershoot?: number;
    settlingTime?: number;
    steadyError?: number;
    avgRelativeError?: number;
  } | null;
  tier?: LevelTier;
  createdAt: Date | string;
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

export interface AiRecommendedParams {
  controllerId?: BaseControllerId;
  kp?: number;
  ki?: number;
  kd?: number;
  derivativeTau?: number;
  compensator?: Partial<CompensatorConfig>;
  twoDof?: Partial<TwoDofConfig>;
  enableSpeedFeedback?: boolean;
  speedFeedbackTau?: number;
  speedFeedbackGain?: number;
  enableFeedforward?: boolean;
  feedforwardGain?: number;
  enableSmithPredictor?: boolean;
  smithDelay?: number;
  pidParams?: {
    kp?: number;
    ki?: number;
    kd?: number;
    derivativeTau?: number;
  };
  extraParams?: {
    speedFeedbackTau?: number;
    speedFeedbackGain?: number;
    feedforwardGain?: number;
    smithDelay?: number;
  };
}

export interface ControlAiHistory {
  content: string;
  updatedAt: string;
  recommendedParams?: AiRecommendedParams | null;
}

export interface SubmitOdysseyRunInput {
  tier: LevelTier;
  runId: string;
  inputTrace?: OdysseyInputTrace;
  arenaTaskId?: string;
  arenaAssigned?: boolean;
  publicationId?: string;
}

export interface SubmitOdysseyRunResult {
  status?: 'completed' | 'pending' | 'failed' | 'failed_retryable' | 'failed_permanent';
  runId?: string;
  retryAfterMs?: number;
  errorCode?: string;
  message?: string;
  score?: number;
  creditsEarned?: number;
  firstClearBonus?: number;
  runReward?: {
    creditsEarned: number;
    firstClearBonus: number;
  };
  arenaSubmissionId?: string;
  id?: string;
}

export interface OdysseyWorkspaceActions {
  getControlProfile: () => Promise<ControlProfileSnapshot | null>;
  purchaseStructure: (structureId: OdysseyStructureId) => Promise<ControlProfileSnapshot | null>;
  upgradeHardware: (hardware: HardwareDimension) => Promise<ControlProfileSnapshot | null>;
  acknowledgeLegacyMigrationNotice: () => Promise<ControlProfileSnapshot | null>;
  submitGameScore: (levelId: string, context: SubmitOdysseyRunInput) => Promise<SubmitOdysseyRunResult>;
  getLevelLeaderboard: (levelId: string) => Promise<LeaderboardEntry[]>;
  getTopControlConfigs: (levelId: string) => Promise<ControlConfigSnapshot[]>;
  getPersonalBestGhostTrace: (levelId: string, tier: LevelTier) => Promise<GhostTraceSample[] | null>;
  getPersonalBestGhostReplay?: (levelId: string, tier: LevelTier) => Promise<PersonalBestGhostReplay | null>;
  getControlAiHistory: (levelId: string) => Promise<ControlAiHistory | null>;
}

export type OdysseyViewState = 'INTRO' | 'LEVEL_SELECT' | 'MODE_SELECT' | 'GAME';

export interface AiAdviceRequestPayload {
  levelId: string;
  tier: LevelTier;
  contextType: 'config' | 'result';
  metrics?: OdysseyMetrics;
  collisionSummary?: {
    causeCode: string;
    title: string;
    explanation: string;
    worldX: number;
    edge: 'top' | 'bottom' | 'corridor';
  };
}

export interface AiAdviceResponsePayload {
  content: string;
  updatedAt: string;
  credits?: number;
  recommendedParams?: AiRecommendedParams | null;
}
