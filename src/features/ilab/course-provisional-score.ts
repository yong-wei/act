import { STEP_SCORE_DISTRIBUTION } from '@/resources/simulations/contracts/experiment-step';
import type { StepV2ScoreBreakdown } from './course-v2-scoring';

export interface ObjectiveAttemptLike {
  stepKey?: string;
  attemptSeq: number;
  status: string;
  selectedFinalAt: Date | string | null;
  explanation?: string | null;
  scoreResult?: unknown;
}

export interface ProvisionalStepDimensionLimits {
  prediction: number;
  operation: number;
  performance: number;
  interpretation: number;
}

export interface ProvisionalStepDimensionPrefill {
  prediction: number;
  operation: number;
  performance: number;
  interpretation: number;
  feedback: string;
  usedV2: boolean;
}

export interface ProvisionalStepScore {
  seq: number;
  maxPoints: number;
  earnedPoints: number;
  status: string;
  attemptCount: number;
  explanation: string | null;
  v2Score?: StepV2ScoreBreakdown | null;
}

export interface ObjectiveCourseProvisionalSummary {
  totalScore: number;
  completedStepCount: number;
  bySeq: Map<number, ProvisionalStepScore>;
  scoringMode: 'v2-tiered-rubric' | 'legacy-status-ratio';
}

export const ATTEMPT_STATUS_WEIGHT: Record<string, { priority: number; ratio: number }> = {
  submitted: { priority: 3, ratio: 1.0 },
  scored: { priority: 3, ratio: 1.0 },
  below_target: { priority: 3, ratio: 0.75 },
  model_mismatch: { priority: 2, ratio: 0.45 },
  invalid_run: { priority: 1, ratio: 0.2 },
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

const clampDimensionScore = (raw: number, limit: number): number => {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 0;
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(safeLimit, round2(raw)));
};

