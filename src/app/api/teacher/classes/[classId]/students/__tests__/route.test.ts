import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const requestCumulativeLearnerReconciliation = vi.fn();
  const prisma = {
    class: {
      findFirst: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    classEnrollmentWindow: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    studentProfile: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
      updateMany: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  return {
    getServerSession: vi.fn(),
    requestCumulativeLearnerReconciliation,
    prisma,
  };
});

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('@/lib/data-governance/cumulative-snapshot-jobs', () => ({
  requestCumulativeLearnerReconciliation: mocks.requestCumulativeLearnerReconciliation,
}));

import { DELETE, POST } from '../route';

const context = { params: Promise.resolve({ classId: 'class-new' }) };

describe('/api/teacher/classes/[classId]/students membership writes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-new',
      name: '自动化 2401',
      teacherId: 'teacher-1',
      schoolId: 'school-1',
      isActive: true,
      teacher: { schoolId: 'school-1' },
    });
    mocks.prisma.user.findFirst.mockResolvedValue({
      id: 'student-1',
      name: '张同学',
      schoolId: 'school-1',
    });
    mocks.prisma.user.findUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
      if (where.id === 'student-1') {
        return { id: 'student-1', name: '张同学', schoolId: 'school-1', role: 'STUDENT' };
      }
      return { id: where.id, schoolId: 'school-1', role: 'TEACHER' };
    });
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-old',
        classId: 'class-old',
        studentUserId: 'student-1',
        teacherId: 'teacher-1',
        schoolId: 'school-1',
        status: 'ACTIVE',
        joinedAt: new Date('2026-09-01T00:00:00.000Z'),
        leftAt: null,
      },
    ]);
    mocks.prisma.classEnrollmentWindow.findFirst.mockResolvedValue({
      id: 'win-new',
      classId: 'class-new',
      studentUserId: 'student-1',
      teacherId: 'teacher-1',
      schoolId: 'school-1',
      status: 'ACTIVE',
      joinedAt: new Date('2026-10-01T00:00:00.000Z'),
      leftAt: null,
    });
    mocks.prisma.classEnrollmentWindow.update.mockImplementation(async ({ where, data }) => ({
      id: where.id,
      classId: 'class-old',
      studentUserId: 'student-1',
      teacherId: 'teacher-1',
      schoolId: 'school-1',
      joinedAt: new Date('2026-09-01T00:00:00.000Z'),
      ...data,
    }));
    mocks.prisma.classEnrollmentWindow.create.mockResolvedValue({
      id: 'win-new',
      classId: 'class-new',
      studentUserId: 'student-1',
      teacherId: 'teacher-1',
      schoolId: 'school-1',
      status: 'ACTIVE',
      joinedAt: new Date('2026-10-01T00:00:00.000Z'),
      leftAt: null,
    });
    mocks.prisma.studentProfile.findUnique.mockResolvedValue({
      classId: 'class-old',
    });
    mocks.prisma.studentProfile.findFirst.mockResolvedValue({
      userId: 'student-1',
      classId: 'class-new',
      user: { name: '张同学' },
    });
    mocks.prisma.$transaction.mockImplementation(async (callback) => callback(mocks.prisma));
    mocks.requestCumulativeLearnerReconciliation.mockResolvedValue(1);
  });

  it('persists old and new class reconciliation with a same-teacher transfer', async () => {
    const response = await POST(
      new Request('http://localhost/api/teacher/classes/class-new/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'student-1', allowSameTeacherTransfer: true }),
      }),
      context,
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.studentProfile.upsert).toHaveBeenCalledWith({
      where: { userId: 'student-1' },
      update: { classId: 'class-new', className: '自动化 2401' },
      create: {
        userId: 'student-1',
        classId: 'class-new',
        className: '自动化 2401',
      },
    });
    expect(mocks.requestCumulativeLearnerReconciliation).toHaveBeenCalledWith(
      mocks.prisma,
      {
        userId: 'student-1',
        classIds: ['class-old', 'class-new'],
        reason: 'class-membership:teacher-add',
      },
    );
  });

  it('rejects cross-teacher stealing with 409 when student is active in another teacher class', async () => {
    mocks.prisma.classEnrollmentWindow.findMany.mockResolvedValue([
      {
        id: 'win-foreign',
        classId: 'class-foreign',
        studentUserId: 'student-1',
        teacherId: 'teacher-other',
        schoolId: 'school-1',
        status: 'ACTIVE',
        joinedAt: new Date('2026-09-01T00:00:00.000Z'),
        leftAt: null,
      },
    ]);

    const response = await POST(
      new Request('http://localhost/api/teacher/classes/class-new/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'student-1', allowSameTeacherTransfer: true }),
      }),
      context,
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      code: 'cross-teacher-stealing-forbidden',
    });
    expect(mocks.prisma.studentProfile.upsert).not.toHaveBeenCalled();
  });

  it('fails a teacher transfer when the durable request cannot be written', async () => {
    mocks.requestCumulativeLearnerReconciliation.mockRejectedValue(
      new Error('durable request unavailable'),
    );

    const response = await POST(
      new Request('http://localhost/api/teacher/classes/class-new/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'student-1', allowSameTeacherTransfer: true }),
      }),
      context,
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: '添加失败' });
  });

  it('persists reconciliation in the same transaction when removing a member', async () => {
    const response = await DELETE(
      new Request(
        'http://localhost/api/teacher/classes/class-new/students?userId=student-1',
        { method: 'DELETE' },
      ),
      context,
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.studentProfile.updateMany).toHaveBeenCalledWith({
      where: { userId: 'student-1', classId: 'class-new' },
      data: { classId: null, className: null },
    });
    expect(mocks.requestCumulativeLearnerReconciliation).toHaveBeenCalledWith(
      mocks.prisma,
      {
        userId: 'student-1',
        classIds: ['class-new'],
        reason: 'class-membership:teacher-remove',
      },
    );
  });
});
