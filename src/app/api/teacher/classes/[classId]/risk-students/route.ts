/**
 * Risk Students API
 *
 * Returns at-risk students with their risk flags for teacher intervention.
 * Respects ClassEnrollmentWindow boundaries and frozen StudentClassWindowSnapshot slices.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  hasClassEnrollmentWindowModel,
  listClassWindowRoster,
  parseFrozenStudentMeta,
} from '@/lib/class-enrollment-window';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, props: { params: Promise<{ classId: string }> }) {
  const params = await props.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { classId } = params;
    const { searchParams } = new URL(request.url);
    const severity = searchParams.get('severity') || undefined;
    const unresolvedOnly = searchParams.get('unresolved') === 'true';
    const includeHistoricalParam = searchParams.get('includeHistorical');

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      select: { teacherId: true, isActive: true },
    });

    if (!classData || (classData.teacherId !== session.user.id && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const includeHistorical = includeHistoricalParam === 'true'
      ? true
      : includeHistoricalParam === 'false'
        ? false
        : !classData.isActive;

    if (hasClassEnrollmentWindowModel(prisma)) {
      const roster = await listClassWindowRoster(prisma, classId, { includeHistorical });
      const activeRoster = roster.filter((entry) => entry.accessMode === 'ACTIVE');
      const historicalRoster = roster.filter((entry) => entry.accessMode === 'HISTORICAL');

      const byStudent: Record<
        string,
        {
          userId: string;
          name: string | null;
          avatar: string | null;
          riskFlags: Array<{ type: string; severity: string; description: string; triggeredAt: string; isResolved: boolean }>;
        }
      > = {};

      // 1) Frozen risk flags from HISTORICAL snapshots (immune to later edits)
      const historicalWithoutSnapshot: typeof historicalRoster = [];
      for (const entry of historicalRoster) {
        const meta = parseFrozenStudentMeta(entry.snapshot?.studentSnapshotMeta);
        if (entry.snapshot && meta) {
          const matchingFlags = meta.riskFlagsSnapshot.filter((flag) => {
            if (severity && flag.severity !== severity) return false;
            if (unresolvedOnly && flag.isResolved) return false;
            return true;
          });
          if (matchingFlags.length > 0) {
            byStudent[entry.userId] = {
              userId: entry.userId,
              name: entry.name,
              avatar: null,
              riskFlags: matchingFlags.map((flag) => ({
                type: flag.flagType,
                severity: flag.severity,
                description: flag.description,
                triggeredAt: flag.triggeredAt,
                isResolved: flag.isResolved,
              })),
            };
          }
        } else {
          historicalWithoutSnapshot.push(entry);
        }
      }

      // 2) Window-clamped live StudentRiskFlag for ACTIVE students (and any historical window lacking snapshot)
      const queryEntries = [...activeRoster, ...historicalWithoutSnapshot];
      if (queryEntries.length > 0) {
        const windowByUser = new Map(
          queryEntries.map((entry) => [
            entry.userId,
            { start: entry.joinedAt.getTime(), end: (entry.leftAt ?? new Date()).getTime() },
          ]),
        );
        const where: Prisma.StudentRiskFlagWhereInput = {
          userId: { in: queryEntries.map((entry) => entry.userId) },
          ...(severity ? { severity } : {}),
          ...(unresolvedOnly ? { isResolved: false } : {}),
        };
        const riskFlags = await prisma.studentRiskFlag.findMany({
          where,
          include: {
            user: {
              select: { id: true, name: true, image: true },
            },
          },
          orderBy: { triggeredAt: 'desc' },
        });
        for (const flag of riskFlags) {
          const bounds = windowByUser.get(flag.userId);
          if (!bounds) continue;
          const ts = flag.triggeredAt.getTime();
          if (ts < bounds.start || ts > bounds.end) continue;
          if (!byStudent[flag.userId]) {
            byStudent[flag.userId] = {
              userId: flag.userId,
              name: flag.user.name,
              avatar: flag.user.image,
              riskFlags: [],
            };
          }
          byStudent[flag.userId].riskFlags.push({
            type: flag.flagType,
            severity: flag.severity,
            description: flag.description,
            triggeredAt: flag.triggeredAt.toISOString(),
            isResolved: flag.isResolved,
          });
        }
      }

      const students_list = Object.values(byStudent).map((s) => ({
        userId: s.userId,
        name: s.name,
        avatar: s.avatar,
        riskFlags: s.riskFlags,
        overallRisk: calculateOverallRisk(s.riskFlags),
      }));

      return NextResponse.json({ students: students_list });
    }

    // Legacy mock fallback
    const students = await prisma.studentProfile.findMany({
      where: { classId },
      select: { userId: true },
    });

    const studentIds = students.map(s => s.userId);

    const where: Prisma.StudentRiskFlagWhereInput = {
      userId: { in: studentIds },
    };

    if (severity) {
      where.severity = severity;
    }

    if (unresolvedOnly) {
      where.isResolved = false;
    }

    const riskFlags = await prisma.studentRiskFlag.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, image: true },
        },
      },
      orderBy: { triggeredAt: 'desc' },
    });

    const byStudent = riskFlags.reduce((acc, flag) => {
      if (!acc[flag.userId]) {
        acc[flag.userId] = {
          userId: flag.userId,
          name: flag.user.name,
          avatar: flag.user.image,
          riskFlags: [],
        };
      }
      acc[flag.userId].riskFlags.push({
        type: flag.flagType,
        severity: flag.severity,
        description: flag.description,
        triggeredAt: flag.triggeredAt.toISOString(),
        isResolved: flag.isResolved,
      });
      return acc;
    }, {} as Record<string, { userId: string; name: string | null; avatar: string | null; riskFlags: Array<{ type: string; severity: string; description: string; triggeredAt: string; isResolved: boolean }> }>);

    const students_list = Object.values(byStudent).map((s) => ({
      userId: s.userId,
      name: s.name,
      avatar: s.avatar,
      riskFlags: s.riskFlags,
      overallRisk: calculateOverallRisk(s.riskFlags),
    }));

    return NextResponse.json({ students: students_list });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('[RiskStudents] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function calculateOverallRisk(flags: Array<{ severity: string }>): string {
  if (flags.some(f => f.severity === 'high')) return 'high';
  if (flags.some(f => f.severity === 'medium')) return 'medium';
  return 'low';
}
