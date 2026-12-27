import { type Prisma } from '@prisma/client';

import { hasConsistentFrozenAssignmentSubmissionLineage } from '@/lib/assignments/frozen-submission-lineage';
import {
  buildWindowedLearnerPortraitReadModel,
  studentHasOutOfWindowFactsOrClosedHistory,
} from '@/lib/data-governance/cumulative-portrait-read-model';
import { readLatestValidNativePortraitV2Snapshots } from '@/lib/data-governance/portrait-v2-model';
import {
  computeClassDiagnosisMetrics,
  computeMemberSetFingerprint,
  DIAGNOSIS_METRIC_COMPUTATION_VERSION,
  DIAGNOSIS_METRIC_SCHEMA_VERSION,
  parseGovernedDiagnosisInput,
} from '@/lib/diagnosis-metrics';
import { prisma } from '@/lib/prisma';
import { hasClassEnrollmentWindowModel } from '@/lib/class-enrollment-window';
import { CURRENT_RISK_FLAG_TYPES } from '@/lib/risk-scanner';
import { z } from 'zod';

const diagnosisEvidenceRefSchema = z.string()
  .trim()
  .min(1)
  .max(500)
  .regex(
    /^(assignment-submission|adaptive-assessment-session|student-risk-flag|student-competency-snapshot|knowledge-progress):[A-Za-z0-9._:-]+$/,
    'diagnosis evidence reference uses an unsupported source',
  );

const optionalKnowledgeNodeIdSchema = z.preprocess(
  (value) => (
    typeof value === 'string' && value.trim().length === 0
      ? undefined
      : value
  ),
  z.string().trim().min(1).max(200).optional(),
);

const diagnosisFindingSchema = z.object({
  title: z.string().trim().min(1).max(500),
  summary: z.string().trim().min(1).max(2_000).optional(),
  knowledgeNodeId: optionalKnowledgeNodeIdSchema,
  riskType: z.enum(['stagnation', 'constraint', 'cross_domain']).optional(),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  evidenceRefs: z.array(diagnosisEvidenceRefSchema).max(100).default([]),
  confidence: z.enum(['high', 'medium', 'low', 'unavailable']).optional(),
}).strict();

export type DiagnosisReportFindingInput = z.output<typeof diagnosisFindingSchema>;
export type DiagnosisReportFinding = DiagnosisReportFindingInput;

const diagnosisOutcomeCoverageSchema = z.object({
  availability: z.literal('available'),
  includedStudents: z.number().int().nonnegative(),
  missingStudents: z.number().int().nonnegative(),
  evidenceCount: z.number().int().nonnegative(),
  scoredCount: z.number().int().nonnegative(),
}).strict();

const diagnosisSourceCoverageSchema = z.object({
  classMembers: z.number().int().nonnegative().optional(),
  includedStudents: z.number().int().nonnegative().optional(),
  progressRows: z.number().int().nonnegative().optional(),
  coverage: z.number().min(0).max(1).optional(),
  assignment: diagnosisOutcomeCoverageSchema.optional(),
  assessment: diagnosisOutcomeCoverageSchema.optional(),
}).strict().refine(
  (coverage) => Object.keys(coverage).length > 0,
  'source coverage must contain at least one governed metric',
);

export const diagnosisReportBodySchema = z.object({
  summary: z.string().trim().min(1).max(20_000),
  findings: z.array(diagnosisFindingSchema).max(500).default([]),
  evidenceRefs: z.array(diagnosisEvidenceRefSchema).min(1).max(500),
  evidenceCutoff: z.string().datetime({ offset: true }),
  sourceCoverage: diagnosisSourceCoverageSchema,
  confidence: z.enum(['high', 'medium', 'low', 'unavailable']),
  limitations: z.array(z.string().trim().min(1).max(500)).default([]),
  conflictEvidenceVerified: z.boolean().optional(),
}).strict();

/**
 * Older reports incorrectly persisted the UI-only preparation link in each
 * finding. Accept that one legacy field when reading reports, but keep the
 * canonical stored report body strict for every other field.
 */
export function parseStoredDiagnosisReportBody(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return diagnosisReportBodySchema.safeParse(value);
  }
  const body = value as Record<string, unknown>;
  const findings = Array.isArray(body.findings)
    ? body.findings.map((finding) => {
        if (!finding || typeof finding !== 'object' || Array.isArray(finding)) return finding;
        const { prepLink: _prepLink, ...canonicalFinding } = finding as Record<string, unknown>;
        return canonicalFinding;
      })
    : body.findings;
  return diagnosisReportBodySchema.safeParse({ ...body, findings });
}

