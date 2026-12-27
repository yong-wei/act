import type { PlatformRole } from '@/components/platform/platform-ui-contracts';
import type { PresentationDataCenterData } from '@/features/data-center/presentation-mock-data';
import { hasClassEnrollmentWindowModel } from '@/lib/class-enrollment-window';
import { isLearningFactInClassWindow } from '@/lib/data-governance/cumulative-portrait-read-model';
import { prisma } from '@/lib/prisma';

const INTERACTION_TYPE_LABELS: Array<{ key: string; label: string }> = [
  { key: 'submit', label: '课堂提交' },
  { key: 'interact', label: '交互操作' },
  { key: 'param_change', label: '参数调节' },
  { key: 'ai_query', label: 'AI 问询' },
  { key: 'complete', label: '步骤完成' },
  { key: 'view', label: '内容浏览' },
];

const SIMULATION_SCENES: Array<{ match: string; label: string }> = [
  { match: 'destroyer', label: '055 型驱逐舰航向控制' },
  { match: 'container', label: 'MSC 集装箱船航速与准点' },
  { match: 'cruise', label: '爱达·魔都号邮轮横摇控制' },
  { match: 'lng', label: '长恒号 LNG 大惯性操纵' },
  { match: 'dredger', label: '天鲸号挖泥船动力定位' },
  { match: 'rig', label: '海洋石油981动力定位' },
  { match: 'icebreaker', label: '雪龙号吊舱与冰区控制' },
];

function currentSemesterLabel(now: Date): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  if (month >= 8) {
    return `${year}-${year + 1}-1`;
  }
  return `${year - 1}-${year}-2`;
}

function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

function emptyMonthlyTrend(now: Date): Array<{
  month: string;
  activeStudents: Set<string>;
  totalVisits: number;
  interactions: number;
  simulationVisits: number;
  completedCount: number;
}> {
  const buckets: Array<{
    month: string;
    activeStudents: Set<string>;
    totalVisits: number;
    interactions: number;
    simulationVisits: number;
    completedCount: number;
  }> = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    buckets.push({
      month: monthKey(dt),
      activeStudents: new Set<string>(),
      totalVisits: 0,
      interactions: 0,
      simulationVisits: 0,
      completedCount: 0,
    });
  }
  return buckets;
}

export function createEmptyScopedDataCenterData(
  role: Extract<PlatformRole, 'teacher' | 'admin'>,
): PresentationDataCenterData {
  const now = new Date();
  return {
    _meta: {
      sourceQuality: 'real',
      generatedAt: now.toISOString().slice(0, 10),
      semester: currentSemesterLabel(now),
    },
    userScale: {
      teachers: role === 'teacher' ? 1 : 0,
      students: 0,
      admins: 0,
    },
    estimatedPerStudent: {
      interactiveActions: 0,
      simulationVisits: 0,
      simulationMinutes: 0,
      exerciseAttempts: 0,
      controlOdysseyVisits: 0,
      knowledgeGraphInteractions: 0,
    },
    interactionByType: INTERACTION_TYPE_LABELS.map(({ label }) => ({
      type: label,
      count: 0,
      avgPerStudent: 0,
    })),
    simulationVisits: SIMULATION_SCENES.map(({ label }) => ({
      simulation: label,
      visits: 0,
      avgDurationMinutes: 0,
      completionRate: 0,
    })),
    controlOdysseyVisits: 0,
    moduleVisitShare: [
      { module: '互动课程', visits: 0 },
      { module: '虚拟仿真', visits: 0 },
      { module: 'Control Odyssey', visits: 0 },
      { module: '自适应评测', visits: 0 },
    ],
    monthlyTrend: emptyMonthlyTrend(now).map((bucket) => ({
      month: bucket.month,
      activeStudents: 0,
      totalVisits: 0,
      interactions: 0,
      simulationVisits: 0,
      completionRate: 0,
    })),
  };
}

