import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  getServerAuthSession: vi.fn(),
  bridgeOdysseyRunToArenaSubmission: vi.fn(),
  getArenaTaskForOdysseyLevel: vi.fn(),
  resolveAccessibleArenaPublicationForStudent: vi.fn(),
  findSubmissionByOdysseyRunId: vi.fn(),
  requestRealtimeSimulationTaskReconciliation: vi.fn(),
  replayOdysseyInput: vi.fn(),
  generateText: vi.fn(),
  getConfiguredAIModel: vi.fn(),
  isConfiguredAIServiceAvailable: vi.fn(),
  prisma: {
    $transaction: vi.fn(),
    $executeRaw: vi.fn(),
    $queryRaw: vi.fn(),
    controlOdysseyProfile: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    simulationRun: {
      create: vi.fn(),
      update: vi.fn(),
    },
    simulationTrace: {
      create: vi.fn(),
    },
    controlOdysseyRun: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    controlOdysseyAiHistory: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    controlOdysseyAiRequest: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    learningFact: {
      createMany: vi.fn(),
    },
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/features/arena/odyssey/bridge', () => ({
  bridgeOdysseyRunToArenaSubmission: mocks.bridgeOdysseyRunToArenaSubmission,
  getArenaTaskForOdysseyLevel: mocks.getArenaTaskForOdysseyLevel,
}));

vi.mock('@/features/arena/submissions/prisma-store', () => ({
  prismaArenaSubmissionStore: {
    findSubmissionByOdysseyRunId: mocks.findSubmissionByOdysseyRunId,
  },
}));

vi.mock('@/features/arena/teacher/publication-store', () => ({
  resolveAccessibleArenaPublicationForStudent: mocks.resolveAccessibleArenaPublicationForStudent,
  ArenaPublicationAccessError: class ArenaPublicationAccessError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'ArenaPublicationAccessError';
    }
  },
}));

vi.mock('@/lib/data-governance/simulation-task-reconciliation', () => ({
  requestRealtimeSimulationTaskReconciliation: mocks.requestRealtimeSimulationTaskReconciliation,
}));

vi.mock('@/features/control-odyssey/domain/official-simulation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/control-odyssey/domain/official-simulation')>();
  return {
    ...actual,
    replayOdysseyInput: mocks.replayOdysseyInput,
  };
});

vi.mock('ai', () => ({
  generateText: mocks.generateText,
}));

vi.mock('@/lib/ai/provider-runtime', () => ({
  getConfiguredAIModel: mocks.getConfiguredAIModel,
  isConfiguredAIServiceAvailable: mocks.isConfiguredAIServiceAvailable,
}));

import { resetQuotaFallbackForTests } from '@/lib/rate-limiter';
import {
  acknowledgeLegacyMigrationNotice,
  getControlProfile,
  getLevelLeaderboard,
  getPersonalBestGhostTrace,
  getTopControlConfigs,
  purchaseStructure,
  submitGameScore,
  upgradeHardware,
} from '../actions/control-odyssey';
import { POST as postAiAdvice } from '../api/control-odyssey/ai-advice/route';
import { POST as postFrontendLog } from '../api/log/frontend/route';

const makeV2Trace = (overrides: Record<string, unknown> = {}) => ({
  version: 2 as const,
  seedVersion: 2 as const,
  totalSteps: 1160,
  changes: [
    {
      step: 0,
      command: 0,
      config: {
        controlMode: 'AUTO' as const,
        controllerId: 'PID' as const,
        pidParams: { kp: 2.1, ki: 0.4, kd: 0.12 },
        extraParams: {
          speedFeedbackTau: 0,
          speedFeedbackGain: 0,
          feedforwardGain: 0,
          smithDelay: 0,
        },
        enableSpeedFeedback: false,
        enableFeedforward: false,
        enableSmithPredictor: false,
        difficultyScale: 1,
        ...overrides,
      },
    },
  ],
});