export type DiagnosisReportBody = Omit<z.output<typeof diagnosisReportBodySchema>, 'findings'> & {
  findings: DiagnosisReportFinding[];
};

export interface DiagnosisRiskSummary {
  total: number;
  byType: {
    stagnation: number;
    constraint: number;
    cross_domain: number;
  };
  bySeverity: {
    low: number;
    medium: number;
    high: number;
  };
}

export interface DiagnosisReportReadModel {
  id: string;
  scopeType: 'class' | 'student';
  scopeId: string;
  classId: string;
  targetUserId: string | null;
  reportBody: DiagnosisReportBody;
  riskSummary: DiagnosisRiskSummary;
  evidenceCutoff: Date;
  generatorVersion: string;
  ruleVersion: string | null;
  generationReason: string | null;
  forceReason: string | null;
  previousReportId: string | null;
  inputSummary: unknown | null;
  generatedAt: Date;
}

export const diagnosisReportWriteSchema = z.object({
  targetStudentId: z.string().trim().min(1).max(200).nullable().optional(),
  reportBody: diagnosisReportBodySchema,
}).strict();

export const DIAGNOSIS_REPORT_GENERATOR_VERSION = 'teacher-diagnosis.v1';

export interface DiagnosisPersistenceDb {
  class: {
    findUnique(args: Record<string, unknown>): Promise<{
      id: string;
      teacherId: string;
      isActive: boolean;
    } | null>;
  };
  studentProfile: {
    findFirst(args: Record<string, unknown>): Promise<{ userId: string } | null>;
    findMany(args: Record<string, unknown>): Promise<Array<{ userId: string }>>;
  };
  studentRiskFlag: {
    findMany(args: Record<string, unknown>): Promise<Array<{
      id: string;
      userId: string;
      flagType: string;
      evidenceObservedAt: Date;
    }>>;
  };
  studentCompetencySnapshot: {
    findMany(args: Record<string, unknown>): Promise<Array<{
      id: string;
      userId: string;
      snapshotAt: Date;
    }>>;
  };
  knowledgeProgress: {
    findMany(args: Record<string, unknown>): Promise<Array<{
      id: string;
      userId: string;
      lastVisited: Date;
    }>>;
  };
  assignmentSubmission?: {
    findMany(args: Record<string, unknown>): Promise<Array<{
      id: string;
      studentId: string;
      frozenStudentId: string;
      frozenAudienceClassId: string;
      assignmentRevisionId: string;
      reviewState: string;
      reviewedAt: Date | null;
      audience: {
        classId: string;
        assignmentRevisionId: string;
      };
      revision: {
        id: string;
      };
    }>>;
  };
  adaptiveAssessmentSession?: {
    findMany(args: Record<string, unknown>): Promise<Array<{
      id: string;
      userId: string;
      metadata: Prisma.JsonValue;
      answers: Array<{ answeredAt: Date }>;
    }>>;
  };
  diagnosisReport: {
    create(args: Record<string, unknown>): Promise<unknown>;
    findMany(args: Record<string, unknown>): Promise<DiagnosisReportReadModel[]>;
  };
  studentPortraitV2Snapshot?: {
    findMany(args: Record<string, unknown>): Promise<unknown[]>;
  };
  classEnrollmentWindow?: {
    findFirst?(args: Record<string, unknown>): Promise<{ id: string; status: string; joinedAt: Date; leftAt: Date | null } | null>;
    findMany?(args: Record<string, unknown>): Promise<Array<{ studentUserId: string; status: string; joinedAt: Date; leftAt: Date | null }>>;
  };
}

export class DiagnosisReportScopeError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = 'DiagnosisReportScopeError';
  }
}

