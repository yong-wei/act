import { randomUUID } from 'node:crypto';
import { PrismaClient, type Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeControlOdysseyServerStep } from '@/lib/control-engine/server';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_SHOP_CONFIG,
  OdysseyExecution,
  type OdysseyRunConfig,
} from '@/features/control-odyssey/domain/public-api';

const state = vi.hoisted(() => ({
  db: null as any,
  userId: '',
  generateText: vi.fn(),
  isAiAvailable: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({
  getServerSession: async () => ({
    user: { id: state.userId, name: '合成账户', role: 'STUDENT' },
  }),
}));
vi.mock('@/lib/auth', () => ({
  authOptions: {},
  getServerAuthSession: async () => ({
    user: { id: state.userId, name: '合成账户', role: 'STUDENT' },
  }),
}));
vi.mock('@/lib/prisma', () => ({
  prisma: new Proxy(
    {},
    {
      get: (_target, key) => {
        const value = state.db[key];
        return typeof value === 'function' ? value.bind(state.db) : value;
      },
    },
  ),
}));
vi.mock('@/lib/data-governance/simulation-task-learning-fact', () => ({
  persistAcceptedSimulationTaskEvidence: async () => false,
}));
vi.mock('ai', () => ({
  generateText: state.generateText,
}));
vi.mock('@/lib/ai/provider-runtime', () => ({
  getConfiguredAIModel: async () => ({ id: 'test-model' }),
  isConfiguredAIServiceAvailable: state.isAiAvailable,
}));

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
import {
  AiAdviceGenerationError,
  requestOdysseyAiAdvice,
} from '@/features/control-odyssey/server/public-api';

const databaseUrl = process.env.ODYSSEY_TEST_DATABASE_URL;
const config: OdysseyRunConfig = {
  controlMode: 'AUTO',
  controllerId: 'P',
  pidParams: { kp: 1.6, ki: 0, kd: 0 },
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
  seedVersion: 2,
};

const prefix = 'odyssey-test-' + randomUUID();
let db: PrismaClient;

function recordValidTrace(levelId: string) {
  const runtime = new OdysseyExecution(levelId, 'bronze', {
    unlockedStructures: ['P'],
    hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
    seedVersion: 2,
  });
  const runConfig: OdysseyRunConfig =
    levelId === 'level-2'
      ? { ...config, pidParams: { ...config.pidParams, kp: 9.0 } }
      : config;
  while (!runtime.terminal) {
    runtime.advance(runConfig, 0, computeControlOdysseyServerStep);
  }
  expect(runtime.terminal, levelId).toBe('VICTORY');
  const points = runtime.telemetry.getPoints().map((pt) => ({
    distance: pt.distance,
    y: pt.y,
    r: pt.r,
    time: pt.time,
  }));
  return { inputTrace: runtime.getInputTrace(), ghostSamples: points };
}

describe.skipIf(!databaseUrl)('Odyssey isolated PostgreSQL v2 concurrency, 3-table writes & isolation', () => {
  beforeAll(async () => {
    const url = new URL(databaseUrl!);
    if (
      !['127.0.0.1', 'localhost'].includes(url.hostname)
      || url.port === '5432'
      || url.username !== 'odyssey_test'
    ) {
      throw new Error('此测试只允许显式提供的隔离 PostgreSQL 合成数据库。');
    }
    db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl!, max: 12 }),
    });
    state.db = db;
  });

  beforeEach(async () => {
    state.userId = prefix + '-' + randomUUID();
    state.isAiAvailable.mockResolvedValue(true);
    state.generateText.mockReset();
    await db.user.create({
      data: {
        id: state.userId,
        email: state.userId + '@example.invalid',
        name: '合成账户',
      },
    });
  });

  afterAll(async () => {
    if (!db) return;
    await db.user.deleteMany({ where: { id: { startsWith: prefix } } });
    await db.$disconnect();
  });

  it('initializes one missing ControlOdysseyProfile under concurrent calls', async () => {
    const profiles = await Promise.all(Array.from({ length: 8 }, () => getControlProfile()));
    expect(
      profiles.every(
        (profile) =>
          profile?.credits === 0
          && profile.hardwareLevels.actuator === 1
          && profile.unlockedStructures.includes('P'),
      ),
    ).toBe(true);
    expect(await db.controlOdysseyProfile.count({ where: { userId: state.userId } })).toBe(1);
  });

  it('serializes structure purchases, prevents overspending, and acknowledges migration notice', async () => {
    await db.controlOdysseyProfile.create({
      data: {
        userId: state.userId,
        credits: 1200,
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
        legacyMigrationNotice: {
          refundedCredits: 600,
          breakdown: { P: 600 },
          acknowledged: false,
          migratedAt: '2026-05-15T00:00:00.000Z',
        },
      },
    });

    await Promise.all([purchaseStructure('PI'), purchaseStructure('PI')]);
    const afterDup = await getControlProfile();
    expect(afterDup?.credits).toBe(0);
    expect(afterDup?.unlockedStructures.filter((id) => id === 'PI')).toHaveLength(1);

    await db.controlOdysseyProfile.update({
      where: { userId: state.userId },
      data: { credits: 1200, unlockedStructures: ['P'] },
    });
    const competing = await Promise.allSettled([purchaseStructure('PI'), purchaseStructure('PD')]);
    expect(competing.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await getControlProfile())?.credits).toBe(0);

    const acked = await acknowledgeLegacyMigrationNotice();
    expect(acked?.legacyMigrationNotice?.acknowledged).toBe(true);
  });

  it('serializes hardware upgrades against AI credit reservation and refunds on LLM failure', async () => {
    await db.controlOdysseyProfile.create({
      data: {
        userId: state.userId,
        credits: 410,
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      },
    });
    state.generateText.mockResolvedValueOnce({
      text: '## 推荐控制器/模块\nP\n```json\n{"controllerId":"P","pidParams":{"kp":1.6,"ki":0,"kd":0}}\n```',
    });

    const results = await Promise.allSettled([
      upgradeHardware('actuator'),
      requestOdysseyAiAdvice(state.userId, {
        levelId: 'level-1',
        tier: 'bronze',
        contextType: 'config',
      }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const afterRace = await getControlProfile();
    expect([10, 390]).toContain(afterRace?.credits);

    // Refund check on LLM failure
    await db.controlOdysseyProfile.update({
      where: { userId: state.userId },
      data: { credits: 100 },
    });
    state.generateText.mockReset();
    state.generateText.mockRejectedValueOnce(new Error('llm timeout'));
    await expect(
      requestOdysseyAiAdvice(state.userId, {
        levelId: 'level-1',
        tier: 'bronze',
        contextType: 'config',
      }),
    ).rejects.toBeInstanceOf(AiAdviceGenerationError);
    expect((await getControlProfile())?.credits).toBe(100);
  });

  it('reads updated hardware level and price on concurrent second upgrade', async () => {
    await db.controlOdysseyProfile.create({
      data: {
        userId: state.userId,
        credits: 1300,
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      },
    });
    await Promise.all([upgradeHardware('actuator'), upgradeHardware('actuator')]);
    const profile = await getControlProfile();
    expect(profile?.credits).toBe(0);
    expect(profile?.hardwareLevels.actuator).toBe(3);
  });

  it('persists 3-table runs concurrently, rewards once per run, and provides top configs + ghost trace', async () => {
    await db.controlOdysseyProfile.create({
      data: {
        userId: state.userId,
        credits: 5000,
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
        tierProgress: { 'level-1': 'silver' },
      },
    });

    const t1 = recordValidTrace('level-1');
    const t2 = recordValidTrace('level-2');

    const [upgrade, first, second] = await Promise.all([
      upgradeHardware('sensor'),
      submitGameScore('level-1', {
        runId: prefix + '-run-1',
        tier: 'bronze',
        ...t1,
      }),
      submitGameScore('level-2', {
        runId: prefix + '-run-2',
        tier: 'bronze',
        ...t2,
      }),
    ]);

    expect(upgrade?.hardwareLevels.sensor).toBe(2);
    expect(first).toMatchObject({ status: 'completed' });
    expect(second).toMatchObject({ status: 'completed' });

    const score1 = (first as { score: number }).score;
    const score2 = (second as { score: number }).score;
    // level-1 already has tierProgress='silver' (bronze cleared -> bonus 0); level-2 bronze is first clear (+350)
    const expectedCredits = 5000 - 400 + Math.floor(score1 / 100) + Math.floor(score2 / 100) + 350;
    const profile = await getControlProfile();
    expect(profile).toMatchObject({
      credits: expectedCredits,
      tierProgress: { 'level-1': 'silver', 'level-2': 'silver' },
    });

    // Idempotent retry does not double-reward
    await Promise.all([
      submitGameScore('level-1', {
        runId: prefix + '-run-1',
        tier: 'bronze',
        inputTrace: { version: 2, totalSteps: 1, changes: [] },
      }),
      submitGameScore('level-2', {
        runId: prefix + '-run-2',
        tier: 'bronze',
        ...t2,
      }),
    ]);
    expect((await getControlProfile())?.credits).toBe(expectedCredits);
    expect(await db.controlOdysseyRun.count({ where: { userId: state.userId } })).toBe(2);
    expect(
      await db.simulationRun.count({
        where: { ownerUserId: state.userId, sourceDomain: 'control-odyssey' },
      }),
    ).toBe(2);
    expect(
      await db.simulationTrace.count({
        where: { run: { ownerUserId: state.userId, sourceDomain: 'control-odyssey' } },
      }),
    ).toBe(2);

    const topConfigs = await getTopControlConfigs('level-1');
    expect(topConfigs).toHaveLength(1);
    expect(topConfigs[0].config.controllerId).toBe('P');

    const ghost = await getPersonalBestGhostTrace('level-1', 'bronze');
    expect(ghost && ghost.length > 10).toBe(true);
  }, 25_000);

  it('aggregates leaderboard per user before LIMIT 50, omits email, and isolates arenaAssigned runs', async () => {
    const otherIds = Array.from({ length: 60 }, (_, i) => `${prefix}-rank-${i}`);
    await db.user.createMany({
      data: otherIds.map((id, idx) => ({
        id,
        email: `${id}@example.invalid`,
        name: idx === 59 ? null : id,
      })),
    });

    const createRun = async (input: {
      userId: string;
      runId: string;
      score: number;
      tier: string;
      arenaAssigned?: boolean;
      levelId?: string;
    }) => {
      const simRun = await db.simulationRun.create({
        data: {
          ownerUserId: input.userId,
          resourceId: 'control-odyssey-v1',
          runKind: 'control-odyssey',
          sourceDomain: 'control-odyssey',
          sourceRefId: `${input.userId}:${input.runId}`,
          status: 'completed',
          summary: { metrics: { settlingTime: 2.8 } } as Prisma.InputJsonValue,
          protocolVersion: 'control-odyssey/v2',
          runtimeVersion: 'control-engine-wasm/v2',
          modelVersion: input.levelId ?? 'level-1',
          completedAt: new Date(),
        },
        select: { id: true },
      });
      await db.controlOdysseyRun.create({
        data: {
          simulationRunId: simRun.id,
          userId: input.userId,
          odysseyRunId: input.runId,
          levelId: input.levelId ?? 'level-1',
          tier: input.tier,
          score: input.score,
          difficultyScale: 1,
          seedVersion: 2,
          arenaAssigned: input.arenaAssigned ?? false,
          completedAt: new Date(),
        },
      });
    };

    // Multiple runs for current user + 1 Arena run with huge score (must be excluded!)
    await Promise.all([
      createRun({ userId: state.userId, runId: 'self-1', score: 9500, tier: 'bronze' }),
      createRun({ userId: state.userId, runId: 'self-2', score: 10000, tier: 'silver' }),
      createRun({
        userId: state.userId,
        runId: 'self-arena',
        score: 99999,
        tier: 'gold',
        arenaAssigned: true,
      }),
      ...otherIds.map((id, idx) =>
        createRun({
          userId: id,
          runId: `other-${idx}`,
          score: idx === 59 ? 10001 : 9999 - idx,
          tier: idx === 59 ? 'gold' : 'bronze',
        }),
      ),
    ]);

    const board = await getLevelLeaderboard('level-1');
    expect(board).toHaveLength(50);
    // otherIds[59] has name: null -> falls back to '匿名舰长' without exposing email
    expect(board[0].userName).toBe('匿名舰长');
    expect(board[0].score).toBe(10001);
    expect(board.every((row) => !('email' in row))).toBe(true);
    expect(board.filter((row) => row.userName === '合成账户')).toHaveLength(1);
    expect(board.every((row) => row.score < 99999)).toBe(true);

    // Best scores exclude arenaAssigned runs
    const profile = await getControlProfile();
    expect(profile?.bestScores['level-1']).toEqual({
      overall: 10000,
      tiers: { bronze: 9500, silver: 10000 },
    });

    expect(await getLevelLeaderboard("level-1' OR TRUE --")).toEqual([]);
  }, 20_000);

  it('allows P-only Lv1 student to complete Arena submission with official structures without arenaAssigned flag and isolates ordinary rewards', async () => {
    const isolatedName = `arena-isolated-${state.userId}`;
    await db.user.update({
      where: { id: state.userId },
      data: { name: isolatedName },
    });
    await db.controlOdysseyProfile.create({
      data: {
        userId: state.userId,
        credits: 0,
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
        tierProgress: {},
      },
    });

    const allStructures = CONTROL_SHOP_CONFIG.items.map((item) => item.unlocks.structure);
    const runtime = new OdysseyExecution('level-1', 'bronze', {
      unlockedStructures: allStructures,
      hardwareLevels: ARENA_STANDARD_HARDWARE_LEVELS,
      seedVersion: 2,
      arenaAssigned: true,
    });
    const arenaConfig: OdysseyRunConfig = {
      controlMode: 'AUTO',
      controllerId: 'PID',
      pidParams: { kp: 1.6, ki: 0.05, kd: 0.02 },
      extraParams: {
        speedFeedbackTau: 0,
        speedFeedbackGain: 0,
        feedforwardGain: 0.1,
        smithDelay: 0,
      },
      enableSpeedFeedback: false,
      enableFeedforward: true,
      enableSmithPredictor: false,
      compensator: { kind: 'lead', gain: 1, zeroFreq: 2, poleFreq: 4 },
      difficultyScale: 1,
      hardwareLevels: ARENA_STANDARD_HARDWARE_LEVELS,
      seedVersion: 2,
    };
    while (!runtime.terminal) {
      runtime.advance(arenaConfig, 0, computeControlOdysseyServerStep);
    }
    expect(runtime.terminal).toBe('VICTORY');

    const res = await submitGameScore('level-1', {
      runId: `${prefix}-arena-official-isolation`,
      tier: 'bronze',
      arenaTaskId: 'task-odyssey-level-one-growth',
      inputTrace: runtime.getInputTrace(),
    });

    expect(res).toMatchObject({
      status: 'completed',
      arenaAssigned: true,
      arenaBridgeStatus: 'succeeded',
      creditsEarned: 0,
    });
    expect((res as { arenaSubmissionId?: string }).arenaSubmissionId).toBeTruthy();

    const profile = await getControlProfile();
    expect(profile?.credits).toBe(0);
    expect(profile?.tierProgress).toEqual({});
    expect(profile?.bestScores).toEqual({});

    const board = await getLevelLeaderboard('level-1');
    expect(board.filter((row) => row.userName === isolatedName)).toHaveLength(0);
  }, 20_000);
});
