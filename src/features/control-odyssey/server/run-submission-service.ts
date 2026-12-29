import { randomUUID } from 'node:crypto';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_ODYSSEY_LEVELS,
  CONTROL_SHOP_CONFIG,
  calculateOdysseyScore,
  normalizeHardwareLevels,
  resolveLevelUnlock,
  resolveTierUnlock,
} from '../domain/public-api';
import {
  computeOfficialOdysseyTelemetry,
  replayOdysseyInput,
} from '../domain/official-simulation';
import type {
  ArenaBridgeStatus,
  BaseControllerId,
  ControlHardwareLevels,
  ControllerId,
  LevelTier,
  OdysseyMetrics,
  OdysseyStructureId,
  SubmitOdysseyRunInput,
  SubmitOdysseyRunResult,
} from '../public-api';
import {
  OdysseyLeaseLostError,
  applyRunRewardsInLock,
  claimRunLease,
  createRunWithLease,
  finalizeRunWithLease,
  findOrCreateProfile,
  findRunByUserAndRunId,
  isLevelTier,
  persistOrdinaryOdysseyEvidence,
  queryBestScores,
  releaseRunLease,
  sanitizeGhostSamples,
  withOdysseyAccountLock,
  type PersistedOdysseyRunRecord,
} from '../adapters/prisma-repository';
import {
  orchestrateArenaBridge,
  type ArenaBridgePort,
} from './arena-bridge-orchestrator';
import { invalidateLevelLeaderboardCache } from './leaderboard-service';

const ODYSSEY_CLAIM_LEASE_MS = 30_000;
const PENDING_RETRY_AFTER_MS = 400;
const ARENA_OFFICIAL_STRUCTURES: readonly OdysseyStructureId[] =
  CONTROL_SHOP_CONFIG.items.map((item) => item.unlocks.structure);

export interface AuthenticatedSubmissionUser {
  id: string;
  name: string | null;
  role: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const failure = (errorCode: string, message: string): SubmitOdysseyRunResult => ({
  status: 'failed',
  errorCode,
  message,
});

function buildControllerSummary(
  config: ReturnType<typeof replayOdysseyInput>['trace']['changes'][number]['config'],
  authoritySnapshot?: {
    unlockedStructures: readonly OdysseyStructureId[];
    hardwareLevels: ControlHardwareLevels;
    arenaAssigned: boolean;
    seedVersion: 1 | 2;
    legacyControllerLevels?: Record<ControllerId, number>;
  },
): Record<string, unknown> {
  return {
    controlMode: config.controlMode,
    controllerId: config.controllerId,
    pidParams: config.pidParams,
    extraParams: config.extraParams,
    enableSpeedFeedback: config.enableSpeedFeedback,
    enableFeedforward: config.enableFeedforward,
    enableSmithPredictor: config.enableSmithPredictor,
    difficultyScale: config.difficultyScale,
    ...(config.compensator ? { compensator: config.compensator } : {}),
    ...(config.twoDof ? { twoDof: config.twoDof } : {}),
    ...(config.hardwareLevels ? { hardwareLevels: config.hardwareLevels } : {}),
    ...(authoritySnapshot ? { authoritySnapshot } : {}),
    ...(authoritySnapshot?.legacyControllerLevels
      ? { legacyControllerLevels: authoritySnapshot.legacyControllerLevels }
      : {}),
  };
}

const BASE_LEGACY_CONTROLLERS = new Set<BaseControllerId>(['P', 'PI', 'PD', 'PID']);

function parseStrictLegacyLevels(raw: unknown): Record<ControllerId, number> | undefined {
  if (!isRecord(raw)) return undefined;
  const ids: readonly ControllerId[] = ['P', 'PI', 'PD', 'PID', 'VFB', 'FF', 'SMITH'];
  const out = {} as Record<ControllerId, number>;
  for (const id of ids) {
    const val = raw[id];
    if (val === undefined || val === null) {
      out[id] = 0;
      continue;
    }
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 10) {
      return undefined;
    }
    out[id] = val;
  }
  // Fail-closed: positive integer P level in [1, 10] is mandatory for legacy replay authority
  if (out.P < 1) return undefined;
  return out;
}

function readPersistedLegacyLevels(
  controllerSummary: Record<string, unknown>,
  persistedTrace: unknown,
): Record<ControllerId, number> | undefined {
  const direct = isRecord(controllerSummary.legacyControllerLevels)
    ? controllerSummary.legacyControllerLevels
    : isRecord(controllerSummary.authoritySnapshot) && isRecord(controllerSummary.authoritySnapshot.legacyControllerLevels)
      ? controllerSummary.authoritySnapshot.legacyControllerLevels
      : null;
  const traceFirstOutputLevels = (() => {
    if (!isRecord(persistedTrace) || !Array.isArray(persistedTrace.changes)) return null;
    const firstChange = isRecord(persistedTrace.changes[0]) ? persistedTrace.changes[0] : null;
    const firstConfig = firstChange && isRecord(firstChange.config) ? firstChange.config : null;
    return firstConfig && isRecord(firstConfig.outputLevels) ? firstConfig.outputLevels : null;
  })();
  return parseStrictLegacyLevels(direct) ?? parseStrictLegacyLevels(traceFirstOutputLevels);
}