export async function assertTeacherClassScope(
  db: Pick<DiagnosisPersistenceDb, 'class'> & Partial<Pick<DiagnosisPersistenceDb, 'studentProfile'>>,
  input: {
    teacherId: string;
    classId: string;
    targetStudentId?: string | null;
    requireActive?: boolean;
  },
) {
  const classRow = await db.class.findUnique({
    where: { id: input.classId },
    select: { id: true, teacherId: true, isActive: true },
  });
  if (!classRow) throw new DiagnosisReportScopeError(404, 'class-not-found');
  if (classRow.teacherId !== input.teacherId) {
    throw new DiagnosisReportScopeError(403, 'diagnosis-class-forbidden');
  }
  if (input.requireActive && !classRow.isActive) {
    throw new DiagnosisReportScopeError(409, 'diagnosis-class-inactive');
  }
  if (input.targetStudentId) {
    if (hasClassEnrollmentWindowModel(db)) {
      const windowDb = db as unknown as {
        classEnrollmentWindow: {
          findMany(args: Record<string, unknown>): Promise<Array<{ id: string; status: string; joinedAt: Date; leftAt: Date | null }>>;
        };
      };
      const windows = await windowDb.classEnrollmentWindow.findMany({
        where: {
          classId: input.classId,
          studentUserId: input.targetStudentId,
        },
        orderBy: [{ joinedAt: 'desc' }, { createdAt: 'desc' }],
      });
      if (windows.length === 0) {
        throw new DiagnosisReportScopeError(403, 'diagnosis-student-not-in-class');
      }
      const hasActive = windows.some((win) => win.status === 'ACTIVE' && win.leftAt === null);
      if (input.requireActive && !hasActive) {
        throw new DiagnosisReportScopeError(409, 'diagnosis-student-window-historical');
      }
      return;
    }
    if (!db.studentProfile) {
      throw new DiagnosisReportScopeError(403, 'diagnosis-student-not-in-class');
    }
    const member = await db.studentProfile.findFirst({
      where: {
        userId: input.targetStudentId,
        classId: input.classId,
      },
      select: { userId: true },
    });
    if (!member) throw new DiagnosisReportScopeError(403, 'diagnosis-student-not-in-class');
  }
}

function buildRiskSummary(findings: z.output<typeof diagnosisFindingSchema>[]) {
  const byType = {
    stagnation: 0,
    constraint: 0,
    cross_domain: 0,
  };
  const bySeverity = {
    low: 0,
    medium: 0,
    high: 0,
  };
  let total = 0;

  for (const finding of findings) {
    if (!finding.riskType) continue;
    byType[finding.riskType] += 1;
    if (finding.severity) bySeverity[finding.severity] += 1;
    total += 1;
  }
  return { total, byType, bySeverity };
}

type DiagnosisEvidenceSource =
  | 'assignment-submission'
  | 'adaptive-assessment-session'
  | 'student-risk-flag'
  | 'student-competency-snapshot'
  | 'knowledge-progress';

interface DiagnosisEvidenceRow {
  ref: string;
  userId: string;
  observedAt: Date;
}

function parseEvidenceRef(ref: string) {
  const separator = ref.indexOf(':');
  return {
    source: ref.slice(0, separator) as DiagnosisEvidenceSource,
    id: ref.slice(separator + 1),
  };
}

function classAssessmentSessionMetadata(value: Prisma.JsonValue) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const metadata = (value as Record<string, unknown>).diagnosisClassAssessment;
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const record = metadata as Record<string, unknown>;
  return record.schemaVersion === 'diagnosis-class-assessment-session.v1'
    && typeof record.classId === 'string'
    && typeof record.assessmentId === 'string'
    && typeof record.contentDigest === 'string'
    ? { classId: record.classId }
    : null;
}

