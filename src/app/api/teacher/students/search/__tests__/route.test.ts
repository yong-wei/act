import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const findMany = vi.fn();
  const classFindFirst = vi.fn();
  const classEnrollmentFindFirst = vi.fn();
  const getServerSession = vi.fn();

  return {
    prisma: {
      user: {
        findMany,
      },
      class: {
        findFirst: classFindFirst,
      },
      classEnrollmentWindow: {
        findFirst: classEnrollmentFindFirst,
      },
    },
    getServerSession,
  };
});

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prisma,
}));

vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

import { GET } from '../route';

describe('GET /api/teacher/students/search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerSession.mockResolvedValue({
      user: { id: 'teacher-1', role: 'TEACHER' },
    });
    mocks.prisma.class.findFirst.mockResolvedValue({
      id: 'class-1',
      schoolId: 'school-1',
      teacherId: 'teacher-1',
      teacher: { schoolId: 'school-1' },
    });
    mocks.prisma.user.findMany.mockResolvedValue([]);
  });

  it('returns an empty list without querying users when q is omitted (no full-directory export)', async () => {
    const response = await GET(
      new Request('http://localhost/api/teacher/students/search?excludeClassId=class-1'),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([]);
    expect(mocks.prisma.class.findFirst).toHaveBeenCalledWith({
      where: { id: 'class-1', teacherId: 'teacher-1' },
      select: {
        id: true,
        schoolId: true,
        teacherId: true,
        teacher: { select: { schoolId: true } },
      },
    });
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('scopes teacher search to same school, excludes cross-teacher students, and restricts unassigned lookup to exact match (>= 4 chars)', async () => {
    await GET(
      new Request('http://localhost/api/teacher/students/search?q=20240001&excludeClassId=class-1'),
    );

    expect(mocks.prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        role: 'STUDENT',
        isActive: true,
        schoolId: 'school-1',
        AND: expect.arrayContaining([
          {
            studentEnrollmentWindows: {
              none: {
                status: 'ACTIVE',
                leftAt: null,
                OR: [
                  { classId: 'class-1' },
                  { teacherId: { not: 'teacher-1' } },
                ],
              },
            },
          },
          {
            OR: expect.arrayContaining([
              expect.objectContaining({
                studentEnrollmentWindows: {
                  some: {
                    status: 'ACTIVE',
                    leftAt: null,
                    teacherId: 'teacher-1',
                    classId: { not: 'class-1' },
                  },
                },
                OR: [
                  { name: { contains: '20240001', mode: 'insensitive' } },
                  { loginName: { contains: '20240001', mode: 'insensitive' } },
                  { profile: { is: { studentNumber: { contains: '20240001', mode: 'insensitive' } } } },
                ],
              }),
              expect.objectContaining({
                studentEnrollmentWindows: {
                  none: {
                    status: 'ACTIVE',
                    leftAt: null,
                  },
                },
                OR: [
                  { loginName: { equals: '20240001', mode: 'insensitive' } },
                  { profile: { is: { studentNumber: { equals: '20240001', mode: 'insensitive' } } } },
                ],
              }),
            ]),
          },
        ]),
      }),
    }));
  });

  it('redacts student email and foreign class names from search results', async () => {
    mocks.prisma.user.findMany.mockResolvedValue([
      {
        id: 'stu-own',
        name: '自己班学生',
        loginName: 'just20240001',
        profile: {
          studentNumber: '20240001',
          classId: 'class-own-2',
          className: '控制二班',
          class: { teacherId: 'teacher-1' },
        },
      },
      {
        id: 'stu-unassigned',
        name: '未入班学生',
        loginName: 'just20240002',
        profile: {
          studentNumber: '20240002',
          classId: null,
          className: null,
          class: null,
        },
      },
    ]);

    const response = await GET(
      new Request('http://localhost/api/teacher/students/search?q=2024&excludeClassId=class-1'),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual([
      {
        id: 'stu-own',
        name: '自己班学生',
        email: null,
        loginName: 'just20240001',
        studentNumber: '20240001',
        currentClassId: 'class-own-2',
        currentClassName: '控制二班',
      },
      {
        id: 'stu-unassigned',
        name: '未入班学生',
        email: null,
        loginName: 'just20240002',
        studentNumber: '20240002',
        currentClassId: null,
        currentClassName: null,
      },
    ]);
  });

  it('rejects a one-character q instead of silently returning an empty list', async () => {
    const response = await GET(
      new Request('http://localhost/api/teacher/students/search?q=l&excludeClassId=class-1'),
    );

    expect(response.status).toBe(400);
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('requires a class context before returning candidate students', async () => {
    const response = await GET(
      new Request('http://localhost/api/teacher/students/search'),
    );

    expect(response.status).toBe(400);
    expect(mocks.prisma.class.findFirst).not.toHaveBeenCalled();
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('rejects classes outside the current teacher scope', async () => {
    mocks.prisma.class.findFirst.mockResolvedValue(null);

    const response = await GET(
      new Request('http://localhost/api/teacher/students/search?excludeClassId=foreign-class'),
    );

    expect(response.status).toBe(404);
    expect(mocks.prisma.user.findMany).not.toHaveBeenCalled();
  });
});
