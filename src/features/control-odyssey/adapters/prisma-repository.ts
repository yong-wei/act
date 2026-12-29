import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createControlOdysseyReplayStep } from '@/lib/control-engine/server';
import { materializeOdysseyTaskEvidence } from '@/lib/data-governance/simulation-task-materialization';
import { persistAcceptedSimulationTaskEvidence } from '@/lib/data-governance/simulation-task-learning-fact';
import { hashSemanticFingerprintValue } from '@/lib/data-governance/simulation-task-evidence';
import { requestRealtimeSimulationTaskReconciliation } from '@/lib/data-governance/simulation-task-reconciliation';
import { sceneTraceSourceRefId } from '@/lib/data-governance/simulation-scene-run-persistence';
import {
  DEFAULT_HARDWARE_LEVELS,
  OdysseyExecution,
  getFirstClearBonus,
  normalizeHardwareLevels,
  resolveTierUnlock,
} from '../domain/public-api';
import type {
  ArenaBridgeStatus,
  BaseControllerId,
  CompensatorKind,
  ControlAiHistory,
  ControlBestScores,
  ControlConfigSnapshot,
  ControlHardwareLevels,
  ControllerId,
  GhostAppearanceSnapshot,
  GhostTraceSample,
  LeaderboardEntry,
  LegacyMigrationNotice,
  LevelTier,
  OdysseyInputTrace,
  OdysseyStructureId,
  PersonalBestGhostReplay,
} from '../public-api';

const VALID_STRUCTURE_IDS = new Set<OdysseyStructureId>([
  'P',
  'PI',
  'PD',
  'PID',
  'VFB',
  'FF',
  'SMITH',
  'LEAD',
  'LAG',
  'LEAD_LAG',
  'TWO_DOF',
]);

const VALID_CONTROLLER_IDS = new Set<ControllerId>([
  'P',
  'PI',
  'PD',
  'PID',
  'VFB',
  'FF',
  'SMITH',
]);

export const MAX_AI_HISTORY_CONTENT_LENGTH = 16384;
const MAX_GHOST_SAMPLES = 240;

export class OdysseyLeaseLostError extends Error {
  constructor(message = 'Odyssey run lease ownership was lost.') {
    super(message);
    this.name = 'OdysseyLeaseLostError';
  }
}

export interface ProfileRowData {
  userId: string;
  credits: number;
  unlockedStructures: OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  tierProgress: Record<string, LevelTier>;
  legacyMigrationNotice: LegacyMigrationNotice | null;
}

export interface PersistedOdysseyRunRecord {
  id: string;
  simulationRunId: string;
  userId: string;
  odysseyRunId: string;
  levelId: string;
  tier: string;
  score: number;
  difficultyScale: number;
  seedVersion: number;
  arenaAssigned: boolean;
  arenaTaskId: string | null;
  publicationId: string | null;
  arenaSubmissionId: string | null;
  arenaBridgeStatus: ArenaBridgeStatus;
  completedAt: Date | null;
  creditAppliedAt: Date | null;
  leaseToken: string | null;
  leaseExpiresAt: Date | null;
  controllerSummary: Record<string, unknown>;
  officialMetrics: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  simulationRunSummary: Record<string, unknown>;
  traceSummaryMetrics: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

export const isLevelTier = (value: unknown): value is LevelTier =>
  value === 'bronze' || value === 'silver' || value === 'gold';

const isArenaBridgeStatus = (value: unknown): value is ArenaBridgeStatus =>
  value === 'not_applicable'
  || value === 'pending'
  || value === 'succeeded'
  || value === 'failed_retryable'
  || value === 'failed_permanent';

export const isPrismaUniqueConflict = (error: unknown): boolean =>
  isRecord(error) && error.code === 'P2002';

export function normalizeUnlockedStructures(value: unknown): OdysseyStructureId[] {
  const result: OdysseyStructureId[] = ['P'];
  if (!Array.isArray(value)) return result;
  for (const item of value) {
    if (typeof item === 'string' && VALID_STRUCTURE_IDS.has(item as OdysseyStructureId)) {
      const typed = item as OdysseyStructureId;
      if (!result.includes(typed)) result.push(typed);
    }
  }
  return result;
}

export function normalizeTierProgress(value: unknown): Record<string, LevelTier> {
  if (!isRecord(value)) return {};
  const progress: Record<string, LevelTier> = {};
  for (const [levelId, tier] of Object.entries(value)) {
    if (isLevelTier(tier)) {
      progress[levelId] = tier;
    }
  }
  return progress;
}

export function normalizeLegacyMigrationNotice(value: unknown): LegacyMigrationNotice | null {
  if (!isRecord(value)) return null;
  const refundedCredits = typeof value.refundedCredits === 'number' && Number.isFinite(value.refundedCredits)
    ? Math.max(0, Math.floor(value.refundedCredits))
    : 0;
  const acknowledged = value.acknowledged === true;
  const migratedAt = typeof value.migratedAt === 'string' ? value.migratedAt : new Date(0).toISOString();
  const breakdown: Partial<Record<ControllerId, number>> = {};
  if (isRecord(value.breakdown)) {
    for (const [key, amount] of Object.entries(value.breakdown)) {
      if (
        VALID_CONTROLLER_IDS.has(key as ControllerId)
        && typeof amount === 'number'
        && Number.isFinite(amount)
      ) {
        breakdown[key as ControllerId] = amount;
      }
    }
  }
  return {
    refundedCredits,
    breakdown,
    acknowledged,
    migratedAt,
  };
}

function toProfileData(row: {
  userId: string;
  credits: number;
  unlockedStructures: unknown;
  hardwareLevels: unknown;
  tierProgress: unknown;
  legacyMigrationNotice: unknown;
}): ProfileRowData {
  return {
    userId: row.userId,
    credits: row.credits,
    unlockedStructures: normalizeUnlockedStructures(row.unlockedStructures),
    hardwareLevels: normalizeHardwareLevels(row.hardwareLevels as Record<string, unknown> | null),
    tierProgress: normalizeTierProgress(row.tierProgress),
    legacyMigrationNotice: normalizeLegacyMigrationNotice(row.legacyMigrationNotice),
  };
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, canonicalize(nested)]),
    );
  }
  return value;
}

