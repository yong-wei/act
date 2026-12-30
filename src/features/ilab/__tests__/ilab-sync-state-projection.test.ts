import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const { state, mocks } = vi.hoisted(() => {
  const hoistedState = {
    ilabRuns: new Map<string, Record<string, unknown>>(),
    reports: new Map<string, Record<string, unknown>>(),
    attempts: new Array<Record<string, unknown>>(),
    seqCounter: 0,
  };

  function nextId(prefix: string): string {
    hoistedState.seqCounter += 1;
    return `${prefix}-${hoistedState.seqCounter}`;
  }

  function matchWhere(run: Record<string, unknown>, where: Record<string, unknown> | undefined): boolean {
    if (!where) return true;
    if (where.userId && run.userId !== where.userId) return false;
    if (where.vesselId && run.vesselId !== where.vesselId) return false;
    if (where.experimentVersion && run.experimentVersion !== where.experimentVersion) return false;
    if (where.status !== undefined && run.status !== where.status) return false;
    if (where.originId && run.originId !== where.originId) return false;
    const appCond = where.appId as string | { not?: string } | undefined;
    if (typeof appCond === 'string' && run.appId !== appCond) return false;
    if (appCond && typeof appCond === 'object' && appCond.not !== undefined && run.appId === appCond.not) return false;
    if (where.ilabUsername && run.ilabUsername !== where.ilabUsername) return false;
    if (where.reportId !== undefined && run.reportId !== where.reportId) return false;
    const accessCond = where.accessToken as { not?: string } | undefined;
    if (accessCond?.not !== undefined && run.accessToken === accessCond.not) return false;
    const expiresCond = where.tokenExpiresAt as { gt?: Date } | undefined;
    if (expiresCond?.gt && (!(run.tokenExpiresAt instanceof Date) || run.tokenExpiresAt.getTime() <= expiresCond.gt.getTime())) {
      return false;
    }
    const uploadCond = where.uploadStatus as string | { not?: string; in?: string[]; notIn?: string[] } | undefined;
    if (typeof uploadCond === 'string' && run.uploadStatus !== uploadCond) return false;
    if (uploadCond && typeof uploadCond === 'object') {
      if (uploadCond.not !== undefined && run.uploadStatus === uploadCond.not) return false;
      if (uploadCond.in && !uploadCond.in.includes(String(run.uploadStatus))) return false;
      if (uploadCond.notIn && uploadCond.notIn.includes(String(run.uploadStatus))) return false;
    }
    const stepDraftCond = where.stepDrafts as { path?: string[]; equals?: unknown } | undefined;
    if (stepDraftCond?.path?.length === 2 && stepDraftCond.path[0] === 'courseState') {
      const sd = run.stepDrafts as { courseState?: Record<string, unknown> } | undefined;
      if (sd?.courseState?.[stepDraftCond.path[1]!] !== stepDraftCond.equals) return false;
    }
    if (Array.isArray(where.OR)) {
      return where.OR.some((clause: Record<string, unknown>) => matchWhere(run, clause));
    }
    return true;
  }

  function sortRows<T extends Record<string, unknown>>(
    rows: T[],
    orderBy?: Array<Record<string, 'asc' | 'desc'>>,
  ): T[] {
    if (!Array.isArray(orderBy) || orderBy.length === 0 || rows.length <= 1) return rows;
    return [...rows].sort((a, b) => {
      for (const rule of orderBy) {
        const [[key, dir]] = Object.entries(rule);
        const av = a[key] instanceof Date ? (a[key] as Date).getTime() : Number(a[key] ?? 0);
        const bv = b[key] instanceof Date ? (b[key] as Date).getTime() : Number(b[key] ?? 0);
        if (av !== bv) return dir === 'desc' ? bv - av : av - bv;
      }
      return 0;
    });
  }

  const tx = {
    $executeRaw: vi.fn(async () => 0),
    $queryRaw: vi.fn(async () => Array.from(hoistedState.ilabRuns.values(), (run) => ({ id: run.id }))),
    ilabExperimentRun: {
      findMany: vi.fn(async ({ where, orderBy, take }: { where?: Record<string, unknown>; orderBy?: Array<Record<string, 'asc' | 'desc'>>; take?: number }) => {
        const matched = sortRows(
          Array.from(hoistedState.ilabRuns.values()).filter((r) => matchWhere(r, where)),
          orderBy,
        );
        return typeof take === 'number' ? matched.slice(0, take) : matched;
      }),
      findFirst: vi.fn(async ({ where, orderBy }: { where?: Record<string, unknown>; orderBy?: Array<Record<string, 'asc' | 'desc'>> }) => {
        const matched = sortRows(
          Array.from(hoistedState.ilabRuns.values()).filter((r) => matchWhere(r, where)),
          orderBy,
        );
        return matched[0] ?? null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id?: string; originId?: string } }) => {
        if (where.id) return hoistedState.ilabRuns.get(where.id) ?? null;
        if (where.originId) {
          return Array.from(hoistedState.ilabRuns.values()).find((r) => r.originId === where.originId) ?? null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('run');
        const created = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.ilabRuns.set(id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: { where: { id?: string; originId?: string }; data: Record<string, unknown> }) => {
        const entry = where.id
          ? Array.from(hoistedState.ilabRuns.entries()).find(([, r]) => r.id === where.id)
          : Array.from(hoistedState.ilabRuns.entries()).find(([, r]) => r.originId === where.originId);
        if (!entry) return null;
        const [key, target] = entry;
        const updated = { ...target, ...data, updatedAt: new Date() };
        hoistedState.ilabRuns.set(key, updated);
        return updated;
      }),
      updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
        let count = 0;
        for (const [id, run] of hoistedState.ilabRuns.entries()) {
          if (!matchWhere(run, where)) continue;
          hoistedState.ilabRuns.set(id, { ...run, ...data, updatedAt: new Date() });
          count += 1;
        }
        return { count };
      }),
    },
    virtualSimulationReport: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string } }) => {
        if (where.id) return hoistedState.reports.get(where.id) ?? null;
        return null;
      }),
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return Array.from(hoistedState.reports.values()).filter((r) => {
          if (!where) return true;
          const stIn = (where.status as { in?: string[] } | undefined)?.in;
          if (stIn && !stIn.includes(String(r.status))) return false;
          const htmlNot = (where.reportHtml as { not?: string } | undefined)?.not;
          if (htmlNot !== undefined && r.reportHtml === htmlNot) return false;
          return true;
        });
      }),
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        return Array.from(hoistedState.reports.values()).find((r) => {
          if (where.id && r.id !== where.id) return false;
          if (where.userId && r.userId !== where.userId) return false;
          if (where.experimentKey && r.experimentKey !== where.experimentKey) return false;
          if (where.experimentVersion && r.experimentVersion !== where.experimentVersion) return false;
          if (where.clientRef && typeof where.clientRef === 'string' && r.clientRef !== where.clientRef) return false;
          if (where.clientRef && typeof where.clientRef === 'object') {
            const notVal = (where.clientRef as { not?: unknown }).not;
            if (notVal === null && r.clientRef == null) return false;
          }
          return true;
        }) ?? null;
      }),
    },
    virtualSimulationReportAiAnalysis: {
      findUnique: vi.fn(async () => null),
    },
    stepSubmissionAttempt: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; experimentKey: string } }) => {
        return hoistedState.attempts.filter(
          (a) => a.userId === where.userId && a.experimentKey === where.experimentKey,
        );
      }),
    },
    simulationRun: {
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
      findFirst: vi.fn(async () => null),
    },
    studentModelArtifact: {
      findMany: vi.fn(async () => []),
    },
    comparisonArtifact: {
      findMany: vi.fn(async () => []),
    },
    account: {
      findUnique: vi.fn(async () => null),
    },
  };

  return {
    state: hoistedState,
    mocks: {
      prisma: {
        ...tx,
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
    },
  };
});

vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/data-governance/simulation-trace-cas', () => ({
  readSimulationTraceChunk: vi.fn(async () => null),
  writeSimulationTraceChunk: vi.fn(async () => ''),
}));
vi.mock('@/features/ilab/adapters/course-verification-queue', () => ({
  listQueuedCourseAttempts: vi.fn(async () => []),
}));

import { emptyAiLedger } from '@/features/ilab/ai-data';
import {
  getIlabSyncStageRank,
  resolveAuthoritativeIlabSyncState,
} from '@/features/ilab/sync-state-projection';
import {
  ilabConfig,
  safeUploadWithAutoRefresh,
  uploadWithAutoRefresh,
} from '@/features/ilab/session-shared';
import {
  rescueFailedCourseIlabUploads,
  uploadCourseReportToIlab,
  uploadPartialCourseProgressToIlab,
} from '@/features/ilab/adapters/ilab-course-upload';
import { loadCourseSessionRecovery } from '@/features/ilab/adapters/course-session-recovery';
import { findRecoverableIlabRun } from '@/features/ilab/adapters/ilab-session-lifecycle';
import { readVesselSession } from '@/features/ilab/vessel-session';
import { readDestroyerSession } from '@/features/ilab/destroyer-session';
import { loadSimulationKonlingEvidence } from '@/features/ilab/adapters/konling-simulation-evidence';
import { buildAuditTelemetry } from '@/features/ilab/telemetry-redaction';
import { buildIlabUploadBody } from '@/features/ilab/payload';
import { summarizeVesselReview, vesselCourseStepReviewLimits } from '@/features/ilab/course-report-review-contract';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { IlabTelemetryDrawer } from '@/resources/simulations/experiments/ilab-telemetry-inspector';

function seed20Attempts(userId: string, clientRef: string, startMs: number) {
  for (let seq = 1; seq <= 20; seq += 1) {
    state.attempts.push({
      id: `att-${clientRef}-${seq}`,
      userId,
      experimentKey: `destroyer:${clientRef}`,
      stepKey: `destroyer-step-${seq}`,
      attemptSeq: 1,
      status: 'submitted',
      selectedFinalAt: null,
      explanation: `第 ${seq} 步说明`,
      createdAt: new Date(startMs + seq * 30_000),
      updatedAt: new Date(startMs + seq * 30_000),
    });
  }
}

function buildFinalizedSteps(performancePoints = 0) {
  return Array.from({ length: 20 }, (_, idx) => {
    const limits = vesselCourseStepReviewLimits('destroyer', idx + 1);
    return {
      stepSequence: idx + 1,
      attemptId: `att-fin-${idx + 1}`,
      prediction: limits.prediction,
      operation: limits.operation,
      performance: performancePoints === 0 ? 0 : limits.performance,
      interpretation: limits.interpretation,
      feedback: `第 ${idx + 1} 步教师评语`,
    };
  });
}

function buildSampleUpload(originId: string, status: 1 | 2, scoreValue: number, nowMs: number) {
  const startMs = nowMs - 120_000;
  return buildIlabUploadBody({
    username: 'ilab_u1',
    appId: '110382',
    originId,
    childProjectTitle: '055型驱逐舰',
    status,
    runStartTimeMs: startMs,
    nowMs,
    pointTotal: 100,
    ledger: emptyAiLedger(),
    steps: Array.from({ length: status === 2 ? 2 : 10 }, (_, idx) => ({
      seq: idx + 1,
      title: `步 ${idx + 1}`,
      startTime: startMs + idx * 5_000,
      endTime: startMs + idx * 5_000 + 4_000,
      timeUsed: 4,
      expectTime: 60,
      earnedPoints: scoreValue / (status === 2 ? 2 : 10),
      maxPoints: 10,
      repeatCount: 1,
      evaluation: 'ok',
      scoringModel: 'm',
      remarks: 'ok',
    })),
  });
}

