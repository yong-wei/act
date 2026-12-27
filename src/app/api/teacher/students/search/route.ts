import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Prisma } from '@prisma/client';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { hasClassEnrollmentWindowModel } from '@/lib/class-enrollment-window';

export const dynamic = 'force-dynamic';

/**
 * 搜索学生
 * GET /api/teacher/students/search?q=keyword&excludeClassId=xxx
 *
 * 严格教师隔离：
 * - 禁止空关键词全库导出（无关键词返回空数组）
 * - 禁止跨校检索与跨教师检索（不返回当前在其他教师班级中的学生）
 * - 仅可检索：同校且已在当前教师名下其他班级的学生，或同校未入班且精确匹配学号/登录名（>=4字符）的学生
 */
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim() ?? '';
    const excludeClassId = searchParams.get('excludeClassId')?.trim() ?? '';

    if (!excludeClassId) {
      return NextResponse.json({ error: '请提供班级ID' }, { status: 400 });
    }

    const classInfo = await prisma.class.findFirst({
      where: {
        id: excludeClassId,
        ...(session.user.role === 'TEACHER' ? { teacherId: session.user.id } : {}),
      },
      select: {
        id: true,
        schoolId: true,
        teacherId: true,
        teacher: { select: { schoolId: true } },
      },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    const effectiveSchoolId = classInfo.schoolId ?? classInfo.teacher?.schoolId ?? null;

    if (!query) {
      return NextResponse.json([]);
    }

    if (query.length < 2) {
      return NextResponse.json({ error: '搜索关键词至少2个字符' }, { status: 400 });
    }

    const isAdmin = session.user.role === 'ADMIN';
    const hasWindows = hasClassEnrollmentWindowModel(prisma);
    const exactMatchAllowed = query.length >= 4;

    const whereCondition: Prisma.UserWhereInput = isAdmin
      ? {
          role: 'STUDENT',
          isActive: true,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { loginName: { contains: query, mode: 'insensitive' } },
            { profile: { is: { studentNumber: { contains: query, mode: 'insensitive' } } } },
          ],
          AND: [
            {
              OR: [
                { profile: { is: null } },
                { profile: { is: { classId: null } } },
                { profile: { is: { classId: { not: excludeClassId } } } },
              ],
            },
          ],
        }
      : {
          role: 'STUDENT',
          isActive: true,
          ...(effectiveSchoolId ? { schoolId: effectiveSchoolId } : {}),
          AND: [
            // 绝对不能暴露当前在其他教师班级中的学生
            ...(hasWindows
              ? [
                  {
                    studentEnrollmentWindows: {
                      none: {
                        status: 'ACTIVE' as const,
                        leftAt: null,
                        OR: [
                          { classId: excludeClassId },
                          { teacherId: { not: session.user.id } },
                        ],
                      },
                    },
                  } satisfies Prisma.UserWhereInput,
                ]
              : []),
            {
              OR: [
                { profile: { is: null } },
                { profile: { is: { classId: null } } },
                {
                  profile: {
                    is: {
                      classId: { not: excludeClassId },
                      class: { is: { teacherId: session.user.id } },
                    },
                  },
                },
              ],
            },
            {
              OR: [
                // 1) 当前教师自己其他班级中的学生允许按姓名/学号/登录名检索
                ...(hasWindows
                  ? [
                      {
                        studentEnrollmentWindows: {
                          some: {
                            status: 'ACTIVE' as const,
                            leftAt: null,
                            teacherId: session.user.id,
                            classId: { not: excludeClassId },
                          },
                        },
                        OR: [
                          { name: { contains: query, mode: 'insensitive' as const } },
                          { loginName: { contains: query, mode: 'insensitive' as const } },
                          { profile: { is: { studentNumber: { contains: query, mode: 'insensitive' as const } } } },
                        ],
                      } satisfies Prisma.UserWhereInput,
                    ]
                  : [
                      {
                        profile: {
                          is: {
                            classId: { not: excludeClassId },
                            class: { is: { teacherId: session.user.id } },
                          },
                        },
                        OR: [
                          { name: { contains: query, mode: 'insensitive' as const } },
                          { loginName: { contains: query, mode: 'insensitive' as const } },
                          { profile: { is: { studentNumber: { contains: query, mode: 'insensitive' as const } } } },
                        ],
                      } satisfies Prisma.UserWhereInput,
                    ]),
                // 2) 未入班学生仅在 >= 4 字符时支持精确学号或登录名检索
                ...(exactMatchAllowed
                  ? [
                      {
                        ...(hasWindows
                          ? {
                              studentEnrollmentWindows: {
                                none: {
                                  status: 'ACTIVE' as const,
                                  leftAt: null,
                                },
                              },
                            }
                          : {
                              OR: [
                                { profile: { is: null } },
                                { profile: { is: { classId: null } } },
                              ],
                            }),
                        OR: [
                          { loginName: { equals: query, mode: 'insensitive' as const } },
                          { profile: { is: { studentNumber: { equals: query, mode: 'insensitive' as const } } } },
                        ],
                      } satisfies Prisma.UserWhereInput,
                    ]
                  : []),
              ],
            },
          ],
        };

    const students = await prisma.user.findMany({
      where: whereCondition,
      select: {
        id: true,
        name: true,
        loginName: true,
        profile: {
          select: {
            studentNumber: true,
            classId: true,
            className: true,
            class: {
              select: {
                teacherId: true,
              },
            },
          },
        },
      },
      take: 20,
      orderBy: { name: 'asc' },
    });

    const formattedStudents = students.map((student) => {
      const ownClass = student.profile?.class?.teacherId === session.user.id;
      return {
        id: student.id,
        name: student.name,
        email: null,
        loginName: student.loginName ?? null,
        studentNumber: student.profile?.studentNumber ?? null,
        currentClassId: ownClass ? student.profile?.classId ?? null : null,
        currentClassName: ownClass ? student.profile?.className ?? null : null,
      };
    });

    return NextResponse.json(formattedStudents);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error searching students:', error);
    return NextResponse.json({ error: '搜索失败' }, { status: 500 });
  }
}
