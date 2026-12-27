import { NextRequest, NextResponse } from 'next/server';

import {
  isConsumerUnauthorized,
  readTeacherClassEvidencePort,
  viewerFromSession,
} from '@/features/learning-record/consumers/public-api';
import { getServerAuthSession } from '@/lib/auth';
import type { CumulativeClassPortraitReadModel } from '@/lib/data-governance/cumulative-portrait-read-model';
import {
  PORTRAIT_V2_DIMENSIONS,
  type PortraitV2DimensionId,
} from '@/lib/data-governance/kaq-objective-taxonomy';
import {
  CUMULATIVE_ATTAINMENT_LABEL,
  getUnsupportedTeacherAttainmentScopeError,
} from '@/features/teacher/teacher-attainment-scope';
import {
  hasClassEnrollmentWindowModel,
  listClassWindowRoster,
} from '@/lib/class-enrollment-window';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';
import {
  createDatabaseUnavailableResponse,
  isDatabaseConnectivityError,
} from '@/lib/service-availability';

export const dynamic = 'force-dynamic';

export interface HeatmapData {
  scope: 'cumulative';
  scopeLabel: typeof CUMULATIVE_ATTAINMENT_LABEL;
  availability: {
    state: CumulativeClassPortraitReadModel['stateKind'];
    reason: CumulativeClassPortraitReadModel['availabilityReason'] | string;
  };
  coverage: {
    rosterStudents: number;
    coveredStudents: number;
    noEvidenceStudents: number;
    unavailableStudents: number;
  };
  students: Array<{
    id: string;
    name: string | null;
    avatar: string | null;
    studentNumber: string | null;
    coverageState: 'covered' | 'no-evidence' | 'unavailable';
    availabilityReason: string;
    trendDirection: 'up' | 'stable' | 'down' | 'not-comparable';
    riskLevel: 'none' | 'low' | 'medium' | 'high';
  }>;
  dimensions: PortraitV2DimensionId[];
  matrix: Array<{
    studentId: string;
    dimension: PortraitV2DimensionId;
    score: number;
    confidence: number;
    change: null;
    riskLevel: 'none' | 'low' | 'medium' | 'high';
  }>;
  trendDistribution: CumulativeClassPortraitReadModel['trendDistribution'];
  riskDistribution: CumulativeClassPortraitReadModel['riskDistribution'];
  diagnosis: CumulativeClassPortraitReadModel['diagnosis'];
  lastUpdated: string | null;
}

