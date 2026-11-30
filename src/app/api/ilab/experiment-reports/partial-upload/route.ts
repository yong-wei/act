import { NextResponse } from 'next/server';

import { uploadPartialCourseProgressToIlab } from '@/features/ilab/adapters/ilab-course-upload';
import { resolveCurrentActorContext } from '@/features/ilab/adapters/ilab-session-lifecycle';
import { applyIlabGrantCookie, readIlabGrantFromRequest } from '@/features/ilab/grant-cookie';
import { IlabServiceError, toIlabHttpError } from '@/features/ilab/run-lock';
import { findVesselCourse } from '@/resources/simulations/experiments/course-catalog';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null) as {
      courseKey?: unknown;
      originId?: unknown;
      reportClientRef?: unknown;
    } | null;

    const actor = await resolveCurrentActorContext(readIlabGrantFromRequest(request));
    if (!actor.userId) {
      throw new IlabServiceError('请先完成账号验证或登录后再同步实验进度。', 401);
    }

    const rawCourseKey = typeof body?.courseKey === 'string' ? body.courseKey.trim() : '';
    const course = rawCourseKey ? findVesselCourse(rawCourseKey) : undefined;
    if (!course) {
      throw new IlabServiceError('请指定有效的船舶实验课程。', 400);
    }

    const originId = typeof body?.originId === 'string' && body.originId.trim()
      ? body.originId.trim()
      : null;
    const reportClientRef = typeof body?.reportClientRef === 'string' && body.reportClientRef.trim()
      ? body.reportClientRef.trim()
      : null;

    const outcome = await uploadPartialCourseProgressToIlab({
      courseKey: course.key,
      actorUserId: actor.userId,
      originId,
      reportClientRef,
      grant: actor.grant,
    });

    const response = NextResponse.json({
      uploaded: outcome.uploaded,
      retryableUpload: outcome.retryableUpload,
      uploadMode: outcome.uploadMode,
      originId: outcome.originId,
      score: outcome.score ?? null,
      timeUsedSeconds: outcome.timeUsedSeconds ?? null,
      uploadedStepCount: outcome.uploadedStepCount ?? 0,
      isPartial: true,
      message: outcome.message,
    });

    if (outcome.refreshedGrant) {
      applyIlabGrantCookie(response, outcome.refreshedGrant);
    }

    return response;
  } catch (error) {
    const httpError = toIlabHttpError(error);
    return NextResponse.json({ error: httpError.message }, { status: httpError.status });
  }
}
