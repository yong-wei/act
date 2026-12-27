import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getServerAuthSession } from '@/lib/auth';
import { vesselReportView } from '@/features/ilab/course-artifact-service';
import { vesselEvidenceErrorResponse } from '@/features/ilab/course-evidence-api';
import {
  projectFrozenVesselReportForList,
  resolveTeacherReportAccessWindowFromList,
  type VesselAccessWindow,
} from '@/features/ilab/course-report-review';
import { IlabServiceError } from '@/features/ilab/run-lock';
import { hasClassEnrollmentWindowModel, parseFrozenStudentMeta } from '@/lib/class-enrollment-window';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      throw new IlabServiceError('请使用教师身份查看实验复核。', 403);
    }
    const classes = await prisma.class.findMany({
      where: session.user.role === 'ADMIN' ? {} : { teacherId: session.user.id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    const query = request.nextUrl.searchParams;
    const classId = query.get('classId');
    const status = query.get('status');
    const courseKey = query.get('courseKey');
    const cursor = query.get('cursor');
    if (classId && !classes.some((item) => item.id === classId)) {
      throw new IlabServiceError('班级不存在。', 404);
    }

    const teacherClassIds = classes.map((item) => item.id);
    const hasWindows = hasClassEnrollmentWindowModel(prisma);
    const activeTeacherWindows = session.user.role !== 'ADMIN' && hasWindows
      ? await prisma.classEnrollmentWindow.findMany({
          where: {
            teacherId: session.user.id,
            ...(classId ? { classId } : {}),
          },
          select: {
            id: true,
            classId: true,
            studentUserId: true,
            status: true,
            joinedAt: true,
            leftAt: true,
          },
          orderBy: [{ joinedAt: 'desc' }],
        })
      : [];

    const activeStudentIds = [...new Set(
      activeTeacherWindows
        .filter((win) => win.status === 'ACTIVE' && win.leftAt === null)
        .map((win) => win.studentUserId),
    )];

    const where: Prisma.VirtualSimulationReportWhereInput = {
      clientRef: { not: null },
      ...(session.user.role === 'ADMIN'
        ? {}
        : {
            OR: [
              ...(teacherClassIds.length > 0 ? [{ classId: { in: teacherClassIds } }] : []),
              { reviewerId: session.user.id },
              ...(activeStudentIds.length > 0
                ? [{ classId: null, userId: { in: activeStudentIds } }]
                : []),
            ],
          }),
      ...(classId ? { classId } : {}),
      ...(status ? { status } : {}),
      ...(courseKey ? { experimentKey: courseKey } : {}),
    };

    const PAGE_SIZE = 50;
    const BATCH_SIZE = 100;
    const MAX_BATCHES = 20;
    const resolveRowWindow = (row: {
      reviewerId: string | null;
      classId: string | null;
      userId: string;
      createdAt: Date;
      reviewedAt: Date | null;
    }): { authorized: boolean; accessWindow: VesselAccessWindow | null } => {
      if (session.user.role === 'ADMIN' || !hasWindows) {
        return { authorized: true, accessWindow: null };
      }
      const matchedWindow = resolveTeacherReportAccessWindowFromList(
        session.user.id,
        row,
        activeTeacherWindows,
      );
      return { authorized: Boolean(matchedWindow), accessWindow: matchedWindow };
    };

    const collected: Array<{
      row: Prisma.VirtualSimulationReportGetPayload<{ include: { user: { select: { name: true } } } }>;
      accessWindow: VesselAccessWindow | null;
    }> = [];
    let batchCursor: string | null = cursor;
    let batches = 0;
    let sourceExhausted = false;

    while (collected.length <= PAGE_SIZE && batches < MAX_BATCHES) {
      batches += 1;
      const batch = await prisma.virtualSimulationReport.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: BATCH_SIZE,
        ...(batchCursor ? { cursor: { id: batchCursor }, skip: 1 } : {}),
        include: { user: { select: { name: true } } },
      });
      for (const row of batch) {
        const decision = resolveRowWindow(row);
        if (decision.authorized) {
          collected.push({ row, accessWindow: decision.accessWindow });
          if (collected.length > PAGE_SIZE) break;
        }
      }
      if (batch.length < BATCH_SIZE) {
        sourceExhausted = true;
        break;
      }
      batchCursor = batch.at(-1)!.id;
    }

    const page = collected.slice(0, PAGE_SIZE);
    const hasMore = collected.length > PAGE_SIZE || (!sourceExhausted && Boolean(batchCursor));

    const historicalWindowIds = [...new Set(
      page
        .filter((item) => item.accessWindow?.end && item.accessWindow.windowId && item.row.updatedAt > item.accessWindow.end)
        .map((item) => item.accessWindow!.windowId!)
        .filter(Boolean),
    )];
    const frozenReportsByWindowId = new Map<string, Map<string, NonNullable<ReturnType<typeof parseFrozenStudentMeta>>['vesselReportsSnapshot'] extends Array<infer T> | undefined ? T : never>>();
    if (historicalWindowIds.length > 0 && typeof prisma.studentClassWindowSnapshot?.findMany === 'function') {
      const snaps = await prisma.studentClassWindowSnapshot.findMany({
        where: { enrollmentWindowId: { in: historicalWindowIds } },
        select: { enrollmentWindowId: true, studentSnapshotMeta: true },
      });
      for (const snap of snaps) {
        const meta = parseFrozenStudentMeta(snap.studentSnapshotMeta);
        if (meta?.vesselReportsSnapshot) {
          frozenReportsByWindowId.set(
            snap.enrollmentWindowId,
            new Map(meta.vesselReportsSnapshot.map((entry) => [entry.id, entry])),
          );
        }
      }
    }

    return NextResponse.json({
      classes,
      reports: page.map(({ row, accessWindow }) => {
        if (accessWindow?.denyArtifacts) {
          return {
            ...vesselReportView(row),
            status: 'draft',
            sections: {},
            evidenceRefs: {},
            rubric: null,
            teacherFeedback: null,
            hasReportHtml: false,
            reviewProgress: null,
            score: null,
            reviewedAt: null,
            finalizedAt: null,
            updatedAt: accessWindow.end ?? row.createdAt,
            studentName: row.user.name,
            classId: row.classId,
          };
        }
        if (accessWindow?.end && row.updatedAt > accessWindow.end) {
          const frozen = accessWindow.windowId
            ? frozenReportsByWindowId.get(accessWindow.windowId)?.get(row.id)
            : undefined;
          if (frozen && !frozen.redactedAfterWindowEnd) {
            return {
              ...projectFrozenVesselReportForList(frozen),
              studentName: row.user.name,
              classId: row.classId,
            };
          }
          return {
            ...vesselReportView(row),
            status: 'draft',
            sections: {},
            evidenceRefs: {},
            rubric: null,
            teacherFeedback: null,
            hasReportHtml: false,
            reviewProgress: null,
            score: null,
            reviewedAt: null,
            finalizedAt: null,
            updatedAt: accessWindow.end,
            studentName: row.user.name,
            classId: row.classId,
          };
        }
        return {
          ...vesselReportView(row),
          studentName: row.user.name,
          classId: row.classId,
        };
      }),
      nextCursor: hasMore && page.length > 0 ? page.at(-1)!.row.id : (!sourceExhausted && batchCursor ? batchCursor : null),
    });
  } catch (error) {
    return vesselEvidenceErrorResponse(error);
  }
}
