import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const prisma = {
    classSession: { findUnique: vi.fn() },
    studentState: { findUnique: vi.fn(), findFirst: vi.fn(), upsert: vi.fn() },
    user: { findUnique: vi.fn() },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  return {
    getServerSession: vi.fn(),
    prisma,
  };
});

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));
vi.mock('@/lib/prisma', () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/classroom-observability', () => ({ logClassroomEvent: vi.fn() }));
vi.mock('@/lib/nextjs-dynamic-error', () => ({ rethrowIfNextDynamicError: vi.fn() }));

import { GET, POST } from '../route';

describe('GET /api/session/[sessionId]/state?scope=student-view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$executeRaw.mockResolvedValue(1);
    mocks.prisma.$transaction.mockImplementation(async (fn: (tx: typeof mocks.prisma) => Promise<unknown>) => fn(mocks.prisma));
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({ teacherId: 'teacher-1', classId: 'class-1' });
    mocks.prisma.studentState.findUnique.mockResolvedValue({
      id: 'self-state',
      userId: 'student-1',
      itemId: 'student:unit14:state',
      stateKey: 'course',
      lessonKey: 'unit-1-4-time-frequency-views-v1',
      submittedAt: new Date('2026-07-16T00:00:00.000Z'),
      data: { kind: 'unit14_student_state', version: 1 },
      user: { id: 'student-1', name: '学生甲', email: 'student@example.test' },
    });
    mocks.prisma.studentState.findFirst.mockResolvedValue({
      id: 'teacher-state',
      userId: 'teacher-1',
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      lessonKey: 'unit-1-4-time-frequency-views-v1',
      submittedAt: new Date('2026-07-16T00:01:00.000Z'),
      data: { kind: 'teacher_sync_unit14', activeStepId: 'step-05' },
      user: { id: 'teacher-1', name: '教师甲', email: 'teacher@example.test' },
    });
  });

  it('returns teacher sync data without teacher identity fields', async () => {
    const response = await GET(
      new Request('http://localhost/api/session/session-1/state?scope=student-view&courseStateKey=course&teacherStateKey=teacher-sync'),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.teacherStates).toEqual([{
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      lessonKey: 'unit-1-4-time-frequency-views-v1',
      submittedAt: '2026-07-16T00:01:00.000Z',
      data: { kind: 'teacher_sync_unit14', activeStepId: 'step-05' },
    }]);
    expect(body.states[0]).toEqual(body.teacherStates[0]);
    expect(JSON.stringify(body.teacherStates)).not.toContain('teacher-1');
    expect(JSON.stringify(body.teacherStates)).not.toContain('教师甲');
    expect(JSON.stringify(body.teacherStates)).not.toContain('teacher@example.test');
  });
});

