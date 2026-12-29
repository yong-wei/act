import { Prisma, type UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  hasClassEnrollmentWindowModel,
  parseFrozenStudentMeta,
  type FrozenVesselReportSlice,
} from '@/lib/class-enrollment-window';
import { readSimulationTraceChunk } from '@/lib/data-governance/simulation-trace-cas';
import { vesselExperimentKey, vesselReportView } from './course-artifact-service';
import { VESSEL_EVIDENCE_DOMAIN, vesselRunStorageSummary } from './course-evidence-service';
import { summarizeVesselReview, vesselCourseStepReviewLimits, type VesselReportReviewInput, type VesselStepReview } from './course-report-review-contract';
import { IlabServiceError } from './run-lock';
import { finalizeVesselReportHtml } from '@/features/simulations/course-report';
import { hydrateReportHtmlWithAiAnalysis } from '@/features/simulations/report-overview-builder';
import { uploadCourseReportToIlab } from './adapters/ilab-course-upload';

export interface VesselReportActor {id:string;role:UserRole}

export interface VesselAccessWindow {
  start: Date;
  end: Date | null;
  windowId?: string | null;
  readOnlyReviewerFallback?: boolean;
  denyArtifacts?: boolean;
}

export interface TeacherReportWindowRow {
  id?: string;
  classId: string;
  studentUserId: string;
  status: string;
  joinedAt: Date;
  leftAt: Date | null;
}

/** 列表与详情共用同一份实验报告时间窗授权判定：启用窗口模型后，缺失匹配窗口一律 fail-closed。 */
export function resolveTeacherReportAccessWindowFromList(
  actorId: string,
  row: {
    reviewerId: string | null;
    classId: string | null;
    userId: string;
    createdAt: Date;
    reviewedAt?: Date | null;
  },
  teacherWindows: readonly TeacherReportWindowRow[],
): VesselAccessWindow | null {
  if (row.classId) {
    const matched = teacherWindows.find(
      (win) =>
        win.classId === row.classId
        && win.studentUserId === row.userId
        && row.createdAt >= win.joinedAt
        && (win.leftAt === null || row.createdAt <= win.leftAt),
    );
    if (matched) {
      return {
        start: new Date(matched.joinedAt),
        end: matched.leftAt ? new Date(matched.leftAt) : null,
        windowId: matched.id ?? null,
      };
    }
  } else {
    const matchedActive = teacherWindows.find(
      (win) =>
        win.studentUserId === row.userId
        && win.status === 'ACTIVE'
        && win.leftAt === null
        && row.createdAt >= win.joinedAt,
    );
    if (matchedActive) {
      return {
        start: new Date(matchedActive.joinedAt),
        end: null,
        windowId: matchedActive.id ?? null,
      };
    }
  }

  // 若教师曾是该报告的审阅人但未命中默认分支：
  // 1) 优先按复核时间（reviewedAt ?? createdAt）找回复核发生时属于该教师的精确带班窗口；
  // 2) 若仍无归属窗口，禁止使用 start=0 读取历史产物（防止暴露前任教师班级证据），仅返回脱敏只读元数据且拒绝所有产物读取。
  if (row.reviewerId === actorId) {
    const anchorTime = row.reviewedAt && row.reviewedAt >= row.createdAt
      ? new Date(row.reviewedAt)
      : new Date(row.createdAt);
    const reviewerWindow = teacherWindows.find(
      (win) =>
        win.studentUserId === row.userId
        && win.joinedAt <= anchorTime
        && (win.leftAt === null || anchorTime <= win.leftAt),
    );
    if (reviewerWindow) {
      const effectiveEnd = reviewerWindow.leftAt
        ? new Date(Math.min(reviewerWindow.leftAt.getTime(), anchorTime.getTime()))
        : anchorTime;
      return {
        start: new Date(reviewerWindow.joinedAt),
        end: effectiveEnd,
        windowId: reviewerWindow.id ?? null,
        readOnlyReviewerFallback: true,
      };
    }
    return {
      start: new Date(row.createdAt),
      end: anchorTime,
      windowId: null,
      readOnlyReviewerFallback: true,
      denyArtifacts: true,
    };
  }
  return null;
}

