import { getArenaEvaluationProtocolVersion } from '../evaluation/evaluator';
import { isLegacyArenaProtocolVersion } from '../evaluation/protocol';
import type { ArenaEvaluationResult } from '../evaluation/types';
import type { ControllerArtifact } from '../types';
import type { ArenaSubmissionRecord } from './submission-service';
import type {
  ArenaSubmissionStore,
  StoredArenaArtifact,
  StoredArenaEvaluation,
  StoredArenaSubmission,
} from './persistence';
import { ControlEngineFailure } from '@/lib/control-engine';

import {
  arenaEvaluationCacheBindingConflicts,
  isCompleteArenaEvaluationCacheIdentity,
  resolveArenaEvaluationCacheBinding,
  withArenaEvaluationCacheBinding,
} from './evaluation-cache-identity';
import { readArenaSubmissionEvidenceWritebacks } from '../evidence-writeback-persistence';

type PrismaJson = Record<string, unknown> | unknown[];
type PrismaModule = typeof import('@/lib/prisma');

export interface ArenaSubmissionListOptions {
  taskId?: string;
  taskIds?: string[];
  userId?: string;
  classId?: string;
  seasonId?: string;
  publicationId?: string;
  includeLegacyProtocols?: boolean;
  evidenceWritebackConsumer?: 'student' | 'teacher' | 'admin' | 'service';
}

function isMissingArenaSubmissionSchema(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }

  const prismaError = error as {
    code?: unknown;
    meta?: {
      modelName?: unknown;
    };
  };
  return prismaError.code === 'P2021' ||
    (
      process.env.NODE_ENV !== 'production' &&
      prismaError.code === 'P2022' &&
      prismaError.meta?.modelName === 'ArenaSubmission'
    );
}

function isLocalDatabaseUrlMissing(error: unknown): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  const message = error instanceof Error ? error.message : String(error);
  return message.includes('Environment variable not found: DATABASE_URL') ||
    message.includes('env("DATABASE_URL")');
}

async function getPrismaClient(): Promise<PrismaModule['prisma']> {
  const { prisma } = await import('@/lib/prisma');
  return prisma;
}

function toEvaluationResult(row: Record<string, unknown>): ArenaEvaluationResult {
  return {
    taskId: String(row.taskId),
    artifact: row.artifactPayload as ControllerArtifact,
    valid: Boolean(row.valid),
    score: Number(row.score),
    metrics: row.metrics as Record<string, number>,
    satisfaction: row.satisfaction as Record<string, number>,
    hardConstraintResults: row.hardConstraintResults as ArenaEvaluationResult['hardConstraintResults'],
    penalties: row.penalties as ArenaEvaluationResult['penalties'],
    explanation: row.explanation as string[],
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
  };
}

function toStoredEvaluation(row: Record<string, unknown>): StoredArenaEvaluation {
  return {
    id: String(row.id),
    taskId: String(row.taskId),
    artifactHash: String(row.artifactHash),
    protocolVersion: String(row.protocolVersion),
    result: toEvaluationResult(row),
    completedAt: (row.completedAt as Date).toISOString(),
  };
}

function toSubmissionRecord(row: Record<string, unknown>, reusedEvaluation = false): ArenaSubmissionRecord {
  const artifactRow = row.controllerArtifact as Record<string, unknown>;
  const evaluationRow = row.evaluationRun as Record<string, unknown>;
  const userRow = row.user as { profile?: { studentNumber?: string | null } | null } | undefined;
  const studentNumber = userRow?.profile?.studentNumber;

  return {
    id: String(row.id),
    taskId: String(row.taskId),
    userId: String(row.userId),
    classId: typeof row.classId === 'string' ? row.classId : undefined,
    seasonId: typeof row.seasonId === 'string' ? row.seasonId : undefined,
    publicationId: typeof row.publicationId === 'string' ? row.publicationId : undefined,
    isLate: Boolean(row.isLate),
    studentLabel: String(row.studentLabel),
    studentNumber: typeof studentNumber === 'string' && studentNumber.trim() ? studentNumber : undefined,
    artifactHash: String(row.artifactHash),
    artifact: artifactRow.payload as ControllerArtifact,
    evaluation: toEvaluationResult(evaluationRow),
    evaluationProtocolVersion: String(evaluationRow.protocolVersion),
    submittedAt: (row.submittedAt as Date).toISOString(),
    reusedEvaluation,
  };
}

