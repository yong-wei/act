import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import { resolveTeacherClassStudentWindow } from '@/lib/class-enrollment-window';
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
  { params }: { params: Promise<{ classId: string; studentId: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    const { classId, studentId } = await params;
    const url = new URL(request.url);
    const windowId = url.searchParams.get('windowId')?.trim() || null;

    const access = await resolveTeacherClassStudentWindow(prisma, {
      actorId: session.user.id,
      actorRole: session.user.role,
      classId,
      studentId,
      windowId,
      allowHistorical: true,
    });
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }
    const { classData, studentProfile } = access;
    const classSessionIds = access.window
      ? (await prisma.classSession.findMany({
          where: { classId },
          select: { id: true },
        })).map((item) => item.id)
      : undefined;

    const page = await listEvidenceTimeline({
      db: prisma,
      userId: studentId,
      filters: parseEvidenceTimelineFilters(url.searchParams),
      viewerRole: session.user.role === 'ADMIN' ? 'admin' : 'teacher',
      restrictedFallbackAction: {
        href: `/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/evidence`,
        label: '留在学生证据审核',
      },
      ...(access.window
        ? {
            window: {
              start: access.windowStart,
              end: access.windowEnd,
              classId,
              classSessionIds,
            },
          }
        : {}),
    });

    return NextResponse.json({
      student: {
        id: studentProfile.user.id,
        name: studentProfile.user.name || '未命名学生',
        email: studentProfile.user.email,
        studentNumber: studentProfile.studentNumber,
        classId,
        className: classData.name,
      },
      ...(access.window
        ? {
            scopeMode: access.accessMode === 'HISTORICAL' ? 'historical-window' : 'active-window',
            windowScope: {
              mode: access.accessMode,
              windowId: access.window.id,
              enrollmentStatus: access.window.status,
              windowStart: access.windowStart.toISOString(),
              windowEnd: access.windowEnd.toISOString(),
            },
          }
        : {}),
      ...page,
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[TeacherStudentEvidence] Error:', error);
    if (isDatabaseConnectivityError(error)) {
      return createDatabaseUnavailableResponse();
    }
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
