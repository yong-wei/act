'use server';

import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  bridgeOdysseyRunToArenaSubmission,
  getArenaTaskForOdysseyLevel,
} from '@/features/arena/odyssey/bridge';
import { prismaArenaSubmissionStore } from '@/features/arena/submissions/prisma-store';
import { resolveAccessibleArenaPublicationForStudent } from '@/features/arena/teacher/publication-store';
import {
  acknowledgeLegacyMigrationNotice as acknowledgeNoticeService,
  getControlAiHistory as getControlAiHistoryService,
  getControlProfile as getControlProfileService,
  getLevelLeaderboard as getLevelLeaderboardService,
  getPersonalBestGhostReplay as getPersonalBestGhostReplayService,
  getPersonalBestGhostTrace as getPersonalBestGhostTraceService,
  getTopControlConfigs as getTopControlConfigsService,
  purchaseStructure as purchaseStructureService,
  submitOdysseyRun,
  upgradeHardware as upgradeHardwareService,
  type ArenaBridgePort,
  type AuthenticatedSubmissionUser,
  type ControlAiHistory,
  type ControlBestScores,
  type ControlConfigSnapshot,
  type ControlHardwareLevels,
  type ControlProfileSnapshot,
  type GhostAppearanceSnapshot,
  type GhostTraceSample,
  type HardwareDimension,
  type LeaderboardEntry,
  type LegacyMigrationNotice,
  type LevelTier,
  type OdysseyStructureId,
  type PersonalBestGhostReplay,
  type SubmitOdysseyRunInput,
  type SubmitOdysseyRunResult,
} from '@/features/control-odyssey/server/public-api';

export type {
  ControlAiHistory, ControlBestScores, ControlConfigSnapshot, ControlHardwareLevels,
  ControlProfileSnapshot, GhostAppearanceSnapshot, GhostTraceSample, HardwareDimension, LeaderboardEntry,
  LegacyMigrationNotice, LevelTier, OdysseyStructureId, PersonalBestGhostReplay, SubmitOdysseyRunInput, SubmitOdysseyRunResult,
};

const structureIdSchema = z.enum(['P', 'PI', 'PD', 'PID', 'VFB', 'FF', 'SMITH', 'LEAD', 'LAG', 'LEAD_LAG', 'TWO_DOF']);
const hardwareDimensionSchema = z.enum(['actuator', 'sensor', 'avionics']);
const levelIdSchema = z.string().trim().min(1).max(64);
const tierSchema = z.enum(['bronze', 'silver', 'gold']);
const submitInputSchema = z.object({
  runId: z.string().trim().min(1).max(128),
  tier: tierSchema,
  arenaTaskId: z.string().trim().max(128).nullish(),
  arenaAssigned: z.boolean().optional(),
  publicationId: z.string().trim().max(128).nullish(),
}).passthrough();

async function getAuthenticatedUser(): Promise<AuthenticatedSubmissionUser | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string | null; name?: string | null; role?: string | null } | undefined;
  if (!user?.id) return null;
  return { id: user.id, name: user.name ?? null, role: user.role ?? null };
}

function createArenaBridgePort(): ArenaBridgePort {
  return {
    getArenaTaskForOdysseyLevel,
    resolveAccessiblePublication: ({ publicationId, studentId, taskId, now }) =>
      resolveAccessibleArenaPublicationForStudent(prisma as never, { publicationId, studentId, taskId, now }),
    findExistingSubmission: ({ taskId, userId, publicationId, runId }) =>
      prismaArenaSubmissionStore.findSubmissionByOdysseyRunId({ taskId, userId, publicationId, odysseyRunId: runId }),
    async bridgeSubmission(input) {
      const bridgeResult = await bridgeOdysseyRunToArenaSubmission({
        ...input,
        submissionStore: prismaArenaSubmissionStore,
        store: {
          findByOdysseyRun: ({ runId, taskId, publicationId }) =>
            prismaArenaSubmissionStore.findSubmissionByOdysseyRunId({ taskId, userId: input.userId, publicationId, odysseyRunId: runId }),
          async markOdysseyRunSubmitted() {},
        },
      });
      if (!bridgeResult.ok) return { ok: false, reason: bridgeResult.reason };
      const arenaSubmissionId = bridgeResult.submission.id;
      return { ok: true, duplicate: bridgeResult.duplicate, submissionId: arenaSubmissionId };
    },
  };
}