function toStoredSubmission(row: Record<string, unknown>, reusedEvaluation = false): StoredArenaSubmission {
  const artifactRow = row.controllerArtifact as Record<string, unknown>;
  const evaluationRow = row.evaluationRun as Record<string, unknown>;
  return {
    id: String(row.id),
    taskId: String(row.taskId),
    userId: String(row.userId),
    classId: typeof row.classId === 'string' ? row.classId : undefined,
    seasonId: typeof row.seasonId === 'string' ? row.seasonId : undefined,
    publicationId: typeof row.publicationId === 'string' ? row.publicationId : undefined,
    isLate: Boolean(row.isLate),
    studentLabel: String(row.studentLabel),
    artifactHash: String(row.artifactHash),
    artifact: artifactRow.payload as ControllerArtifact,
    evaluation: toEvaluationResult(evaluationRow),
    evaluationProtocolVersion: String(evaluationRow.protocolVersion),
    submissionAttemptKey: typeof row.submissionAttemptKey === 'string' ? row.submissionAttemptKey : undefined,
    submittedAt: (row.submittedAt as Date).toISOString(),
    reusedEvaluation,
  };
}

function isUniqueConstraintViolation(error: unknown, field: string): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  const prismaError = error as { code?: unknown; meta?: { target?: unknown } };
  if (prismaError.code !== 'P2002') return false;
  const target = prismaError.meta?.target;
  return Array.isArray(target)
    ? target.includes(field)
    : String(target ?? '').includes(field);
}

function duplicateEvaluationKeyFromSubmission(submission: ArenaSubmissionRecord): string {
  return [
    submission.userId,
    submission.publicationId ?? 'no-publication',
    submission.taskId,
    submission.artifactHash,
    submission.evaluationProtocolVersion,
  ].join(':');
}

