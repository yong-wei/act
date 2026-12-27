import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import {
  hasClassEnrollmentWindowModel,
  resolveTeacherClassStudentWindow,
} from '@/lib/class-enrollment-window';
import {
  listEvidenceTimeline,
  parseEvidenceTimelineFilters,
} from '@/lib/data-governance/evidence-timeline';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';
import { createDatabaseUnavailableResponse, isDatabaseConnectivityError } from '@/lib/service-availability';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }
    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { studentId } = await params;
    const url = new URL(request.url);
    const requestedClassId = url.searchParams.get('classId')?.trim() || null;

    if (hasClassEnrollmentWindowModel(prisma)) {
      let targetClassId = requestedClassId;
      let targetWindowId: string | null = null;
      if (!targetClassId) {
        const candidateWindow = await prisma.classEnrollmentWindow.findFirst({
          where: {
            studentUserId: studentId,
            ...(session.user.role === 'TEACHER' ? { teacherId: session.user.id } : {}),
          },
          orderBy: [{ leftAt: 'asc' }, { joinedAt: 'desc' }],
          select: { id: true, classId: true },
        });
        if (!candidateWindow) {
          return NextResponse.json({ error: '学生不在可诊断班级中' }, { status: 404 });
        }
        targetClassId = candidateWindow.classId;
        targetWindowId = candidateWindow.id;
      }

      const access = await resolveTeacherClassStudentWindow(prisma, {
        actorId: session.user.id,
        actorRole: session.user.role,
        classId: targetClassId,
        studentId,
        windowId: targetWindowId,
        allowHistorical: true,
      });
      if (!access.ok) {
        return NextResponse.json({ error: access.error }, { status: access.status });
      }
      const classSessionIds = (await prisma.classSession.findMany({
        where: { classId: access.classData.id },
        select: { id: true },
      })).map((item) => item.id);

      const page = await listEvidenceTimeline({
        db: prisma,
        userId: studentId,
        filters: parseEvidenceTimelineFilters(url.searchParams),
        viewerRole: session.user.role === 'ADMIN' ? 'admin' : 'teacher',
        restrictedFallbackAction: {
          href: `/teacher/classes/${encodeURIComponent(access.classData.id)}/students/${encodeURIComponent(studentId)}/evidence`,
          label: '留在学生证据审核',
        },
        window: {
          start: access.windowStart,
          end: access.windowEnd,
          classId: access.classData.id,
          classSessionIds,
        },
      });

      return NextResponse.json({
        student: {
          id: access.studentProfile.user.id,
          name: access.studentProfile.user.name || '未命名学生',
          email: access.studentProfile.user.email,
          studentNumber: access.studentProfile.studentNumber,
          classId: access.classData.id,
          className: access.classData.name,
        },
        scopeMode: access.accessMode === 'HISTORICAL' ? 'historical-window' : 'active-window',
        windowScope: {
          mode: access.accessMode,
          windowId: access.window?.id ?? null,
          enrollmentStatus: access.window?.status ?? 'ACTIVE',
          windowStart: access.windowStart.toISOString(),
          windowEnd: access.windowEnd.toISOString(),
        },
        ...page,
      });
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: studentId },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            teacherId: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!studentProfile?.class) {
      return NextResponse.json({ error: '学生不在可诊断班级中' }, { status: 404 });
    }

    if (studentProfile.class.teacherId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const page = await listEvidenceTimeline({
      db: prisma,
      userId: studentId,
      filters: parseEvidenceTimelineFilters(url.searchParams),
      viewerRole: session.user.role === 'ADMIN' ? 'admin' : 'teacher',
      restrictedFallbackAction: {
        href: `/teacher/students/${encodeURIComponent(studentId)}/evidence`,
        label: '留在学生证据审核',
      },
    });

    return NextResponse.json({
      student: {
        id: studentProfile.user.id,
        name: studentProfile.user.name || '未命名学生',
        email: studentProfile.user.email,
        studentNumber: studentProfile.studentNumber,
        classId: studentProfile.class.id,
        className: studentProfile.class.name,
      },
      ...page,
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[TeacherLegacyStudentEvidence] Error:', error);
    if (isDatabaseConnectivityError(error)) {
      return createDatabaseUnavailableResponse();
    }
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