export function parseSelectedFinalAtMs(value: Date | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export function parseCourseStepSeq(stepKey: string): number | null {
  const match = /-step-(\d+)$/.exec(stepKey);
  if (!match) return null;
  const seq = Number(match[1]);
  return Number.isInteger(seq) && seq >= 1 && seq <= 20 ? seq : null;
}

export function extractStepV2Score(scoreResult: unknown): StepV2ScoreBreakdown | null {
  if (!scoreResult || typeof scoreResult !== 'object' || Array.isArray(scoreResult)) return null;
  const candidate = (scoreResult as { v2Score?: unknown }).v2Score;
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
  const record = candidate as Partial<StepV2ScoreBreakdown>;
  if (record.version !== 'v2-tiered-rubric' || typeof record.earnedPoints !== 'number' || !Number.isFinite(record.earnedPoints)) {
    return null;
  }
  return record as StepV2ScoreBreakdown;
}

export function computeProvisionalStepDimensionPrefill(
  attempt: Pick<ObjectiveAttemptLike, 'status' | 'scoreResult'>,
  limits: ProvisionalStepDimensionLimits,
): ProvisionalStepDimensionPrefill {
  const isInvalidRun = attempt.status === 'invalid_run';
  const v2 = extractStepV2Score(attempt.scoreResult);
  if (v2) {
    const safetyReasons = Array.isArray(v2.safetyReasons) ? v2.safetyReasons : [];
    return {
      prediction: clampDimensionScore(v2.dimensions?.prediction ?? 0, limits.prediction),
      operation: isInvalidRun ? 0 : clampDimensionScore(v2.dimensions?.operation ?? 0, limits.operation),
      performance: isInvalidRun ? 0 : clampDimensionScore(v2.dimensions?.performance ?? 0, limits.performance),
      interpretation: clampDimensionScore(v2.dimensions?.interpretation ?? 0, limits.interpretation),
      feedback: v2.aiRubricFeedback ?? (safetyReasons.length ? `安全提示：${safetyReasons.join('；')}` : ''),
      usedV2: true,
    };
  }

  const ratio = ATTEMPT_STATUS_WEIGHT[attempt.status]?.ratio ?? 0.5;
  return {
    prediction: clampDimensionScore(limits.prediction * ratio, limits.prediction),
    operation: isInvalidRun ? 0 : clampDimensionScore(limits.operation * ratio, limits.operation),
    performance: isInvalidRun ? 0 : clampDimensionScore(limits.performance * ratio, limits.performance),
    interpretation: clampDimensionScore(limits.interpretation * ratio, limits.interpretation),
    feedback: '',
    usedV2: false,
  };
}

export function selectRepresentativeStepAttempt<T extends ObjectiveAttemptLike>(
  attempts: readonly T[],
): T | null {
  if (attempts.length === 0) return null;
  const selectedFinals = attempts.filter((item) => parseSelectedFinalAtMs(item.selectedFinalAt) !== null);
  if (selectedFinals.length > 0) {
    return selectedFinals.reduce((latest, item) => {
      const itemMs = parseSelectedFinalAtMs(item.selectedFinalAt)!;
      const latestMs = parseSelectedFinalAtMs(latest.selectedFinalAt)!;
      return (itemMs > latestMs || (itemMs === latestMs && item.attemptSeq >= latest.attemptSeq))
        ? item
        : latest;
    });
  }

  // 未经教师终选时：已接受尝试（submitted/scored/below_target）同属最高优先级，
  // 同优先级内严格按最新 attemptSeq 取最终提交，杜绝用历史旧高分替代最新修订尝试或第 20 步重交结果。
  let best = attempts[0]!;
  let bestPriority = ATTEMPT_STATUS_WEIGHT[best.status]?.priority ?? 0;
  for (let i = 1; i < attempts.length; i += 1) {
    const candidate = attempts[i]!;
    const priority = ATTEMPT_STATUS_WEIGHT[candidate.status]?.priority ?? 0;
    if (priority > bestPriority || (priority === bestPriority && candidate.attemptSeq >= best.attemptSeq)) {
      best = candidate;
      bestPriority = priority;
    }
  }
  return best;
}

/**
 * 基于服务端已核验步骤提交尝试自动计算 0–100 客观初评分，供 20 步交卷立即回传与阶段进展评估。
 * 优先采用步骤提交时落盘的 `scoreResult.v2Score`（v2-tiered-rubric），对历史无 v2Score 的旧记录向后兼容原有状态比例折算。
 */
export function computeObjectiveCourseProvisionalScore(
  attemptsBySeq: ReadonlyMap<number, readonly ObjectiveAttemptLike[]>,
  options?: { onlyAccepted?: boolean },
): ObjectiveCourseProvisionalSummary {
  const bySeq = new Map<number, ProvisionalStepScore>();
  let totalRaw = 0;
  let completedStepCount = 0;
  let hasAnyV2 = false;
  const onlyAccepted = Boolean(options?.onlyAccepted);

  for (let seq = 1; seq <= 20; seq += 1) {
    const maxPoints = STEP_SCORE_DISTRIBUTION[seq - 1] ?? 5;
    const seqAttempts = attemptsBySeq.get(seq) ?? [];
    const representative = selectRepresentativeStepAttempt(seqAttempts);
    const rejectedInProgress = Boolean(
      onlyAccepted && representative && (representative.status === 'model_mismatch' || representative.status === 'invalid_run'),
    );
    const v2Score = representative && !rejectedInProgress
      ? extractStepV2Score(representative.scoreResult)
      : null;
    let earnedPoints = 0;
    if (v2Score) {
      hasAnyV2 = true;
      earnedPoints = Math.max(0, Math.min(maxPoints, Math.round(v2Score.earnedPoints * 100) / 100));
    } else {
      const ratio = representative && !rejectedInProgress
        ? (ATTEMPT_STATUS_WEIGHT[representative.status]?.ratio ?? 0.5)
        : 0;
      earnedPoints = Math.max(0, Math.min(maxPoints, Math.round(maxPoints * ratio * 100) / 100));
    }
    if (representative && !rejectedInProgress) {
      completedStepCount += 1;
    }
    totalRaw += earnedPoints;
    bySeq.set(seq, {
      seq,
      maxPoints,
      earnedPoints,
      status: representative?.status ?? 'pending',
      attemptCount: seqAttempts.length,
      explanation: representative?.explanation?.trim() || null,
      v2Score,
    });
  }

  return {
    totalScore: Math.max(0, Math.min(100, Math.round(totalRaw))),
    completedStepCount,
    bySeq,
    scoringMode: hasAnyV2 ? 'v2-tiered-rubric' : 'legacy-status-ratio',
  };
}

export function groupAttemptsBySeq<T extends ObjectiveAttemptLike & { stepKey: string }>(
  attempts: readonly T[],
): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const attempt of attempts) {
    const seq = parseCourseStepSeq(attempt.stepKey);
    if (!seq) continue;
    const list = map.get(seq) ?? [];
    list.push(attempt);
    map.set(seq, list);
  }
  return map;
}

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function statusLabel(status: string): string {
  if (status === 'submitted' || status === 'scored') return '已提交达标';
  if (status === 'below_target') return '已提交（指标待优化）';
  if (status === 'model_mismatch') return '已提交（模型待校核）';
  if (status === 'invalid_run') return '已提交（需补有效采样）';
  return '未提交';
}

