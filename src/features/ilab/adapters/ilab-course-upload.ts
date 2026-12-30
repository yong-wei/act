import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { STEP_SCORE_DISTRIBUTION, type ExperimentStep } from '@/resources/simulations/contracts/experiment-step';
import { CONTAINER_COURSE_STEPS } from '@/resources/simulations/experiments/container-course';
import { findVesselCourse, type VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import { CRUISE_COURSE_STEPS } from '@/resources/simulations/experiments/cruise-course';
import { DESTROYER_COURSE_STEPS } from '@/resources/simulations/experiments/destroyer-course';
import { DREDGER_COURSE_STEPS } from '@/resources/simulations/experiments/dredger-course';
import { DRILLING_COURSE_STEPS } from '@/resources/simulations/experiments/drilling-course';
import { ICEBREAKER_COURSE_STEPS } from '@/resources/simulations/experiments/icebreaker-course';
import { LNG_COURSE_STEPS } from '@/resources/simulations/experiments/lng-course';

import { emptyAiLedger, isAiUsageLedger } from '../ai-data';
import { vesselExperimentKey } from '../course-artifact-service';
import {
  buildPartialProgressReportHtml,
  computeObjectiveCourseProvisionalScore,
  groupAttemptsBySeq,
  selectRepresentativeStepAttempt,
} from '../course-provisional-score';
import { summarizeVesselReview, type VesselStepReview } from '../course-report-review-contract';
import { hydrateReportHtmlWithAiAnalysis } from '@/features/simulations/report';
import type { IlabGrantPayload } from '../grant-cookie';
import {
  ILAB_VESSEL_SHORT_LABEL,
  buildIlabUploadBody,
  formatIlabProjectTitle,
  formatIlabStepTitle,
  type StoredIlabStep,
  type IlabUploadBody,
} from '../payload';
import { IlabServiceError, withIlabRunLock } from '../run-lock';
import { ilabConfig, safeUploadWithAutoRefresh } from '../session-shared';
import { resolveAuthoritativeIlabSyncState } from '../sync-state-projection';
import { mergeStepDrafts, parseStepDrafts, resolveIlabTokenFloorMs } from './ilab-session-lifecycle';

const VESSEL_ID_BY_COURSE_KEY: Record<VesselCourseKey, string> = {
  destroyer: 'destroyer-055',
  lng: 'fleet-lng-changheng',
  container: 'fleet-container-msc',
  cruise: 'fleet-cruise-adora',
  drilling: 'fleet-drill-hysy981',
  icebreaker: 'fleet-icebreaker-xuelong',
  dredger: 'fleet-dredger-tianjing',
};

const COURSE_STEPS_BY_KEY: Record<VesselCourseKey, readonly ExperimentStep[]> = {
  destroyer: DESTROYER_COURSE_STEPS,
  lng: LNG_COURSE_STEPS,
  container: CONTAINER_COURSE_STEPS,
  cruise: CRUISE_COURSE_STEPS,
  drilling: DRILLING_COURSE_STEPS,
  icebreaker: ICEBREAKER_COURSE_STEPS,
  dredger: DREDGER_COURSE_STEPS,
};

function parseStepSeq(stepKey: string): number | null {
  const match = /-step-(\d+)$/.exec(stepKey);
  if (!match) return null;
  const seq = Number(match[1]);
  return Number.isInteger(seq) && seq >= 1 && seq <= 20 ? seq : null;
}

export function stepMetaForCourse(courseKey: VesselCourseKey, seq: number): {
  title: string;
  expectTime: number;
  scoringModel: string;
} {
  const step = COURSE_STEPS_BY_KEY[courseKey]?.[seq - 1];
  const rawTitle = findVesselCourse(courseKey)?.steps[seq - 1]?.title ?? step?.title ?? `第 ${seq} 步`;
  const title = formatIlabStepTitle(ILAB_VESSEL_SHORT_LABEL[courseKey], rawTitle);
  const runDuration = step?.runDurationS;
  const expectTime = typeof runDuration === 'number' && Number.isFinite(runDuration) && runDuration > 0
    ? Math.max(60, Math.round(runDuration))
    : seq === 20
      ? 300
      : 180;
  const isDesignOrAnalysis = step?.rubric.kind === 'design' || step?.stepKind === 'analysis' || seq === 20;
  const scoringModel = isDesignOrAnalysis
    ? '预测与模型辨识+设计性能控制+证据推理'
    : '预测+仿真采样+因果解释';
  return {
    title,
    expectTime,
    scoringModel,
  };
}

export interface StepAttemptTimestamp {
  createdAt: Date;
  updatedAt?: Date;
}

export interface ComputedStepWindow {
  startTime: number;
  endTime: number;
  timeUsed: number;
}

export function resolveSafeIlabRunStartMs(input: {
  runStartMs: number;
  createdAtMs?: number;
  tokenExpiresAt?: Date | null;
  grant?: IlabGrantPayload | null;
  stepDrafts?: unknown;
  nowMs?: number;
}): number {
  const tokenFloorMs = resolveIlabTokenFloorMs({
    tokenExpiresAt: input.tokenExpiresAt,
    grant: input.grant,
    stepDrafts: input.stepDrafts,
    nowMs: input.nowMs,
  });
  const rawStart = Math.floor(input.runStartMs);
  const baseStart = typeof input.createdAtMs === 'number' && Number.isFinite(input.createdAtMs)
    ? Math.min(rawStart, Math.floor(input.createdAtMs))
    : rawStart;
  return tokenFloorMs !== null ? Math.max(baseStart, tokenFloorMs) : baseStart;
}

export const MIN_REAUTHORIZED_SECONDS_PER_STEP = 45;

export class CourseUploadTimingPending extends Error {
  readonly retryAtMs: number;

  constructor(retryAtMs: number) {
    const retryAt = new Date(retryAtMs).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
    super(`本轮记录与成绩已安全保存。因实验空间新授权刚刚生效，为确保上报的实验总用时真实合规，请保持本页（到期自动同步）或于北京时间 ${retryAt} 后点击“重新回传实验空间”完成同步。`);
    this.retryAtMs = retryAtMs;
  }
}

export function scaleDurationsToAvailableSeconds(durations: readonly number[], availableSeconds: number): number[] {
  const count = durations.length;
  if (count === 0) return [];
  const target = Math.floor(availableSeconds);
  const extra = target - count;
  if (extra <= 0) return durations.map(() => 1);
  const weights = durations.map((value) => Math.max(0, Math.floor(value) - 1));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  if (totalWeight <= 0) {
    const base = Math.floor(extra / count);
    const rem = extra - base * count;
    return durations.map((_, index) => 1 + base + (index < rem ? 1 : 0));
  }
  const scaled = weights.map((weight, index) => {
    const numerator = extra * weight;
    const base = Math.floor(numerator / totalWeight);
    const remainder = numerator % totalWeight;
    return { index, value: 1 + base, remainder, original: durations[index]! };
  });
  let left = extra - scaled.reduce((sum, item) => sum + (item.value - 1), 0);
  const order = [...scaled].sort((a, b) => (
    b.remainder - a.remainder
    || b.original - a.original
    || a.index - b.index
  ));
  for (let i = 0; i < left && i < order.length; i += 1) {
    order[i]!.value += 1;
  }
  return scaled.map((item) => item.value);
}

function compactCourseWindows(
  durations: readonly number[],
  floorMs: number,
  lastAttemptMs: number,
  ceilingMs: number,
  enforceCredibleFloor = false,
) {
  if (durations.length === 0) return [];
  const availableSeconds = Math.floor((ceilingMs - floorMs) / 1000);
  const rawTotalSeconds = durations.reduce((total, seconds) => total + seconds, 0);
  const minRequiredSeconds = enforceCredibleFloor
    ? Math.max(durations.length, Math.min(rawTotalSeconds, durations.length * MIN_REAUTHORIZED_SECONDS_PER_STEP))
    : durations.length;
  if (availableSeconds < minRequiredSeconds) {
    throw new CourseUploadTimingPending(floorMs + minRequiredSeconds * 1000 + 2000);
  }
  const durationMs = rawTotalSeconds * 1000;
  const effectiveDurations = floorMs + durationMs > ceilingMs
    ? scaleDurationsToAvailableSeconds(durations, availableSeconds)
    : durations;
  const effectiveDurationMs = effectiveDurations.reduce((total, seconds) => total + seconds * 1000, 0);
  let cursor = Math.max(floorMs + effectiveDurationMs, Math.min(lastAttemptMs, ceilingMs)) - effectiveDurationMs;
  return effectiveDurations.map((timeUsed) => {
    const startTime = cursor;
    cursor += timeUsed * 1000;
    return { startTime, endTime: cursor, timeUsed };
  });
}

/**
 * 根据实验启动时间与各步骤不可变创建时间 `createdAt` 计算不重叠、无挤压且绝不超出当前时刻的起止时间窗口。
 * 忽略会被教师复核 `@updatedAt` 覆盖的 `updatedAt`，若中间存在超过 1800 秒的长时间停顿则把空闲停顿留在两步之间，
 * 并在所有情况下将每步结束时间严格钳制在 `nowMs - 2000` 以内；当指定 `minStartMs` 时起点绝不早于令牌签发下界。
 */
export function buildCourseStepWindows(input: {
  runStartMs: number;
  historicalStartMs?: number;
  attemptsBySeq: ReadonlyMap<number, readonly StepAttemptTimestamp[]>;
  fallbackDurationsBySeq?: ReadonlyMap<number, number>;
  seqs?: readonly number[];
  nowMs?: number;
  minStartMs?: number;
}): ComputedStepWindow[] {
  const targetSeqs = input.seqs ?? Array.from({ length: 20 }, (_, i) => i + 1);
  if (targetSeqs.length === 0) return [];

  const ceilingMs = Math.floor((input.nowMs ?? Date.now()) - 2000);
  const floorStartMs = input.minStartMs !== undefined && Number.isFinite(input.minStartMs)
    ? Math.floor(input.minStartMs)
    : null;
  const clampedRawStart = floorStartMs !== null
    ? Math.max(Math.floor(input.runStartMs), floorStartMs)
    : Math.floor(input.runStartMs);
  const maxAllowedStartForFloor = Math.max(1000, ceilingMs - 1000);
  const effectiveStartMs = floorStartMs !== null
    ? Math.min(clampedRawStart, maxAllowedStartForFloor)
    : Math.min(clampedRawStart, ceilingMs - targetSeqs.length * 2000);

  let maxAttemptMs = effectiveStartMs + 1000;
  for (const seq of targetSeqs) {
    const list = input.attemptsBySeq.get(seq) ?? [];
    for (const item of list) {
      const ts = item.createdAt ?? item.updatedAt;
      if (!ts) continue;
      const ms = Math.floor(ts.getTime());
      if (ms > maxAttemptMs) maxAttemptMs = ms;
    }
  }
  const historicalStartMs = Math.floor(input.historicalStartMs ?? input.runStartMs);
  if (floorStartMs !== null && floorStartMs > historicalStartMs && targetSeqs.some((seq) =>
    (input.attemptsBySeq.get(seq) ?? []).some((attempt) => (attempt.createdAt ?? attempt.updatedAt)?.getTime() < floorStartMs))) {
    // 把凭据签发约束与历史用时估计分开。换票不会清除已完成步骤的用时。
    let previousEnd = historicalStartMs;
    const durations = targetSeqs.map((seq) => {
      const attempts = (input.attemptsBySeq.get(seq) ?? []).map((item) => (item.createdAt ?? item.updatedAt)?.getTime())
        .filter((time): time is number => Number.isFinite(time));
      if (!attempts.length) return input.fallbackDurationsBySeq?.get(seq) ?? MIN_REAUTHORIZED_SECONDS_PER_STEP;
      const first = Math.min(...attempts);
      const last = Math.min(ceilingMs, Math.max(...attempts));
      const measured = last - (last > previousEnd ? previousEnd : first);
      previousEnd = Math.max(previousEnd, last);
      return Math.max(1, Math.min(1800, Math.round(measured / 1000)));
    });
    return compactCourseWindows(durations, floorStartMs, maxAttemptMs, ceilingMs, true);
  }
  const effectiveEndMs = Math.max(effectiveStartMs + 1000, Math.min(ceilingMs, maxAttemptMs));
  const availableSpanMs = effectiveEndMs - effectiveStartMs;
  if (availableSpanMs < targetSeqs.length * 1000 || effectiveEndMs > ceilingMs
    || (floorStartMs !== null && effectiveStartMs < floorStartMs)) {
    const fallbackDurations = floorStartMs !== null
      ? targetSeqs.map((seq) => input.fallbackDurationsBySeq?.get(seq) ?? MIN_REAUTHORIZED_SECONDS_PER_STEP)
      : targetSeqs.map(() => 1);
    return compactCourseWindows(fallbackDurations, floorStartMs ?? effectiveStartMs, maxAttemptMs, ceilingMs, floorStartMs !== null);
  }

  const gapMs = availableSpanMs >= targetSeqs.length * 2000 ? 1000 : 0;
  const strideMs = 1000 + gapMs;

  let cursorMs = effectiveStartMs;
  let prevActualEndMs = effectiveStartMs;
  let prevRawAttemptMs = Math.floor(input.historicalStartMs ?? input.runStartMs);
  const windows: ComputedStepWindow[] = [];

  for (let index = 0; index < targetSeqs.length; index += 1) {
    const seq = targetSeqs[index]!;
    const remainingSteps = targetSeqs.length - 1 - index;
    const maxAllowedEndMs = effectiveEndMs - remainingSteps * strideMs;
    const maxDurationHere = Math.max(1, Math.min(1800, Math.floor((maxAllowedEndMs - cursorMs) / 1000)));
    const seqAttempts = input.attemptsBySeq.get(seq) ?? [];
    const createdTimestamps = seqAttempts
      .map((item) => item.createdAt ?? item.updatedAt)
      .filter((d): d is Date => Boolean(d));
    if (createdTimestamps.length > 0) {
      const sortedCreatedMs = createdTimestamps.map((item) => Math.floor(item.getTime())).sort((a, b) => a - b);
      const firstCreatedMs = sortedCreatedMs[0]!;
      const lastCreatedMs = sortedCreatedMs[sortedCreatedMs.length - 1]!;
      const historicalDurationS = lastCreatedMs > prevRawAttemptMs
        ? Math.round((lastCreatedMs - prevRawAttemptMs) / 1000)
        : Math.round((lastCreatedMs - firstCreatedMs) / 1000);
      prevRawAttemptMs = Math.max(prevRawAttemptMs, lastCreatedMs);
      const clampedEndMs = Math.max(cursorMs + 1000, Math.min(maxAllowedEndMs, lastCreatedMs));
      const baselineStartMs = Math.max(cursorMs, prevActualEndMs);
      let rawSeconds = lastCreatedMs <= cursorMs
        ? historicalDurationS
        : Math.round((clampedEndMs - baselineStartMs) / 1000);
      if (rawSeconds <= 0) {
        rawSeconds = Math.round((lastCreatedMs - firstCreatedMs) / 1000);
      }
      const timeUsed = Math.max(1, Math.min(maxDurationHere, rawSeconds > 0 ? rawSeconds : 5));
      const anchoredStartMs = clampedEndMs - timeUsed * 1000;
      const startTime = anchoredStartMs >= cursorMs ? anchoredStartMs : cursorMs;
      const endTime = startTime + timeUsed * 1000;
      prevActualEndMs = Math.max(prevActualEndMs, clampedEndMs);
      cursorMs = endTime + gapMs;
      windows.push({ startTime, endTime, timeUsed });
    } else {
      const startTime = cursorMs;
      const timeUsed = 1;
      const endTime = startTime + 1000;
      cursorMs = endTime + gapMs;
      windows.push({ startTime, endTime, timeUsed });
    }
  }

  // 清除超过 120s 的跨时段离线停顿空白（例如跨午休/跨夜恢复），保持各步实际活跃耗时不变
  const maxKeptIdleGapMs = 120_000;
  for (let i = 0; i < windows.length; i += 1) {
    const window = windows[i]!;
    const minStart = i === 0 ? effectiveStartMs : windows[i - 1]!.endTime + gapMs;
    if (window.startTime > minStart + maxKeptIdleGapMs) {
      window.startTime = minStart;
      window.endTime = minStart + window.timeUsed * 1000;
    }
  }

  // 将消除离线停顿后的紧凑窗口整体右移锚定到真实末次提交时刻（effectiveEndMs），
  // 确保回传 endTime 与实际交卷时间一致，同时维持 startTime >= effectiveStartMs 与精确活跃耗时不变
  const lastWindow = windows[windows.length - 1];
  if (lastWindow && lastWindow.endTime < effectiveEndMs) {
    const shiftRightMs = effectiveEndMs - lastWindow.endTime;
    for (const window of windows) {
      window.startTime += shiftRightMs;
      window.endTime += shiftRightMs;
    }
  }

  return windows;
}

export function retimeCourseUpload(input: {
  upload: IlabUploadBody;
  historicalStartMs: number;
  attemptsBySeq: ReadonlyMap<number, readonly StepAttemptTimestamp[]>;
  tokenExpiresAt: Date | null;
  grant?: IlabGrantPayload | null;
  stepDrafts: unknown;
  nowMs?: number;
}): IlabUploadBody {
  const { upload, historicalStartMs, attemptsBySeq, tokenExpiresAt, grant, stepDrafts } = input;
  const nowMs = input.nowMs ?? Date.now();
  const minStartMs = resolveIlabTokenFloorMs({ tokenExpiresAt, grant, stepDrafts, nowMs });
  if (minStartMs === null || upload.startTime >= minStartMs) return upload;
  if (upload.steps.length === 0) {
    const endTime = nowMs - 2000;
    const timeUsed = Math.min(upload.timeUsed, Math.floor((endTime - minStartMs) / 1000));
    if (timeUsed < 1) throw new CourseUploadTimingPending(minStartMs + 3000);
    return { ...upload, startTime: endTime - timeUsed * 1000, endTime, timeUsed };
  }
  const fallbackDurationsBySeq = new Map(upload.steps.map((step) => [step.seq, step.timeUsed]));
  const windows = buildCourseStepWindows({
    runStartMs: historicalStartMs,
    historicalStartMs,
    attemptsBySeq,
    fallbackDurationsBySeq,
    seqs: upload.steps.map((step) => step.seq),
    nowMs,
    minStartMs,
  });
  const firstStepStart = windows[0]!.startTime;
  const lastStepEnd = windows.at(-1)!.endTime;
  // Step intervals are whole seconds, but the gaps between them may include milliseconds.
  const timeUsed = Math.ceil((lastStepEnd - firstStepStart) / 1000);
  const startTime = Math.max(minStartMs, lastStepEnd - timeUsed * 1000);
  return {
    ...upload,
    startTime,
    endTime: startTime + timeUsed * 1000,
    timeUsed,
    steps: upload.steps.map((step, index) => ({ ...step, ...windows[index]! })),
  };
}

function stepEvaluationLabel(status: string): string {
  if (status === 'submitted' || status === 'scored') return '已完成并提交本步实验证据与推理';
  if (status === 'below_target') return '已提交，部分指标尚待进一步优化';
  if (status === 'model_mismatch') return '已提交，模型与实际运行条件存在偏差';
  if (status === 'invalid_run') return '已提交，需补充有效数值运行采样';
  return '暂未提交本步有效记录';
}

export interface CourseIlabUploadOutcome {
  uploaded: boolean;
  retryableUpload: boolean;
  uploadMode: 'local-only' | 'dev-bypass' | 'ilab-remote';
  originId: string | null;
  score?: number | null;
  timeUsedSeconds?: number | null;
  uploadedStepCount?: number;
  isPartial?: boolean;
  retryAfterMs?: number | null;
  message: string;
  refreshedGrant: IlabGrantPayload | null;
}

/**
 * 将新版 course-v1 课程报告及其 20 步提交尝试、真实 AiLedger 账本与 HTML 报告
 * 同步关联到 IlabExperimentRun 并按需回传实验空间；20 步提交即计算客观初评分并立即回传，
 * 同时保留教师平台内复核；回传失败时保留全部本平台数据以支持重试。
 */
export async function uploadCourseReportToIlab(input: {
  reportId: string;
  actorUserId: string;
  originId?: string | null;
  grant?: IlabGrantPayload | null;
  allowTeacherFinalize?: boolean;
}): Promise<CourseIlabUploadOutcome> {
  const report = await prisma.virtualSimulationReport.findUnique({
    where: { id: input.reportId },
  });
  if (!report) {
    throw new IlabServiceError('实验报告不存在。', 404);
  }
  if (!input.allowTeacherFinalize && report.userId !== input.actorUserId) {
    throw new IlabServiceError('无权上传该实验报告。', 403);
  }
  if (!report.reportHtml.trim()) {
    throw new IlabServiceError('请先保存或提交实验报告后再同步到实验空间。', 400);
  }
  const aiAnalysisRow = typeof prisma.virtualSimulationReportAiAnalysis?.findUnique === 'function'
    ? await prisma.virtualSimulationReportAiAnalysis.findUnique({ where: { reportId: report.id } })
    : null;
  const effectiveReportHtml = hydrateReportHtmlWithAiAnalysis(report.reportHtml, aiAnalysisRow);

  const course = findVesselCourse(report.experimentKey);
  const courseKey: VesselCourseKey = course?.key ?? 'destroyer';
  const vesselId = VESSEL_ID_BY_COURSE_KEY[courseKey];
  const courseTitle = course?.title || report.title;

  let run = input.originId
    ? await prisma.ilabExperimentRun.findUnique({ where: { originId: input.originId } })
    : null;

  if (run) {
    const ownedByReportUser = run.userId === report.userId;
    const ownedByGrant = Boolean(
      input.grant
      && run.appId === input.grant.appId
      && run.ilabUsername === input.grant.username,
    );
    const roundRef = parseStepDrafts(run.stepDrafts).courseState?.reportClientRef;
    if ((!ownedByReportUser && !ownedByGrant) || run.vesselId !== vesselId
      || (run.reportId && run.reportId !== report.id)
      || (typeof roundRef === 'string' && roundRef !== report.clientRef)
      || (report.experimentVersion && run.experimentVersion !== report.experimentVersion)) {
      run = null;
    }
  }

  if (!run) {
    run = await prisma.ilabExperimentRun.findFirst({
      where: {
        userId: report.userId,
        reportId: report.id,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  if (!run && report.clientRef) {
    run = await prisma.ilabExperimentRun.findFirst({
      where: {
        userId: report.userId,
        vesselId,
        reportId: null,
        stepDrafts: { path: ['courseState', 'reportClientRef'], equals: report.clientRef },
        ...(report.experimentVersion ? { experimentVersion: report.experimentVersion } : {}),
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  if (!run && report.clientRef && input.grant && report.userId === input.actorUserId) {
    run = await prisma.ilabExperimentRun.findFirst({
      where: {
        appId: input.grant.appId,
        ilabUsername: input.grant.username,
        vesselId,
        reportId: null,
        stepDrafts: { path: ['courseState', 'reportClientRef'], equals: report.clientRef },
        ...(report.experimentVersion ? { experimentVersion: report.experimentVersion } : {}),
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  if (!run) {
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'local-only',
      originId: null,
      score: report.status === 'draft' || report.status === 'revision-requested' ? null : report.score,
      message: '实验结果与报告已按本平台规范保存。',
      refreshedGrant: null,
    };
  }

  if (run.reportId !== report.id || !run.userId) {
    run = await withIlabRunLock(run.originId, async (latest, tx) => {
      if (latest.reportId && latest.reportId !== report.id) {
        throw new IlabServiceError('该实验空间会话已关联其他实验报告，无法重复绑定。', 409);
      }
      if (latest.reportId === report.id && latest.userId) {
        return latest;
      }
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          ...(latest.reportId ? {} : { reportId: report.id }),
          ...(latest.userId ? {} : { userId: report.userId }),
        },
      });
    });
  }

  const syncState = resolveAuthoritativeIlabSyncState(run, report);
  const uploadMode = syncState.uploadMode;
  if (report.status === 'draft' || report.status === 'revision-requested') {
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode,
      originId: run.originId,
      message: '请先提交完整 20 步实验报告后再同步完整成绩至实验空间；未完成前可使用“提前回传当前进度”。',
      refreshedGrant: null,
    };
  }

  const isFinalized = report.status === 'finalized' && Boolean(report.finalizedAt);
  const rubricSteps = Array.isArray((report.rubric as { steps?: unknown } | null)?.steps)
    ? ((report.rubric as { steps: VesselStepReview[] }).steps)
    : [];
  if (isFinalized) {
    const reviewSummary = summarizeVesselReview(rubricSteps);
    if (!reviewSummary.complete || reviewSummary.finalScore !== report.score) {
      throw new IlabServiceError('最终量规评分与报告成绩不一致，请核验教师复核记录。', 409);
    }
  }

  const attempts = report.clientRef
    ? await prisma.stepSubmissionAttempt.findMany({
        where: {
          userId: report.userId,
          experimentKey: vesselExperimentKey(report),
        },
        orderBy: [{ stepKey: 'asc' }, { attemptSeq: 'asc' }],
      })
    : [];

  const attemptsBySeq = groupAttemptsBySeq(attempts);
  const provisionalSummary = computeObjectiveCourseProvisionalScore(attemptsBySeq);
  const reviewBySeq = new Map<number, VesselStepReview>(
    rubricSteps.map((step) => [step.stepSequence, step]),
  );

  let effectiveScore = report.score;
  if (!isFinalized && attempts.length > 0 && effectiveScore !== provisionalSummary.totalScore && report.status === 'submitted') {
    effectiveScore = provisionalSummary.totalScore;
  }

  if (uploadMode === 'local-only') {
    const lockedSaved = await withIlabRunLock(run.originId, async (latest, tx) => {
      if (latest.reportId && latest.reportId !== report.id) {
        throw new IlabServiceError('该实验空间会话已关联其他实验报告，无法重复绑定。', 409);
      }
      if (latest.uploadStatus === 'uploaded') {
        return latest;
      }
      const nowMs = Date.now();
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          status: 1,
          score: effectiveScore,
          endTimeMs: BigInt(nowMs),
          timeUsedSeconds: Math.max(1, Math.floor((nowMs - Number(latest.startTimeMs)) / 1000)),
          reportHtml: effectiveReportHtml,
          uploadStatus: 'local-only',
          reportId: report.id,
        },
      });
    });
    if (lockedSaved.uploadStatus === 'uploaded') {
      return {
        uploaded: true,
        retryableUpload: false,
        uploadMode,
        originId: lockedSaved.originId,
        score: lockedSaved.score ?? effectiveScore,
        timeUsedSeconds: lockedSaved.timeUsedSeconds,
        uploadedStepCount: 20,
        message: '成绩与实验报告已完成实验空间回传。',
        refreshedGrant: null,
      };
    }
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'local-only',
      originId: lockedSaved.originId,
      score: effectiveScore,
      message: isFinalized
        ? `实验最终成绩（${effectiveScore} 分）与报告已按本平台规范保存。`
        : `实验成绩（${effectiveScore} 分）与报告已按本平台规范保存。`,
      refreshedGrant: null,
    };
  }

  const uploadMeta = run.uploadResult && typeof run.uploadResult === 'object' && !Array.isArray(run.uploadResult)
    ? run.uploadResult as { finalizedScoreSyncedRevision?: unknown }
    : null;
  const alreadySyncedCurrentFinalize = isFinalized && syncState.syncStage === 'finalized';
  const needsFinalizedOverwrite = isFinalized && run.uploadStatus === 'uploaded' && !alreadySyncedCurrentFinalize;
  const finalizedScoreSyncedRevision = typeof uploadMeta?.finalizedScoreSyncedRevision === 'number'
    ? uploadMeta.finalizedScoreSyncedRevision
    : null;
  const needsFinalizedScoreReupload = isFinalized && !alreadySyncedCurrentFinalize
    && finalizedScoreSyncedRevision !== report.revision;

  if (run.uploadStatus === 'uploaded' && !needsFinalizedOverwrite) {
    return {
      uploaded: true,
      retryableUpload: false,
      uploadMode,
      originId: run.originId,
      score: effectiveScore,
      timeUsedSeconds: run.timeUsedSeconds,
      uploadedStepCount: 20,
      message: isFinalized && run.score !== report.score
        ? `教师终审成绩（${report.score} 分）已保存至本平台；本次实验此前已向实验空间完成初评回传。`
        : '成绩与实验报告已完成实验空间回传。',
      refreshedGrant: null,
    };
  }

  const nowMs = Date.now();
  const trueOriginStartMs = Math.min(Number(run.startTimeMs), run.createdAt.getTime());
  const stepWindows = buildCourseStepWindows({
    runStartMs: trueOriginStartMs,
    attemptsBySeq,
    nowMs,
  });
  const storedSteps: StoredIlabStep[] = [];

  for (let seq = 1; seq <= 20; seq += 1) {
    const meta = stepMetaForCourse(courseKey, seq);
    const maxPoints = STEP_SCORE_DISTRIBUTION[seq - 1] ?? 5;
    const seqAttempts = attemptsBySeq.get(seq) ?? [];
    const selectedAttempt = selectRepresentativeStepAttempt(seqAttempts);
    const review = reviewBySeq.get(seq) ?? null;

    let earnedPoints = 0;
    if (isFinalized && review) {
      const sum = (review.prediction ?? 0) + (review.operation ?? 0) + (review.performance ?? 0) + (review.interpretation ?? 0);
      earnedPoints = Math.max(0, Math.min(maxPoints, sum));
    } else if (attempts.length === 0 && review) {
      const sum = (review.prediction ?? 0) + (review.operation ?? 0) + (review.performance ?? 0) + (review.interpretation ?? 0);
      earnedPoints = Math.max(0, Math.min(maxPoints, sum));
    } else {
      earnedPoints = provisionalSummary.bySeq.get(seq)?.earnedPoints ?? 0;
    }

    const window = stepWindows[seq - 1]!;

    storedSteps.push({
      seq,
      title: meta.title,
      startTime: window.startTime,
      endTime: window.endTime,
      timeUsed: window.timeUsed,
      expectTime: meta.expectTime,
      earnedPoints,
      maxPoints,
      repeatCount: Math.max(1, seqAttempts.length),
      evaluation: review?.feedback?.trim() || (selectedAttempt ? stepEvaluationLabel(selectedAttempt.status) : '未产生有效提交'),
      scoringModel: meta.scoringModel,
      remarks: selectedAttempt?.explanation?.trim()
        || (selectedAttempt ? `共记录 ${seqAttempts.length} 次尝试` : '本步暂无提交记录'),
    });
  }

  const bypass = uploadMode === 'dev-bypass';
  const ledger = isAiUsageLedger(run.aiLedger) ? run.aiLedger : emptyAiLedger();
  const upload = buildIlabUploadBody({
    username: run.ilabUsername,
    appId: bypass ? 'dev' : run.appId,
    originId: run.originId,
    title: formatIlabProjectTitle(courseTitle),
    childProjectTitle: courseTitle,
    status: 1,
    steps: storedSteps,
    ledger,
    pointTotal: 100,
    runStartTimeMs: stepWindows[0]?.startTime ?? trueOriginStartMs,
  });

  if (bypass) {
    const lockedSaved = await withIlabRunLock(run.originId, async (latest, tx) => {
      if (latest.reportId && latest.reportId !== report.id) {
        throw new IlabServiceError('该实验空间会话已关联其他实验报告，无法重复绑定。', 409);
      }
      if (latest.uploadStatus === 'uploaded') {
        return latest;
      }
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          status: 1,
          score: upload.score,
          endTimeMs: BigInt(upload.endTime),
          timeUsedSeconds: upload.timeUsed,
          reportHtml: effectiveReportHtml,
          uploadStatus: 'skipped',
          uploadResult: { skipped: true, reason: 'dev-bypass' } as Prisma.InputJsonValue,
          reportId: report.id,
        },
      });
    });
    if (lockedSaved.uploadStatus === 'uploaded') {
      return {
        uploaded: true,
        retryableUpload: false,
        uploadMode: 'dev-bypass',
        originId: lockedSaved.originId,
        score: lockedSaved.score ?? upload.score,
        timeUsedSeconds: lockedSaved.timeUsedSeconds,
        uploadedStepCount: 20,
        message: '成绩与实验报告已完成实验空间回传。',
        refreshedGrant: null,
      };
    }
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'dev-bypass',
      originId: lockedSaved.originId,
      score: upload.score,
      timeUsedSeconds: upload.timeUsed,
      uploadedStepCount: 20,
      message: `联调模式下已保存实验报告到账号（客观初评 ${upload.score} 分），未触发外部实验空间回传。`,
      refreshedGrant: null,
    };
  }

  const stepDrafts = run.stepDrafts;
  const uploadOutcome = await safeUploadWithAutoRefresh<typeof run>({
    prepareScoreUpload: (tokenExpiresAt, refreshedGrant) => retimeCourseUpload({
      upload,
      historicalStartMs: trueOriginStartMs,
      attemptsBySeq,
      tokenExpiresAt,
      grant: refreshedGrant ?? (input.grant?.accessToken === run.accessToken ? input.grant : null),
      stepDrafts,
    }),
    run,
    config: ilabConfig(),
    upload,
    reportFilename: `${courseKey}-course-report.html`,
    reportTitle: `${courseTitle}实验报告`,
    reportHtml: effectiveReportHtml,
    forceReupload: needsFinalizedScoreReupload || run.status === 2 || run.uploadStatus === 'partial-uploaded',
    allowOverwriteUploaded: needsFinalizedOverwrite,
    uploadResultMeta: isFinalized
      ? { stage: 'finalized', finalizedReportRevision: report.revision }
      : { stage: 'provisional' },
    targetUploadStatus: 'uploaded',
  });

  if (!uploadOutcome.ok) {
    return {
      uploaded: false,
      retryableUpload: true,
      uploadMode: 'ilab-remote',
      originId: run.originId,
      score: upload.score,
      timeUsedSeconds: uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed,
      uploadedStepCount: 20,
      retryAfterMs: uploadOutcome.retryAfterMs ?? null,
      message: isFinalized && needsFinalizedOverwrite
        ? `教师终审成绩（${upload.score} 分）已在本平台生效；实验空间暂未更新（${uploadOutcome.errorMessage}），实验空间当前仍保留此前已回传的有效成绩。`
        : `实验记录与报告已保存到本平台（${isFinalized ? `最终成绩 ${upload.score}` : `成绩 ${upload.score}`} 分），但实验空间回传暂未成功（${uploadOutcome.errorMessage}），请点击“重新回传实验空间”重试。`,
      refreshedGrant: uploadOutcome.refreshedGrant,
    };
  }

  return {
    uploaded: true,
    retryableUpload: false,
    uploadMode: 'ilab-remote',
    originId: run.originId,
    score: uploadOutcome.saved.score ?? upload.score,
    timeUsedSeconds: uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed,
    uploadedStepCount: 20,
    message: isFinalized
      ? `实验最终成绩（${upload.score} 分）、控灵 AI 账本与课程报告已同步回传至实验空间并保存本平台副本。`
      : `实验成绩（${upload.score} 分）、控灵 AI 账本与课程报告已同步回传至实验空间并保存本平台副本（若教师未另行终审，该成绩即为最终成绩）。`,
    refreshedGrant: uploadOutcome.refreshedGrant,
  };
}