interface ValidatedLegacyOfficialSnapshot {
  controllerId: BaseControllerId;
  pidParams: { kp: number; ki: number; kd: number };
  extraParams?: { speedFeedbackTau: number; feedforwardGain: number; smithDelay?: number };
  enableSpeedFeedback: boolean;
  enableFeedforward: boolean;
  enableSmithPredictor: boolean;
  difficultyScale: 1;
  controllerLevels: Record<ControllerId, number>;
}

function validateStrictLegacyOfficialSnapshot(
  raw: unknown,
  persistedLevelId: string,
  persistedTier: LevelTier,
  persistedArenaTaskId: string | null,
  expectedArenaTaskId: string | null,
): ValidatedLegacyOfficialSnapshot | null {
  if (!isRecord(raw)) return null;
  if (!CONTROL_ODYSSEY_LEVELS.some((level) => level.id === persistedLevelId)) return null;
  if (!persistedArenaTaskId || !expectedArenaTaskId || persistedArenaTaskId !== expectedArenaTaskId) {
    return null;
  }
  if (raw.levelId !== undefined && raw.levelId !== persistedLevelId) return null;
  if (raw.tier !== undefined && raw.tier !== persistedTier) return null;
  if (raw.arenaTaskId !== undefined && raw.arenaTaskId !== persistedArenaTaskId) return null;
  if (raw.controlMode !== 'AUTO') return null;

  const controllerId = typeof raw.controllerId === 'string' ? (raw.controllerId as BaseControllerId) : null;
  if (!controllerId || !BASE_LEGACY_CONTROLLERS.has(controllerId)) return null;

  if (!isRecord(raw.pidParams)) return null;
  const kp = typeof raw.pidParams.kp === 'number' && Number.isFinite(raw.pidParams.kp) ? raw.pidParams.kp : null;
  const ki = typeof raw.pidParams.ki === 'number' && Number.isFinite(raw.pidParams.ki) ? raw.pidParams.ki : null;
  const kd = typeof raw.pidParams.kd === 'number' && Number.isFinite(raw.pidParams.kd) ? raw.pidParams.kd : null;
  if (kp === null || kp < 0) return null;
  if ((controllerId === 'PI' || controllerId === 'PID') && (ki === null || ki < 0)) return null;
  if ((controllerId === 'PD' || controllerId === 'PID') && (kd === null || kd < 0)) return null;

  // Official snapshot strictly requires explicit difficultyScale === 1
  if (raw.difficultyScale !== 1) return null;

  // Must carry its own complete per-run legacy controllerLevels (never synthesized from current profile)
  const controllerLevels = parseStrictLegacyLevels(raw.controllerLevels);
  if (!controllerLevels) return null;
  if (controllerLevels[controllerId] < 1) return null;

  const enableSpeedFeedback = Boolean(raw.enableSpeedFeedback);
  const enableFeedforward = Boolean(raw.enableFeedforward);
  const enableSmithPredictor = Boolean(raw.enableSmithPredictor);
  if (enableSpeedFeedback && controllerLevels.VFB < 1) return null;
  if (enableFeedforward && controllerLevels.FF < 1) return null;
  if (enableSmithPredictor && controllerLevels.SMITH < 1) return null;

  const rawExtra = isRecord(raw.extraParams) ? raw.extraParams : undefined;
  const speedFeedbackTau =
    typeof rawExtra?.speedFeedbackTau === 'number' && Number.isFinite(rawExtra.speedFeedbackTau)
      ? rawExtra.speedFeedbackTau
      : null;
  const feedforwardGain =
    typeof rawExtra?.feedforwardGain === 'number' && Number.isFinite(rawExtra.feedforwardGain)
      ? rawExtra.feedforwardGain
      : null;
  const smithDelay =
    typeof rawExtra?.smithDelay === 'number' && Number.isFinite(rawExtra.smithDelay)
      ? rawExtra.smithDelay
      : null;
  if (enableSpeedFeedback && speedFeedbackTau === null) return null;
  if (enableFeedforward && feedforwardGain === null) return null;
  if (enableSmithPredictor && (smithDelay === null || smithDelay < 0 || smithDelay > 2)) return null;

  return {
    controllerId,
    pidParams: { kp, ki: ki ?? 0, kd: kd ?? 0 },
    ...(rawExtra
      ? {
          extraParams: {
            speedFeedbackTau: speedFeedbackTau ?? 0,
            feedforwardGain: feedforwardGain ?? 0,
            ...(smithDelay !== null ? { smithDelay } : {}),
          },
        }
      : {}),
    enableSpeedFeedback,
    enableFeedforward,
    enableSmithPredictor,
    difficultyScale: 1,
    controllerLevels,
  };
}

function readArenaBridgeReason(summary: Record<string, unknown>): string | undefined {
  const bridge = isRecord(summary.arenaBridge) ? summary.arenaBridge : null;
  return bridge && typeof bridge.reason === 'string' && bridge.reason.trim()
    ? bridge.reason.trim()
    : undefined;
}

