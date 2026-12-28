import 'server-only';

export {
  InsufficientCreditsError,
  InvalidAccountOperationError,
  acknowledgeLegacyMigrationNotice,
  getControlProfile,
  purchaseStructure,
  refundAiCredits,
  reserveAiCredits,
  upgradeHardware,
} from './account-service';

export {
  submitOdysseyRun,
  type AuthenticatedSubmissionUser,
} from './run-submission-service';

export {
  orchestrateArenaBridge,
  type ArenaBridgeOutcome,
  type ArenaBridgePort,
  type ArenaPublicationContext,
} from './arena-bridge-orchestrator';

export {
  getLevelLeaderboard,
  getPersonalBestGhostReplay,
  getPersonalBestGhostTrace,
  getTopControlConfigs,
  invalidateLevelLeaderboardCache,
} from './leaderboard-service';

export {
  AiAdviceConflictError,
  AiAdviceGenerationError,
  ODYSSEY_AI_ADVICE_COST,
  clampRecommendedParams,
  getControlAiHistory,
  requestOdysseyAiAdvice,
  type RequestOdysseyAiAdviceInput,
} from './ai-advisor-service';

export {
  buildOfficialOdysseyReplayControllerConfig,
  computeOfficialOdysseyTelemetry,
  replayOdysseyInput,
  type ComputeOfficialOdysseyTelemetryInput,
  type OfficialOdysseyTelemetry,
  type ReplayOdysseyInputArgs,
} from '../domain/official-simulation';

export type {
  AiRecommendedParams,
  ArenaBridgeStatus,
  ControlAiAdviceResponse,
  ControlAiHistory,
  ControlBestScores,
  ControlConfigSnapshot,
  ControlHardwareLevels,
  ControlProfileSnapshot,
  ControllerId,
  GhostAppearanceSnapshot,
  GhostTraceSample,
  HardwareDimension,
  LeaderboardEntry,
  LegacyMigrationNotice,
  LevelTier,
  OdysseyStructureId,
  PersonalBestGhostReplay,
  SubmitOdysseyRunInput,
  SubmitOdysseyRunResult,
} from '../public-api';