export async function loadScopedDataCenterData(input: {
  userId: string;
  role: Extract<PlatformRole, 'teacher' | 'admin'>;
}): Promise<PresentationDataCenterData> {
  const now = new Date();
  const generatedAt = now.toISOString().slice(0, 10);
  const semester = currentSemesterLabel(now);
  const trendBuckets = emptyMonthlyTrend(now);
  const bucketByMonth = new Map(trendBuckets.map((bucket) => [bucket.month, bucket]));

  if (input.role === 'teacher') {
    const teacherClasses = await prisma.class.findMany({
      where: { teacherId: input.userId },
      select: { id: true },
    });
    const classIds = teacherClasses.map((item) => item.id);

    const [windows, teacherSessions] = classIds.length === 0
      ? [[], []]
      : await Promise.all([
          hasClassEnrollmentWindowModel(prisma)
            ? prisma.classEnrollmentWindow.findMany({
                where: { classId: { in: classIds } },
                select: {
                  studentUserId: true,
                  classId: true,
                  joinedAt: true,
                  leftAt: true,
                  status: true,
                },
              })
            : prisma.studentProfile.findMany({
                where: { classId: { in: classIds } },
                select: { userId: true, classId: true, createdAt: true },
              }).then((rows) =>
                rows.map((row) => ({
                  studentUserId: row.userId,
                  classId: row.classId ?? '',
                  joinedAt: row.createdAt,
                  leftAt: null as Date | null,
                  status: 'ACTIVE' as const,
                })),
              ),
          prisma.classSession.findMany({
            where: {
              teacherId: input.userId,
            },
            select: { id: true, classId: true },
          }),
        ]);

    const distinctStudentIds = [...new Set(windows.map((w) => w.studentUserId))];
    const sessionIds = teacherSessions.map((s) => s.id);
    const sessionClassById = new Map<string, string | null>(
      teacherSessions.map((s) => [s.id, s.classId]),
    );
    const sessionIdsByClass = new Map<string, Set<string>>();
    for (const s of teacherSessions) {
      if (!s.classId) continue;
      const set = sessionIdsByClass.get(s.classId) ?? new Set<string>();
      set.add(s.id);
      sessionIdsByClass.set(s.classId, set);
    }

    const windowsByUser = new Map<string, Array<{ classId: string; joinedAt: Date; leftAt: Date | null }>>();
    for (const win of windows) {
      const list = windowsByUser.get(win.studentUserId) ?? [];
      list.push({
        classId: win.classId,
        joinedAt: new Date(win.joinedAt),
        leftAt: win.leftAt ? new Date(win.leftAt) : null,
      });
      windowsByUser.set(win.studentUserId, list);
    }

    const inTeacherClassWindow = (userId: string, classId: string | null | undefined, at: Date): boolean => {
      const list = windowsByUser.get(userId);
      if (!list || list.length === 0) return false;
      return list.some(
        (win) =>
          (!classId || win.classId === classId)
          && at >= win.joinedAt
          && (win.leftAt === null || at <= win.leftAt),
      );
    };

    const [interactionLogs, simulationRuns, learningFacts, stepResponses] =
      classIds.length === 0 && sessionIds.length === 0
        ? [[], [], [], []]
        : await Promise.all([
            sessionIds.length > 0
              ? prisma.interactionLog.findMany({
                  where: { sessionId: { in: sessionIds } },
                  select: { userId: true, sessionId: true, eventType: true, createdAt: true },
                  take: 5000,
                })
              : Promise.resolve([]),
            classIds.length > 0
              ? prisma.simulationRun.findMany({
                  where: { classId: { in: classIds } },
                  select: { ownerUserId: true, classId: true, sourceDomain: true, status: true, createdAt: true },
                  take: 2000,
                })
              : Promise.resolve([]),
            distinctStudentIds.length > 0
              ? prisma.learningFact.findMany({
                  where: {
                    userId: { in: distinctStudentIds },
                    ...(sessionIds.length > 0 ? { OR: [{ sessionId: { in: sessionIds } }, { sessionId: null }] } : { sessionId: null }),
                  },
                  select: { userId: true, sessionId: true, contextJson: true, factType: true, outcome: true, startedAt: true },
                  take: 5000,
                })
              : Promise.resolve([]),
            sessionIds.length > 0
              ? prisma.studentStepResponse.findMany({
                  where: { sessionId: { in: sessionIds } },
                  select: { userId: true, sessionId: true, submittedAt: true },
                  take: 5000,
                })
              : Promise.resolve([]),
          ]);

    const scopedFacts = learningFacts.filter((fact) => {
      const userWins = windowsByUser.get(fact.userId);
      if (!userWins || userWins.length === 0) return false;
      return userWins.some((win) =>
        isLearningFactInClassWindow(
          {
            startedAt: fact.startedAt,
            sessionId: fact.sessionId,
            contextJson: fact.contextJson,
          },
          {
            classId: win.classId,
            windowStart: win.joinedAt,
            windowEnd: win.leftAt ?? now,
            classSessionIds: sessionIdsByClass.get(win.classId) ?? new Set<string>(),
          },
        ),
      );
    });
    const scopedSims = simulationRuns.filter((run) =>
      Boolean(run.ownerUserId) && inTeacherClassWindow(run.ownerUserId!, run.classId, run.createdAt),
    );
    const scopedInteractionLogs = interactionLogs.filter((log) =>
      inTeacherClassWindow(log.userId, log.sessionId ? sessionClassById.get(log.sessionId) : null, log.createdAt),
    );
    const scopedStepResponses = stepResponses.filter((resp) =>
      inTeacherClassWindow(resp.userId, resp.sessionId ? sessionClassById.get(resp.sessionId) : null, resp.submittedAt),
    );

    const interactionCounts = new Map<string, number>();
    for (const log of scopedInteractionLogs) {
      interactionCounts.set(log.eventType, (interactionCounts.get(log.eventType) ?? 0) + 1);
      const bucket = bucketByMonth.get(monthKey(log.createdAt));
      if (bucket) {
        bucket.interactions += 1;
        bucket.totalVisits += 1;
        bucket.activeStudents.add(log.userId);
      }
    }

    for (const run of scopedSims) {
      const bucket = bucketByMonth.get(monthKey(run.createdAt));
      if (bucket) {
        bucket.simulationVisits += 1;
        bucket.totalVisits += 1;
        if (run.ownerUserId) bucket.activeStudents.add(run.ownerUserId);
      }
    }

    for (const fact of scopedFacts) {
      const bucket = bucketByMonth.get(monthKey(fact.startedAt));
      if (bucket) {
        bucket.totalVisits += 1;
        bucket.activeStudents.add(fact.userId);
        if (fact.outcome === 'success') bucket.completedCount += 1;
      }
    }

    const studentDenominator = Math.max(1, distinctStudentIds.length);
    const interactionByType = INTERACTION_TYPE_LABELS.map(({ key, label }) => {
      const count = interactionCounts.get(key) ?? 0;
      return {
        type: label,
        count,
        avgPerStudent: Math.round((count / studentDenominator) * 10) / 10,
      };
    });

    const simulationVisits = SIMULATION_SCENES.map(({ match, label }) => {
      const matching = scopedSims.filter((run) => run.sourceDomain.toLowerCase().includes(match));
      const completed = matching.filter((run) => run.status === 'completed' || run.status === 'COMPLETED').length;
      return {
        simulation: label,
        visits: matching.length,
        avgDurationMinutes: 0,
        completionRate: matching.length > 0 ? Math.round((completed / matching.length) * 100) : 0,
      };
    });

    const interactiveCourseCount = scopedStepResponses.length + scopedInteractionLogs.length;
    const odysseyCount = scopedFacts.filter((fact) => fact.factType === 'ethical' || fact.factType === 'odyssey').length;
    const assessmentCount = scopedFacts.filter((fact) => fact.factType === 'question' || fact.factType === 'assessment').length;

    return {
      _meta: {
        sourceQuality: 'real',
        generatedAt,
        semester,
      },
      userScale: {
        teachers: 1,
        students: distinctStudentIds.length,
        admins: 0,
      },
      estimatedPerStudent: {
        interactiveActions: Math.round(scopedInteractionLogs.length / studentDenominator),
        simulationVisits: Math.round(scopedSims.length / studentDenominator),
        simulationMinutes: 0,
        exerciseAttempts: Math.round(scopedStepResponses.length / studentDenominator),
        controlOdysseyVisits: Math.round(odysseyCount / studentDenominator),
        knowledgeGraphInteractions: 0,
      },
      interactionByType,
      simulationVisits,
      controlOdysseyVisits: odysseyCount,
      moduleVisitShare: [
        { module: '互动课程', visits: interactiveCourseCount },
        { module: '虚拟仿真', visits: scopedSims.length },
        { module: 'Control Odyssey', visits: odysseyCount },
        { module: '自适应评测', visits: assessmentCount },
      ],
      monthlyTrend: trendBuckets.map((bucket) => ({
        month: bucket.month,
        activeStudents: bucket.activeStudents.size,
        totalVisits: bucket.totalVisits,
        interactions: bucket.interactions,
        simulationVisits: bucket.simulationVisits,
        completionRate: bucket.totalVisits > 0
          ? Math.min(100, Math.round((bucket.completedCount / bucket.totalVisits) * 100))
          : 0,
      })),
    };
  }

  // ADMIN platform-wide real aggregates
  const [studentCount, teacherCount, adminCount, interactionLogs, simulationRuns, learningFacts, stepResponses] =
    await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.interactionLog.findMany({
        select: { userId: true, eventType: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 10000,
      }),
      prisma.simulationRun.findMany({
        select: { ownerUserId: true, sourceDomain: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.learningFact.findMany({
        select: { userId: true, factType: true, outcome: true, startedAt: true },
        orderBy: { startedAt: 'desc' },
        take: 10000,
      }),
      prisma.studentStepResponse.count(),
    ]);

  const interactionCounts = new Map<string, number>();
  for (const log of interactionLogs) {
    interactionCounts.set(log.eventType, (interactionCounts.get(log.eventType) ?? 0) + 1);
    const bucket = bucketByMonth.get(monthKey(log.createdAt));
    if (bucket) {
      bucket.interactions += 1;
      bucket.totalVisits += 1;
      bucket.activeStudents.add(log.userId);
    }
  }
  for (const run of simulationRuns) {
    const bucket = bucketByMonth.get(monthKey(run.createdAt));
    if (bucket) {
      bucket.simulationVisits += 1;
      bucket.totalVisits += 1;
      if (run.ownerUserId) bucket.activeStudents.add(run.ownerUserId);
    }
  }
  for (const fact of learningFacts) {
    const bucket = bucketByMonth.get(monthKey(fact.startedAt));
    if (bucket) {
      bucket.totalVisits += 1;
      bucket.activeStudents.add(fact.userId);
      if (fact.outcome === 'success') bucket.completedCount += 1;
    }
  }

  const studentDenominator = Math.max(1, studentCount);
  const odysseyCount = learningFacts.filter((fact) => fact.factType === 'ethical' || fact.factType === 'odyssey').length;
  const assessmentCount = learningFacts.filter((fact) => fact.factType === 'question' || fact.factType === 'assessment').length;

  return {
    _meta: {
      sourceQuality: 'real',
      generatedAt,
      semester,
    },
    userScale: {
      teachers: teacherCount,
      students: studentCount,
      admins: adminCount,
    },
    estimatedPerStudent: {
      interactiveActions: Math.round(interactionLogs.length / studentDenominator),
      simulationVisits: Math.round(simulationRuns.length / studentDenominator),
      simulationMinutes: 0,
      exerciseAttempts: Math.round(stepResponses / studentDenominator),
      controlOdysseyVisits: Math.round(odysseyCount / studentDenominator),
      knowledgeGraphInteractions: 0,
    },
    interactionByType: INTERACTION_TYPE_LABELS.map(({ key, label }) => {
      const count = interactionCounts.get(key) ?? 0;
      return {
        type: label,
        count,
        avgPerStudent: Math.round((count / studentDenominator) * 10) / 10,
      };
    }),
    simulationVisits: SIMULATION_SCENES.map(({ match, label }) => {
      const matching = simulationRuns.filter((run) => run.sourceDomain.toLowerCase().includes(match));
      const completed = matching.filter((run) => run.status === 'completed' || run.status === 'COMPLETED').length;
      return {
        simulation: label,
        visits: matching.length,
        avgDurationMinutes: 0,
        completionRate: matching.length > 0 ? Math.round((completed / matching.length) * 100) : 0,
      };
    }),
    controlOdysseyVisits: odysseyCount,
    moduleVisitShare: [
      { module: '互动课程', visits: stepResponses + interactionLogs.length },
      { module: '虚拟仿真', visits: simulationRuns.length },
      { module: 'Control Odyssey', visits: odysseyCount },
      { module: '自适应评测', visits: assessmentCount },
    ],
    monthlyTrend: trendBuckets.map((bucket) => ({
      month: bucket.month,
      activeStudents: bucket.activeStudents.size,
      totalVisits: bucket.totalVisits,
      interactions: bucket.interactions,
      simulationVisits: bucket.simulationVisits,
      completionRate: bucket.totalVisits > 0
        ? Math.min(100, Math.round((bucket.completedCount / bucket.totalVisits) * 100))
        : 0,
    })),
  };
}