function installDurableStore() {
  let profileRow = {
    userId: 'student-1',
    credits: 100,
    unlockedStructures: ['P', 'PI', 'PD', 'PID'],
    hardwareLevels: { actuator: 2, sensor: 2, avionics: 2 },
    tierProgress: { 'level-1': 'gold', 'level-2': 'gold' } as Record<string, string>,
    legacyMigrationNotice: null as Record<string, unknown> | null,
  };
  const runsByRunId = new Map<string, Record<string, any>>();
  const simRunsById = new Map<string, Record<string, any>>();
  const tracesBySimRunId = new Map<string, Record<string, any>>();
  const aiHistory = new Map<string, { content: string; updatedAt: Date }>();
  const aiRequests = new Map<string, Record<string, any>>();
  let idSeq = 1;

  mocks.prisma.$transaction.mockImplementation(async (cb: (tx: typeof mocks.prisma) => unknown) =>
    cb(mocks.prisma),
  );
  mocks.prisma.$executeRaw.mockResolvedValue(1);
  mocks.prisma.$queryRaw.mockResolvedValue([]);

  mocks.prisma.controlOdysseyProfile.findUnique.mockImplementation(async () => ({ ...profileRow }));
  mocks.prisma.controlOdysseyProfile.upsert.mockImplementation(
    async ({ update }: { update: Record<string, any> }) => {
      if (update.credits && typeof update.credits === 'object') {
        if ('increment' in update.credits) profileRow.credits += update.credits.increment;
        if ('decrement' in update.credits) profileRow.credits -= update.credits.decrement;
      } else if (typeof update.credits === 'number') {
        profileRow.credits = update.credits;
      }
      if (update.unlockedStructures) profileRow.unlockedStructures = update.unlockedStructures;
      if (update.hardwareLevels) profileRow.hardwareLevels = update.hardwareLevels;
      if (update.tierProgress) profileRow.tierProgress = update.tierProgress;
      if ('legacyMigrationNotice' in update) {
        profileRow.legacyMigrationNotice = update.legacyMigrationNotice;
      }
      return { ...profileRow };
    },
  );

  mocks.prisma.simulationRun.create.mockImplementation(async ({ data }: { data: Record<string, any> }) => {
    const row = { ...data, id: `sim-${idSeq++}`, createdAt: new Date('2026-05-15T10:00:00.000Z') };
    simRunsById.set(row.id, row);
    return row;
  });
  mocks.prisma.simulationRun.update.mockImplementation(
    async ({ where, data }: { where: { id: string }; data: Record<string, any> }) => {
      const existing = simRunsById.get(where.id) ?? {};
      const next = { ...existing, ...data };
      simRunsById.set(where.id, next);
      return next;
    },
  );
  mocks.prisma.simulationTrace.create.mockImplementation(async ({ data }: { data: Record<string, any> }) => {
    const row = { ...data, id: `trace-${idSeq++}` };
    tracesBySimRunId.set(data.runId, row);
    return row;
  });

  const hydrateRun = (run: Record<string, any>) => ({
    ...run,
    simulationRun: {
      summary: simRunsById.get(run.simulationRunId)?.summary ?? {},
      traces: tracesBySimRunId.has(run.simulationRunId)
        ? [tracesBySimRunId.get(run.simulationRunId)]
        : [],
    },
  });

  mocks.prisma.controlOdysseyRun.findUnique.mockImplementation(
    async ({ where }: { where: { userId_odysseyRunId: { userId: string; odysseyRunId: string } } }) => {
      const found = runsByRunId.get(`${where.userId_odysseyRunId.userId}:${where.userId_odysseyRunId.odysseyRunId}`);
      return found ? hydrateRun(found) : null;
    },
  );
  mocks.prisma.controlOdysseyRun.create.mockImplementation(async ({ data }: { data: Record<string, any> }) => {
    const key = `${data.userId}:${data.odysseyRunId}`;
    if (runsByRunId.has(key)) {
      throw Object.assign(new Error('unique constraint'), { code: 'P2002' });
    }
    const row = {
      ...data,
      id: `cor-${idSeq++}`,
      completedAt: null,
      creditAppliedAt: null,
      arenaSubmissionId: null,
      officialMetrics: null,
      createdAt: new Date('2026-05-15T10:00:00.000Z'),
      updatedAt: new Date('2026-05-15T10:00:00.000Z'),
    };
    runsByRunId.set(key, row);
    return hydrateRun(row);
  });
  const matchesRunWhere = (target: Record<string, any>, where: Record<string, any>): boolean => {
    for (const [key, expected] of Object.entries(where)) {
      if (key === 'AND') {
        const list = Array.isArray(expected) ? expected : [expected];
        if (!list.every((clause) => matchesRunWhere(target, clause))) return false;
        continue;
      }
      if (key === 'OR') {
        const list = Array.isArray(expected) ? expected : [expected];
        if (!list.some((clause) => matchesRunWhere(target, clause))) return false;
        continue;
      }
      const actual = target[key];
      if (expected !== null && typeof expected === 'object' && !(expected instanceof Date)) {
        if ('lte' in expected) {
          if (actual === null || actual === undefined || actual > expected.lte) return false;
        }
        if ('not' in expected) {
          if (actual === expected.not) return false;
        }
        if ('in' in expected && Array.isArray(expected.in)) {
          if (!expected.in.includes(actual)) return false;
        }
      } else if (actual !== expected) {
        return false;
      }
    }
    return true;
  };

  mocks.prisma.controlOdysseyRun.updateMany.mockImplementation(
    async ({ where, data }: { where: Record<string, any>; data: Record<string, any> }) => {
      const target = [...runsByRunId.values()].find((r) => matchesRunWhere(r, where));
      if (!target) return { count: 0 };
      Object.assign(target, data);
      return { count: 1 };
    },
  );
  mocks.prisma.controlOdysseyRun.findFirst.mockImplementation(
    async ({ where }: { where: Record<string, any> }) => {
      const target = [...runsByRunId.values()].find((r) => matchesRunWhere(r, where));
      return target ? hydrateRun(target) : null;
    },
  );

  mocks.prisma.controlOdysseyAiHistory.findUnique.mockImplementation(
    async ({ where }: { where: { userId_levelId: { userId: string; levelId: string } } }) => {
      const key = `${where.userId_levelId.userId}:${where.userId_levelId.levelId}`;
      return aiHistory.get(key) ?? null;
    },
  );
  mocks.prisma.controlOdysseyAiHistory.upsert.mockImplementation(
    async ({ where, create, update }: { where: any; create: any; update: any }) => {
      const key = `${where.userId_levelId.userId}:${where.userId_levelId.levelId}`;
      const row = {
        content: aiHistory.has(key) ? update.content : create.content,
        updatedAt: new Date('2026-05-15T12:00:00.000Z'),
      };
      aiHistory.set(key, row);
      return row;
    },
  );
  mocks.prisma.controlOdysseyAiRequest.findMany.mockImplementation(
    async ({ where }: { where: Record<string, any> }) => {
      const now = where.leaseExpiresAt?.lte;
      return [...aiRequests.values()].filter(
        (r) =>
          (!where.userId || r.userId === where.userId)
          && (!where.status || r.status === where.status)
          && (!now || (r.leaseExpiresAt && r.leaseExpiresAt <= now)),
      );
    },
  );
  mocks.prisma.controlOdysseyAiRequest.findUnique.mockImplementation(
    async ({ where }: { where: { userId_requestId: { userId: string; requestId: string } } }) =>
      aiRequests.get(`${where.userId_requestId.userId}:${where.userId_requestId.requestId}`) ?? null,
  );
  mocks.prisma.controlOdysseyAiRequest.findFirst.mockImplementation(
    async ({ where }: { where: Record<string, any> }) => {
      const gt = where.leaseExpiresAt?.gt;
      return (
        [...aiRequests.values()].find(
          (r) =>
            (!where.userId || r.userId === where.userId)
            && (!where.levelId || r.levelId === where.levelId)
            && (!where.status || r.status === where.status)
            && (!gt || (r.leaseExpiresAt && r.leaseExpiresAt > gt)),
        ) ?? null
      );
    },
  );
  mocks.prisma.controlOdysseyAiRequest.create.mockImplementation(
    async ({ data }: { data: Record<string, any> }) => {
      const row = { ...data, id: `aireq-${idSeq++}` };
      aiRequests.set(`${data.userId}:${data.requestId}`, row);
      return row;
    },
  );
  mocks.prisma.controlOdysseyAiRequest.update.mockImplementation(
    async ({ where, data }: { where: { id: string }; data: Record<string, any> }) => {
      const target = [...aiRequests.values()].find((r) => r.id === where.id);
      if (!target) throw new Error('not found');
      Object.assign(target, data);
      return target;
    },
  );
  mocks.prisma.controlOdysseyAiRequest.updateMany.mockImplementation(
    async ({ where, data }: { where: Record<string, any>; data: Record<string, any> }) => {
      let count = 0;
      for (const r of aiRequests.values()) {
        if (where.id && r.id !== where.id) continue;
        if (where.userId && r.userId !== where.userId) continue;
        if (where.status && r.status !== where.status) continue;
        if ('leaseToken' in where && r.leaseToken !== where.leaseToken) continue;
        if (where.leaseExpiresAt?.lte && !(r.leaseExpiresAt && r.leaseExpiresAt <= where.leaseExpiresAt.lte)) {
          continue;
        }
        Object.assign(r, data);
        count += 1;
      }
      return { count };
    },
  );

    return {
    get profile() {
      return profileRow;
    },
    setProfile(patch: Partial<typeof profileRow>) {
      profileRow = { ...profileRow, ...patch };
    },
    seedRun(row: Record<string, any>) {
      const key = `${row.userId}:${row.odysseyRunId}`;
      runsByRunId.set(key, { ...row });
    },
    getRun(userId: string, runId: string) {
      return runsByRunId.get(`${userId}:${runId}`) ?? null;
    },
    expireLease(userId: string, runId: string) {
      const row = runsByRunId.get(`${userId}:${runId}`);
      if (row) row.leaseExpiresAt = new Date(0);
    },
    expireAiRequest(userId: string, requestId: string) {
      const row = aiRequests.get(`${userId}:${requestId}`);
      if (row) row.leaseExpiresAt = new Date(0);
    },
  };
}