export function buildPartialProgressReportHtml(input: {
  courseTitle: string;
  completedStepCount: number;
  provisionalScore: number;
  timeUsedSeconds: number;
  uploadedAt: Date;
  steps: ReadonlyArray<{
    seq: number;
    title: string;
    timeUsed: number;
    earnedPoints: number;
    maxPoints: number;
    evaluation: string;
  }>;
}): string {
  const rows = input.steps.length > 0
    ? input.steps.map((step) => (
      `<tr><td>第 ${step.seq} 步</td><td>${escapeHtml(step.title)}</td><td>${step.timeUsed} 秒</td><td>${step.earnedPoints} / ${step.maxPoints}</td><td>${escapeHtml(statusLabel(step.evaluation) === '未提交' ? step.evaluation : statusLabel(step.evaluation))}</td></tr>`
    )).join('')
    : '<tr><td colspan="5">本次提前回传时暂未正式提交完整步骤，已真实记录本次在线操作时长与接入记录，可随时返回继续完成全部 20 步。</td></tr>';

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.courseTitle)}阶段进度报告</title><style>body{font:14px/1.65 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#102a43;background:#f8fafc;margin:0;padding:24px}.shell{max-width:860px;margin:0 auto;background:#fff;border:1px solid #d9e2ec;border-radius:10px;padding:24px 28px}h1{font-size:20px;color:#0f2942;margin:0 0 8px}.meta{display:flex;flex-wrap:wrap;gap:12px 20px;background:#f1f5f9;border-radius:8px;padding:10px 14px;font-size:13px;margin:12px 0 18px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #d9e2ec;padding:8px 10px;text-align:left}th{background:#0f2942;color:#fff}.note{margin-top:14px;font-size:12px;color:#486581}</style></head><body><main class="shell"><h1>${escapeHtml(input.courseTitle)} · 阶段进度报告（未完结提前回传）</h1><div class="meta"><span>实验状态：进行中（未完成全部 20 步）</span><span>已完成步骤：${input.completedStepCount} / 20</span><span>阶段客观初评：${input.provisionalScore} / 100 分</span><span>累计有效时长：${input.timeUsedSeconds} 秒</span><span>记录时间：${escapeHtml(input.uploadedAt.toLocaleString('zh-CN'))}</span></div><table><thead><tr><th>步序</th><th>步骤名称</th><th>用时</th><th>阶段得分</th><th>状态摘要</th></tr></thead><tbody>${rows}</tbody></table><p class="note">本报告为学习者在实验未全部结束前主动触发的阶段进度同步，用于如实累计实验次数与在线学习时长；后续可随时继续完成全部 20 步并提交正式综合报告。</p></main></body></html>`;
}