export async function getControlProfile(): Promise<ControlProfileSnapshot | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  return getControlProfileService(user.id);
}

export async function purchaseStructure(
  structureId: OdysseyStructureId,
): Promise<ControlProfileSnapshot | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  const parsed = structureIdSchema.parse(structureId);
  return purchaseStructureService(user.id, parsed);
}

export async function upgradeHardware(
  hardware: HardwareDimension,
): Promise<ControlProfileSnapshot | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  const parsed = hardwareDimensionSchema.parse(hardware);
  return upgradeHardwareService(user.id, parsed);
}

export async function acknowledgeLegacyMigrationNotice(): Promise<ControlProfileSnapshot | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  return acknowledgeNoticeService(user.id);
}

export async function submitGameScore(
  levelId: string,
  context: SubmitOdysseyRunInput,
): Promise<SubmitOdysseyRunResult> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { status: 'failed', errorCode: 'AUTH_REQUIRED', message: '登录状态已失效，请重新登录后重试。' };
  }
  const parsedLevelId = levelIdSchema.safeParse(levelId);
  const parsedContext = submitInputSchema.safeParse(context);
  if (!parsedLevelId.success || !parsedContext.success) {
    return { status: 'failed', errorCode: 'ODYSSEY_INPUT_REQUIRED', message: '该运行缺少验证记录，请重新完成关卡。' };
  }
  return submitOdysseyRun({
    user,
    levelId: parsedLevelId.data,
    payload: context,
    arenaPort: createArenaBridgePort(),
  });
}

export async function getLevelLeaderboard(levelId: string): Promise<LeaderboardEntry[]> {
  const parsed = levelIdSchema.safeParse(levelId);
  if (!parsed.success) return [];
  return getLevelLeaderboardService(parsed.data);
}

export async function getTopControlConfigs(levelId: string): Promise<ControlConfigSnapshot[]> {
  const user = await getAuthenticatedUser();
  const parsed = levelIdSchema.safeParse(levelId);
  if (!user || !parsed.success) return [];
  return getTopControlConfigsService(user.id, parsed.data);
}

export async function getPersonalBestGhostTrace(
  levelId: string,
  tier: LevelTier,
): Promise<GhostTraceSample[] | null> {
  const user = await getAuthenticatedUser();
  const parsedLevel = levelIdSchema.safeParse(levelId);
  const parsedTier = tierSchema.safeParse(tier);
  if (!user || !parsedLevel.success || !parsedTier.success) return null;
  return getPersonalBestGhostTraceService(user.id, parsedLevel.data, parsedTier.data);
}

export async function getPersonalBestGhostReplay(
  levelId: string,
  tier: LevelTier,
): Promise<PersonalBestGhostReplay | null> {
  const user = await getAuthenticatedUser();
  const parsedLevel = levelIdSchema.safeParse(levelId);
  const parsedTier = tierSchema.safeParse(tier);
  if (!user || !parsedLevel.success || !parsedTier.success) return null;
  return getPersonalBestGhostReplayService(user.id, parsedLevel.data, parsedTier.data);
}

export async function getControlAiHistory(levelId: string): Promise<ControlAiHistory | null> {
  const user = await getAuthenticatedUser();
  const parsed = levelIdSchema.safeParse(levelId);
  if (!user || !parsed.success) return null;
  return getControlAiHistoryService(user.id, parsed.data);
}
