import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  ClassEnrollmentWindowError,
  closeAllActiveWindowsForClass,
  closeClassEnrollmentWindow,
  freezeStudentClassWindowSnapshot,
  openClassEnrollmentWindow,
  resolveTeacherClassStudentWindow,
} from '../class-enrollment-window';
import {
  buildWindowedLearnerPortraitReadModel,
  isLearningFactInClassWindow,
} from '../data-governance/cumulative-portrait-read-model';
import { readTeacherStudentEvidencePort } from '@/features/learning-record/consumers/ports';
import { createTeacherDefaultClassService } from '../teacher-default-class-service';
import { assertTeacherClassScope } from '../diagnosis-persistence';

const T1 = new Date('2026-09-01T00:00:00.000Z');
const T1_FACT = new Date('2026-09-10T08:00:00.000Z');
const T2 = new Date('2026-10-01T00:00:00.000Z');
const T2_FACT = new Date('2026-10-10T08:00:00.000Z');

function makeFact(overrides: {
  id: string;
  userId?: string;
  startedAt: Date;
  sessionId?: string | null;
  score?: number;
  classId?: string;
}) {
  return {
    id: overrides.id,
    userId: overrides.userId ?? 'student-1',
    factType: 'question',
    sessionId: overrides.sessionId ?? null,
    startedAt: overrides.startedAt,
    outcome: 'success',
    score: overrides.score ?? 85,
    competencyContribution: {
      controlModelingRepresentation: 0.8,
    },
    contextJson: {
      ...(overrides.classId ? { classId: overrides.classId } : {}),
      evidenceGovernance: {
        profileWeight: 1,
        skipProfileContribution: false,
        policyReason: 'rich_objective_evidence',
      },
    },
    createdAt: overrides.startedAt,
    sourceEventId: `evt-${overrides.id}`,
    sourceLogId: `log-${overrides.id}`,
    knowledgeRevisionRef: null,
  };
}