async function assertEvidenceScope(
  db: DiagnosisPersistenceDb,
  input: {
    classId: string;
    targetStudentId?: string | null;
    evidenceCutoff: Date;
    evidenceRefs: string[];
  },
) {
  const refsBySource = new Map<DiagnosisEvidenceSource, Set<string>>([
    ['assignment-submission', new Set()],
    ['adaptive-assessment-session', new Set()],
    ['student-risk-flag', new Set()],
    ['student-competency-snapshot', new Set()],
    ['knowledge-progress', new Set()],
  ]);
  for (const ref of new Set(input.evidenceRefs)) {
    const parsed = parseEvidenceRef(ref);
    refsBySource.get(parsed.source)?.add(parsed.id);
  }

  const riskFlagIds = [...refsBySource.get('student-risk-flag')!];
  const competencySnapshotIds = [...refsBySource.get('student-competency-snapshot')!];
  const knowledgeProgressIds = [...refsBySource.get('knowledge-progress')!];
  const assignmentSubmissionIds = [...refsBySource.get('assignment-submission')!];
  const assessmentSessionIds = [...refsBySource.get('adaptive-assessment-session')!];
  const [riskFlags, competencySnapshots, knowledgeProgressRows, assignmentSubmissions, assessmentSessions] = await Promise.all([
    riskFlagIds.length === 0
      ? []
      : db.studentRiskFlag.findMany({
          where: {
            id: { in: riskFlagIds },
            flagType: { in: [...CURRENT_RISK_FLAG_TYPES] },
          },
          select: {
            id: true,
            userId: true,
            flagType: true,
            evidenceObservedAt: true,
          },
        }),
    competencySnapshotIds.length === 0
      ? []
      : db.studentCompetencySnapshot.findMany({
          where: { id: { in: competencySnapshotIds } },
          select: { id: true, userId: true, snapshotAt: true },
        }),
    knowledgeProgressIds.length === 0
      ? []
      : db.knowledgeProgress.findMany({
          where: { id: { in: knowledgeProgressIds } },
          select: { id: true, userId: true, lastVisited: true },
        }),
    assignmentSubmissionIds.length === 0 || !db.assignmentSubmission
      ? []
      : db.assignmentSubmission.findMany({
          where: {
            id: { in: assignmentSubmissionIds },
            frozenAudienceClassId: input.classId,
            reviewState: 'REVIEWED',
            reviewedAt: { not: null, lte: input.evidenceCutoff },
          },
          select: {
            id: true,
            studentId: true,
            frozenStudentId: true,
            frozenAudienceClassId: true,
            assignmentRevisionId: true,
            reviewState: true,
            reviewedAt: true,
            audience: {
              select: {
                classId: true,
                assignmentRevisionId: true,
              },
            },
            revision: {
              select: { id: true },
            },
          },
        }),
    assessmentSessionIds.length === 0 || !db.adaptiveAssessmentSession
      ? []
      : db.adaptiveAssessmentSession.findMany({
          where: {
            id: { in: assessmentSessionIds },
            answers: { some: { answeredAt: { lte: input.evidenceCutoff } } },
          },
          select: {
            id: true,
            userId: true,
            metadata: true,
            answers: {
              where: { answeredAt: { lte: input.evidenceCutoff } },
              orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
              select: { answeredAt: true },
              take: 1,
            },
          },
        }),
  ]);
  const currentRiskTypes = new Set<string>(CURRENT_RISK_FLAG_TYPES);
  if (riskFlags.some((row) => !currentRiskTypes.has(row.flagType))) {
    throw new DiagnosisReportScopeError(400, 'diagnosis-evidence-unsupported-risk-type');
  }
  const evidenceRows: DiagnosisEvidenceRow[] = [
    ...riskFlags.map((row) => ({
      ref: `student-risk-flag:${row.id}`,
      userId: row.userId,
      observedAt: row.evidenceObservedAt,
    })),
    ...competencySnapshots.map((row) => ({
      ref: `student-competency-snapshot:${row.id}`,
      userId: row.userId,
      observedAt: row.snapshotAt,
    })),
    ...knowledgeProgressRows.map((row) => ({
      ref: `knowledge-progress:${row.id}`,
      userId: row.userId,
      observedAt: row.lastVisited,
    })),
    ...assignmentSubmissions.flatMap((row) => (
      hasConsistentFrozenAssignmentSubmissionLineage(row, input.classId) && row.reviewedAt
        ? [{
            ref: `assignment-submission:${row.id}`,
            userId: row.studentId,
            observedAt: row.reviewedAt,
          }]
        : []
    )),
    ...assessmentSessions.flatMap((row) => {
      const metadata = classAssessmentSessionMetadata(row.metadata);
      const observedAt = row.answers[0]?.answeredAt;
      return metadata?.classId === input.classId && observedAt
        ? [{ ref: `adaptive-assessment-session:${row.id}`, userId: row.userId, observedAt }]
        : [];
    }),
  ];
  const resolvedRefs = new Set(evidenceRows.map((row) => row.ref));
  const requestedRefs = new Set(input.evidenceRefs);
  if (resolvedRefs.size !== requestedRefs.size
    || [...requestedRefs].some((ref) => !resolvedRefs.has(ref))) {
    throw new DiagnosisReportScopeError(400, 'diagnosis-evidence-not-found');
  }

  for (const row of evidenceRows) {
    if (!(row.observedAt instanceof Date)
      || !Number.isFinite(row.observedAt.getTime())
      || row.observedAt > input.evidenceCutoff) {
      throw new DiagnosisReportScopeError(400, 'diagnosis-evidence-after-cutoff');
    }
    if (input.targetStudentId && row.userId !== input.targetStudentId) {
      throw new DiagnosisReportScopeError(403, 'diagnosis-evidence-outside-target');
    }
  }

  if (hasClassEnrollmentWindowModel(db)) {
    const evidenceUserIds = [...new Set(evidenceRows.map((row) => row.userId))];
    const windows = evidenceUserIds.length === 0
      ? []
      : await db.classEnrollmentWindow!.findMany!({
          where: {
            classId: input.classId,
            studentUserId: { in: evidenceUserIds },
            status: 'ACTIVE',
            leftAt: null,
          },
          select: {
            studentUserId: true,
            status: true,
            joinedAt: true,
            leftAt: true,
          },
        });
    const windowsByUser = new Map<string, Array<{ joinedAt: Date; leftAt: Date | null }>>();
    for (const win of windows) {
      const list = windowsByUser.get(win.studentUserId) ?? [];
      list.push({ joinedAt: new Date(win.joinedAt), leftAt: win.leftAt ? new Date(win.leftAt) : null });
      windowsByUser.set(win.studentUserId, list);
    }
    for (const row of evidenceRows) {
      const userWindows = windowsByUser.get(row.userId) ?? [];
      if (userWindows.length === 0) {
        throw new DiagnosisReportScopeError(403, 'diagnosis-evidence-outside-class');
      }
      const inWindow = userWindows.some((win) =>
        row.observedAt >= win.joinedAt && (win.leftAt === null || row.observedAt <= win.leftAt),
      );
      if (!inWindow) {
        throw new DiagnosisReportScopeError(403, 'diagnosis-evidence-outside-window');
      }
    }
  } else if (!input.targetStudentId) {
    const evidenceUserIds = [...new Set(evidenceRows.map((row) => row.userId))];
    const members = await db.studentProfile.findMany({
      where: {
        classId: input.classId,
        userId: { in: evidenceUserIds },
      },
      select: { userId: true },
    });
    const memberIds = new Set(members.map((member) => member.userId));
    if (evidenceUserIds.some((userId) => !memberIds.has(userId))) {
      throw new DiagnosisReportScopeError(403, 'diagnosis-evidence-outside-class');
    }
  }
}