export function projectFrozenVesselReportForList(
  frozen: FrozenVesselReportSlice,
): ReturnType<typeof vesselReportView> {
  return toFrozenVesselReportView(frozen).report;
}

function isTimestampInAccessWindow(at: Date, window: VesselAccessWindow | null): boolean {
  if (!window) return true;
  if (at < window.start) return false;
  if (window.end && at > window.end) return false;
  return true;
}

function createdAtWindowFilter(window: VesselAccessWindow | null): Prisma.DateTimeFilter | undefined {
  if (!window) return undefined;
  return {
    gte: window.start,
    ...(window.end ? { lte: window.end } : {}),
  };
}

function toFrozenVesselReportView(
  frozen: FrozenVesselReportSlice,
): { report: ReturnType<typeof vesselReportView>; reportHtml: string } {
  const reviewSteps = (frozen.rubric as { steps?: VesselStepReview[] } | null)?.steps;
  return {
    report: {
      id: frozen.id,
      clientRef: frozen.clientRef,
      courseKey: frozen.courseKey,
      courseVersion: frozen.courseVersion,
      title: frozen.title,
      status: frozen.status,
      revision: frozen.revision,
      sections: frozen.sections as Prisma.JsonValue,
      evidenceRefs: frozen.evidenceRefs as Prisma.JsonValue,
      rubric: frozen.rubric as Prisma.JsonValue,
      teacherFeedback: frozen.teacherFeedback,
      hasReportHtml: Boolean(frozen.reportHtml),
      reviewProgress: reviewSteps ? summarizeVesselReview(reviewSteps) : null,
      score: frozen.score,
      maxScore: frozen.maxScore,
      reviewedAt: frozen.reviewedAt ? new Date(frozen.reviewedAt) : null,
      finalizedAt: frozen.finalizedAt ? new Date(frozen.finalizedAt) : null,
      updatedAt: new Date(frozen.updatedAt),
    },
    reportHtml: frozen.reportHtml,
  };
}

function toRedactedHistoricalReportView(
  report: Parameters<typeof vesselReportView>[0],
  windowEnd: Date,
): { report: ReturnType<typeof vesselReportView>; reportHtml: string } {
  return {
    report: {
      id: report.id,
      clientRef: report.clientRef,
      courseKey: report.experimentKey,
      courseVersion: report.experimentVersion,
      title: report.title,
      status: 'draft',
      revision: report.revision,
      sections: {} as Prisma.JsonValue,
      evidenceRefs: {} as Prisma.JsonValue,
      rubric: null,
      teacherFeedback: null,
      hasReportHtml: false,
      reviewProgress: null,
      score: null,
      maxScore: report.maxScore,
      reviewedAt: null,
      finalizedAt: null,
      updatedAt: windowEnd,
    },
    reportHtml: '',
  };
}