function readPersistedRewardBreakdown(
  summary: Record<string, unknown>,
): { creditsEarned: number; firstClearBonus: number } | undefined {
  const breakdown = isRecord(summary.rewardBreakdown) ? summary.rewardBreakdown : null;
  if (breakdown) {
    const earned = typeof breakdown.creditsEarned === 'number' && Number.isFinite(breakdown.creditsEarned)
      ? Math.max(0, Math.floor(breakdown.creditsEarned))
      : null;
    const bonus = typeof breakdown.firstClearBonus === 'number' && Number.isFinite(breakdown.firstClearBonus)
      ? Math.max(0, Math.floor(breakdown.firstClearBonus))
      : 0;
    if (earned !== null) {
      return { creditsEarned: earned, firstClearBonus: bonus };
    }
  }
  const legacyEarned = typeof summary.creditsEarned === 'number' && Number.isFinite(summary.creditsEarned)
    ? Math.max(0, Math.floor(summary.creditsEarned))
    : null;
  if (legacyEarned !== null) {
    const legacyBonus = typeof summary.firstClearBonus === 'number' && Number.isFinite(summary.firstClearBonus)
      ? Math.max(0, Math.floor(summary.firstClearBonus))
      : 0;
    return { creditsEarned: legacyEarned, firstClearBonus: legacyBonus };
  }
  return undefined;
}

function buildCompletedResult(input: {
  run: PersistedOdysseyRunRecord;
  metrics: OdysseyMetrics & Record<string, unknown>;
  arenaBridgeStatus: ArenaBridgeStatus;
  arenaBridgeReason?: string;
  arenaSubmissionId?: string;
  creditsEarned: number;
  firstClearBonus?: number;
  runReward?: { creditsEarned: number; firstClearBonus: number };
  credits?: number;
  tierProgress?: Record<string, LevelTier>;
  completedAt: Date;
}): SubmitOdysseyRunResult {
  return {
    status: 'completed',
    id: input.run.id,
    runId: input.run.odysseyRunId,
    simulationRunId: input.run.simulationRunId,
    score: input.run.score,
    metrics: input.metrics,
    arenaAssigned: input.run.arenaAssigned,
    arenaBridgeStatus: input.arenaBridgeStatus,
    ...(input.arenaBridgeReason ? { arenaBridgeReason: input.arenaBridgeReason } : {}),
    ...(input.arenaSubmissionId ? { arenaSubmissionId: input.arenaSubmissionId } : {}),
    creditsEarned: input.creditsEarned,
    ...(input.firstClearBonus !== undefined ? { firstClearBonus: input.firstClearBonus } : {}),
    ...(input.runReward ? { runReward: input.runReward } : {}),
    ...(input.credits !== undefined ? { credits: input.credits } : {}),
    ...(input.tierProgress ? { tierProgress: input.tierProgress } : {}),
    completedAt: input.completedAt.toISOString(),
  };
}

function needsRunProcessing(run: PersistedOdysseyRunRecord): boolean {
  if (run.completedAt === null) return true;
  if (
    run.arenaTaskId
    && (run.arenaBridgeStatus === 'pending' || run.arenaBridgeStatus === 'failed_retryable')
  ) {
    return true;
  }
  return false;
}

