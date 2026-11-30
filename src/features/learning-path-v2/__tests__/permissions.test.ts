import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGetServerAuthSession, mockResolveTeacherAccess, mockPrisma } = vi.hoisted(() => ({
  mockGetServerAuthSession: vi.fn(),
  mockResolveTeacherAccess: vi.fn(),
  mockPrisma: {
    learningPath: {
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'lp-v2-test-1',
        ...data,
        createdAt: new Date('2026-11-30T00:00:00Z'),
        updatedAt: new Date('2026-11-30T00:00:00Z'),
      })),
      findFirst: vi.fn(async () => null),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'lp-v2-test-1',
        userId: 'stu-1',
        title: '055 主线',
        description: '测试路线',
        estimatedTime: 30,
        goalId: 'vessel:destroyer',
        plannerVersion: 'act-path-v2',
        pathStatus: 'active',
        currentNodeId: 'sim:destroyer:step-01',
        ...data,
        explanationPayload: null,
        createdAt: new Date('2026-11-30T00:00:00Z'),
        updatedAt: new Date('2026-11-30T00:00:00Z'),
      })),
    },
    learningPathExecution: { upsert: vi.fn(async () => ({})) },
    handoutReadingProgress: { findMany: vi.fn(async () => []) },
    stepSubmissionAttempt: { findMany: vi.fn(async () => []) },
    studentModelArtifact: { count: vi.fn(async () => 0) },
    comparisonArtifact: { count: vi.fn(async () => 0) },
    virtualSimulationReport: { count: vi.fn(async () => 0) },
    adaptiveAssessmentAnswer: { findMany: vi.fn(async () => []) },
    wrongAnswerAttribution: { findMany: vi.fn(async () => []) },
    learnerPortraitCurrentState: { findUnique: vi.fn(async () => null) },
    studentStepResponse: { findMany: vi.fn(async () => []) },
    interactionLog: { findMany: vi.fn(async () => []) },
    learningFact: { findMany: vi.fn(async () => []) },
  },
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: () => mockGetServerAuthSession(),
}));
vi.mock('@/lib/prisma', () => ({
  prisma: mockPrisma,
}));
vi.mock('@/lib/data-governance/portrait-reconciliation-access', () => ({
  resolveTeacherStudentPortraitAccess: (...args: unknown[]) =>
    mockResolveTeacherAccess(...args),
}));

import { GET as getPaths, POST as createPath } from '@/app/api/learning-path-v2/route';
import { POST as postNodeProgress } from '@/app/api/learning-path-v2/[id]/nodes/[nodeId]/progress/route';
import { POST as postNarrative } from '@/app/api/learning-path-v2/[id]/narrative/route';
import { GET as getTeacherStudentPaths } from '@/app/api/learning-path-v2/teacher/classes/[classId]/students/[studentId]/route';
import { GET as getAdminOverview } from '@/app/api/learning-path-v2/admin/overview/route';