describe('POST /api/session/[sessionId]/state', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'student-1', role: 'STUDENT', profile: { classId: 'class-1' } },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: 'student-1',
      role: 'STUDENT',
      profile: null,
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({ teacherId: 'teacher-1', classId: 'class-1', status: 'ACTIVE' });
  });

  it('keeps live-state writes available while the session is active', async () => {
    mocks.prisma.studentState.upsert.mockResolvedValue({ id: 'state-1' });

    const response = await POST(
      new Request('http://localhost/api/session/session-1/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: 'student:unit14:state', data: { kind: 'unit14_student_state', version: 1 } }),
      }),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.studentState.upsert).toHaveBeenCalledTimes(1);
  });

  it('rejects live-state writes after the session has finished as a read-only context', async () => {
    mocks.prisma.classSession.findUnique.mockResolvedValue({ teacherId: 'teacher-1', classId: 'class-1', status: 'FINISHED' });

    const response = await POST(
      new Request('http://localhost/api/session/session-1/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: 'student:unit14:state', data: { kind: 'unit14_student_state', version: 1 } }),
      }),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );

    // live state 是课堂实时投影：闭课即只读，不再产生任何学生状态写入
    expect(response.status).toBe(410);
    expect(mocks.prisma.studentState.upsert).not.toHaveBeenCalled();
  });

  it('returns joinCode and teacherSync without student PII when scope=projection (P1-R2-05)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER', profile: null },
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({
      id: 'session-1',
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'ACTIVE',
      joinCode: '842910',
      currentItemId: 'step-05',
      currentStage: 'Participatory',
      plan: { title: '自动控制导论' },
      class: {
        name: '自动化241',
        students: [
          { user: { id: 'student-1', name: '张同学', email: 'zhang@example.test' } },
        ],
      },
    });
    mocks.prisma.studentState.findFirst.mockResolvedValue({
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      lessonKey: 'unit-1-1-see-the-full-picture',
      submittedAt: new Date('2026-12-17T08:00:00Z'),
      data: { activeStepId: 'step-05', activeBeatIndex: 1 },
    });

    const response = await GET(
      new Request('http://localhost/api/session/session-1/state?scope=projection'),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.projectionOnly).toBe(true);
    expect(body.session.joinCode).toBe('842910');
    expect(body.teacherSync.data.activeStepId).toBe('step-05');
    expect(body.roster).toBeUndefined();
    expect(body.presence).toBeUndefined();
    expect(body.courseStates).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain('张同学');
    expect(JSON.stringify(body)).not.toContain('zhang@example.test');
  });

  it('returns 409 conflict with server teacherSync when expectedUpdatedAt is stale (P1-02-B)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER', profile: null },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: 'teacher-1',
      role: 'TEACHER',
      profile: null,
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'ACTIVE',
    });
    mocks.prisma.studentState.findFirst.mockResolvedValue({
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      lessonKey: '1-1',
      submittedAt: new Date('2026-12-17T08:00:00Z'),
      data: { activeStepId: 'step-12', releasedStepIds: ['step-12'], updatedAt: 1500 },
    });

    const staleRes = await POST(
      new Request('http://localhost/api/session/session-1/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: 'teacher:course-sync',
          stateKey: 'teacher-sync',
          lessonKey: '1-1',
          expectedUpdatedAt: 1000,
          data: { activeStepId: 'step-01', releasedStepIds: [], updatedAt: 1600 },
        }),
      }),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );

    expect(staleRes.status).toBe(409);
    const conflictBody = await staleRes.json();
    expect(conflictBody.serverUpdatedAt).toBe(1500);
    expect(conflictBody.teacherSync.data.releasedStepIds).toEqual(['step-12']);
    expect(mocks.prisma.studentState.upsert).not.toHaveBeenCalled();

    mocks.prisma.studentState.upsert.mockResolvedValue({ id: 'teacher-sync-2' });
    const okRes = await POST(
      new Request('http://localhost/api/session/session-1/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: 'teacher:course-sync',
          stateKey: 'teacher-sync',
          lessonKey: '1-1',
          expectedUpdatedAt: 1500,
          data: { activeStepId: 'step-12', releasedStepIds: ['step-12'], countdownEndsAt: 9999, updatedAt: 1600 },
        }),
      }),
      { params: Promise.resolve({ sessionId: 'session-1' }) },
    );
    expect(okRes.status).toBe(200);
    expect(mocks.prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(mocks.prisma.$executeRaw).toHaveBeenCalledTimes(2);
    expect(mocks.prisma.studentState.upsert).toHaveBeenCalledTimes(1);
  });

  it('serializes concurrent teacher-sync transactions so the second writer sees updated state and fails with 409 (P1-02-B atomic CAS)', async () => {
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER', profile: null },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: 'teacher-1',
      role: 'TEACHER',
      profile: null,
    });
    mocks.prisma.classSession.findUnique.mockResolvedValue({
      teacherId: 'teacher-1',
      classId: 'class-1',
      status: 'ACTIVE',
    });

    let storedSync: { data: { activeStepId: string; releasedStepIds: string[]; updatedAt: number } } = {
      data: { activeStepId: 'step-01', releasedStepIds: [], updatedAt: 1000 },
    };
    let txChain = Promise.resolve();

    mocks.prisma.$transaction.mockImplementation((fn: (tx: typeof mocks.prisma) => Promise<unknown>) => {
      const run = txChain.then(() => fn(mocks.prisma));
      txChain = run.then(() => undefined, () => undefined);
      return run;
    });
    mocks.prisma.studentState.findFirst.mockImplementation(async () => ({
      itemId: 'teacher:course-sync',
      stateKey: 'teacher-sync',
      lessonKey: '1-1',
      submittedAt: new Date('2026-12-17T08:00:00Z'),
      data: storedSync.data,
    }));
    mocks.prisma.studentState.upsert.mockImplementation(async (args: { update?: { data?: typeof storedSync.data } }) => {
      if (args.update?.data) {
        storedSync = { data: args.update.data };
      }
      return { id: 'teacher-sync-saved', data: storedSync.data };
    });

    const [resA, resB] = await Promise.all([
      POST(
        new Request('http://localhost/api/session/session-1/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId: 'teacher:course-sync',
            stateKey: 'teacher-sync',
            lessonKey: '1-1',
            expectedUpdatedAt: 1000,
            data: { activeStepId: 'step-12', releasedStepIds: ['step-12'], updatedAt: 1500 },
          }),
        }),
        { params: Promise.resolve({ sessionId: 'session-1' }) },
      ),
      POST(
        new Request('http://localhost/api/session/session-1/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId: 'teacher:course-sync',
            stateKey: 'teacher-sync',
            lessonKey: '1-1',
            expectedUpdatedAt: 1000,
            data: { activeStepId: 'step-01', releasedStepIds: [], countdownEndsAt: 9000, updatedAt: 1600 },
          }),
        }),
        { params: Promise.resolve({ sessionId: 'session-1' }) },
      ),
    ]);

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(409);
    const conflictBody = await resB.json();
    expect(conflictBody.serverUpdatedAt).toBe(1500);
    expect(conflictBody.teacherSync.data.releasedStepIds).toEqual(['step-12']);
    expect(storedSync.data.releasedStepIds).toEqual(['step-12']);
    expect(mocks.prisma.studentState.upsert).toHaveBeenCalledTimes(1);
  });
});
