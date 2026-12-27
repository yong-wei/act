import { NextResponse } from 'next/server';

import { getTeacherStudentPathsV2 } from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ classId: string; studentId: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const { classId, studentId } = await context.params;
  const result = await getTeacherStudentPathsV2({
    actorId: session.user.id,
    actorRole: session.user.role,
    classId,
    studentId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    student: result.student,
    paths: result.paths,
    signals: result.signals,
    ...(result.scopeMode
      ? {
          scopeMode: result.scopeMode,
          windowStart: result.windowStart,
          windowEnd: result.windowEnd,
        }
      : {}),
  });
}
