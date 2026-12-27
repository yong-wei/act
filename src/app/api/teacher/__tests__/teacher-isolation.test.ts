import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  getServerAuthSession: vi.fn(),
  prisma: {
    class: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    user: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    classEnrollmentWindow: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    studentProfile: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    virtualSimulationReport: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    lessonPlan: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    teachingResource: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    courseBasis: {
      findFirst: vi.fn(),
    },
    courseBasisDocumentVersion: {
      findMany: vi.fn(),
    },
    classSession: {
      findMany: vi.fn(),
    },
    interactionLog: {
      findMany: vi.fn(),
    },
    simulationRun: {
      findMany: vi.fn(),
    },
    learningFact: {
      findMany: vi.fn(),
    },
    studentStepResponse: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    evidenceOutbox: {
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/lib/data-governance/cumulative-snapshot-jobs', () => ({
  requestCumulativeLearnerReconciliation: vi.fn().mockResolvedValue(1),
  readCumulativeLearnerReconciliationStatus: vi.fn(),
}));

vi.mock('@/lib/data-governance/simulation-task-reconciliation', () => ({
  readSimulationTaskInputIdentityForScheduling: vi.fn().mockResolvedValue({ inputDigest: 'd1' }),
}));

import { GET as searchStudents } from '@/app/api/teacher/students/search/route';
import { POST as addStudentToClass } from '@/app/api/teacher/classes/[classId]/students/route';
import { GET as getExperimentReports } from '@/app/api/teacher/experiment-reports/route';
import { requireVesselReportAccess } from '@/features/ilab/course-report-review';
import { GET as getLessonPlan, POST as createLessonPlan } from '@/app/api/lesson-plans/route';
import { GET as getLessonPlanById } from '@/app/api/lesson-plans/[id]/route';
import { GET as getResources, POST as createResource } from '@/app/api/resources/route';
import { GET as getResourceById, PATCH as patchResourceById } from '@/app/api/resources/[id]/route';
import { POST as clonePreset } from '@/app/api/teacher/preset-lessons/clone/route';
import { POST as refreshPortrait } from '@/app/api/teacher/classes/[classId]/students/[studentId]/portrait-refresh/route';
import { POST as postIntervention } from '@/app/api/teacher/evidence-interventions/route';
import { createSmartLessonTask } from '@/lib/smart-lesson-plan/service';
import { loadScopedDataCenterData } from '@/lib/data-center/scoped-data-center';

