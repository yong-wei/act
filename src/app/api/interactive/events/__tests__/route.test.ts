import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  prisma: {
    class: {
      findMany: vi.fn(),
    },
    classSession: {
      findMany: vi.fn(),
    },
    studentProfile: {
      findMany: vi.fn(),
    },
    interactionLog: {
      findMany: vi.fn(),
      createManyAndReturn: vi.fn(),
      groupBy: vi.fn(),
    },
    studentStepResponse: {
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    simulationRun: {
      findFirst: vi.fn(),
    },
    learningFact: {
      createMany: vi.fn(),
    },
    learningPath: {
      findFirst: vi.fn(),
    },
    teachingResource: {
      findFirst: vi.fn(),
    },
  },
  // 分类提交共享写入器在路由测试中打桩；写入器本体由专属单测与真 PG 集成测试覆盖
  submissionEvidenceRuntime: {
    acceptClassifiedSubmission: vi.fn(),
  },
  eventRateLimiter: {
    check: vi.fn(),
  },
  routeEvent: vi.fn(),
  persistCoreLearningFact: vi.fn(),
  ingestLearningFact: vi.fn(),
  generateSessionSummaryReports: vi.fn(),
  enqueueSessionSummaryReportRefresh: vi.fn(),
  resolveTrustedControlWorkbenchContext: vi.fn(),
  persistedControlWorkbenchRunMatchesContext: vi.fn(),
  requestRealtimeSimulationTaskReconciliation: vi.fn(),
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/features/classroom/session/adapters/submission-evidence-commands', () => ({
  createPrismaSubmissionEvidenceRuntime: () => mocks.submissionEvidenceRuntime,
}));

vi.mock('@/lib/rate-limiter', () => ({
  eventRateLimiter: mocks.eventRateLimiter,
}));

vi.mock('@/lib/data-governance/event-buffer', () => ({
  routeEvent: mocks.routeEvent,
}));

vi.mock('@/lib/data-governance/learning-fact-materialization', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/data-governance/learning-fact-materialization')>();
  return {
    ...actual,
    persistCoreLearningFact: mocks.persistCoreLearningFact,
  };
});

vi.mock('@/features/learning-record/ingestion/public-api', () => ({
  ingestLearningFact: mocks.ingestLearningFact,
  currentCaptureRevision: () => 'test-capture-revision',
}));

vi.mock('@/lib/data-governance/session-reports', () => ({
  generateSessionSummaryReports: mocks.generateSessionSummaryReports,
}));

vi.mock('@/lib/data-governance/session-finalization-snapshots', () => ({
  enqueueSessionSummaryReportRefresh: mocks.enqueueSessionSummaryReportRefresh,
}));

vi.mock('@/lib/data-governance/control-workbench-run-context', () => ({
  resolveTrustedControlWorkbenchContext: mocks.resolveTrustedControlWorkbenchContext,
  persistedControlWorkbenchRunMatchesContext: mocks.persistedControlWorkbenchRunMatchesContext,
}));

vi.mock('@/lib/data-governance/simulation-task-reconciliation', () => ({
  requestRealtimeSimulationTaskReconciliation: mocks.requestRealtimeSimulationTaskReconciliation,
}));

vi.mock('@/lib/nextjs-dynamic-error', () => ({
  rethrowIfNextDynamicError: vi.fn(),
}));

import { GET, POST } from '../route';

function createPostRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/interactive/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/interactive/events', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT' },
    });
    mocks.eventRateLimiter.check.mockReturnValue({ allowed: true });
    mocks.prisma.classSession.findMany.mockResolvedValue([
      {
        id: 'cmoxloe52000uq5bcojma7r78',
        status: 'FINISHED',
        endTime: new Date('2026-05-09T02:04:23.000Z'),
      },
    ]);
    mocks.prisma.interactionLog.findMany.mockResolvedValue([
      { clientEventId: 'client-existing' },
    ]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-review', clientEventId: 'client-review', eventData: { clientEventId: 'client-review' } },
      { id: 'log-invalid', clientEventId: 'client-invalid-session', eventData: { clientEventId: 'client-invalid-session' } },
    ]);
    mocks.prisma.studentStepResponse.createMany.mockResolvedValue({ count: 0 });
    mocks.prisma.studentStepResponse.findMany.mockResolvedValue([]);
    // DUPLICATE 回执重放按回执 ID 读取持久化证据行
    mocks.prisma.studentStepResponse.findUnique.mockResolvedValue({
      userId: 'student-1',
      sessionId: 'cmoxloe52000uq5bcojma7r78',
      clientEventId: 'client-existing-duplicate',
      sourceLogId: 'source-existing-duplicate',
      submittedAt: new Date('2026-05-12T01:46:42.900Z'),
      responseData: { eventType: 'lesson_submit', score: 100 },
      evidenceStatus: 'ACCEPTED',
    });
    mocks.prisma.simulationRun.findFirst.mockResolvedValue(null);
    mocks.prisma.learningPath.findFirst.mockResolvedValue(null);
    mocks.prisma.teachingResource.findFirst.mockResolvedValue(null);
    mocks.prisma.learningFact.createMany.mockResolvedValue({ count: 1 });
    mocks.requestRealtimeSimulationTaskReconciliation.mockResolvedValue(1);
    mocks.routeEvent.mockResolvedValue({ destination: 'postgresql' });
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 0, actionType: 'page_view' });
    mocks.ingestLearningFact.mockResolvedValue({ factsCreated: 1, status: 'applied' });
    mocks.generateSessionSummaryReports.mockResolvedValue({
      classReports: 1,
      studentReports: 1,
      skipped: false,
    });
    mocks.enqueueSessionSummaryReportRefresh.mockResolvedValue({
      reportRefreshJobs: 1,
      skipped: false,
    });
    mocks.resolveTrustedControlWorkbenchContext.mockResolvedValue({
      sessionId: 'cmoxloe52000uq5bcojma7r78',
      classId: 'class-1',
      lessonPlanId: 'plan-1',
      manifestHash: 'manifest-hash-1',
      lessonId: '4-2',
      stepId: 'step-04',
      moduleId: 'frequency-workbench',
      capabilityId: 'control-frequency-reading-workbench',
      registryId: 'classroom-objective',
    });
    mocks.persistedControlWorkbenchRunMatchesContext.mockReturnValue(true);
    // 默认回执：ACTIVE 会话接受，单调序列 1；血缘回执绑定 clientEventId
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockImplementation(
      async (input: {
        userId: string;
        submissionIdentity: string;
        identityVersion: string;
        sourceEvent: { clientEventId: string | null; sessionId: string };
      }) => ({
        status: 'ACCEPTED' as const,
        evidenceStatus: 'ACCEPTED',
        evidenceId: `evidence-${input.sourceEvent.clientEventId ?? 'unknown'}`,
        sourceLogId: `source-${input.sourceEvent.clientEventId ?? 'unknown'}`,
        submissionIdentity: input.submissionIdentity,
        identityVersion: input.identityVersion,
        submissionSequence: 1n,
        sessionStatus: 'ACTIVE',
      }),
    );
  });

  it('rejects unauthenticated writes and never touches persistence (Issue #1913)', async () => {
    mocks.getServerSession.mockResolvedValue(null);

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-guest',
        type: 'view',
        timestamp: Date.parse('2026-09-03T04:00:00.000Z'),
        resourceKey: 'standalone-resource',
        data: {},
      }],
    }));

    expect(response.status).toBe(401);
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
  });

  it('attributes persisted ownership to the authenticated session, ignoring client identity fields (Issue #1913)', async () => {
    const response = await POST(createPostRequest({
      events: [{
        id: 'client-spoofed-identity',
        type: 'view',
        timestamp: Date.parse('2026-09-03T04:00:00.000Z'),
        resourceKey: 'standalone-resource',
        userId: 'someone-else',
        data: {},
      }],
    }));

    expect(response.status).toBe(200);
    const createArg = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0];
    expect(createArg.data).toHaveLength(1);
    expect(createArg.data[0].userId).toBe('student-1');
    expect(createArg.data[0].eventData.userId).toBeUndefined();
  });

  it('deduplicates client events and removes invalid session ids before writing logs', async () => {
    const response = await POST(createPostRequest({
        events: [
          {
            id: 'client-existing',
            type: 'view',
            timestamp: Date.parse('2026-05-09T02:30:00.000Z'),
            resourceKey: 'unit-4-3',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            data: { originPath: '/interactive-learning/courses/unit-4-3-initial-scheme-practice-first-validation/student/cmoxloe52000uq5bcojma7r78' },
          },
          {
            id: 'client-review',
            type: 'view',
            timestamp: Date.parse('2026-05-09T02:30:00.000Z'),
            resourceKey: 'unit-4-3',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            data: { originPath: '/interactive-learning/courses/unit-4-3-initial-scheme-practice-first-validation/student/cmoxloe52000uq5bcojma7r78' },
          },
          {
            id: 'client-review',
            type: 'view',
            timestamp: Date.parse('2026-05-09T02:31:00.000Z'),
            resourceKey: 'unit-4-3',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            data: {},
          },
          {
            id: 'client-invalid-session',
            type: 'view',
            timestamp: Date.parse('2026-05-09T02:30:00.000Z'),
            resourceKey: 'unit-4-3',
            sessionId: 'cmoxloe52000uq5bcojma7r78.',
            data: {},
          },
        ],
      }));

    const payload = await response.json();
    const createArg = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0];

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      count: 2,
      duplicates: 2,
    });
    expect(createArg.data).toHaveLength(2);
    expect(createArg.data[0]).toMatchObject({
      clientEventId: 'client-review',
      sessionId: 'cmoxloe52000uq5bcojma7r78',
      learningContext: 'classroom_review',
    });
    expect(createArg.data[0].eventData).toMatchObject({
      afterSessionEnd: true,
      learningContext: 'classroom_review',
    });
    expect(createArg.data[1]).toMatchObject({
      clientEventId: 'client-invalid-session',
      sessionId: null,
      learningContext: 'standalone_resource',
      invalidContextReason: 'invalid_session_id_format',
    });
    expect(mocks.routeEvent).toHaveBeenCalledTimes(2);
    expect(mocks.generateSessionSummaryReports).not.toHaveBeenCalled();
  });

  it('downgrades class-bound events when the student does not belong to the session class', async () => {
    mocks.prisma.classSession.findMany.mockResolvedValue([
      {
        id: 'cmoxloe52000uq5bcojma7r78',
        status: 'ACTIVE',
        endTime: null,
        classId: 'class-2',
        teacherId: 'teacher-1',
      },
    ]);
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-forbidden', clientEventId: 'client-forbidden-session', eventData: { clientEventId: 'client-forbidden-session' } },
    ]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-forbidden-session',
          type: 'view',
          timestamp: Date.parse('2026-05-09T02:30:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          data: { sessionId: 'cmoxloe52000uq5bcojma7r78' },
        },
      ],
    }));
    const createArg = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0];

    expect(response.status).toBe(200);
    expect(createArg.data).toEqual([
      expect.objectContaining({
        clientEventId: 'client-forbidden-session',
        sessionId: null,
        learningContext: 'standalone_resource',
        invalidContextReason: 'forbidden_session',
      }),
    ]);
    expect(createArg.data[0].eventData).toMatchObject({
      invalidContextReason: 'forbidden_session',
    });
    expect(createArg.data[0].eventData).not.toHaveProperty('sessionId');
    expect(mocks.routeEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: null,
        payload: expect.not.objectContaining({
          sessionId: 'cmoxloe52000uq5bcojma7r78',
        }),
      }),
    );
  });

  it('refreshes the session report after a session_finalize event is persisted', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-finalize', clientEventId: 'client-finalize', eventData: { clientEventId: 'client-finalize' } },
    ]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'session_finalize' });

    const response = await POST(createPostRequest({
        events: [
          {
            id: 'client-finalize',
            type: 'complete',
            timestamp: Date.parse('2026-05-09T02:04:24.000Z'),
            resourceKey: 'unit-4-3',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            data: { eventType: 'session_finalize' },
          },
        ],
      }));

    expect(response.status).toBe(200);
    expect(mocks.generateSessionSummaryReports).toHaveBeenCalledWith(
      mocks.prisma,
      'cmoxloe52000uq5bcojma7r78',
    );
    expect(mocks.enqueueSessionSummaryReportRefresh).toHaveBeenCalledWith('cmoxloe52000uq5bcojma7r78');
  });

  it('persists immutable student step responses for lesson submissions through the shared evidence writer', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });

    const response = await POST(createPostRequest({
        events: [
          {
            id: 'client-submit',
            type: 'submit',
            timestamp: Date.parse('2026-05-12T01:46:42.900Z'),
            resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
            lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            stepId: 'step-08',
            attemptKey: 'step-08:response:1778550421493',
            data: {
              eventType: 'lesson_submit',
              score: 100,
              answerDigest: { 'weight-preference': 'C' },
              questionSummaries: [
                {
                  questionId: 'weight-preference',
                  prompt: '若更担心动作代价继续抬高，更应优先保留哪一组偏好？',
                  studentAnswer: 'C',
                  referenceAnswer: 'C',
                  isCorrect: true,
                },
              ],
            },
          },
        ],
      }));

    expect(response.status).toBe(200);
    // 分类提交不再走批量 createManyAndReturn / createMany，而走会话事务写入器
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(1);
    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    expect(writerInput).toMatchObject({
      userId: 'student-1',
      identityVersion: 'classroom-submission-identity-v1',
      sourceEvent: {
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
        stepId: 'step-08',
        eventType: 'submit',
        clientEventId: 'client-submit',
      },
      response: {
        stepId: 'step-08',
        attemptKey: 'step-08:response:1778550421493',
        clientEventId: 'client-submit',
      },
    });
    expect(writerInput.submissionIdentity).toBeTruthy();
    expect(writerInput.response.buildResponseData('source-client-submit')).toMatchObject({
      eventType: 'lesson_submit',
      answerDigest: { 'weight-preference': 'C' },
    });
    // 事实物化经 #1583 统一摄取，血缘使用写入器回执的持久化 sourceLogId
    expect(mocks.ingestLearningFact).toHaveBeenCalledWith(
      expect.objectContaining({
        event: expect.objectContaining({
          payload: expect.objectContaining({
            sourceLogId: 'source-client-submit',
          }),
        }),
      }),
    );
  });

  it('surfaces Learning Record ingest failures as dropped routing instead of a silent PostgreSQL success', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.ingestLearningFact.mockResolvedValue({
      factsCreated: 0,
      status: 'terminal_failed',
      failure: { code: 'missing-canonical-identity' },
      adapter: { status: 'rejected', reason: 'missing-canonical-identity' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-submit-failed-ingest',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:42.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          attemptKey: 'step-08:response:1778550421493',
          data: {
            eventType: 'lesson_submit',
            score: 100,
            answerDigest: { 'weight-preference': 'C' },
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.degraded).toBeGreaterThan(0);
    expect(body.routing).toMatchObject({ dropped: 1 });
    expect(body.routing.postgresql).toBeUndefined();
    expect(body.routingFailures).toEqual([
      expect.objectContaining({
        reason: 'missing-canonical-identity',
        clientEventId: 'client-submit-failed-ingest',
      }),
    ]);
  });

  it('deduplicates repeated classroom submissions through the shared evidence writer receipts', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });
    // 同批次同身份：首件 ACCEPTED，重件由写入器回执判 DUPLICATE
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission
      .mockImplementationOnce(async (input: {
        userId: string;
        submissionIdentity: string;
        identityVersion: string;
        sourceEvent: { clientEventId: string | null; sessionId: string };
      }) => ({
        status: 'ACCEPTED' as const,
        evidenceStatus: 'ACCEPTED',
        evidenceId: 'evidence-a',
        sourceLogId: 'source-client-submit-a',
        submissionIdentity: input.submissionIdentity,
        identityVersion: input.identityVersion,
        submissionSequence: 1n,
        sessionStatus: 'ACTIVE',
      }))
      .mockImplementationOnce(async (input: {
        userId: string;
        submissionIdentity: string;
        identityVersion: string;
        sourceEvent: { clientEventId: string | null; sessionId: string };
      }) => ({
        status: 'DUPLICATE' as const,
        evidenceStatus: 'ACCEPTED',
        evidenceId: 'evidence-a',
        sourceLogId: 'source-client-submit-a',
        submissionIdentity: input.submissionIdentity,
        identityVersion: input.identityVersion,
        submissionSequence: 1n,
        sessionStatus: 'ACTIVE',
      }));

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-submit-a',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:42.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          attemptKey: 'step-08:response:1778550421493',
          data: {
            eventType: 'lesson_submit',
            cardId: 'weight-preference',
            score: 100,
          },
        },
        {
          id: 'client-submit-b',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:43.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          attemptKey: 'step-08:response:1778550421493',
          data: {
            eventType: 'lesson_submit',
            cardId: 'weight-preference',
            score: 100,
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      count: 2,
      duplicates: 1,
      submissionDuplicates: 1,
    });
    // 同身份证据只写一行；重件仅返回原回执并重放持久化证据
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(2);
    // #1583 统一摄取：lesson_submit 属 core 事件走 ingestLearningFact，不经 routeEvent
    expect(mocks.routeEvent).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).toHaveBeenCalledTimes(2);
    expect(mocks.persistCoreLearningFact).not.toHaveBeenCalled();
  });

  it('returns the durable receipt when the same submission identity already exists', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockResolvedValue({
      status: 'DUPLICATE',
      evidenceStatus: 'ACCEPTED',
      evidenceId: 'evidence-existing',
      sourceLogId: 'source-existing',
      submissionIdentity: 'identity',
      identityVersion: 'classroom-submission-identity-v1',
      submissionSequence: 1n,
      sessionStatus: 'ACTIVE',
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-submit-later',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:44.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          attemptKey: 'step-08:response:1778550421493',
          data: {
            eventType: 'lesson_submit',
            cardId: 'weight-preference',
            score: 100,
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      duplicates: 1,
      submissionDuplicates: 1,
      acceptedSubmissions: 0,
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(1);
    expect(mocks.routeEvent).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).toHaveBeenCalledTimes(1);
    expect(mocks.persistCoreLearningFact).not.toHaveBeenCalled();
  });

  it('degrades identity-less submissions instead of persisting evidence that bypasses the closure boundary', async () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);

    const response = await POST(createPostRequest({
      events: [
        {
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:44.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          data: {
            eventType: 'lesson_submit',
            score: 100,
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      count: 0,
      degraded: 1,
      acceptedSubmissions: 0,
    });
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();

    consoleWarn.mockRestore();
  });

  it('skips new classroom evidence when the same session step and attempt identity already exists', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockResolvedValue({
      status: 'DUPLICATE',
      evidenceStatus: 'ACCEPTED',
      evidenceId: 'evidence-existing',
      sourceLogId: 'source-existing',
      submissionIdentity: 'identity',
      identityVersion: 'classroom-submission-identity-v1',
      submissionSequence: 1n,
      sessionStatus: 'ACTIVE',
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-submit-later',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:46:44.900Z'),
          resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
          lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          attemptKey: 'step-08:response:1778550421493',
          data: {
            eventType: 'lesson_submit',
            cardId: 'weight-preference',
            score: 100,
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      count: 1,
      duplicates: 1,
      submissionDuplicates: 1,
      acceptedSubmissions: 0,
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(1);
    expect(mocks.routeEvent).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).toHaveBeenCalledTimes(1);
    expect(mocks.persistCoreLearningFact).not.toHaveBeenCalled();
  });

  it('rejects the batch atomically when the shared evidence writer fails, without partial evidence', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockRejectedValue(
      new Error('submission transaction failed'),
    );
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });

    const response = await POST(createPostRequest({
        events: [
          {
            id: 'client-submit',
            type: 'submit',
            timestamp: Date.parse('2026-05-12T01:46:42.900Z'),
            resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
            lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            stepId: 'step-08',
            data: {
              eventType: 'lesson_submit',
              answerDigest: { 'weight-preference': 'C' },
            },
          },
        ],
      }));

    // 写入器失败即整体失败：不落证据、不物化事实；客户端重试队列可安全重发（同身份幂等）
    expect(response.status).toBe(500);
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.persistCoreLearningFact).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();

    consoleError.mockRestore();
  });

  it('marks legacy lesson submissions as lower-quality evidence instead of full diagnostics', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-legacy-submit',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:57:42.900Z'),
          resourceKey: 'unit-5-1-linear-backbone-boundaries',
          lessonKey: 'unit-5-1-linear-backbone-boundaries-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-03',
          data: {
            eventType: 'lesson_submit',
            stepId: 'step-03',
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    expect(writerInput.response.buildResponseData('source-legacy')).toMatchObject({
      eventType: 'lesson_submit',
      evidenceQuality: 'legacy-envelope',
      evidenceQualityReason: 'unsupported_legacy_envelope',
      evidenceSourceState: 'legacy-envelope',
    });
    expect(mocks.ingestLearningFact.mock.calls[0][0].event.payload).toMatchObject({
      evidenceQuality: 'legacy-envelope',
    });
  });

  it('preserves v2 evidence quality for immutable student step responses', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-v2-submit',
          type: 'submit',
          timestamp: Date.parse('2026-05-12T01:58:42.900Z'),
          resourceKey: 'unit-5-1-linear-backbone-boundaries',
          lessonKey: 'unit-5-1-linear-backbone-boundaries-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-03',
          data: {
            schemaVersion: 'manifest-submission-v2',
            eventType: 'lesson_submit',
            stepId: 'step-03',
            answers: { boundary: 'A' },
            questionSummaries: [
              {
                questionId: 'boundary',
                studentAnswer: 'A',
                referenceValue: 'A',
                isCorrect: true,
              },
            ],
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    expect(writerInput.response.buildResponseData('source-v2')).toMatchObject({
      schemaVersion: 'manifest-submission-v2',
      evidenceQuality: 'rich',
      evidenceQualityReason: 'scoreable_objective_evidence',
      evidenceSourceState: 'manifest-submission-v2',
      answers: { boundary: 'A' },
    });
  });

  it('persists lesson resubmissions when the client event id is carried in the payload', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_resubmit' });

    const response = await POST(createPostRequest({
        events: [
          {
            type: 'submit',
            timestamp: Date.parse('2026-05-12T01:50:42.900Z'),
            resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
            lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            stepId: 'step-10',
            attemptKey: 'step-10:response:1778550642900',
            data: {
              clientEventId: 'client-resubmit',
              eventType: 'lesson_resubmit',
              answerDigest: { 'constraint-priority': 'B' },
            },
          },
        ],
      }));

    expect(response.status).toBe(200);
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(1);
    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    expect(writerInput).toMatchObject({
      userId: 'student-1',
      sourceEvent: {
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
        stepId: 'step-10',
        eventType: 'submit',
        clientEventId: 'client-resubmit',
      },
      response: {
        stepId: 'step-10',
        attemptKey: 'step-10:response:1778550642900',
        clientEventId: 'client-resubmit',
      },
    });
    expect(writerInput.response.buildResponseData('source-resubmit')).toMatchObject({
      eventType: 'lesson_resubmit',
      answerDigest: { 'constraint-priority': 'B' },
    });
  });

  it('ignores forged client sourceLogId and uses the persisted interaction log id', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.persistCoreLearningFact.mockResolvedValue({ created: 1, actionType: 'lesson_submit' });

    const response = await POST(createPostRequest({
        events: [
          {
            type: 'submit',
            timestamp: Date.parse('2026-05-12T01:54:42.900Z'),
            resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
            lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            stepId: 'step-08',
            data: {
              clientEventId: 'client-forged-source',
              eventType: 'lesson_submit',
              sessionId: 'cmoxloe52000uq5bcojma7r78',
              stepId: 'step-08',
              sourceLogId: 'forged-log-id',
              answerDigest: { 'weight-preference': 'C' },
            },
          },
        ],
      }));

    const learningEvent = mocks.ingestLearningFact.mock.calls[0][0].event;
    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];

    expect(response.status).toBe(200);
    // 客户端伪造的 sourceLogId 不进入源事件载荷，也不进入响应证据
    expect(writerInput.sourceEvent.eventData).toEqual(expect.objectContaining({
      clientEventId: 'client-forged-source',
      eventType: 'lesson_submit',
      dedupeIdentity: 'cmoxloe52000uq5bcojma7r78:lesson_submit:student:step-08:client-forged-source',
    }));
    expect(writerInput.sourceEvent.eventData).not.toHaveProperty('sourceLogId');
    expect(writerInput.response.buildResponseData('source-client-forged-source')).toMatchObject({
      sourceLogId: 'source-client-forged-source',
    });
    // 事实物化使用写入器回执的持久化 sourceLogId
    expect(learningEvent.payload).toMatchObject({
      sourceLogId: 'source-client-forged-source',
    });
    expect(learningEvent.payload.sourceLogId).not.toBe('forged-log-id');
  });

  it('derives actorRole from the authenticated user before persisting interaction events', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);

    const response = await POST(createPostRequest({
        events: [
          {
            id: 'client-forged-role',
            type: 'submit',
            timestamp: Date.parse('2026-05-12T01:54:42.900Z'),
            resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
            lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
            sessionId: 'cmoxloe52000uq5bcojma7r78',
            stepId: 'step-08',
            actorRole: 'teacher',
            data: {
              clientEventId: 'client-forged-role',
              eventType: 'lesson_submit',
              sessionId: 'cmoxloe52000uq5bcojma7r78',
              stepId: 'step-08',
              actorRole: 'teacher',
              answerDigest: { 'weight-preference': 'C' },
            },
          },
        ],
      }));

    const writerInput = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];

    expect(response.status).toBe(200);
    expect(writerInput.sourceEvent.actorRole).toBe('student');
    expect(writerInput.sourceEvent.eventData).toEqual(expect.objectContaining({
      actorRole: 'student',
      dedupeIdentity: 'cmoxloe52000uq5bcojma7r78:lesson_submit:student:step-08:client-forged-role',
    }));
  });

  it('materializes control workbench evidence with trusted source log fields', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-18T01:00:00.000Z'));
    mocks.prisma.learningFact.createMany.mockResolvedValue({ count: 0 });
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    // 该分类提交的持久化血缘由写入器回执提供
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockImplementation(
      async (input: {
        userId: string;
        submissionIdentity: string;
        identityVersion: string;
        sourceEvent: { clientEventId: string | null; sessionId: string };
      }) => ({
        status: 'ACCEPTED' as const,
        evidenceStatus: 'ACCEPTED',
        evidenceId: 'evidence-workbench',
        sourceLogId: 'actual-workbench-log-id',
        submissionIdentity: input.submissionIdentity,
        identityVersion: input.identityVersion,
        submissionSequence: 1n,
        sessionStatus: 'ACTIVE',
      }),
    );
    mocks.prisma.simulationRun.findFirst.mockImplementation(
      async (args: { where?: { id?: string } }) => ({
        id: args.where?.id ?? 'workbench-simulation-run',
        resourceId: 'frequency-workbench',
        taskSpecSnapshot: {
          sceneId: 'frequency-workbench',
          plantRef: 'second-order-plant',
          disturbancePolicy: {
            wave: args.where?.id === 'workbench-simulation-run' ? 1 : 2,
          },
          evaluationSpecRef: { id: 'frequency-workbench-quality-v1' },
        },
        controllerSnapshotRef: 'lead-controller-snapshot',
        summary: {
          qualityTargetMet: args.where?.id !== 'workbench-simulation-run-invalid',
          metrics: {
            settlingTime: 2.5,
            stable: true,
          },
        },
        modelVersion: 'second-order-v1',
        completedAt: new Date('2026-06-18T00:00:00.000Z'),
      }),
    );

    const workbenchDraft = {
      eventType: 'lesson_submit',
      clientEventId: 'client-workbench',
      attemptKey: 'step-04:response:1',
      lessonKey: 'unit-4-2-controller-selection-first-start-v1',
      stepId: 'step-04',
      moduleId: 'frequency-workbench',
      componentKind: 'compute.panel',
      componentId: 'frequency-workbench',
      actorRole: 'student',
      clientEventAt: '2026-06-18T00:00:00.000Z',
      schemaVersion: 'control-workbench-evidence-v1',
      payload: {
        capabilityId: 'control-frequency-reading-workbench',
        visiblePanelIds: ['bode', 'root-locus'],
        parameterSnapshot: { 'gain.k': 1 },
        selectedDesignState: { controller: 'lead', gain: 2 },
        derivedResultRefs: [
          { kind: 'SimulationRun', id: 'workbench-simulation-run' },
          { kind: 'SimulationRun', id: 'workbench-simulation-run-2' },
          { kind: 'SimulationRun', id: 'workbench-simulation-run-invalid' },
        ],
        answerPayload: { responseContractId: 'parameter.set' },
        releaseState: 'released',
        fallbackState: 'supported',
        classification: ['InteractionLog', 'StudentStepResponse'],
        serverRecordedAt: null,
      },
    };

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-workbench',
          type: 'submit',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'unit-4-2-controller-selection-first-start-v1',
          lessonKey: 'unit-4-2-controller-selection-first-start-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-04',
          data: {
            clientEventId: 'client-workbench',
            eventType: 'lesson_submit',
            answerDigest: {
              'parameter.set': JSON.stringify(workbenchDraft),
            },
          },
        },
      ],
    }));

    const writerCall = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    const persistedRowResponseData = writerCall.response.buildResponseData('actual-workbench-log-id') as Record<string, unknown>;
    expect(response.status).toBe(200);
    expect(persistedRowResponseData.controlWorkbenchEvidence).toMatchObject({
      sourceLogId: 'actual-workbench-log-id',
      lessonKey: 'unit-4-2-controller-selection-first-start-v1',
      actorRole: 'student',
      payload: {
        capabilityId: 'control-frequency-reading-workbench',
        serverRecordedAt: '2026-06-18T01:00:00.000Z',
      },
    });
    expect(mocks.prisma.learningFact.createMany).toHaveBeenCalledWith(expect.objectContaining({
      skipDuplicates: true,
      data: [
        expect.objectContaining({
          userId: 'student-1',
          factType: 'simulation_task_evidence',
          moduleId: 'control-workbench:free',
          sourceLogId: 'actual-workbench-log-id',
          competencyContribution: {},
        }),
      ],
    }));
    expect(mocks.prisma.learningFact.createMany).toHaveBeenCalledTimes(2);
    expect(mocks.requestRealtimeSimulationTaskReconciliation).toHaveBeenCalledTimes(1);
    expect(mocks.requestRealtimeSimulationTaskReconciliation).toHaveBeenCalledWith(
      expect.anything(),
      {
        userId: 'student-1',
        reason: 'control-workbench-task-evidence',
      },
    );
    expect(mocks.prisma.learningFact.createMany.mock.calls.map(
      ([call]) => call.data[0].contextJson.simulationTaskEvidence.summary.sourceRef,
    )).toEqual([
      'SimulationRun:workbench-simulation-run',
      'SimulationRun:workbench-simulation-run-2',
    ]);
    expect(mocks.resolveTrustedControlWorkbenchContext).toHaveBeenCalledWith({
      user: { id: 'student-1', role: 'STUDENT' },
      sessionId: 'cmoxloe52000uq5bcojma7r78',
      lessonId: 'unit-4-2-controller-selection-first-start-v1',
      stepId: 'step-04',
      moduleId: 'frequency-workbench',
      capabilityId: 'control-frequency-reading-workbench',
      requireActive: false,
    });
    expect(mocks.persistedControlWorkbenchRunMatchesContext).toHaveBeenCalledTimes(3);
    const writerSourceEventData = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0]
      .sourceEvent.eventData as Record<string, unknown>;
    // #1583 统一摄取：事实物化经 ingestLearningFact，事件对象为其输入的 event
    const routedLearningEvent = mocks.ingestLearningFact.mock.calls[0][0].event;
    const routedDraft = JSON.parse(routedLearningEvent.payload.answerDigest['parameter.set']);
    expect(writerSourceEventData.actorRole).toBe('student');
    expect(routedDraft.actorRole).toBe('student');
    vi.useRealTimers();
  });

  it('does not promote a control workbench submission with a client-invented result reference', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'design-only-workbench',
          type: 'submit',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'unit-4-2-controller-selection-first-start-v1',
          lessonKey: 'unit-4-2-controller-selection-first-start-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-04',
          data: {
            clientEventId: 'design-only-workbench',
            eventType: 'lesson_submit',
            answerDigest: {
              'parameter.set': JSON.stringify({
                eventType: 'lesson_submit',
                clientEventId: 'design-only-workbench',
                attemptKey: 'step-04:response:1',
                lessonKey: 'unit-4-2-controller-selection-first-start-v1',
                stepId: 'step-04',
                moduleId: 'frequency-workbench',
                componentKind: 'compute.panel',
                componentId: 'frequency-workbench',
                actorRole: 'student',
                clientEventAt: '2026-06-18T00:00:00.000Z',
                schemaVersion: 'control-workbench-evidence-v1',
                payload: {
                  capabilityId: 'control-frequency-reading-workbench',
                  visiblePanelIds: ['bode'],
                  parameterSnapshot: { 'gain.k': 1 },
                  selectedDesignState: { controller: 'lead', gain: 2 },
                  derivedResultRefs: [{ kind: 'fake', id: 'fake-result-1' }],
                  answerPayload: null,
                  releaseState: 'released',
                  fallbackState: 'supported',
                  classification: ['InteractionLog', 'StudentStepResponse'],
                  serverRecordedAt: null,
                },
              }),
            },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('materializes a student-owned completed virtual simulation run', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      {
        id: 'simulation-log-1',
        clientEventId: 'client-simulation-finish',
        eventData: { clientEventId: 'client-simulation-finish' },
      },
    ]);
    mocks.prisma.simulationRun.findFirst.mockResolvedValue({
      id: 'canonical-simulation-run-1',
      resourceId: 'sim-pid-v1',
      taskSpecSnapshot: {
        sceneId: 'sim-pid-v1',
        plantRef: 'ship',
        initialConditions: { heading: 0 },
      },
      controllerSnapshotRef: 'controller-snapshot-1',
      summary: {
        metrics: {
          settlingTime: 3.2,
          stable: true,
          rawAnswer: 'must-not-be-copied',
        },
      },
      modelVersion: 'ship-v1',
      completedAt: new Date('2026-06-18T00:00:00.000Z'),
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-simulation-finish',
          type: 'complete',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'sim-pid-v1',
          data: {
            clientEventId: 'client-simulation-finish',
            eventType: 'simulation_finish',
            registryId: 'sim-pid-v1',
            simulationRunId: 'canonical-simulation-run-1',
            modelVersion: 'ship-v1',
            controllerConfig: { kp: 2, ki: 0.4, kd: 0.1 },
            input: { setpoint: 1 },
            metrics: { settlingTime: 3.2, stable: true },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.learningFact.createMany).toHaveBeenCalledWith(expect.objectContaining({
      skipDuplicates: true,
      data: [
        expect.objectContaining({
          userId: 'student-1',
          factType: 'simulation_task_evidence',
          moduleId: 'virtual-simulation:sim-pid-v1',
          sourceLogId: 'simulation-log-1',
          competencyContribution: {},
        }),
      ],
    }));
    const taskContext = mocks.prisma.learningFact.createMany.mock.calls[0][0].data[0].contextJson;
    expect(taskContext.simulationTaskEvidence.summary).toEqual({
      sourceRef: 'SimulationRun:canonical-simulation-run-1',
      qualityBand: 'full',
      metrics: {
        settlingTime: 3.2,
        stable: true,
      },
      label: 'Virtual simulation completed run',
    });
    expect(mocks.requestRealtimeSimulationTaskReconciliation).toHaveBeenCalledWith(
      expect.anything(),
      {
        userId: 'student-1',
        reason: 'virtual-simulation-task-evidence',
      },
    );
  });

  it('repairs virtual-simulation task evidence from an existing interaction log on retry', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([
      { id: 'existing-simulation-log', clientEventId: 'retry-simulation-finish' },
    ]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([]);
    mocks.prisma.learningFact.createMany.mockResolvedValueOnce({ count: 0 });
    mocks.prisma.simulationRun.findFirst.mockResolvedValue({
      id: 'canonical-existing-run',
      resourceId: 'sim-pid-v1',
      taskSpecSnapshot: { sceneId: 'sim-pid-v1' },
      controllerSnapshotRef: 'controller-snapshot-existing',
      summary: {},
      modelVersion: 'ship-v1',
      completedAt: new Date('2026-06-18T00:00:00.000Z'),
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'retry-simulation-finish',
          type: 'complete',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'sim-pid-v1',
          data: {
            clientEventId: 'retry-simulation-finish',
            eventType: 'simulation_finish',
            registryId: 'sim-pid-v1',
            simulationRunId: 'canonical-existing-run',
            modelVersion: 'ship-v1',
            controllerConfig: { kp: 2, ki: 0.4, kd: 0.1 },
            input: { setpoint: 1 },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).toHaveBeenCalledWith(expect.objectContaining({
      data: [
        expect.objectContaining({
          moduleId: 'virtual-simulation:sim-pid-v1',
          sourceLogId: 'existing-simulation-log',
        }),
      ],
      skipDuplicates: true,
    }));
    expect(mocks.requestRealtimeSimulationTaskReconciliation).toHaveBeenCalledWith(
      expect.anything(),
      {
        userId: 'student-1',
        reason: 'virtual-simulation-task-evidence',
      },
    );
  });

  it('does not reuse a completed simulation run in a different classroom session', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      {
        id: 'cross-session-log',
        clientEventId: 'cross-session-finish',
        eventData: { clientEventId: 'cross-session-finish' },
      },
    ]);
    mocks.prisma.simulationRun.findFirst.mockResolvedValue({
      id: 'run-from-another-session',
      sessionId: 'cmoxloe52000uq5bcojma7r79',
      resourceId: 'sim-pid-v1',
      taskSpecSnapshot: { sceneId: 'sim-pid-v1' },
      controllerSnapshotRef: 'controller-snapshot-cross-session',
      summary: {},
      modelVersion: 'ship-v1',
      completedAt: new Date('2026-06-18T00:00:00.000Z'),
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'cross-session-finish',
          type: 'complete',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'sim-pid-v1',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          data: {
            clientEventId: 'cross-session-finish',
            eventType: 'simulation_finish',
            registryId: 'sim-pid-v1',
            simulationRunId: 'run-from-another-session',
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('does not materialize virtual task evidence without an owned durable completed run', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      {
        id: 'untrusted-simulation-log',
        clientEventId: 'untrusted-simulation-finish',
        eventData: { clientEventId: 'untrusted-simulation-finish' },
      },
    ]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'untrusted-simulation-finish',
          type: 'complete',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'sim-pid-v1',
          data: {
            clientEventId: 'untrusted-simulation-finish',
            eventType: 'simulation_finish',
            registryId: 'sim-pid-v1',
            controllerConfig: { kp: 999 },
            metrics: { rawAnswer: 'client-controlled', score: 100 },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.simulationRun.findFirst).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('materializes annotated media evidence with trusted source log fields', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-18T01:00:00.000Z'));
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    // 该分类提交的持久化血缘由写入器回执提供
    mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mockImplementation(
      async (input: {
        userId: string;
        submissionIdentity: string;
        identityVersion: string;
        sourceEvent: { clientEventId: string | null; sessionId: string };
      }) => ({
        status: 'ACCEPTED' as const,
        evidenceStatus: 'ACCEPTED',
        evidenceId: 'evidence-annotated-media',
        sourceLogId: 'actual-annotated-media-log-id',
        submissionIdentity: input.submissionIdentity,
        identityVersion: input.identityVersion,
        submissionSequence: 1n,
        sessionStatus: 'ACTIVE',
      }),
    );

    const annotatedMediaDraft = {
      eventType: 'media_submit',
      clientEventId: 'client-annotated-media',
      attemptKey: 'step-05:response:1',
      lessonKey: 'annotated-media-activity-fixture',
      stepId: 'step-05',
      moduleId: 'annotated-media',
      componentKind: 'visual.annotatedMedia',
      componentId: 'closed-loop-media',
      actorRole: 'teacher',
      clientEventAt: '2026-06-18T00:00:00.000Z',
      schemaVersion: 'annotated-media-evidence-v1',
      serverRecordedAt: null,
      classification: ['InteractionLog', 'StudentStepResponse'],
      affectsTeacherDiagnostics: true,
      affectsAbilitySnapshots: false,
      affectsRecommendationInputs: false,
      payload: {
        mediaId: 'closed-loop-media',
        activeRevealState: 'diagnostic-reveal',
        selectedAnnotationIds: ['input-hotspot', 'output-hotspot'],
        omittedRequiredAnnotationIds: ['risk-hotspot'],
        evidenceRoles: {
          'input-hotspot': 'input',
          'output-hotspot': 'output',
          'risk-hotspot': 'risk',
        },
        embeddedActivityAnchorId: 'media-choice-anchor',
        answerPayload: {
          responseContractId: 'choice.single',
          selectedAnswerId: 'output-hotspot',
          visualModuleId: 'annotated-media',
        },
        teachingLabels: {
          'input-hotspot': '输入信号',
          'output-hotspot': '输出响应',
          'risk-hotspot': '反馈风险',
        },
        feedback: {
          misconceptionTagIds: ['missed-risk-hotspot'],
          studentFeedbackMode: 'hint',
          teacherNextPrompt: '请学生补充遗漏的图上证据。',
          reviewAction: 'review',
        },
        classification: ['InteractionLog', 'StudentStepResponse'],
        serverRecordedAt: null,
      },
    };

    const response = await POST(createPostRequest({
      events: [
        {
          id: 'client-annotated-media',
          type: 'submit',
          timestamp: Date.parse('2026-06-18T00:00:00.000Z'),
          resourceKey: 'annotated-media-activity-fixture',
          lessonKey: 'annotated-media-activity-fixture',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-05',
          data: {
            clientEventId: 'client-annotated-media',
            eventType: 'lesson_submit',
            answers: {
              annotatedMediaEvidenceDraft: JSON.stringify(annotatedMediaDraft),
            },
          },
        },
      ],
    }));

    const writerCall = mocks.submissionEvidenceRuntime.acceptClassifiedSubmission.mock.calls[0][0];
    const persistedRowResponseData = writerCall.response.buildResponseData('actual-annotated-media-log-id') as Record<string, unknown>;
    expect(response.status).toBe(200);
    expect(persistedRowResponseData.annotatedMediaEvidence).toMatchObject({
      sourceLogId: 'actual-annotated-media-log-id',
      lessonKey: 'annotated-media-activity-fixture',
      actorRole: 'student',
      payload: {
        mediaId: 'closed-loop-media',
        selectedAnnotationIds: ['input-hotspot', 'output-hotspot'],
        embeddedActivityAnchorId: 'media-choice-anchor',
        answerPayload: {
          selectedAnswerId: 'output-hotspot',
        },
        serverRecordedAt: '2026-06-18T01:00:00.000Z',
      },
    });
    const writerSourceEventData = writerCall.sourceEvent.eventData as Record<string, unknown>;
    const routedLearningEvent = mocks.ingestLearningFact.mock.calls[0][0].event;
    const routedDraft = JSON.parse(routedLearningEvent.payload.answers.annotatedMediaEvidenceDraft);
    const persistedDraft = JSON.parse(writerSourceEventData.answers.annotatedMediaEvidenceDraft);
    expect(persistedDraft.actorRole).toBe('student');
    expect(routedDraft.actorRole).toBe('student');
    vi.useRealTimers();
  });

  it('binds a teaching-resource path node by primary key, not registryId', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-teaching-resource', clientEventId: 'client-teaching-resource', eventData: { clientEventId: 'client-teaching-resource' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['teaching-resource:cmoxloe52000uq5bcojma7r79'],
      pathPayload: {
        planNodes: [{
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          type: 'quiz',
          sourceKind: 'teaching_resource',
          sourceRef: 'cmoxloe52000uq5bcojma7r79',
        }],
      },
    });
    mocks.prisma.teachingResource.findFirst.mockResolvedValue({ id: 'cmoxloe52000uq5bcojma7r79' });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-teaching-resource',
        type: 'submit',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-1',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          resourceType: 'quiz',
          score: 100,
          answers: { q1: 'A' },
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.teachingResource.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        OR: [
          { id: { in: ['cmoxloe52000uq5bcojma7r79'] } },
        ],
      },
    }));
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0]).toMatchObject({
      resourceId: 'cmoxloe52000uq5bcojma7r79',
      eventData: expect.objectContaining({
        pathId: 'path-1',
        nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        pathExecutionBound: true,
      }),
    });
  });

  it('binds a governed course-demo simulation node without a TeachingResource', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-course-demo', clientEventId: 'client-course-demo', eventData: { clientEventId: 'client-course-demo' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['simulation:control-correction-step-response-lab'],
      pathPayload: {
        planNodes: [{
          nodeId: 'simulation:control-correction-step-response-lab',
          type: 'simulation',
          target: '/interactive-learning/courses/unit-3-6-zero-design-workshop/student/demo?step=step-11',
        }],
      },
    });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-course-demo',
        type: 'submit',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'simulation:control-correction-step-response-lab',
        stepId: 'step-11',
        data: {
          schemaVersion: 'manifest-submission-v2',
          answers: { plant: '1/(s+1)' },
          pathId: 'path-1',
          nodeId: 'simulation:control-correction-step-response-lab',
          stepId: 'step-11',
          resourceType: 'simulation',
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.teachingResource.findFirst).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).toMatchObject({
      pathId: 'path-1',
      nodeId: 'simulation:control-correction-step-response-lab',
      stepId: 'step-11',
      pathExecutionBound: true,
    });
  });

  it('does not bind a course-demo event when the submitted step is not the destination', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-wrong-step', clientEventId: 'client-wrong-step', eventData: { clientEventId: 'client-wrong-step' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['simulation:control-correction-step-response-lab'],
      pathPayload: {
        planNodes: [{
          nodeId: 'simulation:control-correction-step-response-lab',
          type: 'simulation',
          target: '/interactive-learning/courses/unit-3-6-zero-design-workshop/student/demo?step=step-11',
        }],
      },
    });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-wrong-step',
        type: 'submit',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'simulation:control-correction-step-response-lab',
        stepId: 'step-10',
        data: {
          schemaVersion: 'manifest-submission-v2',
          answers: { plant: '1/(s+1)' },
          pathId: 'path-1',
          nodeId: 'simulation:control-correction-step-response-lab',
          stepId: 'step-10',
          resourceType: 'simulation',
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).not.toMatchObject({
      pathExecutionBound: true,
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).not.toHaveProperty('pathId');
  });

  it('does not stamp a self-reported path event that has no authoritative answers', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-empty-submit', clientEventId: 'client-empty-submit', eventData: { clientEventId: 'client-empty-submit' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['simulation:control-correction-step-response-lab'],
      pathPayload: {
        planNodes: [{
          nodeId: 'simulation:control-correction-step-response-lab',
          type: 'simulation',
          target: '/interactive-learning/courses/unit-3-6-zero-design-workshop/student/demo?step=step-11',
        }],
      },
    });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-empty-submit',
        type: 'submit',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'simulation:control-correction-step-response-lab',
        data: {
          pathId: 'path-1',
          nodeId: 'simulation:control-correction-step-response-lab',
          stepId: 'step-11',
          resourceType: 'simulation',
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).not.toMatchObject({
      pathExecutionBound: true,
    });
  });

  it('does not stamp a teaching-resource event that only carries a client score', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-score-only', clientEventId: 'client-score-only', eventData: { clientEventId: 'client-score-only' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['teaching-resource:cmoxloe52000uq5bcojma7r79'],
      pathPayload: {
        planNodes: [{
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          type: 'lesson_step',
          sourceKind: 'teaching_resource',
          sourceRef: 'cmoxloe52000uq5bcojma7r79',
        }],
      },
    });
    mocks.prisma.teachingResource.findFirst.mockResolvedValue({ id: 'cmoxloe52000uq5bcojma7r79' });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-score-only',
        type: 'complete',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-1',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          resourceType: 'lesson_step',
          score: 100,
          success: true,
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).not.toMatchObject({
      pathExecutionBound: true,
    });
  });

  it('does not persist or materialize forged path launch fields', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue(null);

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-forged-path',
        type: 'complete',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-forged',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          score: 100,
          answers: { score: 100 },
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
  });

  it('does not stamp a score-only course-demo event without answers', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-score-demo', clientEventId: 'client-score-demo', eventData: { clientEventId: 'client-score-demo' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['simulation:control-correction-step-response-lab'],
      pathPayload: {
        planNodes: [{
          nodeId: 'simulation:control-correction-step-response-lab',
          type: 'simulation',
          target: '/interactive-learning/courses/unit-3-6-zero-design-workshop/student/demo?step=step-11',
        }],
      },
    });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-score-demo',
        type: 'complete',
        timestamp: Date.parse('2026-09-11T01:00:00.000Z'),
        resourceKey: 'simulation:control-correction-step-response-lab',
        data: {
          pathId: 'path-1',
          nodeId: 'simulation:control-correction-step-response-lab',
          stepId: 'step-11',
          score: 100,
        },
      }],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData).not.toMatchObject({
      pathExecutionBound: true,
    });
  });

  it('strips forged client scoring fields from stateless and legacy path-launch events before persistence (P1-R2-02)', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockResolvedValue([
      { id: 'log-stripped-path', clientEventId: 'client-stripped-path', eventData: { clientEventId: 'client-stripped-path' } },
    ]);
    mocks.prisma.learningPath.findFirst.mockResolvedValue({
      id: 'path-1',
      goalId: 'control-correction',
      nodeIds: ['teaching-resource:cmoxloe52000uq5bcojma7r79'],
      pathPayload: {
        planNodes: [{
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          type: 'quiz',
          sourceKind: 'teaching_resource',
          sourceRef: 'cmoxloe52000uq5bcojma7r79',
        }],
      },
    });
    mocks.prisma.teachingResource.findFirst.mockResolvedValue({ id: 'cmoxloe52000uq5bcojma7r79' });

    const response = await POST(createPostRequest({
      events: [{
        id: 'client-stripped-path',
        type: 'submit',
        timestamp: Date.parse('2026-09-11T01:05:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-1',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          resourceType: 'quiz',
          score: 100,
          isCorrect: true,
          serverScored: true,
          answers: { q1: 'A' },
        },
      }],
    }));

    expect(response.status).toBe(200);
    const savedData = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data[0].eventData as Record<string, unknown>;
    expect(savedData.pathExecutionBound).toBe(true);
    expect(savedData.score).toBeUndefined();
    expect(savedData.isCorrect).toBeUndefined();
    expect(savedData.serverScored).toBeUndefined();
  });
});