describe('class enrollment window & time-windowed snapshots', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects cross-teacher stealing with 409 and cross-school add with 403', async () => {
    const tx: any = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'student-1',
          schoolId: 'school-a',
          role: 'STUDENT',
        }),
      },
      classEnrollmentWindow: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'win-a',
            classId: 'class-a',
            studentUserId: 'student-1',
            teacherId: 'teacher-a',
            schoolId: 'school-a',
            status: 'ACTIVE',
            joinedAt: T1,
            leftAt: null,
          },
        ]),
      },
    };

    await expect(
      openClassEnrollmentWindow(tx, {
        classData: { id: 'class-b', name: 'B班', teacherId: 'teacher-b', schoolId: 'school-a' },
        studentUserId: 'student-1',
        allowCrossTeacherTransfer: false,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'cross-teacher-stealing-forbidden',
    });

    await expect(
      openClassEnrollmentWindow(tx, {
        classData: { id: 'class-c', name: 'C班', teacherId: 'teacher-c', schoolId: 'school-b' },
        studentUserId: 'student-1',
        allowCrossTeacherTransfer: false,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: 'cross-school-forbidden',
    });
  });

  it('clamps facts strictly to [windowStart, windowEnd] and class session/context scope', () => {
    const sessions = new Set(['session-b1']);

    // Prior window fact before T2 is excluded from Teacher B window [T2, now]
    expect(
      isLearningFactInClassWindow(makeFact({ id: 'f1', startedAt: T1_FACT }), {
        classId: 'class-b',
        windowStart: T2,
        windowEnd: new Date('2026-10-20T00:00:00.000Z'),
        classSessionIds: sessions,
      }),
    ).toBe(false);

    // Foreign sessionId excluded even if timestamp is inside [T2, now]
    expect(
      isLearningFactInClassWindow(
        makeFact({ id: 'f2', startedAt: T2_FACT, sessionId: 'session-a1' }),
        {
          classId: 'class-b',
          windowStart: T2,
          windowEnd: new Date('2026-10-20T00:00:00.000Z'),
          classSessionIds: sessions,
        },
      ),
    ).toBe(false);

    // Foreign contextJson.classId excluded even when sessionId is null
    expect(
      isLearningFactInClassWindow(
        makeFact({ id: 'f3', startedAt: T2_FACT, classId: 'class-a' }),
        {
          classId: 'class-b',
          windowStart: T2,
          windowEnd: new Date('2026-10-20T00:00:00.000Z'),
          classSessionIds: sessions,
        },
      ),
    ).toBe(false);

    // Fact inside window and owned class passes
    expect(
      isLearningFactInClassWindow(
        makeFact({ id: 'f4', startedAt: T2_FACT, sessionId: 'session-b1', classId: 'class-b' }),
        {
          classId: 'class-b',
          windowStart: T2,
          windowEnd: new Date('2026-10-20T00:00:00.000Z'),
          classSessionIds: sessions,
        },
      ),
    ).toBe(true);
  });

  it('prevents cross-window portrait leaks when student transfers from Teacher A to Teacher B', async () => {
    const factInA = makeFact({
      id: 'fact-a1',
      startedAt: T1_FACT,
      sessionId: 'session-a',
      score: 92,
    });
    const factInB = makeFact({
      id: 'fact-b1',
      startedAt: T2_FACT,
      sessionId: 'session-b',
      score: 55,
    });

    // Build Teacher A's frozen snapshot from [T1, T2] only
    const frozenPortraitA = await buildWindowedLearnerPortraitReadModel(
      {
        classSession: { findMany: vi.fn().mockResolvedValue([{ id: 'session-a' }]) },
        learningFact: { findMany: vi.fn().mockResolvedValue([factInA]) },
        learnerFactTransition: { findMany: vi.fn().mockResolvedValue([]) },
      },
      {
        studentUserId: 'student-1',
        classId: 'class-a',
        windowStart: T1,
        windowEnd: T2,
        consumer: 'reviewer',
      },
    );
    expect(frozenPortraitA.stateKind).toBe('SNAPSHOT');

    const snapshotRow = {
      id: 'snap-a',
      enrollmentWindowId: 'win-a',
      classId: 'class-a',
      teacherId: 'teacher-a',
      studentUserId: 'student-1',
      windowStart: T1,
      windowEnd: T2,
      overallScore: frozenPortraitA.overallScore,
      overallLevel: '优秀',
      dimensionScores: {
        portraitPayload: frozenPortraitA.payload,
        dimensionCoverage: frozenPortraitA.dimensionCoverage,
      },
      riskSummary: frozenPortraitA.lastRisk,
      trendDirection: frozenPortraitA.lastTrend,
      studentSnapshotMeta: {
        name: '张三',
        studentNumber: '20240001',
        loginName: 'just20240001',
        knowledgeProgressSnapshot: [
          {
            nodeId: 'kp-1',
            status: 'COMPLETED',
            progress: 100,
            timeSpent: 120,
            lastVisited: T1_FACT.toISOString(),
            completedAt: T1_FACT.toISOString(),
          },
        ],
        missionProgressSnapshot: [],
        riskFlagsSnapshot: [],
      },
      inputDigest: 'digest-a',
      frozenAt: T2,
    };

    // Global LearnerPortraitCurrentState has accumulated score from A + B,
    // which Teacher B MUST NEVER receive when reading student-1 in class-b!
    const dbForTeacherB: any = {
      classEnrollmentWindow: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'win-b',
            classId: 'class-b',
            studentUserId: 'student-1',
            teacherId: 'teacher-b',
            status: 'ACTIVE',
            joinedAt: T2,
            leftAt: null,
            snapshot: null,
          },
        ]),
        findFirst: vi.fn().mockResolvedValue({ id: 'win-a' }), // closed prior window exists!
      },
      classSession: {
        findMany: vi.fn().mockResolvedValue([{ id: 'session-b' }]),
      },
      learningFact: {
        // Simulates Prisma query returning ONLY facts matching [T2, now] in class-b
        findMany: vi.fn().mockResolvedValue([]),
      },
      learnerFactTransition: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      learnerPortraitCurrentState: {
        findUnique: vi.fn(() => {
          throw new Error('Teacher B must NOT read global LearnerPortraitCurrentState!');
        }),
      },
      cumulativePortraitCutoverFence: {
        findUnique: vi.fn(() => {
          throw new Error('Teacher B must NOT read global fence when closed history exists!');
        }),
      },
    };

    const teacherBReadBeforeNewActivity = await readTeacherStudentEvidencePort({
      db: dbForTeacherB,
      viewer: { role: 'teacher', subjectUserId: 'teacher-b', classIds: ['class-b'] },
      classId: 'class-b',
      studentId: 'student-1',
    });

    expect(teacherBReadBeforeNewActivity.student.portrait.stateKind).toBe('NO_EVIDENCE');
    expect(teacherBReadBeforeNewActivity.student.knownZero).toBe(true);
    expect(teacherBReadBeforeNewActivity.student.portrait.overallScore).toBeNull();

    // Now Teacher A reads historical window [T1, T2]: reads frozen snapshot, NOT live Teacher B facts!
    const dbForTeacherA: any = {
      classEnrollmentWindow: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'win-a',
            classId: 'class-a',
            studentUserId: 'student-1',
            teacherId: 'teacher-a',
            status: 'TRANSFERRED',
            joinedAt: T1,
            leftAt: T2,
            snapshot: snapshotRow,
          },
        ]),
      },
      learningFact: {
        findMany: vi.fn(() => {
          throw new Error('Historical snapshot read must NOT query live LearningFact!');
        }),
      },
      learnerPortraitCurrentState: {
        findUnique: vi.fn(() => {
          throw new Error('Historical snapshot read must NOT read global LearnerPortraitCurrentState!');
        }),
      },
    };

    const teacherAHistoricalRead = await readTeacherStudentEvidencePort({
      db: dbForTeacherA,
      viewer: { role: 'teacher', subjectUserId: 'teacher-a', classIds: ['class-a'] },
      classId: 'class-a',
      studentId: 'student-1',
    });

    expect(teacherAHistoricalRead.student.portrait.stateKind).toBe('SNAPSHOT');
    expect(teacherAHistoricalRead.student.portrait.overallScore).toBe(frozenPortraitA.overallScore);
    expect(factInB.startedAt.getTime()).toBeGreaterThan(T2.getTime());
  });

  it('freezes KnowledgeProgress, UserProgress, and StudentRiskFlag slices into StudentClassWindowSnapshot', async () => {
    const upsertSnapshot = vi.fn(async ({ create }) => create);
    const tx: any = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          name: '李四',
          loginName: 'just20240002',
          profile: { studentNumber: '20240002' },
        }),
      },
      classSession: { findMany: vi.fn().mockResolvedValue([{ id: 's-1' }]) },
      knowledgeProgress: {
        findMany: vi.fn().mockResolvedValue([
          {
            nodeId: 'node-1',
            status: 'COMPLETED',
            progress: 100,
            timeSpent: 90,
            lastVisited: T1_FACT,
            completedAt: T1_FACT,
          },
        ]),
      },
      userProgress: {
        findMany: vi.fn().mockResolvedValue([
          {
            missionId: 'm-1',
            status: 'COMPLETED',
            bestScore: 95,
            attempts: 2,
            completedAt: T1_FACT,
            updatedAt: T1_FACT,
          },
        ]),
      },
      studentRiskFlag: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'rf-1',
            flagType: 'constraint',
            severity: 'medium',
            description: '超调偏高',
            triggeredAt: T1_FACT,
            evidenceObservedAt: T1_FACT,
            isResolved: false,
            resolvedAt: null,
          },
        ]),
      },
      studentStepResponse: { count: vi.fn().mockResolvedValue(2) },
      simulationRun: { count: vi.fn().mockResolvedValue(1) },
      virtualSimulationReport: { count: vi.fn().mockResolvedValue(1) },
      assignmentSubmission: { count: vi.fn().mockResolvedValue(1) },
      arenaSubmission: { count: vi.fn().mockResolvedValue(0) },
      learningFact: { findMany: vi.fn().mockResolvedValue([makeFact({ id: 'f-1', startedAt: T1_FACT, sessionId: 's-1' })]) },
      learnerFactTransition: { findMany: vi.fn().mockResolvedValue([]) },
      studentClassWindowSnapshot: { upsert: upsertSnapshot },
    };

    const frozen = await freezeStudentClassWindowSnapshot(
      tx,
      {
        id: 'win-1',
        classId: 'class-a',
        teacherId: 'teacher-a',
        studentUserId: 'student-1',
        joinedAt: T1,
        leftAt: T2,
      },
      T2,
    );

    expect(upsertSnapshot).toHaveBeenCalledTimes(1);
    expect(frozen?.evidenceSummary).toMatchObject({
      factCount: 1,
      stepResponseCount: 2,
      simulationCount: 1,
      reportCount: 1,
      assignmentCount: 1,
      knowledgeProgressCount: 1,
      missionProgressCount: 1,
      riskFlagCount: 1,
    });
    expect((frozen?.studentSnapshotMeta as any).knowledgeProgressSnapshot).toHaveLength(1);
    expect((frozen?.studentSnapshotMeta as any).missionProgressSnapshot).toHaveLength(1);
    expect((frozen?.studentSnapshotMeta as any).riskFlagsSnapshot).toHaveLength(1);
  });

  it('closes all active windows when archiving a class and blocks delete when windows exist', async () => {
    const classUpdate = vi.fn().mockResolvedValue({ id: 'class-1', isActive: false, archivedAt: new Date() });
    const windowUpdate = vi.fn().mockResolvedValue({
      id: 'win-1',
      classId: 'class-1',
      teacherId: 'teacher-1',
      studentUserId: 'student-1',
      status: 'GRADUATED',
      joinedAt: T1,
      leftAt: T2,
    });
    const tx: any = {
      $executeRaw: vi.fn().mockResolvedValue(0),
      user: {
        findFirst: vi.fn().mockResolvedValue({ id: 'teacher-1' }),
        findUnique: vi.fn().mockResolvedValue({
          defaultTeachingClassId: 'class-1',
          name: '王五',
          loginName: 'just20240003',
          profile: { studentNumber: '20240003' },
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      class: {
        findFirst: vi.fn()
          .mockResolvedValueOnce({ id: 'class-1', teacherId: 'teacher-1', isActive: true })
          .mockResolvedValueOnce(null),
        update: classUpdate,
      },
      classSession: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
      classEnrollmentWindow: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'win-1', classId: 'class-1', teacherId: 'teacher-1', studentUserId: 'student-1', joinedAt: T1, leftAt: null },
        ]),
        findFirst: vi.fn().mockResolvedValue({ id: 'win-1' }),
        update: windowUpdate,
      },
      studentClassWindowSnapshot: {
        findFirst: vi.fn().mockResolvedValue({ id: 'snap-1' }),
        upsert: vi.fn().mockResolvedValue({ id: 'snap-1' }),
      },
      studentProfile: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      knowledgeProgress: { findMany: vi.fn().mockResolvedValue([]) },
      userProgress: { findMany: vi.fn().mockResolvedValue([]) },
      studentRiskFlag: { findMany: vi.fn().mockResolvedValue([]) },
      studentStepResponse: { count: vi.fn().mockResolvedValue(0) },
      simulationRun: { count: vi.fn().mockResolvedValue(0) },
      virtualSimulationReport: { count: vi.fn().mockResolvedValue(0) },
      assignmentSubmission: { count: vi.fn().mockResolvedValue(0) },
      arenaSubmission: { count: vi.fn().mockResolvedValue(0) },
      learningFact: { findMany: vi.fn().mockResolvedValue([]) },
      learnerFactTransition: { findMany: vi.fn().mockResolvedValue([]) },
    };

    const db: any = {
      $transaction: vi.fn((fn: (client: any) => unknown) => fn(tx)),
    };

    const service = createTeacherDefaultClassService(db);
    await service.archiveClass('teacher-1', 'class-1');

    expect(classUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'class-1' },
      data: expect.objectContaining({ isActive: false, archivedAt: expect.any(Date) }),
    }));
    expect(windowUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'win-1' },
      data: expect.objectContaining({ status: 'GRADUATED', endedReason: 'class-archived' }),
    }));

    // Delete must reject with 409 class-has-history when enrollment windows exist
    tx.class.findFirst.mockResolvedValueOnce({ id: 'class-1', teacherId: 'teacher-1', isActive: false });
    await expect(service.deleteClass('teacher-1', 'class-1')).rejects.toMatchObject({
      code: 'class-has-history',
    });
  });

  it('rejects historical student windows for new diagnosis generation and resolves active vs historical access', async () => {
    const db: any = {
      class: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'class-a',
          name: 'A班',
          teacherId: 'teacher-a',
          schoolId: 'school-a',
          isActive: true,
        }),
      },
      classEnrollmentWindow: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'win-a',
            classId: 'class-a',
            studentUserId: 'student-1',
            teacherId: 'teacher-a',
            status: 'TRANSFERRED',
            joinedAt: T1,
            leftAt: T2,
            snapshot: null,
            student: { id: 'student-1', name: '张三', email: null, profile: { studentNumber: '20240001' } },
          },
        ]),
      },
      studentProfile: { findFirst: vi.fn() },
    };

    const resolved = await resolveTeacherClassStudentWindow(db, {
      actorId: 'teacher-a',
      actorRole: 'TEACHER',
      classId: 'class-a',
      studentId: 'student-1',
    });
    expect(resolved.ok).toBe(true);
    if (resolved.ok) {
      expect(resolved.accessMode).toBe('HISTORICAL');
    }

    await expect(
      assertTeacherClassScope(db, {
        teacherId: 'teacher-a',
        classId: 'class-a',
        targetStudentId: 'student-1',
        requireActive: true,
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: 'diagnosis-student-window-historical',
    });

    // Cross-teacher access rejected with 403
    const denied = await resolveTeacherClassStudentWindow(db, {
      actorId: 'teacher-b',
      actorRole: 'TEACHER',
      classId: 'class-a',
      studentId: 'student-1',
    });
    expect(denied).toEqual({ ok: false, status: 403, error: '权限不足' });

    // Close active window helper removes StudentProfile.classId
    const closeTx: any = {
      classEnrollmentWindow: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'win-active',
          classId: 'class-a',
          teacherId: 'teacher-a',
          studentUserId: 'student-1',
          joinedAt: T1,
        }),
        update: vi.fn().mockResolvedValue({
          id: 'win-active',
          classId: 'class-a',
          teacherId: 'teacher-a',
          studentUserId: 'student-1',
          joinedAt: T1,
          leftAt: T2,
        }),
      },
      studentProfile: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    await closeClassEnrollmentWindow(closeTx, {
      classId: 'class-a',
      studentUserId: 'student-1',
      status: 'REMOVED',
      endedReason: 'teacher-remove',
      endedById: 'teacher-a',
      now: T2,
    });
    expect(closeTx.studentProfile.updateMany).toHaveBeenCalledWith({
      where: { userId: 'student-1', classId: 'class-a' },
      data: { classId: null, className: null },
    });
    expect(ClassEnrollmentWindowError).toBeDefined();
  });
});