/**
 * 班级诊断报告指标快照的嵌套 create 数据（Issue #1963）。指标只来自任务
 * 冻结的 governed input 与 evidenceCutoff 内的 native portrait v2 快照，
 * 与报告文字同边界写入；student scope 不产生快照。
 */
async function buildClassDiagnosisMetricSnapshotCreate(
  db: DiagnosisPersistenceDb,
  input: {
    classId: string;
    evidenceCutoff: Date;
    governedInput: unknown;
  },
) {
  if (input.governedInput == null) {
    throw new DiagnosisReportScopeError(400, 'diagnosis-metrics-governed-input-required');
  }
  let governed;
  try {
    governed = parseGovernedDiagnosisInput(input.governedInput);
  } catch {
    throw new DiagnosisReportScopeError(400, 'diagnosis-metrics-governed-input-invalid');
  }
  if (governed.classId !== input.classId) {
    throw new DiagnosisReportScopeError(400, 'diagnosis-metrics-governed-input-class-mismatch');
  }
  const dimensionsByUser = new Map<string, Array<{ id: string; score: number; confidence: number }>>();
  let globalCandidateStudentIds = governed.studentIds;
  const joinedAtByUser = new Map<string, Date>();

  if (hasClassEnrollmentWindowModel(db) && governed.studentIds.length > 0) {
    const activeWindows = await db.classEnrollmentWindow!.findMany!({
      where: {
        classId: input.classId,
        studentUserId: { in: governed.studentIds },
        status: 'ACTIVE',
        leftAt: null,
      },
      select: {
        studentUserId: true,
        joinedAt: true,
      },
    });
    for (const win of Array.isArray(activeWindows) ? activeWindows : []) {
      const joinedAt = new Date(win.joinedAt);
      if (Number.isFinite(joinedAt.getTime())) {
        joinedAtByUser.set(win.studentUserId, joinedAt);
      }
    }

    const windowClampedStudents: string[] = [];
    const remainingStudents: string[] = [];
    for (const studentUserId of governed.studentIds) {
      const joinedAt = joinedAtByUser.get(studentUserId);
      if (joinedAt && await studentHasOutOfWindowFactsOrClosedHistory(db, {
        studentUserId,
        classId: input.classId,
        windowStart: joinedAt,
      })) {
        windowClampedStudents.push(studentUserId);
      } else {
        remainingStudents.push(studentUserId);
      }
    }
    globalCandidateStudentIds = remainingStudents;

    for (const studentUserId of windowClampedStudents) {
      const joinedAt = joinedAtByUser.get(studentUserId)!;
      const windowedPortrait = await buildWindowedLearnerPortraitReadModel(db, {
        studentUserId,
        classId: input.classId,
        windowStart: joinedAt,
        windowEnd: input.evidenceCutoff,
        consumer: 'reviewer',
      });
      if (windowedPortrait.stateKind === 'SNAPSHOT' && windowedPortrait.payload) {
        dimensionsByUser.set(
          studentUserId,
          windowedPortrait.payload.dimensions.map((dimension) => ({
            id: dimension.id,
            score: dimension.score,
            confidence: dimension.confidence,
          })),
        );
      }
    }
  }

  const portraits = await readLatestValidNativePortraitV2Snapshots(db, globalCandidateStudentIds, 'reviewer', {
    now: input.evidenceCutoff,
    snapshotAtLte: input.evidenceCutoff,
  });
  for (const [userId, payload] of portraits.entries()) {
    const joinedAt = joinedAtByUser.get(userId);
    const generatedAtMs = Date.parse(payload.generatedAt);
    if (joinedAt && Number.isFinite(generatedAtMs) && generatedAtMs < joinedAt.getTime()) {
      continue;
    }
    dimensionsByUser.set(
      userId,
      payload.dimensions.map((dimension) => ({
        id: dimension.id,
        score: dimension.score,
        confidence: dimension.confidence,
      })),
    );
  }
  return {
    schemaVersion: DIAGNOSIS_METRIC_SCHEMA_VERSION,
    computationVersion: DIAGNOSIS_METRIC_COMPUTATION_VERSION,
    scopeType: 'class',
    scopeId: input.classId,
    memberSetFingerprint: computeMemberSetFingerprint(governed.studentIds),
    evidenceCutoff: input.evidenceCutoff,
    metrics: computeClassDiagnosisMetrics({
      memberUserIds: governed.studentIds,
      governed,
      portraits: dimensionsByUser,
    }),
  };
}

