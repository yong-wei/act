import { createHash } from 'node:crypto';

import { Prisma, type PrismaClient } from '@prisma/client';

import { hasClassEnrollmentWindowModel } from '@/lib/class-enrollment-window';
import {
  assertTeacherClassScope,
  DIAGNOSIS_REPORT_GENERATOR_VERSION,
} from '@/lib/diagnosis-persistence';
import { hasConsistentFrozenAssignmentSubmissionLineage } from '@/lib/assignments/frozen-submission-lineage';
import { CURRENT_RISK_FLAG_TYPES } from '@/lib/risk-scanner';

export const DIAGNOSIS_PREFLIGHT_RULE_VERSION = 'teacher-diagnosis-preflight.v1';

export type DiagnosisPreflightStatus =
  | 'FIRST_GENERATION'
  | 'NEW_EVIDENCE'
  | 'VERSION_CHANGE'
  | 'NO_EFFECTIVE_CHANGE'
  | 'ACTIVE_JOB'
  | 'UNAVAILABLE';

export type DiagnosisGenerationReason =
  | 'first-generation'
  | 'new-evidence'
  | 'version-change'
  | 'teacher-forced';

type CategoryName = 'assignment' | 'assessment' | 'learningBehavior' | 'risk' | 'eligibility';
type CategoryAvailability = 'available' | 'unavailable';

interface StoredCategorySummary extends Prisma.JsonObject {
  availability: CategoryAvailability;
  currentCount: number | null;
  itemDigests: string[];
}

interface StoredCategories extends Prisma.JsonObject {
  assignment: StoredCategorySummary;
  assessment: StoredCategorySummary;
  learningBehavior: StoredCategorySummary;
  risk: StoredCategorySummary;
  eligibility: StoredCategorySummary;
}

export interface DiagnosisInputSummary extends Prisma.JsonObject {
  schemaVersion: 'teacher-diagnosis-input-summary.v1';
  categories: StoredCategories;
}

export interface DiagnosisGovernedInput extends Prisma.JsonObject {
  schemaVersion: 'teacher-diagnosis-governed-input.v1';
  classId: string;
  studentIds: string[];
  assignmentSubmissions: Prisma.JsonArray;
  assessmentSessions: Prisma.JsonArray;
  riskFlags: Prisma.JsonArray;
  competencySnapshots: Prisma.JsonArray;
  knowledgeProgress: Prisma.JsonArray;
}

export interface DiagnosisPreflightCategory {
  availability: CategoryAvailability;
  currentCount: number | null;
  changedCount: number | null;
}

export interface DiagnosisGenerationPreflight {
  status: DiagnosisPreflightStatus;
  canGenerate: boolean;
  canForce: boolean;
  evidenceCutoff: Date;
  generatorVersion: string;
  ruleVersion: string;
  previousReport: {
    id: string;
    evidenceCutoff: Date;
    generatedAt: Date;
  } | null;
  activeJob: {
    id: string;
    state: string;
    evidenceCutoff: Date;
  } | null;
  categories: Record<CategoryName, DiagnosisPreflightCategory>;
  inputSummary: DiagnosisInputSummary;
  governedInput: DiagnosisGovernedInput;
  inputDigest: string;
  ordinaryGenerationIdentity: string;
  generationReason: Exclude<DiagnosisGenerationReason, 'teacher-forced'> | null;
}

function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function canonicalizeJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalizeJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, child]) => [key, canonicalizeJson(child)]));
}

export function digestDiagnosisGovernedInput(value: unknown) {
  return sha256(JSON.stringify(canonicalizeJson(value)));
}

function itemDigests(rows: unknown[]) {
  return rows.map((row) => sha256(JSON.stringify(row))).sort();
}

function differenceCount(current: string[], previous: string[]) {
  const currentSet = new Set(current);
  const previousSet = new Set(previous);
  return current.filter((item) => !previousSet.has(item)).length
    + previous.filter((item) => !currentSet.has(item)).length;
}

