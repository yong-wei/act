import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { classroomAuthenticationResponse } from '@/features/classroom/session';
import { authorizeClassroomSessionAccess } from '@/features/classroom/session/access-policy';
import { readLatestTeacherSync } from '@/features/classroom/session/adapters/prisma-state-runtime';
import { normalizeTeacherSyncPayload } from '@/features/interactive/classroom-runtime/types';
import { loadInteractiveHandoutDocument } from '@/lib/interactive-handout/loader';
import { loadSessionBoundManifest } from '@/lib/session-bound-manifest';
import { buildAuthorizedSessionRevealPayload } from '@/lib/session-reveal';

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

    const [classSession, profile] = await Promise.all([
      prisma.classSession.findUnique({
        where: { id: sessionId },
        select: {
          id: true,
          status: true,
          teacherId: true,
          classId: true,
          currentItemId: true,
        },
      }),
      auth.user.profile
        ? Promise.resolve(auth.user.profile)
        : prisma.studentProfile.findUnique({
          where: { userId: auth.user.id },
          select: { classId: true },
        }),
    ]);

    if (!classSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const access = authorizeClassroomSessionAccess({
      session: classSession,
      actor: {
        id: auth.user.id,
        role: auth.user.role,
        profile: profile ?? null,
      },
      operation: 'read',
    });
    if (!access.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [teacherSyncRow, bound, studentResponses] = await Promise.all([
      readLatestTeacherSync(sessionId),
      loadSessionBoundManifest(sessionId, null, { strictBinding: true }),
      typeof prisma.studentStepResponse?.findMany === 'function'
        ? prisma.studentStepResponse.findMany({
            where: { sessionId, userId: auth.user.id },
            select: { stepId: true, responseData: true, submittedAt: true },
            orderBy: { submittedAt: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    if (bound.manifestHashMismatch || bound.strictBindingFailed) {
      return NextResponse.json({ error: 'Manifest revision mismatch or unbound session' }, { status: 409 });
    }
    if (!bound.manifest) {
      return NextResponse.json({ error: 'Lesson manifest not found' }, { status: 404 });
    }

    const firstStepId = bound.manifest.steps[0]?.id ?? classSession.currentItemId ?? 'step-01';
    const teacherSync = normalizeTeacherSyncPayload(teacherSyncRow?.data, firstStepId);

    const { searchParams } = new URL(request.url);
    const stepIdFilter = searchParams.get('stepId');

    const handoutDoc = await loadInteractiveHandoutDocument(bound.manifest.lessonId);

    const payload = buildAuthorizedSessionRevealPayload({
      sessionId: classSession.id,
      sessionStatus: classSession.status,
      actorRole: auth.user.role,
      manifest: bound.manifest,
      manifestHash: bound.boundManifestHash ?? bound.manifestHash,
      teacherSync,
      stepIdFilter,
      handoutBlocks: handoutDoc?.sections.flatMap((section) => section.blocks),
      studentResponses,
    });

    return NextResponse.json(payload);
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[Classroom reveal] GET error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