function createGetRequest(query: string): NextRequest {
  return new NextRequest(`http://localhost/api/interactive/events?${query}`);
}

describe('GET /api/interactive/events', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 教师 teacher-1 拥有 class-1：会话 session-owned，名册学生 student-1
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.class.findMany.mockResolvedValue([{ id: 'class-1' }]);
    mocks.prisma.classSession.findMany.mockResolvedValue([{ id: 'session-owned' }]);
    mocks.prisma.studentProfile.findMany.mockResolvedValue([{ userId: 'student-1' }]);
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.groupBy.mockResolvedValue([]);
    mocks.prisma.studentStepResponse.findMany.mockResolvedValue([]);
  });

  it('returns 401 without a session', async () => {
    mocks.getServerSession.mockResolvedValue(null);

    const response = await GET(createGetRequest('resourceKey=unit-4-3'));

    expect(response.status).toBe(401);
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
  });

  it('rejects a cross-class session target before reading event rows', async () => {
    const response = await GET(createGetRequest('resourceKey=unit-4-3&sessionId=session-other'));

    expect(response.status).toBe(403);
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.groupBy).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.findMany).not.toHaveBeenCalled();
  });

  it('rejects a non-roster student target before reading event rows', async () => {
    const response = await GET(createGetRequest('resourceKey=unit-4-3&userId=student-other'));

    expect(response.status).toBe(403);
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.groupBy).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.findMany).not.toHaveBeenCalled();
  });

  it('rejects an out-of-scope target even when the teacher owns no class', async () => {
    mocks.prisma.class.findMany.mockResolvedValue([]);

    const response = await GET(createGetRequest('resourceKey=unit-4-3&sessionId=session-other'));

    expect(response.status).toBe(403);
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
  });

  it('returns teacher events through the allowlist projection and excludes private AI questions', async () => {
    const createdAt = new Date('2026-06-18T00:00:00.000Z');
    mocks.prisma.interactionLog.findMany.mockResolvedValue([
      {
        eventType: 'view',
        eventData: { originPath: '/interactive-learning/courses/unit-4-3' },
        resourceKey: 'unit-4-3',
        lessonKey: 'unit-4-3-v1',
        stepId: 'step-02',
        attemptKey: null,
        clientEventAt: new Date('2026-06-18T00:00:01.000Z'),
        createdAt,
      },
      {
        eventType: 'ai_query',
        eventData: { eventType: 'ai_query_submit', question: '请帮我直接给出控制器参数' },
        resourceKey: 'unit-4-3',
        lessonKey: 'unit-4-3-v1',
        stepId: 'step-03',
        attemptKey: null,
        clientEventAt: null,
        createdAt,
      },
    ]);
    mocks.prisma.interactionLog.groupBy.mockResolvedValue([
      { eventType: 'view', _count: { id: 1 } },
    ]);

    const response = await GET(createGetRequest('resourceKey=unit-4-3'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.events).toEqual([
      {
        eventType: 'page_view',
        resourceKey: 'unit-4-3',
        lessonKey: 'unit-4-3-v1',
        stepId: 'step-02',
        attemptKey: null,
        clientEventAt: '2026-06-18T00:00:01.000Z',
        createdAt: '2026-06-18T00:00:00.000Z',
      },
    ]);
    expect(payload.stats).toEqual({ total: 1, byType: { page_view: 1 } });
    // 聚合与投影同口径（canonical 类型、页内归集），不再发起独立 groupBy 查询
    expect(mocks.prisma.interactionLog.groupBy).not.toHaveBeenCalled();
    // 查询 select 不取用户标识；where 排除私有 AI 提问类型并限定班级会话范围
    const findArgs = mocks.prisma.interactionLog.findMany.mock.calls[0][0];
    expect(findArgs.select).not.toHaveProperty('user');
    expect(findArgs.where).toMatchObject({
      resourceKey: 'unit-4-3',
      sessionId: { in: ['session-owned'] },
      userId: { in: ['student-1'] },
      eventType: { notIn: ['ai_query', 'ai_query_submit'] },
    });
  });

  it('returns no events and no aggregates when the teacher explicitly queries a private AI event type', async () => {
    const response = await GET(createGetRequest('resourceKey=unit-4-3&eventType=ai_query'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.events).toEqual([]);
    expect(payload.stats).toEqual({ total: 0, byType: {} });
    expect(mocks.prisma.interactionLog.findMany.mock.calls[0][0].where.eventType).toEqual({ in: [] });
  });

  it('keeps payload-declared private AI submissions out of the aggregate statistics', async () => {
    mocks.prisma.interactionLog.findMany.mockResolvedValue([
      {
        eventType: 'view',
        eventData: { originPath: '/interactive-learning/courses/unit-4-3' },
        resourceKey: 'unit-4-3',
        lessonKey: null,
        stepId: null,
        attemptKey: null,
        clientEventAt: null,
        createdAt: new Date('2026-06-18T00:00:00.000Z'),
      },
      {
        // 载荷声明 canonical 私有类型但行 eventType 为其他值：不进入投影也不进入聚合
        eventType: 'view',
        eventData: { eventType: 'ai_query_submit', question: '请帮我直接给出控制器参数' },
        resourceKey: 'unit-4-3',
        lessonKey: null,
        stepId: null,
        attemptKey: null,
        clientEventAt: null,
        createdAt: new Date('2026-06-18T00:00:00.000Z'),
      },
    ]);

    const response = await GET(createGetRequest('resourceKey=unit-4-3'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.events).toHaveLength(1);
    expect(payload.stats).toEqual({ total: 1, byType: { page_view: 1 } });
  });

  it('narrows an authorized session and roster target inside the derived scope', async () => {
    const response = await GET(createGetRequest('resourceKey=unit-4-3&sessionId=session-owned&userId=student-1'));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.findMany.mock.calls[0][0].where).toMatchObject({
      sessionId: 'session-owned',
      userId: 'student-1',
      resourceKey: 'unit-4-3',
    });
  });

  it('limits non-teacher readers to their own projected events', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT' },
    });

    const response = await GET(createGetRequest('resourceKey=unit-4-3&sessionId=session-owned&userId=student-other'));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.findMany.mock.calls[0][0].where).toMatchObject({
      userId: 'student-1',
      sessionId: 'session-owned',
      resourceKey: 'unit-4-3',
    });
  });

  it('applies the same teacher scope to control-workbench diagnostics', async () => {
    const response = await GET(createGetRequest('diagnostics=control-workbench&userId=student-other'));

    expect(response.status).toBe(403);
    expect(mocks.prisma.studentStepResponse.findMany).not.toHaveBeenCalled();
  });

  it('applies the same teacher scope to annotated-media diagnostics with a foreign session', async () => {
    const response = await GET(createGetRequest('diagnostics=annotated-media&sessionId=session-other'));

    expect(response.status).toBe(403);
    expect(mocks.prisma.studentStepResponse.findMany).not.toHaveBeenCalled();
  });

  it('returns teacher-only control workbench diagnostics from materialized responses', async () => {
    mocks.prisma.studentStepResponse.findMany.mockResolvedValue([
      {
        userId: 'student-1',
        responseData: {
          controlWorkbenchEvidence: {
            eventType: 'lesson_submit',
            clientEventId: 'client-workbench',
            attemptKey: 'step-04:response:1',
            sourceLogId: 'actual-workbench-log-id',
            lessonKey: 'unit-4-2-controller-selection-first-start-v1',
            stepId: 'step-04',
            moduleId: 'frequency-workbench',
            payload: {
              capabilityId: 'control-frequency-reading-workbench',
              parameterSnapshot: { 'gain.k': 1 },
              answerPayload: { judgment: 'safe-margin' },
              releaseState: 'released',
              fallbackState: 'supported',
              serverRecordedAt: '2026-06-18T00:00:00.000Z',
            },
          },
        },
      },
    ]);

    const response = await GET(createGetRequest('diagnostics=control-workbench&resourceKey=unit-4-2-controller-selection-first-start-v1'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.diagnostics).toMatchObject({
      viewedCount: 1,
      submittedCount: 1,
      releasedCount: 1,
      parameterCoverage: [{ parameterId: 'gain.k', count: 1 }],
      judgmentOutcomes: [{ outcome: 'safe-margin', count: 1 }],
    });
    // 诊断查询同样限定班级绑定会话范围与名册约束
    expect(mocks.prisma.studentStepResponse.findMany.mock.calls[0][0].where).toMatchObject({
      sessionId: { in: ['session-owned'] },
      userId: { in: ['student-1'] },
      lessonKey: 'unit-4-2-controller-selection-first-start-v1',
    });
  });

  it('returns teacher-only annotated media diagnostics from materialized responses', async () => {
    mocks.prisma.studentStepResponse.findMany.mockResolvedValue([
      {
        userId: 'student-1',
        responseData: {
          annotatedMediaEvidence: {
            eventType: 'media_submit',
            clientEventId: 'client-annotated-media',
            attemptKey: 'step-05:response:1',
            sourceLogId: 'actual-annotated-media-log-id',
            lessonKey: 'annotated-media-activity-fixture',
            stepId: 'step-05',
            moduleId: 'annotated-media',
            actorRole: 'student',
            payload: {
              mediaId: 'closed-loop-media',
              activeRevealState: 'diagnostic-reveal',
              selectedAnnotationIds: ['input-hotspot', 'output-hotspot'],
              omittedRequiredAnnotationIds: ['risk-hotspot'],
              evidenceRoles: {
                'input-hotspot': 'input',
                'output-hotspot': 'output',
                'risk-hotspot': 'risk',
              },
              teachingLabels: {
                'input-hotspot': '输入信号',
                'output-hotspot': '输出响应',
                'risk-hotspot': '反馈风险',
              },
              feedback: {
                misconceptionTagIds: ['missed-risk-hotspot'],
              },
              serverRecordedAt: '2026-06-18T00:00:00.000Z',
            },
          },
        },
      },
    ]);

    const response = await GET(createGetRequest('diagnostics=annotated-media&resourceKey=annotated-media-activity-fixture'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.diagnostics).toMatchObject({
      viewedCount: 1,
      submittedCount: 1,
      selectedAnnotationDistribution: [
        { annotationId: 'input-hotspot', label: '输入信号', count: 1 },
        { annotationId: 'output-hotspot', label: '输出响应', count: 1 },
      ],
      omittedRequiredAnnotationDistribution: [
        { annotationId: 'risk-hotspot', label: '反馈风险', count: 1 },
      ],
    });

    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT' },
    });
    const forbidden = await GET(createGetRequest('diagnostics=annotated-media&resourceKey=annotated-media-activity-fixture'));
    expect(forbidden.status).toBe(403);
  });
});

