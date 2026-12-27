import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import {
  hasClassEnrollmentWindowModel,
  listClassWindowRoster,
} from '@/lib/class-enrollment-window';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';
import {
  evaluatePersonalizedPathEffects,
  recordsFromPathAndBatchSources,
} from '@/lib/personalized-path-effect-evaluation';
import { createDatabaseUnavailableResponse, isDatabaseConnectivityError } from '@/lib/service-availability';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ classId: string }> },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }
    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;
    const url = new URL(request.url);
    const requestedGoalId = url.searchParams.get('goalId')?.trim() || null;
    const includeHistoricalParam = url.searchParams.get('includeHistorical');
    const classData = await prisma.class.findUnique({
      where: { id: classId },
      select: {
        id: true,
        teacherId: true,
        isActive: true,
        students: { select: { userId: true } },
      },
    });
    if (!classData) {
      return NextResponse.json({ error: '班级不存在' }, { status: 404 });
    }
    if (session.user.role !== 'ADMIN' && classData.teacherId !== session.user.id) {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const includeHistorical = includeHistoricalParam === 'true'
      ? true
      : includeHistoricalParam === 'false'
        ? false
        : !classData.isActive;
    const roster = hasClassEnrollmentWindowModel(prisma)
      ? await listClassWindowRoster(prisma, classId, { includeHistorical })
      : null;

    const studentIds = roster
      ? roster.map((entry) => entry.userId)
      : classData.students.map((student) => student.userId);
    const now = new Date();
    const windowBoundsByUser = roster
      ? new Map(
          roster.map((entry) => [
            entry.userId,
            { start: entry.joinedAt.getTime(), end: (entry.leftAt ?? now).getTime() },
          ]),
        )
      : null;

    const [rawPaths, rawBatches, rawSnapshots] = studentIds.length
      ? await Promise.all([
        prisma.learningPath.findMany({
          where: { classId, userId: { in: studentIds } },
          orderBy: { createdAt: 'asc' },
          include: { executions: { orderBy: { createdAt: 'asc' } } },
        }),
        prisma.adaptivePathCandidateBatch.findMany({
          where: { classId, userId: { in: studentIds } },
          orderBy: { createdAt: 'desc' },
          include: { candidates: { orderBy: { ordinal: 'asc' } } },
        }),
        prisma.studentCompetencySnapshot.findMany({
          where: { userId: { in: studentIds } },
          orderBy: { snapshotAt: 'desc' },
          // portrait-v2-legacy-compatibility-adapter: competencyVector is non-authoritative lift input.
          select: { userId: true, snapshotAt: true, competencyVector: true },
        }),
      ])
      : [[], [], []];

    const inBounds = (userId: string, at: Date): boolean => {
      const bounds = windowBoundsByUser?.get(userId);
      if (!bounds) return true;
      const ts = at.getTime();
      return ts >= bounds.start && ts <= bounds.end;
    };

    const paths = windowBoundsByUser
      ? rawPaths.filter((item) => inBounds(item.userId, item.createdAt))
      : rawPaths;
    const batches = windowBoundsByUser
      ? rawBatches.filter((item) => inBounds(item.userId, item.createdAt))
      : rawBatches;
    const competencySnapshots = windowBoundsByUser
      ? rawSnapshots.filter((item) => inBounds(item.userId, item.snapshotAt))
      : rawSnapshots;

    const records = recordsFromPathAndBatchSources({ paths, batches, competencySnapshots });
    const goalCounts = new Map<string, number>();
    for (const record of records) {
      goalCounts.set(record.goalId, (goalCounts.get(record.goalId) ?? 0) + 1);
    }
    const defaultGoalId = [...goalCounts.entries()]
      .sort((left, right) => right[1] - left[1])[0]?.[0]
      ?? 'control-correction';
    const goalId = requestedGoalId ?? defaultGoalId;

    const evaluation = evaluatePersonalizedPathEffects({
      classId,
      goalId,
      evaluatedAt: new Date().toISOString(),
      records,
    });
    return NextResponse.json({ evaluation });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    if (isDatabaseConnectivityError(error)) {
      return createDatabaseUnavailableResponse('个性化路径效果评估');
    }
    console.error('[PersonalizedPathEffectEvaluation] Error:', error);
    return NextResponse.json({ error: '读取个性化路径效果评估失败' }, { status: 500 });
  }
}