function readPreviousSummary(value: Prisma.JsonValue | null): DiagnosisInputSummary | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (record.schemaVersion !== 'teacher-diagnosis-input-summary.v1') return null;
  const categories = record.categories;
  if (!categories || typeof categories !== 'object' || Array.isArray(categories)) return null;
  for (const name of ['assignment', 'assessment', 'learningBehavior', 'risk', 'eligibility'] as const) {
    const category = (categories as Record<string, unknown>)[name];
    if (!category || typeof category !== 'object' || Array.isArray(category)) return null;
    const itemValues = (category as Record<string, unknown>).itemDigests;
    if (!Array.isArray(itemValues) || itemValues.some((item) => typeof item !== 'string')) return null;
  }
  return value as DiagnosisInputSummary;
}

function publicCategories(
  current: DiagnosisInputSummary,
  previous: DiagnosisInputSummary | null,
): Record<CategoryName, DiagnosisPreflightCategory> {
  return Object.fromEntries(
    (Object.keys(current.categories) as CategoryName[]).map((name) => {
      const category = current.categories[name];
      const prior = previous?.categories[name];
      return [name, {
        availability: category.availability,
        currentCount: category.currentCount,
        changedCount: category.availability === 'unavailable'
          ? null
          : prior
            ? differenceCount(category.itemDigests, prior.itemDigests)
            : category.currentCount,
      }];
    }),
  ) as Record<CategoryName, DiagnosisPreflightCategory>;
}

function availableCategory(rows: unknown[]): StoredCategorySummary {
  return {
    availability: 'available',
    currentCount: rows.length,
    itemDigests: itemDigests(rows),
  };
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Prisma.Decimal) {
    const numeric = value.toNumber();
    return Number.isFinite(numeric) ? numeric : null;
  }
  return null;
}

function recordValue(value: Prisma.JsonValue): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function classAssessmentSessionMetadata(value: Prisma.JsonValue) {
  const record = recordValue(value);
  const fixture = recordValue(record?.diagnosisClassAssessment as Prisma.JsonValue);
  if (!fixture || fixture.schemaVersion !== 'diagnosis-class-assessment-session.v1') return null;
  if (typeof fixture.classId !== 'string' || typeof fixture.assessmentId !== 'string'
    || typeof fixture.contentDigest !== 'string') return null;
  return {
    classId: fixture.classId,
    assessmentId: fixture.assessmentId,
    contentDigest: fixture.contentDigest,
  };
}

function projectRiskEvidenceSummary(value: Prisma.JsonValue) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const evidence = value as Record<string, unknown>;
  return {
    ...(typeof evidence.lowProgressNodeCount === 'number'
      ? { lowProgressNodeCount: evidence.lowProgressNodeCount }
      : {}),
    ...(typeof evidence.avgProgress === 'number'
      ? { averageProgress: evidence.avgProgress }
      : {}),
    ...(typeof evidence.stuckNodeCount === 'number'
      ? { stuckNodeCount: evidence.stuckNodeCount }
      : {}),
    ...(typeof evidence.standardDeviation === 'number'
      ? { standardDeviation: evidence.standardDeviation }
      : {}),
    ...(typeof evidence.dimensionCount === 'number'
      ? { dimensionCount: evidence.dimensionCount }
      : {}),
    ...(typeof evidence.evidenceCutoff === 'string'
      ? { evidenceCutoff: evidence.evidenceCutoff }
      : {}),
  };
}

export function projectDiagnosisGenerationPreflight(preflight: DiagnosisGenerationPreflight) {
  return {
    status: preflight.status,
    canGenerate: preflight.canGenerate,
    canForce: preflight.canForce,
    evidenceCutoff: preflight.evidenceCutoff.toISOString(),
    generatorVersion: preflight.generatorVersion,
    ruleVersion: preflight.ruleVersion,
    previousReport: preflight.previousReport
      ? {
          id: preflight.previousReport.id,
          evidenceCutoff: preflight.previousReport.evidenceCutoff.toISOString(),
          generatedAt: preflight.previousReport.generatedAt.toISOString(),
        }
      : null,
    activeJob: preflight.activeJob
      ? {
          id: preflight.activeJob.id,
          state: preflight.activeJob.state,
          evidenceCutoff: preflight.activeJob.evidenceCutoff.toISOString(),
        }
      : null,
    categories: preflight.categories,
  };
}