describe('POST /api/interactive/events teacher classroom write isolation (R4)', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    mocks.eventRateLimiter.check.mockReturnValue({ allowed: true });
    mocks.prisma.classSession.findMany.mockResolvedValue([
      {
        id: 'cmoxloe52000uq5bcojma7r78',
        status: 'ACTIVE',
        endTime: null,
        classId: 'class-1',
        teacherId: 'teacher-1',
      },
    ]);
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.createManyAndReturn.mockImplementation(
      async (args: { data: Array<{ clientEventId: string | null }> }) =>
        args.data.map((row, idx) => ({
          id: `teacher-log-${idx + 1}`,
          clientEventId: row.clientEventId,
          eventData: { clientEventId: row.clientEventId },
        })),
    );
    mocks.prisma.studentStepResponse.createMany.mockResolvedValue({ count: 0 });
    mocks.prisma.learningFact.createMany.mockResolvedValue({ count: 0 });
    mocks.routeEvent.mockResolvedValue({ destination: 'postgresql' });
    mocks.ingestLearningFact.mockResolvedValue({ factsCreated: 1, status: 'applied' });
    mocks.generateSessionSummaryReports.mockResolvedValue({
      classReports: 1,
      studentReports: 1,
      skipped: false,
    });
    mocks.enqueueSessionSummaryReportRefresh.mockResolvedValue({
      reportRefreshJobs: 1,
      skipped: false,
    });
  });

  it.each([
    {
      label: 'TEACHER lesson_submit',
      role: 'TEACHER',
      event: {
        id: 't-lesson-submit',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
        lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        stepId: 'step-08',
        attemptKey: 'step-08:response:1',
        data: {
          eventType: 'lesson_submit',
          score: 100,
          answerDigest: { 'weight-preference': 'C' },
        },
      },
    },
    {
      label: 'ADMIN lesson_resubmit',
      role: 'ADMIN',
      event: {
        id: 'a-lesson-resubmit',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4-fixed-structure-optimization-modeling',
        lessonKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        stepId: 'step-08',
        attemptKey: 'step-08:response:2',
        data: {
          eventType: 'lesson_resubmit',
          answers: { 'weight-preference': 'C' },
        },
      },
    },
    {
      label: 'TEACHER answer_submit',
      role: 'TEACHER',
      event: {
        id: 't-answer-submit',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'answer_submit',
          questionId: 'q1',
          answer: 'A',
        },
      },
    },
    {
      label: 'TEACHER simulation_finish',
      role: 'TEACHER',
      event: {
        id: 't-sim-finish',
        type: 'complete',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'sim-pid-v1',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'simulation_finish',
          simulationRunId: 'run-1',
        },
      },
    },
    {
      label: 'TEACHER workspace_param_change',
      role: 'TEACHER',
      event: {
        id: 't-param-change',
        type: 'param_change',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-2-1',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'workspace_param_change',
          sampled: true,
        },
      },
    },
    {
      label: 'TEACHER authoritative path submission',
      role: 'TEACHER',
      event: {
        id: 't-path-submit',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-1',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          resourceType: 'quiz',
          answers: { q1: 'A' },
          score: 100,
          isCorrect: true,
          serverScored: true,
        },
      },
    },
    {
      label: 'TEACHER path-launch quiz submission without score',
      role: 'TEACHER',
      event: {
        id: 't-path-quiz-no-score',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
        data: {
          pathId: 'path-1',
          nodeId: 'teaching-resource:cmoxloe52000uq5bcojma7r79',
          resourceType: 'quiz',
          answers: { q1: 'A' },
        },
      },
    },
    {
      label: 'TEACHER lesson_submit disguised with isPreview',
      role: 'TEACHER',
      event: {
        id: 't-lesson-submit-preview',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        stepId: 'step-08',
        data: {
          eventType: 'lesson_submit',
          isPreview: true,
          answers: { q1: 'A' },
        },
      },
    },
    {
      label: 'TEACHER answer_submit with sessionId and isPreview',
      role: 'TEACHER',
      event: {
        id: 't-session-preview',
        type: 'submit',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'answer_submit',
          isPreview: true,
          answers: { q1: 'A' },
        },
      },
    },
    {
      label: 'TEACHER session_finalize carrying submission payload',
      role: 'TEACHER',
      event: {
        id: 't-finalize-with-answers',
        type: 'complete',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'session_finalize',
          answers: { q1: 'A' },
        },
      },
    },
    {
      label: 'TEACHER session_finalize carrying questionId and answer',
      role: 'TEACHER',
      event: {
        id: 't-finalize-with-question-answer',
        type: 'complete',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'session_finalize',
          questionId: 'q1',
          answer: 'A',
        },
      },
    },
    {
      label: 'TEACHER session_finalize carrying answerKeys',
      role: 'TEACHER',
      event: {
        id: 't-finalize-with-answer-keys',
        type: 'complete',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'session_finalize',
          answerKeys: { q1: 'A' },
        },
      },
    },
    {
      label: 'TEACHER sync_error carrying nested rawDiagnostics.rawDiagnostics',
      role: 'TEACHER',
      event: {
        id: 't-sync-error-nested-raw-diagnostics',
        type: 'error',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'sync_error',
          rawDiagnostics: {
            rawDiagnostics: { answer: 'A', questionId: 'q1' },
          },
        },
      },
    },
    {
      label: 'TEACHER sync_error carrying array rawDiagnostics',
      role: 'TEACHER',
      event: {
        id: 't-sync-error-array-raw-diagnostics',
        type: 'error',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'sync_error',
          rawDiagnostics: [{ answer: 'A' }],
        },
      },
    },
    {
      label: 'TEACHER sync_error carrying string rawDiagnostics',
      role: 'TEACHER',
      event: {
        id: 't-sync-error-string-raw-diagnostics',
        type: 'error',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'sync_error',
          rawDiagnostics: 'string',
        },
      },
    },
    {
      label: 'TEACHER sync_error carrying object inside allowlisted scalar field message',
      role: 'TEACHER',
      event: {
        id: 't-sync-error-object-message',
        type: 'error',
        timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
        resourceKey: 'unit-4-4',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: {
          eventType: 'sync_error',
          message: { answer: 'A' },
        },
      },
    },
  ])('rejects non-preview $label with 403 and zero persistence writes', async ({ role, event }) => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role },
    });

    const response = await POST(createPostRequest({ events: [event] }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('rejects a mixed batch of lesson_step_view and sync_error with object message or array rawDiagnostics with 403 and zero writes', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-view-ok-3',
          type: 'view',
          timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-01',
          attemptKey: null,
          data: { eventType: 'lesson_step_view', stepIndex: 0 },
        },
        {
          id: 't-sync-error-bad-mixed',
          type: 'error',
          timestamp: Date.parse('2026-09-12T01:00:01.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          data: {
            eventType: 'sync_error',
            message: { answer: 'A' },
            rawDiagnostics: [{ answer: 'A' }],
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('allows legitimate teacher sync_recovered with recoveredAt and flat rawDiagnostics without writing student evidence or LearningFact', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-sync-recovered',
          type: 'interact',
          timestamp: Date.parse('2026-09-12T01:02:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-02',
          attemptKey: null,
          data: {
            eventType: 'sync_recovered',
            attemptKey: null,
            cardId: null,
            sourceLogId: null,
            scope: 'teacher-page',
            incidentKey: 'k1',
            incidentSeverity: 'low',
            incidentKeyFields: ['userId', 'scope', 'stepId'],
            recoveredAt: 1789174920000,
            recoveredIncidentCount: 1,
            recoveredFailureCount: 3,
            recoveryState: 'recovered',
            rawDiagnostics: {
              source: 'session_progress_get',
              url: '/api/session/cmoxloe52000uq5bcojma7r78',
              method: 'GET',
              failureKind: 'network',
              status: null,
              elapsedMs: 420,
              timedOut: false,
            },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn).toHaveBeenCalledTimes(1);
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
  });

  it('rejects the entire batch with 403 when a teacher mixes telemetry with a forbidden submission', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-view-ok',
          type: 'view',
          timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-01',
          attemptKey: null,
          data: { eventType: 'lesson_step_view', stepIndex: 0 },
        },
        {
          id: 't-submit-bad',
          type: 'submit',
          timestamp: Date.parse('2026-09-12T01:00:01.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-08',
          data: { eventType: 'lesson_submit', answerDigest: { q1: 'A' } },
        },
      ],
    }));

    expect(response.status).toBe(403);
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
  });

  it('rejects a mixed batch of lesson_step_view and session_finalize with answer/answerKeys with 403 and zero writes', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-view-ok-2',
          type: 'view',
          timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-01',
          attemptKey: null,
          data: { eventType: 'lesson_step_view', stepIndex: 0 },
        },
        {
          id: 't-finalize-bad-mixed',
          type: 'complete',
          timestamp: Date.parse('2026-09-12T01:00:01.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          data: {
            eventType: 'session_finalize',
            questionId: 'q1',
            answer: 'A',
            answerKeys: { q1: 'A' },
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('rejects a mixed batch of lesson_step_view and sync_error with object message or array rawDiagnostics with 403 and zero writes', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-view-ok-3',
          type: 'view',
          timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-01',
          attemptKey: null,
          data: { eventType: 'lesson_step_view', stepIndex: 0 },
        },
        {
          id: 't-sync-error-bad-mixed',
          type: 'error',
          timestamp: Date.parse('2026-09-12T01:00:01.000Z'),
          resourceKey: 'unit-4-4',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          data: {
            eventType: 'sync_error',
            message: { answer: 'A' },
            rawDiagnostics: [{ answer: 'A' }],
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
  });

  it('allows legitimate teacher sync_recovered with recoveredAt and flat rawDiagnostics without writing student evidence or LearningFact', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-sync-recovered',
          type: 'interact',
          timestamp: Date.parse('2026-09-12T01:02:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-02',
          attemptKey: null,
          data: {
            eventType: 'sync_recovered',
            attemptKey: null,
            cardId: null,
            sourceLogId: null,
            scope: 'teacher-page',
            incidentKey: 'k1',
            incidentSeverity: 'low',
            incidentKeyFields: ['userId', 'scope', 'stepId'],
            recoveredAt: 1789174920000,
            recoveredIncidentCount: 1,
            recoveredFailureCount: 3,
            recoveryState: 'recovered',
            rawDiagnostics: {
              source: 'session_progress_get',
              url: '/api/session/cmoxloe52000uq5bcojma7r78',
              method: 'GET',
              failureKind: 'network',
              status: null,
              elapsedMs: 420,
              timedOut: false,
            },
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn).toHaveBeenCalledTimes(1);
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
  });

  it('allows legitimate teacher lesson_step_view and session_finalize telemetry without writing student evidence or LearningFact', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-step-view',
          type: 'view',
          timestamp: Date.parse('2026-09-12T01:00:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-02',
          attemptKey: null,
          data: {
            eventType: 'lesson_step_view',
            attemptKey: null,
            pageType: 'theory',
            stepIndex: 1,
          },
        },
        {
          id: 't-session-finalize',
          type: 'complete',
          timestamp: Date.parse('2026-09-12T01:05:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          attemptKey: null,
          data: {
            eventType: 'session_finalize',
            attemptKey: null,
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.prisma.interactionLog.createManyAndReturn).toHaveBeenCalledTimes(1);
    const createdRows = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data;
    expect(createdRows).toHaveLength(2);
    expect(createdRows[0].actorRole).toBe('teacher');
    expect(createdRows[1].actorRole).toBe('teacher');
    expect(mocks.generateSessionSummaryReports).toHaveBeenCalledWith(
      mocks.prisma,
      'cmoxloe52000uq5bcojma7r78',
    );
    expect(mocks.enqueueSessionSummaryReportRefresh).toHaveBeenCalledWith('cmoxloe52000uq5bcojma7r78');
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
  });

  it('never writes StudentStepResponse, submissionSequence, or LearningFact when TEACHER sends isPreview events', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-preview-answer',
          type: 'submit',
          timestamp: Date.parse('2026-09-12T01:10:00.000Z'),
          resourceKey: 'unit-4-3',
          data: {
            eventType: 'answer_submit',
            isPreview: true,
            answers: { q1: 'A' },
          },
        },
        {
          id: 't-preview-sim',
          type: 'complete',
          timestamp: Date.parse('2026-09-12T01:10:01.000Z'),
          resourceKey: 'sim-pid-v1',
          data: {
            eventType: 'simulation_finish',
            isPreview: true,
            simulationRunId: 'run-preview-1',
          },
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: 'TEACHER page_view (type=view)',
      role: 'TEACHER',
      event: {
        id: 't-page-view',
        type: 'view',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { originPath: '/interactive-learning/courses/unit-4-3' },
      },
    },
    {
      label: 'TEACHER resource_view',
      role: 'TEACHER',
      event: {
        id: 't-resource-view',
        type: 'interact',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { eventType: 'resource_view' },
      },
    },
    {
      label: 'TEACHER ai_query',
      role: 'TEACHER',
      event: {
        id: 't-ai-query',
        type: 'ai_query',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { question: 'test' },
      },
    },
    {
      label: 'TEACHER ai_query_submit',
      role: 'TEACHER',
      event: {
        id: 't-ai-query-submit',
        type: 'interact',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { eventType: 'ai_query_submit', question: 'test' },
      },
    },
    {
      label: 'TEACHER ai_panel_open',
      role: 'TEACHER',
      event: {
        id: 't-ai-panel-open',
        type: 'interact',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { eventType: 'ai_panel_open' },
      },
    },
    {
      label: 'TEACHER simulation_start',
      role: 'TEACHER',
      event: {
        id: 't-simulation-start',
        type: 'simulation_start',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'sim-pid-v1',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { eventType: 'simulation_start' },
      },
    },
    {
      label: 'ADMIN custom_foo',
      role: 'ADMIN',
      event: {
        id: 'a-custom-foo',
        type: 'custom_foo',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: { eventType: 'custom_foo' },
      },
    },
    {
      label: 'TEACHER non-plain array event.data',
      role: 'TEACHER',
      event: {
        id: 't-array-data',
        type: 'view',
        timestamp: Date.parse('2026-09-12T02:00:00.000Z'),
        resourceKey: 'unit-4-3',
        sessionId: 'cmoxloe52000uq5bcojma7r78',
        data: ['invalid-array-payload'],
      },
    },
  ])('rejects non-preview non-telemetry $label with 403 and zero persistence writes (M5)', async ({ role, event }) => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role },
    });

    const response = await POST(createPostRequest({ events: [event] }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.classSession.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
  });

  it('consumes TEACHER preview events with zero DB queries/writes, count=0, and degraded=0 (M5)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-preview-only-1',
          type: 'submit',
          timestamp: Date.parse('2026-09-12T02:10:00.000Z'),
          resourceKey: 'unit-4-3',
          data: {
            eventType: 'answer_submit',
            isPreview: true,
            answers: { q1: 'A' },
          },
        },
        {
          id: 't-preview-only-2',
          type: 'view',
          timestamp: Date.parse('2026-09-12T02:10:01.000Z'),
          resourceKey: 'unit-4-3',
          data: {
            learningPhase: 'preview',
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      count: 0,
      degraded: 0,
      duplicates: 0,
      acceptedSubmissions: 0,
      routing: {},
    });
    expect(mocks.prisma.classSession.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.prisma.studentStepResponse.createMany).not.toHaveBeenCalled();
    expect(mocks.submissionEvidenceRuntime.acceptClassifiedSubmission).not.toHaveBeenCalled();
    expect(mocks.ingestLearningFact).not.toHaveBeenCalled();
    expect(mocks.prisma.learningFact.createMany).not.toHaveBeenCalled();
    expect(mocks.routeEvent).not.toHaveBeenCalled();
    expect(mocks.generateSessionSummaryReports).not.toHaveBeenCalled();
    expect(mocks.enqueueSessionSummaryReportRefresh).not.toHaveBeenCalled();
  });

  it('excludes TEACHER preview items from count and persistence when mixed with valid teacher telemetry (M5)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-preview-mixed',
          type: 'view',
          timestamp: Date.parse('2026-09-12T02:11:00.000Z'),
          resourceKey: 'unit-4-3',
          data: { isPreview: true },
        },
        {
          id: 't-telemetry-mixed',
          type: 'view',
          timestamp: Date.parse('2026-09-12T02:11:01.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-01',
          attemptKey: null,
          data: { eventType: 'lesson_step_view', stepIndex: 0 },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      count: 1,
      degraded: 0,
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).toHaveBeenCalledTimes(1);
    const rows = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data;
    expect(rows).toHaveLength(1);
    expect(rows[0].clientEventId).toBe('t-telemetry-mixed');
  });

  it('rejects TEACHER telemetry targeting a forbidden foreign session with 403 and zero writes or finalize side effects (M5)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.classSession.findMany.mockResolvedValue([
      {
        id: 'cmoxloe52000uq5bcojma7r78',
        status: 'ACTIVE',
        endTime: null,
        classId: 'class-2',
        teacherId: 'teacher-2',
      },
    ]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-foreign-finalize',
          type: 'complete',
          timestamp: Date.parse('2026-09-12T02:15:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          attemptKey: null,
          data: { eventType: 'session_finalize', attemptKey: null },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({
      error: '教师或管理员账号在非预览模式下禁止触发学生作答与学习事实写入。',
      code: 'TEACHER_CLASSROOM_WRITE_FORBIDDEN',
    });
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.generateSessionSummaryReports).not.toHaveBeenCalled();
    expect(mocks.enqueueSessionSummaryReportRefresh).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: 'unknown_session',
      sessionId: 'cmoxloe52000uq5bcojma7r99',
    },
    {
      label: 'invalid_session_id_format',
      sessionId: 'not-a-valid-cuid!',
    },
  ])('excludes TEACHER telemetry with $label from InteractionLog and session_finalize refresh while incrementing degraded (M5)', async ({ sessionId }) => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.classSession.findMany.mockResolvedValue([]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: `t-bad-ctx-${sessionId}`,
          type: 'complete',
          timestamp: Date.parse('2026-09-12T02:20:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId,
          attemptKey: null,
          data: { eventType: 'session_finalize', attemptKey: null },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      count: 0,
      degraded: 1,
    });
    expect(mocks.prisma.interactionLog.findMany).not.toHaveBeenCalled();
    expect(mocks.prisma.interactionLog.createManyAndReturn).not.toHaveBeenCalled();
    expect(mocks.generateSessionSummaryReports).not.toHaveBeenCalled();
    expect(mocks.enqueueSessionSummaryReportRefresh).not.toHaveBeenCalled();

    consoleWarn.mockRestore();
  });

  it('allows legitimate TEACHER telemetry on FINISHED owned sessions with server-attached review context (M5)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.classSession.findMany.mockResolvedValue([
      {
        id: 'cmoxloe52000uq5bcojma7r78',
        status: 'FINISHED',
        endTime: new Date('2026-09-12T01:00:00.000Z'),
        classId: 'class-1',
        teacherId: 'teacher-1',
      },
    ]);

    const response = await POST(createPostRequest({
      events: [
        {
          id: 't-finished-step-view',
          type: 'view',
          timestamp: Date.parse('2026-09-12T02:30:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-02',
          attemptKey: null,
          data: {
            eventType: 'lesson_step_view',
            stepIndex: 1,
          },
        },
        {
          id: 't-finished-step-leave',
          type: 'interact',
          timestamp: Date.parse('2026-09-12T02:31:00.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          stepId: 'step-02',
          attemptKey: null,
          data: {
            eventType: 'lesson_step_leave',
            stepIndex: 1,
            elapsedMs: 60000,
          },
        },
        {
          id: 't-finished-sync-error',
          type: 'error',
          timestamp: Date.parse('2026-09-12T02:31:30.000Z'),
          resourceKey: 'unit-4-3',
          sessionId: 'cmoxloe52000uq5bcojma7r78',
          attemptKey: null,
          data: {
            eventType: 'sync_error',
            scope: 'teacher-page',
            failureKind: 'network',
          },
        },
      ],
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      count: 3,
      degraded: 0,
    });
    expect(mocks.prisma.interactionLog.createManyAndReturn).toHaveBeenCalledTimes(1);
    const createdRows = mocks.prisma.interactionLog.createManyAndReturn.mock.calls[0][0].data;
    expect(createdRows).toHaveLength(3);
    expect(createdRows[0].eventData).toMatchObject({
      learningContext: 'classroom_review',
      afterSessionEnd: true,
    });
  });
});