function sha256Hex(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex');
}

export function sanitizeGhostSamples(raw: unknown): GhostTraceSample[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const valid: GhostTraceSample[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const distance = typeof item.distance === 'number'
      ? item.distance
      : (typeof item.x === 'number' ? item.x : item.worldX);
    const y = typeof item.y === 'number' ? item.y : item.shipY;
    const r = typeof item.r === 'number' ? item.r : item.referenceY;
    const time = typeof item.time === 'number' ? item.time : item.t;
    if (
      typeof distance === 'number' && Number.isFinite(distance)
      && typeof y === 'number' && Number.isFinite(y)
    ) {
      valid.push({
        distance,
        y,
        ...(typeof r === 'number' && Number.isFinite(r) ? { r } : {}),
        ...(typeof time === 'number' && Number.isFinite(time) ? { time } : {}),
      });
    }
    if (valid.length >= 20_000) break;
  }
  if (valid.length <= MAX_GHOST_SAMPLES) return valid;
  const stride = Math.ceil(valid.length / MAX_GHOST_SAMPLES);
  const sampled: GhostTraceSample[] = [];
  for (let index = 0; index < valid.length; index += stride) {
    sampled.push(valid[index]);
  }
  const last = valid[valid.length - 1];
  if (sampled[sampled.length - 1] !== last) {
    sampled.push(last);
  }
  return sampled;
}

function toPersistedRunRecord(row: Record<string, any>): PersistedOdysseyRunRecord {
  const simRun = isRecord(row.simulationRun) ? row.simulationRun : {};
  const traces = Array.isArray(simRun.traces) ? simRun.traces : [];
  const firstTrace = isRecord(traces[0]) ? traces[0] : {};
  return {
    id: String(row.id),
    simulationRunId: String(row.simulationRunId),
    userId: String(row.userId),
    odysseyRunId: String(row.odysseyRunId),
    levelId: String(row.levelId),
    tier: String(row.tier),
    score: Number(row.score),
    difficultyScale: Number(row.difficultyScale),
    seedVersion: Number(row.seedVersion ?? 2),
    arenaAssigned: Boolean(row.arenaAssigned),
    arenaTaskId: typeof row.arenaTaskId === 'string' ? row.arenaTaskId : null,
    publicationId: typeof row.publicationId === 'string' ? row.publicationId : null,
    arenaSubmissionId: typeof row.arenaSubmissionId === 'string' ? row.arenaSubmissionId : null,
    arenaBridgeStatus: isArenaBridgeStatus(row.arenaBridgeStatus) ? row.arenaBridgeStatus : 'not_applicable',
    completedAt: row.completedAt instanceof Date ? row.completedAt : null,
    creditAppliedAt: row.creditAppliedAt instanceof Date ? row.creditAppliedAt : null,
    leaseToken: typeof row.leaseToken === 'string' ? row.leaseToken : null,
    leaseExpiresAt: row.leaseExpiresAt instanceof Date ? row.leaseExpiresAt : null,
    controllerSummary: isRecord(row.controllerSummary) ? row.controllerSummary : {},
    officialMetrics: isRecord(row.officialMetrics) ? row.officialMetrics : null,
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(0),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt : new Date(0),
    simulationRunSummary: isRecord(simRun.summary) ? simRun.summary : {},
    traceSummaryMetrics: isRecord(firstTrace.summaryMetrics) ? firstTrace.summaryMetrics : {},
  };
}

