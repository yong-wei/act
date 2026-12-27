import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  readLearnerState: vi.fn(),
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
    class: {
      findUnique: vi.fn(),
    },
    classEnrollmentWindow: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    studentClassWindowSnapshot: {
      upsert: vi.fn(),
    },
    studentProfile: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    classSession: {
      findMany: vi.fn(),
    },
    learningFact: {
      findMany: vi.fn(),
    },
    learnerFactTransition: {
      findMany: vi.fn(),
    },
    handoutReadingProgress: {
      findMany: vi.fn(),
    },
    stepSubmissionAttempt: {
      findMany: vi.fn(),
    },
    studentModelArtifact: {
      count: vi.fn(),
    },
    comparisonArtifact: {
      count: vi.fn(),
    },
    virtualSimulationReport: {
      count: vi.fn(),
    },
    adaptiveAssessmentAnswer: {
      findMany: vi.fn(),
    },
    wrongAnswerAttribution: {
      findMany: vi.fn(),
    },
    learnerPortraitCurrentState: {
      findUnique: vi.fn(),
    },
    studentStepResponse: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    interactionLog: {
      findMany: vi.fn(),
    },
    learningPath: {
      findMany: vi.fn(),
    },
    knowledgeProgress: {
      findMany: vi.fn(),
    },
    userProgress: {
      findMany: vi.fn(),
    },
    studentRiskFlag: {
      findMany: vi.fn(),
    },
    studentCompetencySnapshot: {
      findMany: vi.fn(),
    },
    assignmentSubmission: {
      findMany: vi.fn(),
    },
    adaptiveAssessmentSession: {
      findMany: vi.fn(),
    },
    simulationRun: {
      count: vi.fn(),
    },
    arenaSubmission: {
      count: vi.fn(),
    },
    diagnosisGenerationJob: {
      findUnique: vi.fn(),
    },
    diagnosisReport: {
      findFirst: vi.fn(),
    },
    teachingResource: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    lessonPlan: {
      create: vi.fn(),
    },
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
  getServerAuthSession: mocks.getServerSession,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/features/personalization/learner-state/public-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/personalization/learner-state/public-api')>();
  return {
    ...actual,
    readLearnerState: mocks.readLearnerState,
  };
});

vi.mock('@/lib/ai/provider-runtime', () => ({
  isConfiguredAIServiceAvailable: vi.fn().mockResolvedValue(false),
  getConfiguredAIModel: vi.fn(),
  getConfiguredAIProviderBinding: vi.fn(),
}));

import {
  listClassWindowRoster,
  openClassEnrollmentWindow,
} from '@/lib/class-enrollment-window';
import {
  isLearningFactInClassWindow,
  studentHasOutOfWindowFactsOrClosedHistory,
} from '@/lib/data-governance/cumulative-portrait-read-model';
import { getTeacherStudentPathsV2 } from '@/features/learning-path-v2/repository';
import { buildGraphCenterCoverageSources } from '@/lib/data-governance/graph-center-sources';
import { buildGraphCenterPayload } from '@/lib/data-governance/graph-center';
import { preflightDiagnosisGeneration } from '@/lib/diagnosis-generation-preflight';
import { POST as createLessonPlan } from '@/app/api/lesson-plans/route';
import { POST as postAiChat } from '@/app/api/ai/chat/route';
import { POST as postCruiseInsight } from '@/app/api/simulation/cruise-summary-insight/route';
import { POST as postCruiseComment } from '@/app/api/simulation/cruise-consistency-comment/route';

const T1 = new Date('2026-09-01T00:00:00.000Z');
const T1_FACT = new Date('2026-09-10T08:00:00.000Z');
const T2 = new Date('2026-10-01T00:00:00.000Z');
const T3 = new Date('2026-10-15T00:00:00.000Z');

