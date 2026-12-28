import type {
  BaseControllerId,
  LevelTier,
  OdysseyInputTrace,
  OdysseyMetrics,
} from '../public-api';
import {
  OdysseyLeaseLostError,
  saveRunOfficialMetrics,
} from '../adapters/prisma-repository';

export interface ArenaPublicationContext {
  id: string;
  classId?: string;
  seasonId?: string;
  isLate?: boolean;
}

export interface ArenaBridgePort {
  getArenaTaskForOdysseyLevel(levelId: string): string | undefined;
  resolveAccessiblePublication(input: {
    publicationId: string;
    studentId: string;
    taskId: string;
    now: Date;
  }): Promise<ArenaPublicationContext>;
  findExistingSubmission(input: {
    taskId: string;
    userId: string;
    publicationId?: string;
    runId: string;
  }): Promise<{ id: string } | null>;
  bridgeSubmission(input: {
    userId: string;
    studentLabel: string;
    runId: string;
    levelId: string;
    tier: LevelTier;
    controllerId?: BaseControllerId;
    pidParams?: { kp: number; ki: number; kd: number };
    metrics: Record<string, unknown>;
    publicationId?: string;
    classId?: string;
    seasonId?: string;
    isLate?: boolean;
    submittedAt: string;
  }): Promise<
    | { ok: true; duplicate: boolean; submissionId: string }
    | { ok: false; reason: string; permanent?: boolean }
  >;
}

export type ArenaBridgeOutcome =
  | {
      status: 'succeeded';
      arenaSubmissionId: string;
      officialMetrics: Record<string, unknown>;
    }
  | {
      status: 'failed_permanent';
      reason: string;
      officialMetrics?: Record<string, unknown> | null;
    }
  | {
      status: 'failed_retryable';
      reason: string;
      officialMetrics?: Record<string, unknown> | null;
    };

function isPermanentPublicationError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'ArenaPublicationAccessError' || error.name === 'ArenaPublicationPermissionError') {
    return true;
  }
  const msg = error.message.toLowerCase();
  return (
    msg.includes('not found')
    || msg.includes('does not match')
    || msg.includes('not active')
    || msg.includes('not allowed')
    || msg.includes('deadline has passed')
    || msg.includes('closed')
    || msg.includes('not accessible')
  );
}

function isPermanentBridgeReason(reason: string): boolean {
  const lower = reason.toLowerCase();
  return (
    lower.includes('not eligible')
    || lower.includes('manual')
    || lower.includes('手动')
    || lower.includes('missing')
    || lower.includes('缺少')
    || lower.includes('does not match')
    || lower.includes('not allowed')
  );
}