export async function withOdysseyAccountLock<T>(
  userId: string,
  action: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${`control-odyssey:${userId}`}))`);
    return action(tx);
  });
}

export async function findOrCreateProfile(
  userId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ProfileRowData> {
  const row = await db.controlOdysseyProfile.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      credits: 0,
      unlockedStructures: ['P'] as unknown as Prisma.InputJsonValue,
      hardwareLevels: DEFAULT_HARDWARE_LEVELS as unknown as Prisma.InputJsonValue,
      tierProgress: {} as Prisma.InputJsonValue,
    },
    select: {
      userId: true,
      credits: true,
      unlockedStructures: true,
      hardwareLevels: true,
      tierProgress: true,
      legacyMigrationNotice: true,
    },
  });
  return toProfileData(row);
}

export async function findProfile(
  userId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ProfileRowData | null> {
  const row = await db.controlOdysseyProfile.findUnique({
    where: { userId },
    select: {
      userId: true,
      credits: true,
      unlockedStructures: true,
      hardwareLevels: true,
      tierProgress: true,
      legacyMigrationNotice: true,
    },
  });
  return row ? toProfileData(row) : null;
}

export async function saveProfileUpdate(
  userId: string,
  update: {
    credits?: number | { increment: number } | { decrement: number };
    unlockedStructures?: OdysseyStructureId[];
    hardwareLevels?: ControlHardwareLevels;
    tierProgress?: Record<string, LevelTier>;
    legacyMigrationNotice?: LegacyMigrationNotice | null;
  },
  createDefaults: {
    credits: number;
    unlockedStructures: OdysseyStructureId[];
    hardwareLevels: ControlHardwareLevels;
    tierProgress: Record<string, LevelTier>;
    legacyMigrationNotice?: LegacyMigrationNotice | null;
  },
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ProfileRowData> {
  const row = await db.controlOdysseyProfile.upsert({
    where: { userId },
    update: {
      ...(update.credits !== undefined ? { credits: update.credits } : {}),
      ...(update.unlockedStructures !== undefined
        ? { unlockedStructures: update.unlockedStructures as unknown as Prisma.InputJsonValue }
        : {}),
      ...(update.hardwareLevels !== undefined
        ? { hardwareLevels: update.hardwareLevels as unknown as Prisma.InputJsonValue }
        : {}),
      ...(update.tierProgress !== undefined
        ? { tierProgress: update.tierProgress as unknown as Prisma.InputJsonValue }
        : {}),
      ...(update.legacyMigrationNotice !== undefined
        ? {
            legacyMigrationNotice:
              update.legacyMigrationNotice === null
                ? Prisma.JsonNull
                : (update.legacyMigrationNotice as unknown as Prisma.InputJsonValue),
          }
        : {}),
    },
    create: {
      userId,
      credits: createDefaults.credits,
      unlockedStructures: createDefaults.unlockedStructures as unknown as Prisma.InputJsonValue,
      hardwareLevels: createDefaults.hardwareLevels as unknown as Prisma.InputJsonValue,
      tierProgress: createDefaults.tierProgress as unknown as Prisma.InputJsonValue,
      ...(createDefaults.legacyMigrationNotice !== undefined
        ? {
            legacyMigrationNotice:
              createDefaults.legacyMigrationNotice === null
                ? Prisma.JsonNull
                : (createDefaults.legacyMigrationNotice as unknown as Prisma.InputJsonValue),
          }
        : {}),
    },
    select: {
      userId: true,
      credits: true,
      unlockedStructures: true,
      hardwareLevels: true,
      tierProgress: true,
      legacyMigrationNotice: true,
    },
  });
  return toProfileData(row);
}

export async function queryBestScores(
  userId: string,
  db: Pick<Prisma.TransactionClient, '$queryRaw'> = prisma,
): Promise<ControlBestScores> {
  const rows = await db.$queryRaw<{ levelId: string; tier: string | null; score: number }[]>(Prisma.sql`
    SELECT "levelId", "tier", MAX("score")::int AS "score"
    FROM "ControlOdysseyRun"
    WHERE "userId" = ${userId}
      AND "arenaAssigned" = false
      AND "completedAt" IS NOT NULL
    GROUP BY "levelId", "tier"
  `);
  const best: ControlBestScores = {};
  for (const row of rows) {
    if (!row.levelId) continue;
    const score = Number(row.score);
    if (!Number.isFinite(score)) continue;
    const item = (best[row.levelId] ??= { overall: score, tiers: {} });
    item.overall = Math.max(item.overall, score);
    const tier = row.tier;
    if (isLevelTier(tier)) {
      item.tiers[tier] = Math.max(item.tiers[tier] ?? 0, score);
    }
  }
  return best;
}

export async function findRunByUserAndRunId(
  userId: string,
  odysseyRunId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<PersistedOdysseyRunRecord | null> {
  const row = await db.controlOdysseyRun.findUnique({
    where: {
      userId_odysseyRunId: {
        userId,
        odysseyRunId,
      },
    },
    include: {
      simulationRun: {
        select: {
          summary: true,
          traces: {
            where: { chunkIndex: 0 },
            take: 1,
            select: {
              summaryMetrics: true,
            },
          },
        },
      },
    },
  });
  return row ? toPersistedRunRecord(row as unknown as Record<string, unknown>) : null;
}

export async function createRunWithLease(input: {
  userId: string;
  odysseyRunId: string;
  levelId: string;
  tier: LevelTier;
  score: number;
  difficultyScale: number;
  seedVersion: number;
  arenaAssigned: boolean;
  arenaTaskId: string | null;
  publicationId: string | null;
  arenaBridgeStatus: ArenaBridgeStatus;
  leaseToken: string;
  leaseExpiresAt: Date;
  controllerSummary: Record<string, unknown>;
  metrics: Record<string, unknown>;
  inputTrace: OdysseyInputTrace;
  ghostSamples: GhostTraceSample[];
}): Promise<{ created: true; run: PersistedOdysseyRunRecord } | { created: false }> {
  const sourceRefId = sceneTraceSourceRefId(input.userId, input.odysseyRunId);
  const checksum = sha256Hex(input.inputTrace);
  const now = new Date();
  const runSummary = {
    score: input.score,
    levelId: input.levelId,
    tier: input.tier,
    metrics: input.metrics,
    controllerSummary: input.controllerSummary,
    arenaAssigned: input.arenaAssigned,
    arenaTaskId: input.arenaTaskId,
  };
  const traceSummaryMetrics = {
    metrics: input.metrics,
    inputTrace: input.inputTrace,
    ghostSamples: input.ghostSamples,
  };

  try {
    const createdRun = await prisma.$transaction(async (tx) => {
      const simRun = await tx.simulationRun.create({
        data: {
          ownerUserId: input.userId,
          resourceId: 'control-odyssey-v1',
          publicationId: input.publicationId,
          runKind: 'control-odyssey',
          sourceDomain: 'control-odyssey',
          sourceRefId,
          status: 'running',
          summary: runSummary as unknown as Prisma.InputJsonValue,
          protocolVersion: 'control-odyssey/v2',
          runtimeVersion: 'control-engine-wasm/v2',
          modelVersion: input.levelId,
          startedAt: now,
        },
        select: { id: true, summary: true },
      });

      await tx.simulationTrace.create({
        data: {
          runId: simRun.id,
          chunkIndex: 0,
          protocolVersion: 'control-odyssey/v2',
          runtimeVersion: 'control-engine-wasm/v2',
          modelVersion: input.levelId,
          checksum,
          summaryMetrics: traceSummaryMetrics as unknown as Prisma.InputJsonValue,
          sampleCount: input.inputTrace.totalSteps,
          sampleCadence: 60,
          sampleStorageUri: null,
        },
      });

      const odysseyRun = await tx.controlOdysseyRun.create({
        data: {
          simulationRunId: simRun.id,
          userId: input.userId,
          odysseyRunId: input.odysseyRunId,
          levelId: input.levelId,
          tier: input.tier,
          score: input.score,
          difficultyScale: input.difficultyScale,
          seedVersion: input.seedVersion,
          arenaAssigned: input.arenaAssigned,
          arenaTaskId: input.arenaTaskId,
          publicationId: input.publicationId,
          arenaBridgeStatus: input.arenaBridgeStatus,
          leaseToken: input.leaseToken,
          leaseExpiresAt: input.leaseExpiresAt,
          controllerSummary: input.controllerSummary as unknown as Prisma.InputJsonValue,
        },
        include: {
          simulationRun: {
            select: {
              summary: true,
              traces: {
                where: { chunkIndex: 0 },
                take: 1,
                select: {
                  summaryMetrics: true,
                },
              },
            },
          },
        },
      });

      return toPersistedRunRecord(odysseyRun as unknown as Record<string, unknown>);
    });

    return { created: true, run: createdRun };
  } catch (error) {
    if (isPrismaUniqueConflict(error)) {
      return { created: false };
    }
    throw error;
  }
}

export async function claimRunLease(
  runDbId: string,
  userId: string,
  odysseyRunId: string,
  leaseToken: string,
  leaseExpiresAt: Date,
): Promise<{ claimed: boolean; run: PersistedOdysseyRunRecord | null }> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const acquired = await tx.controlOdysseyRun.updateMany({
      where: {
        id: runDbId,
        AND: [
          {
            OR: [
              { leaseToken: null },
              { leaseExpiresAt: null },
              { leaseExpiresAt: { lte: now } },
            ],
          },
          {
            OR: [
              { completedAt: null },
              {
                arenaTaskId: { not: null },
                arenaSubmissionId: null,
                arenaBridgeStatus: { in: ['pending', 'failed_retryable'] },
              },
            ],
          },
        ],
      },
      data: {
        leaseToken,
        leaseExpiresAt,
      },
    });

    const latest = await findRunByUserAndRunId(userId, odysseyRunId, tx);
    return {
      claimed: acquired.count === 1 && latest !== null,
      run: latest,
    };
  });
}

export async function releaseRunLease(runDbId: string, leaseToken: string): Promise<void> {
  await prisma.controlOdysseyRun.updateMany({
    where: {
      id: runDbId,
      leaseToken,
    },
    data: {
      leaseToken: null,
      leaseExpiresAt: null,
    },
  });
}

function resolveNextTierProgressValue(
  currentTier: LevelTier | undefined,
  completedTier: LevelTier,
): LevelTier {
  const rank = (tier: LevelTier) => (tier === 'gold' ? 2 : tier === 'silver' ? 1 : 0);
  const current = currentTier ?? 'bronze';
  if (rank(completedTier) < rank(current)) return current;
  return current === 'bronze' ? 'silver' : 'gold';
}

function isTierAlreadyClearedByProgress(
  currentTierProgress: LevelTier | undefined,
  tier: LevelTier,
): boolean {
  if (tier === 'bronze') {
    return currentTierProgress === 'silver' || currentTierProgress === 'gold';
  }
  if (tier === 'silver') {
    return currentTierProgress === 'gold';
  }
  return false;
}

export async function applyRunRewardsInLock(input: {
  userId: string;
  runDbId: string;
  simulationRunId?: string;
  simulationRunSummary?: Record<string, unknown>;
  leaseToken: string;
  leaseExpiresAt: Date;
  levelId: string;
  tier: LevelTier;
  creditsEarned: number;
}): Promise<{
  creditAppliedAt: Date;
  credits: number;
  tierProgress: Record<string, LevelTier>;
  creditsEarned: number;
  firstClearBonus: number;
}> {
  const creditAppliedAt = new Date();
  return withOdysseyAccountLock(input.userId, async (tx) => {
    const claimed = await tx.controlOdysseyRun.updateMany({
      where: {
        id: input.runDbId,
        leaseToken: input.leaseToken,
        creditAppliedAt: null,
        arenaAssigned: false,
        arenaTaskId: null,
      },
      data: {
        creditAppliedAt,
        leaseExpiresAt: input.leaseExpiresAt,
      },
    });
    if (claimed.count !== 1) {
      throw new OdysseyLeaseLostError();
    }

    const currentProfile = await findProfile(input.userId, tx);
    const unlockedStructures = currentProfile?.unlockedStructures ?? ['P'];
    const hardwareLevels = currentProfile?.hardwareLevels ?? DEFAULT_HARDWARE_LEVELS;
    const latestProgress = currentProfile?.tierProgress ?? {};

    let alreadyCleared = isTierAlreadyClearedByProgress(latestProgress[input.levelId], input.tier);
    if (!alreadyCleared) {
      const priorClearedRun = await tx.controlOdysseyRun.findFirst({
        where: {
          userId: input.userId,
          arenaAssigned: false,
          arenaTaskId: null,
          levelId: input.levelId,
          tier: input.tier,
          id: { not: input.runDbId },
          OR: [
            { creditAppliedAt: { not: null } },
            { completedAt: { not: null } },
          ],
        },
        select: { id: true },
      });
      alreadyCleared = Boolean(priorClearedRun);
    }

    const firstClearBonus = alreadyCleared ? 0 : getFirstClearBonus(input.tier);
    const totalCreditsEarned = input.creditsEarned + firstClearBonus;

    const nextProgress = {
      ...latestProgress,
      [input.levelId]: resolveNextTierProgressValue(latestProgress[input.levelId], input.tier),
    };

    const updated = await saveProfileUpdate(
      input.userId,
      {
        credits: { increment: totalCreditsEarned },
        tierProgress: nextProgress,
      },
      {
        credits: totalCreditsEarned,
        unlockedStructures,
        hardwareLevels,
        tierProgress: nextProgress,
      },
      tx,
    );

    if (input.simulationRunId) {
      await tx.simulationRun.update({
        where: { id: input.simulationRunId },
        data: {
          summary: {
            ...(input.simulationRunSummary ?? {}),
            rewardBreakdown: {
              baseCredits: input.creditsEarned,
              firstClearBonus,
              creditsEarned: totalCreditsEarned,
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });
    }

    return {
      creditAppliedAt,
      credits: updated.credits,
      tierProgress: updated.tierProgress,
      creditsEarned: totalCreditsEarned,
      firstClearBonus,
    };
  });
}

export async function saveRunOfficialMetrics(input: {
  runDbId: string;
  leaseToken: string;
  leaseExpiresAt: Date;
  officialMetrics: Record<string, unknown>;
}): Promise<void> {
  const res = await prisma.controlOdysseyRun.updateMany({
    where: {
      id: input.runDbId,
      leaseToken: input.leaseToken,
    },
    data: {
      officialMetrics: input.officialMetrics as unknown as Prisma.InputJsonValue,
      leaseExpiresAt: input.leaseExpiresAt,
    },
  });
  if (res.count !== 1) {
    throw new OdysseyLeaseLostError();
  }
}

export async function finalizeRunWithLease(input: {
  runDbId: string;
  simulationRunId: string;
  leaseToken: string;
  completedAt: Date;
  arenaBridgeStatus: ArenaBridgeStatus;
  arenaSubmissionId?: string | null;
  simulationRunSummary?: Record<string, unknown>;
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.controlOdysseyRun.updateMany({
      where: {
        id: input.runDbId,
        leaseToken: input.leaseToken,
      },
      data: {
        completedAt: input.completedAt,
        arenaBridgeStatus: input.arenaBridgeStatus,
        ...(input.arenaSubmissionId !== undefined
          ? { arenaSubmissionId: input.arenaSubmissionId }
          : {}),
        leaseToken: null,
        leaseExpiresAt: null,
      },
    });
    if (updated.count !== 1) {
      throw new OdysseyLeaseLostError();
    }

    await tx.simulationRun.update({
      where: { id: input.simulationRunId },
      data: {
        status: 'completed',
        completedAt: input.completedAt,
        ...(input.simulationRunSummary
          ? { summary: input.simulationRunSummary as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });
  });
}

export async function persistOrdinaryOdysseyEvidence(input: {
  userId: string;
  role: string | null;
  simulationRunId: string;
  levelId: string;
  score: number;
  completedAt: Date;
  controllerSummary: Record<string, unknown>;
}): Promise<void> {
  if (input.role?.toUpperCase() !== 'STUDENT') return;

  const taskEvidence = materializeOdysseyTaskEvidence({
    actor: { userId: input.userId, role: 'student' },
    eventType: 'odyssey_persistent_clear',
    levelId: input.levelId,
    isArenaAssigned: false,
    sourceArtifactId: input.simulationRunId,
    occurredAt: input.completedAt.toISOString(),
    persistentClear: true,
    fingerprint: {
      modelRef: input.levelId,
      controllerConfigHash: hashSemanticFingerprintValue(input.controllerSummary),
    },
    summary: {
      sourceRef: `SimulationRun:${input.simulationRunId}`,
      qualityBand: 'full',
      metrics: {
        score: Number.isFinite(input.score) ? input.score : 0,
      },
      label: 'Odyssey persistent clear',
    },
  });

  const persisted = await persistAcceptedSimulationTaskEvidence(prisma, taskEvidence, {
    userId: input.userId,
    sourceLogId: `odyssey-simulation-run:${input.simulationRunId}`,
  });

  if (persisted) {
    await requestRealtimeSimulationTaskReconciliation(prisma, {
      userId: input.userId,
      reason: 'odyssey-task-evidence',
    });
  }
}

export async function queryLevelLeaderboard(levelId: string): Promise<LeaderboardEntry[]> {
  const rows = await prisma.$queryRaw<
    {
      userId: string;
      score: number;
      tier: string | null;
      createdAt: Date;
      metrics: unknown;
      name: string | null;
      image: string | null;
    }[]
  >(Prisma.sql`
    WITH best AS (
      SELECT DISTINCT ON ("userId")
        "userId",
        "score",
        "tier",
        "simulationRunId",
        "createdAt",
        "id"
      FROM "ControlOdysseyRun"
      WHERE "arenaAssigned" = false
        AND "completedAt" IS NOT NULL
        AND "levelId" = ${levelId}
      ORDER BY "userId", "score" DESC, "createdAt" ASC, "id" ASC
    )
    SELECT
      best."userId",
      best."score",
      best."tier",
      best."createdAt",
      sr."summary"->'metrics' AS "metrics",
      u."name",
      u."image"
    FROM best
    JOIN "User" u ON u."id" = best."userId"
    JOIN "SimulationRun" sr ON sr."id" = best."simulationRunId"
    ORDER BY best."score" DESC, best."createdAt" ASC, best."userId" ASC
    LIMIT 50
  `);

  return rows.map((row, index) => {
    const tier: LevelTier | undefined = isLevelTier(row.tier) ? row.tier : undefined;
    const rawName = row.name?.trim() ?? '';
    const safeUserName = rawName && !rawName.includes('@') ? rawName : '匿名舰长';
    const rawMetrics = isRecord(row.metrics) ? row.metrics : null;
    const safeMetrics = rawMetrics
      ? {
          ...(typeof rawMetrics.maxOvershoot === 'number' && Number.isFinite(rawMetrics.maxOvershoot)
            ? { maxOvershoot: rawMetrics.maxOvershoot }
            : {}),
          ...(typeof rawMetrics.steadyError === 'number' && Number.isFinite(rawMetrics.steadyError)
            ? { steadyError: rawMetrics.steadyError }
            : {}),
          ...(typeof rawMetrics.avgRelativeError === 'number' && Number.isFinite(rawMetrics.avgRelativeError)
            ? { avgRelativeError: rawMetrics.avgRelativeError }
            : {}),
          ...(typeof rawMetrics.settlingTime === 'number' && Number.isFinite(rawMetrics.settlingTime)
            ? { settlingTime: rawMetrics.settlingTime }
            : {}),
        }
      : null;
    return {
      rank: index + 1,
      userName: safeUserName,
      userImage: row.image,
      score: Number(row.score),
      metrics: safeMetrics && Object.keys(safeMetrics).length > 0 ? safeMetrics : null,
      tier,
      createdAt: row.createdAt,
    };
  });
}

export async function queryTopControlConfigs(
  userId: string,
  levelId: string,
): Promise<ControlConfigSnapshot[]> {
  const rows = await prisma.controlOdysseyRun.findMany({
    where: {
      userId,
      levelId,
      arenaAssigned: false,
      completedAt: { not: null },
    },
    orderBy: [{ score: 'desc' }, { createdAt: 'asc' }],
    take: 3,
    select: {
      score: true,
      tier: true,
      difficultyScale: true,
      controllerSummary: true,
      createdAt: true,
    },
  });

  return rows.map((row) => {
    const summary = isRecord(row.controllerSummary) ? row.controllerSummary : {};
    const tier: LevelTier | undefined = isLevelTier(row.tier) ? row.tier : undefined;
    return {
      score: row.score,
      createdAt: row.createdAt.toISOString(),
      metrics: null,
      config: {
        tier,
        controlMode: typeof summary.controlMode === 'string' ? summary.controlMode : undefined,
        controllerId:
          typeof summary.controllerId === 'string'
            ? (summary.controllerId as ControlConfigSnapshot['config']['controllerId'])
            : undefined,
        pidParams: isRecord(summary.pidParams)
          ? (summary.pidParams as ControlConfigSnapshot['config']['pidParams'])
          : undefined,
        extraParams: isRecord(summary.extraParams)
          ? (summary.extraParams as ControlConfigSnapshot['config']['extraParams'])
          : undefined,
        enableSpeedFeedback:
          typeof summary.enableSpeedFeedback === 'boolean'
            ? summary.enableSpeedFeedback
            : undefined,
        enableFeedforward:
          typeof summary.enableFeedforward === 'boolean'
            ? summary.enableFeedforward
            : undefined,
        enableSmithPredictor:
          typeof summary.enableSmithPredictor === 'boolean'
            ? summary.enableSmithPredictor
            : undefined,
        compensator: isRecord(summary.compensator)
          ? (summary.compensator as unknown as ControlConfigSnapshot['config']['compensator'])
          : undefined,
        twoDof: isRecord(summary.twoDof)
          ? (summary.twoDof as unknown as ControlConfigSnapshot['config']['twoDof'])
          : undefined,
        difficultyScale: row.difficultyScale,
      },
    };
  });
}

const VALID_BASE_CONTROLLERS = new Set<BaseControllerId>(['P', 'PI', 'PD', 'PID']);
const VALID_COMPENSATOR_KINDS = new Set<CompensatorKind>(['none', 'lead', 'lag', 'lead_lag']);

function clampLegacyToHwLevel(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 1;
  return Math.min(5, Math.max(1, Math.ceil(value / 2)));
}

export function extractGhostAppearanceSnapshot(
  controllerSummary: unknown,
  inputTrace: Record<string, unknown> | null,
): GhostAppearanceSnapshot | null {
  const summary = isRecord(controllerSummary) ? controllerSummary : null;
  const firstChange = inputTrace && Array.isArray(inputTrace.changes) && isRecord(inputTrace.changes[0])
    ? inputTrace.changes[0]
    : null;
  const firstConfig = firstChange && isRecord(firstChange.config) ? firstChange.config : null;

  const source = summary && Object.keys(summary).length > 0 ? summary : firstConfig;
  if (!source) return null;

  const controlMode: 'MANUAL' | 'AUTO' = source.controlMode === 'MANUAL' ? 'MANUAL' : 'AUTO';
  const rawControllerId = typeof source.controllerId === 'string' ? source.controllerId : 'P';
  const controllerId: BaseControllerId = VALID_BASE_CONTROLLERS.has(rawControllerId as BaseControllerId)
    ? (rawControllerId as BaseControllerId)
    : 'P';

  const rawComp = isRecord(source.compensator) ? source.compensator.kind : undefined;
  const compensatorKind: CompensatorKind =
    typeof rawComp === 'string' && VALID_COMPENSATOR_KINDS.has(rawComp as CompensatorKind)
      ? (rawComp as CompensatorKind)
      : 'none';

  const authorityHw = summary && isRecord(summary.authoritySnapshot) && isRecord(summary.authoritySnapshot.hardwareLevels)
    ? summary.authoritySnapshot.hardwareLevels
    : null;
  const directHw = isRecord(source.hardwareLevels)
    ? source.hardwareLevels
    : (firstConfig && isRecord(firstConfig.hardwareLevels) ? firstConfig.hardwareLevels : null);
  const legacyLevels =
    (summary && isRecord(summary.legacyControllerLevels) ? summary.legacyControllerLevels : null)
    ?? (summary && isRecord(summary.authoritySnapshot) && isRecord(summary.authoritySnapshot.legacyControllerLevels)
      ? summary.authoritySnapshot.legacyControllerLevels
      : null)
    ?? (firstConfig && isRecord(firstConfig.outputLevels) ? firstConfig.outputLevels : null);

  let hardwareLevels: ControlHardwareLevels;
  if (authorityHw) {
    hardwareLevels = normalizeHardwareLevels(authorityHw);
  } else if (directHw) {
    hardwareLevels = normalizeHardwareLevels(directHw);
  } else if (legacyLevels) {
    const pLv = typeof legacyLevels.P === 'number' ? legacyLevels.P : 1;
    const sensorRaw = Math.max(
      typeof legacyLevels.VFB === 'number' ? legacyLevels.VFB : 0,
      typeof legacyLevels.FF === 'number' ? legacyLevels.FF : 0,
      1,
    );
    const avionicsRaw = Math.max(
      typeof legacyLevels.PID === 'number' ? legacyLevels.PID : 0,
      typeof legacyLevels.PI === 'number' ? legacyLevels.PI : 0,
      typeof legacyLevels.PD === 'number' ? legacyLevels.PD : 0,
      typeof legacyLevels.SMITH === 'number' ? legacyLevels.SMITH : 0,
      1,
    );
    hardwareLevels = {
      actuator: clampLegacyToHwLevel(pLv),
      sensor: clampLegacyToHwLevel(sensorRaw),
      avionics: clampLegacyToHwLevel(avionicsRaw),
    };
  } else {
    hardwareLevels = { ...DEFAULT_HARDWARE_LEVELS };
  }

  return {
    controlMode,
    controllerId,
    compensatorKind,
    enableFeedforward: Boolean(source.enableFeedforward),
    enableSpeedFeedback: Boolean(source.enableSpeedFeedback),
    enableSmithPredictor: Boolean(source.enableSmithPredictor),
    enableTwoDof: Boolean(isRecord(source.twoDof) && source.twoDof.enabled),
    hardwareLevels,
  };
}

export async function queryPersonalBestGhostReplay(
  userId: string,
  levelId: string,
  tier: LevelTier,
): Promise<PersonalBestGhostReplay | null> {
  const bestRun = await prisma.controlOdysseyRun.findFirst({
    where: {
      userId,
      levelId,
      tier,
      arenaAssigned: false,
      completedAt: { not: null },
    },
    orderBy: [{ score: 'desc' }, { createdAt: 'asc' }],
    select: {
      seedVersion: true,
      controllerSummary: true,
      simulationRun: {
        select: {
          traces: {
            where: { chunkIndex: 0 },
            take: 1,
            select: {
              summaryMetrics: true,
            },
          },
        },
      },
    },
  });

  if (!bestRun) return null;
  const trace = bestRun.simulationRun?.traces?.[0];
  const summaryMetrics = isRecord(trace?.summaryMetrics) ? trace.summaryMetrics : {};
  const inputTrace = isRecord(summaryMetrics.inputTrace) ? summaryMetrics.inputTrace : null;
  const appearance = extractGhostAppearanceSnapshot(bestRun.controllerSummary, inputTrace);

  const directSamples = sanitizeGhostSamples(summaryMetrics.ghostSamples);
  if (directSamples.length > 0) {
    return { samples: directSamples, appearance };
  }

  if (!inputTrace || !Array.isArray(inputTrace.changes) || inputTrace.changes.length === 0) {
    return null;
  }

  try {
    const firstChange = isRecord(inputTrace.changes[0]) ? inputTrace.changes[0] : null;
    const firstConfig = firstChange && isRecord(firstChange.config)
      ? firstChange.config
      : {};
    const isV2 = inputTrace.version === 2;
    const legacyLevels = isRecord(firstConfig.outputLevels)
      ? (firstConfig.outputLevels as Record<ControllerId, number>)
      : { P: 5, PI: 5, PD: 5, PID: 5, VFB: 5, FF: 5, SMITH: 5 };
    const hardwareLevels = isRecord(firstConfig.hardwareLevels)
      ? normalizeHardwareLevels(firstConfig.hardwareLevels)
      : DEFAULT_HARDWARE_LEVELS;
    const seedVersion: 1 | 2 = bestRun.seedVersion === 1 || inputTrace.version === 1 ? 1 : 2;
    const execution = new OdysseyExecution(
      levelId,
      tier,
      isV2
        ? {
            unlockedStructures: Array.from(VALID_STRUCTURE_IDS),
            hardwareLevels,
            seedVersion,
          }
        : legacyLevels,
    );
    const stepFn = createControlOdysseyReplayStep();
    const typedTrace = inputTrace as unknown as OdysseyInputTrace;
    let changeIdx = 0;
    let currentChange = typedTrace.changes[0];
    while (!execution.terminal && execution.trace.totalSteps < typedTrace.totalSteps) {
      while (
        changeIdx + 1 < typedTrace.changes.length
        && typedTrace.changes[changeIdx + 1].step <= execution.trace.totalSteps
      ) {
        changeIdx += 1;
        currentChange = typedTrace.changes[changeIdx];
      }
      const command = currentChange.command;
      execution.advance(currentChange.config, command, stepFn);
    }
    const points = execution.telemetry.getPoints().map((point) => ({
      distance: point.distance,
      y: point.rawY ?? point.y,
      r: point.r,
      time: point.time,
    }));
    const sampled = sanitizeGhostSamples(points);
    return sampled.length > 0 ? { samples: sampled, appearance } : null;
  } catch {
    return null;
  }
}

export async function queryPersonalBestGhostTrace(
  userId: string,
  levelId: string,
  tier: LevelTier,
): Promise<GhostTraceSample[] | null> {
  const replay = await queryPersonalBestGhostReplay(userId, levelId, tier);
  return replay?.samples ?? null;
}

export async function queryAiHistory(
  userId: string,
  levelId: string,
): Promise<ControlAiHistory | null> {
  const row = await prisma.controlOdysseyAiHistory.findUnique({
    where: {
      userId_levelId: {
        userId,
        levelId,
      },
    },
    select: {
      content: true,
      updatedAt: true,
    },
  });
  if (!row) return null;
  return {
    content: row.content,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function upsertAiHistory(
  userId: string,
  levelId: string,
  content: string,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ControlAiHistory> {
  const boundedContent = content.slice(0, MAX_AI_HISTORY_CONTENT_LENGTH);
  const row = await db.controlOdysseyAiHistory.upsert({
    where: {
      userId_levelId: {
        userId,
        levelId,
      },
    },
    update: {
      content: boundedContent,
    },
    create: {
      userId,
      levelId,
      content: boundedContent,
    },
    select: {
      content: true,
      updatedAt: true,
    },
  });
  return {
    content: row.content,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function reclaimExpiredAiRequestsInLock(
  userId: string,
  tx: Prisma.TransactionClient,
): Promise<ProfileRowData> {
  const now = new Date();
  const profile = await findOrCreateProfile(userId, tx);
  const staleInFlight = await tx.controlOdysseyAiRequest.findMany({
    where: {
      userId,
      status: 'in_flight',
      leaseExpiresAt: { lte: now },
    },
    select: { id: true, cost: true, leaseToken: true },
  });

  let currentCredits = profile.credits;
  for (const stale of staleInFlight) {
    const reclaimed = await tx.controlOdysseyAiRequest.updateMany({
      where: {
        id: stale.id,
        userId,
        status: 'in_flight',
        leaseToken: stale.leaseToken,
        leaseExpiresAt: { lte: now },
      },
      data: { status: 'refunded', leaseToken: null },
    });
    if (reclaimed.count === 1) {
      currentCredits += stale.cost;
      await tx.controlOdysseyProfile.upsert({
        where: { userId },
        update: { credits: { increment: stale.cost } },
        create: {
          userId,
          credits: currentCredits,
          unlockedStructures: ['P'] as unknown as Prisma.InputJsonValue,
          hardwareLevels: DEFAULT_HARDWARE_LEVELS as unknown as Prisma.InputJsonValue,
          tierProgress: {} as unknown as Prisma.InputJsonValue,
        },
      });
    }
  }

  return {
    ...profile,
    credits: currentCredits,
  };
}

export type ReserveAiAdviceRequestResult =
  | { kind: 'cached'; response: Record<string, unknown> }
  | { kind: 'conflict' }
  | { kind: 'payload_mismatch' }
  | { kind: 'insufficient_credits'; credits: number }
  | { kind: 'reserved'; requestDbId: string; leaseToken: string; remainingCredits: number };

export async function reserveAiAdviceRequest(input: {
  userId: string;
  levelId: string;
  requestId: string;
  payloadHash: string;
  cost: number;
  leaseExpiresAt: Date;
}): Promise<ReserveAiAdviceRequestResult> {
  return withOdysseyAccountLock(input.userId, async (tx) => {
    const now = new Date();
    const profile = await reclaimExpiredAiRequestsInLock(input.userId, tx);
    const currentCredits = profile.credits;

    const existing = await tx.controlOdysseyAiRequest.findUnique({
      where: {
        userId_requestId: {
          userId: input.userId,
          requestId: input.requestId,
        },
      },
    });

    if (existing) {
      if (existing.levelId !== input.levelId || existing.payloadHash !== input.payloadHash) {
        return { kind: 'payload_mismatch' };
      }
      if (existing.status === 'completed' && isRecord(existing.responsePayload)) {
        // Always serve current authoritative balance on idempotent cache hit (never overwrite with stale balance)
        return {
          kind: 'cached',
          response: {
            ...existing.responsePayload,
            credits: currentCredits,
          },
        };
      }
      if (existing.status === 'in_flight' && existing.leaseExpiresAt > now) {
        return { kind: 'conflict' };
      }
    }

    const activeSameLevel = await tx.controlOdysseyAiRequest.findFirst({
      where: {
        userId: input.userId,
        levelId: input.levelId,
        status: 'in_flight',
        leaseExpiresAt: { gt: now },
      },
      select: { id: true },
    });
    if (activeSameLevel) {
      return { kind: 'conflict' };
    }

    if (currentCredits < input.cost) {
      return { kind: 'insufficient_credits', credits: currentCredits };
    }

    const updatedProfile = await tx.controlOdysseyProfile.upsert({
      where: { userId: input.userId },
      update: { credits: { decrement: input.cost } },
      create: {
        userId: input.userId,
        credits: Math.max(0, currentCredits - input.cost),
        unlockedStructures: ['P'] as unknown as Prisma.InputJsonValue,
        hardwareLevels: DEFAULT_HARDWARE_LEVELS as unknown as Prisma.InputJsonValue,
        tierProgress: {} as unknown as Prisma.InputJsonValue,
      },
      select: { credits: true },
    });

    const leaseToken = randomUUID();
    const requestRow = existing
      ? await tx.controlOdysseyAiRequest.update({
          where: { id: existing.id },
          data: {
            status: 'in_flight',
            leaseToken,
            cost: input.cost,
            leaseExpiresAt: input.leaseExpiresAt,
            responsePayload: Prisma.DbNull,
          },
          select: { id: true },
        })
      : await tx.controlOdysseyAiRequest.create({
          data: {
            userId: input.userId,
            levelId: input.levelId,
            requestId: input.requestId,
            payloadHash: input.payloadHash,
            status: 'in_flight',
            leaseToken,
            cost: input.cost,
            leaseExpiresAt: input.leaseExpiresAt,
          },
          select: { id: true },
        });

    return {
      kind: 'reserved',
      requestDbId: requestRow.id,
      leaseToken,
      remainingCredits: updatedProfile.credits,
    };
  });
}

export async function completeAiAdviceRequest(input: {
  userId: string;
  requestDbId: string;
  leaseToken: string;
  levelId: string;
  content: string;
  buildResponse: (saved: ControlAiHistory) => Record<string, unknown>;
}): Promise<{ saved: ControlAiHistory; response: Record<string, unknown> }> {
  return withOdysseyAccountLock(input.userId, async (tx) => {
    const boundedContent = input.content.slice(0, MAX_AI_HISTORY_CONTENT_LENGTH);
    const placeholderResponse = input.buildResponse({
      content: boundedContent,
      updatedAt: new Date().toISOString(),
    });
    // Verify and atomically transition lease ownership BEFORE mutating ControlOdysseyAiHistory
    const claimed = await tx.controlOdysseyAiRequest.updateMany({
      where: {
        id: input.requestDbId,
        userId: input.userId,
        status: 'in_flight',
        leaseToken: input.leaseToken,
      },
      data: {
        status: 'completed',
        leaseToken: null,
        responsePayload: placeholderResponse as unknown as Prisma.InputJsonValue,
      },
    });
    if (claimed.count !== 1) {
      throw new Error('AI 请求状态已过期或已退还，请重试。');
    }

    const saved = await upsertAiHistory(input.userId, input.levelId, boundedContent, tx);
    const response = input.buildResponse(saved);
    await tx.controlOdysseyAiRequest.update({
      where: { id: input.requestDbId },
      data: {
        responsePayload: response as unknown as Prisma.InputJsonValue,
      },
    });
    return { saved, response };
  });
}

export async function refundAiAdviceRequest(input: {
  userId: string;
  requestDbId: string;
  leaseToken: string;
  cost: number;
}): Promise<{ refunded: boolean; credits: number }> {
  return withOdysseyAccountLock(input.userId, async (tx) => {
    const claimed = await tx.controlOdysseyAiRequest.updateMany({
      where: {
        id: input.requestDbId,
        userId: input.userId,
        status: 'in_flight',
        leaseToken: input.leaseToken,
      },
      data: {
        status: 'refunded',
        leaseToken: null,
      },
    });
    if (claimed.count !== 1) {
      const profile = await findOrCreateProfile(input.userId, tx);
      return { refunded: false, credits: profile.credits };
    }
    const updated = await tx.controlOdysseyProfile.upsert({
      where: { userId: input.userId },
      update: { credits: { increment: input.cost } },
      create: {
        userId: input.userId,
        credits: input.cost,
        unlockedStructures: ['P'] as unknown as Prisma.InputJsonValue,
        hardwareLevels: DEFAULT_HARDWARE_LEVELS as unknown as Prisma.InputJsonValue,
        tierProgress: {} as unknown as Prisma.InputJsonValue,
      },
      select: { credits: true },
    });
    return { refunded: true, credits: updated.credits };
  });
}