describe('Control Odyssey v2 actions, Arena bridge & API security', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetQuotaFallbackForTests();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', name: '学生甲', role: 'STUDENT' },
    });
    mocks.getServerAuthSession.mockResolvedValue({
      user: { id: 'student-1', name: '学生甲', role: 'STUDENT' },
    });
    mocks.prisma.learningFact.createMany.mockResolvedValue({ count: 1 });
    mocks.requestRealtimeSimulationTaskReconciliation.mockResolvedValue(1);
    mocks.getArenaTaskForOdysseyLevel.mockImplementation((levelId: string) =>
      levelId === 'level-1' ? 'task-odyssey-level-one-growth' : undefined,
    );
    mocks.findSubmissionByOdysseyRunId.mockResolvedValue(null);
    mocks.resolveAccessibleArenaPublicationForStudent.mockResolvedValue({
      id: 'publication-1',
      taskId: 'task-odyssey-level-one-growth',
      classId: 'class-a',
      seasonId: 'season-2026',
      isLate: false,
    });
    mocks.bridgeOdysseyRunToArenaSubmission.mockResolvedValue({
      ok: true,
      duplicate: false,
      gameScorePreserved: true,
      submission: { id: 'submission-1' },
    });
    mocks.replayOdysseyInput.mockImplementation((input) => ({
      trace: input.inputTrace,
      metrics: {
        settlingTime: 4.2,
        maxOvershoot: 5,
        steadyError: 1.5,
        avgRelativeError: 2,
        controlEnergy: 3.4,
        controlSmoothness: 0.8,
      },
    }));
    mocks.isConfiguredAIServiceAvailable.mockResolvedValue(true);
    mocks.getConfiguredAIModel.mockResolvedValue({ id: 'mock-model' });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetQuotaFallbackForTests();
  });

  it('rejects unauthenticated submitGameScore before DB reads', async () => {
    installDurableStore();
    mocks.getServerSession.mockResolvedValueOnce(null);

    const res = await submitGameScore('level-1', {
      runId: 'unauth-run',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });

    expect(res).toMatchObject({ status: 'failed', errorCode: 'AUTH_REQUIRED' });
    expect(mocks.prisma.controlOdysseyRun.create).not.toHaveBeenCalled();
  });

  it('rejects locked level or tier for ordinary runs and rejects mid-run difficultyScale cheating', async () => {
    const store = installDurableStore();
    store.setProfile({ tierProgress: {} });

    const lockedLevel = await submitGameScore('level-5', {
      runId: 'locked-lvl',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });
    expect(lockedLevel).toMatchObject({ status: 'failed', errorCode: 'ODYSSEY_LEVEL_LOCKED' });

    const lockedTier = await submitGameScore('level-1', {
      runId: 'locked-tier',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });
    expect(lockedTier).toMatchObject({ status: 'failed', errorCode: 'ODYSSEY_LEVEL_LOCKED' });

    const actualOfficial = await vi.importActual<typeof import('@/features/control-odyssey/domain/official-simulation')>(
      '@/features/control-odyssey/domain/official-simulation',
    );
    const cheatTrace = {
      version: 2 as const,
      seedVersion: 2 as const,
      totalSteps: 1160,
      changes: [
        makeV2Trace().changes[0],
        {
          ...makeV2Trace().changes[0],
          step: 600,
          config: { ...makeV2Trace().changes[0].config, difficultyScale: 0.7 },
        },
      ],
    };
    mocks.replayOdysseyInput.mockImplementationOnce((args) => actualOfficial.replayOdysseyInput(args));

    const cheatRes = await submitGameScore('level-1', {
      runId: 'cheat-scale',
      tier: 'bronze',
      inputTrace: cheatTrace,
    });
    expect(cheatRes).toMatchObject({ status: 'failed', errorCode: 'ODYSSEY_INPUT_INVALID' });
    expect(mocks.prisma.controlOdysseyRun.create).not.toHaveBeenCalled();
  });

  it('computes ordinary score from server replay, awards first-clear bonus once per tier, and writes governed learning fact', async () => {
    const store = installDurableStore();

    // First clear of level-2 gold: base floor(14765/100)=147 + gold first-clear bonus 800 = 947
    const res = await submitGameScore('level-2', {
      runId: 'ord-run-1',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });

    expect(res).toMatchObject({
      status: 'completed',
      score: 14765,
      creditsEarned: 947,
      firstClearBonus: 800,
      arenaAssigned: false,
      arenaBridgeStatus: 'not_applicable',
      metrics: { gameTelemetrySource: 'server-rust-replay' },
    });
    expect(store.profile.credits).toBe(1047);
    expect(mocks.prisma.learningFact.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skipDuplicates: true,
        data: [
          expect.objectContaining({
            factType: 'simulation_task_evidence',
            moduleId: 'odyssey:level-2',
            sourceLogId: expect.stringMatching(/^odyssey-simulation-run:/),
          }),
        ],
      }),
    );
    expect(mocks.requestRealtimeSimulationTaskReconciliation).toHaveBeenCalledTimes(1);

    // Repeat clear of level-2 gold: base score credits ONLY (147), no second first-clear bonus
    const repeat = await submitGameScore('level-2', {
      runId: 'ord-run-2',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });
    expect(repeat).toMatchObject({
      status: 'completed',
      score: 14765,
      creditsEarned: 147,
      firstClearBonus: 0,
    });
    expect(store.profile.credits).toBe(1194);
  });

  it('awards per-tier first-clear bonuses for bronze (+350), silver (+550), and gold (+800) without doubling base credits, and isolates Arena clears', async () => {
    const store = installDurableStore();
    store.setProfile({ credits: 0, tierProgress: {} });

    // Arena gold clear (including legacy migrated Arena run with arenaAssigned=false & arenaTaskId!=null)
    // must not award or consume ordinary first-clear bonuses
    store.seedRun({
      id: 'cor-legacy-arena-bronze',
      simulationRunId: 'sim-legacy-arena-bronze',
      userId: 'student-1',
      odysseyRunId: 'legacy-arena-bronze-1',
      levelId: 'level-1',
      tier: 'bronze',
      score: 9800,
      difficultyScale: 1,
      seedVersion: 1,
      arenaAssigned: false,
      arenaTaskId: 'task-odyssey-level-one-growth',
      publicationId: null,
      arenaSubmissionId: 'sub-legacy-1',
      arenaBridgeStatus: 'succeeded',
      completedAt: new Date('2026-06-01T00:00:00.000Z'),
      creditAppliedAt: null,
      leaseToken: null,
      leaseExpiresAt: null,
      controllerSummary: {},
      officialMetrics: null,
      createdAt: new Date('2026-06-01T00:00:00.000Z'),
      updatedAt: new Date('2026-06-01T00:00:00.000Z'),
    });

    const arenaRun = await submitGameScore('level-1', {
      runId: 'arena-before-first-clear',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      publicationId: 'publication-1',
      inputTrace: makeV2Trace(),
    });
    expect(arenaRun).toMatchObject({ status: 'completed', creditsEarned: 0, firstClearBonus: 0 });
    expect(store.profile.credits).toBe(0);

    // Bronze first clear: base floor(9765/100)=97 + 350 = 447
    const bronze1 = await submitGameScore('level-1', {
      runId: 'fc-bronze-1',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });
    expect(bronze1).toMatchObject({ status: 'completed', creditsEarned: 447, firstClearBonus: 350 });

    // Bronze repeat clear: base 97 + 0
    const bronze2 = await submitGameScore('level-1', {
      runId: 'fc-bronze-2',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });
    expect(bronze2).toMatchObject({ status: 'completed', creditsEarned: 97, firstClearBonus: 0 });

    // Silver first clear: base floor(11765/100)=117 + 550 = 667
    const silver1 = await submitGameScore('level-1', {
      runId: 'fc-silver-1',
      tier: 'silver',
      inputTrace: makeV2Trace(),
    });
    expect(silver1).toMatchObject({ status: 'completed', creditsEarned: 667, firstClearBonus: 550 });

    // Silver repeat clear: base 117 + 0
    const silver2 = await submitGameScore('level-1', {
      runId: 'fc-silver-2',
      tier: 'silver',
      inputTrace: makeV2Trace(),
    });
    expect(silver2).toMatchObject({ status: 'completed', creditsEarned: 117, firstClearBonus: 0 });

    // Gold first clear: base floor(14765/100)=147 + 800 = 947
    const gold1 = await submitGameScore('level-1', {
      runId: 'fc-gold-1',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });
    expect(gold1).toMatchObject({ status: 'completed', creditsEarned: 947, firstClearBonus: 800 });

    // Gold repeat clear: base 147 + 0
    const gold2 = await submitGameScore('level-1', {
      runId: 'fc-gold-2',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });
    expect(gold2).toMatchObject({ status: 'completed', creditsEarned: 147, firstClearBonus: 0 });

    expect(store.profile.credits).toBe(447 + 97 + 667 + 117 + 947 + 147);

    // Duplicate retry of completed first-clear run returns creditsEarned=0 (no double credit)
    // while preserving authoritative runReward breakdown for UI display
    const dupRetry = await submitGameScore('level-1', {
      runId: 'fc-gold-1',
      tier: 'gold',
      inputTrace: makeV2Trace(),
    });
    expect(dupRetry).toMatchObject({
      status: 'completed',
      creditsEarned: 0,
      runReward: { creditsEarned: 947, firstClearBonus: 800 },
    });
    expect(store.profile.credits).toBe(447 + 97 + 667 + 117 + 947 + 147);

    // True lease takeover test: simulate PostgreSQL transaction rollback when finalizeRunWithLease fails
    // so creditAppliedAt != null, rewardBreakdown is persisted, and completedAt remains null
    const originalTx = mocks.prisma.$transaction.getMockImplementation()!;
    const originalSimUpdate = mocks.prisma.simulationRun.update.getMockImplementation()!;
    let simUpdateCount = 0;
    mocks.prisma.simulationRun.update.mockImplementation(async (args: any) => {
      simUpdateCount += 1;
      // 1st simulationRun.update is inside applyRunRewardsInLock (commits), 2nd is finalizeRunWithLease (throws)
      if (simUpdateCount === 2) {
        throw new Error('simulated finalize disconnect');
      }
      return originalSimUpdate(args);
    });
    mocks.prisma.$transaction.mockImplementation(async (cb: (tx: typeof mocks.prisma) => unknown) => {
      const targetRun = store.getRun('student-1', 'fc-takeover-bronze');
      const snapshot = targetRun ? { ...targetRun } : null;
      try {
        return await cb(mocks.prisma);
      } catch (err) {
        // Roll back ControlOdysseyRun fields written inside the failed finalize transaction
        if (targetRun && snapshot) {
          Object.assign(targetRun, snapshot);
        }
        throw err;
      }
    });

    const partial = await submitGameScore('level-2', {
      runId: 'fc-takeover-bronze',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });
    expect(partial).toMatchObject({ status: 'failed', errorCode: 'SCORE_SUBMISSION_FAILED' });
    const creditsAfterPartial = store.profile.credits;
    expect(creditsAfterPartial).toBe(447 + 97 + 667 + 117 + 947 + 147 + 447);

    // Confirm failed finalize rolled back completedAt while reward commit stayed durable
    const midRun = store.getRun('student-1', 'fc-takeover-bronze');
    expect(midRun?.creditAppliedAt).toBeInstanceOf(Date);
    expect(midRun?.completedAt).toBeNull();

    mocks.prisma.simulationRun.update.mockImplementation(originalSimUpdate);
    mocks.prisma.$transaction.mockImplementation(originalTx);
    store.expireLease('student-1', 'fc-takeover-bronze');

    const updateCallsBeforeRecovery = mocks.prisma.simulationRun.update.mock.calls.length;
    const recovered = await submitGameScore('level-2', {
      runId: 'fc-takeover-bronze',
      tier: 'bronze',
      inputTrace: makeV2Trace(),
    });
    expect(recovered).toMatchObject({
      status: 'completed',
      creditsEarned: 0,
      runReward: { creditsEarned: 447, firstClearBonus: 350 },
    });
    // Confirm takeover actually ran finalizeRunWithLease (1 simulationRun.update) and set completedAt without double-crediting
    expect(mocks.prisma.simulationRun.update.mock.calls.length).toBe(updateCallsBeforeRecovery + 1);
    expect(store.getRun('student-1', 'fc-takeover-bronze')?.completedAt).toBeInstanceOf(Date);
    expect(store.profile.credits).toBe(creditsAfterPartial);
  });

  it('enforces Arena isolation law: arenaAssigned=true grants zero credits, zero tierProgress, zero ordinary facts', async () => {
    const store = installDurableStore();
    store.setProfile({ credits: 50, tierProgress: {} });

    const res = await submitGameScore('level-1', {
      runId: 'arena-isolated-1',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      publicationId: 'publication-1',
      inputTrace: makeV2Trace(),
    });

    expect(res).toMatchObject({
      status: 'completed',
      arenaAssigned: true,
      arenaBridgeStatus: 'succeeded',
      arenaSubmissionId: 'submission-1',
      creditsEarned: 0,
    });
    expect(store.profile.credits).toBe(50);
    expect(store.profile.tierProgress).toEqual({});
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.requestRealtimeSimulationTaskReconciliation).not.toHaveBeenCalled();
  });

  it('derives arenaAssigned=true from arenaTaskId, replays with Arena official structures/hardware for P-only Lv1 profile, and rejects invalid arena flags', async () => {
    const store = installDurableStore();
    store.setProfile({
      credits: 0,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      tierProgress: {},
    });

    // Rejects arenaAssigned: true without arenaTaskId
    const missingTask = await submitGameScore('level-1', {
      runId: 'missing-arena-task',
      tier: 'bronze',
      arenaAssigned: true,
      inputTrace: makeV2Trace(),
    });
    expect(missingTask).toMatchObject({ status: 'failed', errorCode: 'ODYSSEY_INPUT_INVALID' });

    // Rejects mismatched arenaTaskId even without arenaAssigned flag
    const mismatchedTask = await submitGameScore('level-2', {
      runId: 'wrong-arena-task',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      inputTrace: makeV2Trace(),
    });
    expect(mismatchedTask).toMatchObject({ status: 'failed', errorCode: 'ODYSSEY_INPUT_INVALID' });
    expect(mocks.prisma.controlOdysseyRun.create).not.toHaveBeenCalled();

    // Real replay with PID + FF + LEAD on a P-only / Lv1 ordinary profile when arenaTaskId is supplied WITHOUT arenaAssigned: true
    const actualDomain = await vi.importActual<typeof import('@/features/control-odyssey/domain/public-api')>(
      '@/features/control-odyssey/domain/public-api',
    );
    const actualOfficial = await vi.importActual<typeof import('@/features/control-odyssey/domain/official-simulation')>(
      '@/features/control-odyssey/domain/official-simulation',
    );
    const { computeControlOdysseyServerStep } = await import('@/lib/control-engine/server');
    const exec = new actualDomain.OdysseyExecution('level-1', 'bronze', {
      unlockedStructures: ['P', 'PI', 'PD', 'PID', 'LEAD', 'LAG', 'LEAD_LAG', 'VFB', 'FF', 'TWO_DOF', 'SMITH'],
      hardwareLevels: actualDomain.ARENA_STANDARD_HARDWARE_LEVELS,
      seedVersion: 2,
      arenaAssigned: true,
    });
    const arenaCfg = {
      controlMode: 'AUTO' as const,
      controllerId: 'PID' as const,
      pidParams: { kp: 1.6, ki: 0.05, kd: 0.02 },
      extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0.1, smithDelay: 0 },
      enableSpeedFeedback: false,
      enableFeedforward: true,
      enableSmithPredictor: false,
      compensator: { kind: 'lead' as const, gain: 1, zeroFreq: 2, poleFreq: 4 },
      difficultyScale: 1,
      hardwareLevels: actualDomain.ARENA_STANDARD_HARDWARE_LEVELS,
      seedVersion: 2 as const,
    };
    while (!exec.terminal) {
      exec.advance(arenaCfg, 0, computeControlOdysseyServerStep);
    }
    expect(exec.terminal).toBe('VICTORY');

    mocks.replayOdysseyInput.mockImplementationOnce((args) => actualOfficial.replayOdysseyInput(args));
    const res = await submitGameScore('level-1', {
      runId: 'arena-official-structures-without-flag',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      inputTrace: exec.getInputTrace(),
    });

    expect(res).toMatchObject({
      status: 'completed',
      arenaAssigned: true,
      arenaBridgeStatus: 'succeeded',
      arenaSubmissionId: 'submission-1',
      creditsEarned: 0,
    });
    expect(store.profile.credits).toBe(0);
    expect(store.profile.tierProgress).toEqual({});
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('immediately returns pending (400ms) on active lease conflict without spinning and retries transient Arena failure', async () => {
    const store = installDurableStore();

    // First call: transient Arena failure -> completedAt set, arenaBridgeStatus = failed_retryable, lease released
    mocks.bridgeOdysseyRunToArenaSubmission.mockResolvedValueOnce({
      ok: false,
      reason: 'temporary database timeout',
      gameScorePreserved: true,
    });
    const first = await submitGameScore('level-1', {
      runId: 'retryable-run',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      publicationId: 'publication-1',
      inputTrace: makeV2Trace(),
    });
    expect(first).toMatchObject({
      status: 'completed',
      arenaBridgeStatus: 'failed_retryable',
    });
    expect(store.getRun('student-1', 'retryable-run')?.leaseToken).toBeNull();

    // Second call with same runId succeeds Arena bridge without duplicating credits
    const second = await submitGameScore('level-1', {
      runId: 'retryable-run',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      publicationId: 'publication-1',
      inputTrace: makeV2Trace(),
    });
    expect(second).toMatchObject({
      status: 'completed',
      arenaBridgeStatus: 'succeeded',
      arenaSubmissionId: 'submission-1',
      creditsEarned: 0,
    });
    expect(mocks.bridgeOdysseyRunToArenaSubmission).toHaveBeenCalledTimes(2);
  });

  it('marks permanent Arena rejections as failed_permanent, releases lease immediately, and does not retry', async () => {
    const store = installDurableStore();

    const first = await submitGameScore('level-1', {
      runId: 'manual-permanent',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      inputTrace: makeV2Trace({ controlMode: 'MANUAL' }),
    });
    expect(first).toMatchObject({
      status: 'completed',
      arenaBridgeStatus: 'failed_permanent',
    });
    expect(store.getRun('student-1', 'manual-permanent')?.leaseToken).toBeNull();
    expect(mocks.bridgeOdysseyRunToArenaSubmission).not.toHaveBeenCalled();

    // Re-calling does NOT retry Arena bridge
    const second = await submitGameScore('level-1', {
      runId: 'manual-permanent',
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      inputTrace: makeV2Trace(),
    });
    expect(second).toMatchObject({
      status: 'completed',
      arenaBridgeStatus: 'failed_permanent',
    });
    expect(mocks.bridgeOdysseyRunToArenaSubmission).not.toHaveBeenCalled();
  });

  it('returns pending immediately with retryAfterMs=400 when lease is held by another caller', async () => {
    installDurableStore();
    let releaseFirst!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    mocks.bridgeOdysseyRunToArenaSubmission.mockImplementationOnce(async () => {
      await gate;
      return {
        ok: true,
        duplicate: false,
        gameScorePreserved: true,
        submission: { id: 'sub-concurrent' },
      };
    });

    const p1 = submitGameScore('level-1', {
      runId: 'concurrent-lease',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      inputTrace: makeV2Trace(),
    });
    await new Promise((r) => setTimeout(r, 10));
    const p2 = await submitGameScore('level-1', {
      runId: 'concurrent-lease',
      tier: 'gold',
      arenaTaskId: 'task-odyssey-level-one-growth',
      arenaAssigned: true,
      inputTrace: makeV2Trace(),
    });
    expect(p2).toEqual({ status: 'pending', runId: 'concurrent-lease', retryAfterMs: 400 });

    releaseFirst();
    const r1 = await p1;
    expect(r1).toMatchObject({ status: 'completed', arenaSubmissionId: 'sub-concurrent' });
  });

  it('supports purchaseStructure, upgradeHardware, and acknowledgeLegacyMigrationNotice', async () => {
    const store = installDurableStore();
    store.setProfile({
      credits: 3000,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      legacyMigrationNotice: {
        refundedCredits: 1800,
        breakdown: { P: 600, PID: 1200 },
        acknowledged: false,
        migratedAt: '2026-05-15T00:00:00.000Z',
      },
    });

    const afterShop = await purchaseStructure('LEAD');
    expect(afterShop?.credits).toBe(2000);
    expect(afterShop?.unlockedStructures).toContain('LEAD');

    await expect(purchaseStructure('LEAD_LAG')).rejects.toThrow('未满足前置解锁条件');

    const afterHw = await upgradeHardware('actuator');
    expect(afterHw?.credits).toBe(1600);
    expect(afterHw?.hardwareLevels.actuator).toBe(2);

    const afterAck = await acknowledgeLegacyMigrationNotice();
    expect(afterAck?.legacyMigrationNotice?.acknowledged).toBe(true);
    expect((await getControlProfile())?.legacyMigrationNotice?.acknowledged).toBe(true);
  });

  it('reads anonymous leaderboard without email projection and reads top configs / ghost trace', async () => {
    installDurableStore();
    mocks.prisma.$queryRaw.mockResolvedValueOnce([
      {
        userId: 'u-1',
        score: 9800,
        tier: 'silver',
        createdAt: new Date('2026-05-15T10:00:00.000Z'),
        metrics: { settlingTime: 2.8 },
        name: null,
        image: null,
      },
    ]);

    const board = await getLevelLeaderboard('level-1');
    expect(board).toHaveLength(1);
    expect(board[0].userName).toBe('匿名舰长');
    expect(board[0]).not.toHaveProperty('email');

    // Unknown levelId is rejected before touching DB or cache (including when cache is active)
    const prevNodeEnv = process.env.NODE_ENV;
    const prevVitest = process.env.VITEST;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      delete process.env.VITEST;
      expect(await getLevelLeaderboard('nonexistent-level')).toEqual([]);
      expect(await getLevelLeaderboard('nonexistent-level')).toEqual([]);
      expect(mocks.prisma.$queryRaw).toHaveBeenCalledTimes(1);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevVitest !== undefined) process.env.VITEST = prevVitest;
    }
    expect(await getTopControlConfigs('nonexistent-level')).toEqual([]);
    expect(mocks.prisma.controlOdysseyRun.findMany).not.toHaveBeenCalled();
    expect(await getPersonalBestGhostTrace('nonexistent-level', 'bronze')).toBeNull();
    expect(mocks.prisma.controlOdysseyRun.findFirst).not.toHaveBeenCalled();

    mocks.prisma.controlOdysseyRun.findMany.mockResolvedValueOnce([
      {
        score: 9900,
        tier: 'bronze',
        difficultyScale: 1,
        controllerSummary: { controlMode: 'AUTO', controllerId: 'P', pidParams: { kp: 1.6, ki: 0, kd: 0 } },
        createdAt: new Date('2026-05-15T10:00:00.000Z'),
      },
    ]);
    const configs = await getTopControlConfigs('level-1');
    expect(configs[0]).toMatchObject({ score: 9900, config: { controllerId: 'P' } });

    mocks.prisma.controlOdysseyRun.findFirst.mockResolvedValueOnce({
      seedVersion: 2,
      simulationRun: {
        traces: [
          {
            summaryMetrics: {
              ghostSamples: [{ distance: 100, y: 200, r: 200, time: 0 }],
            },
          },
        ],
      },
    });
    const ghost = await getPersonalBestGhostTrace('level-1', 'bronze');
    expect(ghost).toEqual([{ distance: 100, y: 200, r: 200, time: 0 }]);
  });

  it('atomically reserves 20 credits for AI advice, clamps params, and refunds on LLM failure', async () => {
    const store = installDurableStore();
    store.setProfile({
      credits: 45,
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
    });
    mocks.prisma.controlOdysseyRun.findMany.mockResolvedValue([]);

    // 1. Unauthenticated -> 401
    mocks.getServerAuthSession.mockResolvedValueOnce(null);
    const unauth = await postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config' }),
      }),
    );
    expect(unauth.status).toBe(401);

    // 2. LLM failure -> refunds 20 credits
    mocks.generateText.mockRejectedValueOnce(new Error('upstream timeout'));
    const failedRes = await postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config' }),
      }),
    );
    expect(failedRes.status).toBe(503);
    const failedBody = await failedRes.json();
    expect(failedBody).toMatchObject({ refunded: true, credits: 45 });
    expect(store.profile.credits).toBe(45);

    // 3. LLM success -> charges 20 credits, clamps disallowed PID/FF down to P-only bounds
    mocks.generateText.mockResolvedValueOnce({
      text: [
        '## 推荐控制器/模块',
        '建议使用 P 控制。',
        '```json',
        JSON.stringify({
          controllerId: 'PID',
          pidParams: { kp: 99, ki: 5, kd: 5 },
          enableFeedforward: true,
          extraParams: { feedforwardGain: 1.5 },
        }),
        '```',
      ].join('\n'),
    });
    const okRes = await postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-15', tier: 'gold', contextType: 'config' }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.credits).toBe(25);
    expect(okBody.recommendedParams).toMatchObject({
      controllerId: 'P',
      pidParams: { kp: 10, ki: 0, kd: 0 },
      enableFeedforward: false,
    });
  });

  it('hardens POST /api/log/frontend with 401 auth, 413 4KB cap, and 429 rate limit', async () => {
    mocks.getServerAuthSession.mockResolvedValueOnce(null);
    expect(
      (
        await postFrontendLog(
          new Request('http://localhost/api/log/frontend', {
            method: 'POST',
            body: JSON.stringify({ content: 'hello' }),
          }),
        )
      ).status,
    ).toBe(401);

    const oversized = await postFrontendLog(
      new Request('http://localhost/api/log/frontend', {
        method: 'POST',
        body: JSON.stringify({ content: 'x'.repeat(5000) }),
      }),
    );
    expect(oversized.status).toBe(413);

    process.env.FRONTEND_LOG_RATE_LIMIT_MAX = '1';
    const r1 = await postFrontendLog(
      new Request('http://localhost/api/log/frontend', {
        method: 'POST',
        body: JSON.stringify({ type: 'ui', content: 'ok' }),
      }),
    );
    const r2 = await postFrontendLog(
      new Request('http://localhost/api/log/frontend', {
        method: 'POST',
        body: JSON.stringify({ type: 'ui', content: 'ok-2' }),
      }),
    );
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(429);
  });

  it('G06, G07 & G09: fences expired AI lease with leaseToken, reclaims expired reservation on profile load for 0-credit user, and returns live balance on cache replay', async () => {
    const store = installDurableStore();
    store.setProfile({ credits: 100, unlockedStructures: ['P'] });

    let rejectA!: (err: Error) => void;
    let resolveB!: (val: { text: string; finishReason: string }) => void;

    mocks.generateText
      .mockImplementationOnce(
        () =>
          new Promise((_res, rej) => {
            rejectA = rej;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveB = res;
          }),
      );

    // 1. Request A reserves 20 credits (100 -> 80) and hangs
    const reqAPromise = postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config', requestId: 'req-race-1' }),
      }),
    );
    await new Promise((r) => setTimeout(r, 15));
    expect(store.profile.credits).toBe(80);

    // 2. Request A lease expires; Request B with same requestId reclaims A (+20 -> 100) and reserves (-20 -> 80) with new leaseToken
    store.expireAiRequest('student-1', 'req-race-1');
    const reqBPromise = postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config', requestId: 'req-race-1' }),
      }),
    );
    await new Promise((r) => setTimeout(r, 15));
    expect(store.profile.credits).toBe(80);

    // 3. Stale Request A now fails — its old leaseToken MUST NOT refund B's reservation!
    rejectA(new Error('upstream timeout'));
    const resA = await reqAPromise;
    expect(resA.status).toBe(503);
    expect(store.profile.credits).toBe(80);

    // 4. Request B completes cleanly with its own leaseToken
    resolveB({
      text: '## 推荐\n```json\n{"controllerId":"P","pidParams":{"kp":1.6,"ki":0,"kd":0}}\n```',
      finishReason: 'stop',
    });
    const resB = await reqBPromise;
    expect(resB.status).toBe(200);
    expect(store.profile.credits).toBe(80);

    // 5. G09: Balance grows to 180; replaying completed requestId returns LIVE 180 instead of stale 80
    store.setProfile({ credits: 180 });
    const replayRes = await postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config', requestId: 'req-race-1' }),
      }),
    );
    expect(replayRes.status).toBe(200);
    const replayBody = await replayRes.json();
    expect(replayBody.credits).toBe(180);

    // 6. G07: Low-balance user (20 -> 0 after crash) gets refunded automatically via getControlProfile()
    store.setProfile({ credits: 20 });
    let hangC!: (err: Error) => void;
    mocks.generateText.mockImplementationOnce(
      () =>
        new Promise((_res, rej) => {
          hangC = rej;
        }),
    );
    const reqCPromise = postAiAdvice(
      new Request('http://localhost/api/control-odyssey/ai-advice', {
        method: 'POST',
        body: JSON.stringify({ levelId: 'level-1', tier: 'bronze', contextType: 'config', requestId: 'req-crash-low' }),
      }),
    );
    await new Promise((r) => setTimeout(r, 15));
    expect(store.profile.credits).toBe(0);

    store.expireAiRequest('student-1', 'req-crash-low');
    const recoveredProfile = await getControlProfile();
    expect(recoveredProfile?.credits).toBe(20);

    // Cleanly settle hanging C (old leaseToken must not double-refund 20 -> 40!)
    hangC(new Error('crashed'));
    await reqCPromise;
    expect(store.profile.credits).toBe(20);
  });
});
