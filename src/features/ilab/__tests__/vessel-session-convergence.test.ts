import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { state, hooks, mocks } = vi.hoisted(() => {
  const hoistedState = {
    runs: new Map<string, Record<string, unknown>>(),
    reports: new Map<string, Record<string, unknown>>(),
    attempts: new Array<Record<string, unknown>>(),
    seq: 0,
  };
  const hoistedHooks = {
    onQueryRaw: null as null | ((sql: string) => void),
    onCourseReportFindFirstRun: null as null | (() => void),
  };

  function nextId(prefix: string): string {
    hoistedState.seq += 1;
    return `${prefix}-${hoistedState.seq}`;
  }

  function matchRun(run: Record<string, unknown>, where: Record<string, unknown> | undefined): boolean {
    if (!where) return true;
    if (where.id && run.id !== where.id) return false;
    if (where.originId && run.originId !== where.originId) return false;
    if (where.userId && run.userId !== where.userId) return false;
    if (where.vesselId && run.vesselId !== where.vesselId) return false;
    if (where.experimentVersion && run.experimentVersion !== where.experimentVersion) return false;
    if (where.appId && run.appId !== where.appId) return false;
    if (where.ilabUsername && run.ilabUsername !== where.ilabUsername) return false;
    if (where.status !== undefined && run.status !== where.status) return false;
    if (where.reportId !== undefined && run.reportId !== where.reportId) return false;
    const uploadCond = where.uploadStatus as string | { not?: string; in?: string[] } | undefined;
    if (typeof uploadCond === 'string' && run.uploadStatus !== uploadCond) return false;
    if (uploadCond && typeof uploadCond === 'object') {
      if (uploadCond.not !== undefined && run.uploadStatus === uploadCond.not) return false;
      if (uploadCond.in && !uploadCond.in.includes(String(run.uploadStatus))) return false;
    }
    const stepDraftCond = where.stepDrafts as { path?: string[]; equals?: unknown } | undefined;
    if (stepDraftCond?.path?.length === 2 && stepDraftCond.path[0] === 'courseState') {
      const sd = run.stepDrafts as { courseState?: Record<string, unknown> } | undefined;
      if (sd?.courseState?.[stepDraftCond.path[1]!] !== stepDraftCond.equals) return false;
    }
    if (Array.isArray(where.OR)) {
      return where.OR.some((clause: Record<string, unknown>) => matchRun(run, clause));
    }
    return true;
  }

  const tx = {
    $queryRaw: vi.fn(async (strings: TemplateStringsArray) => {
      const sql = strings.join('?');
      hoistedHooks.onQueryRaw?.(sql);
      return Array.from(hoistedState.runs.values(), (run) => ({ id: run.id }));
    }),
    ilabExperimentRun: {
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) =>
        Array.from(hoistedState.runs.values()).filter((run) => matchRun(run, where)),
      ),
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        const matched = Array.from(hoistedState.runs.values()).find((run) => matchRun(run, where)) ?? null;
        if (where?.reportId === null || where?.stepDrafts) {
          hoistedHooks.onCourseReportFindFirstRun?.();
        }
        return matched;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id?: string; originId?: string } }) => {
        if (where.id) return hoistedState.runs.get(where.id) ?? null;
        if (where.originId) {
          return Array.from(hoistedState.runs.values()).find((run) => run.originId === where.originId) ?? null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('run');
        const created = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.runs.set(id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: { where: { id?: string; originId?: string }; data: Record<string, unknown> }) => {
        const target = where.id
          ? hoistedState.runs.get(where.id)
          : Array.from(hoistedState.runs.values()).find((run) => run.originId === where.originId);
        if (!target) return null;
        const updated = { ...target, ...data, updatedAt: new Date() };
        hoistedState.runs.set(String(target.id), updated);
        return updated;
      }),
    },
    virtualSimulationReport: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string } }) =>
        (where.id ? hoistedState.reports.get(where.id) : null) ?? null,
      ),
      findFirst: vi.fn(async ({ where }: { where?: Record<string, unknown> }) =>
        Array.from(hoistedState.reports.values()).find((report) => {
          if (where?.id && report.id !== where.id) return false;
          if (where?.userId && report.userId !== where.userId) return false;
          if (where?.experimentKey && report.experimentKey !== where.experimentKey) return false;
          if (where?.experimentVersion && report.experimentVersion !== where.experimentVersion) return false;
          if (where?.clientRef && report.clientRef !== where.clientRef) return false;
          return true;
        }) ?? null,
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId('rep');
        const created = { id, revision: 1, createdAt: new Date(), updatedAt: new Date(), ...data };
        hoistedState.reports.set(id, created);
        return created;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const cur = hoistedState.reports.get(where.id);
        if (!cur) return null;
        const updated = { ...cur, ...data, updatedAt: new Date() };
        hoistedState.reports.set(where.id, updated);
        return updated;
      }),
    },
    stepSubmissionAttempt: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; experimentKey: string } }) =>
        hoistedState.attempts.filter(
          (attempt) => attempt.userId === where.userId && attempt.experimentKey === where.experimentKey,
        ),
      ),
    },
    simulationRun: {
      findMany: vi.fn(async () => []),
    },
  };

  return {
    state: hoistedState,
    hooks: hoistedHooks,
    mocks: {
      prisma: {
        ...tx,
        $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      },
      getServerAuthSession: vi.fn(async () => null),
    },
  };
});

vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/auth', () => ({ getServerAuthSession: mocks.getServerAuthSession }));
vi.mock('@/lib/user-sync', () => ({ initializeUserProgress: vi.fn(async () => undefined) }));
vi.mock('@/lib/lru-cache', () => ({ sessionProfileCache: new Map() }));

import { emptyAiLedger } from '../ai-data';
import {
  completeDestroyerSession,
  openDestroyerSession,
  submitDestroyerStep,
} from '../destroyer-session';
import {
  completeVesselSession,
  openVesselSession,
  submitVesselStep,
} from '../vessel-session';
import { findRecoverableIlabRun } from '../adapters/ilab-session-lifecycle';
import { uploadCourseReportToIlab } from '../adapters/ilab-course-upload';
import { syncPlatformReportForIlabRun } from '../adapters/ilab-report-sync';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { DESTROYER_STEP_BY_SEQ } from '@/resources/simulations/simulations/destroyer-experiment';
import { findVesselExperiment } from '@/resources/simulations/simulations/vessel-experiments';
import { LNG_CHANGHENG_PARAMS } from '@/resources/simulations/core/constants';
import { vesselCourseStepReviewLimits } from '../course-report-review-contract';

function makeCompletedDestroyerSteps() {
  return [...DESTROYER_STEP_BY_SEQ.values()].map((step) => ({
    seq: step.seq,
    title: step.title,
    startTime: 1_700_000_000_000 + step.seq * 1000,
    endTime: 1_700_000_001_000 + step.seq * 1000,
    timeUsed: 1,
    expectTime: step.expectTime,
    earnedPoints: step.maxPoints,
    maxPoints: step.maxPoints,
    repeatCount: 1,
    evaluation: '达到步骤要求',
    scoringModel: '对照曲线读数',
    remarks: '完成',
    samples: [],
    readings: {},
  }));
}

function makeCompletedLngSteps() {
  const lng = findVesselExperiment('lng-berthing')!;
  return lng.steps.map((step) => ({
    seq: step.seq,
    title: step.title,
    startTime: 1_700_000_000_000 + step.seq * 1000,
    endTime: 1_700_000_001_000 + step.seq * 1000,
    timeUsed: 1,
    expectTime: step.expectTime,
    earnedPoints: step.maxPoints,
    maxPoints: step.maxPoints,
    repeatCount: 1,
    evaluation: '达到步骤要求',
    scoringModel: '对照曲线读数',
    remarks: '完成',
    samples: [],
    readings: {},
  }));
}