describe('iLab authoritative sync state projection & monotonic write guard', () => {
  beforeEach(() => {
    state.ilabRuns.clear();
    state.reports.clear();
    state.attempts.length = 0;
    state.seqCounter = 0;
    vi.clearAllMocks();
    process.env.ILAB_APP_ID = '110382';
    process.env.ILAB_SECRET = 'test-secret';
    process.env.ILAB_BASE_URL = 'https://ilab.example.test';
    delete process.env.ILAB_DEV_BYPASS;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pure projection preserves uploadMode, stage ranks, konling compatibility, and clean learner labels', () => {
    expect(getIlabSyncStageRank('none')).toBe(0);
    expect(getIlabSyncStageRank('partial')).toBe(1);
    expect(getIlabSyncStageRank('provisional')).toBe(2);
    expect(getIlabSyncStageRank('finalized')).toBe(3);
    expect(getIlabSyncStageRank('unexpected')).toBe(0);

    // appId omitted stays ilab-remote
    const omittedApp = resolveAuthoritativeIlabSyncState({ uploadStatus: 'pending' }, null);
    expect(omittedApp.uploadMode).toBe('ilab-remote');
    expect(omittedApp.syncStage).toBe('not-uploaded');

    // finalized report without stage === 'finalized', even when score matches and revision omitted
    const sameScoreLegacyFinalized = resolveAuthoritativeIlabSyncState(
      { appId: '110382', accessToken: 'tok', status: 1, score: 92, uploadStatus: 'uploaded', uploadResult: { code: 0 } },
      { status: 'finalized', score: 92, finalizedAt: new Date() },
    );
    expect(sameScoreLegacyFinalized.syncStage).toBe('finalized-pending-sync');
    expect(sameScoreLegacyFinalized.finalizedSyncPending).toBe(true);
    expect(sameScoreLegacyFinalized.retryableUpload).toBe(true);
    expect(sameScoreLegacyFinalized.recoverableOnTicketReentry).toBe(true);
    expect(sameScoreLegacyFinalized.konlingStatusDescription).not.toContain('报告附件回传已确认');

    // score-uploaded with finalized report must retain exact konling phrase
    const scoreOnlyFinalized = resolveAuthoritativeIlabSyncState(
      { uploadStatus: 'score-uploaded' },
      { status: 'finalized', finalizedAt: new Date() },
    );
    expect(scoreOnlyFinalized.syncStage).toBe('finalized-pending-sync');
    expect(scoreOnlyFinalized.konlingStatusDescription).toContain('成绩回传已确认，报告附件回传尚未确认完成');

    // unknown status
    expect(resolveAuthoritativeIlabSyncState({ uploadStatus: 'weird' }).konlingStatusDescription).toBe('本轮回传状态尚未确认。');

    // finalizedSyncPending flag in uploadResult without report
    const flagOnly = resolveAuthoritativeIlabSyncState({
      appId: '110382',
      accessToken: 'tok',
      status: 1,
      score: 88,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedSyncPending: true },
    });
    expect(flagOnly.syncStage).toBe('finalized-pending-sync');
    expect(flagOnly.retryableUpload).toBe(true);
    expect(flagOnly.recoverableOnTicketReentry).toBe(true);

    // learner labels never leak internal keys
    for (const status of ['pending', 'partial-uploaded', 'score-uploaded', 'uploaded', 'failed', 'local-only', 'skipped', 'weird']) {
      const projected = resolveAuthoritativeIlabSyncState({
        appId: status === 'local-only' ? 'platform' : status === 'skipped' ? 'dev' : '110382',
        accessToken: status === 'local-only' ? '' : status === 'skipped' ? 'dev-bypass-token' : 'tok',
        uploadStatus: status,
      });
      expect(projected.learnerStatusLabel).not.toMatch(/originId|finalizedSyncPending|partial-uploaded|score-uploaded|local-only/);
    }

    // Telemetry drawer prefers syncStatusLabel & renders partial-uploaded / local-only cleanly
    const partialTelemetry = buildAuditTelemetry({
      originId: 'dds_tel_1234',
      uploadMode: 'ilab-remote',
      uploadStatus: 'partial-uploaded',
      completedStepCount: 3,
      totalSamplePoints: 100,
      ledgerValue: emptyAiLedger(),
    });
    expect(partialTelemetry.syncStatusLabel).toBe('阶段进度已回传（实验进行中）');
    const drawerHtml = renderToStaticMarkup(
      createElement(IlabTelemetryDrawer, {
        auditTelemetry: partialTelemetry,
        doneSeqs: new Set([1, 2, 3]),
        samples: [],
        models: [],
      }),
    );
    expect(drawerHtml).toContain('阶段进度已回传（实验进行中）');
    expect(drawerHtml).not.toContain('partial-uploaded');
  });

  it('Cases 1 & 2: provisional -> normal finalized -> idempotent replay across consumers', async () => {
    const startMs = Date.now() - 3 * 3600_000;
    const repId = 'rep-c12';
    const clientRef = 'ref-c12';
    seed20Attempts('u-c12', clientRef, startMs);
    state.reports.set(repId, {
      id: repId,
      userId: 'u-c12',
      clientRef,
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'submitted',
      revision: 1,
      score: 100,
      finalizedAt: null,
      reportHtml: '<html><body>初评报告</body></html>',
      rubric: null,
      createdAt: new Date(startMs),
      updatedAt: new Date(startMs),
    });
    state.ilabRuns.set('run-c12', {
      id: 'run-c12',
      originId: 'dds_c12_1',
      userId: 'u-c12',
      reportId: repId,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_c12',
      displayName: '测试一',
      accessToken: 'tok-c12',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      uploadResult: null,
      attachmentResult: null,
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: clientRef } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(startMs),
    });

    const fetchMock = vi.fn(async () => Response.json({ code: 0 }));
    vi.stubGlobal('fetch', fetchMock);

    // Case 1: provisional
    const provOutcome = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c12' });
    expect(provOutcome.uploaded).toBe(true);
    expect(provOutcome.score).toBe(100);
    expect(state.ilabRuns.get('run-c12')).toMatchObject({
      status: 1,
      uploadStatus: 'uploaded',
      score: 100,
      uploadResult: { code: 0, stage: 'provisional' },
    });

    const provRecovery = await loadCourseSessionRecovery({ userId: 'u-c12', courseKey: 'destroyer', reportClientRef: clientRef });
    expect(provRecovery.ilabRun?.retryableUpload).toBe(false);
    const provKonling = await loadSimulationKonlingEvidence('u-c12', 'destroyer-heading-experiment', 'destroyer-step-1');
    expect(provKonling).toContain('成绩回传已确认，报告附件回传已确认');

    // Case 2: teacher finalizes -> overwrite succeeds -> stageRank 3 + finalizedScoreSyncedRevision
    const finSteps = buildFinalizedSteps(0);
    const finScore = summarizeVesselReview(finSteps).finalScore!;
    state.reports.set(repId, {
      ...state.reports.get(repId)!,
      status: 'finalized',
      revision: 2,
      score: finScore,
      finalizedAt: new Date(),
      rubric: { steps: finSteps },
      reportHtml: '<html><body>教师终审报告</body></html>',
    });

    const finOutcome = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c12', allowTeacherFinalize: true });
    expect(finOutcome.uploaded).toBe(true);
    expect(finOutcome.score).toBe(finScore);
    expect(state.ilabRuns.get('run-c12')).toMatchObject({
      status: 1,
      uploadStatus: 'uploaded',
      score: finScore,
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 2, finalizedScoreSyncedRevision: 2 },
    });

    fetchMock.mockClear();
    const idempotentOutcome = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c12', allowTeacherFinalize: true });
    expect(idempotentOutcome.uploaded).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Case 3: handles score-uploaded->finalized forceReupload, same-revision attachment-only retry, and same-score comment overwrite failure', async () => {
    const startMs = Date.now() - 3 * 3600_000;
    const repId = 'rep-c3';
    const clientRef = 'ref-c3';
    seed20Attempts('u-c3', clientRef, startMs);
    const finSteps = buildFinalizedSteps(1);
    const finScore = summarizeVesselReview(finSteps).finalScore!;
    expect(finScore).toBe(100);

    state.reports.set(repId, {
      id: repId,
      userId: 'u-c3',
      clientRef,
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'finalized',
      revision: 2,
      score: finScore,
      finalizedAt: new Date(),
      reportHtml: '<html><body>仅评语变更的终审报告</body></html>',
      rubric: { steps: finSteps },
      createdAt: new Date(startMs),
      updatedAt: new Date(startMs),
    });

    // Subcase 3a: run was score-uploaded at provisional (same score=100, no finalizedScoreSyncedRevision)
    state.ilabRuns.set('run-c3', {
      id: 'run-c3',
      originId: 'dds_c3_1',
      userId: 'u-c3',
      reportId: repId,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_c3',
      displayName: '测试三',
      accessToken: 'tok-c3',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 1,
      score: 100,
      uploadStatus: 'score-uploaded',
      uploadResult: { code: 0, stage: 'provisional' },
      attachmentResult: { code: 11, error: 'prev att fail' },
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: clientRef } },
      aiLedger: emptyAiLedger(),
      reportHtml: '<html><body>旧初评报告</body></html>',
      updatedAt: new Date(startMs),
    });

    // Score succeeds for rev 2, attachment fails -> must send score once & record finalizedScoreSyncedRevision: 2
    let scoreHits = 0;
    let attHits = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('data_upload')) {
        scoreHits += 1;
        return Response.json({ code: 0 });
      }
      attHits += 1;
      return Response.json({ code: 11, msg: 'attachment temporary down' });
    }));

    const firstAttempt = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c3', allowTeacherFinalize: true });
    expect(firstAttempt.uploaded).toBe(false);
    expect(firstAttempt.retryableUpload).toBe(true);
    expect(scoreHits).toBe(1);
    expect(attHits).toBe(1);
    expect(state.ilabRuns.get('run-c3')).toMatchObject({
      uploadStatus: 'score-uploaded',
      uploadResult: expect.objectContaining({
        stage: 'finalized',
        finalizedReportRevision: 2,
        finalizedScoreSyncedRevision: 2,
      }),
    });

    // Same-revision retry (revision=2) skips redundant data_upload!
    scoreHits = 0;
    attHits = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('data_upload')) {
        scoreHits += 1;
        return Response.json({ code: 0 });
      }
      attHits += 1;
      return Response.json({ code: 0 });
    }));
    const secondAttempt = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c3', allowTeacherFinalize: true });
    expect(secondAttempt.uploaded).toBe(true);
    expect(scoreHits).toBe(0);
    expect(attHits).toBe(1);

    // Subcase 3b: revision=3 comments-only update (same score=100), overwrite fails -> stays 'uploaded' + finalizedSyncPending
    state.reports.set(repId, {
      ...state.reports.get(repId)!,
      revision: 3,
      reportHtml: '<html><body>修订评语 v3</body></html>',
    });
    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => (
      String(url).includes('token/refresh')
        ? Response.json({ code: 2, msg: 'expired' })
        : Response.json({ code: 2, msg: 'access_token超时' })
    )));
    const failedRev3 = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c3', allowTeacherFinalize: true });
    expect(failedRev3.uploaded).toBe(false);
    expect(failedRev3.retryableUpload).toBe(true);
    expect(state.ilabRuns.get('run-c3')).toMatchObject({
      uploadStatus: 'uploaded',
      uploadResult: expect.objectContaining({
        finalizedSyncPending: true,
        finalizedScoreSyncedRevision: 2,
      }),
    });

    // All 4 read/control/telemetry/rescue consumers detect pending finalized sync even without originId/reportClientRef!
    const recovery = await loadCourseSessionRecovery({ userId: 'u-c3', courseKey: 'destroyer' });
    expect(recovery.ilabRun?.originId).toBe('dds_c3_1');
    expect(recovery.ilabRun?.retryableUpload).toBe(true);

    const rescueDry = await rescueFailedCourseIlabUploads({ dryRun: true });
    expect(rescueDry.items.find((i) => i.originId === 'dds_c3_1')?.action).toBe('would-rescue');

    const destroyerView = await readDestroyerSession('dds_c3_1', { userId: 'u-c3' });
    expect(destroyerView.retryableUpload).toBe(true);

    // Also verify vessel-session consumer (e.g., LNG vessel) with finalized-pending-sync
    state.reports.set('rep-lng-c3', {
      id: 'rep-lng-c3',
      userId: 'u-c3',
      clientRef: 'ref-lng-c3',
      experimentKey: 'lng',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: 'LNG船',
      status: 'finalized',
      revision: 2,
      score: 94,
      finalizedAt: new Date(),
      reportHtml: '<html><body>LNG终审</body></html>',
      createdAt: new Date(startMs),
      updatedAt: new Date(),
    });
    state.ilabRuns.set('run-lng-c3', {
      id: 'run-lng-c3',
      originId: 'vlng_c3_1',
      userId: 'u-c3',
      reportId: 'rep-lng-c3',
      vesselId: 'fleet-lng-changheng',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_c3',
      displayName: '测试三',
      accessToken: 'tok-c3',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 1,
      score: 94,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'provisional' },
      attachmentResult: { code: 0 },
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: 'ref-lng-c3' } },
      aiLedger: emptyAiLedger(),
      reportHtml: '<html><body>LNG初评</body></html>',
      updatedAt: new Date(startMs),
    });
    const vesselView = await readVesselSession('vlng_c3_1', { userId: 'u-c3' });
    expect(vesselView.retryableUpload).toBe(true);
    expect(vesselView.auditTelemetry.finalizedSyncPending).toBe(true);

    const konling = await loadSimulationKonlingEvidence('u-c3', 'destroyer-heading-experiment', 'destroyer-step-1');
    expect(konling).toContain('待补同步');
    expect(konling).not.toContain('报告附件回传已确认');
  });

  it('Case 4: ticket re-entry recovers finalized-pending-sync uploaded run without pre-set finalizedSyncPending', async () => {
    const startMs = Date.now() - 4 * 3600_000;
    const repId = 'rep-c4';
    state.reports.set(repId, {
      id: repId,
      userId: 'u-c4',
      clientRef: 'ref-c4',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'finalized',
      revision: 2,
      score: 90,
      finalizedAt: new Date(),
      reportHtml: '<html><body>终审</body></html>',
      createdAt: new Date(startMs),
      updatedAt: new Date(),
    });
    // Note: uploadResult ONLY has { code: 0, stage: 'provisional' }, NO finalizedSyncPending flag!
    state.ilabRuns.set('run-c4', {
      id: 'run-c4',
      originId: 'dds_c4_orig',
      userId: 'u-c4',
      reportId: repId,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_c4',
      displayName: '测试四',
      accessToken: 'expired-tok-c4',
      tokenExpiresAt: new Date(Date.now() - 10_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 1,
      score: 95,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'provisional' },
      attachmentResult: { code: 0 },
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: 'ref-c4' } },
      aiLedger: emptyAiLedger(),
      reportHtml: '<html><body>初评</body></html>',
      updatedAt: new Date(startMs),
    });

    const newCreateMs = Date.now() - 5_000;
    const newExpiresMs = Date.now() + 7200_000;
    const recovered = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      actor: {
        kind: 'ilab',
        userId: 'u-c4',
        displayName: '测试四',
        user: { id: 'u-c4', name: '测试四', email: null, role: 'STUDENT', accountSource: 'ILAB' },
        grantToSet: {
          v: 1,
          appId: '110382',
          username: 'stu_c4',
          displayName: '测试四',
          accessToken: 'fresh-ticket-tok-c4',
          issuedAtMs: Date.now(),
          upstreamCreatedAtMs: newCreateMs,
          expiresAtMs: newExpiresMs,
          bypass: false,
          userId: 'u-c4',
        },
      },
    });

    expect(recovered).not.toBeNull();
    expect(recovered?.originId).toBe('dds_c4_orig');
    expect(recovered?.accessToken).toBe('fresh-ticket-tok-c4');
    expect(recovered?.uploadStatus).toBe('uploaded');
    expect(Number(recovered?.startTimeMs)).toBe(startMs);
    expect(state.ilabRuns.size).toBe(1);
  });

  it('Case 5: lost receipt idempotency and code=6 capReached convergence', async () => {
    const startMs = Date.now() - 3600_000;
    const repId = 'rep-c5';
    const clientRef = 'ref-c5';
    seed20Attempts('u-c5', clientRef, startMs);
    state.reports.set(repId, {
      id: repId,
      userId: 'u-c5',
      clientRef,
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'submitted',
      revision: 1,
      score: 100,
      finalizedAt: null,
      reportHtml: '<html><body>报告</body></html>',
      rubric: null,
      createdAt: new Date(startMs),
      updatedAt: new Date(startMs),
    });
    state.ilabRuns.set('run-c5', {
      id: 'run-c5',
      originId: 'dds_c5_1',
      userId: 'u-c5',
      reportId: repId,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_c5',
      displayName: '测试五',
      accessToken: 'tok-c5',
      tokenExpiresAt: new Date(Date.now() + 3600_000),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      uploadResult: null,
      attachmentResult: null,
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: clientRef } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(startMs),
    });

    const fetchMock = vi.fn(async (url: RequestInfo | URL) => (
      String(url).includes('attachment_upload')
        ? Response.json({ code: 6, msg: '非法操作：实验报告数量已达上限（最多10个）' })
        : Response.json({ code: 0 })
    ));
    vi.stubGlobal('fetch', fetchMock);

    const outcome = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c5' });
    expect(outcome.uploaded).toBe(true);
    expect(outcome.retryableUpload).toBe(false);
    const savedRun = state.ilabRuns.get('run-c5')!;
    expect(savedRun.uploadStatus).toBe('uploaded');

    const projected = resolveAuthoritativeIlabSyncState(savedRun as never, state.reports.get(repId) as never);
    expect(projected.syncStage).toBe('provisional-cap-reached');
    expect(projected.retryableUpload).toBe(false);
    expect(projected.isFullySynced).toBe(true);

    fetchMock.mockClear();
    const retry = await uploadCourseReportToIlab({ reportId: repId, actorUserId: 'u-c5' });
    expect(retry.uploaded).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Case 6: monotonic write guards block late provisional/partial/older-finalized across all 7 write sites and serialize same originId', async () => {
    const now = Date.now();
    const higherState = (originId: string, rev = 3) => ({
      id: `run-${originId}`,
      originId,
      userId: 'u-c6',
      appId: '110382',
      ilabUsername: 'ilab_u1',
      displayName: '测试六',
      accessToken: 'tok-c6',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 120_000),
      status: 1,
      score: 96,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: rev, finalizedScoreSyncedRevision: rev },
      attachmentResult: { code: 0, tag: `rev-${rev}` },
      reportHtml: `<html>rev-${rev}</html>`,
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      updatedAt: new Date(now),
    });

    const stalePendingSnapshot = (originId: string) => ({
      id: `run-${originId}`,
      originId,
      userId: 'u-c6',
      appId: '110382',
      ilabUsername: 'ilab_u1',
      displayName: '测试六',
      accessToken: 'tok-c6',
      tokenExpiresAt: new Date(now + 3600_000),
      uploadStatus: 'pending',
      status: 2,
      stepDrafts: {},
    });

    // Site 1 (score fail): late rev-2 score failure mid-flight cannot overwrite rev-3 finalized
    state.ilabRuns.set('run-s1', stalePendingSnapshot('dds_s1'));
    await expect(
      uploadWithAutoRefresh({
        run: stalePendingSnapshot('dds_s1'),
        config: ilabConfig(),
        upload: buildSampleUpload('dds_s1', 1, 70, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html>stale-rev-2</html>',
        uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
        scoreFetcher: vi.fn(async () => {
          state.ilabRuns.set('run-s1', higherState('dds_s1', 3));
          return Response.json({ code: 11, msg: 'late score fail' });
        }),
      }),
    ).rejects.toThrow();
    expect(state.ilabRuns.get('run-s1')).toMatchObject({
      score: 96,
      reportHtml: '<html>rev-3</html>',
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3, finalizedScoreSyncedRevision: 3 },
    });

    // Site 2 & 6 (score ok mid-upload + final success): late provisional/rev-2 cannot overwrite rev-3
    state.ilabRuns.set('run-s26', stalePendingSnapshot('dds_s26'));
    await uploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_s26'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_s26', 1, 72, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>stale-prov</html>',
      uploadResultMeta: { stage: 'provisional' },
      scoreFetcher: vi.fn(async () => {
        state.ilabRuns.set('run-s26', higherState('dds_s26', 3));
        return Response.json({ code: 0 });
      }),
      reportFetcher: vi.fn(async () => Response.json({ code: 0 })),
    });
    expect(state.ilabRuns.get('run-s26')).toMatchObject({
      score: 96,
      reportHtml: '<html>rev-3</html>',
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3, finalizedScoreSyncedRevision: 3 },
    });

    // Site 3 (skipReportAttachment / partial-uploaded): late partial cannot downgrade status=1 provisional/finalized
    state.ilabRuns.set('run-s3', stalePendingSnapshot('dds_s3'));
    await uploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_s3'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_s3', 2, 20, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>stale-partial</html>',
      skipReportAttachment: true,
      targetUploadStatus: 'partial-uploaded',
      scoreFetcher: vi.fn(async () => {
        state.ilabRuns.set('run-s3', higherState('dds_s3', 2));
        return Response.json({ code: 0 });
      }),
    });
    expect(state.ilabRuns.get('run-s3')).toMatchObject({
      status: 1,
      score: 96,
      uploadStatus: 'uploaded',
      reportHtml: '<html>rev-2</html>',
    });

    // Site 4 (capReached): late provisional capReached cannot overwrite finalized rev 2
    state.ilabRuns.set('run-s4', stalePendingSnapshot('dds_s4'));
    await uploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_s4'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_s4', 1, 75, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>stale-cap</html>',
      uploadResultMeta: { stage: 'provisional' },
      scoreFetcher: vi.fn(async () => Response.json({ code: 0 })),
      reportFetcher: vi.fn(async () => {
        state.ilabRuns.set('run-s4', higherState('dds_s4', 2));
        return Response.json({ code: 6, msg: '非法操作：实验报告数量已达上限（最多10个）' });
      }),
    });
    expect(state.ilabRuns.get('run-s4')).toMatchObject({
      score: 96,
      reportHtml: '<html>rev-2</html>',
      attachmentResult: { code: 0, tag: 'rev-2' },
    });

    // Site 5 & 7 (attachment fail + safeUploadWithAutoRefresh catch): late rev-2 failure cannot mark finalizedSyncPending onto rev-3
    state.ilabRuns.set('run-s57', stalePendingSnapshot('dds_s57'));
    await safeUploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_s57'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_s57', 1, 78, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>stale-rev-2-att</html>',
      allowOverwriteUploaded: true,
      uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
      scoreFetcher: vi.fn(async () => Response.json({ code: 0 })),
      reportFetcher: vi.fn(async () => {
        state.ilabRuns.set('run-s57', higherState('dds_s57', 3));
        return Response.json({ code: 500, msg: 'rev-2 att fail' });
      }),
    });
    const saved57 = state.ilabRuns.get('run-s57')!;
    expect(saved57).toMatchObject({
      score: 96,
      reportHtml: '<html>rev-3</html>',
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3, finalizedScoreSyncedRevision: 3 },
      attachmentResult: { code: 0, tag: 'rev-3' },
    });
    expect((saved57.uploadResult as Record<string, unknown>).finalizedSyncPending).toBeUndefined();

    // Same-originId serialization: concurrent calls must execute strictly non-overlapping
    const events: string[] = [];
    state.ilabRuns.set('run-serial', stalePendingSnapshot('dds_serial'));
    const callA = safeUploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_serial'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_serial', 1, 90, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>final-rev-3</html>',
      uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 3 },
      scoreFetcher: vi.fn(async () => {
        events.push('A:score:start');
        await new Promise((resolve) => setTimeout(resolve, 40));
        events.push('A:score:end');
        return Response.json({ code: 0 });
      }),
      reportFetcher: vi.fn(async () => {
        events.push('A:report');
        return Response.json({ code: 0 });
      }),
    });
    const callB = safeUploadWithAutoRefresh({
      run: stalePendingSnapshot('dds_serial'),
      config: ilabConfig(),
      upload: buildSampleUpload('dds_serial', 1, 70, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>late-prov</html>',
      uploadResultMeta: { stage: 'provisional' },
      scoreFetcher: vi.fn(async () => {
        events.push('B:score');
        return Response.json({ code: 0 });
      }),
      reportFetcher: vi.fn(async () => {
        events.push('B:report');
        return Response.json({ code: 0 });
      }),
    });

    await Promise.all([callA, callB]);
    // A must finish completely before B even enters (and B is short-circuited as regressive!)
    expect(events).toEqual(['A:score:start', 'A:score:end', 'A:report']);
    expect(state.ilabRuns.get('run-serial')).toMatchObject({
      score: 90,
      reportHtml: '<html>final-rev-3</html>',
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3, finalizedScoreSyncedRevision: 3 },
    });
  });

  it('Round 1 P1 regressions: freshRun snapshot refresh, concurrent same-revision idempotency, local-only ticket upgrade, and konling revision check', async () => {
    const now = Date.now();

    // (a) Provisional attachment retry (score-uploaded -> uploaded at 70) racing with queued finalize (95, score ok, att fail)
    const runRaceSnapshot = {
      id: 'run-race-a',
      originId: 'dds_race_a',
      userId: 'u-r1',
      appId: '110382',
      ilabUsername: 'ilab_u1',
      displayName: '并发竞态',
      accessToken: 'tok-race-a',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 120_000),
      status: 1,
      score: 70,
      uploadStatus: 'score-uploaded',
      uploadResult: { code: 0, stage: 'provisional' },
      attachmentResult: { code: 11 },
      reportHtml: '<html>prov-70</html>',
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      updatedAt: new Date(now),
    };
    state.ilabRuns.set('run-race-a', { ...runRaceSnapshot });

    const provRetry = safeUploadWithAutoRefresh({
      run: { ...runRaceSnapshot },
      config: ilabConfig(),
      upload: buildSampleUpload('dds_race_a', 1, 70, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>prov-70</html>',
      uploadResultMeta: { stage: 'provisional' },
      reportFetcher: vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 25));
        return Response.json({ code: 0 });
      }),
    });

    // Finalize snapshot was captured BEFORE provRetry upgraded DB to 'uploaded' (so allowOverwriteUploaded=false!)
    const queuedFinalize = safeUploadWithAutoRefresh({
      run: { ...runRaceSnapshot },
      config: ilabConfig(),
      upload: buildSampleUpload('dds_race_a', 1, 95, now),
      reportFilename: 'r.html',
      reportTitle: 't',
      reportHtml: '<html>fin-95</html>',
      forceReupload: true,
      allowOverwriteUploaded: false,
      uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
      scoreFetcher: vi.fn(async () => Response.json({ code: 0 })),
      reportFetcher: vi.fn(async () => Response.json({ code: 500, msg: 'att fail' })),
    });

    const [provRes, finRes] = await Promise.all([provRetry, queuedFinalize]);
    expect(provRes.ok).toBe(true);
    expect(finRes.ok).toBe(false);
    expect(state.ilabRuns.get('run-race-a')).toMatchObject({
      score: 95,
      reportHtml: '<html>fin-95</html>',
      uploadStatus: 'uploaded',
      uploadResult: expect.objectContaining({
        stage: 'finalized',
        finalizedReportRevision: 2,
        finalizedScoreSyncedRevision: 2,
        finalizedSyncPending: true,
        finalizedTargetScore: 95,
      }),
    });

    // (b-i) Concurrent same-revision finalize where A succeeds fully -> B short-circuits with 0 fetcher calls & keeps finalizedSyncPending false
    const runB1 = {
      id: 'run-b1',
      originId: 'dds_b1',
      userId: 'u-r1',
      appId: '110382',
      ilabUsername: 'ilab_u1',
      displayName: '同版幂等',
      accessToken: 'tok-b1',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 120_000),
      status: 1,
      score: 70,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'provisional' },
      attachmentResult: { code: 0 },
      reportHtml: '<html>prov</html>',
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      updatedAt: new Date(now),
    };
    state.ilabRuns.set('run-b1', { ...runB1 });
    const b1ScoreA = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      return Response.json({ code: 0 });
    });
    const b1AttA = vi.fn(async () => Response.json({ code: 0 }));
    const b1ScoreB = vi.fn(async () => Response.json({ code: 0 }));
    const b1AttB = vi.fn(async () => Response.json({ code: 0 }));

    const [resB1A, resB1B] = await Promise.all([
      safeUploadWithAutoRefresh({
        run: { ...runB1 },
        config: ilabConfig(),
        upload: buildSampleUpload('dds_b1', 1, 90, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html>fin-90</html>',
        forceReupload: true,
        allowOverwriteUploaded: true,
        uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
        scoreFetcher: b1ScoreA,
        reportFetcher: b1AttA,
      }),
      safeUploadWithAutoRefresh({
        run: { ...runB1 },
        config: ilabConfig(),
        upload: buildSampleUpload('dds_b1', 1, 90, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html>fin-90</html>',
        forceReupload: true,
        allowOverwriteUploaded: true,
        uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
        scoreFetcher: b1ScoreB,
        reportFetcher: b1AttB,
      }),
    ]);
    expect(resB1A.ok).toBe(true);
    expect(resB1B.ok).toBe(true);
    expect(b1ScoreA).toHaveBeenCalledTimes(1);
    expect(b1AttA).toHaveBeenCalledTimes(1);
    expect(b1ScoreB).not.toHaveBeenCalled();
    expect(b1AttB).not.toHaveBeenCalled();
    expect((state.ilabRuns.get('run-b1')?.uploadResult as Record<string, unknown>).finalizedSyncPending).toBeUndefined();

    // (b-ii) Concurrent same-revision finalize where A uploads score then fails attachment, B retries -> skips scoreFetcher (1 total score call)
    const runB2 = {
      id: 'run-b2',
      originId: 'dds_b2',
      userId: 'u-r1',
      appId: '110382',
      ilabUsername: 'ilab_u1',
      displayName: '同版仅附件重试',
      accessToken: 'tok-b2',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 120_000),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      uploadResult: null,
      attachmentResult: null,
      reportHtml: null,
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      updatedAt: new Date(now),
    };
    state.ilabRuns.set('run-b2', { ...runB2 });
    const b2ScoreA = vi.fn(async () => Response.json({ code: 0 }));
    const b2AttA = vi.fn(async () => Response.json({ code: 500, msg: 'att transient fail' }));
    const b2ScoreB = vi.fn(async () => Response.json({ code: 0 }));
    const b2AttB = vi.fn(async () => Response.json({ code: 0 }));

    const [resB2A, resB2B] = await Promise.all([
      safeUploadWithAutoRefresh({
        run: { ...runB2 },
        config: ilabConfig(),
        upload: buildSampleUpload('dds_b2', 1, 88, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html>fin-88</html>',
        forceReupload: true,
        uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
        scoreFetcher: b2ScoreA,
        reportFetcher: b2AttA,
      }),
      safeUploadWithAutoRefresh({
        run: { ...runB2 },
        config: ilabConfig(),
        upload: buildSampleUpload('dds_b2', 1, 88, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html>fin-88</html>',
        forceReupload: true,
        uploadResultMeta: { stage: 'finalized', finalizedReportRevision: 2 },
        scoreFetcher: b2ScoreB,
        reportFetcher: b2AttB,
      }),
    ]);
    expect(resB2A.ok).toBe(false);
    expect(resB2B.ok).toBe(true);
    expect(b2ScoreA).toHaveBeenCalledTimes(1);
    expect(b2ScoreB).not.toHaveBeenCalled();
    expect(b2AttB).toHaveBeenCalledTimes(1);
    expect(state.ilabRuns.get('run-b2')).toMatchObject({
      status: 1,
      score: 88,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 2, finalizedScoreSyncedRevision: 2 },
    });

    // (c) Platform local-only run upgraded via findRecoverableIlabRun with iLab ticket transitions to ilab-remote and uploads normally
    const repLocalId = 'rep-local-upgrade';
    seed20Attempts('u-local-up', 'ref-local-up', now - 3600_000);
    state.reports.set(repLocalId, {
      id: repLocalId,
      userId: 'u-local-up',
      clientRef: 'ref-local-up',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'submitted',
      revision: 1,
      score: 100,
      finalizedAt: null,
      reportHtml: '<html><body>本地升级报告</body></html>',
      rubric: null,
      createdAt: new Date(now - 3600_000),
      updatedAt: new Date(now - 3600_000),
    });
    state.ilabRuns.set('run-local-up', {
      id: 'run-local-up',
      originId: 'dds_local_up',
      userId: 'u-local-up',
      reportId: repLocalId,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: 'platform',
      ilabUsername: 'u-local-up',
      displayName: '本地转外部',
      accessToken: '',
      tokenExpiresAt: null,
      startTimeMs: BigInt(now - 3600_000),
      createdAt: new Date(now - 3600_000),
      status: 2,
      score: 0,
      uploadStatus: 'local-only',
      uploadResult: null,
      attachmentResult: null,
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: 'ref-local-up' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now - 3600_000),
    });

    const upgradedRun = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      actor: {
        kind: 'ilab',
        userId: 'u-local-up',
        displayName: '本地转外部',
        user: { id: 'u-local-up', name: '本地转外部', email: null, role: 'STUDENT', accountSource: 'ILAB' },
        grantToSet: {
          v: 1,
          appId: '110382',
          username: 'stu_local_up',
          displayName: '本地转外部',
          accessToken: 'fresh-up-tok',
          issuedAtMs: now,
          upstreamCreatedAtMs: now - 3600_000,
          expiresAtMs: now + 7200_000,
          bypass: false,
          userId: 'u-local-up',
        },
      },
    });
    expect(upgradedRun).toMatchObject({
      originId: 'dds_local_up',
      appId: '110382',
      accessToken: 'fresh-up-tok',
      uploadStatus: 'pending',
    });
    expect(resolveAuthoritativeIlabSyncState(upgradedRun as never).uploadMode).toBe('ilab-remote');
    // Even if an un-reset legacy row still carries uploadStatus='local-only' with real appId, projection resolves ilab-remote
    expect(resolveAuthoritativeIlabSyncState({ ...upgradedRun!, uploadStatus: 'local-only' } as never).uploadMode).toBe('ilab-remote');

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code: 0 })));
    const uploadedAfterUpgrade = await uploadCourseReportToIlab({ reportId: repLocalId, actorUserId: 'u-local-up' });
    expect(uploadedAfterUpgrade.uploadMode).toBe('ilab-remote');
    expect(uploadedAfterUpgrade.uploaded).toBe(true);

    // (d) loadSimulationKonlingEvidence merges revision & score via findUnique when finalized, catching rev 4 vs rev 3 pending sync
    state.reports.set('rep-k-rev', {
      id: 'rep-k-rev',
      userId: 'u-k-rev',
      clientRef: 'ref-k-rev',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'finalized',
      revision: 4,
      score: 88,
      finalizedAt: new Date(now),
      reportHtml: '<html></html>',
      createdAt: new Date(now - 3600_000),
      updatedAt: new Date(now),
    });
    state.ilabRuns.set('run-k-rev', {
      id: 'run-k-rev',
      originId: 'dds_k_rev',
      userId: 'u-k-rev',
      reportId: 'rep-k-rev',
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_k',
      displayName: '控灵修订检测',
      accessToken: 'tok-k',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 3600_000),
      createdAt: new Date(now - 3600_000),
      status: 1,
      score: 88,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3 },
      attachmentResult: { code: 0 },
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: 'ref-k-rev' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now),
    });

    const konlingRevText = await loadSimulationKonlingEvidence('u-k-rev', 'destroyer-heading-experiment', 'destroyer-step-1');
    expect(mocks.prisma.virtualSimulationReport.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      select: { id: true, clientRef: true, status: true, finalizedAt: true },
    }));
    expect(mocks.prisma.virtualSimulationReport.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'rep-k-rev' },
      select: { revision: true, score: true },
    }));
    expect(konlingRevText).toContain('待补同步');
    expect(konlingRevText).not.toContain('报告附件回传已确认');
  });

  it('Round 2 P1 fault-injection regressions: fail-closed when freshRun findUnique or finalized report findUnique rejects', async () => {
    const now = Date.now();

    // (e) findUnique rejecting inside uploadWithAutoRefresh aborts BEFORE any scoreFetcher/reportFetcher HTTP call
    const staleRun = {
      id: 'run-fail-closed',
      originId: 'dds_fail_closed',
      userId: 'u-fc',
      appId: '110382',
      ilabUsername: 'stu_fc',
      displayName: '故障注入',
      accessToken: 'tok-fc',
      tokenExpiresAt: new Date(now + 3600_000),
      uploadStatus: 'pending',
      status: 2,
      stepDrafts: {},
    };
    const scoreFetcher = vi.fn(async () => Response.json({ code: 0 }));
    const reportFetcher = vi.fn(async () => Response.json({ code: 0 }));
    mocks.prisma.ilabExperimentRun.findUnique.mockRejectedValueOnce(new Error('DB connection lost'));

    await expect(
      uploadWithAutoRefresh({
        run: staleRun,
        config: ilabConfig(),
        upload: buildSampleUpload('dds_fail_closed', 1, 90, now),
        reportFilename: 'r.html',
        reportTitle: 't',
        reportHtml: '<html></html>',
        scoreFetcher,
        reportFetcher,
      }),
    ).rejects.toThrow('DB connection lost');
    expect(scoreFetcher).not.toHaveBeenCalled();
    expect(reportFetcher).not.toHaveBeenCalled();

    // (f) loadSimulationKonlingEvidence fails closed when finalized report findUnique rejects
    state.reports.set('rep-k-fc', {
      id: 'rep-k-fc',
      userId: 'u-k-fc',
      clientRef: 'ref-k-fc',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '055驱逐舰',
      status: 'finalized',
      revision: 4,
      score: 88,
      finalizedAt: new Date(now),
      reportHtml: '<html></html>',
      createdAt: new Date(now - 3600_000),
      updatedAt: new Date(now),
    });
    state.ilabRuns.set('run-k-fc', {
      id: 'run-k-fc',
      originId: 'dds_k_fc',
      userId: 'u-k-fc',
      reportId: 'rep-k-fc',
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_k_fc',
      displayName: '控灵故障注入',
      accessToken: 'tok-k-fc',
      tokenExpiresAt: new Date(now + 3600_000),
      startTimeMs: BigInt(now - 3600_000),
      createdAt: new Date(now - 3600_000),
      status: 1,
      score: 88,
      uploadStatus: 'uploaded',
      uploadResult: { code: 0, stage: 'finalized', finalizedReportRevision: 3 },
      attachmentResult: { code: 0 },
      steps: [],
      stepDrafts: { activeSeq: 20, bySeq: {}, courseState: { reportClientRef: 'ref-k-fc' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(now),
    });

    mocks.prisma.virtualSimulationReport.findUnique.mockRejectedValueOnce(new Error('DB timeout on finalized meta'));
    const konlingFaultText = await loadSimulationKonlingEvidence('u-k-fc', 'destroyer-heading-experiment', 'destroyer-step-1');
    expect(konlingFaultText).toContain('本轮回传状态尚未确认');
    expect(konlingFaultText).not.toContain('报告附件回传已确认');
    expect(konlingFaultText).not.toContain('教师终审结果已同步至实验空间');
  });

  it('Gate 2 Challenger P1: uploadPartialCourseProgressToIlab persists lastPartialUpload inside withIlabRunLock without clobbering refreshed token issuance or concurrent drafts', async () => {
    const now = Date.now();
    const startMs = now - 300_000;
    const oldIssuedAt = startMs - 60_000;
    const oldExpiresAt = now - 5_000;
    const refreshedIssuedAt = startMs;
    const refreshedExpiresAt = now + 7_200_000;

    state.ilabRuns.set('run-partial-lock', {
      id: 'run-partial-lock',
      originId: 'dds_partial_lock',
      userId: 'u-pl',
      reportId: null,
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: '110382',
      ilabUsername: 'stu_pl',
      displayName: '阶段锁定测试',
      accessToken: 'expired-pl-tok',
      tokenExpiresAt: new Date(oldExpiresAt),
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      uploadStatus: 'pending',
      uploadResult: null,
      attachmentResult: null,
      steps: [],
      stepDrafts: {
        activeSeq: 2,
        bySeq: { '2': { prediction: 'old draft' } },
        courseState: {
          reportClientRef: 'ref-partial-lock',
          tokenIssuedAtMs: oldIssuedAt,
          tokenTimingExpiresAtMs: oldExpiresAt,
        },
      },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      updatedAt: new Date(startMs),
    });

    state.attempts.push({
      id: 'att-pl-1',
      userId: 'u-pl',
      experimentKey: 'destroyer:ref-partial-lock',
      stepKey: 'destroyer-step-1',
      attemptSeq: 1,
      status: 'submitted',
      selectedFinalAt: null,
      explanation: '第一步已提交',
      createdAt: new Date(startMs + 60_000),
      updatedAt: new Date(startMs + 60_000),
    });

    vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes('token/refresh')) {
        return Response.json({
          code: 0,
          access_token: 'refreshed-pl-tok',
          create_time: refreshedIssuedAt,
          expires_time: refreshedExpiresAt,
          un: 'stu_pl',
        });
      }
      if (target.includes('data_upload')) {
        // Simulate a concurrent step draft write arriving during external data_upload
        const latest = state.ilabRuns.get('run-partial-lock')!;
        const drafts = latest.stepDrafts as { bySeq?: Record<string, unknown>; courseState?: Record<string, unknown> };
        latest.stepDrafts = {
          ...drafts,
          bySeq: { ...(drafts.bySeq ?? {}), '3': { prediction: 'concurrent step 3 draft' } },
        };
        return Response.json({ code: 0, msg: 'ok' });
      }
      return Response.json({ code: 0 });
    }));

    mocks.prisma.$transaction.mockClear();
    mocks.prisma.$queryRaw.mockClear();
    mocks.prisma.ilabExperimentRun.update.mockClear();

    const outcome = await uploadPartialCourseProgressToIlab({
      courseKey: 'destroyer',
      actorUserId: 'u-pl',
      originId: 'dds_partial_lock',
      reportClientRef: 'ref-partial-lock',
    });

    expect(outcome.uploaded).toBe(true);
    expect(outcome.isPartial).toBe(true);

    const saved = state.ilabRuns.get('run-partial-lock')!;
    const savedDrafts = saved.stepDrafts as {
      bySeq?: Record<string, Record<string, string>>;
      courseState?: Record<string, unknown>;
    };
    expect(savedDrafts.bySeq?.['2']?.prediction).toBe('old draft');
    expect(savedDrafts.bySeq?.['3']?.prediction).toBe('concurrent step 3 draft');
    expect(savedDrafts.courseState?.tokenIssuedAtMs).toBe(refreshedIssuedAt);
    expect(savedDrafts.courseState?.tokenTimingExpiresAtMs).toBe(refreshedExpiresAt);
    expect(savedDrafts.courseState?.lastPartialUpload).toMatchObject({
      snapshotOriginId: 'dds_partial_lock',
      completedStepCount: 1,
      score: outcome.score,
    });

    // Verify lastPartialUpload write ran inside withIlabRunLock ($transaction + $queryRaw FOR UPDATE + tx.update)
    const txCount = mocks.prisma.$transaction.mock.calls.length;
    const lockCount = mocks.prisma.$queryRaw.mock.calls.length;
    const updateCalls = mocks.prisma.ilabExperimentRun.update.mock.calls;
    expect(txCount).toBeGreaterThanOrEqual(3); // tryRefresh lock + site 3 lock + lastPartialUpload lock
    expect(lockCount).toBe(txCount);
    const lastUpdateArg = updateCalls.at(-1)?.[0] as { where?: { id?: string }; data?: { stepDrafts?: { courseState?: { lastPartialUpload?: unknown } } } };
    expect(lastUpdateArg?.where).toEqual({ id: 'run-partial-lock' });
    expect(lastUpdateArg?.data?.stepDrafts?.courseState?.lastPartialUpload).toBeTruthy();
  });
});