export async function persistDiagnosisReport(
  params: {
    teacherId: string;
    classId: string;
    targetStudentId?: string | null;
    reportBody: z.input<typeof diagnosisReportBodySchema>;
    generationJobId?: string | null;
    generatorVersion?: string;
    ruleVersion?: string | null;
    generationReason?: string | null;
    forceReason?: string | null;
    previousReportId?: string | null;
    inputSummary?: unknown | null;
    inputDigest?: string | null;
    /** 任务冻结的受治理输入；class scope 持久化必须携带，用于同边界冻结指标快照。 */
    governedInput?: unknown | null;
  },
  db: DiagnosisPersistenceDb = prisma as unknown as DiagnosisPersistenceDb,
) {
  await assertTeacherClassScope(db, {
    teacherId: params.teacherId,
    classId: params.classId,
    targetStudentId: params.targetStudentId,
    requireActive: true,
  });
  const parsedReportBody = diagnosisReportBodySchema.parse(params.reportBody);
  const evidenceCutoff = new Date(parsedReportBody.evidenceCutoff);
  await assertEvidenceScope(db, {
    classId: params.classId,
    targetStudentId: params.targetStudentId,
    evidenceCutoff,
    evidenceRefs: [
      ...parsedReportBody.evidenceRefs,
      ...parsedReportBody.findings.flatMap((finding) => finding.evidenceRefs),
    ],
  });
  const reportBody = {
    ...parsedReportBody,
    findings: parsedReportBody.findings.map(({ knowledgeNodeId: rawKnowledgeNodeId, ...finding }) => {
      const knowledgeNodeId = typeof rawKnowledgeNodeId === 'string'
        ? rawKnowledgeNodeId.trim()
        : '';
      return knowledgeNodeId
        ? {
            ...finding,
            knowledgeNodeId,
          }
        : finding;
    }),
  };
  const riskSummary = buildRiskSummary(parsedReportBody.findings);

  const scopeType = params.targetStudentId ? 'student' : 'class';
  const scopeId = params.targetStudentId ?? params.classId;
  const metricSnapshotCreate = scopeType === 'class'
    ? await buildClassDiagnosisMetricSnapshotCreate(db, {
        classId: params.classId,
        evidenceCutoff,
        governedInput: params.governedInput ?? null,
      })
    : undefined;
  return db.diagnosisReport.create({
    data: {
      scopeType,
      scopeId,
      classId: params.classId,
      userId: params.teacherId,
      targetUserId: params.targetStudentId ?? null,
      reportBody,
      riskSummary,
      evidenceCutoff,
      generatorVersion: params.generatorVersion ?? DIAGNOSIS_REPORT_GENERATOR_VERSION,
      ruleVersion: params.ruleVersion ?? null,
      generationReason: params.generationReason ?? null,
      forceReason: params.forceReason ?? null,
      previousReportId: params.previousReportId ?? null,
      inputSummary: params.inputSummary ?? undefined,
      inputDigest: params.inputDigest ?? null,
      generationJobId: params.generationJobId ?? null,
      ...(metricSnapshotCreate ? { metricSnapshot: { create: metricSnapshotCreate } } : {}),
    },
  });
}