describe('M2 Teacher Isolation & Resource Access Contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(mocks.prisma));
  });

  it('prevents full-DB student search dump and restricts teacher search to own/unassigned same-school candidates', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-a', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-a',
      schoolId: 'school-a',
      teacherId: 'teacher-a',
    });

    // Empty query returns [] without hitting prisma.user.findMany
    const emptyRes = await searchStudents(
      new Request('http://localhost/api/teacher/students/search?excludeClassId=class-a'),
    );
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual([]);
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled();

    // Query with >= 4 chars applies strict enrollmentWindows.none filter & schoolId filter
    mocks.prisma.user.findMany.mockResolvedValue([
      {
        id: 'stu-unassigned',
        name: '未分班同学',
        loginName: 'hd20240099',
        profile: { studentNumber: '20240099', classId: null, className: null, class: null },
      },
    ]);
    const res = await searchStudents(
      new Request('http://localhost/api/teacher/students/search?q=20240099&excludeClassId=class-a'),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual([
      {
        id: 'stu-unassigned',
        name: '未分班同学',
        email: null,
        loginName: 'hd20240099',
        studentNumber: '20240099',
        currentClassId: null,
        currentClassName: null,
      },
    ]);
    expect(mocks.prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          schoolId: 'school-a',
          AND: expect.arrayContaining([
            expect.objectContaining({
              studentEnrollmentWindows: {
                none: expect.objectContaining({
                  status: 'ACTIVE',
                  leftAt: null,
                }),
              },
            }),
          ]),
        }),
      }),
    );
  });

  it('rejects cross-teacher student stealing with 409 on POST /api/teacher/classes/[classId]/students', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-b', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-b',
      name: 'B班',
      teacherId: 'teacher-b',
      schoolId: 'school-a',
      isActive: true,
    });
    mocks.prisma.user.findFirst.mockResolvedValue({
      id: 'student-1',
      name: '张三',
      schoolId: 'school-a',
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: 'student-1',
      schoolId: 'school-a',
      role: 'STUDENT',
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-a',
        classId: 'class-a',
        studentUserId: 'student-1',
        teacherId: 'teacher-a',
        schoolId: 'school-a',
        status: 'ACTIVE',
        joinedAt: new Date('2026-09-01T00:00:00Z'),
        leftAt: null,
      },
    ]);

    const res = await addStudentToClass(
      new Request('http://localhost/api/teacher/classes/class-b/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'student-1' }),
      }),
      { params: Promise.resolve({ classId: 'class-b' }) },
    );

    expect(res.status).toBe(409);
  });

  it('blocks unassigned iLab experiment reports from unrelated teachers', async () => {
    mocks.getServerAuthSession.mockResolvedValue({
      user: { id: 'teacher-a', role: 'TEACHER' },
    });
    mocks.prisma.class.findMany.mockResolvedValue([{ id: 'class-a', name: 'A班' }]);
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([]);
    mocks.prisma.virtualSimulationReport.findMany.mockResolvedValue([
      {
        id: 'rep-orphan-ilab',
        userId: 'ilab-orphan',
        clientRef: 'ref-1',
        experimentKey: 'cruise',
        experimentVersion: 'v1',
        status: 'submitted',
        revision: 1,
        classId: null,
        reviewerId: null,
        title: '实验报告',
        score: 80,
        maxScore: 100,
        stepScores: {},
        teacherFeedback: null,
        reviewedAt: null,
        finalizedAt: null,
        createdAt: new Date('2026-09-10T00:00:00Z'),
        updatedAt: new Date('2026-09-10T00:00:00Z'),
        user: { name: '独立iLab学生' },
      },
    ]);

    const listRes = await getExperimentReports(
      new NextRequest('http://localhost/api/teacher/experiment-reports'),
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.reports).toEqual([]);

    // Direct report review access for unassigned iLab report throws 404
    mocks.prisma.virtualSimulationReport.findUnique.mockResolvedValue({
      id: 'rep-orphan-ilab',
      userId: 'ilab-orphan',
      clientRef: 'ref-1',
      classId: null,
      reviewerId: null,
      createdAt: new Date('2026-09-10T00:00:00Z'),
    });
    mocks.prisma.classEnrollmentWindow.findFirst.mockResolvedValue(null);

    await expect(
      requireVesselReportAccess({ id: 'teacher-a', role: 'TEACHER' }, 'rep-orphan-ilab', true),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('enforces LessonPlan and TeachingResource teacher isolation while keeping teacherOnly=false readable', async () => {
    // 1) GET /api/lesson-plans/[id]: unauthenticated -> 401; non-owner private -> 403; public -> omits email
    mocks.getServerSession.mockResolvedValueOnce(null);
    expect(
      (await getLessonPlanById(new Request('http://localhost'), { params: Promise.resolve({ id: 'lp-1' }) })).status,
    ).toBe(401);

    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'teacher-b', role: 'TEACHER' } });
    mocks.prisma.lessonPlan.findUnique.mockResolvedValueOnce({
      id: 'lp-1',
      authorId: 'teacher-a',
      isPublic: false,
      isPreset: false,
      author: { name: '张老师', email: 'a@just.edu.cn' },
      items: [],
    });
    expect(
      (await getLessonPlanById(new Request('http://localhost'), { params: Promise.resolve({ id: 'lp-1' }) })).status,
    ).toBe(403);

    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'teacher-b', role: 'TEACHER' } });
    mocks.prisma.lessonPlan.findUnique.mockResolvedValueOnce({
      id: 'lp-pub',
      authorId: 'teacher-a',
      isPublic: true,
      isPreset: false,
      author: { name: '张老师', email: 'secret@just.edu.cn' },
      items: [],
    });
    const publicPlanRes = await getLessonPlanById(new Request('http://localhost'), {
      params: Promise.resolve({ id: 'lp-pub' }),
    });
    expect(publicPlanRes.status).toBe(200);
    const publicPlan = await publicPlanRes.json();
    expect(publicPlan.author).toEqual({ name: '张老师' });

    // POST /api/lesson-plans rejects STUDENT
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'stu-1', role: 'STUDENT' } });
    expect(
      (await createLessonPlan(new Request('http://localhost', { method: 'POST', body: '{}' }))).status,
    ).toBe(403);

    // 2) GET /api/resources?includeTeacherOnly=true blocks student bypass & cross-teacher teacherOnly
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'stu-1', role: 'STUDENT' } });
    mocks.prisma.teachingResource.findMany.mockResolvedValueOnce([]);
    await getResources(new Request('http://localhost/api/resources?includeTeacherOnly=true'));
    expect(mocks.prisma.teachingResource.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ teacherOnly: false }),
      }),
    );

    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'teacher-b', role: 'TEACHER' } });
    mocks.prisma.teachingResource.findMany.mockResolvedValueOnce([]);
    await getResources(new Request('http://localhost/api/resources?includeTeacherOnly=true'));
    expect(mocks.prisma.teachingResource.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ teacherOnly: false }, { teacherOnly: true, authorId: 'teacher-b' }],
        }),
      }),
    );

    // POST /api/resources rejects STUDENT
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'stu-1', role: 'STUDENT' } });
    expect(
      (await createResource(new Request('http://localhost', { method: 'POST', body: '{}' }))).status,
    ).toBe(403);

    // GET /api/resources/[id] keeps teacherOnly=false readable, blocks teacherOnly=true cross-teacher
    mocks.prisma.teachingResource.findUnique.mockResolvedValueOnce({
      id: 'res-public',
      teacherOnly: false,
      authorId: 'teacher-a',
    });
    expect(
      (await getResourceById(new Request('http://localhost'), { params: Promise.resolve({ id: 'res-public' }) })).status,
    ).toBe(200);

    mocks.prisma.teachingResource.findUnique.mockResolvedValueOnce({
      id: 'res-private',
      teacherOnly: true,
      authorId: 'teacher-a',
    });
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'teacher-b', role: 'TEACHER' } });
    expect(
      (await getResourceById(new Request('http://localhost'), { params: Promise.resolve({ id: 'res-private' }) })).status,
    ).toBe(403);

    // PATCH /api/resources/[id] rejects cross-teacher edit
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'teacher-b', role: 'TEACHER' } });
    mocks.prisma.teachingResource.findUnique.mockResolvedValueOnce({
      id: 'res-1',
      authorId: 'teacher-a',
    });
    expect(
      (await patchResourceById(
        new Request('http://localhost', { method: 'PATCH', body: JSON.stringify({ displayName: 'hijack' }) }),
        { params: Promise.resolve({ id: 'res-1' }) },
      )).status,
    ).toBe(403);

    // POST /api/teacher/preset-lessons/clone rejects STUDENT
    mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'stu-1', role: 'STUDENT' } });
    expect(
      (await clonePreset(new Request('http://localhost', { method: 'POST', body: '{}' }))).status,
    ).toBe(403);

    // Keep unused import check satisfied
    expect(getLessonPlan).toBeTypeOf('function');
  });

  it('rejects cross-teacher selectedClassId in SmartLessonTask and scopes DataCenter to teacher classes', async () => {
    mocks.prisma.courseBasis.findFirst.mockResolvedValue({ id: 'basis-1', ownerId: 'teacher-a' });
    mocks.prisma.courseBasisDocumentVersion.findMany.mockResolvedValue([{ id: 'ver-1' }]);
    mocks.prisma.class.findFirst.mockResolvedValue(null); // class-b is NOT owned by teacher-a

    await expect(
      createSmartLessonTask(mocks.prisma as never, {
        actor: { id: 'teacher-a', role: 'TEACHER' },
        courseBasisId: 'basis-1',
        topic: 'PID控制',
        audience: '大三',
        durationMinutes: 45,
        sourceVersionIds: ['ver-1'],
        knowledgePoints: [{ content: 'PID比例项', origin: 'TEACHER_CREATED', sourceBindings: [] }],
        goals: [{ content: '理解PID参数影响', origin: 'TEACHER_CREATED', sourceBindings: [] }],
        selectedClassId: 'class-b',
      }),
    ).rejects.toMatchObject({
      code: 'selected-class-not-authorized',
      status: 403,
    });

    // Data center for teacher returns ONLY that teacher's class student count (never platform total)
    mocks.prisma.class.findMany.mockResolvedValue([{ id: 'class-a' }]);
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        studentUserId: 'stu-1',
        classId: 'class-a',
        joinedAt: new Date('2026-09-01T00:00:00Z'),
        leftAt: null,
        status: 'ACTIVE',
      },
      {
        studentUserId: 'stu-2',
        classId: 'class-a',
        joinedAt: new Date('2026-09-01T00:00:00Z'),
        leftAt: null,
        status: 'ACTIVE',
      },
    ]);
    mocks.prisma.classSession.findMany.mockResolvedValue([]);
    mocks.prisma.interactionLog.findMany.mockResolvedValue([]);
    mocks.prisma.simulationRun.findMany.mockResolvedValue([]);
    mocks.prisma.learningFact.findMany.mockResolvedValue([]);
    mocks.prisma.studentStepResponse.findMany.mockResolvedValue([]);

    const scopedData = await loadScopedDataCenterData({
      userId: 'teacher-a',
      role: 'teacher',
    });
    expect(scopedData._meta.sourceQuality).toBe('real');
    expect(scopedData.userScale).toEqual({
      teachers: 1,
      students: 2,
      admins: 0,
    });
  });

  it('rejects portrait-refresh and evidence-interventions mutations on HISTORICAL student windows with 409', async () => {
    mocks.getServerAuthSession.mockResolvedValue({
      user: { id: 'teacher-a', role: 'TEACHER' },
    });
    mocks.prisma.class.findUnique.mockResolvedValue({
      id: 'class-a',
      name: 'A班',
      teacherId: 'teacher-a',
      isActive: true,
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-a',
        classId: 'class-a',
        studentUserId: 'student-1',
        teacherId: 'teacher-a',
        status: 'TRANSFERRED',
        joinedAt: new Date('2026-09-01T00:00:00Z'),
        leftAt: new Date('2026-10-01T00:00:00Z'),
        snapshot: null,
        student: { id: 'student-1', name: '张三', email: null, profile: { studentNumber: '20240001' } },
      },
    ]);

    const refreshRes = await refreshPortrait(
      new Request('http://localhost/api/teacher/classes/class-a/students/student-1/portrait-refresh', {
        method: 'POST',
        body: '{}',
      }),
      { params: Promise.resolve({ classId: 'class-a', studentId: 'student-1' }) },
    );
    expect(refreshRes.status).toBe(409);

    const interventionRes = await postIntervention(
      new Request('http://localhost/api/teacher/evidence-interventions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'feedback',
          surface: 'report-ledger',
          studentId: 'student-1',
          classId: 'class-a',
          sourceEvidenceRefs: ['LearningFact:fact-1'],
        }),
      }),
    );
    expect(interventionRes.status).toBe(409);
  });
});
