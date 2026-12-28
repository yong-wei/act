import { randomUUID } from 'node:crypto';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_ODYSSEY_LEVELS,
  CONTROL_SHOP_CONFIG,
  calculateOdysseyScore,
  getLevelConfigById,
  resolveLevelUnlock,
  resolveTierUnlock,
} from '../domain/public-api';
import { replayOdysseyInput } from '../domain/official-simulation';
import type {
  ArenaBridgeStatus,
  BaseControllerId,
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
  };
}

function buildCompletedResult(input: {
  run: PersistedOdysseyRunRecord;
  metrics: OdysseyMetrics & Record<string, unknown>;
  arenaBridgeStatus: ArenaBridgeStatus;
  arenaSubmissionId?: string;
  creditsEarned: number;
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
    ...(input.arenaSubmissionId ? { arenaSubmissionId: input.arenaSubmissionId } : {}),
    creditsEarned: input.creditsEarned,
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

  try {
    let activeRun = await findRunByUserAndRunId(user.id, runId);
    let verifiedRun: ReturnType<typeof replayOdysseyInput> | null = null;
    let ownsLease = false;

    if (activeRun) {
      const completedArenaAssigned = activeRun.arenaAssigned || Boolean(activeRun.arenaTaskId);
      if (!needsRunProcessing(activeRun)) {
        if (!completedArenaAssigned && activeRun.completedAt) {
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
        return buildCompletedResult({
          run: activeRun,
          metrics: storedMetrics,
          arenaBridgeStatus: activeRun.arenaBridgeStatus,
          arenaSubmissionId: activeRun.arenaSubmissionId ?? undefined,
          creditsEarned: 0,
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

      try {
        verifiedRun = replayOdysseyInput({
          levelId,
          tier: payload.tier,
          inputTrace: payload.inputTrace,
          unlockedStructures: isArenaAssigned
            ? ARENA_OFFICIAL_STRUCTURES
            : permission!.profile.unlockedStructures,
          hardwareLevels: isArenaAssigned
            ? ARENA_STANDARD_HARDWARE_LEVELS
            : permission!.profile.hardwareLevels,
          arenaAssigned: isArenaAssigned,
          allowLegacyV1: true,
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
      const controllerSummary = buildControllerSummary(finalConfig);
      const ghostSamples = sanitizeGhostSamples(payload.ghostSamples);
      const publicationId = requestedPublicationId;

      const created = await createRunWithLease({
        userId: user.id,
        odysseyRunId: runId,
        levelId,
        tier: payload.tier,
        score: authoritativeScore,
        difficultyScale: finalConfig.difficultyScale,
        seedVersion: verifiedRun.trace.seedVersion ?? (verifiedRun.trace.version === 2 ? 2 : 1),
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
          return buildCompletedResult({
            run: raced,
            metrics: storedMetrics,
            arenaBridgeStatus: raced.arenaBridgeStatus,
            arenaSubmissionId: raced.arenaSubmissionId ?? undefined,
            creditsEarned: 0,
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

    const persistedTier: LevelTier = isLevelTier(activeRun.tier) ? activeRun.tier : 'bronze';
    const persistedLevelId = getLevelConfigById(activeRun.levelId).id;
    const effectiveArenaAssigned = activeRun.arenaAssigned || Boolean(activeRun.arenaTaskId);

    if (!verifiedRun) {
      const persistedTrace = activeRun.traceSummaryMetrics.inputTrace;
      if (!persistedTrace) {
        return failure('ODYSSEY_INPUT_REQUIRED', '该运行缺少验证记录，请重新完成关卡。');
      }
      const profile = effectiveArenaAssigned
        ? null
        : await withOdysseyAccountLock(user.id, (tx) => findOrCreateProfile(user.id, tx));
      try {
        verifiedRun = replayOdysseyInput({
          levelId: persistedLevelId,
          tier: persistedTier,
          inputTrace: persistedTrace,
          unlockedStructures: effectiveArenaAssigned
            ? ARENA_OFFICIAL_STRUCTURES
            : profile!.unlockedStructures,
          hardwareLevels: effectiveArenaAssigned
            ? ARENA_STANDARD_HARDWARE_LEVELS
            : profile!.hardwareLevels,
          arenaAssigned: effectiveArenaAssigned,
          allowLegacyV1: true,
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
    let updatedCredits: number | undefined;
    let updatedTierProgress: Record<string, LevelTier> | undefined;

    if (!effectiveArenaAssigned && !activeRun.creditAppliedAt) {
      creditsEarned = Math.floor(activeRun.score / 100);
      const rewardResult = await applyRunRewardsInLock({
        userId: user.id,
        runDbId: activeRun.id,
        leaseToken,
        leaseExpiresAt: nextLeaseExpiresAt(),
        levelId: persistedLevelId,
        tier: persistedTier,
        creditsEarned,
      });
      updatedCredits = rewardResult.credits;
      updatedTierProgress = rewardResult.tierProgress;
    }

    // 2. Arena bridge orchestration (isolated from ordinary credits & progression)
    let nextArenaBridgeStatus: ArenaBridgeStatus = activeRun.arenaBridgeStatus;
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
        arenaSubmissionId = bridgeOutcome.arenaSubmissionId;
        updatedSummary.arenaSubmissionId = arenaSubmissionId;
        updatedSummary.arenaBridge = {
          ok: true,
          submissionId: arenaSubmissionId,
          gameScorePreserved: true,
        };
      } else {
        nextArenaBridgeStatus = bridgeOutcome.status;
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
      arenaSubmissionId,
      creditsEarned,
      credits: updatedCredits,
      tierProgress: updatedTierProgress,
      completedAt,
    });
  } catch (error) {
    if (error instanceof OdysseyLeaseLostError) {
      return { status: 'pending', runId, retryAfterMs: PENDING_RETRY_AFTER_MS };
    }
    console.error('Failed to submit Control Odyssey run:', error);
    return failure('SCORE_SUBMISSION_FAILED', '成绩同步失败，请稍后重试。');
  }
}