export async function orchestrateArenaBridge(input: {
  arenaPort?: ArenaBridgePort;
  userId: string;
  studentLabel: string;
  runDbId: string;
  odysseyRunId: string;
  leaseToken: string;
  leaseExpiresAt: Date;
  levelId: string;
  tier: LevelTier;
  arenaTaskId: string;
  publicationId: string | null;
  existingSubmissionId: string | null;
  existingOfficialMetrics: Record<string, unknown> | null;
  verifiedMetrics: OdysseyMetrics;
  verifiedTrace?: OdysseyInputTrace | null;
  controllerId: BaseControllerId;
  pidParams: { kp: number; ki: number; kd: number };
  submittedAt: Date;
}): Promise<ArenaBridgeOutcome> {
  if (!input.arenaPort) {
    return {
      status: 'failed_retryable',
      reason: 'Arena bridge port is not configured.',
      officialMetrics: input.existingOfficialMetrics,
    };
  }

  const expectedArenaTaskId = input.arenaPort.getArenaTaskForOdysseyLevel(input.levelId);
  if (!expectedArenaTaskId || expectedArenaTaskId !== input.arenaTaskId.trim()) {
    return {
      status: 'failed_permanent',
      reason: '竞技场任务与当前关卡不匹配，无法提交官方成绩。',
      officialMetrics: input.existingOfficialMetrics,
    };
  }

  if (input.verifiedTrace) {
    const hasManualOperation = input.verifiedTrace.changes.some(
      (change) => change.config.controlMode !== 'AUTO' || change.command !== 0,
    );
    if (hasManualOperation) {
      return {
        status: 'failed_permanent',
        reason: '此运行包含手动操作，不能作为竞技场官方成绩。',
        officialMetrics: input.existingOfficialMetrics,
      };
    }

    const hasNonStandardDifficulty = input.verifiedTrace.changes.some(
      (change) => Math.abs(change.config.difficultyScale - 1) > 1e-9,
    );
    if (hasNonStandardDifficulty) {
      return {
        status: 'failed_permanent',
        reason: '竞技场官方评定要求标准难度系数（1.0），不允许放宽通道包络。',
        officialMetrics: input.existingOfficialMetrics,
      };
    }

    if (input.verifiedTrace.changes.length > 1) {
      const baselineKey = JSON.stringify(input.verifiedTrace.changes[0].config);
      const hasMidFlightTuning = input.verifiedTrace.changes
        .slice(1)
        .some((change) => JSON.stringify(change.config) !== baselineKey);
      if (hasMidFlightTuning) {
        return {
          status: 'failed_permanent',
          reason: '竞技场官方评定要求全程固定控制参数，禁止飞行中修改参数。',
          officialMetrics: input.existingOfficialMetrics,
        };
      }
    }
  }

  let officialMetrics = input.existingOfficialMetrics;
  if (!officialMetrics) {
    officialMetrics = {
      ...input.verifiedMetrics,
      officialTelemetrySource: 'server-rust-simulation',
    };
    await saveRunOfficialMetrics({
      runDbId: input.runDbId,
      leaseToken: input.leaseToken,
      leaseExpiresAt: input.leaseExpiresAt,
      officialMetrics,
    });
  }

  let publicationContext: ArenaPublicationContext | null = null;
  if (input.publicationId) {
    try {
      publicationContext = await input.arenaPort.resolveAccessiblePublication({
        publicationId: input.publicationId,
        studentId: input.userId,
        taskId: expectedArenaTaskId,
        now: input.submittedAt,
      });
    } catch (error) {
      if (isPermanentPublicationError(error)) {
        return {
          status: 'failed_permanent',
          reason: error instanceof Error ? error.message : '竞技场发布任务当前不可访问或已关闭。',
          officialMetrics,
        };
      }
      return {
        status: 'failed_retryable',
        reason: error instanceof Error ? error.message : '竞技场发布上下文校验暂不可用。',
        officialMetrics,
      };
    }
  }

  if (input.existingSubmissionId) {
    return {
      status: 'succeeded',
      arenaSubmissionId: input.existingSubmissionId,
      officialMetrics,
    };
  }

  try {
    const existing = await input.arenaPort.findExistingSubmission({
      taskId: expectedArenaTaskId,
      userId: input.userId,
      publicationId: publicationContext?.id ?? input.publicationId ?? undefined,
      runId: input.odysseyRunId,
    });
    if (existing) {
      return {
        status: 'succeeded',
        arenaSubmissionId: existing.id,
        officialMetrics,
      };
    }

    const result = await input.arenaPort.bridgeSubmission({
      userId: input.userId,
      studentLabel: input.studentLabel,
      runId: input.odysseyRunId,
      levelId: input.levelId,
      tier: input.tier,
      controllerId: input.controllerId,
      pidParams: input.pidParams,
      metrics: officialMetrics,
      publicationId: publicationContext?.id,
      classId: publicationContext?.classId,
      seasonId: publicationContext?.seasonId,
      isLate: publicationContext?.isLate,
      submittedAt: input.submittedAt.toISOString(),
    });

    if (!result.ok) {
      const permanent = result.permanent || isPermanentBridgeReason(result.reason);
      return {
        status: permanent ? 'failed_permanent' : 'failed_retryable',
        reason: result.reason,
        officialMetrics,
      };
    }

    return {
      status: 'succeeded',
      arenaSubmissionId: result.submissionId,
      officialMetrics,
    };
  } catch (error) {
    if (error instanceof OdysseyLeaseLostError) {
      throw error;
    }
    const reason = error instanceof Error ? error.message : 'Arena bridge submission failed.';
    return {
      status: isPermanentBridgeReason(reason) ? 'failed_permanent' : 'failed_retryable',
      reason,
      officialMetrics,
    };
  }
}