describe('ACT Path 2.0 Role & Zero-Blocking Permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows an unbound student to generate paths with zero class-binding checks', async () => {
    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'unbound-stu-1', role: 'STUDENT', name: '新生' },
    });

    const res = await createPath(
      new Request('http://localhost/api/learning-path-v2', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entryMode: 'vessel', vesselKey: 'destroyer' }),
      }),
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as { path: { pathStatus: string } };
    expect(json.path.pathStatus).toBe('active');
    expect(mockPrisma.learningPath.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'unbound-stu-1',
          plannerVersion: 'act-path-v2',
          pathStatus: 'active',
        }),
      }),
    );
  });

  it('isolates teachers and admins in personal sandbox mode on /learning-path', async () => {
    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER', name: '张老师' },
    });

    const listRes = await getPaths();
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { isSandbox: boolean };
    expect(listJson.isSandbox).toBe(true);

    const createRes = await createPath(
      new Request('http://localhost/api/learning-path-v2', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entryMode: 'course-volume', volumeId: 'vol-2' }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { path: { pathStatus: string } };
    expect(created.path.pathStatus).toBe('sandbox');
  });

  it('rejects cross-class teacher inspection with 403 and allows own-class read-only view', async () => {
    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mockResolveTeacherAccess.mockResolvedValueOnce({
      ok: false,
      status: 403,
      error: '权限不足',
    });

    const forbidden = await getTeacherStudentPaths(
      new Request('http://localhost/api/learning-path-v2/teacher/classes/c-other/students/s1'),
      { params: Promise.resolve({ classId: 'c-other', studentId: 's1' }) },
    );
    expect(forbidden.status).toBe(403);

    mockResolveTeacherAccess.mockResolvedValueOnce({
      ok: true,
      classData: { id: 'c-own', name: '自动化2401', teacherId: 'teacher-1' },
      studentProfile: {
        userId: 's1',
        studentNumber: '2024001',
        user: { id: 's1', name: '李明', email: null },
      },
    });
    const allowed = await getTeacherStudentPaths(
      new Request('http://localhost/api/learning-path-v2/teacher/classes/c-own/students/s1'),
      { params: Promise.resolve({ classId: 'c-own', studentId: 's1' }) },
    );
    expect(allowed.status).toBe(200);
  });

  it('restricts admin overview to ADMIN only and keeps narrative endpoint silent 200 on LLM miss', async () => {
    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    const nonAdmin = await getAdminOverview(
      new Request('http://localhost/api/learning-path-v2/admin/overview'),
    );
    expect(nonAdmin.status).toBe(403);

    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'ADMIN' },
    });
    const adminOk = await getAdminOverview(
      new Request('http://localhost/api/learning-path-v2/admin/overview'),
    );
    expect(adminOk.status).toBe(200);

    const narrativeRes = await postNarrative(
      new Request('http://localhost/api/learning-path-v2/lp-1/narrative', { method: 'POST' }),
      { params: Promise.resolve({ id: 'lp-1' }) },
    );
    expect(narrativeRes.status).toBe(200);
    const narJson = (await narrativeRes.json()) as { status: string; narrative: unknown };
    expect(narJson).toEqual({ status: 'unavailable', narrative: null });
  });

  it('rejects unverified complete with 422 and allows zero-blocking skip without inflating percent', async () => {
    mockGetServerAuthSession.mockResolvedValue({
      user: { id: 'stu-1', role: 'STUDENT', name: '李明' },
    });
    const baseRow = {
      id: 'lp-v2-test-1',
      userId: 'stu-1',
      title: '055 主线',
      description: '测试路线',
      estimatedTime: 20,
      goalId: 'vessel:destroyer',
      plannerVersion: 'act-path-v2',
      pathStatus: 'active',
      currentNodeId: 'sim:destroyer:step-01',
      explanationPayload: null,
      createdAt: new Date('2026-11-30T00:00:00Z'),
      updatedAt: new Date('2026-11-30T00:00:00Z'),
      pathPayload: {
        schemaVersion: 'act-path-v2',
        entryMode: 'vessel',
        vesselKey: 'destroyer',
        archetype: 'pbl-engineering',
        sessionMinutes: 45,
        targetSkillUnitIds: ['su-01'],
        stages: [
          { stageId: 'stage-1', title: '阶段一', subtitle: '', order: 1, nodeIds: ['sim:destroyer:step-01', 'sim:destroyer:step-02'] },
        ],
        nodes: [
          {
            nodeId: 'sim:destroyer:step-01',
            assetId: 'sim:destroyer:step-01',
            kind: 'simulation_step',
            title: '055 驱逐舰 Step 1',
            href: '/simulations/destroyer?step=1',
            stageId: 'stage-1',
            stageTitle: '阶段一',
            skillUnitIds: ['su-01'],
            estimatedMinutes: 10,
            status: 'pending',
            vesselKey: 'destroyer',
            stepSequence: 1,
            referenceAids: [],
          },
          {
            nodeId: 'sim:destroyer:step-02',
            assetId: 'sim:destroyer:step-02',
            kind: 'simulation_step',
            title: '055 驱逐舰 Step 2',
            href: '/simulations/destroyer?step=2',
            stageId: 'stage-1',
            stageTitle: '阶段一',
            skillUnitIds: ['su-01'],
            estimatedMinutes: 10,
            status: 'pending',
            vesselKey: 'destroyer',
            stepSequence: 2,
            referenceAids: [],
          },
        ],
        completedNodeIds: [],
        skippedNodeIds: [],
        sessionWindowNodeIds: ['sim:destroyer:step-01'],
        signalBaselineEvidenceCount: 0,
        pendingEvolution: null,
        nextExtensionSuggestion: null,
      },
    };
    mockPrisma.learningPath.findFirst.mockResolvedValueOnce(baseRow as never);

    const rejected = await postNodeProgress(
      new Request('http://localhost/api/learning-path-v2/lp-v2-test-1/nodes/sim%3Adestroyer%3Astep-01/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'complete' }),
      }),
      { params: Promise.resolve({ id: 'lp-v2-test-1', nodeId: 'sim%3Adestroyer%3Astep-01' }) },
    );
    expect(rejected.status).toBe(422);

    mockPrisma.learningPath.findFirst.mockResolvedValueOnce(baseRow as never);
    const skippedRes = await postNodeProgress(
      new Request('http://localhost/api/learning-path-v2/lp-v2-test-1/nodes/sim%3Adestroyer%3Astep-01/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'skip' }),
      }),
      { params: Promise.resolve({ id: 'lp-v2-test-1', nodeId: 'sim%3Adestroyer%3Astep-01' }) },
    );
    expect(skippedRes.status).toBe(200);
    const skippedJson = (await skippedRes.json()) as {
      path: { progress: { completed: number; skipped: number; total: number; percent: number } };
    };
    expect(skippedJson.path.progress).toEqual({
      completed: 0,
      skipped: 1,
      total: 2,
      percent: 0,
    });
  });
});
