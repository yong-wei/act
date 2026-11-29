import { notFound, redirect } from 'next/navigation';

import { ClassroomPresenterConsole } from '@/features/interactive/classroom-runtime/teacher-console';
import { isTeacherOrAdminRole, resolveBatchALesson } from '@/features/interactive/shared/batch-a-classroom-shell';
import { resolveBatchBLesson } from '@/features/interactive/shared/batch-b-classroom-shell';
import { CourseBundleDriftState } from '@/features/lesson-engine/course-bundle-drift-state';
import { buildLoginRedirectForPath } from '@/lib/auth-redirect';
import { loadSessionBoundLessonRuntime } from '@/lib/course-bundle';
import { getRenderAuthSession } from '@/lib/render-auth-session';

export const dynamic = 'force-dynamic';

export default async function TeacherPresenterConsolePage({
  params,
}: {
  params: Promise<{ routeSegment: string; sessionId: string }>;
}) {
  const { routeSegment, sessionId } = await params;
  const resolved = resolveBatchALesson(routeSegment) ?? resolveBatchBLesson(routeSegment);
  if (!resolved) notFound();

  const auth = await getRenderAuthSession();
  if (!auth?.user || !isTeacherOrAdminRole(auth.user.role)) {
    redirect(
      buildLoginRedirectForPath(
        `/interactive-learning/courses/${routeSegment}/teacher/${sessionId}/console`,
      ),
    );
  }

  const runtimeResult = await loadSessionBoundLessonRuntime({
    sessionId,
    expectedCanonicalId: resolved.canonicalId,
    role: 'teacher',
  });

  if (runtimeResult.status === 'drift') {
    return (
      <CourseBundleDriftState
        code={runtimeResult.code}
        sessionId={runtimeResult.sessionId}
        viewerRole="teacher"
      />
    );
  }
  if (runtimeResult.status === 'route-mismatch') {
    redirect(runtimeResult.redirectHref);
  }

  const manifest = runtimeResult.lessonRuntime.interactiveManifest;
  if (!manifest) notFound();

  return (
    <ClassroomPresenterConsole
      sessionId={sessionId}
      routeSegment={routeSegment}
      manifest={manifest}
      mediaBaseUrl={`/course-runtime/lessons/${manifest.lessonId}/media`}
    />
  );
}