describe('Gate 2 Challenger: R2 Teacher Isolation & Time-Window Boundary Probes', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('Probe 1: transfer timestamp boundary (leftAt === next.joinedAt) must partition windows disjointly without double-counting at T2', async () => {
    const updatedClosedWindow: any = {};
    const createdNewWindow: any = {};

    const tx: any = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'student-1',
          schoolId: 'school-a',
          role: 'STUDENT',
          name: '张三',
          loginName: 'just20240001',
          profile: { studentNumber: '20240001' },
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
        update: vi.fn(async ({ data }) => {
          Object.assign(updatedClosedWindow, {
            id: 'win-a',
            classId: 'class-a',
            teacherId: 'teacher-a',
            studentUserId: 'student-1',
            joinedAt: T1,
            ...data,
          });
          return updatedClosedWindow;
        }),
        create: vi.fn(async ({ data }) => {
          Object.assign(createdNewWindow, { id: 'win-b', ...data });
          return createdNewWindow;
        }),
      },
      studentProfile: { upsert: vi.fn().mockResolvedValue({}) },
      classSession: { findMany: vi.fn().mockResolvedValue([]) },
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
      studentClassWindowSnapshot: { upsert: vi.fn().mockResolvedValue({}) },
    };

    await openClassEnrollmentWindow(tx, {
      classData: { id: 'class-b', name: 'B班', teacherId: 'teacher-b', schoolId: 'school-a' },
      studentUserId: 'student-1',
      allowCrossTeacherTransfer: true,
      now: T2,
    });

    const unscopedFactAtTransfer = {
      startedAt: T2,
      sessionId: null,
      contextJson: {},
    };

    const inWindowA = isLearningFactInClassWindow(unscopedFactAtTransfer, {
      classId: 'class-a',
      windowStart: updatedClosedWindow.joinedAt,
      windowEnd: updatedClosedWindow.leftAt,
      classSessionIds: new Set(),
    });
    const inWindowB = isLearningFactInClassWindow(unscopedFactAtTransfer, {
      classId: 'class-b',
      windowStart: createdNewWindow.joinedAt,
      windowEnd: T3,
      classSessionIds: new Set(),
    });

    // Disjoint partition: a single timestamp T2 must NEVER belong to both Teacher A and Teacher B windows
    expect(inWindowA && inWindowB).toBe(false);
  });

  it('Probe 2: studentHasOutOfWindowFactsOrClosedHistory must detect out-of-window facts even when > 250 in-window facts exist', async () => {
    const inWindowFacts = Array.from({ length: 250 }, (_, idx) => ({
      id: `fact-in-${idx}`,
      startedAt: new Date(T2.getTime() + (idx + 1) * 1000),
      sessionId: 'session-b',
      contextJson: { classId: 'class-b' },
    }));
    const preEnrollmentFact = {
      id: 'fact-pre-0',
      startedAt: T1_FACT,
      sessionId: null,
      contextJson: {},
    };
    const allFacts = [...inWindowFacts, preEnrollmentFact];

    const db: any = {
      classEnrollmentWindow: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
      classSession: {
        findMany: vi.fn().mockResolvedValue([{ id: 'session-b' }]),
      },
      learningFact: {
        findMany: vi.fn(async (args: { where?: { startedAt?: { lt?: Date } }; take?: number }) => {
          // If the query specifically filters for out-of-window facts, return the pre-enrollment fact;
          // otherwise simulating DB heap scan returning the first `take` rows misses row 251.
          if (args.where?.startedAt?.lt) {
            return allFacts.filter((f) => f.startedAt < args.where!.startedAt!.lt!);
          }
          return typeof args.take === 'number' ? allFacts.slice(0, args.take) : allFacts;
        }),
        findFirst: vi.fn(async (args: { where?: { startedAt?: { lt?: Date } } }) => {
          if (args.where?.startedAt?.lt) {
            return allFacts.find((f) => f.startedAt < args.where!.startedAt!.lt!) ?? null;
          }
          return allFacts[0] ?? null;
        }),
      },
    };

    const detected = await studentHasOutOfWindowFactsOrClosedHistory(db, {
      studentUserId: 'student-1',
      classId: 'class-b',
      windowStart: T2,
    });

    expect(detected).toBe(true);
  });

  it('Probe 3: learning-path-v2 getTeacherStudentPathsV2 must NOT leak Teacher A signals into Teacher B ACTIVE window', async () => {
    mocks.prisma.class.findUnique.mockResolvedValue({
      id: 'class-b',
      name: 'B班',
      teacherId: 'teacher-b',
      schoolId: 'school-a',
      isActive: true,
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-b',
        classId: 'class-b',
        studentUserId: 'student-1',
        teacherId: 'teacher-b',
        schoolId: 'school-a',
        status: 'ACTIVE',
        joinedAt: T2,
        leftAt: null,
        snapshot: null,
        student: {
          id: 'student-1',
          name: '张三',
          email: null,
          loginName: 'just20240001',
          profile: { studentNumber: '20240001' },
        },
      },
    ]);
    mocks.prisma.learningPath.findMany.mockResolvedValue([]);

    // Evidence recorded in Teacher A's prior window [T1, T2], zero evidence in Teacher B's [T2, now]
    mocks.prisma.handoutReadingProgress.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.lastReadAt?.gte || args?.where?.updatedAt?.gte) return [];
      return [
        {
          lessonId: 'unit-1-1',
          readSectionAnchors: ['sec-1', 'sec-2'],
          completedBlockIds: ['section-complete:sec-1', 'section-complete:sec-2'],
          activeReadSeconds: 120,
          completionPercent: 100,
          labInteractCount: 3,
          quickCheckCompletedCount: 2,
          quickCheckCorrectCount: 2,
        },
      ];
    });
    mocks.prisma.stepSubmissionAttempt.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.createdAt?.gte) return [];
      return [{ experimentKey: 'destroyer', stepKey: 'step-01', status: 'scored' }];
    });
    mocks.prisma.studentModelArtifact.count.mockImplementation(async (args?: any) => (args?.where?.createdAt?.gte ? 0 : 2));
    mocks.prisma.comparisonArtifact.count.mockImplementation(async (args?: any) => (args?.where?.createdAt?.gte ? 0 : 1));
    mocks.prisma.virtualSimulationReport.count.mockImplementation(async (args?: any) => (args?.where?.createdAt?.gte ? 0 : 1));
    mocks.prisma.adaptiveAssessmentAnswer.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.answeredAt?.gte) return [];
      return [
        { isCorrect: true, questionRef: { knowledgeTags: ['pid'], domains: ['control'] } },
        { isCorrect: false, questionRef: { knowledgeTags: ['pid'], domains: ['control'] } },
      ];
    });
    mocks.prisma.wrongAnswerAttribution.findMany.mockResolvedValue([]);
    mocks.prisma.learnerPortraitCurrentState.findUnique.mockResolvedValue({
      stateVersion: { stateKind: 'SNAPSHOT', confidence: 0.9 },
    });
    mocks.prisma.studentStepResponse.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.submittedAt?.gte || args?.where?.session?.classId) return [];
      return [{ lessonKey: 'unit-1-1' }];
    });
    mocks.prisma.interactionLog.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.createdAt?.gte) return [];
      return [{ lessonKey: 'unit-1-1', resourceKey: 'res-a' }];
    });
    mocks.prisma.learningFact.findMany.mockImplementation(async (args?: any) => {
      if (args?.where?.startedAt?.gte) return [];
      return [{ lessonId: 'unit-1-1', factType: 'question' }];
    });

    const result = await getTeacherStudentPathsV2({
      actorId: 'teacher-b',
      actorRole: 'TEACHER',
      classId: 'class-b',
      studentId: 'student-1',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.signals.totalEvidenceCount).toBe(0);
      expect(result.signals.coldStartStage).toBe('cold');
    }
  });

  it('Probe 4: kaq-evidence-trace must NOT leak Teacher A pre-transfer mastery into Teacher B learnerOverlay or classOverlay', async () => {
    process.env.ADAPTIVE_LEARNER_STATE_SERVICE_ENABLED = 'true';

    mocks.prisma.teachingResource.findMany.mockResolvedValue([]);
    mocks.prisma.class.findUnique.mockResolvedValue({
      id: 'class-b',
      name: 'B班',
      teacherId: 'teacher-b',
      schoolId: 'school-a',
      isActive: true,
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-b',
        classId: 'class-b',
        studentUserId: 'student-1',
        teacherId: 'teacher-b',
        schoolId: 'school-a',
        status: 'ACTIVE',
        joinedAt: T2,
        leftAt: null,
        snapshot: null,
        student: {
          id: 'student-1',
          name: '张三',
          email: null,
          loginName: 'just20240001',
          profile: { studentNumber: '20240001', techScore: 80, ethicsScore: 100 },
        },
      },
    ]);
    mocks.prisma.classEnrollmentWindow.findFirst.mockResolvedValue({ id: 'win-a' });
    mocks.prisma.classSession.findMany.mockResolvedValue([{ id: 'session-b' }]);
    mocks.prisma.learningFact.findMany.mockResolvedValue([]);
    mocks.prisma.learnerFactTransition.findMany.mockResolvedValue([]);

    // Global AdaptiveLearnerState still carries Teacher A's pre-transfer masteryTraceability and knowledgeMastery
    mocks.readLearnerState.mockResolvedValue({
      userId: 'student-1',
      payloadVersion: 'adaptive-learner-state.v1',
      generatedAt: T3.toISOString(),
      authority: 'server-owned',
      roleScope: {
        role: 'teacher',
        classId: 'class-b',
        privacyScopes: ['student-visible', 'teacher-scoped'],
      },
      primaryPortrait: null,
      primaryPortraitState: 'SNAPSHOT',
      primaryPortraitAvailability: 'available',
      primaryCompetencies: { authority: 'legacy-compatibility-only', source: 'portrait-v2-derived', vector: {} },
      secondaryDimensions: {},
      knowledgeMastery: {
        tags: {
          'kn:autocontrol:controller-correction': {
            posteriorMastery: 0.91,
            confidence: 0.88,
            evidenceCount: 5,
            lastUpdatedAt: T1_FACT.toISOString(),
            supportingEvidenceRefs: [
              {
                sourceType: 'learning-fact',
                sourceId: 'teacher-a-fact-1',
                evidenceAt: T1_FACT.toISOString(),
                confidence: 0.9,
                privacyLevel: 'student-visible',
              },
            ],
            limitations: [],
          },
        },
      },
      masteryTraceability: {
        knowledgeTargets: {
          'kn:autocontrol:controller-correction': {
            masteryLevel: 0.91,
            confidence: 0.88,
            supportingEvidenceRefs: [
              {
                sourceType: 'learning-fact',
                sourceId: 'teacher-a-fact-1',
                evidenceAt: T1_FACT.toISOString(),
                confidence: 0.9,
                privacyLevel: 'student-visible',
              },
            ],
            freshness: 'fresh',
            limitations: [],
          },
        },
        capabilityTargets: {},
      },
      pathContext: {
        activePathCount: 0,
        bookmarkedPathCount: 0,
        recentPathIds: [],
        activeControlCorrectionPath: {
          state: 'none',
          pathId: null,
          status: null,
          currentNodeId: null,
          terminalValidationState: null,
          lowConfidenceMarkers: [],
        },
        statusMarkers: ['missing'],
      },
      risks: { activeFlags: [] },
    });

    const sources = await buildGraphCenterCoverageSources({
      viewerRole: 'TEACHER',
      viewerUserId: 'teacher-b',
      requestedLearnerId: 'student-1',
      requestedClassId: 'class-b',
      windowRange: { start: T2, end: T3, accessMode: 'ACTIVE' },
    });

    const payload = buildGraphCenterPayload({
      selectedNodeId: 'kn:autocontrol:controller-correction',
      viewerRole: 'TEACHER',
      ...sources,
    });

    const item = payload.learnerOverlay.items['kn:autocontrol:controller-correction'];
    expect(item?.evidenceCount ?? 0).toBe(0);
    expect(item?.score).toBeNull();
    expect(item?.evidenceRefs ?? []).toEqual([]);

    // Also probe class-level trace (no requestedLearnerId): classOverlay must NOT carry pre-transfer mastery
    const classSources = await buildGraphCenterCoverageSources({
      viewerRole: 'TEACHER',
      viewerUserId: 'teacher-b',
      requestedClassId: 'class-b',
    });
    expect(
      Object.keys(classSources.classOverlay?.learnerStates[0]?.knowledgeMastery?.tags ?? {}),
    ).toEqual([]);
    const classPayload = buildGraphCenterPayload({
      selectedNodeId: 'kn:autocontrol:controller-correction',
      viewerRole: 'TEACHER',
      ...classSources,
    });
    const classItem = classPayload.classOverlay.items['kn:autocontrol:controller-correction'];
    expect(classItem?.includedPopulation ?? 0).toBe(0);
  });

  it('Probe 5: preflightDiagnosisGeneration must exclude pre-transfer StudentRiskFlag, KnowledgeProgress, and StudentCompetencySnapshot (< joinedAt)', async () => {
    mocks.prisma.class.findUnique.mockResolvedValue({
      id: 'class-b',
      teacherId: 'teacher-b',
      isActive: true,
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-b',
        classId: 'class-b',
        studentUserId: 'student-1',
        status: 'ACTIVE',
        joinedAt: T2,
        leftAt: null,
      },
    ]);
    mocks.prisma.diagnosisGenerationJob.findUnique.mockResolvedValue(null);
    mocks.prisma.diagnosisReport.findFirst.mockResolvedValue(null);
    mocks.prisma.studentProfile.findMany.mockResolvedValue([{ userId: 'student-1' }]);

    // Pre-transfer evidence from Teacher A's window [T1, T2] (observed at T1_FACT < T2)
    mocks.prisma.studentRiskFlag.findMany.mockImplementation(async (args: any) => {
      if (args?.where?.evidenceObservedAt?.gte) return [];
      return [
        {
          id: 'rf-teacher-a',
          userId: 'student-1',
          flagType: 'constraint',
          severity: 'high',
          description: '教师A班级风险',
          evidenceJson: {},
          triggeredAt: T1_FACT,
          evidenceObservedAt: T1_FACT,
        },
      ];
    });
    mocks.prisma.knowledgeProgress.findMany.mockImplementation(async (args: any) => {
      if (args?.where?.lastVisited?.gte) return [];
      return [
        {
          id: 'kp-teacher-a',
          userId: 'student-1',
          nodeId: 'node-1',
          status: 'COMPLETED',
          progress: 100,
          timeSpent: 300,
          lastVisited: T1_FACT,
        },
      ];
    });
    mocks.prisma.studentCompetencySnapshot.findMany.mockImplementation(async (args: any) => {
      if (args?.where?.snapshotAt?.gte) return [];
      return [
        {
          id: 'snap-teacher-a',
          userId: 'student-1',
          snapshotAt: T1_FACT,
          competencyVector: { computation: 85 },
          calculationVersion: 'v1',
        },
      ];
    });
    mocks.prisma.assignmentSubmission.findMany.mockResolvedValue([]);
    mocks.prisma.adaptiveAssessmentSession.findMany.mockResolvedValue([]);

    const preflight = await preflightDiagnosisGeneration(mocks.prisma as never, {
      teacherId: 'teacher-b',
      classId: 'class-b',
      now: T3,
    });

    expect(preflight.status).toBe('UNAVAILABLE');
    expect(preflight.categories.risk.currentCount).toBe(0);
    expect(preflight.categories.learningBehavior.currentCount).toBe(0);
  });

  it('Probe 6: listClassWindowRoster must return frozen techScore/ethicsScore for HISTORICAL windows immune to post-transfer edits', async () => {
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-a',
        classId: 'class-a',
        studentUserId: 'student-1',
        teacherId: 'teacher-a',
        status: 'TRANSFERRED',
        joinedAt: T1,
        leftAt: T2,
        snapshot: {
          id: 'snap-a',
          enrollmentWindowId: 'win-a',
          classId: 'class-a',
          teacherId: 'teacher-a',
          studentUserId: 'student-1',
          windowStart: T1,
          windowEnd: T2,
          snapshotVersion: 'window-snapshot.v1',
          overallScore: 72,
          overallLevel: '达标',
          dimensionScores: {},
          evidenceSummary: {},
          riskSummary: [],
          trendDirection: 'stable',
          studentSnapshotMeta: {
            name: '张三',
            studentNumber: '20240001',
            loginName: 'just20240001',
            techScore: 72,
            ethicsScore: 95,
            knowledgeProgressSnapshot: [],
            missionProgressSnapshot: [],
            riskFlagsSnapshot: [],
          },
          inputDigest: 'digest',
          frozenAt: T2,
        },
        student: {
          id: 'student-1',
          name: '张三',
          email: null,
          profile: {
            studentNumber: '20240001',
            // Mutated after student transferred to Teacher B
            techScore: 99,
            ethicsScore: 55,
          },
        },
      },
    ]);

    const roster = await listClassWindowRoster(mocks.prisma, 'class-a', { includeHistorical: true });

    expect(roster).toHaveLength(1);
    expect(roster[0]!.techScore).toBe(72);
    expect(roster[0]!.ethicsScore).toBe(95);
  });

  it('Probe 7: POST /api/lesson-plans must reject attaching another teacher private teacherOnly=true TeachingResource', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-b', role: 'TEACHER' },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({ id: 'teacher-b', role: 'TEACHER' });
    mocks.prisma.teachingResource.findMany.mockResolvedValue([
      { id: 'res-private-a', teacherOnly: true, authorId: 'teacher-a' },
    ]);
    mocks.prisma.teachingResource.findUnique.mockResolvedValue({
      id: 'res-private-a',
      teacherOnly: true,
      authorId: 'teacher-a',
    });
    mocks.prisma.lessonPlan.create.mockResolvedValue({ id: 'plan-b', authorId: 'teacher-b' });

    const res = await createLessonPlan(
      new Request('http://localhost/api/lesson-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '跨教师窃取资源测试教案',
          items: [
            {
              itemType: 'RESOURCE',
              resourceId: 'res-private-a',
              stage: 'BRIDGE_IN',
              order: 1,
              duration: 10,
            },
          ],
        }),
      }),
    );

    expect([403, 404]).toContain(res.status);
    expect(mocks.prisma.lessonPlan.create).not.toHaveBeenCalled();
  });

  it('Probe 8: ai/chat enforces auth before JSON parsing & blocks prod anon; cruise-* endpoints reject invalid payloads with 400', async () => {
    // 1) ai/chat unauthenticated malformed JSON returns 401 (not 500)
    mocks.getServerSession.mockResolvedValue(null);
    const unauthMalformed = await postAiChat(
      new Request('http://localhost/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      }),
    );
    expect(unauthMalformed.status).toBe(401);

    // 2) ai/chat in production blocks interactive anonymous even if ACT_DEV_ALLOW_ANON_AI=1
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.ACT_DEV_ALLOW_ANON_AI = '1';
    const prodAnon = await postAiChat(
      new Request('http://localhost/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'hi' }],
          lessonContext: { stage: 'interactive' },
        }),
      }),
    );
    expect(prodAnon.status).toBe(401);

    // 3) ai/chat authenticated malformed JSON returns 400
    mocks.getServerSession.mockResolvedValue({ user: { id: 'stu-probe-8', role: 'STUDENT' } });
    const authMalformed = await postAiChat(
      new Request('http://localhost/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      }),
    );
    expect(authMalformed.status).toBe(400);

    // 4) cruise-summary-insight rejects incomplete teacher payload with 400 (not 200 fallback)
    const badInsight = await postCruiseInsight(
      new Request('http://localhost/api/simulation/cruise-summary-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'teacher' }),
      }),
    );
    expect(badInsight.status).toBe(400);

    // 5) cruise-consistency-comment rejects empty/invalid payload with 400 (not 200 fallback)
    const badComment = await postCruiseComment(
      new Request('http://localhost/api/simulation/cruise-consistency-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    expect(badComment.status).toBe(400);
  });
});
