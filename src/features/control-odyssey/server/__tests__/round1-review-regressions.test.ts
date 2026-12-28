import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OdysseyInputTrace, OdysseyRunConfig } from '@/lib/control-engine/odyssey-types';

const repoMocks = vi.hoisted(() => ({
  applyRunRewardsInLock: vi.fn(),
  claimRunLease: vi.fn(),
  createRunWithLease: vi.fn(),
  finalizeRunWithLease: vi.fn(),
  findOrCreateProfile: vi.fn(),
  findRunByUserAndRunId: vi.fn(),
  persistOrdinaryOdysseyEvidence: vi.fn(),
  queryBestScores: vi.fn(),
  releaseRunLease: vi.fn(),
  saveRunOfficialMetrics: vi.fn(),
  withOdysseyAccountLock: vi.fn(),
  queryAiHistory: vi.fn(),
  queryTopControlConfigs: vi.fn(),
  upsertAiHistory: vi.fn(),
  reserveAiAdviceRequest: vi.fn(),
  completeAiAdviceRequest: vi.fn(),
  refundAiAdviceRequest: vi.fn(),
}));

const accountMocks = vi.hoisted(() => ({
  reserveAiCredits: vi.fn(),
  refundAiCredits: vi.fn(),
}));

const aiClientMocks = vi.hoisted(() => ({
  generateOdysseyAiAdvice: vi.fn(),
}));

const simMocks = vi.hoisted(() => ({
  replayOdysseyInput: vi.fn(),
  computeOfficialOdysseyTelemetry: vi.fn(),
}));

vi.mock('../../adapters/prisma-repository', async () => {
  const actual = await vi.importActual<typeof import('../../adapters/prisma-repository')>(
    '../../adapters/prisma-repository',
  );
  return {
    ...actual,
    applyRunRewardsInLock: repoMocks.applyRunRewardsInLock,
    claimRunLease: repoMocks.claimRunLease,
    createRunWithLease: repoMocks.createRunWithLease,
    finalizeRunWithLease: repoMocks.finalizeRunWithLease,
    findOrCreateProfile: repoMocks.findOrCreateProfile,
    findRunByUserAndRunId: repoMocks.findRunByUserAndRunId,
    persistOrdinaryOdysseyEvidence: repoMocks.persistOrdinaryOdysseyEvidence,
    queryBestScores: repoMocks.queryBestScores,
    releaseRunLease: repoMocks.releaseRunLease,
    saveRunOfficialMetrics: repoMocks.saveRunOfficialMetrics,
    withOdysseyAccountLock: repoMocks.withOdysseyAccountLock,
    queryAiHistory: repoMocks.queryAiHistory,
    queryTopControlConfigs: repoMocks.queryTopControlConfigs,
    upsertAiHistory: repoMocks.upsertAiHistory,
    reserveAiAdviceRequest: repoMocks.reserveAiAdviceRequest,
    completeAiAdviceRequest: repoMocks.completeAiAdviceRequest,
    refundAiAdviceRequest: repoMocks.refundAiAdviceRequest,
  };
});

vi.mock('../account-service', async () => {
  const actual = await vi.importActual<typeof import('../account-service')>('../account-service');
  return {
    ...actual,
    reserveAiCredits: accountMocks.reserveAiCredits,
    refundAiCredits: accountMocks.refundAiCredits,
  };
});

vi.mock('../../adapters/ai-advisor-client', async () => {
  const actual = await vi.importActual<typeof import('../../adapters/ai-advisor-client')>(
    '../../adapters/ai-advisor-client',
  );
  return {
    ...actual,
    generateOdysseyAiAdvice: aiClientMocks.generateOdysseyAiAdvice,
  };
});

vi.mock('../../domain/official-simulation', () => ({
  replayOdysseyInput: simMocks.replayOdysseyInput,
  computeOfficialOdysseyTelemetry: simMocks.computeOfficialOdysseyTelemetry,
}));

import { sanitizeGhostSamples } from '../../adapters/prisma-repository';
import { orchestrateArenaBridge } from '../arena-bridge-orchestrator';
import { submitOdysseyRun } from '../run-submission-service';
import {
  AiAdviceConflictError,
  AiAdviceGenerationError,
  requestOdysseyAiAdvice,
} from '../ai-advisor-service';
import {
  shouldOfferOdysseySyncRetry,
  synchronizeOdysseySubmission,
} from '@/resources/interactive-learning/control-odyssey/submission-recovery';