/**
 * 在未完成全部 20 步时，生成独立快照 originId 以 status=2 向实验空间回传已完成步骤与真实在线时长，
 * 严禁覆写当前主会话 run 的 originId 或状态，保证学生可继续完成剩余步骤并在第 20 步正式交卷回传。
 */
export async function uploadPartialCourseProgressToIlab(input: {
  courseKey: VesselCourseKey;
  actorUserId: string;
  originId?: string | null;
  reportClientRef?: string | null;
  grant?: IlabGrantPayload | null;
}): Promise<CourseIlabUploadOutcome> {
  const course = findVesselCourse(input.courseKey);
  if (!course) {
    throw new IlabServiceError(`未知实验课程: ${input.courseKey}`, 404);
  }
  const vesselId = VESSEL_ID_BY_COURSE_KEY[course.key];
  const courseTitle = course.title;

  let run = input.originId
    ? await prisma.ilabExperimentRun.findUnique({ where: { originId: input.originId } })
    : null;
  if (run) {
    const ownedByUser = run.userId === input.actorUserId;
    const ownedByGrant = Boolean(input.grant && run.appId === input.grant.appId && run.ilabUsername === input.grant.username);
    if ((!ownedByUser && !ownedByGrant) || run.vesselId !== vesselId) {
      run = null;
    }
  }
  if (!run && input.reportClientRef) {
    run = await prisma.ilabExperimentRun.findFirst({
      where: {
        userId: input.actorUserId,
        vesselId,
        status: 2,
        uploadStatus: { not: 'uploaded' },
        stepDrafts: { path: ['courseState', 'reportClientRef'], equals: input.reportClientRef },
      },
      orderBy: { startTimeMs: 'desc' },
    });
  }
  if (!run) {
    run = await prisma.ilabExperimentRun.findFirst({
      where: {
        userId: input.actorUserId,
        vesselId,
        status: 2,
        uploadStatus: { not: 'uploaded' },
      },
      orderBy: { startTimeMs: 'desc' },
    });
  }

  if (!run) {
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'local-only',
      originId: null,
      isPartial: true,
      message: '未找到进行中的实验空间会话，请从实验空间进入或开启新一轮实验。',
      refreshedGrant: null,
    };
  }

  const uploadMode = resolveAuthoritativeIlabSyncState(run).uploadMode;
  const nowMs = Date.now();
  const trueOriginStartMs = Math.min(Number(run.startTimeMs), run.createdAt.getTime());

  if (uploadMode === 'local-only') {
    const elapsedSeconds = Math.max(1, Math.min(7200, Math.floor((nowMs - trueOriginStartMs) / 1000)));
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'local-only',
      originId: run.originId,
      timeUsedSeconds: elapsedSeconds,
      isPartial: true,
      message: '当前为本机账号会话，未绑定实验空间票据，进度已保存在本平台。',
      refreshedGrant: null,
    };
  }

  const roundRef = input.reportClientRef
    ?? (typeof parseStepDrafts(run.stepDrafts).courseState?.reportClientRef === 'string'
      ? String(parseStepDrafts(run.stepDrafts).courseState!.reportClientRef)
      : null);

  const report = run.reportId
    ? await prisma.virtualSimulationReport.findUnique({ where: { id: run.reportId } })
    : roundRef
      ? await prisma.virtualSimulationReport.findFirst({
          where: { userId: input.actorUserId, experimentKey: course.key, clientRef: roundRef },
        })
      : null;

  if (report && !['draft', 'revision-requested'].includes(report.status)) {
    return uploadCourseReportToIlab({
      reportId: report.id,
      actorUserId: input.actorUserId,
      originId: run.originId,
      grant: input.grant,
    });
  }

  const experimentKey = report ? vesselExperimentKey(report) : roundRef ? `${course.key}:${roundRef}` : null;
  const attempts = experimentKey
    ? await prisma.stepSubmissionAttempt.findMany({
        where: { userId: input.actorUserId, experimentKey },
        orderBy: [{ stepKey: 'asc' }, { attemptSeq: 'asc' }],
      })
    : [];

  const attemptsBySeq = groupAttemptsBySeq(attempts);
  const provisionalSummary = computeObjectiveCourseProvisionalScore(attemptsBySeq, { onlyAccepted: true });
  const acceptedSeqs = [...attemptsBySeq.keys()]
    .filter((seq) => {
      const selected = selectRepresentativeStepAttempt(attemptsBySeq.get(seq) ?? []);
      return Boolean(selected && !['model_mismatch', 'invalid_run'].includes(selected.status));
    })
    .sort((a, b) => a - b);
  // 未完成交卷态（status: 2）只上报真实已通过且最多前 19 步，避免被拒步骤计入已完成数或拖高耗时
  const partialSeqs = acceptedSeqs.length >= 20 ? acceptedSeqs.slice(0, 19) : acceptedSeqs;
  if (partialSeqs.length === 0) {
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode,
      originId: run.originId,
      score: 0,
      timeUsedSeconds: null,
      uploadedStepCount: 0,
      isPartial: true,
      message: '请至少完成并提交第 1 步有效实验记录后，再向实验空间回传阶段进度。',
      refreshedGrant: null,
    };
  }
  const stepWindows = buildCourseStepWindows({
    runStartMs: trueOriginStartMs,
    attemptsBySeq,
    seqs: partialSeqs,
    nowMs,
  });

  const storedSteps: StoredIlabStep[] = partialSeqs.map((seq, idx) => {
    const meta = stepMetaForCourse(course.key, seq);
    const maxPoints = STEP_SCORE_DISTRIBUTION[seq - 1] ?? 5;
    const seqAttempts = attemptsBySeq.get(seq) ?? [];
    const selectedAttempt = selectRepresentativeStepAttempt(seqAttempts);
    const earnedPoints = provisionalSummary.bySeq.get(seq)?.earnedPoints ?? 0;
    const window = stepWindows[idx]!;
    return {
      seq,
      title: meta.title,
      startTime: window.startTime,
      endTime: window.endTime,
      timeUsed: window.timeUsed,
      expectTime: meta.expectTime,
      earnedPoints,
      maxPoints,
      repeatCount: Math.max(1, seqAttempts.length),
      evaluation: selectedAttempt ? stepEvaluationLabel(selectedAttempt.status) : '已完成本步操作',
      scoringModel: meta.scoringModel,
      remarks: selectedAttempt?.explanation?.trim()
        || (selectedAttempt ? `阶段提交 · 共 ${seqAttempts.length} 次尝试` : '阶段记录'),
    };
  });

  const bypass = uploadMode === 'dev-bypass';
  const ledger = isAiUsageLedger(run.aiLedger) ? run.aiLedger : emptyAiLedger();
  const upload = buildIlabUploadBody({
    username: run.ilabUsername,
    appId: bypass ? 'dev' : run.appId,
    originId: run.originId,
    title: formatIlabProjectTitle(courseTitle),
    childProjectTitle: courseTitle,
    status: 2,
    steps: storedSteps,
    ledger,
    pointTotal: 100,
    runStartTimeMs: stepWindows[0]?.startTime ?? trueOriginStartMs,
    nowMs,
  });

  const partialHtml = buildPartialProgressReportHtml({
    courseTitle,
    completedStepCount: storedSteps.length,
    provisionalScore: upload.score,
    timeUsedSeconds: upload.timeUsed,
    uploadedAt: new Date(nowMs),
    steps: storedSteps.map((s) => ({
      seq: s.seq,
      title: s.title,
      timeUsed: s.timeUsed,
      earnedPoints: s.earnedPoints,
      maxPoints: s.maxPoints,
      evaluation: s.evaluation,
    })),
  });

  if (bypass) {
    return {
      uploaded: false,
      retryableUpload: false,
      uploadMode: 'dev-bypass',
      originId: run.originId,
      score: upload.score,
      timeUsedSeconds: upload.timeUsed,
      uploadedStepCount: storedSteps.length,
      isPartial: true,
      message: `联调模式下已生成阶段进度快照（已完成 ${storedSteps.length}/20 步，累计用时 ${upload.timeUsed} 秒，阶段初评 ${upload.score} 分），未触发外部实验空间回传。`,
      refreshedGrant: null,
    };
  }

  const prevPartial = parseStepDrafts(run.stepDrafts).courseState?.lastPartialUpload as
    | { uploadedAtMs?: number; completedStepCount?: number; score?: number }
    | undefined;
  if (
    run.uploadStatus === 'partial-uploaded'
    && prevPartial
    && typeof prevPartial.uploadedAtMs === 'number'
    && nowMs - prevPartial.uploadedAtMs <= 15_000
    && prevPartial.completedStepCount === storedSteps.length
    && prevPartial.score === upload.score
  ) {
    return {
      uploaded: true,
      retryableUpload: false,
      uploadMode: 'ilab-remote',
      originId: run.originId,
      score: run.score ?? upload.score,
      timeUsedSeconds: run.timeUsedSeconds ?? upload.timeUsed,
      uploadedStepCount: storedSteps.length,
      isPartial: true,
      message: `已将当前进度回传至实验空间（已完成 ${storedSteps.length}/20 步，累计用时 ${run.timeUsedSeconds ?? upload.timeUsed} 秒，阶段初评 ${run.score ?? upload.score} 分），不影响继续完成剩余步骤。`,
      refreshedGrant: null,
    };
  }

  const stepDrafts = run.stepDrafts;
  const uploadOutcome = await safeUploadWithAutoRefresh<typeof run>({
    prepareScoreUpload: (tokenExpiresAt, refreshedGrant) => retimeCourseUpload({
      upload,
      historicalStartMs: trueOriginStartMs,
      attemptsBySeq,
      tokenExpiresAt,
      grant: refreshedGrant ?? (input.grant?.accessToken === run.accessToken ? input.grant : null),
      stepDrafts,
    }),
    run,
    config: ilabConfig(),
    upload,
    reportFilename: `${course.key}-partial-progress.html`,
    reportTitle: `${courseTitle}阶段进度报告`,
    reportHtml: partialHtml,
    forceReupload: true,
    skipReportAttachment: true,
    targetUploadStatus: 'partial-uploaded',
  });

  if (!uploadOutcome.ok) {
    return {
      uploaded: false,
      retryableUpload: true,
      uploadMode: 'ilab-remote',
      originId: run.originId,
      score: upload.score,
      timeUsedSeconds: uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed,
      uploadedStepCount: storedSteps.length,
      isPartial: true,
      retryAfterMs: uploadOutcome.retryAfterMs ?? null,
      message: `当前实验数据已保留在本平台，但实验空间阶段回传暂未成功（${uploadOutcome.errorMessage}），可稍后重试。`,
      refreshedGrant: uploadOutcome.refreshedGrant,
    };
  }

  await withIlabRunLock(run.originId, async (lockedRun, tx) => {
    const lockedOriginStartMs = Math.min(Number(lockedRun.startTimeMs), lockedRun.createdAt.getTime());
    const nextDrafts = mergeStepDrafts(lockedRun.stepDrafts, {
      courseState: {
        lastPartialUpload: {
          snapshotOriginId: lockedRun.originId,
          uploadedAtMs: nowMs,
          completedStepCount: storedSteps.length,
          score: upload.score,
          timeUsedSeconds: uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed,
        },
      },
    });
    await tx.ilabExperimentRun.update({
      where: { id: lockedRun.id },
      data: {
        ...(Number(lockedRun.startTimeMs) > lockedRun.createdAt.getTime()
          ? { startTimeMs: BigInt(lockedOriginStartMs) }
          : {}),
        stepDrafts: nextDrafts as unknown as Prisma.InputJsonValue,
      },
    });
  });

  return {
    uploaded: true,
    retryableUpload: false,
    uploadMode: 'ilab-remote',
    originId: run.originId,
    score: upload.score,
    timeUsedSeconds: uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed,
    uploadedStepCount: storedSteps.length,
    isPartial: true,
    message: `已将当前进度回传至实验空间（已完成 ${storedSteps.length}/20 步，累计用时 ${uploadOutcome.saved.timeUsedSeconds ?? upload.timeUsed} 秒，阶段初评 ${upload.score} 分），不影响继续完成剩余步骤。`,
    refreshedGrant: uploadOutcome.refreshedGrant,
  };
}