export async function readDiagnosisReports(
  params: {
    teacherId: string;
    classId: string;
    targetStudentId?: string | null;
    limit?: number;
  },
  db: DiagnosisPersistenceDb = prisma as unknown as DiagnosisPersistenceDb,
) {
  await assertTeacherClassScope(db, {
    teacherId: params.teacherId,
    classId: params.classId,
    targetStudentId: params.targetStudentId,
  });
  const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
  const reports = await db.diagnosisReport.findMany({
    where: {
      classId: params.classId,
      ...(params.targetStudentId
        ? { targetUserId: params.targetStudentId }
        : { targetUserId: null }),
    },
    orderBy: { generatedAt: 'desc' },
    take: limit,
    select: {
      id: true,
      scopeType: true,
      scopeId: true,
      classId: true,
      targetUserId: true,
      reportBody: true,
      riskSummary: true,
      evidenceCutoff: true,
      generatorVersion: true,
      ruleVersion: true,
      generationReason: true,
      forceReason: true,
      previousReportId: true,
      inputSummary: true,
      generatedAt: true,
    },
  });
  return reports.map((report) => {
    const parsed = parseStoredDiagnosisReportBody(report.reportBody);
    if (!parsed.success) throw parsed.error;
    return { ...report, reportBody: parsed.data };
  });
}

export interface DiagnosisMetricSnapshotRow {
  id: string;
  schemaVersion: string;
  computationVersion: string;
  scopeType: string;
  scopeId: string;
  memberSetFingerprint: string;
  evidenceCutoff: Date;
  metrics: unknown;
  generatedAt: Date;
}

export interface DiagnosisEvolutionReportRow {
  id: string;
  scopeType: 'class';
  scopeId: string;
  evidenceCutoff: Date;
  generatedAt: Date;
  metricSnapshot: DiagnosisMetricSnapshotRow | null;
}

/** 演变读取的窄 db 视图：class 授权 + 最近 N 次同 scope 报告及其快照。 */
export interface DiagnosisEvolutionReadDb {
  class: DiagnosisPersistenceDb['class'];
  diagnosisReport: {
    findMany(args: Record<string, unknown>): Promise<DiagnosisEvolutionReportRow[]>;
  };
}

export async function readDiagnosisReportEvolution(
  params: {
    teacherId: string;
    classId: string;
    limit?: number;
  },
  db: DiagnosisEvolutionReadDb = prisma as unknown as DiagnosisEvolutionReadDb,
): Promise<DiagnosisEvolutionReportRow[]> {
  await assertTeacherClassScope(db, {
    teacherId: params.teacherId,
    classId: params.classId,
  });
  const limit = Math.min(Math.max(params.limit ?? 6, 1), 6);
  return db.diagnosisReport.findMany({
    where: {
      classId: params.classId,
      scopeType: 'class',
      targetUserId: null,
    },
    orderBy: { generatedAt: 'desc' },
    take: limit,
    select: {
      id: true,
      scopeType: true,
      scopeId: true,
      evidenceCutoff: true,
      generatedAt: true,
      metricSnapshot: {
        select: {
          id: true,
          schemaVersion: true,
          computationVersion: true,
          scopeType: true,
          scopeId: true,
          memberSetFingerprint: true,
          evidenceCutoff: true,
          metrics: true,
          generatedAt: true,
        },
      },
    },
  });
}