export const prismaArenaSubmissionStore: ArenaSubmissionStore & {
  listSubmissions(options?: ArenaSubmissionListOptions): Promise<ArenaSubmissionRecord[]>;
  findSubmissionByOdysseyRunId(input: {
    taskId: string;
    userId: string;
    publicationId?: string;
    odysseyRunId: string;
  }): Promise<ArenaSubmissionRecord | null>;
} = {
  async findEvaluationByHash(taskId, artifactHash, protocolVersion) {
    if (!isCompleteArenaEvaluationCacheIdentity({ taskId, artifactHash, protocolVersion })) {
      return null;
    }
    const prisma = await getPrismaClient();
    const row = await (prisma as any).arenaEvaluationRun.findUnique({
      where: {
        taskId_artifactHash_protocolVersion: {
          taskId,
          artifactHash,
          protocolVersion,
        },
      },
    });
    if (!row) return null;
    const currentBinding = resolveArenaEvaluationCacheBinding(taskId);
    if (arenaEvaluationCacheBindingConflicts(row.metadata, currentBinding)) {
      return null;
    }
    return toStoredEvaluation(row);
  },

  async createEvaluation(input) {
    const prisma = await getPrismaClient();
    const result = input.result;
    const currentBinding = resolveArenaEvaluationCacheBinding(input.taskId);
    const existing = await (prisma as any).arenaEvaluationRun.findUnique({
      where: {
        taskId_artifactHash_protocolVersion: {
          taskId: input.taskId,
          artifactHash: input.artifactHash,
          protocolVersion: input.protocolVersion,
        },
      },
    });
    if (existing && arenaEvaluationCacheBindingConflicts(existing.metadata, currentBinding)) {
      throw new ControlEngineFailure({
        state: 'unavailable',
        category: 'evaluation-cache-identity-conflict',
        message: 'Cached Arena evaluation conflicts with current runtime, model, or spec identity.',
        retryable: false,
      });
    }
    const data = {
      taskId: input.taskId,
      artifactHash: input.artifactHash,
      protocolVersion: input.protocolVersion,
      artifactPayload: result.artifact as unknown as PrismaJson,
      valid: result.valid,
      score: result.score,
      metrics: result.metrics as unknown as PrismaJson,
      satisfaction: result.satisfaction as unknown as PrismaJson,
      hardConstraintResults: result.hardConstraintResults as unknown as PrismaJson,
      penalties: result.penalties as unknown as PrismaJson,
      explanation: result.explanation as unknown as PrismaJson,
      metadata: withArenaEvaluationCacheBinding(
        (result.metadata ?? {}) as Record<string, unknown>,
        currentBinding,
      ) as unknown as PrismaJson,
      completedAt: new Date(input.completedAt),
    };
    const row = await (prisma as any).arenaEvaluationRun.upsert({
      where: {
        taskId_artifactHash_protocolVersion: {
          taskId: input.taskId,
          artifactHash: input.artifactHash,
          protocolVersion: input.protocolVersion,
        },
      },
      update: {},
      create: data,
    });
    if (arenaEvaluationCacheBindingConflicts(row.metadata, currentBinding)) {
      throw new ControlEngineFailure({
        state: 'unavailable',
        category: 'evaluation-cache-identity-conflict',
        message: 'Cached Arena evaluation conflicts with current runtime, model, or spec identity.',
        retryable: false,
      });
    }

    return toStoredEvaluation(row);
  },

  async findDuplicateSubmissionByArtifact(input) {
    const prisma = await getPrismaClient();
    const rows = await (prisma as any).arenaSubmission.findMany({
      where: {
        taskId: input.taskId,
        userId: input.userId,
        publicationId: input.publicationId ?? null,
        artifactHash: input.artifactHash,
        evaluationRun: {
          is: {
            protocolVersion: input.protocolVersion,
          },
        },
      },
      include: {
        controllerArtifact: true,
        evaluationRun: true,
      },
      orderBy: {
        submittedAt: 'asc',
      },
    });
    const writebacks = await readArenaSubmissionEvidenceWritebacks(
      prisma as any,
      rows.map((row: Record<string, unknown>) => String(row.id)),
      'service',
    );
    const acceptedDuplicate = rows.find((row: Record<string, unknown>) => {
      const evidenceWriteback = writebacks.get(String(row.id));
      return evidenceWriteback?.status === 'accepted' &&
        evidenceWriteback.terminalValidationAccepted === true;
    });

    return acceptedDuplicate ? toStoredSubmission(acceptedDuplicate, true) : null;
  },

  async upsertArtifact(input) {
    const prisma = await getPrismaClient();
    const row = await (prisma as any).arenaControllerArtifact.upsert({
      where: {
        ownerId_taskId_artifactHash: {
          ownerId: input.ownerId,
          taskId: input.taskId,
          artifactHash: input.artifactHash,
        },
      },
      update: {
        payload: input.artifact as unknown as PrismaJson,
        method: input.artifact.method,
      },
      create: {
        ownerId: input.ownerId,
        taskId: input.taskId,
        artifactHash: input.artifactHash,
        method: input.artifact.method,
        payload: input.artifact as unknown as PrismaJson,
      },
    });

    return {
      id: String(row.id),
      ownerId: String(row.ownerId),
      taskId: String(row.taskId),
      artifactHash: String(row.artifactHash),
      artifact: row.payload as ControllerArtifact,
    } satisfies StoredArenaArtifact;
  },

  async createSubmission(input) {
    const prisma = await getPrismaClient();
    try {
      const row = await (prisma as any).arenaSubmission.create({
        data: {
          taskId: input.taskId,
          userId: input.userId,
          classId: input.classId ?? null,
          seasonId: input.seasonId ?? null,
          publicationId: input.publicationId ?? null,
          isLate: input.isLate ?? false,
          studentLabel: input.studentLabel,
          artifactHash: input.artifactHash,
          method: input.artifact.method,
          score: input.evaluation.score,
          valid: input.evaluation.valid,
          submissionAttemptKey: input.submissionAttemptKey ?? null,
          submittedAt: new Date(input.submittedAt),
          controllerArtifactId: input.artifactId,
          evaluationRunId: input.evaluationId,
        },
        include: {
          controllerArtifact: true,
          evaluationRun: true,
        },
      });

      return toStoredSubmission(row);
    } catch (error) {
      if (!input.submissionAttemptKey || !isUniqueConstraintViolation(error, 'submissionAttemptKey')) {
        throw error;
      }
      const row = await (prisma as any).arenaSubmission.findUnique({
        where: {
          submissionAttemptKey: input.submissionAttemptKey,
        },
        include: {
          controllerArtifact: true,
          evaluationRun: true,
        },
      });
      if (!row) throw error;
      return toStoredSubmission(row);
    }
  },

  async findSubmissionByOdysseyRunId(input) {
    let prisma: PrismaModule['prisma'];
    try {
      prisma = await getPrismaClient();
    } catch (error) {
      if (isLocalDatabaseUrlMissing(error)) {
        return null;
      }
      throw error;
    }

    const arenaSubmissionDelegate = (prisma as any).arenaSubmission as
      | { findFirst?: (args: unknown) => Promise<Record<string, unknown> | null> }
      | undefined;
    if (typeof arenaSubmissionDelegate?.findFirst !== 'function') {
      if (process.env.NODE_ENV !== 'production') {
        return null;
      }
      throw new Error('ArenaSubmission Prisma delegate is not available.');
    }

    let row: Record<string, unknown> | null;
    try {
      row = await arenaSubmissionDelegate.findFirst({
        where: {
          taskId: input.taskId,
          userId: input.userId,
          ...(input.publicationId ? { publicationId: input.publicationId } : {}),
          controllerArtifact: {
            is: {
              payload: {
                path: ['params', 'odysseyRunId'],
                equals: input.odysseyRunId,
              },
            },
          },
        },
        include: {
          controllerArtifact: true,
          evaluationRun: true,
          user: {
            select: {
              profile: {
                select: {
                  studentNumber: true,
                },
              },
            },
          },
        },
        orderBy: {
          submittedAt: 'asc',
        },
      });
    } catch (error) {
      if (isMissingArenaSubmissionSchema(error) || isLocalDatabaseUrlMissing(error)) {
        return null;
      }
      throw error;
    }

    if (!row) return null;
    const record = toSubmissionRecord(row);
    const writebacks = await readArenaSubmissionEvidenceWritebacks(
      prisma as any,
      [record.id],
      'student',
    );
    const evidenceWriteback = writebacks.get(record.id);
    return {
      ...record,
      evidenceWriteback,
    };
  },

  async listSubmissions(options) {
    let prisma: PrismaModule['prisma'];
    try {
      prisma = await getPrismaClient();
    } catch (error) {
      if (isLocalDatabaseUrlMissing(error)) {
        return [];
      }
      throw error;
    }

    const taskFilter = options?.taskId
      ? { taskId: options.taskId }
      : options?.taskIds?.length
        ? { taskId: { in: options.taskIds } }
        : {};
    const arenaSubmissionDelegate = (prisma as any).arenaSubmission as
      | { findMany?: (args: unknown) => Promise<Array<Record<string, unknown>>> }
      | undefined;
    if (typeof arenaSubmissionDelegate?.findMany !== 'function') {
      if (process.env.NODE_ENV !== 'production') {
        return [];
      }
      throw new Error('ArenaSubmission Prisma delegate is not available.');
    }

    let rows: Array<Record<string, unknown>>;
    try {
      rows = await arenaSubmissionDelegate.findMany({
        where: {
          ...taskFilter,
          ...(options?.userId ? { userId: options.userId } : {}),
          ...(options?.classId ? { classId: options.classId } : {}),
          ...(options?.seasonId ? { seasonId: options.seasonId } : {}),
          ...(options?.publicationId ? { publicationId: options.publicationId } : {}),
        },
        include: {
          controllerArtifact: true,
          evaluationRun: true,
          user: {
            select: {
              profile: {
                select: {
                  studentNumber: true,
                },
              },
            },
          },
        },
        orderBy: {
          submittedAt: 'asc',
        },
      });
    } catch (error) {
      if (isMissingArenaSubmissionSchema(error) || isLocalDatabaseUrlMissing(error)) {
        return [];
      }
      throw error;
    }

    const protocolMatchedRows = rows.filter((row: Record<string, unknown>) => {
      const evaluationRun = row.evaluationRun as Record<string, unknown>;
      const storedVersion = String(evaluationRun.protocolVersion);
      const controllerArtifact = row.controllerArtifact as Record<string, unknown> | undefined;
      const method = (controllerArtifact?.payload as Record<string, unknown>)?.method as string | undefined;
      const expectedVersion = getArenaEvaluationProtocolVersion({ taskId: String(row.taskId), method: method as any });
      return storedVersion === expectedVersion ||
        (options?.includeLegacyProtocols === true && isLegacyArenaProtocolVersion(storedVersion));
    });
    const baseSubmissions = protocolMatchedRows.map((row: Record<string, unknown>) => toSubmissionRecord(row));
    const writebacks = await readArenaSubmissionEvidenceWritebacks(
      prisma as any,
      baseSubmissions.map((submission) => submission.id),
      options?.evidenceWritebackConsumer ?? 'student',
    );
    const acceptedKeys = new Set<string>();
    for (const submission of baseSubmissions) {
      const evidenceWriteback = writebacks.get(submission.id) ?? submission.evidenceWriteback;
      if (
        evidenceWriteback?.status === 'accepted' &&
        evidenceWriteback.terminalValidationAccepted === true
      ) {
        acceptedKeys.add(duplicateEvaluationKeyFromSubmission(submission));
      }
    }
    return baseSubmissions.map((submission) => {
      const evidenceWriteback = writebacks.get(submission.id) ?? submission.evidenceWriteback;
      const duplicateKey = duplicateEvaluationKeyFromSubmission(submission);
      const reusedEvaluation = evidenceWriteback?.attemptStatus === 'duplicate-only' ||
        (acceptedKeys.has(duplicateKey) && !(
          evidenceWriteback?.status === 'accepted' &&
          evidenceWriteback.terminalValidationAccepted === true
        ));
      return {
        ...submission,
        reusedEvaluation,
        evidenceWriteback,
      };
    });
  },
};
