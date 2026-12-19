import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { classroomAuthenticationResponse } from '@/features/classroom/session';
import {
  authorizeClassroomSessionAccess,
  isClassroomTeacherOrAdmin,
} from '@/features/classroom/session/access-policy';
import {
  readClassroomPulseSummary,
  recordClassroomPulse,
  type ClassroomPulseKind,
} from '@/features/classroom/session/adapters/pulse-window';
import { readLatestTeacherSync } from '@/features/classroom/session/adapters/prisma-state-runtime';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  props: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await props.params;
  try {
    const auth = await getServerSession(authOptions);
    if (!auth?.user?.id) {
      return classroomAuthenticationResponse(auth?.error);
    }

    const body = (await request.json().catch(() => ({}))) as { kind?: string; stepId?: string };
    const kind: ClassroomPulseKind | null =
      body.kind === 'confused' ? 'confused' : body.kind === 'understood' ? 'understood' : null;
    if (!kind) {
      return NextResponse.json({ error: 'Invalid pulse kind' }, { status: 400 });
    }

    const classSession = await prisma.classSession.findUnique({
      where: { id: sessionId },
      select: { id: true, status: true, teacherId: true, classId: true, currentItemId: true },
    });
    if (!classSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    if (classSession.status === 'FINISHED') {
      return NextResponse.json({ error: 'Session is finished; pulse is closed' }, { status: 409 });
    }

    const access = authorizeClassroomSessionAccess({
      session: classSession,
      actor: {
        id: auth.user.id,
        role: auth.user.role,
        profile: auth.user.profile ?? null,
      },
      operation: 'read',
    });
    if (!access.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const teacherSync = await readLatestTeacherSync(sessionId);
    const syncData = teacherSync?.data && typeof teacherSync.data === 'object' && !Array.isArray(teacherSync.data)
      ? (teacherSync.data as Record<string, unknown>)
      : {};
    const authoritativeStepId =
      (typeof syncData.activeStepId === 'string' && syncData.activeStepId.trim())
      || (typeof syncData.currentStepId === 'string' && syncData.currentStepId.trim())
      || classSession.currentItemId
      || null;
    const requestedStepId = typeof body.stepId === 'string' && body.stepId.trim() ? body.stepId.trim() : null;
    const stepId =
      syncData.openBrowse === true && requestedStepId
        ? requestedStepId
        : authoritativeStepId ?? requestedStepId;

    const summary = await recordClassroomPulse({
      sessionId,
      userId: auth.user.id,
      kind,
      stepId,
    });
    return NextResponse.json({ ok: true, pulse: summary });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Classroom pulse] POST error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(
  request: Request,
  props: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await props.params;
  try {
    const auth = await getServerSession(authOptions);
    if (!auth?.user?.id) {
      return classroomAuthenticationResponse(auth?.error);
    }
    if (!isClassroomTeacherOrAdmin(auth.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { searchParams } = new URL(request.url);
    const rawStepId = searchParams.get('stepId')?.trim() || null;
    const [classSession, teacherSync] = await Promise.all([
      prisma.classSession.findUnique({
        where: { id: sessionId },
        select: { currentItemId: true },
      }),
      readLatestTeacherSync(sessionId),
    ]);
    const syncData = teacherSync?.data && typeof teacherSync.data === 'object' && !Array.isArray(teacherSync.data)
      ? (teacherSync.data as Record<string, unknown>)
      : {};
    const authoritativeStepId =
      (typeof syncData.activeStepId === 'string' && syncData.activeStepId.trim())
      || (typeof syncData.currentStepId === 'string' && syncData.currentStepId.trim())
      || classSession?.currentItemId
      || null;
    const resolvedStepId = syncData.openBrowse === true && rawStepId
      ? rawStepId
      : authoritativeStepId;
    const summary = await readClassroomPulseSummary(sessionId, 60, undefined, resolvedStepId);
    return NextResponse.json({ pulse: summary });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Classroom pulse] GET error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