describe('055/六船双会话入口收敛与非回传热路径写锁加固（R3.1 + R4.2）', () => {
  beforeEach(() => {
    state.runs.clear();
    state.reports.clear();
    state.attempts.length = 0;
    state.seq = 0;
    hooks.onQueryRaw = null;
    hooks.onCourseReportFindFirstRun = null;
    vi.clearAllMocks();
    process.env.ILAB_APP_ID = 'app-test-1';
    process.env.ILAB_SECRET = 'secret-test-1';
    process.env.ILAB_DEV_BYPASS = '0';
  });

  afterEach(() => {
    hooks.onQueryRaw = null;
    hooks.onCourseReportFindFirstRun = null;
    vi.unstubAllGlobals();
  });

  it('openDestroyerSession 与 openVesselSession 对平台登录用户提供统一视图且兼容 legacy-v1 与 course-v1', async () => {
    const dRes = await openDestroyerSession({
      platformUser: { id: 'stu-1', name: '张同学' },
      experimentVersion: 'legacy-v1',
    });
    expect(dRes.connected).toBe(true);
    if (dRes.connected) {
      expect(dRes.session.originId).toMatch(/^dds_/);
      expect(dRes.session.experimentVersion).toBe('legacy-v1');
      expect(dRes.session.uploadMode).toBe('local-only');
    }

    const vRes = await openVesselSession({
      platformUser: { id: 'stu-1', name: '张同学' },
      experimentKey: 'lng-berthing',
      experimentVersion: VESSEL_COURSE_VERSION,
    });
    expect(vRes.connected).toBe(true);
    if (vRes.connected) {
      expect(vRes.session.originId).toMatch(/^vlng_/);
      expect(vRes.session.experimentVersion).toBe(VESSEL_COURSE_VERSION);
      expect(vRes.session.auditTelemetry.maskedOriginId).toMatch(/^vlng_\*\*\*/);
      expect(vRes.session.auditTelemetry.uploadMode).toBe('local-only');
    }
  });

  it('submitDestroyerStep 与 submitVesselStep 兼容缺省 experimentVersion 的旧记录并拒绝 course-v1 写入口', async () => {
    state.runs.set('run-d-legacy', {
      id: 'run-d-legacy',
      userId: 'stu-1',
      reportId: null,
      originId: 'dds_legacy_1',
      vesselId: 'destroyer-055',
      appId: 'platform',
      ilabUsername: 'stu-1',
      displayName: '张同学',
      accessToken: '',
      tokenExpiresAt: null,
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: [],
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'local-only',
      // 故意省略 experimentVersion 以验证兼容旧测试 mock
    });
    const dSubmit = await submitDestroyerStep('dds_legacy_1', {
      seq: 1,
      readings: { heading: '0', speed: '10' },
      samples: [0, 8, 16, 25].map((time) => ({
        time,
        desiredHeading: 0,
        actualHeading: 0,
        yawRate: 0,
        rudder: 0,
        manualRudder: 0,
        speed: 10,
        crossTrackError: 0,
      })),
      startedAtMs: 1_700_000_001_000,
    });
    expect(dSubmit.steps).toHaveLength(1);

    state.runs.set('run-v-legacy', {
      id: 'run-v-legacy',
      userId: 'stu-1',
      reportId: null,
      originId: 'vlng_legacy_1',
      vesselId: 'fleet-lng-changheng',
      appId: 'platform',
      ilabUsername: 'stu-1',
      displayName: '张同学',
      accessToken: '',
      tokenExpiresAt: null,
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: [],
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'local-only',
    });
    const vSubmit = await submitVesselStep('vlng_legacy_1', {
      experimentKey: 'lng-berthing',
      seq: 1,
      readings: { heading: '0', speed: String(LNG_CHANGHENG_PARAMS.CRUISE_SPEED) },
      samples: [0, 10, 20, 30].map((time) => ({
        time,
        values: { heading: 0, speed: LNG_CHANGHENG_PARAMS.CRUISE_SPEED },
      })),
      startedAtMs: 1_700_000_001_000,
    });
    expect(vSubmit.steps).toHaveLength(1);

    // course-v1 记录在双入口均必须被 409 拒绝
    state.runs.set('run-d-v2', { ...state.runs.get('run-d-legacy')!, id: 'run-d-v2', originId: 'dds_v2_1', experimentVersion: VESSEL_COURSE_VERSION });
    state.runs.set('run-v-v2', { ...state.runs.get('run-v-legacy')!, id: 'run-v-v2', originId: 'vlng_v2_1', experimentVersion: VESSEL_COURSE_VERSION });

    await expect(submitDestroyerStep('dds_v2_1', {
      seq: 1,
      readings: { heading: '0', speed: '10' },
      samples: [{ time: 25, desiredHeading: 0, actualHeading: 0, yawRate: 0, rudder: 0, manualRudder: 0, speed: 10, crossTrackError: 0 }],
      startedAtMs: 1_700_000_001_000,
    })).rejects.toMatchObject({ status: 409 });

    await expect(submitVesselStep('vlng_v2_1', {
      experimentKey: 'lng-berthing',
      seq: 1,
      readings: { heading: '0', speed: String(LNG_CHANGHENG_PARAMS.CRUISE_SPEED) },
      samples: [{ time: 30, values: { heading: 0, speed: LNG_CHANGHENG_PARAMS.CRUISE_SPEED } }],
      startedAtMs: 1_700_000_001_000,
    })).rejects.toMatchObject({ status: 409 });

    await expect(completeDestroyerSession('dds_v2_1')).rejects.toMatchObject({ status: 409 });
    await expect(completeVesselSession('vlng_v2_1')).rejects.toMatchObject({ status: 409 });
  });

  it('completeDestroyerSession 与 completeVesselSession 在锁内执行 local-only/dev-bypass 且绝不把 uploaded 降级', async () => {
    state.runs.set('run-d-mono', {
      id: 'run-d-mono',
      userId: 'stu-1',
      reportId: null,
      originId: 'dds_mono_1',
      vesselId: 'destroyer-055',
      experimentVersion: 'legacy-v1',
      appId: 'platform',
      ilabUsername: 'stu-1',
      displayName: '张同学',
      accessToken: '',
      tokenExpiresAt: null,
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: makeCompletedDestroyerSteps(),
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'local-only',
    });

    // 模拟在第二次进入 withIlabRunLock 时并发回传已将其置为 uploaded
    let dLockCalls = 0;
    hooks.onQueryRaw = (sql) => {
      if (sql.includes('"IlabExperimentRun"') && sql.includes('"originId"')) {
        dLockCalls += 1;
        if (dLockCalls === 2) {
          state.runs.set('run-d-mono', {
            ...state.runs.get('run-d-mono')!,
            status: 1,
            uploadStatus: 'uploaded',
          });
        }
      }
    };
    const dOut = await completeDestroyerSession('dds_mono_1');
    expect(dOut.session.uploadStatus).toBe('uploaded');
    expect(dLockCalls).toBe(2);

    // 六船 dev-bypass 模式同样绝不降级已 uploaded
    process.env.ILAB_DEV_BYPASS = '1';
    state.runs.set('run-v-mono', {
      id: 'run-v-mono',
      userId: 'stu-1',
      reportId: null,
      originId: 'vlng_mono_1',
      vesselId: 'fleet-lng-changheng',
      experimentVersion: 'legacy-v1',
      appId: 'app-test-1',
      ilabUsername: 'ilab_stu1',
      displayName: '张同学',
      accessToken: 'dev-bypass-token',
      tokenExpiresAt: null,
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: makeCompletedLngSteps(),
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'pending',
    });
    let vLockCalls = 0;
    hooks.onQueryRaw = (sql) => {
      if (sql.includes('"IlabExperimentRun"') && sql.includes('"originId"')) {
        vLockCalls += 1;
        if (vLockCalls === 2) {
          state.runs.set('run-v-mono', {
            ...state.runs.get('run-v-mono')!,
            status: 1,
            uploadStatus: 'uploaded',
          });
        }
      }
    };
    const vOut = await completeVesselSession('vlng_mono_1');
    expect(vOut.session.uploadStatus).toBe('uploaded');
    expect(vLockCalls).toBe(2);
  });

  it('findRecoverableIlabRun 在更新前加行锁并重读最新 stepDrafts，防止覆盖并发草稿', async () => {
    state.runs.set('run-rec-1', {
      id: 'run-rec-1',
      userId: 'stu-1',
      reportId: null,
      originId: 'dds_rec_1',
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: 'app-test-1',
      ilabUsername: 'ilab_stu1',
      displayName: '张同学',
      accessToken: 'old-token',
      tokenExpiresAt: new Date(Date.now() - 10_000),
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: [],
      stepDrafts: { bySeq: { '1': { prediction: 'initial' } }, courseState: { reportClientRef: 'ref-rec-1' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'pending',
    });

    // 在 FOR UPDATE 加锁瞬间模拟另一请求刚落盘了 step 2 草稿
    hooks.onQueryRaw = (sql) => {
      if (sql.includes('"IlabExperimentRun"') && sql.includes('FOR UPDATE')) {
        const current = state.runs.get('run-rec-1')!;
        const sd = current.stepDrafts as { bySeq: Record<string, unknown>; courseState: Record<string, unknown> };
        state.runs.set('run-rec-1', {
          ...current,
          stepDrafts: {
            ...sd,
            bySeq: { ...sd.bySeq, '2': { prediction: 'concurrent-step-2' } },
          },
        });
      }
    };

    const recovered = await findRecoverableIlabRun({
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      actor: {
        kind: 'ilab',
        userId: 'stu-1',
        displayName: '张同学',
        user: { id: 'stu-1', name: '张同学', employeeNumber: 'ilab_stu1' } as never,
        grantToSet: {
          appId: 'app-test-1',
          username: 'ilab_stu1',
          displayName: '张同学',
          accessToken: 'fresh-token',
          expiresAtMs: Date.now() + 3600_000,
          upstreamCreatedAtMs: Date.now() - 1000,
        },
      },
    });

    expect(mocks.prisma.$queryRaw).toHaveBeenCalled();
    const savedDrafts = recovered?.stepDrafts as { bySeq?: Record<string, Record<string, string>>; courseState?: Record<string, unknown> };
    expect(savedDrafts.bySeq?.['1']?.prediction).toBe('initial');
    expect(savedDrafts.bySeq?.['2']?.prediction).toBe('concurrent-step-2');
    expect(recovered?.accessToken).toBe('fresh-token');
  });

  it('ilab-course-upload.ts 3 处写点受 withIlabRunLock 保护：reportId 冲突抛 409，local-only/dev-bypass 不降级 uploaded', async () => {
    const startMs = Date.now() - 120_000;
    state.reports.set('rep-upload-1', {
      id: 'rep-upload-1',
      userId: 'stu-1',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      clientRef: 'ref-upload-1',
      status: 'submitted',
      score: 90,
      maxScore: 100,
      revision: 1,
      reportHtml: '<html><body><p>课程报告</p></body></html>',
      rubric: null,
      finalizedAt: null,
    });
    state.runs.set('run-upload-1', {
      id: 'run-upload-1',
      userId: 'stu-1',
      reportId: null,
      originId: 'dds_upload_1',
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: 'platform',
      ilabUsername: 'stu-1',
      displayName: '张同学',
      accessToken: '',
      tokenExpiresAt: null,
      startTimeMs: BigInt(startMs),
      createdAt: new Date(startMs),
      status: 2,
      score: 0,
      steps: [],
      stepDrafts: { bySeq: { '1': { prediction: 'keep-me' } }, courseState: { reportClientRef: 'ref-upload-1' } },
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'local-only',
    });

    // 写点 1：绑定 reportId 时若锁内发现已被绑定给其他报告，抛 409
    hooks.onQueryRaw = () => {
      state.runs.set('run-upload-1', { ...state.runs.get('run-upload-1')!, reportId: 'other-report-id' });
    };
    await expect(uploadCourseReportToIlab({
      reportId: 'rep-upload-1',
      actorUserId: 'stu-1',
      originId: 'dds_upload_1',
    })).rejects.toMatchObject({ status: 409 });

    // 写点 2：local-only 写点锁内发现并发变为 uploaded 时绝不降级为 local-only
    hooks.onQueryRaw = null;
    state.runs.set('run-upload-1', {
      ...state.runs.get('run-upload-1')!,
      reportId: 'rep-upload-1',
      uploadStatus: 'local-only',
    });
    hooks.onQueryRaw = () => {
      state.runs.set('run-upload-1', {
        ...state.runs.get('run-upload-1')!,
        status: 1,
        uploadStatus: 'uploaded',
      });
    };
    const localResult = await uploadCourseReportToIlab({
      reportId: 'rep-upload-1',
      actorUserId: 'stu-1',
      originId: 'dds_upload_1',
    });
    expect(localResult.uploaded).toBe(true);
    expect(state.runs.get('run-upload-1')!.uploadStatus).toBe('uploaded');

    // 写点 3：dev-bypass 写点锁内发现并发变为 uploaded 时绝不降级为 skipped
    process.env.ILAB_DEV_BYPASS = '1';
    state.runs.set('run-upload-1', {
      ...state.runs.get('run-upload-1')!,
      appId: 'app-test-1',
      accessToken: 'dev-bypass-token',
      status: 2,
      uploadStatus: 'pending',
    });
    hooks.onQueryRaw = () => {
      state.runs.set('run-upload-1', {
        ...state.runs.get('run-upload-1')!,
        status: 1,
        uploadStatus: 'uploaded',
      });
    };
    const bypassResult = await uploadCourseReportToIlab({
      reportId: 'rep-upload-1',
      actorUserId: 'stu-1',
      originId: 'dds_upload_1',
    });
    expect(bypassResult.uploaded).toBe(true);
    expect(state.runs.get('run-upload-1')!.uploadStatus).toBe('uploaded');
  });

  it('ilab-report-sync.ts 加行锁、拒绝跨版本与已终审 course-v1 覆盖，并对已终审 legacy-v1 重试幂等返回', async () => {
    state.runs.set('run-sync-1', {
      id: 'run-sync-1',
      userId: 'stu-1',
      reportId: 'rep-course-v1',
      originId: 'dds_sync_1',
      vesselId: 'destroyer-055',
      experimentVersion: VESSEL_COURSE_VERSION,
      appId: 'app-test-1',
      ilabUsername: 'stu-1',
      displayName: '张同学',
      accessToken: 'tok',
      tokenExpiresAt: null,
      startTimeMs: BigInt(1_700_000_000_000),
      status: 2,
      score: 0,
      steps: [],
      stepDrafts: {},
      aiLedger: emptyAiLedger(),
      reportHtml: null,
      uploadStatus: 'pending',
    });
    state.reports.set('rep-course-v1', {
      id: 'rep-course-v1',
      userId: 'stu-1',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      status: 'finalized',
      title: '原课程报告',
      score: 95,
      maxScore: 100,
      reportHtml: '<p>原终审报告</p>',
      rubric: {
        steps: Array.from({ length: 20 }, (_, i) => {
          const l = vesselCourseStepReviewLimits('destroyer', i + 1);
          return { stepSequence: i + 1, attemptId: `a-${i + 1}`, ...l, feedback: '' };
        }),
      },
    });

    // 1) 跨版本写（legacy-v1 试图写 course-v1 报告）-> 409 拒绝
    await expect(syncPlatformReportForIlabRun({
      runId: 'run-sync-1',
      userId: 'stu-1',
      experimentKey: 'destroyer',
      experimentVersion: 'legacy-v1',
      title: '覆盖尝试',
      score: 60,
      maxScore: 100,
      reportHtml: '<p>覆盖</p>',
      stepScores: [],
    })).rejects.toMatchObject({ status: 409 });
    expect(mocks.prisma.$queryRaw).toHaveBeenCalled();

    // 2) 同为 course-v1 且已 finalized -> fail closed 409 拒绝覆盖
    await expect(syncPlatformReportForIlabRun({
      runId: 'run-sync-1',
      userId: 'stu-1',
      experimentKey: 'destroyer',
      experimentVersion: VESSEL_COURSE_VERSION,
      title: '再次覆盖',
      score: 70,
      maxScore: 100,
      reportHtml: '<p>覆写终审</p>',
      stepScores: [],
    })).rejects.toMatchObject({ status: 409 });
    expect(state.reports.get('rep-course-v1')!.score).toBe(95);

    // 3) legacy-v1 且已 finalized（如外部回传失败重传）-> 幂等返回原 reportId 且不重覆写
    state.runs.set('run-sync-legacy', {
      ...state.runs.get('run-sync-1')!,
      id: 'run-sync-legacy',
      reportId: 'rep-legacy-v1',
      experimentVersion: 'legacy-v1',
    });
    state.reports.set('rep-legacy-v1', {
      id: 'rep-legacy-v1',
      userId: 'stu-1',
      experimentKey: 'destroyer-055',
      experimentVersion: 'legacy-v1',
      status: 'finalized',
      title: '旧版终审报告',
      score: 88,
      maxScore: 100,
      reportHtml: '<p>旧版终审</p>',
    });
    mocks.prisma.virtualSimulationReport.update.mockClear();
    const legacyRetry = await syncPlatformReportForIlabRun({
      runId: 'run-sync-legacy',
      userId: 'stu-1',
      experimentKey: 'destroyer-055',
      experimentVersion: 'legacy-v1',
      title: '重传同步',
      score: 88,
      maxScore: 100,
      reportHtml: '<p>旧版重传</p>',
      stepScores: [],
    });
    expect(legacyRetry).toEqual({ reportId: 'rep-legacy-v1' });
    expect(mocks.prisma.virtualSimulationReport.update).not.toHaveBeenCalled();
  });
});