const baseConfig: OdysseyRunConfig = {
  controlMode: 'AUTO',
  controllerId: 'P',
  pidParams: { kp: 1.6, ki: 0, kd: 0 },
  extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0, smithDelay: 0 },
  enableSpeedFeedback: false,
  enableFeedforward: false,
  enableSmithPredictor: false,
  difficultyScale: 1,
};

const baseMetrics = {
  maxOvershoot: 0,
  avgRelativeError: 10,
  steadyError: 0,
  settlingTime: 2.8,
  controlEnergy: 0.5,
  controlSmoothness: 0.2,
};

describe('Control Odyssey v2 Round 1 review regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repoMocks.withOdysseyAccountLock.mockImplementation(async (_uid: string, fn: (tx: unknown) => Promise<unknown>) =>
      fn({}),
    );
    repoMocks.releaseRunLease.mockResolvedValue(undefined);
    repoMocks.finalizeRunWithLease.mockResolvedValue(undefined);
    repoMocks.saveRunOfficialMetrics.mockResolvedValue(undefined);
    repoMocks.persistOrdinaryOdysseyEvidence.mockResolvedValue(undefined);
    repoMocks.queryTopControlConfigs.mockResolvedValue([]);
  });

  it('R02: orchestrateArenaBridge rejects non-standard difficultyScale and mid-flight parameter changes', async () => {
    const bridgeSubmission = vi.fn();
    const arenaPort = {
      getArenaTaskForOdysseyLevel: () => 'task-odyssey-level-one-growth',
      resolveAccessiblePublication: vi.fn(),
      findExistingSubmission: vi.fn().mockResolvedValue(null),
      bridgeSubmission,
    };

    const nonStdDifficulty: OdysseyInputTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [{ step: 0, command: 0, config: { ...baseConfig, difficultyScale: 1.3 } }],
    };
    const r1 = await orchestrateArenaBridge({
      arenaPort,
      userId: 'u1',
      studentLabel: '学生A',
      runDbId: 'run-1',
      odysseyRunId: 'od-1',
      leaseToken: 'lt-1',
      leaseExpiresAt: new Date(Date.now() + 30_000),
      levelId: 'level-1',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      publicationId: null,
      existingSubmissionId: null,
      existingOfficialMetrics: null,
      verifiedMetrics: baseMetrics,
      verifiedTrace: nonStdDifficulty,
      controllerId: 'P',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      submittedAt: new Date(),
    });
    expect(r1.status).toBe('failed_permanent');
    expect(bridgeSubmission).not.toHaveBeenCalled();

    const midFlightTune: OdysseyInputTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [
        { step: 0, command: 0, config: baseConfig },
        { step: 300, command: 0, config: { ...baseConfig, pidParams: { kp: 2.0, ki: 0, kd: 0 } } },
      ],
    };
    const r2 = await orchestrateArenaBridge({
      arenaPort,
      userId: 'u1',
      studentLabel: '学生A',
      runDbId: 'run-2',
      odysseyRunId: 'od-2',
      leaseToken: 'lt-2',
      leaseExpiresAt: new Date(Date.now() + 30_000),
      levelId: 'level-1',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      publicationId: null,
      existingSubmissionId: null,
      existingOfficialMetrics: null,
      verifiedMetrics: baseMetrics,
      verifiedTrace: midFlightTune,
      controllerId: 'P',
      pidParams: { kp: 2.0, ki: 0, kd: 0 },
      submittedAt: new Date(),
    });
    expect(r2.status).toBe('failed_permanent');
    expect(bridgeSubmission).not.toHaveBeenCalled();
  });

  it('R04: completed trace-less legacy historical run does not emit new ordinary learning evidence', async () => {
    repoMocks.findRunByUserAndRunId.mockResolvedValue({
      id: 'cor-legacy',
      simulationRunId: 'sr-legacy',
      userId: 'u1',
      odysseyRunId: 'legacy:log1',
      levelId: 'level-1',
      tier: 'bronze',
      score: 9000,
      difficultyScale: 1,
      seedVersion: 1,
      arenaAssigned: false,
      arenaTaskId: null,
      publicationId: null,
      arenaSubmissionId: null,
      arenaBridgeStatus: 'not_applicable',
      completedAt: new Date('2026-06-01T00:00:00Z'),
      creditAppliedAt: new Date('2026-06-01T00:00:00Z'),
      leaseToken: null,
      leaseExpiresAt: null,
      controllerSummary: {},
      officialMetrics: null,
      createdAt: new Date('2026-06-01T00:00:00Z'),
      simulationRunSummary: { legacyHistoricalNoTrace: true, metrics: baseMetrics },
      traceSummaryMetrics: { inputTrace: null, metrics: baseMetrics },
    });

    const res = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'legacy:log1', tier: 'bronze' },
    });
    expect(res.status).toBe('completed');
    expect(repoMocks.persistOrdinaryOdysseyEvidence).not.toHaveBeenCalled();
  });

  it('R05: trace-less legacy AUTO Arena run recovers official submission from persisted snapshot only', async () => {
    const legacyAutoRun = {
      id: 'cor-arena-legacy',
      simulationRunId: 'sr-arena-legacy',
      userId: 'u1',
      odysseyRunId: 'legacy-auto-1',
      levelId: 'level-1',
      tier: 'bronze',
      score: 9500,
      difficultyScale: 1,
      seedVersion: 1,
      arenaAssigned: false,
      arenaTaskId: 'task-odyssey-level-one-growth',
      publicationId: null,
      arenaSubmissionId: null,
      arenaBridgeStatus: 'failed_retryable' as const,
      completedAt: new Date('2026-06-01T00:00:00Z'),
      creditAppliedAt: new Date('2026-06-01T00:00:00Z'),
      leaseToken: null,
      leaseExpiresAt: null,
      controllerSummary: {
        legacyControllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
        legacyOfficialSnapshot: {
          controlMode: 'AUTO',
          controllerId: 'P',
          pidParams: { kp: 1.6, ki: 0, kd: 0 },
          difficultyScale: 1,
          controllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
        },
      },
      officialMetrics: null,
      createdAt: new Date('2026-06-01T00:00:00Z'),
      simulationRunSummary: { legacyHistoricalNoTrace: true, metrics: baseMetrics },
      traceSummaryMetrics: { inputTrace: null, metrics: baseMetrics },
    };

    repoMocks.findRunByUserAndRunId.mockResolvedValue(legacyAutoRun);
    repoMocks.claimRunLease.mockResolvedValue({ claimed: true, run: legacyAutoRun });
    simMocks.computeOfficialOdysseyTelemetry.mockReturnValue({
      ...baseMetrics,
      officialTelemetrySource: 'server-rust-simulation',
    });

    const bridgeSubmission = vi.fn().mockResolvedValue({
      ok: true,
      duplicate: false,
      submissionId: 'sub-recovered-1',
    });
    const res = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: {
        runId: 'legacy-auto-1',
        tier: 'bronze',
        // Attempted client override must be ignored
        pidParams: { kp: 9.9, ki: 0, kd: 0 },
        arenaTaskId: 'task-odyssey-level-one-growth',
      },
      arenaPort: {
        getArenaTaskForOdysseyLevel: () => 'task-odyssey-level-one-growth',
        resolveAccessiblePublication: vi.fn(),
        findExistingSubmission: vi.fn().mockResolvedValue(null),
        bridgeSubmission,
      },
    });

    expect(res.status).toBe('completed');
    if (res.status === 'completed') {
      expect(res.arenaSubmissionId).toBe('sub-recovered-1');
      expect(res.creditsEarned).toBe(0);
    }
    expect(simMocks.computeOfficialOdysseyTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        pidParams: { kp: 1.6, ki: 0, kd: 0 },
        seedVersion: 1,
      }),
    );
    expect(repoMocks.applyRunRewardsInLock).not.toHaveBeenCalled();
    expect(repoMocks.persistOrdinaryOdysseyEvidence).not.toHaveBeenCalled();
  });

  it('R06: bronze clear (tierProgress=silver) blocks skipping straight to gold', async () => {
    repoMocks.findRunByUserAndRunId.mockResolvedValue(null);
    repoMocks.findOrCreateProfile.mockResolvedValue({
      credits: 100,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      tierProgress: { 'level-1': 'silver' },
      legacyMigrationNotice: null,
    });
    repoMocks.queryBestScores.mockResolvedValue({
      'level-1': { overall: 9500, tiers: { bronze: 9500 } },
    });

    const res = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: {
        runId: 'skip-gold-1',
        tier: 'gold',
        inputTrace: { version: 2, totalSteps: 1160, changes: [{ step: 0, command: 0, config: baseConfig }] },
      },
    });
    expect(res.status).toBe('failed');
    if (res.status === 'failed') {
      expect(res.errorCode).toBe('ODYSSEY_LEVEL_LOCKED');
    }
  });

  it('R08 & R09: conflict takeover replays persisted run with persisted hardware snapshot and releases lease on error', async () => {
    const firstPersistedTrace: OdysseyInputTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [{ step: 0, command: 0, config: baseConfig }],
    };
    const firstPersistedRun = {
      id: 'cor-first',
      simulationRunId: 'sr-first',
      userId: 'u1',
      odysseyRunId: 'race-run-1',
      levelId: 'level-1',
      tier: 'bronze',
      score: 9400,
      difficultyScale: 1,
      seedVersion: 2,
      arenaAssigned: false,
      arenaTaskId: null,
      publicationId: null,
      arenaSubmissionId: null,
      arenaBridgeStatus: 'not_applicable' as const,
      completedAt: null,
      creditAppliedAt: null,
      leaseToken: null,
      leaseExpiresAt: null,
      controllerSummary: {
        authoritySnapshot: {
          unlockedStructures: ['P'],
          hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
          arenaAssigned: false,
          seedVersion: 2,
        },
      },
      officialMetrics: null,
      createdAt: new Date(),
      simulationRunSummary: {},
      traceSummaryMetrics: { inputTrace: firstPersistedTrace },
    };

    repoMocks.findRunByUserAndRunId
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(firstPersistedRun);
    repoMocks.findOrCreateProfile.mockResolvedValue({
      credits: 100,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 5, sensor: 5, avionics: 5 }, // upgraded later!
      tierProgress: { 'level-1': 'silver' },
      legacyMigrationNotice: null,
    });
    repoMocks.queryBestScores.mockResolvedValue({
      'level-1': { overall: 9500, tiers: { bronze: 9500 } },
    });
    repoMocks.createRunWithLease.mockResolvedValue({ created: false });
    repoMocks.claimRunLease.mockResolvedValue({ claimed: true, run: firstPersistedRun });
    repoMocks.applyRunRewardsInLock.mockResolvedValue({
      creditAppliedAt: new Date(),
      credits: 194,
      tierProgress: { 'level-1': 'silver' },
    });

    // Request #2's initial replay returns silver 2.78s, then conflict takeover must replay firstPersistedRun (bronze, sensor Lv1)
    simMocks.replayOdysseyInput
      .mockReturnValueOnce({
        metrics: { ...baseMetrics, settlingTime: 2.78 },
        trace: { version: 2, totalSteps: 1160, changes: [{ step: 0, command: 0, config: baseConfig }] },
        finalState: {},
      })
      .mockReturnValueOnce({
        metrics: { ...baseMetrics, settlingTime: 2.8 },
        trace: firstPersistedTrace,
        finalState: {},
      });

    const res = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: {
        runId: 'race-run-1',
        tier: 'silver',
        inputTrace: { version: 2, totalSteps: 1160, changes: [{ step: 0, command: 0, config: baseConfig }] },
      },
    });

    expect(res.status).toBe('completed');
    expect(simMocks.replayOdysseyInput).toHaveBeenCalledTimes(2);
    expect(simMocks.replayOdysseyInput.mock.calls[1][0]).toMatchObject({
      tier: 'bronze',
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
    });

    // Verify early failure while holding lease releases lease immediately
    vi.clearAllMocks();
    repoMocks.releaseRunLease.mockResolvedValue(undefined);
    const missingTraceRun = {
      ...firstPersistedRun,
      traceSummaryMetrics: { inputTrace: null },
    };
    repoMocks.findRunByUserAndRunId.mockResolvedValue(missingTraceRun);
    repoMocks.claimRunLease.mockResolvedValue({ claimed: true, run: missingTraceRun });

    const failed = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'race-run-1', tier: 'bronze' },
    });
    expect(failed.status).toBe('failed');
    expect(repoMocks.releaseRunLease).toHaveBeenCalledTimes(1);
  });

  it('R10 & R11 & F07: AI refunds atomically on invalid params, rejects durable cross-instance conflict, and returns durable cached requestId', async () => {
    repoMocks.findOrCreateProfile.mockResolvedValue({
      credits: 100,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      tierProgress: {},
      legacyMigrationNotice: null,
    });
    repoMocks.reserveAiAdviceRequest.mockResolvedValueOnce({
      kind: 'reserved',
      requestDbId: 'aireq-bad',
      leaseToken: 'lease-bad-1',
      remainingCredits: 80,
    });
    repoMocks.refundAiAdviceRequest.mockResolvedValueOnce({
      refunded: true,
      credits: 100,
    });
    aiClientMocks.generateOdysseyAiAdvice.mockResolvedValueOnce({
      content: '仅文字无参数',
      rawRecommendedParams: null,
    });

    await expect(
      requestOdysseyAiAdvice('u-ai-1', {
        levelId: 'level-1',
        tier: 'bronze',
        contextType: 'config',
        requestId: 'req-bad-json',
      }),
    ).rejects.toBeInstanceOf(AiAdviceGenerationError);

    expect(repoMocks.refundAiAdviceRequest).toHaveBeenCalledTimes(1);
    expect(repoMocks.completeAiAdviceRequest).not.toHaveBeenCalled();

    // Durable DB-backed conflict & cached idempotent replay (independent of process memory)
    vi.clearAllMocks();
    repoMocks.withOdysseyAccountLock.mockImplementation(async (_uid: string, fn: (tx: unknown) => Promise<unknown>) =>
      fn({}),
    );
    repoMocks.findOrCreateProfile.mockResolvedValue({
      credits: 100,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      tierProgress: {},
      legacyMigrationNotice: null,
    });
    repoMocks.queryTopControlConfigs.mockResolvedValue([]);
    repoMocks.reserveAiAdviceRequest
      .mockResolvedValueOnce({ kind: 'reserved', requestDbId: 'aireq-1', leaseToken: 'lease-tok-1', remainingCredits: 80 })
      .mockResolvedValueOnce({ kind: 'conflict' });
    repoMocks.completeAiAdviceRequest.mockImplementationOnce(async ({ buildResponse }) => {
      const saved = { content: '## 推荐\nKp=1.6', updatedAt: '2026-12-28T00:00:00.000Z' };
      return { saved, response: buildResponse(saved) };
    });

    let resolveLlm!: (value: { content: string; rawRecommendedParams: unknown }) => void;
    aiClientMocks.generateOdysseyAiAdvice.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLlm = resolve;
        }),
    );

    const firstPromise = requestOdysseyAiAdvice('u-ai-2', {
      levelId: 'level-1',
      tier: 'bronze',
      contextType: 'config',
      requestId: 'req-unique-1',
    });
    await expect(
      requestOdysseyAiAdvice('u-ai-2', {
        levelId: 'level-1',
        tier: 'bronze',
        contextType: 'config',
        requestId: 'req-unique-2',
      }),
    ).rejects.toBeInstanceOf(AiAdviceConflictError);

    resolveLlm({
      content: '## 推荐\nKp=1.6',
      rawRecommendedParams: { controllerId: 'P', pidParams: { kp: 1.6, ki: 0, kd: 0 } },
    });
    const firstResult = await firstPromise;
    expect(firstResult.recommendedParams?.pidParams.kp).toBe(1.6);

    // Retry with same requestId hits durable cached response without calling LLM again
    repoMocks.reserveAiAdviceRequest.mockResolvedValueOnce({
      kind: 'cached',
      response: firstResult as unknown as Record<string, unknown>,
    });
    const retryResult = await requestOdysseyAiAdvice('u-ai-2', {
      levelId: 'level-1',
      tier: 'bronze',
      contextType: 'config',
      requestId: 'req-unique-1',
    });
    expect(retryResult).toEqual(firstResult);
    expect(aiClientMocks.generateOdysseyAiAdvice).toHaveBeenCalledTimes(1);
  });

  it('F01 & F05: rejects new v1 trace bypass on both ordinary & Arena runs, and rejects incomplete/unknown-level legacy Arena snapshots', async () => {
    repoMocks.findRunByUserAndRunId.mockResolvedValue(null);
    repoMocks.findOrCreateProfile.mockResolvedValue({
      credits: 100,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      tierProgress: { 'level-1': 'bronze' },
      legacyMigrationNotice: null,
    });
    repoMocks.queryBestScores.mockResolvedValue({});

    const v1Trace = {
      version: 1 as const,
      totalSteps: 1160,
      changes: [{ step: 0, command: 0, config: { ...baseConfig, pidParams: { kp: 12, ki: 0, kd: 0 } } }],
    };

    const ordinaryBypass = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'new-v1-ordinary', tier: 'bronze', inputTrace: v1Trace },
    });
    expect(ordinaryBypass.status).toBe('failed');
    expect(simMocks.replayOdysseyInput).not.toHaveBeenCalled();

    const mockArenaPort = {
      getArenaTaskForOdysseyLevel: (lvl: string) =>
        lvl === 'level-1' ? 'task-odyssey-level-one-growth' : undefined,
      resolveAccessiblePublication: vi.fn(),
      findExistingSubmission: vi.fn().mockResolvedValue(null),
      bridgeSubmission: vi.fn(),
    };

    const arenaBypass = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: {
        runId: 'new-v1-arena',
        tier: 'bronze',
        arenaAssigned: true,
        arenaTaskId: 'task-odyssey-level-one-growth',
        inputTrace: v1Trace,
      },
      arenaPort: mockArenaPort,
    });
    expect(arenaBypass.status).toBe('failed');
    expect(simMocks.replayOdysseyInput).not.toHaveBeenCalled();

    // F05: persisted run with unknown levelId must NOT fall back to level-1
    const badLevelRun = {
      id: 'cor-bad-lvl',
      simulationRunId: 'sr-bad-lvl',
      userId: 'u1',
      odysseyRunId: 'legacy-bad-lvl',
      levelId: 'unknown-level-999',
      tier: 'bronze',
      score: 12000,
      difficultyScale: 1,
      seedVersion: 1,
      arenaAssigned: true,
      arenaTaskId: 'task-odyssey-level-one-growth',
      publicationId: 'pub-1',
      arenaSubmissionId: null,
      arenaBridgeStatus: 'failed_retryable' as const,
      completedAt: new Date(),
      creditAppliedAt: new Date(),
      leaseToken: 'lease-bad',
      leaseExpiresAt: new Date(Date.now() + 30000),
      controllerSummary: {
        legacyOfficialSnapshot: {
          controlMode: 'AUTO',
          controllerId: 'P',
          pidParams: { kp: 1.6, ki: 0, kd: 0 },
          controllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
        },
      },
      officialMetrics: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      simulationRunSummary: { legacyHistoricalNoTrace: true },
      traceSummaryMetrics: { inputTrace: null, metrics: {} },
    };
    repoMocks.findRunByUserAndRunId.mockResolvedValueOnce(badLevelRun);
    repoMocks.claimRunLease.mockResolvedValueOnce({ claimed: true, run: badLevelRun });
    repoMocks.finalizeRunWithLease.mockResolvedValueOnce(undefined);

    const badLevelRes = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'legacy-bad-lvl', tier: 'bronze', arenaAssigned: true, arenaTaskId: 'task-odyssey-level-one-growth' },
      arenaPort: mockArenaPort,
    });
    expect(badLevelRes).toMatchObject({ status: 'completed', arenaBridgeStatus: 'failed_permanent' });
    expect(simMocks.computeOfficialOdysseyTelemetry).not.toHaveBeenCalled();

    // F05: trace-less legacy snapshot missing pidParams.kp or controllerLevels must fail permanently
    const incompleteSnapRun = {
      ...badLevelRun,
      id: 'cor-incomplete-snap',
      odysseyRunId: 'legacy-incomplete-snap',
      levelId: 'level-1',
      controllerSummary: {
        legacyControllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
        legacyOfficialSnapshot: {
          controlMode: 'AUTO',
          controllerId: 'P',
          pidParams: {},
        },
      },
    };
    repoMocks.findRunByUserAndRunId.mockResolvedValueOnce(incompleteSnapRun);
    repoMocks.claimRunLease.mockResolvedValueOnce({ claimed: true, run: incompleteSnapRun });
    repoMocks.finalizeRunWithLease.mockResolvedValueOnce(undefined);

    const incompleteRes = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'legacy-incomplete-snap', tier: 'bronze', arenaAssigned: true, arenaTaskId: 'task-odyssey-level-one-growth' },
      arenaPort: mockArenaPort,
    });
    expect(incompleteRes).toMatchObject({ status: 'completed', arenaBridgeStatus: 'failed_permanent' });
    expect(simMocks.computeOfficialOdysseyTelemetry).not.toHaveBeenCalled();

    // G04: snapshot missing explicit difficultyScale or out-of-range level (P=99) or SMITH without smithDelay must fail_permanent
    const badSmithSnapRun = {
      ...badLevelRun,
      id: 'cor-bad-smith',
      odysseyRunId: 'legacy-bad-smith',
      levelId: 'level-1',
      controllerSummary: {
        legacyOfficialSnapshot: {
          controlMode: 'AUTO',
          controllerId: 'P',
          pidParams: { kp: 1.6, ki: 0, kd: 0 },
          difficultyScale: 1,
          enableSmithPredictor: true,
          controllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 2 },
        },
      },
    };
    repoMocks.findRunByUserAndRunId.mockResolvedValueOnce(badSmithSnapRun);
    repoMocks.claimRunLease.mockResolvedValueOnce({ claimed: true, run: badSmithSnapRun });
    repoMocks.finalizeRunWithLease.mockResolvedValueOnce(undefined);
    const badSmithRes = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'legacy-bad-smith', tier: 'bronze', arenaAssigned: true, arenaTaskId: 'task-odyssey-level-one-growth' },
      arenaPort: mockArenaPort,
    });
    expect(badSmithRes).toMatchObject({ status: 'completed', arenaBridgeStatus: 'failed_permanent' });
    expect(simMocks.computeOfficialOdysseyTelemetry).not.toHaveBeenCalled();

    // G05: trace-less pending Arena run without legacyOfficialSnapshot converges to failed_permanent
    const pendingNoSnapRun = {
      ...badLevelRun,
      id: 'cor-no-snap',
      odysseyRunId: 'legacy-no-snap',
      levelId: 'level-1',
      arenaBridgeStatus: 'pending' as const,
      controllerSummary: {},
    };
    repoMocks.findRunByUserAndRunId.mockResolvedValueOnce(pendingNoSnapRun);
    repoMocks.claimRunLease.mockResolvedValueOnce({ claimed: true, run: pendingNoSnapRun });
    repoMocks.finalizeRunWithLease.mockResolvedValueOnce(undefined);
    const noSnapRes = await submitOdysseyRun({
      user: { id: 'u1', name: '学生A', role: 'STUDENT' },
      levelId: 'level-1',
      payload: { runId: 'legacy-no-snap', tier: 'bronze', arenaAssigned: true, arenaTaskId: 'task-odyssey-level-one-growth' },
      arenaPort: mockArenaPort,
    });
    expect(noSnapRes).toMatchObject({ status: 'completed', arenaBridgeStatus: 'failed_permanent' });
    expect(repoMocks.finalizeRunWithLease).toHaveBeenCalledWith(
      expect.objectContaining({ arenaBridgeStatus: 'failed_permanent' }),
    );
  });

  it('R15 & R17: sanitizeGhostSamples keeps full 3000m endpoint and submission-recovery disables retry on failed_permanent', async () => {
    const fullPoints = Array.from({ length: 1160 }, (_, idx) => ({
      distance: 100 + ((idx + 1) / 1160) * 2900,
      y: 200,
      r: 200,
      time: (idx + 1) / 60,
    }));
    const sampled = sanitizeGhostSamples(fullPoints);
    expect(sampled.length).toBeLessThanOrEqual(241);
    expect(sampled[sampled.length - 1].distance).toBeCloseTo(3000, 6);

    const synced = await synchronizeOdysseySubmission({
      submit: async () => ({
        status: 'completed',
        arenaBridgeStatus: 'failed_permanent',
        arenaBridgeReason: '此运行包含手动操作，不能作为竞技场官方成绩。',
      }),
      arenaTaskId: 'task-odyssey-level-one-growth',
      hasArenaPathContext: false,
      completeArenaPath: async () => true,
    });
    expect(synced.state.status).toBe('failed');
    expect(synced.state.retryable).toBe(false);
    expect(synced.state.message).toContain('手动操作');
    expect(shouldOfferOdysseySyncRetry(synced.state)).toBe(false);
  });
});
