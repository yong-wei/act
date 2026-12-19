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
  buildProjectionTelemetrySnapshot,
  buildTeacherTelemetrySnapshot,
} from '@/features/classroom/session/adapters/teacher-telemetry';

export const dynamic = 'force-dynamic';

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

    const classSession = await prisma.classSession.findUnique({
      where: { id: sessionId },
      select: { id: true, teacherId: true, classId: true },
    });
    if (!classSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const access = authorizeClassroomSessionAccess({
      session: classSession,
      actor: {
        id: auth.user.id,
        role: auth.user.role,
        profile: auth.user.profile ?? null,
      },
      operation: 'manage',
    });
    if (!access.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const stepId = searchParams.get('stepId');
    const scope = searchParams.get('scope');
    const snapshot = scope === 'projection'
      ? await buildProjectionTelemetrySnapshot(sessionId, stepId)
      : await buildTeacherTelemetrySnapshot(sessionId, stepId);
    if (!snapshot) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    return NextResponse.json({ telemetry: snapshot });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Teacher telemetry] GET error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