export async function submitOdysseyRun(input: {
  user: AuthenticatedSubmissionUser | null;
  levelId: string;
  payload: SubmitOdysseyRunInput;
  arenaPort?: ArenaBridgePort;
}): Promise<SubmitOdysseyRunResult> {
  const { user, levelId, payload, arenaPort } = input;
  if (!user?.id) {
    return failure('AUTH_REQUIRED', '登录状态已失效，请重新登录后重试。');
  }

  const runId = typeof payload?.runId === 'string' ? payload.runId.trim() : '';
  if (!runId || runId.length > 128) {
    return failure('ODYSSEY_INPUT_REQUIRED', '该运行缺少验证记录，请重新完成关卡。');
  }

  if (!CONTROL_ODYSSEY_LEVELS.some((level) => level.id === levelId) || !isLevelTier(payload.tier)) {
    return failure('ODYSSEY_INPUT_INVALID', '无效的关卡或难度等级。');
  }

  const requestedArenaTaskId =
    typeof payload.arenaTaskId === 'string' && payload.arenaTaskId.trim()
      ? payload.arenaTaskId.trim()
      : null;
  const requestedPublicationId =
    typeof payload.publicationId === 'string' && payload.publicationId.trim()
      ? payload.publicationId.trim()
      : null;
  const expectedArenaTaskId = arenaPort?.getArenaTaskForOdysseyLevel(levelId) ?? null;

  if (requestedArenaTaskId && (!expectedArenaTaskId || requestedArenaTaskId !== expectedArenaTaskId)) {
    return failure('ODYSSEY_INPUT_INVALID', '竞技场任务与当前关卡不匹配。');
  }
  if (payload.arenaAssigned === true && !requestedArenaTaskId) {
    return failure('ODYSSEY_INPUT_INVALID', '竞技场指派运行缺少有效的竞技场任务标识。');
  }
  if (requestedPublicationId && !requestedArenaTaskId) {
    return failure('ODYSSEY_INPUT_INVALID', '竞技场发布运行缺少有效的竞技场任务标识。');
  }

  const isArenaAssigned = Boolean(requestedArenaTaskId) || payload.arenaAssigned === true;

  const leaseToken = randomUUID();
  const nextLeaseExpiresAt = () => new Date(Date.now() + ODYSSEY_CLAIM_LEASE_MS);

  let activeRun: PersistedOdysseyRunRecord | null = null;
  let ownsLease = false;
  let leaseReleased = false;

  try {
    activeRun = await findRunByUserAndRunId(user.id, runId);
    let verifiedRun: ReturnType<typeof replayOdysseyInput> | null = null;

    if (activeRun) {
      const completedArenaAssigned = activeRun.arenaAssigned || Boolean(activeRun.arenaTaskId);
      if (!needsRunProcessing(activeRun)) {
        const hasVerifiedTrace = Boolean(activeRun.traceSummaryMetrics.inputTrace)
          && activeRun.simulationRunSummary.legacyHistoricalNoTrace !== true;
        if (!completedArenaAssigned && activeRun.completedAt && hasVerifiedTrace) {
          await persistOrdinaryOdysseyEvidence({
            userId: user.id,
            role: user.role,
            simulationRunId: activeRun.simulationRunId,
            levelId: activeRun.levelId,
            score: activeRun.score,
            completedAt: activeRun.completedAt,
            controllerSummary: activeRun.controllerSummary,
          });
        }
        const storedMetrics = (
          isRecord(activeRun.traceSummaryMetrics.metrics)
            ? activeRun.traceSummaryMetrics.metrics
            : isRecord(activeRun.simulationRunSummary.metrics)
              ? activeRun.simulationRunSummary.metrics
              : {}
        ) as OdysseyMetrics & Record<string, unknown>;
        const persistedReward = !completedArenaAssigned
          ? readPersistedRewardBreakdown(activeRun.simulationRunSummary)
          : undefined;
        return buildCompletedResult({
          run: activeRun,
          metrics: storedMetrics,
          arenaBridgeStatus: activeRun.arenaBridgeStatus,
          arenaBridgeReason: readArenaBridgeReason(activeRun.simulationRunSummary),
          arenaSubmissionId: activeRun.arenaSubmissionId ?? undefined,
          creditsEarned: 0,
          ...(persistedReward ? { runReward: persistedReward } : {}),
          completedAt: activeRun.completedAt ?? new Date(),
        });
      }

      const claim = await claimRunLease(
        activeRun.id,
        user.id,
        runId,
        leaseToken,
        nextLeaseExpiresAt(),
      );
      if (!claim.claimed || !claim.run) {
        return { status: 'pending', runId, retryAfterMs: PENDING_RETRY_AFTER_MS };
      }
      activeRun = claim.run;
      ownsLease = true;
    } else {
      if (!payload.inputTrace) {
        return failure('ODYSSEY_INPUT_REQUIRED', '该运行缺少验证记录，请重新完成关卡。');
      }

      const permission = isArenaAssigned
        ? null
        : await withOdysseyAccountLock(user.id, async (tx) => {
            const profile = await findOrCreateProfile(user.id, tx);
            const bestScores = await queryBestScores(user.id, tx);
            return { profile, bestScores };
          });

      if (!isArenaAssigned && permission) {
        const levelIndex = CONTROL_ODYSSEY_LEVELS.findIndex((level) => level.id === levelId);
        const prevLevelId = levelIndex > 0 ? CONTROL_ODYSSEY_LEVELS[levelIndex - 1]?.id : undefined;
        const levelUnlocked =
          resolveLevelUnlock(levelId, permission.bestScores)
          || Boolean(permission.profile.tierProgress[levelId])
          || Boolean(prevLevelId && permission.profile.tierProgress[prevLevelId]);
        const tierUnlocked = resolveTierUnlock(levelId, payload.tier, permission.profile.tierProgress);
        if (!levelUnlocked || !tierUnlocked) {
          return failure('ODYSSEY_LEVEL_LOCKED', '该关卡或难度尚未解锁，请先完成前置训练。');
        }
      }

      const effectiveStructures = isArenaAssigned
        ? ARENA_OFFICIAL_STRUCTURES
        : permission!.profile.unlockedStructures;
      const effectiveHardware = isArenaAssigned
        ? ARENA_STANDARD_HARDWARE_LEVELS
        : permission!.profile.hardwareLevels;

      // New runs MUST use v2 traces; v1 replay is strictly limited to pre-existing persisted legacy records
      if (payload.inputTrace.version !== 2) {
        return failure(
          'ODYSSEY_INPUT_INVALID',
          '新提交的运行必须使用新版控制校验格式，请刷新页面后重新完成关卡。',
        );
      }

      try {
        verifiedRun = replayOdysseyInput({
          levelId,
          tier: payload.tier,
          inputTrace: payload.inputTrace,
          unlockedStructures: effectiveStructures,
          hardwareLevels: effectiveHardware,
          arenaAssigned: isArenaAssigned,
          allowLegacyV1: false,
        });
      } catch (error) {
        return failure(
          'ODYSSEY_INPUT_INVALID',
          error instanceof Error ? error.message : '运行验证失败，请重新完成关卡。',
        );
      }

      const finalConfig = verifiedRun.trace.changes[verifiedRun.trace.changes.length - 1].config;
      const authoritativeScore = calculateOdysseyScore(
        verifiedRun.metrics,
        payload.tier,
        finalConfig.difficultyScale,
      );
      const authoritativeMetrics: OdysseyMetrics & Record<string, unknown> = {
        ...verifiedRun.metrics,
        gameTelemetrySource: 'server-rust-replay',
      };
      const resolvedSeedVersion: 1 | 2 = 2;
      const controllerSummary = buildControllerSummary(finalConfig, {
        unlockedStructures: effectiveStructures,
        hardwareLevels: effectiveHardware,
        arenaAssigned: isArenaAssigned,
        seedVersion: resolvedSeedVersion,
      });
      const ghostSamples = sanitizeGhostSamples(payload.ghostSamples);
      const publicationId = requestedPublicationId;

      const created = await createRunWithLease({
        userId: user.id,
        odysseyRunId: runId,
        levelId,
        tier: payload.tier,
        score: authoritativeScore,
        difficultyScale: finalConfig.difficultyScale,
        seedVersion: resolvedSeedVersion,
        arenaAssigned: isArenaAssigned,
        arenaTaskId: requestedArenaTaskId,
        publicationId,
        arenaBridgeStatus: requestedArenaTaskId ? 'pending' : 'not_applicable',
        leaseToken,
        leaseExpiresAt: nextLeaseExpiresAt(),
        controllerSummary,
        metrics: authoritativeMetrics,
        inputTrace: verifiedRun.trace,
        ghostSamples,
      });

      if (created.created) {
        activeRun = created.run;
        ownsLease = true;
      } else {
        // Drop current request's replay result — any takeover must replay the first persisted run!
        verifiedRun = null;
        const raced = await findRunByUserAndRunId(user.id, runId);
        if (!raced) {
          throw new Error('Failed to load concurrent ControlOdysseyRun after conflict.');
        }
        if (!needsRunProcessing(raced)) {
          const storedMetrics = (
            isRecord(raced.traceSummaryMetrics.metrics)
              ? raced.traceSummaryMetrics.metrics
              : {}
          ) as OdysseyMetrics & Record<string, unknown>;
          const racedArenaAssigned = raced.arenaAssigned || Boolean(raced.arenaTaskId);
          const racedReward = !racedArenaAssigned
            ? readPersistedRewardBreakdown(raced.simulationRunSummary)
            : undefined;
          return buildCompletedResult({
            run: raced,
            metrics: storedMetrics,
            arenaBridgeStatus: raced.arenaBridgeStatus,
            arenaBridgeReason: readArenaBridgeReason(raced.simulationRunSummary),
            arenaSubmissionId: raced.arenaSubmissionId ?? undefined,
            creditsEarned: 0,
            ...(racedReward ? { runReward: racedReward } : {}),
            completedAt: raced.completedAt ?? new Date(),
          });
        }
        const claim = await claimRunLease(
          raced.id,
          user.id,
          runId,
          leaseToken,
          nextLeaseExpiresAt(),
        );
        if (!claim.claimed || !claim.run) {
          return { status: 'pending', runId, retryAfterMs: PENDING_RETRY_AFTER_MS };
        }
        activeRun = claim.run;
        ownsLease = true;
      }
    }

    if (!activeRun || !ownsLease) {
      return { status: 'pending', runId, retryAfterMs: PENDING_RETRY_AFTER_MS };
    }

    const rawPersistedLevelId = activeRun.levelId;
    if (!CONTROL_ODYSSEY_LEVELS.some((level) => level.id === rawPersistedLevelId)) {
      if (activeRun.arenaTaskId && activeRun.arenaBridgeStatus !== 'succeeded') {
        const reason = '持久化关卡标识无效，无法完成竞技场官方恢复。';
        const completedAt = activeRun.completedAt ?? new Date();
        await finalizeRunWithLease({
          runDbId: activeRun.id,
          simulationRunId: activeRun.simulationRunId,
          leaseToken,
          completedAt,
          arenaBridgeStatus: 'failed_permanent',
          arenaSubmissionId: activeRun.arenaSubmissionId ?? null,
          simulationRunSummary: {
            ...activeRun.simulationRunSummary,
            arenaBridge: {
              ok: false,
              reason,
              permanent: true,
              gameScorePreserved: true,
            },
          },
        });
        leaseReleased = true;
        return buildCompletedResult({
          run: activeRun,
          metrics: (
            isRecord(activeRun.traceSummaryMetrics.metrics)
              ? activeRun.traceSummaryMetrics.metrics
              : {}
          ) as OdysseyMetrics & Record<string, unknown>,
          arenaBridgeStatus: 'failed_permanent',
          arenaBridgeReason: reason,
          creditsEarned: 0,
          completedAt,
        });
      }
      return failure('ODYSSEY_INPUT_INVALID', '持久化关卡标识无效。');
    }

    const persistedTier: LevelTier = isLevelTier(activeRun.tier) ? activeRun.tier : 'bronze';
    const persistedLevelId = activeRun.levelId;
    const effectiveArenaAssigned = activeRun.arenaAssigned || Boolean(activeRun.arenaTaskId);

    // Narrow legacy AUTO Arena recovery path (trace-less migrated run with strict validated legacyOfficialSnapshot)
    const persistedTrace = activeRun.traceSummaryMetrics.inputTrace;
    const rawLegacySnapshot = !persistedTrace && isRecord(activeRun.controllerSummary.legacyOfficialSnapshot)
      ? activeRun.controllerSummary.legacyOfficialSnapshot
      : null;

    if (!verifiedRun && rawLegacySnapshot) {
      if (
        !activeRun.arenaTaskId
        || activeRun.arenaBridgeStatus === 'succeeded'
        || activeRun.arenaBridgeStatus === 'failed_permanent'
      ) {
        return failure('ODYSSEY_INPUT_REQUIRED', '该运行缺少验证记录，请重新完成关卡。');
      }

      const persistedExpectedArenaTaskId =
        arenaPort?.getArenaTaskForOdysseyLevel(persistedLevelId) ?? null;
      const validatedSnapshot = validateStrictLegacyOfficialSnapshot(
        rawLegacySnapshot,
        persistedLevelId,
        persistedTier,
        activeRun.arenaTaskId,
        persistedExpectedArenaTaskId,
      );

      let recoveredOfficialMetrics: Record<string, unknown> | null = activeRun.officialMetrics;
      let recoveryFailureReason: string | null = validatedSnapshot
        ? null
        : '历史自动运行快照缺少完整的原始控制器配置或权限等级，无法恢复官方竞技场成绩。';

      if (!recoveryFailureReason && !recoveredOfficialMetrics && validatedSnapshot) {
        try {
          recoveredOfficialMetrics = computeOfficialOdysseyTelemetry({
            levelId: persistedLevelId,
            tier: persistedTier,
            controlMode: 'AUTO',
            controllerId: validatedSnapshot.controllerId,
            pidParams: validatedSnapshot.pidParams,
            extraParams: validatedSnapshot.extraParams,
            enableSpeedFeedback: validatedSnapshot.enableSpeedFeedback,
            enableFeedforward: validatedSnapshot.enableFeedforward,
            enableSmithPredictor: validatedSnapshot.enableSmithPredictor,
            difficultyScale: 1,
            controllerLevels: validatedSnapshot.controllerLevels,
            seedVersion: 1,
          });
        } catch (error) {
          recoveryFailureReason =
            error instanceof Error ? error.message : '历史自动运行官方遥测恢复失败。';
        }
      }

      let nextBridgeStatus: ArenaBridgeStatus = activeRun.arenaBridgeStatus;
      let arenaSubmissionId: string | undefined = activeRun.arenaSubmissionId ?? undefined;
      let bridgeReason: string | undefined;
      const updatedSummary: Record<string, unknown> = {
        ...activeRun.simulationRunSummary,
      };

      if (recoveryFailureReason || !recoveredOfficialMetrics || !validatedSnapshot) {
        nextBridgeStatus = 'failed_permanent';
        bridgeReason = recoveryFailureReason ?? '历史自动运行官方遥测恢复失败。';
        updatedSummary.arenaBridge = {
          ok: false,
          reason: bridgeReason,
          permanent: true,
          gameScorePreserved: true,
        };
      } else {
        const bridgeOutcome = await orchestrateArenaBridge({
          arenaPort,
          userId: user.id,
          studentLabel: user.name ?? '匿名学生',
          runDbId: activeRun.id,
          odysseyRunId: activeRun.odysseyRunId,
          leaseToken,
          leaseExpiresAt: nextLeaseExpiresAt(),
          levelId: persistedLevelId,
          tier: persistedTier,
          arenaTaskId: activeRun.arenaTaskId,
          publicationId: activeRun.publicationId,
          existingSubmissionId: activeRun.arenaSubmissionId,
          existingOfficialMetrics: recoveredOfficialMetrics,
          verifiedMetrics: recoveredOfficialMetrics as unknown as OdysseyMetrics,
          verifiedTrace: null,
          controllerId: validatedSnapshot.controllerId,
          pidParams: validatedSnapshot.pidParams,
          submittedAt: activeRun.createdAt,
        });
        if (bridgeOutcome.status === 'succeeded') {
          nextBridgeStatus = 'succeeded';
          arenaSubmissionId = bridgeOutcome.arenaSubmissionId;
          updatedSummary.arenaSubmissionId = arenaSubmissionId;
          updatedSummary.arenaBridge = {
            ok: true,
            submissionId: arenaSubmissionId,
            gameScorePreserved: true,
          };
        } else {
          nextBridgeStatus = bridgeOutcome.status;
          bridgeReason = bridgeOutcome.reason;
          updatedSummary.arenaBridge = {
            ok: false,
            reason: bridgeOutcome.reason,
            permanent: bridgeOutcome.status === 'failed_permanent',
            gameScorePreserved: true,
          };
        }
      }

      const completedAt = activeRun.completedAt ?? new Date();
      await finalizeRunWithLease({
        runDbId: activeRun.id,
        simulationRunId: activeRun.simulationRunId,
        leaseToken,
        completedAt,
        arenaBridgeStatus: nextBridgeStatus,
        arenaSubmissionId: arenaSubmissionId ?? null,
        simulationRunSummary: updatedSummary,
      });
      leaseReleased = true;

      const storedMetrics = (
        isRecord(activeRun.traceSummaryMetrics.metrics)
          ? activeRun.traceSummaryMetrics.metrics
          : recoveredOfficialMetrics ?? {}
      ) as OdysseyMetrics & Record<string, unknown>;
      return buildCompletedResult({
        run: activeRun,
        metrics: storedMetrics,
        arenaBridgeStatus: nextBridgeStatus,
        arenaBridgeReason: bridgeReason,
        arenaSubmissionId,
        creditsEarned: 0,
        completedAt,
      });
    }

    if (!verifiedRun) {
      if (!persistedTrace) {
        if (
          activeRun.arenaTaskId
          && activeRun.arenaBridgeStatus !== 'succeeded'
          && activeRun.arenaBridgeStatus !== 'failed_permanent'
        ) {
          const reason = '该历史运行缺少可验证的轨迹与完整自动快照，无法恢复竞技场官方成绩。';
          const completedAt = activeRun.completedAt ?? new Date();
          await finalizeRunWithLease({
            runDbId: activeRun.id,
            simulationRunId: activeRun.simulationRunId,
            leaseToken,
            completedAt,
            arenaBridgeStatus: 'failed_permanent',
            arenaSubmissionId: activeRun.arenaSubmissionId ?? null,
            simulationRunSummary: {
              ...activeRun.simulationRunSummary,
              arenaBridge: {
                ok: false,
                reason,
                permanent: true,
                gameScorePreserved: true,
              },
            },
          });
          leaseReleased = true;
          return buildCompletedResult({
            run: activeRun,
            metrics: (
              isRecord(activeRun.traceSummaryMetrics.metrics)
                ? activeRun.traceSummaryMetrics.metrics
                : {}
            ) as OdysseyMetrics & Record<string, unknown>,
            arenaBridgeStatus: 'failed_permanent',
            arenaBridgeReason: reason,
            creditsEarned: 0,
            completedAt,
          });
        }
        return failure('ODYSSEY_INPUT_REQUIRED', '该运行缺少验证记录，请重新完成关卡。');
      }
      const authoritySnap = isRecord(activeRun.controllerSummary.authoritySnapshot)
        ? activeRun.controllerSummary.authoritySnapshot
        : null;
      const persistedHardware =
        effectiveArenaAssigned
          ? ARENA_STANDARD_HARDWARE_LEVELS
          : authoritySnap && isRecord(authoritySnap.hardwareLevels)
            ? normalizeHardwareLevels(authoritySnap.hardwareLevels)
            : isRecord(activeRun.controllerSummary.hardwareLevels)
              ? normalizeHardwareLevels(activeRun.controllerSummary.hardwareLevels)
              : null;
      const persistedStructures =
        effectiveArenaAssigned
          ? ARENA_OFFICIAL_STRUCTURES
          : authoritySnap && Array.isArray(authoritySnap.unlockedStructures)
            ? (authoritySnap.unlockedStructures as OdysseyStructureId[])
            : null;
      const isPersistedLegacyV1Run =
        activeRun.seedVersion === 1
        && isRecord(persistedTrace)
        && persistedTrace.version === 1;
      const persistedLegacyLevels = isPersistedLegacyV1Run
        ? readPersistedLegacyLevels(activeRun.controllerSummary, persistedTrace)
        : undefined;

      const profile =
        effectiveArenaAssigned || (persistedHardware && persistedStructures)
          ? null
          : await withOdysseyAccountLock(user.id, (tx) => findOrCreateProfile(user.id, tx));
      const replayStructures = persistedStructures ?? profile?.unlockedStructures ?? ['P'];
      const replayHardware = persistedHardware ?? profile?.hardwareLevels ?? { actuator: 1, sensor: 1, avionics: 1 };

      try {
        verifiedRun = replayOdysseyInput({
          levelId: persistedLevelId,
          tier: persistedTier,
          inputTrace: persistedTrace,
          unlockedStructures: replayStructures,
          hardwareLevels: replayHardware,
          controllerLevels: persistedLegacyLevels,
          arenaAssigned: effectiveArenaAssigned,
          allowLegacyV1: isPersistedLegacyV1Run,
        });
      } catch (error) {
        return failure(
          'ODYSSEY_INPUT_INVALID',
          error instanceof Error ? error.message : '运行验证失败，请重新完成关卡。',
        );
      }
    }

    const finalConfig = verifiedRun.trace.changes[verifiedRun.trace.changes.length - 1].config;
    const verifiedMetrics: OdysseyMetrics & Record<string, unknown> = {
      ...verifiedRun.metrics,
      gameTelemetrySource: 'server-rust-replay',
    };

    // 1. Ordinary rewards & tier progression (strictly skipped when arenaAssigned === true)
    let creditsEarned = 0;
    let firstClearBonus = 0;
    let runReward: { creditsEarned: number; firstClearBonus: number } | undefined =
      !effectiveArenaAssigned
        ? readPersistedRewardBreakdown(activeRun.simulationRunSummary)
        : undefined;
    let updatedCredits: number | undefined;
    let updatedTierProgress: Record<string, LevelTier> | undefined;

    if (!effectiveArenaAssigned && !activeRun.creditAppliedAt) {
      const baseCreditsEarned = Math.floor(activeRun.score / 100);
      const rewardResult = await applyRunRewardsInLock({
        userId: user.id,
        runDbId: activeRun.id,
        simulationRunId: activeRun.simulationRunId,
        simulationRunSummary: activeRun.simulationRunSummary,
        leaseToken,
        leaseExpiresAt: nextLeaseExpiresAt(),
        levelId: persistedLevelId,
        tier: persistedTier,
        creditsEarned: baseCreditsEarned,
      });
      creditsEarned = rewardResult.creditsEarned ?? baseCreditsEarned;
      firstClearBonus = rewardResult.firstClearBonus ?? 0;
      runReward = { creditsEarned, firstClearBonus };
      updatedCredits = rewardResult.credits;
      updatedTierProgress = rewardResult.tierProgress;
    }

    // 2. Arena bridge orchestration (isolated from ordinary credits & progression)
    let nextArenaBridgeStatus: ArenaBridgeStatus = activeRun.arenaBridgeStatus;
    let arenaBridgeReason: string | undefined = readArenaBridgeReason(activeRun.simulationRunSummary);
    let arenaSubmissionId: string | undefined = activeRun.arenaSubmissionId ?? undefined;
    const updatedSummary: Record<string, unknown> = {
      ...activeRun.simulationRunSummary,
      score: activeRun.score,
      levelId: persistedLevelId,
      tier: persistedTier,
      metrics: verifiedMetrics,
      controllerSummary: activeRun.controllerSummary,
      arenaAssigned: activeRun.arenaAssigned,
      arenaTaskId: activeRun.arenaTaskId,
      ...(runReward
        ? {
            creditsEarned: runReward.creditsEarned,
            firstClearBonus: runReward.firstClearBonus,
            rewardBreakdown: {
              baseCredits: Math.max(0, runReward.creditsEarned - runReward.firstClearBonus),
              firstClearBonus: runReward.firstClearBonus,
              creditsEarned: runReward.creditsEarned,
            },
          }
        : {}),
    };

    if (
      activeRun.arenaTaskId
      && activeRun.arenaBridgeStatus !== 'succeeded'
      && activeRun.arenaBridgeStatus !== 'failed_permanent'
    ) {
      const pidParams = {
        kp: finalConfig.pidParams.kp,
        ki: finalConfig.pidParams.ki,
        kd: finalConfig.pidParams.kd,
      };
      const bridgeOutcome = await orchestrateArenaBridge({
        arenaPort,
        userId: user.id,
        studentLabel: user.name ?? '匿名学生',
        runDbId: activeRun.id,
        odysseyRunId: activeRun.odysseyRunId,
        leaseToken,
        leaseExpiresAt: nextLeaseExpiresAt(),
        levelId: persistedLevelId,
        tier: persistedTier,
        arenaTaskId: activeRun.arenaTaskId,
        publicationId: activeRun.publicationId,
        existingSubmissionId: activeRun.arenaSubmissionId,
        existingOfficialMetrics: activeRun.officialMetrics,
        verifiedMetrics: verifiedRun.metrics,
        verifiedTrace: verifiedRun.trace,
        controllerId: finalConfig.controllerId as BaseControllerId,
        pidParams,
        submittedAt: activeRun.createdAt,
      });

      if (bridgeOutcome.status === 'succeeded') {
        nextArenaBridgeStatus = 'succeeded';
        arenaBridgeReason = undefined;
        arenaSubmissionId = bridgeOutcome.arenaSubmissionId;
        updatedSummary.arenaSubmissionId = arenaSubmissionId;
        updatedSummary.arenaBridge = {
          ok: true,
          submissionId: arenaSubmissionId,
          gameScorePreserved: true,
        };
      } else {
        nextArenaBridgeStatus = bridgeOutcome.status;
        arenaBridgeReason = bridgeOutcome.reason;
        updatedSummary.arenaBridge = {
          ok: false,
          reason: bridgeOutcome.reason,
          permanent: bridgeOutcome.status === 'failed_permanent',
          gameScorePreserved: true,
        };
      }
    }

    // 3. Finalize completedAt & release lease immediately
    const completedAt = activeRun.completedAt ?? new Date();
    await finalizeRunWithLease({
      runDbId: activeRun.id,
      simulationRunId: activeRun.simulationRunId,
      leaseToken,
      completedAt,
      arenaBridgeStatus: nextArenaBridgeStatus,
      arenaSubmissionId: arenaSubmissionId ?? null,
      simulationRunSummary: updatedSummary,
    });
    leaseReleased = true;

    // 4. Ordinary learning fact & leaderboard cache invalidation (strictly skipped for arenaAssigned)
    if (!effectiveArenaAssigned) {
      await persistOrdinaryOdysseyEvidence({
        userId: user.id,
        role: user.role,
        simulationRunId: activeRun.simulationRunId,
        levelId: persistedLevelId,
        score: activeRun.score,
        completedAt,
        controllerSummary: activeRun.controllerSummary,
      });
      invalidateLevelLeaderboardCache(persistedLevelId);
    }

    return buildCompletedResult({
      run: activeRun,
      metrics: verifiedMetrics,
      arenaBridgeStatus: nextArenaBridgeStatus,
      arenaBridgeReason,
      arenaSubmissionId,
      creditsEarned,
      firstClearBonus,
      ...(runReward ? { runReward } : {}),
      credits: updatedCredits,
      tierProgress: updatedTierProgress,
      completedAt,
    });
  } catch (error) {
    if (error instanceof OdysseyLeaseLostError) {
      leaseReleased = true;
      return { status: 'pending', runId, retryAfterMs: PENDING_RETRY_AFTER_MS };
    }
    console.error('Failed to submit Control Odyssey run:', error);
    return failure('SCORE_SUBMISSION_FAILED', '成绩同步失败，请稍后重试。');
  } finally {
    if (ownsLease && activeRun && !leaseReleased) {
      await releaseRunLease(activeRun.id, leaseToken).catch(() => {});
    }
  }
}