export type DiagnosisGenerationPreflightApiItem = ReturnType<typeof projectDiagnosisGenerationPreflight>;

export async function preflightDiagnosisGeneration(
  db: PrismaClient,
  input: {
    teacherId: string;
    classId: string;
    targetStudentId?: string | null;
    now?: Date;
  },
): Promise<DiagnosisGenerationPreflight> {
  await assertTeacherClassScope(db as never, {
    teacherId: input.teacherId,
    classId: input.classId,
    targetStudentId: input.targetStudentId,
    requireActive: true,
  });
  const evidenceCutoff = input.now ?? new Date();
  const scopeType = input.targetStudentId ? 'student' : 'class';
  const scopeId = input.targetStudentId ?? input.classId;
  const activeScopeKey = `${input.teacherId}:${input.classId}:${input.targetStudentId ?? 'class'}`;
  const hasWindows = hasClassEnrollmentWindowModel(db);
  const [activeJob, previousReport, activeWindows, fallbackMembers] = await Promise.all([
    db.diagnosisGenerationJob.findUnique({
      where: { activeScopeKey },
      select: { id: true, state: true, evidenceCutoff: true },
    }),
    db.diagnosisReport.findFirst({
      where: {
        classId: input.classId,
        ...(input.targetStudentId
          ? { targetUserId: input.targetStudentId }
          : { targetUserId: null }),
      },
      orderBy: { generatedAt: 'desc' },
      select: {
        id: true,
        evidenceCutoff: true,
        generatedAt: true,
        generatorVersion: true,
        ruleVersion: true,
        inputSummary: true,
        inputDigest: true,
      },
    }),
    hasWindows
      ? (db as unknown as {
          classEnrollmentWindow: {
            findMany(args: Record<string, unknown>): Promise<Array<{ studentUserId: string; joinedAt: Date }>>;
          };
        }).classEnrollmentWindow.findMany({
          where: {
            classId: input.classId,
            ...(input.targetStudentId ? { studentUserId: input.targetStudentId } : {}),
            status: 'ACTIVE',
            leftAt: null,
          },
          orderBy: [{ studentUserId: 'asc' }, { joinedAt: 'desc' }],
          take: 501,
          select: { studentUserId: true, joinedAt: true },
        })
      : Promise.resolve([]),
    input.targetStudentId
      ? Promise.resolve([{ userId: input.targetStudentId }])
      : hasWindows
        ? Promise.resolve([])
        : db.studentProfile.findMany({
            where: { classId: input.classId },
            orderBy: { userId: 'asc' },
            take: 501,
            select: { userId: true },
          }),
  ]);
  const joinedAtByStudent = new Map<string, Date>();
  for (const win of Array.isArray(activeWindows) ? activeWindows : []) {
    const joinedAt = new Date(win.joinedAt);
    if (!joinedAtByStudent.has(win.studentUserId) && Number.isFinite(joinedAt.getTime())) {
      joinedAtByStudent.set(win.studentUserId, joinedAt);
    }
  }
  const studentIds = input.targetStudentId
    ? [input.targetStudentId]
    : hasWindows
      ? [...joinedAtByStudent.keys()]
      : fallbackMembers.map((member) => member.userId);
  const minJoinedAt = joinedAtByStudent.size > 0
    ? new Date(Math.min(...[...joinedAtByStudent.values()].map((date) => date.getTime())))
    : null;
  const isWithinStudentWindow = (userId: string, timestamp: Date) => {
    const joinedAt = joinedAtByStudent.get(userId);
    return !joinedAt || timestamp >= joinedAt;
  };
  const [rawRiskRows, rawProgressRows, rawCompetencyRows, rawAssignmentRows, rawAssessmentSessionRows] = studentIds.length === 0
    ? [[], [], [], [], []]
    : await Promise.all([
        db.studentRiskFlag.findMany({
          where: {
            userId: { in: studentIds },
            isResolved: false,
            flagType: { in: [...CURRENT_RISK_FLAG_TYPES] },
            evidenceObservedAt: {
              ...(minJoinedAt ? { gte: minJoinedAt } : {}),
              lte: evidenceCutoff,
            },
          },
          orderBy: [{ triggeredAt: 'desc' }, { id: 'asc' }],
          take: 500,
          select: {
            id: true,
            userId: true,
            flagType: true,
            severity: true,
            description: true,
            evidenceJson: true,
            triggeredAt: true,
            evidenceObservedAt: true,
          },
        }),
        db.knowledgeProgress.findMany({
          where: {
            userId: { in: studentIds },
            lastVisited: {
              ...(minJoinedAt ? { gte: minJoinedAt } : {}),
              lte: evidenceCutoff,
            },
          },
          orderBy: [{ userId: 'asc' }, { lastVisited: 'desc' }, { id: 'asc' }],
          take: 1_000,
          select: {
            id: true,
            userId: true,
            nodeId: true,
            status: true,
            progress: true,
            timeSpent: true,
            lastVisited: true,
          },
        }),
        input.targetStudentId
          ? Promise.resolve([])
          : db.studentCompetencySnapshot.findMany({
              // portrait-v2-legacy-compatibility-adapter: mirror the current
              // provider's non-sovereign compatibility input until it migrates.
              where: {
                userId: { in: studentIds },
                snapshotAt: {
                  ...(minJoinedAt ? { gte: minJoinedAt } : {}),
                  lte: evidenceCutoff,
                },
              },
              orderBy: [{ userId: 'asc' }, { snapshotAt: 'desc' }, { id: 'asc' }],
              distinct: ['userId'],
              take: Math.max(studentIds.length, 1),
              select: {
                id: true,
                userId: true,
                snapshotAt: true,
                // portrait-v2-legacy-compatibility-adapter: non-sovereign field.
                competencyVector: true,
                calculationVersion: true,
              },
        }),
        db.assignmentSubmission.findMany({
          where: {
            frozenAudienceClassId: input.classId,
            studentId: { in: studentIds },
            state: 'SUBMITTED',
            reviewedAt: {
              not: null,
              ...(minJoinedAt ? { gte: minJoinedAt } : {}),
              lte: evidenceCutoff,
            },
          },
          orderBy: [{ reviewedAt: 'desc' }, { id: 'asc' }],
          take: 1_000,
          select: {
            id: true,
            studentId: true,
            frozenStudentId: true,
            frozenAudienceClassId: true,
            assignmentRevisionId: true,
            reviewState: true,
            approvedTotal: true,
            reviewedAt: true,
            audience: {
              select: {
                classId: true,
                assignmentRevisionId: true,
              },
            },
            revision: {
              select: {
                id: true,
                contentHash: true,
                totalPoints: true,
                publishedAt: true,
              },
            },
          },
        }),
        db.adaptiveAssessmentSession.findMany({
          where: {
            userId: { in: studentIds },
            ...(minJoinedAt
              ? { answers: { some: { answeredAt: { gte: minJoinedAt, lte: evidenceCutoff } } } }
              : {}),
          },
          orderBy: [{ lastAnsweredAt: 'desc' }, { id: 'asc' }],
          take: 1_000,
          select: {
            id: true,
            userId: true,
            metadata: true,
            answers: {
              where: {
                answeredAt: {
                  ...(minJoinedAt ? { gte: minJoinedAt } : {}),
                  lte: evidenceCutoff,
                },
              },
              orderBy: [{ answeredAt: 'asc' }, { id: 'asc' }],
              select: {
                id: true,
                isCorrect: true,
                score: true,
                answeredAt: true,
                questionRef: { select: { contentHash: true } },
              },
            },
          },
        }),
      ]);
  const riskRows = rawRiskRows.filter((row) => isWithinStudentWindow(row.userId, row.evidenceObservedAt));
  const progressRows = rawProgressRows.filter((row) => isWithinStudentWindow(row.userId, row.lastVisited));
  const competencyRows = rawCompetencyRows.filter((row) => isWithinStudentWindow(row.userId, row.snapshotAt));
  const assignmentRows = rawAssignmentRows.filter((row) => !row.reviewedAt || isWithinStudentWindow(row.studentId, row.reviewedAt));
  const assessmentSessionRows = rawAssessmentSessionRows
    .map((session) => ({
      ...session,
      answers: session.answers.filter((answer) => isWithinStudentWindow(session.userId, answer.answeredAt)),
    }))
    .filter((session) => session.answers.length > 0);
  const riskInput = riskRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    type: row.flagType,
    severity: row.severity,
    description: row.description,
    evidenceSummary: projectRiskEvidenceSummary(row.evidenceJson),
    triggeredAt: row.triggeredAt.toISOString(),
    observedAt: row.evidenceObservedAt.toISOString(),
  })).sort((left, right) => right.triggeredAt.localeCompare(left.triggeredAt)
    || left.id.localeCompare(right.id));
  const progressInput = progressRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    nodeId: row.nodeId,
    status: row.status,
    progress: row.progress,
    timeSpent: row.timeSpent,
    lastVisited: row.lastVisited.toISOString(),
  })).sort((left, right) => left.userId.localeCompare(right.userId)
    || right.lastVisited.localeCompare(left.lastVisited)
    || left.id.localeCompare(right.id));
  const competencyInput = competencyRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    snapshotAt: row.snapshotAt.toISOString(),
    // portrait-v2-legacy-compatibility-adapter: frozen non-sovereign provider input.
    competencyVector: row.competencyVector,
    calculationVersion: row.calculationVersion,
  })).sort((left, right) => left.userId.localeCompare(right.userId)
    || right.snapshotAt.localeCompare(left.snapshotAt)
    || left.id.localeCompare(right.id));
  const assignmentInput = assignmentRows.flatMap((row) => {
    const score = asFiniteNumber(row.approvedTotal);
    const totalPoints = asFiniteNumber(row.revision.totalPoints);
    if (!hasConsistentFrozenAssignmentSubmissionLineage(row, input.classId)
      || row.reviewState !== 'REVIEWED' || score === null || totalPoints === null || totalPoints <= 0
      || !row.revision.contentHash || !row.revision.publishedAt || !row.reviewedAt
      || row.revision.publishedAt > evidenceCutoff || row.reviewedAt > evidenceCutoff) {
      return [];
    }
    return [{
      id: row.id,
      userId: row.studentId,
      assignmentRevisionId: row.assignmentRevisionId,
      contentHash: row.revision.contentHash,
      score,
      totalPoints,
      reviewedAt: row.reviewedAt.toISOString(),
    }];
  }).sort((left, right) => left.userId.localeCompare(right.userId)
    || right.reviewedAt.localeCompare(left.reviewedAt)
    || left.id.localeCompare(right.id));
  const assessmentInput = assessmentSessionRows.flatMap((session) => {
    const assessment = classAssessmentSessionMetadata(session.metadata);
    if (!assessment || assessment.classId !== input.classId || session.answers.length === 0) return [];
    const itemContentHashes = session.answers.map((answer) => answer.questionRef.contentHash).sort();
    if (assessment.contentDigest !== sha256(JSON.stringify(itemContentHashes))) return [];
    const totalScore = session.answers.reduce((sum, answer) => sum + answer.score, 0);
    const completedAt = session.answers.at(-1)?.answeredAt;
    if (!completedAt) return [];
    return [{
      id: session.id,
      userId: session.userId,
      assessmentId: assessment.assessmentId,
      contentDigest: assessment.contentDigest,
      itemCount: session.answers.length,
      correctCount: session.answers.filter((answer) => answer.isCorrect).length,
      score: Math.round((totalScore / session.answers.length) * 100) / 100,
      completedAt: completedAt.toISOString(),
    }];
  }).sort((left, right) => left.userId.localeCompare(right.userId)
    || right.completedAt.localeCompare(left.completedAt)
    || left.id.localeCompare(right.id));
  const governedInput: DiagnosisGovernedInput = {
    schemaVersion: 'teacher-diagnosis-governed-input.v1',
    classId: input.classId,
    studentIds,
    assignmentSubmissions: assignmentInput,
    assessmentSessions: assessmentInput,
    riskFlags: riskInput,
    competencySnapshots: competencyInput,
    knowledgeProgress: progressInput,
  };
  const riskItems = itemDigests(riskInput);
  const progressItems = itemDigests(progressInput);
  const competencyByStudent = new Map(competencyRows.map((row) => [row.userId, row]));
  const eligibilityItems = itemDigests(studentIds.map((userId) => {
    const row = competencyByStudent.get(userId);
    return {
      userId,
      competency: row
        ? {
            id: row.id,
            snapshotAt: row.snapshotAt.toISOString(),
            calculationVersion: row.calculationVersion,
            // portrait-v2-legacy-compatibility-adapter: audit identity only;
            // this vector never becomes a primary learner portrait.
            competencyVector: row.competencyVector,
          }
        : null,
    };
  }));
  const inputSummary: DiagnosisInputSummary = {
    schemaVersion: 'teacher-diagnosis-input-summary.v1',
    categories: {
      assignment: availableCategory(assignmentInput),
      assessment: availableCategory(assessmentInput),
      learningBehavior: {
        availability: 'available',
        currentCount: progressItems.length,
        itemDigests: progressItems,
      },
      risk: {
        availability: 'available',
        currentCount: riskItems.length,
        itemDigests: riskItems,
      },
      eligibility: {
        availability: 'available',
        currentCount: studentIds.length,
        itemDigests: eligibilityItems,
      },
    },
  };
  const inputDigest = digestDiagnosisGovernedInput(governedInput);
  const ordinaryGenerationIdentity = sha256(JSON.stringify({
    teacherId: input.teacherId,
    classId: input.classId,
    scopeType,
    scopeId,
    inputDigest,
    generatorVersion: DIAGNOSIS_REPORT_GENERATOR_VERSION,
    ruleVersion: DIAGNOSIS_PREFLIGHT_RULE_VERSION,
  }));
  const previousSummary = readPreviousSummary(previousReport?.inputSummary ?? null);
  const hasEligibleInput = assignmentInput.length + assessmentInput.length
    + riskItems.length + progressItems.length + competencyRows.length > 0;
  let status: DiagnosisPreflightStatus;
  let generationReason: DiagnosisGenerationPreflight['generationReason'] = null;
  if (activeJob) {
    status = 'ACTIVE_JOB';
  } else if (!hasEligibleInput) {
    status = 'UNAVAILABLE';
  } else if (!previousReport) {
    status = 'FIRST_GENERATION';
    generationReason = 'first-generation';
  } else if (
    previousReport.generatorVersion !== DIAGNOSIS_REPORT_GENERATOR_VERSION
    || previousReport.ruleVersion !== DIAGNOSIS_PREFLIGHT_RULE_VERSION
    || !previousReport.inputDigest
    || !previousSummary
  ) {
    status = 'VERSION_CHANGE';
    generationReason = 'version-change';
  } else if (previousReport.inputDigest !== inputDigest) {
    status = 'NEW_EVIDENCE';
    generationReason = 'new-evidence';
  } else {
    status = 'NO_EFFECTIVE_CHANGE';
  }
  return {
    status,
    canGenerate: ['FIRST_GENERATION', 'NEW_EVIDENCE', 'VERSION_CHANGE'].includes(status),
    canForce: status === 'NO_EFFECTIVE_CHANGE',
    evidenceCutoff,
    generatorVersion: DIAGNOSIS_REPORT_GENERATOR_VERSION,
    ruleVersion: DIAGNOSIS_PREFLIGHT_RULE_VERSION,
    previousReport: previousReport
      ? {
          id: previousReport.id,
          evidenceCutoff: previousReport.evidenceCutoff,
          generatedAt: previousReport.generatedAt,
        }
      : null,
    activeJob,
    categories: publicCategories(inputSummary, previousSummary),
    inputSummary,
    governedInput,
    inputDigest,
    ordinaryGenerationIdentity,
    generationReason,
  };
}