async function resolveVesselReportAccessWithWindow(actor: VesselReportActor, reportId: string, review = false) {
  const report = await prisma.virtualSimulationReport.findUnique({ where: { id: reportId } });
  if (!report?.clientRef) throw new IlabServiceError('实验报告不存在。', 404);
  const own = report.userId === actor.id;

  let accessWindow: VesselAccessWindow | null = null;
  let canReview = actor.role === 'ADMIN';

  if (actor.role === 'TEACHER') {
    const hasWindows = hasClassEnrollmentWindowModel(prisma);
    if (hasWindows) {
      const teacherWindows = await prisma.classEnrollmentWindow.findMany({
        where: {
          studentUserId: report.userId,
          teacherId: actor.id,
          ...(report.classId ? { classId: report.classId } : {}),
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
      });
      accessWindow = resolveTeacherReportAccessWindowFromList(actor.id, report, teacherWindows);
      canReview = Boolean(accessWindow) && (!review || !accessWindow?.readOnlyReviewerFallback);
    } else {
      const assignedClass = report.classId
        ? await prisma.class.findFirst({ where: { id: report.classId, teacherId: actor.id }, select: { id: true } })
        : null;
      canReview = Boolean(assignedClass) || report.reviewerId === actor.id;
    }
  }

  if (review ? !canReview || own : !canReview && !own) {
    throw new IlabServiceError('实验报告不存在。', 404);
  }
  return { report, accessWindow: actor.role === 'TEACHER' && !own ? accessWindow : null };
}

export async function requireVesselReportAccess(actor: VesselReportActor, reportId: string, review = false) {
  const { report } = await resolveVesselReportAccessWithWindow(actor, reportId, review);
  return report;
}

export async function readVesselReportEvidence(actor:VesselReportActor,reportId:string) {
  const { report, accessWindow } = await resolveVesselReportAccessWithWindow(actor,reportId);
  const experimentKey = vesselExperimentKey(report);
  const createdAtFilter = createdAtWindowFilter(accessWindow);
  const denyArtifacts = Boolean(accessWindow?.denyArtifacts);
  const [runs,models,comparisons,attempts,aiAnalysisRow] = denyArtifacts
    ? [[], [], [], [], null]
    : await Promise.all([
        prisma.simulationRun.findMany({
          where: {
            ownerUserId: report.userId,
            sourceDomain: VESSEL_EVIDENCE_DOMAIN,
            summary: { path: ['reportId'], equals: report.id },
            ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
          },
          orderBy: { createdAt: 'asc' },
          include: {
            traces: {
              where: createdAtFilter ? { createdAt: createdAtFilter } : undefined,
              select: { id: true, chunkIndex: true, sampleCount: true, createdAt: true, summaryMetrics: true },
              orderBy: { chunkIndex: 'asc' },
            },
          },
        }),
        prisma.studentModelArtifact.findMany({where:{userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})},orderBy:{createdAt:'asc'}}),
        prisma.comparisonArtifact.findMany({where:{userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})},orderBy:{createdAt:'asc'}}),
        prisma.stepSubmissionAttempt.findMany({where:{userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})},orderBy:{attemptSeq:'asc'}}),
        typeof prisma.virtualSimulationReportAiAnalysis?.findUnique === 'function'
          ? prisma.virtualSimulationReportAiAnalysis.findUnique({ where: { reportId: report.id } })
          : Promise.resolve(null),
      ]);

  let reportView = vesselReportView(report);
  let reportHtml = report.reportHtml;
  let redactAiAnalysis = denyArtifacts;
  if (denyArtifacts) {
    const redacted = toRedactedHistoricalReportView(report, accessWindow?.end ?? report.createdAt);
    reportView = redacted.report;
    reportHtml = redacted.reportHtml;
  } else if (accessWindow?.end && report.updatedAt > accessWindow.end) {
    // 历史窗口报告在离班后被继续编辑：优先从冻结快照读取离班版本，缺失时脱敏避免泄露窗外正文与分数
    let frozenMatched: FrozenVesselReportSlice | undefined;
    if (accessWindow.windowId && typeof prisma.studentClassWindowSnapshot?.findUnique === 'function') {
      const snap = await prisma.studentClassWindowSnapshot.findUnique({
        where: { enrollmentWindowId: accessWindow.windowId },
        select: { studentSnapshotMeta: true },
      });
      const meta = parseFrozenStudentMeta(snap?.studentSnapshotMeta);
      frozenMatched = meta?.vesselReportsSnapshot?.find((item) => item.id === report.id);
    }
    const resolvedHistorical = frozenMatched && !frozenMatched.redactedAfterWindowEnd
      ? toFrozenVesselReportView(frozenMatched)
      : toRedactedHistoricalReportView(report, accessWindow.end);
    reportView = resolvedHistorical.report;
    reportHtml = resolvedHistorical.reportHtml;
    redactAiAnalysis = true;
  }

  const aiAnalysis = !redactAiAnalysis && aiAnalysisRow && (!accessWindow?.end || aiAnalysisRow.generatedAt <= accessWindow.end)
    ? {
        status: aiAnalysisRow.status,
        personaTag: aiAnalysisRow.personaTag,
        overallComment: aiAnalysisRow.overallComment,
        strengths: Array.isArray(aiAnalysisRow.strengths) ? aiAnalysisRow.strengths.map(String) : [],
        weaknesses: Array.isArray(aiAnalysisRow.weaknesses) ? aiAnalysisRow.weaknesses.map(String) : [],
        suggestions: Array.isArray(aiAnalysisRow.suggestions) ? aiAnalysisRow.suggestions.map(String) : [],
        generatedAt: aiAnalysisRow.generatedAt.toISOString(),
      }
    : null;

  // 若后台异步或交卷后完成了独立 AI 学情子表，按需在读视图层将 Section 00 评语无损升级，
  // 全程不回写 VirtualSimulationReport.updatedAt，保障历史带班时间窗不变。
  if (aiAnalysis && reportHtml) {
    reportHtml = hydrateReportHtmlWithAiAnalysis(reportHtml, aiAnalysis);
  }

  return {
    report: reportView,
    reportHtml,
    aiAnalysis,
    runs: runs
      .filter((run) => vesselRunStorageSummary(run).reportId === report.id && isTimestampInAccessWindow(run.createdAt, accessWindow))
      .map((run) => {
        const storageSummary = vesselRunStorageSummary(run);
        const keptTraces = run.traces.filter((trace) => isTimestampInAccessWindow(trace.createdAt, accessWindow));
        const expectedTotalChunks = typeof storageSummary.chunkCount === 'number' ? storageSummary.chunkCount : keptTraces.length;
        const hasPostWindowMutation = Boolean(
          accessWindow?.end
          && (
            keptTraces.length < expectedTotalChunks
            || (run.updatedAt instanceof Date && run.updatedAt > accessWindow.end)
          ),
        );
        if (hasPostWindowMutation) {
          // 历史窗口下若运行在离班后被追加分块或更新状态，禁止返回实时 lastTimeS / chunkCount / controlCount / status
          const clampedSampleCount = keptTraces.reduce((sum, trace) => sum + (trace.sampleCount ?? 0), 0);
          const lastKeptMetrics = keptTraces.at(-1)?.summaryMetrics;
          const clampedTimeS = lastKeptMetrics && typeof lastKeptMetrics === 'object' && !Array.isArray(lastKeptMetrics)
            && typeof (lastKeptMetrics as Record<string, unknown>).lastTimeS === 'number'
            ? ((lastKeptMetrics as Record<string, unknown>).lastTimeS as number)
            : 0;
          return {
            runRef: run.sourceRefId,
            status: 'historical-clamped',
            stepSequence: storageSummary.stepSequence,
            timeS: clampedTimeS,
            summary: {
              schema: storageSummary.schema,
              reportId: storageSummary.reportId,
              experimentKey: storageSummary.experimentKey,
              stepSequence: storageSummary.stepSequence,
              chunkCount: keptTraces.length,
              controlCount: clampedSampleCount,
              lastTimeS: clampedTimeS,
              windowClamped: true,
            },
            traces: keptTraces.map(({ id, chunkIndex, sampleCount }) => ({ id, chunkIndex, sampleCount })),
          };
        }
        return {
          runRef: run.sourceRefId,
          status: run.status,
          stepSequence: storageSummary.stepSequence,
          timeS: storageSummary.lastTimeS,
          summary: run.summary,
          traces: keptTraces.map(({ id, chunkIndex, sampleCount }) => ({ id, chunkIndex, sampleCount })),
        };
      }),
    models: models.filter((m) => isTimestampInAccessWindow(m.createdAt, accessWindow)),
    comparisons: comparisons.filter((c) => isTimestampInAccessWindow(c.createdAt, accessWindow)),
    attempts: attempts.filter((a) => isTimestampInAccessWindow(a.createdAt, accessWindow)),
  };
}

