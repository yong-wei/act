import { createHash } from 'node:crypto';
import type { ClassEnrollmentStatus, Prisma } from '@prisma/client';

import {
  buildWindowedLearnerPortraitReadModel,
  isLearningFactInClassWindow,
} from '@/lib/data-governance/cumulative-portrait-read-model';

export type WindowAccessMode = 'ACTIVE' | 'HISTORICAL';

export interface FrozenKnowledgeProgressSlice {
  nodeId: string;
  status: string;
  progress: number;
  timeSpent: number;
  lastVisited: string;
  completedAt: string | null;
}

export interface FrozenMissionProgressSlice {
  missionId: string;
  status: string;
  bestScore: number | null;
  attempts: number;
  completedAt: string | null;
  updatedAt: string;
}

export interface FrozenRiskFlagSlice {
  id: string;
  flagType: string;
  severity: string;
  description: string;
  triggeredAt: string;
  evidenceObservedAt: string;
  isResolved: boolean;
  resolvedAt: string | null;
}

export interface FrozenLearningPathSlice {
  id: string;
  classId: string | null;
  title: string;
  description: string;
  estimatedTime: number;
  goalId: string | null;
  pathStatus: string;
  currentNodeId: string | null;
  pathPayload: unknown;
  explanationPayload?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface FrozenVesselReportSlice {
  id: string;
  clientRef: string | null;
  courseKey: string;
  courseVersion: string;
  title: string;
  status: string;
  revision: number;
  sections: unknown;
  evidenceRefs: unknown;
  rubric: unknown;
  teacherFeedback: string | null;
  reportHtml: string;
  score: number | null;
  maxScore: number;
  reviewedAt: string | null;
  finalizedAt: string | null;
  createdAt: string;
  updatedAt: string;
  redactedAfterWindowEnd?: boolean;
}

export interface FrozenWindowStudentMeta {
  name: string | null;
  studentNumber: string | null;
  loginName: string | null;
  techScore?: number | null;
  ethicsScore?: number | null;
  snapshotOrigin?: 'live-close' | 'historical-rebuild';
  snapshotSchemaVersion?: number;
  knowledgeProgressSnapshot: FrozenKnowledgeProgressSlice[];
  missionProgressSnapshot: FrozenMissionProgressSlice[];
  riskFlagsSnapshot: FrozenRiskFlagSlice[];
  learningPathsSnapshot?: FrozenLearningPathSlice[];
  vesselReportsSnapshot?: FrozenVesselReportSlice[];
}

export interface FrozenWindowEvidenceSummary {
  factCount: number;
  stepResponseCount: number;
  simulationCount: number;
  reportCount: number;
  assignmentCount: number;
  arenaCount: number;
  knowledgeProgressCount: number;
  missionProgressCount: number;
  riskFlagCount: number;
}

export interface EnrollmentWindowRecord {
  id: string;
  classId: string;
  studentUserId: string;
  teacherId: string;
  schoolId: string | null;
  status: ClassEnrollmentStatus;
  joinedAt: Date;
  leftAt: Date | null;
  endedReason: string | null;
  endedById: string | null;
}

export interface WindowSnapshotRecord {
  id: string;
  enrollmentWindowId: string;
  classId: string;
  teacherId: string;
  studentUserId: string;
  windowStart: Date;
  windowEnd: Date;
  snapshotVersion: string;
  overallScore: number | null;
  overallLevel: string | null;
  dimensionScores: unknown;
  evidenceSummary: unknown;
  riskSummary: unknown;
  trendDirection: string | null;
  studentSnapshotMeta: unknown;
  inputDigest: string;
  frozenAt: Date;
}

export type TeacherClassStudentWindowResolution =
  | {
      ok: true;
      accessMode: WindowAccessMode;
      window: EnrollmentWindowRecord | null;
      windowStart: Date;
      windowEnd: Date;
      classData: {
        id: string;
        name: string;
        teacherId: string;
        schoolId?: string | null;
        isActive?: boolean;
      };
      studentProfile: {
        userId: string;
        studentNumber: string | null;
        user: { id: string; name: string | null; email: string | null };
      };
      snapshot: WindowSnapshotRecord | null;
    }
  | { ok: false; status: 403; error: '权限不足' }
  | { ok: false; status: 404; error: '班级不存在' | '学生不在该班级中' };

export class ClassEnrollmentWindowError extends Error {
  constructor(
    public readonly status: 400 | 403 | 404 | 409,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ClassEnrollmentWindowError';
  }
}

export function hasClassEnrollmentWindowModel(db: unknown): boolean {
  const candidate = db as { classEnrollmentWindow?: { findFirst?: unknown; findMany?: unknown } } | null | undefined;
  return Boolean(
    candidate?.classEnrollmentWindow
    && (
      typeof candidate.classEnrollmentWindow.findFirst === 'function'
      || typeof candidate.classEnrollmentWindow.findMany === 'function'
    ),
  );
}

export function hasStudentClassWindowSnapshotModel(db: unknown): boolean {
  const candidate = db as { studentClassWindowSnapshot?: { upsert?: unknown } } | null | undefined;
  return Boolean(
    candidate?.studentClassWindowSnapshot
    && typeof candidate.studentClassWindowSnapshot.upsert === 'function',
  );
}

export async function resolveTeacherClassStudentWindow(
  database: unknown,
  input: {
    actorId: string;
    actorRole: string;
    classId: string;
    studentId: string;
    windowId?: string | null;
    allowHistorical?: boolean;
  },
): Promise<TeacherClassStudentWindowResolution> {
  if (input.actorRole !== 'TEACHER' && input.actorRole !== 'ADMIN') {
    return { ok: false, status: 403, error: '权限不足' };
  }

  const db = database as {
    class: { findUnique(args: Record<string, unknown>): Promise<any | null> };
    studentProfile: { findFirst(args: Record<string, unknown>): Promise<any | null> };
    classEnrollmentWindow?: { findMany(args: Record<string, unknown>): Promise<any[]> };
  };

  const classData = await db.class.findUnique({
    where: { id: input.classId },
    select: {
      id: true,
      name: true,
      teacherId: true,
      schoolId: true,
      isActive: true,
      createdAt: true,
    },
  });
  if (!classData) return { ok: false, status: 404, error: '班级不存在' };
  if (classData.teacherId !== input.actorId && input.actorRole !== 'ADMIN') {
    return { ok: false, status: 403, error: '权限不足' };
  }

  const allowHistorical = input.allowHistorical ?? true;

  if (typeof db.classEnrollmentWindow?.findMany === 'function') {
    const windows = await db.classEnrollmentWindow.findMany({
      where: {
        classId: input.classId,
        studentUserId: input.studentId,
        ...(input.windowId ? { id: input.windowId } : {}),
      },
      include: {
        snapshot: true,
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            loginName: true,
            profile: {
              select: {
                studentNumber: true,
              },
            },
          },
        },
      },
      orderBy: [{ joinedAt: 'desc' }, { createdAt: 'desc' }],
    });

