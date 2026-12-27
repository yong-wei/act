import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { requestCumulativeLearnerReconciliation } from '@/lib/data-governance/cumulative-snapshot-jobs';
import {
  ClassEnrollmentWindowError,
  closeClassEnrollmentWindow,
  hasClassEnrollmentWindowModel,
  listClassWindowRoster,
  openClassEnrollmentWindow,
} from '@/lib/class-enrollment-window';

export const dynamic = 'force-dynamic';

/**
 * 班级学生管理 API
 *
 * POST /api/teacher/classes/[classId]/students - 添加学生到班级
 * DELETE /api/teacher/classes/[classId]/students - 从班级移除学生（关闭当前时间窗并冻结快照）
 * GET /api/teacher/classes/[classId]/students - 获取班级学生列表（支持 ?includeHistorical=true）
 */

// 添加学生到班级
export async function POST(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;
    const body = await request.json();
    const { userId, allowSameTeacherTransfer } = body as {
      userId?: string;
      allowSameTeacherTransfer?: boolean;
    };

    if (!userId) {
      return NextResponse.json({ error: '请提供学生ID' }, { status: 400 });
    }

    // 验证班级属于当前教师（ADMIN 可管理）
    const classInfo = await prisma.class.findFirst({
      where: {
        id: classId,
        ...(session.user.role === 'ADMIN' ? {} : { teacherId: session.user.id }),
      },
      select: {
        id: true,
        name: true,
        teacherId: true,
        schoolId: true,
        isActive: true,
        teacher: { select: { schoolId: true } },
      },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    if (!classInfo.isActive) {
      return NextResponse.json({ error: '班级已归档，不能添加新学生' }, { status: 409 });
    }

    // 验证用户存在且是学生
    const student = await prisma.user.findFirst({
      where: {
        id: userId,
        role: 'STUDENT',
      },
      select: {
        id: true,
        name: true,
        schoolId: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: '学生不存在' }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const opened = await openClassEnrollmentWindow(tx, {
        classData: {
          ...classInfo,
          schoolId: classInfo.schoolId ?? classInfo.teacher?.schoolId ?? null,
        },
        studentUserId: userId,
        allowSameTeacherTransfer: Boolean(allowSameTeacherTransfer),
        allowCrossTeacherTransfer: false,
        endedReason: 'teacher-transfer',
        endedById: session.user.id,
      });
      if (opened.status === 'already-active') {
        return { alreadyActive: true };
      }
      await requestCumulativeLearnerReconciliation(tx, {
        userId,
        classIds: [opened.previousClassId, classId].filter(
          (candidate): candidate is string => typeof candidate === 'string',
        ),
        reason: 'class-membership:teacher-add',
      });
      return { alreadyActive: false };
    });

    if (result.alreadyActive) {
      return NextResponse.json({ error: '该学生已在此班级中' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `已将 ${student.name} 添加到班级`,
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    if (error instanceof ClassEnrollmentWindowError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error('Error adding student to class:', error);
    return NextResponse.json({ error: '添加失败' }, { status: 500 });
  }
}

// 从班级移除学生
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: '请提供学生ID' }, { status: 400 });
    }

    const classInfo = await prisma.class.findFirst({
      where: {
        id: classId,
        ...(session.user.role === 'ADMIN' ? {} : { teacherId: session.user.id }),
      },
      select: { id: true },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    const studentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });

    const removed = await prisma.$transaction(async (tx) => {
      if (hasClassEnrollmentWindowModel(tx)) {
        const activeWindow = await tx.classEnrollmentWindow.findFirst({
          where: {
            classId,
            studentUserId: userId,
            status: 'ACTIVE',
            leftAt: null,
          },
          select: { id: true },
        });
        if (!activeWindow) return false;
      } else {
        const currentProfile = await tx.studentProfile.findFirst({
          where: { userId, classId },
          select: { id: true },
        });
        if (!currentProfile) return false;
      }

      await closeClassEnrollmentWindow(tx, {
        classId,
        studentUserId: userId,
        status: 'REMOVED',
        endedReason: 'teacher-remove',
        endedById: session.user.id,
      });
      await requestCumulativeLearnerReconciliation(tx, {
        userId,
        classIds: [classId],
        reason: 'class-membership:teacher-remove',
      });
      return true;
    });

    if (!removed) {
      return NextResponse.json({ error: '该学生不在此班级中' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `已将 ${studentUser?.name ?? '该学生'} 从班级移除`,
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error removing student from class:', error);
    return NextResponse.json({ error: '移除失败' }, { status: 500 });
  }
}

// 获取班级学生列表
export async function GET(
  request: Request,
  { params }: { params: Promise<{ classId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;
    const includeHistoricalParam = new URL(request.url).searchParams.get('includeHistorical');

    const classInfo = await prisma.class.findFirst({
      where: {
        id: classId,
        ...(session.user.role === 'ADMIN' ? {} : { teacherId: session.user.id }),
      },
      select: { id: true, isActive: true },
    });

    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在或无权限' }, { status: 404 });
    }

    const includeHistorical = includeHistoricalParam === 'true'
      ? true
      : includeHistoricalParam === 'false'
        ? false
        : !classInfo.isActive;

    const roster = (await listClassWindowRoster(prisma, classId, { includeHistorical }))
      .sort((left, right) => (left.studentNumber ?? '').localeCompare(right.studentNumber ?? '', 'zh-CN', { numeric: true }));

    const formattedStudents = roster.map((entry) => ({
      id: entry.userId,
      windowId: entry.windowId,
      name: entry.name,
      email: entry.email,
      studentNumber: entry.studentNumber,
      techScore: entry.accessMode === 'ACTIVE' ? (entry.techScore ?? 0) : entry.techScore,
      ethicsScore: entry.accessMode === 'ACTIVE' ? (entry.ethicsScore ?? 100) : entry.ethicsScore,
      accessMode: entry.accessMode,
      enrollmentStatus: entry.status,
      joinedAt: entry.joinedAt.toISOString(),
      leftAt: entry.leftAt?.toISOString() ?? null,
    }));

    return NextResponse.json(formattedStudents);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Error getting class students:', error);
    return NextResponse.json({ error: '获取失败' }, { status: 500 });
  }
}