export async function readVesselReportWork(actor:VesselReportActor, reportId:string,kind:string,id:string) {
  const { report, accessWindow } = await resolveVesselReportAccessWithWindow(actor,reportId);
  if (accessWindow?.denyArtifacts) {
    throw new IlabServiceError('实验原始证据不存在或仍在采集中。',404);
  }
  const experimentKey = vesselExperimentKey(report);
  const createdAtFilter = createdAtWindowFilter(accessWindow);
  let reference:string | undefined;
  if (kind === 'attempt') {
    const attempt = await prisma.stepSubmissionAttempt.findFirst({where:{id,userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})}});
    if (attempt && isTimestampInAccessWindow(attempt.createdAt, accessWindow)) {
      reference = (attempt.scoreResult as {workReference?:string})?.workReference;
      if (reference) {
        const work = await readSimulationTraceChunk<Record<string,unknown>>(reference);
        return {...work,outcome:attempt.status,validationFeedback:(attempt.scoreResult as {validationFeedback?:string})?.validationFeedback ?? null};
      }
    }
  } else if (kind === 'comparison') {
    const comparison = await prisma.comparisonArtifact.findFirst({where:{id,userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})}});
    if (comparison && isTimestampInAccessWindow(comparison.createdAt, accessWindow)) {
      reference = (comparison.curveRefs as {uri?:string})?.uri;
      if (reference) return {...await readSimulationTraceChunk<Record<string,unknown>>(reference),factorFlags:comparison.factorFlags};
    }
  } else if (kind === 'trace') {
    const trace = await prisma.simulationTrace.findFirst({where:{id,run:{ownerUserId:report.userId,sourceDomain:VESSEL_EVIDENCE_DOMAIN}},include:{run:true}});
    if (trace && vesselRunStorageSummary(trace.run).reportId === report.id
      && isTimestampInAccessWindow(trace.run.createdAt, accessWindow)
      && isTimestampInAccessWindow(trace.createdAt, accessWindow)
      && (actor.id !== report.userId || trace.run.status !== 'running')) reference = trace.sampleStorageUri ?? undefined;
  }
  if (!reference) throw new IlabServiceError('实验原始证据不存在或仍在采集中。',404);
  return readSimulationTraceChunk<unknown>(reference);
}