export interface RescueCourseIlabUploadItem {
  reportId: string;
  originId: string;
  ilabUsername: string;
  vesselId: string;
  currentIlabStatus: number;
  currentUploadStatus: string;
  reportScore: number;
  hadPartialUpload: boolean;
  supersededByUploadedRun: boolean;
  action: 'would-rescue' | 'rescued' | 'skipped-superseded' | 'requires-student-reopen';
  message: string;
}

export interface RescueCourseIlabUploadsSummary {
  dryRun: boolean;
  totalScanned: number;
  rescued: number;
  skippedSuperseded: number;
  requiresStudentReopen: number;
  resetDraftFailedRuns: number;
  items: RescueCourseIlabUploadItem[];
}

/**
 * 扫描并受控抢救本平台已正式提交（submitted/finalized）但未成功回传实验空间（status=1, uploaded）的课程报告；
 * 同时把早期因中途回传失败残留 uploadStatus='failed' 且无阶段回传的草稿会话复位为 pending。
 */
export async function rescueFailedCourseIlabUploads(options?: {
  dryRun?: boolean;
  includeSuperseded?: boolean;
  waitOnTimingPending?: boolean;
}): Promise<RescueCourseIlabUploadsSummary> {
  const dryRun = options?.dryRun ?? true;
  const includeSuperseded = options?.includeSuperseded ?? false;
  const waitOnTimingPending = options?.waitOnTimingPending ?? true;

  const reports = await prisma.virtualSimulationReport.findMany({
    where: {
      status: { in: ['submitted', 'finalized'] },
      reportHtml: { not: '' },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const allCompletedRuns = await prisma.ilabExperimentRun.findMany({
    where: {
      status: 1,
      uploadStatus: 'uploaded',
      appId: { not: 'platform' },
    },
    select: { appId: true, ilabUsername: true, vesselId: true, originId: true },
  });
  const completedOriginIdsByKey = new Map<string, Set<string>>();
  for (const row of allCompletedRuns) {
    const key = `${row.appId}:${row.ilabUsername}:${row.vesselId}`;
    let origins = completedOriginIdsByKey.get(key);
    if (!origins) {
      origins = new Set<string>();
      completedOriginIdsByKey.set(key, origins);
    }
    origins.add(row.originId);
  }

  const items: RescueCourseIlabUploadItem[] = [];
  let rescued = 0;
  let skippedSuperseded = 0;
  let requiresStudentReopen = 0;

  for (const report of reports) {
    let run = await prisma.ilabExperimentRun.findFirst({
      where: { reportId: report.id },
      orderBy: { updatedAt: 'desc' },
    });
    if (!run && report.clientRef) {
      run = await prisma.ilabExperimentRun.findFirst({
        where: {
          userId: report.userId,
          reportId: null,
          stepDrafts: { path: ['courseState', 'reportClientRef'], equals: report.clientRef },
        },
        orderBy: { updatedAt: 'desc' },
      });
    }
    if (!run) continue;
    const syncState = resolveAuthoritativeIlabSyncState(run, report);
    if (syncState.uploadMode !== 'ilab-remote') continue;
    if (syncState.isFullySynced) continue;
    if (run.status === 1 && run.uploadStatus === 'uploaded' && !syncState.finalizedSyncPending) continue;

    const hadPartialUpload = Boolean(parseStepDrafts(run.stepDrafts).courseState?.lastPartialUpload);
    const completedOrigins = completedOriginIdsByKey.get(`${run.appId}:${run.ilabUsername}:${run.vesselId}`);
    const supersededByUploadedRun = Boolean(
      completedOrigins && [...completedOrigins].some((originId) => originId !== run.originId),
    );

    if (supersededByUploadedRun && !hadPartialUpload && !includeSuperseded) {
      skippedSuperseded += 1;
      items.push({
        reportId: report.id,
        originId: run.originId,
        ilabUsername: run.ilabUsername,
        vesselId: run.vesselId,
        currentIlabStatus: run.status,
        currentUploadStatus: run.uploadStatus,
        reportScore: report.score,
        hadPartialUpload,
        supersededByUploadedRun,
        action: 'skipped-superseded',
        message: '同一学生同船型已存在其他已完成回传记录，且本轮未写入阶段进度，已跳过避免重复成绩。',
      });
      continue;
    }

    if (dryRun) {
      items.push({
        reportId: report.id,
        originId: run.originId,
        ilabUsername: run.ilabUsername,
        vesselId: run.vesselId,
        currentIlabStatus: run.status,
        currentUploadStatus: run.uploadStatus,
        reportScore: report.score,
        hadPartialUpload,
        supersededByUploadedRun,
        action: 'would-rescue',
        message: `待重传（当前 status=${run.status}, uploadStatus=${run.uploadStatus}, 平台报告 ${report.score} 分）。`,
      });
      continue;
    }

    let outcome = await uploadCourseReportToIlab({
      reportId: report.id,
      actorUserId: report.userId,
      originId: run.originId,
    });
    if (!outcome.uploaded && outcome.retryAfterMs && outcome.retryAfterMs <= 35_000 && waitOnTimingPending) {
      await new Promise((resolve) => setTimeout(resolve, outcome.retryAfterMs! + 500));
      outcome = await uploadCourseReportToIlab({
        reportId: report.id,
        actorUserId: report.userId,
        originId: run.originId,
      });
    }

    if (outcome.uploaded) {
      rescued += 1;
      const key = `${run.appId}:${run.ilabUsername}:${run.vesselId}`;
      let origins = completedOriginIdsByKey.get(key);
      if (!origins) {
        origins = new Set<string>();
        completedOriginIdsByKey.set(key, origins);
      }
      origins.add(run.originId);
      items.push({
        reportId: report.id,
        originId: run.originId,
        ilabUsername: run.ilabUsername,
        vesselId: run.vesselId,
        currentIlabStatus: run.status,
        currentUploadStatus: run.uploadStatus,
        reportScore: report.score,
        hadPartialUpload,
        supersededByUploadedRun,
        action: 'rescued',
        message: outcome.message,
      });
    } else {
      requiresStudentReopen += 1;
      items.push({
        reportId: report.id,
        originId: run.originId,
        ilabUsername: run.ilabUsername,
        vesselId: run.vesselId,
        currentIlabStatus: run.status,
        currentUploadStatus: run.uploadStatus,
        reportScore: report.score,
        hadPartialUpload,
        supersededByUploadedRun,
        action: 'requires-student-reopen',
        message: outcome.message,
      });
    }
  }

  // 复位早期因中途回传失败残留 uploadStatus='failed' 且无阶段回传的草稿会话，避免再次进入误弹回传失败横幅。
  const failedDraftCandidates = await prisma.ilabExperimentRun.findMany({
    where: {
      appId: { not: 'platform' },
      status: 2,
      uploadStatus: 'failed',
      OR: [
        { reportId: null },
        { report: { status: 'draft' } },
      ],
    },
    select: { id: true, stepDrafts: true, reportId: true },
  });
  const resetIds: string[] = [];
  for (const candidate of failedDraftCandidates) {
    const courseState = parseStepDrafts(candidate.stepDrafts).courseState;
    if (courseState?.lastPartialUpload) continue;
    const draftClientRef = typeof courseState?.reportClientRef === 'string' ? courseState.reportClientRef : null;
    if (!candidate.reportId && draftClientRef) {
      const matchedNonDraft = await prisma.virtualSimulationReport.findFirst({
        where: { clientRef: draftClientRef, status: { not: 'draft' } },
        select: { id: true },
      });
      if (matchedNonDraft) continue;
    }
    resetIds.push(candidate.id);
  }
  let resetDraftFailedRuns = resetIds.length;
  if (!dryRun && resetIds.length > 0) {
    const updated = await prisma.ilabExperimentRun.updateMany({
      where: { id: { in: resetIds }, status: 2, uploadStatus: 'failed' },
      data: { uploadStatus: 'pending' },
    });
    resetDraftFailedRuns = updated.count;
  }

  return {
    dryRun,
    totalScanned: items.length,
    rescued,
    skippedSuperseded,
    requiresStudentReopen,
    resetDraftFailedRuns,
    items,
  };
}