    const activeWindow = windows.find((item) => item.status === 'ACTIVE' && item.leftAt === null);
    const chosen = activeWindow ?? (allowHistorical ? windows[0] : undefined);

    if (chosen) {
      const accessMode: WindowAccessMode = chosen.status === 'ACTIVE' && chosen.leftAt === null
        ? 'ACTIVE'
        : 'HISTORICAL';
      const meta = parseFrozenStudentMeta(chosen.snapshot?.studentSnapshotMeta);
      return {
        ok: true,
        accessMode,
        window: {
          id: chosen.id,
          classId: chosen.classId,
          studentUserId: chosen.studentUserId,
          teacherId: chosen.teacherId,
          schoolId: chosen.schoolId ?? null,
          status: chosen.status,
          joinedAt: new Date(chosen.joinedAt),
          leftAt: chosen.leftAt ? new Date(chosen.leftAt) : null,
          endedReason: chosen.endedReason ?? null,
          endedById: chosen.endedById ?? null,
        },
        windowStart: new Date(chosen.joinedAt),
        windowEnd: chosen.leftAt ? new Date(chosen.leftAt) : new Date(),
        classData: {
          id: classData.id,
          name: classData.name,
          teacherId: classData.teacherId,
          schoolId: classData.schoolId ?? null,
          isActive: classData.isActive,
        },
        studentProfile: {
          userId: chosen.student?.id ?? input.studentId,
          studentNumber: meta?.studentNumber ?? chosen.student?.profile?.studentNumber ?? null,
          user: {
            id: chosen.student?.id ?? input.studentId,
            name: meta?.name ?? chosen.student?.name ?? null,
            email: chosen.student?.email ?? null,
          },
        },
        snapshot: chosen.snapshot ?? null,
      };
    }