/** 人工量规与确定性指标分开保存，最终成绩要求全部评分项和教师身份。 */
export async function reviewVesselCourseReport(actor:VesselReportActor,reportId:string,input:VesselReportReviewInput) {
  const { accessWindow } = await resolveVesselReportAccessWithWindow(actor,reportId,true);
  const createdAtFilter = createdAtWindowFilter(accessWindow);
  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "VirtualSimulationReport" WHERE "id" = ${reportId} FOR UPDATE`;
    const report = await tx.virtualSimulationReport.findUniqueOrThrow({where:{id:reportId}});
    if (accessWindow?.end && report.updatedAt > accessWindow.end) {
      throw new IlabServiceError('该报告在当前教学时间窗结束后已更新，历史教师不能覆盖后续版本。', 409);
    }
    if (report.revision !== input.expectedRevision) throw new IlabServiceError('报告已经更新，请重新读取后复核。',409);
    if (report.status === 'finalized' || !['submitted','pending-review','reviewed'].includes(report.status)) throw new IlabServiceError('当前报告状态无法执行复核。',409);
    const experimentKey = vesselExperimentKey(report);
    let status = report.status;
    let rubric = report.rubric;
    let score = report.score;
    if (input.action === 'return') {
      if (!input.feedback.trim()) throw new IlabServiceError('请说明需要修改的证据或推理。',400);
      status = 'revision-requested';
      // 退回修改时清理旧的教师终选标记并归档旧量规，避免学生补交新尝试后旧尝试/旧量规仍锁定复核台
      await tx.stepSubmissionAttempt.updateMany({
        where:{userId:report.userId,experimentKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})},
        data:{selectedFinalAt:null},
      });
      rubric = report.rubric
        ? ({ archivedBeforeReturn: report.rubric, returnedAt: new Date().toISOString() } as unknown as Prisma.JsonObject)
        : null;
    } else if (input.action === 'start') status = 'pending-review';
    else if (input.action === 'review') {
      if (new Set(input.steps.map((step)=>step.stepSequence)).size !== input.steps.length) throw new IlabServiceError('评分步骤重复。',400);
      for (const step of input.steps) {
        const attempt = await tx.stepSubmissionAttempt.findFirst({where:{id:step.attemptId,userId:report.userId,experimentKey,stepKey:`${report.experimentKey}-step-${step.stepSequence}`,...(createdAtFilter ? {createdAt:createdAtFilter} : {})}});
        if (!attempt || !isTimestampInAccessWindow(attempt.createdAt, accessWindow)) throw new IlabServiceError('评分引用的步骤尝试不存在或不在当前教学时间窗内。',404);
        const limits = vesselCourseStepReviewLimits(report.experimentKey, step.stepSequence);
        if (Object.entries(limits).some(([key,limit]) => (step[key as keyof typeof limits] ?? 0) > limit+1e-7)) throw new IlabServiceError('评分超过本步固定量规。',400);
        if (attempt.status === 'invalid_run' && ((step.operation ?? 0) > 0 || (step.performance ?? 0) > 0)) throw new IlabServiceError('数值无效运行的操作和性能分需要重新核验有效证据。',400);
        await tx.stepSubmissionAttempt.updateMany({where:{userId:report.userId,experimentKey,stepKey:attempt.stepKey,...(createdAtFilter ? {createdAt:createdAtFilter} : {})},data:{selectedFinalAt:null}});
        await tx.stepSubmissionAttempt.update({where:{id:attempt.id},data:{selectedFinalAt:new Date(),scoreResult:{
          ...(attempt.scoreResult as Prisma.JsonObject),teacherReview:{...step},reviewerId:actor.id,reviewedAt:new Date().toISOString(),
        }}});
      }
      const summary = summarizeVesselReview(input.steps);
      rubric = {steps:input.steps,summary} as unknown as Prisma.JsonObject;
      status = summary.complete ? 'reviewed' : 'pending-review';
      score = summary.complete ? (summary.finalScore ?? 0) : report.score;
    } else {
      const steps = (report.rubric as {steps?:VesselStepReview[]})?.steps ?? [];
      const summary = summarizeVesselReview(steps);
      if (report.status !== 'reviewed' || !summary.complete || summary.finalScore === null) throw new IlabServiceError('全部步骤完成教师复核后才能确认最终成绩。',409);
      score = summary.finalScore;
      status = 'finalized';
    }
    const confirmedAt = input.action === 'finalize' ? new Date() : null;
    let reportHtml = report.reportHtml;
    if (confirmedAt) {
      const [reviewer, aiAnalysisRow] = await Promise.all([
        tx.user.findUniqueOrThrow({where:{id:actor.id},select:{name:true}}),
        typeof tx.virtualSimulationReportAiAnalysis?.findUnique === 'function'
          ? tx.virtualSimulationReportAiAnalysis.findUnique({ where: { reportId: report.id } })
          : Promise.resolve(null),
      ]);
      reportHtml = hydrateReportHtmlWithAiAnalysis(reportHtml, aiAnalysisRow);
      reportHtml = finalizeVesselReportHtml(reportHtml,{score,reviewerName:reviewer.name ?? '授课教师',confirmedAt,
        feedback:input.feedback,steps:(rubric as {steps:VesselStepReview[]}).steps});
    }
    const saved = await tx.virtualSimulationReport.update({where:{id:report.id},data:{
      status,score,rubric:rubric ?? Prisma.DbNull,reviewerId:actor.id,teacherFeedback:input.feedback,
      reviewedAt:input.action === 'review' ? new Date() : report.reviewedAt,
      finalizedAt:confirmedAt,reportHtml,revision:{increment:1},
    }});
    return {
      view: vesselReportView(saved),
      finalizedReportId: confirmedAt ? saved.id : null,
      studentUserId: saved.userId,
    };
  },{timeout:15000});

  if (outcome.finalizedReportId) {
    const syncOutcome = await uploadCourseReportToIlab({
      reportId: outcome.finalizedReportId,
      actorUserId: outcome.studentUserId,
      allowTeacherFinalize: true,
    }).catch((err: unknown) => {
      console.error('[ilab] 教师终审同步实验空间失败:', err);
      return {
        uploaded: false,
        uploadMode: 'ilab-remote' as const,
        message: err instanceof Error ? err.message : '实验空间回传暂未成功，可稍后点击重试同步。',
      };
    });
    return {
      ...outcome.view,
      ilabSync: {
        uploaded: syncOutcome.uploaded,
        uploadMode: syncOutcome.uploadMode,
        message: syncOutcome.message,
      },
    };
  }

  return outcome.view;
}