const CACHE_TTL = 15 * 60;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ classId: string }> },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }
    if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const { classId } = await params;
    const classInfo = await prisma.class.findUnique({
      where: { id: classId },
      select: { teacherId: true, isActive: true },
    });
    if (!classInfo) {
      return NextResponse.json({ error: '班级不存在' }, { status: 404 });
    }
    if (session.user.role !== 'ADMIN' && classInfo.teacherId !== session.user.id) {
      return NextResponse.json({ error: '仅可查看本人班级数据' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const unsupportedScopeError = getUnsupportedTeacherAttainmentScopeError(
      searchParams.get('scope'),
    );
    if (unsupportedScopeError) {
      return NextResponse.json(unsupportedScopeError, { status: 400 });
    }
    const requestedDimension = searchParams.get('dimension');
    const dimensionFilter = PORTRAIT_V2_DIMENSIONS.some(({ id }) => id === requestedDimension)
      ? requestedDimension as PortraitV2DimensionId
      : null;
    const dimensions = dimensionFilter
      ? [dimensionFilter]
      : PORTRAIT_V2_DIMENSIONS.map(({ id }) => id);
    const includeHistoricalParam = searchParams.get('includeHistorical');
    const includeHistorical = includeHistoricalParam === 'true'
      ? true
      : includeHistoricalParam === 'false'
        ? false
        : classInfo.isActive === false;

    const classStudents = hasClassEnrollmentWindowModel(prisma)
      ? (await listClassWindowRoster(prisma, classId, { includeHistorical })).map((entry) => ({
          userId: entry.userId,
          studentNumber: entry.studentNumber,
          user: {
            id: entry.userId,
            name: entry.name,
            image: null as string | null,
          },
        }))
      : await prisma.studentProfile.findMany({
          where: { classId },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        });
    const teacherPort = await readTeacherClassEvidencePort({
      db: prisma,
      viewer: viewerFromSession(session, [classId]),
      classId,
      memberUserIds: classStudents.map((profile) => profile.userId),
      allowHistorical: includeHistorical,
    });
    const classPortrait = teacherPort.classPortrait;
    const portraits = teacherPort.learnerPortraits;
    const studentReads = teacherPort.studentReads;
    const studentRows: HeatmapData['students'] = classStudents.map((profile) => {
      const portrait = portraits.get(profile.userId)!;
      const read = studentReads.get(profile.userId);
      const coverageState = read?.status === 'qualified' && portrait.stateKind === 'SNAPSHOT'
        ? 'covered' as const
        : portrait.stateKind === 'NO_EVIDENCE' || read?.status === 'partial'
          ? 'no-evidence' as const
          : 'unavailable' as const;
      return {
        id: profile.user.id,
        name: profile.user.name,
        avatar: profile.user.image,
        studentNumber: profile.studentNumber,
        coverageState,
        availabilityReason: read?.reason ?? portrait.availabilityReason,
        trendDirection: portrait.lastTrend ?? 'not-comparable',
        riskLevel: highestRisk(portrait.lastRisk.map((risk) => risk.severity)),
      };
    });
    const matrix: HeatmapData['matrix'] = [];
    for (const profile of classStudents) {
      const portrait = portraits.get(profile.userId)!;
      const read = studentReads.get(profile.userId);
      if (read?.status !== 'qualified' || portrait.stateKind !== 'SNAPSHOT' || !portrait.payload) continue;
      const riskLevel = highestRisk(portrait.lastRisk.map((risk) => risk.severity));
      for (const dimension of dimensions) {
        const value = portrait.payload.dimensions.find((item) => item.id === dimension);
        if (!value || value.evidenceSummary.totalCount <= 0) continue;
        matrix.push({
          studentId: profile.userId,
          dimension,
          score: Math.round(value.score * 10) / 10,
          confidence: value.confidence,
          change: null,
          riskLevel,
        });
      }
    }

    const response: HeatmapData = {
      scope: 'cumulative',
      scopeLabel: CUMULATIVE_ATTAINMENT_LABEL,
      availability: {
        state: classPortrait.stateKind,
        reason: teacherPort.classRead.status === 'stale'
          ? (teacherPort.classRead.reason ?? 'stale')
          : classPortrait.availabilityReason,
      },
      coverage: {
        rosterStudents: studentRows.length,
        coveredStudents: studentRows.filter((student) => student.coverageState === 'covered').length,
        noEvidenceStudents: studentRows.filter((student) =>
          student.coverageState === 'no-evidence').length,
        unavailableStudents: studentRows.filter((student) =>
          student.coverageState === 'unavailable').length,
      },
      students: studentRows,
      dimensions,
      matrix,
      trendDistribution: classPortrait.trendDistribution,
      riskDistribution: classPortrait.riskDistribution,
      diagnosis: classPortrait.diagnosis,
      lastUpdated: classPortrait.generatedAt,
    };
    const headers = new Headers();
    headers.set('Cache-Control', `private, max-age=${CACHE_TTL}`);
    return NextResponse.json(response, { headers });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    if (isConsumerUnauthorized(error)) {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }
    console.error('[ClassHeatmap] Error:', error);
    if (isDatabaseConnectivityError(error)) {
      return createDatabaseUnavailableResponse();
    }
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

function highestRisk(levels: Array<'low' | 'medium' | 'high'>) {
  if (levels.includes('high')) return 'high';
  if (levels.includes('medium')) return 'medium';
  if (levels.includes('low')) return 'low';
  return 'none';
}