    if (input.windowId) {
      return { ok: false, status: 404, error: '学生不在该班级中' };
    }
    return { ok: false, status: 404, error: '学生不在该班级中' };
  }

  // Legacy unit-test mock fallback when `classEnrollmentWindow` is not mocked on `db`
  const studentProfile = await db.studentProfile.findFirst({
    where: { classId: input.classId, userId: input.studentId },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
  if (!studentProfile) {
    return { ok: false, status: 404, error: '学生不在该班级中' };
  }
  return {
    ok: true,
    accessMode: 'ACTIVE',
    window: null,
    windowStart: classData.createdAt instanceof Date ? classData.createdAt : new Date(0),
    windowEnd: new Date(),
    classData: {
      id: classData.id,
      name: classData.name,
      teacherId: classData.teacherId,
      schoolId: classData.schoolId ?? null,
      isActive: classData.isActive,
    },
    studentProfile,
    snapshot: null,
  };
}

export interface ClassRosterWindowEntry {
  windowId: string | null;
  userId: string;
  studentNumber: string | null;
  name: string | null;
  email: string | null;
  techScore: number | null;
  ethicsScore: number | null;
  accessMode: WindowAccessMode;
  status: ClassEnrollmentStatus;
  joinedAt: Date;
  leftAt: Date | null;
  snapshot: WindowSnapshotRecord | null;
}

export async function listClassWindowRoster(
  database: unknown,
  classId: string,
  options: { includeHistorical?: boolean } = {},
): Promise<ClassRosterWindowEntry[]> {
  const db = database as {
    classEnrollmentWindow?: { findMany(args: Record<string, unknown>): Promise<any[]> };
    studentProfile: { findMany(args: Record<string, unknown>): Promise<any[]> };
  };

  if (typeof db.classEnrollmentWindow?.findMany === 'function') {
    const rows = await db.classEnrollmentWindow.findMany({
      where: {
        classId,
        ...(options.includeHistorical ? {} : { status: 'ACTIVE', leftAt: null }),
      },
      include: {
        snapshot: true,
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: {
              select: {
                studentNumber: true,
                techScore: true,
                ethicsScore: true,
              },
            },
          },
        },
      },
      orderBy: [{ joinedAt: 'desc' }, { createdAt: 'desc' }],
    });

    const selectedByStudent = new Map<string, ClassRosterWindowEntry>();
    for (const row of rows) {
      const existing = selectedByStudent.get(row.studentUserId);
      const isActive = row.status === 'ACTIVE' && row.leftAt === null;
      if (existing && (existing.accessMode === 'ACTIVE' || !isActive)) {
        continue;
      }
      const meta = parseFrozenStudentMeta(row.snapshot?.studentSnapshotMeta);
      selectedByStudent.set(row.studentUserId, {
        windowId: row.id,
        userId: row.studentUserId,
        studentNumber: meta?.studentNumber ?? row.student?.profile?.studentNumber ?? null,
        name: meta?.name ?? row.student?.name ?? null,
        email: row.student?.email ?? null,
        techScore: isActive
          ? (row.student?.profile?.techScore ?? 0)
          : (meta?.techScore ?? null),
        ethicsScore: isActive
          ? (row.student?.profile?.ethicsScore ?? 100)
          : (meta?.ethicsScore ?? null),
        accessMode: isActive ? 'ACTIVE' : 'HISTORICAL',
        status: row.status,
        joinedAt: new Date(row.joinedAt),
        leftAt: row.leftAt ? new Date(row.leftAt) : null,
        snapshot: row.snapshot ?? null,
      });
    }
    return [...selectedByStudent.values()];
  }

  const profiles = await db.studentProfile.findMany({
    where: { classId },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
  return profiles.map((profile) => ({
    windowId: null,
    userId: profile.userId,
    studentNumber: profile.studentNumber ?? null,
    name: profile.user?.name ?? null,
    email: profile.user?.email ?? null,
    techScore: profile.techScore ?? 0,
    ethicsScore: profile.ethicsScore ?? 100,
    accessMode: 'ACTIVE',
    status: 'ACTIVE',
    joinedAt: new Date(0),
    leftAt: null,
    snapshot: null,
  }));
}

export async function openClassEnrollmentWindow(
  tx: Prisma.TransactionClient,
  input: {
    classData: { id: string; name: string; teacherId: string; schoolId?: string | null };
    studentUserId: string;
    allowSameTeacherTransfer?: boolean;
    allowCrossTeacherTransfer?: boolean;
    endedReason?: string;
    endedById?: string;
    now?: Date;
  },
): Promise<{
  status: 'opened' | 'already-active';
  previousClassId: string | null;
  window: EnrollmentWindowRecord | null;
}> {
  const now = input.now ?? new Date();
  if (typeof tx.$executeRaw === 'function') {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`class-session-binding:${input.classData.id}`}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`act:student-enrollment:${input.studentUserId}`}))`;
  }

  let effectiveClassName = input.classData.name;
  let effectiveTeacherId = input.classData.teacherId;
  let resolvedClassSchoolId = input.classData.schoolId ?? null;

  if (typeof tx.class?.findUnique === 'function') {
    const liveClass = await tx.class.findUnique({
      where: { id: input.classData.id },
      select: {
        id: true,
        name: true,
        teacherId: true,
        schoolId: true,
        isActive: true,
      },
    });
    if (liveClass !== undefined) {
      if (!liveClass) {
        throw new ClassEnrollmentWindowError(404, 'class-not-found', '班级不存在');
      }
      if (liveClass.isActive === false) {
        throw new ClassEnrollmentWindowError(409, 'class-archived', '班级已归档，不能添加新学生');
      }
      if (liveClass.teacherId !== input.classData.teacherId) {
        throw new ClassEnrollmentWindowError(403, 'class-owner-mismatch', '班级归属已变更');
      }
      effectiveClassName = liveClass.name;
      effectiveTeacherId = liveClass.teacherId;
      resolvedClassSchoolId = liveClass.schoolId ?? resolvedClassSchoolId;
    }
  }

  const student = await tx.user.findUnique({
    where: { id: input.studentUserId },
    select: { id: true, schoolId: true, role: true },
  });
  if (!student || student.role !== 'STUDENT') {
    throw new ClassEnrollmentWindowError(404, 'student-not-found', '学生不存在');
  }

  if (!resolvedClassSchoolId && effectiveTeacherId && typeof tx.user?.findUnique === 'function') {
    const teacherRow = await tx.user.findUnique({
      where: { id: effectiveTeacherId },
      select: { schoolId: true },
    });
    resolvedClassSchoolId = teacherRow?.schoolId ?? null;
  }

  if (
    !input.allowCrossTeacherTransfer
    && resolvedClassSchoolId
    && student.schoolId
    && resolvedClassSchoolId !== student.schoolId
  ) {
    throw new ClassEnrollmentWindowError(403, 'cross-school-forbidden', '禁止跨校拉取学生');
  }

  if (!hasClassEnrollmentWindowModel(tx)) {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: input.studentUserId },
      select: { classId: true },
    });
    if (profile?.classId === input.classData.id) {
      return { status: 'already-active', previousClassId: input.classData.id, window: null };
    }
    await tx.studentProfile.upsert({
      where: { userId: input.studentUserId },
      update: { classId: input.classData.id, className: effectiveClassName },
      create: { userId: input.studentUserId, classId: input.classData.id, className: effectiveClassName },
    });
    return { status: 'opened', previousClassId: profile?.classId ?? null, window: null };
  }

  const activeWindows = await tx.classEnrollmentWindow.findMany({
    where: {
      studentUserId: input.studentUserId,
      status: 'ACTIVE',
      leftAt: null,
    },
    orderBy: [{ joinedAt: 'desc' }, { createdAt: 'desc' }],
  });

  if (activeWindows.some((item) => item.classId === input.classData.id)) {
    return {
      status: 'already-active',
      previousClassId: input.classData.id,
      window: activeWindows[0],
    };
  }

  let previousClassId: string | null = null;
  let newJoinedAt = now;
  for (const active of activeWindows) {
    if (active.teacherId !== input.classData.teacherId && !input.allowCrossTeacherTransfer) {
      throw new ClassEnrollmentWindowError(
        409,
        'cross-teacher-stealing-forbidden',
        '该学生当前已在其他教师班级中，不能跨班拉取',
      );
    }
    if (
      active.teacherId === input.classData.teacherId
      && !input.allowSameTeacherTransfer
      && !input.allowCrossTeacherTransfer
    ) {
      throw new ClassEnrollmentWindowError(
        409,
        'already-in-another-class',
        '该学生当前已在您的其他班级中',
      );
    }
    previousClassId = active.classId;
    const prevJoinedAt = new Date(active.joinedAt);
    const closedLeftAt = now.getTime() > prevJoinedAt.getTime()
      ? new Date(now.getTime() - 1)
      : prevJoinedAt;
    if (closedLeftAt.getTime() >= newJoinedAt.getTime()) {
      newJoinedAt = new Date(closedLeftAt.getTime() + 1);
    }
    const closed = await tx.classEnrollmentWindow.update({
      where: { id: active.id },
      data: {
        status: 'TRANSFERRED',
        leftAt: closedLeftAt,
        endedReason: input.endedReason ?? 'student-transfer',
        endedById: input.endedById ?? input.studentUserId,
      },
    });
    await freezeStudentClassWindowSnapshot(tx, closed, closedLeftAt);
  }

  const created = await tx.classEnrollmentWindow.create({
    data: {
      classId: input.classData.id,
      studentUserId: input.studentUserId,
      teacherId: effectiveTeacherId,
      schoolId: resolvedClassSchoolId,
      status: 'ACTIVE',
      joinedAt: newJoinedAt,
      leftAt: null,
    },
  });

  await tx.studentProfile.upsert({
    where: { userId: input.studentUserId },
    update: {
      classId: input.classData.id,
      className: effectiveClassName,
    },
    create: {
      userId: input.studentUserId,
      classId: input.classData.id,
      className: effectiveClassName,
    },
  });

  return {
    status: 'opened',
    previousClassId,
    window: created,
  };
}

export async function closeClassEnrollmentWindow(
  tx: Prisma.TransactionClient,
  input: {
    classId: string;
    studentUserId: string;
    status: Exclude<ClassEnrollmentStatus, 'ACTIVE'>;
    endedReason: string;
    endedById: string;
    now?: Date;
  },
): Promise<EnrollmentWindowRecord | null> {
  const now = input.now ?? new Date();
  let closedWindow: EnrollmentWindowRecord | null = null;

  if (hasClassEnrollmentWindowModel(tx)) {
    const active = await tx.classEnrollmentWindow.findFirst({
      where: {
        classId: input.classId,
        studentUserId: input.studentUserId,
        status: 'ACTIVE',
        leftAt: null,
      },
      orderBy: [{ joinedAt: 'desc' }, { createdAt: 'desc' }],
    });
    if (active) {
      const updated = await tx.classEnrollmentWindow.update({
        where: { id: active.id },
        data: {
          status: input.status,
          leftAt: now,
          endedReason: input.endedReason,
          endedById: input.endedById,
        },
      });
      await freezeStudentClassWindowSnapshot(tx, updated, now);
      closedWindow = updated;
    }
  }

  await tx.studentProfile.updateMany({
    where: {
      userId: input.studentUserId,
      classId: input.classId,
    },
    data: {
      classId: null,
      className: null,
    },
  });

  return closedWindow;
}

export async function closeAllActiveWindowsForClass(
  tx: Prisma.TransactionClient,
  input: {
    classId: string;
    status?: Exclude<ClassEnrollmentStatus, 'ACTIVE'>;
    endedReason?: string;
    endedById: string;
    now?: Date;
  },
): Promise<number> {
  const now = input.now ?? new Date();
  const status = input.status ?? 'GRADUATED';
  const endedReason = input.endedReason ?? 'class-archived';

  let count = 0;
  if (hasClassEnrollmentWindowModel(tx)) {
    const activeWindows = await tx.classEnrollmentWindow.findMany({
      where: {
        classId: input.classId,
        status: 'ACTIVE',
        leftAt: null,
      },
      orderBy: [{ studentUserId: 'asc' }],
    });
    for (const active of activeWindows) {
      // 与 openClassEnrollmentWindow 保持一致的锁顺序（class-session-binding -> act:student-enrollment），
      // 防止原班 ReadCommitted 归档与并发跨班转出同时关闭并重复冻结同一窗口造成时间重叠。
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`act:student-enrollment:${active.studentUserId}`}))`;
      }
      if (typeof tx.classEnrollmentWindow.updateMany === 'function') {
        const claimed = await tx.classEnrollmentWindow.updateMany({
          where: {
            id: active.id,
            status: 'ACTIVE',
            leftAt: null,
          },
          data: {
            status,
            leftAt: now,
            endedReason,
            endedById: input.endedById,
          },
        });
        if (claimed.count !== 1) {
          continue;
        }
        await freezeStudentClassWindowSnapshot(tx, {
          id: active.id,
          classId: active.classId,
          teacherId: active.teacherId,
          studentUserId: active.studentUserId,
          joinedAt: active.joinedAt,
          leftAt: now,
        }, now);
      } else {
        const closed = await tx.classEnrollmentWindow.update({
          where: { id: active.id },
          data: {
            status,
            leftAt: now,
            endedReason,
            endedById: input.endedById,
          },
        });
        await freezeStudentClassWindowSnapshot(tx, closed, now);
      }
      count += 1;
    }
  }

  await tx.studentProfile.updateMany({
    where: { classId: input.classId },
    data: {
      classId: null,
      className: null,
    },
  });

  return count;
}

export async function freezeStudentClassWindowSnapshot(
  tx: Prisma.TransactionClient | unknown,
  window: {
    id: string;
    classId: string;
    teacherId: string;
    studentUserId: string;
    joinedAt: Date;
    leftAt?: Date | null;
  },
  windowEnd: Date = window.leftAt ?? new Date(),
  options?: {
    mode?: 'live-close' | 'historical-rebuild';
  },
): Promise<WindowSnapshotRecord | null> {
  if (!hasStudentClassWindowSnapshotModel(tx)) {
    return null;
  }
  const db = tx as Prisma.TransactionClient;
  const freezeMode = options?.mode ?? 'live-close';
  const isHistoricalRebuild = freezeMode === 'historical-rebuild';
  const windowStart = new Date(window.joinedAt);
  const clampedEnd = windowEnd >= windowStart ? windowEnd : windowStart;

  const portrait = await buildWindowedLearnerPortraitReadModel(db, {
    studentUserId: window.studentUserId,
    classId: window.classId,
    windowStart,
    windowEnd: clampedEnd,
    consumer: 'reviewer',
  });

  const [
    userRow,
    classSessionRows,
    knowledgeProgressRows,
    missionProgressRows,
    riskFlagRows,
    stepResponseCount,
    simulationCount,
    reportCount,
    vesselReportRows,
    assignmentCount,
    arenaCount,
    learningPathRows,
  ] = await Promise.all([
    typeof db.user?.findUnique === 'function'
      ? db.user.findUnique({
          where: { id: window.studentUserId },
          select: {
            name: true,
            loginName: true,
            profile: { select: { studentNumber: true, techScore: true, ethicsScore: true } },
          },
        })
      : Promise.resolve(null),
    typeof db.classSession?.findMany === 'function'
      ? db.classSession.findMany({
          where: { classId: window.classId },
          select: { id: true },
        })
      : Promise.resolve([]),
    typeof db.knowledgeProgress?.findMany === 'function'
      ? db.knowledgeProgress.findMany({
          where: {
            userId: window.studentUserId,
            lastVisited: { gte: windowStart, lte: clampedEnd },
          },
          select: {
            nodeId: true,
            status: true,
            progress: true,
            timeSpent: true,
            lastVisited: true,
            completedAt: true,
          },
        })
      : Promise.resolve([]),
    typeof db.userProgress?.findMany === 'function'
      ? db.userProgress.findMany({
          where: {
            userId: window.studentUserId,
            updatedAt: { gte: windowStart, lte: clampedEnd },
          },
          select: {
            missionId: true,
            status: true,
            bestScore: true,
            attempts: true,
            completedAt: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    typeof db.studentRiskFlag?.findMany === 'function'
      ? db.studentRiskFlag.findMany({
          where: {
            userId: window.studentUserId,
            triggeredAt: { gte: windowStart, lte: clampedEnd },
          },
          select: {
            id: true,
            flagType: true,
            severity: true,
            description: true,
            triggeredAt: true,
            evidenceObservedAt: true,
            isResolved: true,
            resolvedAt: true,
          },
        })
      : Promise.resolve([]),
    typeof db.studentStepResponse?.count === 'function'
      ? db.studentStepResponse.count({
          where: buildWindowClampedStepResponseWhere({
            userId: window.studentUserId,
            classId: window.classId,
            windowStart,
            windowEnd: clampedEnd,
          }),
        })
      : Promise.resolve(0),
    typeof db.simulationRun?.count === 'function'
      ? db.simulationRun.count({
          where: buildWindowClampedSimulationRunWhere({
            userId: window.studentUserId,
            classId: window.classId,
            windowStart,
            windowEnd: clampedEnd,
          }),
        })
      : Promise.resolve(0),
    typeof db.virtualSimulationReport?.count === 'function'
      ? db.virtualSimulationReport.count({
          where: buildWindowClampedVirtualReportWhere({
            userId: window.studentUserId,
            classId: window.classId,
            windowStart,
            windowEnd: clampedEnd,
          }),
        })
      : Promise.resolve(0),
    typeof db.virtualSimulationReport?.findMany === 'function'
      ? db.virtualSimulationReport.findMany({
          where: buildWindowClampedVirtualReportWhere({
            userId: window.studentUserId,
            classId: window.classId,
            windowStart,
            windowEnd: clampedEnd,
          }),
          select: {
            id: true,
            clientRef: true,
            experimentKey: true,
            experimentVersion: true,
            title: true,
            status: true,
            revision: true,
            sections: true,
            evidenceRefs: true,
            rubric: true,
            teacherFeedback: true,
            reportHtml: true,
            score: true,
            maxScore: true,
            reviewedAt: true,
            finalizedAt: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
    typeof db.assignmentSubmission?.count === 'function'
      ? db.assignmentSubmission.count({
          where: {
            studentId: window.studentUserId,
            frozenAudienceClassId: window.classId,
            createdAt: { gte: windowStart, lte: clampedEnd },
          },
        })
      : Promise.resolve(0),
    typeof db.arenaSubmission?.count === 'function'
      ? db.arenaSubmission.count({
          where: buildWindowClampedArenaWhere({
            userId: window.studentUserId,
            classId: window.classId,
            windowStart,
            windowEnd: clampedEnd,
          }),
        })
      : Promise.resolve(0),
    typeof db.learningPath?.findMany === 'function'
      ? db.learningPath.findMany({
          where: {
            userId: window.studentUserId,
            plannerVersion: 'act-path-v2',
            pathStatus: { in: ['active', 'completed', 'archived'] },
            OR: [{ classId: window.classId }, { classId: null }],
            createdAt: { gte: windowStart, lte: clampedEnd },
            // 历史回填严禁冻结窗口结束后被修改过的可变路径进度，避免把离班后的完成率写进历史快照
            ...(isHistoricalRebuild ? { updatedAt: { lte: clampedEnd } } : {}),
          },
          select: {
            id: true,
            classId: true,
            title: true,
            description: true,
            estimatedTime: true,
            goalId: true,
            pathStatus: true,
            currentNodeId: true,
            pathPayload: true,
            explanationPayload: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: 'desc' },
        })
      : Promise.resolve([]),
  ]);

  const classSessionIdSet = new Set(classSessionRows.map((row) => row.id));
  const rawFacts = typeof db.learningFact?.findMany === 'function'
    ? await db.learningFact.findMany({
        where: buildWindowClampedLearningFactWhere({
          userId: window.studentUserId,
          windowStart,
          windowEnd: clampedEnd,
          classSessionIds: [...classSessionIdSet],
        }),
        select: {
          id: true,
          startedAt: true,
          sessionId: true,
          contextJson: true,
        },
      })
    : [];
  const factCount = rawFacts.filter((fact) =>
    isLearningFactInClassWindow(fact, {
      classId: window.classId,
      windowStart,
      windowEnd: clampedEnd,
      classSessionIds: classSessionIdSet,
    }),
  ).length;

  const knowledgeProgressSnapshot: FrozenKnowledgeProgressSlice[] = knowledgeProgressRows.map((row) => ({
    nodeId: row.nodeId,
    status: String(row.status),
    progress: row.progress,
    timeSpent: row.timeSpent,
    lastVisited: row.lastVisited.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  }));
  const missionProgressSnapshot: FrozenMissionProgressSlice[] = missionProgressRows.map((row) => ({
    missionId: row.missionId,
    status: String(row.status),
    bestScore: row.bestScore ?? null,
    attempts: row.attempts,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  }));
  const riskFlagsSnapshot: FrozenRiskFlagSlice[] = riskFlagRows.map((row) => ({
    id: row.id,
    flagType: row.flagType,
    severity: row.severity,
    description: row.description,
    triggeredAt: row.triggeredAt.toISOString(),
    evidenceObservedAt: row.evidenceObservedAt.toISOString(),
    isResolved: row.isResolved,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
  }));

  const evidenceSummary: FrozenWindowEvidenceSummary = {
    factCount,
    stepResponseCount,
    simulationCount,
    reportCount,
    assignmentCount,
    arenaCount,
    knowledgeProgressCount: knowledgeProgressSnapshot.length,
    missionProgressCount: missionProgressSnapshot.length,
    riskFlagCount: riskFlagsSnapshot.length,
  };

  const clampedEndMs = clampedEnd.getTime();
  const learningPathsSnapshot: FrozenLearningPathSlice[] = (Array.isArray(learningPathRows) ? learningPathRows : [])
    .filter((row) => !isHistoricalRebuild || (row.updatedAt instanceof Date && row.updatedAt.getTime() <= clampedEndMs))
    .map((row) => ({
      id: row.id,
      classId: row.classId ?? null,
      title: row.title,
      description: row.description ?? '',
      estimatedTime: row.estimatedTime,
      goalId: row.goalId ?? null,
      pathStatus: row.pathStatus,
      currentNodeId: row.currentNodeId ?? null,
      pathPayload: row.pathPayload,
      explanationPayload: row.explanationPayload ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

  const vesselReportsSnapshot: FrozenVesselReportSlice[] = (Array.isArray(vesselReportRows) ? vesselReportRows : []).map((row) => {
    const mutatedAfterEnd = isHistoricalRebuild && row.updatedAt instanceof Date && row.updatedAt.getTime() > clampedEndMs;
    if (mutatedAfterEnd) {
      return {
        id: row.id,
        clientRef: row.clientRef ?? null,
        courseKey: row.experimentKey,
        courseVersion: row.experimentVersion,
        title: row.title,
        status: 'draft',
        revision: row.revision,
        sections: {},
        evidenceRefs: {},
        rubric: null,
        teacherFeedback: null,
        reportHtml: '',
        score: null,
        maxScore: row.maxScore,
        reviewedAt: null,
        finalizedAt: null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: clampedEnd.toISOString(),
        redactedAfterWindowEnd: true,
      };
    }
    return {
      id: row.id,
      clientRef: row.clientRef ?? null,
      courseKey: row.experimentKey,
      courseVersion: row.experimentVersion,
      title: row.title,
      status: row.status,
      revision: row.revision,
      sections: row.sections ?? {},
      evidenceRefs: row.evidenceRefs ?? {},
      rubric: row.rubric ?? null,
      teacherFeedback: row.teacherFeedback ?? null,
      reportHtml: row.reportHtml ?? '',
      score: ['submitted', 'pending-review', 'reviewed', 'finalized'].includes(row.status) ? row.score : null,
      maxScore: row.maxScore,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      finalizedAt: row.finalizedAt ? row.finalizedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  // 历史重建严禁复制 StudentProfile 当前实时成绩，无法按历史时点还原时明确落库 null
  const studentSnapshotMeta: FrozenWindowStudentMeta = {
    name: userRow?.name ?? null,
    studentNumber: userRow?.profile?.studentNumber ?? null,
    loginName: userRow?.loginName ?? null,
    techScore: !isHistoricalRebuild && typeof userRow?.profile?.techScore === 'number' ? userRow.profile.techScore : null,
    ethicsScore: !isHistoricalRebuild && typeof userRow?.profile?.ethicsScore === 'number' ? userRow.profile.ethicsScore : null,
    snapshotOrigin: freezeMode,
    snapshotSchemaVersion: 2,
    knowledgeProgressSnapshot,
    missionProgressSnapshot,
    riskFlagsSnapshot,
    learningPathsSnapshot,
    vesselReportsSnapshot,
  };

  const dimensionScores = {
    portraitPayload: portrait.payload ?? null,
    dimensionCoverage: portrait.dimensionCoverage,
  };
  const overallScore = portrait.overallScore;
  const overallLevel = levelForWindowScore(overallScore);
  const trendDirection = portrait.lastTrend ?? 'not-comparable';
  const riskSummary = portrait.lastRisk;
  const inputDigest = createHash('sha256')
    .update(JSON.stringify({
      enrollmentWindowId: window.id,
      classId: window.classId,
      studentUserId: window.studentUserId,
      windowStart: windowStart.toISOString(),
      windowEnd: clampedEnd.toISOString(),
      overallScore,
      evidenceSummary,
      riskSummary,
      portraitDigest: portrait.publication?.inputDigest ?? null,
    }))
    .digest('hex');

  return db.studentClassWindowSnapshot.upsert({
    where: { enrollmentWindowId: window.id },
    create: {
      enrollmentWindowId: window.id,
      classId: window.classId,
      teacherId: window.teacherId,
      studentUserId: window.studentUserId,
      windowStart,
      windowEnd: clampedEnd,
      snapshotVersion: 'window-snapshot.v1',
      overallScore,
      overallLevel,
      dimensionScores: asJson(dimensionScores),
      evidenceSummary: asJson(evidenceSummary),
      riskSummary: asJson(riskSummary),
      trendDirection,
      studentSnapshotMeta: asJson(studentSnapshotMeta),
      inputDigest,
      frozenAt: clampedEnd,
    },
    update: {
      windowStart,
      windowEnd: clampedEnd,
      overallScore,
      overallLevel,
      dimensionScores: asJson(dimensionScores),
      evidenceSummary: asJson(evidenceSummary),
      riskSummary: asJson(riskSummary),
      trendDirection,
      studentSnapshotMeta: asJson(studentSnapshotMeta),
      inputDigest,
      frozenAt: clampedEnd,
    },
  });
}

export function buildWindowClampedLearningFactWhere(input: {
  userId: string;
  windowStart: Date;
  windowEnd: Date;
  classSessionIds?: readonly string[];
}): Prisma.LearningFactWhereInput {
  const sessionIds = input.classSessionIds ?? [];
  return {
    userId: input.userId,
    startedAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    OR: [
      { sessionId: null },
      ...(sessionIds.length > 0 ? [{ sessionId: { in: [...sessionIds] } }] : []),
    ],
  };
}

export function buildWindowClampedStepResponseWhere(input: {
  userId: string;
  classId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.StudentStepResponseWhereInput {
  return {
    userId: input.userId,
    submittedAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    session: {
      classId: input.classId,
    },
  };
}

export function buildWindowClampedSessionReportWhere(input: {
  userId: string;
  classId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.StudentSessionReportWhereInput {
  return {
    userId: input.userId,
    updatedAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    session: {
      classId: input.classId,
    },
  };
}

export function buildWindowClampedGrowthRecordWhere(input: {
  userId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.GrowthRecordWhereInput {
  return {
    userId: input.userId,
    occurredAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    invalidations: { none: {} },
  };
}

export function buildWindowClampedSimulationRunWhere(input: {
  userId: string;
  classId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.SimulationRunWhereInput {
  return {
    ownerUserId: input.userId,
    createdAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    OR: [
      { classId: input.classId },
      { classId: null },
    ],
  };
}

export function buildWindowClampedVirtualReportWhere(input: {
  userId: string;
  classId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.VirtualSimulationReportWhereInput {
  return {
    userId: input.userId,
    createdAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    OR: [
      { classId: input.classId },
      { classId: null },
    ],
  };
}

export function buildWindowClampedArenaWhere(input: {
  userId: string;
  classId: string;
  windowStart: Date;
  windowEnd: Date;
}): Prisma.ArenaSubmissionWhereInput {
  return {
    userId: input.userId,
    submittedAt: {
      gte: input.windowStart,
      lte: input.windowEnd,
    },
    OR: [
      { classId: input.classId },
      { classId: null },
    ],
  };
}

export function parseFrozenStudentMeta(value: unknown): FrozenWindowStudentMeta | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  return {
    name: typeof record.name === 'string' ? record.name : null,
    studentNumber: typeof record.studentNumber === 'string' ? record.studentNumber : null,
    loginName: typeof record.loginName === 'string' ? record.loginName : null,
    techScore: typeof record.techScore === 'number' && Number.isFinite(record.techScore)
      ? record.techScore
      : null,
    ethicsScore: typeof record.ethicsScore === 'number' && Number.isFinite(record.ethicsScore)
      ? record.ethicsScore
      : null,
    ...(record.snapshotOrigin === 'live-close' || record.snapshotOrigin === 'historical-rebuild'
      ? { snapshotOrigin: record.snapshotOrigin }
      : {}),
    ...(typeof record.snapshotSchemaVersion === 'number'
      ? { snapshotSchemaVersion: record.snapshotSchemaVersion }
      : {}),
    knowledgeProgressSnapshot: Array.isArray(record.knowledgeProgressSnapshot)
      ? (record.knowledgeProgressSnapshot as FrozenKnowledgeProgressSlice[])
      : [],
    missionProgressSnapshot: Array.isArray(record.missionProgressSnapshot)
      ? (record.missionProgressSnapshot as FrozenMissionProgressSlice[])
      : [],
    riskFlagsSnapshot: Array.isArray(record.riskFlagsSnapshot)
      ? (record.riskFlagsSnapshot as FrozenRiskFlagSlice[])
      : [],
    ...(Array.isArray(record.learningPathsSnapshot)
      ? { learningPathsSnapshot: record.learningPathsSnapshot as FrozenLearningPathSlice[] }
      : {}),
    ...(Array.isArray(record.vesselReportsSnapshot)
      ? { vesselReportsSnapshot: record.vesselReportsSnapshot as FrozenVesselReportSlice[] }
      : {}),
  };
}

export function parseFrozenEvidenceSummary(value: unknown): FrozenWindowEvidenceSummary {
  const record = value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
  const num = (key: string) => (typeof record[key] === 'number' && Number.isFinite(record[key]) ? record[key] as number : 0);
  return {
    factCount: num('factCount'),
    stepResponseCount: num('stepResponseCount'),
    simulationCount: num('simulationCount'),
    reportCount: num('reportCount'),
    assignmentCount: num('assignmentCount'),
    arenaCount: num('arenaCount'),
    knowledgeProgressCount: num('knowledgeProgressCount'),
    missionProgressCount: num('missionProgressCount'),
    riskFlagCount: num('riskFlagCount'),
  };
}

function levelForWindowScore(score: number | null): string | null {
  if (score === null) return null;
  if (score >= 85) return '优秀';
  if (score >= 75) return '良好';
  if (score >= 60) return '达标';
  return '需提升';
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
