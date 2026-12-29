import { normalizeMetricValue } from '@/features/arena/evaluation/scoring';
import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import { DESTROYER_COURSE_STEPS } from '@/resources/simulations/experiments/destroyer-course';
import { LNG_COURSE_STEPS } from '@/resources/simulations/experiments/lng-course';
import { CONTAINER_COURSE_STEPS } from '@/resources/simulations/experiments/container-course';
import { CRUISE_COURSE_STEPS } from '@/resources/simulations/experiments/cruise-course';
import { DRILLING_COURSE_STEPS } from '@/resources/simulations/experiments/drilling-course';
import { ICEBREAKER_COURSE_STEPS } from '@/resources/simulations/experiments/icebreaker-course';
import { DREDGER_COURSE_STEPS } from '@/resources/simulations/experiments/dredger-course';
import { DESTROYER_STEP_SPECS } from '@/resources/simulations/experiments/destroyer-step-specs';
import { LNG_STEP_SPECS } from '@/resources/simulations/experiments/lng-step-specs';
import { CONTAINER_STEP_SPECS } from '@/resources/simulations/experiments/container-step-specs';
import { CRUISE_STEP_SPECS } from '@/resources/simulations/experiments/cruise-step-specs';
import { DRILLING_STEP_SPECS } from '@/resources/simulations/experiments/drilling-step-specs';
import { ICEBREAKER_STEP_SPECS } from '@/resources/simulations/experiments/icebreaker-step-specs';
import { DREDGER_STEP_SPECS } from '@/resources/simulations/experiments/dredger-step-specs';
import { vesselCourseStepReviewLimits } from './course-report-review-contract';
import { getCourseStepAnswerKey, isAiRubricEligibleStep, type StepAnswerKey } from './course-step-answer-keys';
import type { StepAiRubricResult } from './course-ai-rubric-scorer';

export const V2_SCORING_VERSION = 'v2-tiered-rubric';

export interface V2RunScoringSnapshot {
  runRef: string;
  stepSequence: number;
  status: string;
  timeS: number;
  stopReason?: string | null;
  seed?: number;
  courseSettings?: Record<string, unknown>;
  metrics?: Record<string, number | null> | null;
  fineStepMetrics?: {
    values?: {
      maximumRollDeg?: number;
      rollWarningDurationS?: number;
      surfaceAngleViolationS?: number;
      surfaceRateViolationS?: number;
      shaftSpeedViolationS?: number;
      shaftPowerViolationS?: number;
      systemPowerViolationS?: number;
      positiveMotorWorkJ?: number;
      lng?: {
        maximumCornerHeightM?: number;
        outsideLiquidDomainDurationS?: number;
        finalBowClearanceM?: number | null;
        finalNorthGroundSpeedMps?: number;
        finalHeadingDeg?: number;
        final60sLateralMaximumM?: number;
      } | null;
    };
  } | null;
  voyage?: {
    northM?: number;
    maximumCrossTrackM?: number;
    termination?: { reason?: string; finalWaterSpeedMps?: number } | null;
  } | null;
  berthTermination?: { reason?: string } | null;
  fuelKg?: number | null;
  cruiseComfort?: {
    rollRmsDeg?: number | null;
    rollPeakDeg?: number;
    finServoElectricWorkJ?: number;
    positivePropulsionWorkJ?: number;
    passengers?: Array<{ horizontalAccelerationRmsMps2?: number | null; horizontalAccelerationPeakMps2?: number }>;
  } | null;
  cruiseDerivedMetrics?: {
    msiPercent?: number | null;
    momentSaturationPercent?: number | null;
    postFaultRollPeakDeg?: number | null;
  } | null;
}

export interface V2ModelScoringSnapshot {
  id: string;
  channel?: string;
  residualRms?: number | null;
  naturalPeriodS?: number | null;
  trainingRunRefs?: string[];
}

export interface V2ComparisonScoringSnapshot {
  id: string;
  runRef: string;
  mode: string;
  purpose?: string;
  fitPercent?: number | null;
  rmse?: number | null;
  peakError?: number | null;
  actualSampleCount?: number;
  /** 是否经服务端重新核验指标（历史纯客户端指标为 false，不享受高 FIT 加成）。 */
  metricsVerified?: boolean;
}

export interface StepV2ScoreBreakdown {
  version: typeof V2_SCORING_VERSION;
  stepSequence: number;
  maxPoints: number;
  earnedPoints: number;
  limits: { prediction: number; operation: number; performance: number; interpretation: number };
  dimensions: { prediction: number; operation: number; performance: number; interpretation: number };
  ratios: { prediction: number; operation: number; performance: number; interpretation: number };
  safetyViolation: boolean;
  safetyReasons: string[];
  copySuspect: boolean;
  aiRubricMode: 'hybrid-60-40' | 'deterministic-only' | 'deterministic-fallback';
  aiRubricTier?: 0 | 50 | 80 | 100;
  aiRubricFeedback?: string;
  flags: string[];
}

export interface ScoreVesselStepV2Input {
  courseKey: VesselCourseKey;
  stepSequence: number;
  outcome: 'submitted' | 'scored' | 'below_target' | 'model_mismatch' | 'invalid_run';
  answers: Record<string, string>;
  runs: readonly V2RunScoringSnapshot[];
  models: readonly V2ModelScoringSnapshot[];
  comparisons: readonly V2ComparisonScoringSnapshot[];
  aiRubric?: StepAiRubricResult | null;
}

const COURSE_STEP_DURATIONS: Record<VesselCourseKey, ReadonlyArray<{ runDurationS?: number }>> = {
  destroyer: DESTROYER_COURSE_STEPS,
  lng: LNG_COURSE_STEPS,
  container: CONTAINER_COURSE_STEPS,
  cruise: CRUISE_COURSE_STEPS,
  drilling: DRILLING_COURSE_STEPS,
  icebreaker: ICEBREAKER_COURSE_STEPS,
  dredger: DREDGER_COURSE_STEPS,
};

function isCompleteScoringRun(courseKey: VesselCourseKey, stepSequence: number, run: V2RunScoringSnapshot): boolean {
  if (run.status === 'failed' || run.status === 'running') return false;
  if (run.stopReason === 'failure') return false;
  // 提前完成仅限对应船型与步骤的受服务端核验物理终止状态，严禁其他船型（如驱逐舰）以 arrival 绕过完整时长
  if (courseKey === 'container' && stepSequence >= 11 && stepSequence <= 19) {
    if (run.voyage?.termination?.reason === 'arrived' && run.timeS >= 60) return true;
  }
  if (courseKey === 'lng' && [7, 8, 9, 16, 17, 18, 19].includes(stepSequence)) {
    const hasServerBerthEvidence = Boolean(run.berthTermination?.reason || run.fineStepMetrics?.values?.lng);
    if (hasServerBerthEvidence && run.timeS + 1e-7 >= 60) return true;
  }
  if (courseKey === 'icebreaker' && stepSequence >= 8 && run.stopReason === 'arrival') {
    const finalNorthM = run.metrics?.finalNorthM;
    const iceArrived = run.metrics?.iceTaskCompleted === 1
      || (typeof finalNorthM === 'number' && Number.isFinite(finalNorthM) && finalNorthM >= 800);
    if (iceArrived && run.timeS >= 60) return true;
  }
  if (courseKey === 'icebreaker' && stepSequence === 19 && run.courseSettings?.jamFault === true) {
    return run.timeS + 1e-7 >= 180;
  }
  const required = COURSE_STEP_DURATIONS[courseKey]?.[stepSequence - 1]?.runDurationS ?? 0;
  return required <= 0 ? run.timeS > 0 : run.timeS + 1e-7 >= required;
}

const STEP_SPECS_BY_COURSE: Record<VesselCourseKey, Readonly<Record<number, {
  suggestion?: string;
  predictionSpec?: { kind?: string; prompt?: string; allowRationale?: boolean; sketch?: unknown };
  observationSpec?: { kind?: string; pairs?: Array<{ id: string }>; metrics?: Array<{ key: string }>; slots?: Array<{ id: string; metrics: Array<{ key: string }> }> };
  interpretationSpec?: { checklist?: string[]; placeholder?: string };
  sketchSpec?: unknown;
}>>> = {
  destroyer: DESTROYER_STEP_SPECS,
  lng: LNG_STEP_SPECS,
  container: CONTAINER_STEP_SPECS,
  cruise: CRUISE_STEP_SPECS,
  drilling: DRILLING_STEP_SPECS,
  icebreaker: ICEBREAKER_STEP_SPECS,
  dredger: DREDGER_STEP_SPECS,
};

const CAUSAL_KEYWORDS = [
  '因为', '由于', '导致', '因此', '所以', '从而', '进而', '相比', '对比', '权衡', '代价',
  '边界', '适用', '局限', '假设', '饱和', '滞后', '耦合', '非线性', '残差', '失配',
  '余量', '裕度', '约束', '阻尼', '超调', '稳态', '惯性', '积分', '滤波', '前馈', '分配',
  '停滞', '晃荡', '增阻', '故障', '降速', '卡滞', '断缆', '保护', '外推', '代理',
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function extractNumbers(text: string): number[] {
  const matches = text.match(/-?\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter(Number.isFinite);
}

function charBigrams(text: string): Set<string> {
  const clean = text.replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase();
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 1; i += 1) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

function bigramOverlapRatio(source: string, reference: string): number {
  const src = charBigrams(source);
  const ref = charBigrams(reference);
  if (src.size === 0 || ref.size === 0) return 0;
  let shared = 0;
  for (const gram of src) {
    if (ref.has(gram)) shared += 1;
  }
  return shared / src.size;
}

function uniqueCharRatio(text: string): number {
  const clean = text.replace(/\s+/g, '');
  if (clean.length === 0) return 0;
  return new Set(clean).size / clean.length;
}

function collectMeasuredNumericPool(
  runs: readonly V2RunScoringSnapshot[],
  models: readonly V2ModelScoringSnapshot[],
  comparisons: readonly V2ComparisonScoringSnapshot[],
): number[] {
  const pool: number[] = [];
  const push = (v: number | null | undefined) => {
    if (typeof v === 'number' && Number.isFinite(v)) {
      pool.push(v);
      pool.push(Math.abs(v));
    }
  };
  for (const run of runs) {
    push(run.timeS);
    push(run.fuelKg);
    if (run.metrics) {
      for (const value of Object.values(run.metrics)) {
        push(value);
        if (typeof value === 'number' && Math.abs(value) >= 1000) {
          push(value / 1000);
          push(value / 1e6);
        }
      }
    }
    const fine = run.fineStepMetrics?.values;
    if (fine) {
      push(fine.maximumRollDeg);
      push(fine.rollWarningDurationS);
      push(fine.positiveMotorWorkJ);
      if (typeof fine.positiveMotorWorkJ === 'number') push(fine.positiveMotorWorkJ / 1e6);
      if (fine.lng) {
        push(fine.lng.maximumCornerHeightM);
        push(fine.lng.finalBowClearanceM);
        push(fine.lng.finalNorthGroundSpeedMps);
        push(fine.lng.finalHeadingDeg);
        push(fine.lng.final60sLateralMaximumM);
      }
    }
    if (run.voyage) {
      push(run.voyage.northM);
      push(run.voyage.maximumCrossTrackM);
      push(run.voyage.termination?.finalWaterSpeedMps);
    }
    if (run.cruiseComfort) {
      push(run.cruiseComfort.rollRmsDeg);
      push(run.cruiseComfort.rollPeakDeg);
      if (typeof run.cruiseComfort.finServoElectricWorkJ === 'number') push(run.cruiseComfort.finServoElectricWorkJ / 1e6);
      if (typeof run.cruiseComfort.positivePropulsionWorkJ === 'number') push(run.cruiseComfort.positivePropulsionWorkJ / 1e6);
      for (const p of run.cruiseComfort.passengers ?? []) {
        push(p.horizontalAccelerationRmsMps2);
        push(p.horizontalAccelerationPeakMps2);
      }
    }
    if (run.cruiseDerivedMetrics) {
      push(run.cruiseDerivedMetrics.msiPercent);
      push(run.cruiseDerivedMetrics.momentSaturationPercent);
      push(run.cruiseDerivedMetrics.postFaultRollPeakDeg);
    }
  }
  for (const model of models) {
    push(model.residualRms);
    push(model.naturalPeriodS);
  }
  for (const comparison of comparisons) {
    if (comparison.metricsVerified === false) continue;
    push(comparison.fitPercent);
    push(comparison.rmse);
    push(comparison.peakError);
  }
  return pool;
}

function countVerifiedNumericMatches(citedNumbers: readonly number[], pool: readonly number[]): number {
  if (citedNumbers.length === 0 || pool.length === 0) return 0;
  let matched = 0;
  for (const num of citedNumbers) {
    const ok = pool.some((actual) => {
      const tol = Math.max(0.25, Math.abs(actual) * 0.08);
      return Math.abs(num - actual) <= tol;
    });
    if (ok) matched += 1;
  }
  return matched;
}

function scoreRankingConcordance(submittedRaw: string, correctOrder: readonly string[]): number {
  const submitted = submittedRaw.split(/\s*>\s*/).map((s) => s.trim()).filter(Boolean);
  if (submitted.length !== correctOrder.length) return 0.3;
  const pos = new Map(correctOrder.map((item, idx) => [item, idx]));
  if (submitted.some((item) => !pos.has(item))) return 0.3;
  let concordant = 0;
  let totalPairs = 0;
  for (let i = 0; i < submitted.length; i += 1) {
    for (let j = i + 1; j < submitted.length; j += 1) {
      totalPairs += 1;
      if (pos.get(submitted[i]!)! < pos.get(submitted[j]!)!) concordant += 1;
    }
  }
  if (totalPairs === 0) return 1;
  const ratio = concordant / totalPairs;
  // 全部有序=1.0；部分倒置保留基础预估分 0.35–0.85
  return ratio === 1 ? 1.0 : round2(0.3 + 0.6 * ratio);
}

function extractTargetActualValue(
  hint: NonNullable<StepAnswerKey['numericTarget']>['metricHint'],
  stepRuns: readonly V2RunScoringSnapshot[],
  models: readonly V2ModelScoringSnapshot[],
): number | null {
  const run = stepRuns.at(-1);
  if (!run && hint !== 'roll_period') return null;
  const m = run?.metrics ?? {};
  switch (hint) {
    case 'heading_overshoot':
      return typeof m.headingOvershootPercent === 'number' ? m.headingOvershootPercent : null;
    case 'heading_peak':
      return typeof m.headingOvershootPercent === 'number' ? 10 * (1 + m.headingOvershootPercent / 100) : null;
    case 'bow_clearance':
      return typeof run?.fineStepMetrics?.values?.lng?.finalBowClearanceM === 'number'
        ? run.fineStepMetrics.values.lng.finalBowClearanceM
        : null;
    case 'voyage_eta':
      return typeof run?.timeS === 'number' && run.timeS > 0 ? run.timeS : null;
    case 'voyage_fuel':
      return typeof run?.fuelKg === 'number' ? run.fuelKg : null;
    case 'roll_period': {
      const period = models.find((item) => typeof item.naturalPeriodS === 'number')?.naturalPeriodS;
      return typeof period === 'number' ? period : null;
    }
    case 'roll_peak':
      return typeof run?.cruiseComfort?.rollPeakDeg === 'number' ? run.cruiseComfort.rollPeakDeg : null;
    case 'water_speed_steady':
      return typeof run?.voyage?.termination?.finalWaterSpeedMps === 'number'
        ? run.voyage.termination.finalWaterSpeedMps
        : typeof run?.fineStepMetrics?.values?.lng?.finalNorthGroundSpeedMps === 'number'
          ? run.fineStepMetrics.values.lng.finalNorthGroundSpeedMps
          : null;
    default:
      return null;
  }
}

function scorePredictionDimension(
  courseKey: VesselCourseKey,
  stepSequence: number,
  answers: Record<string, string>,
  stepRuns: readonly V2RunScoringSnapshot[],
  models: readonly V2ModelScoringSnapshot[],
  flags: string[],
): number {
  if (stepSequence === 20) {
    const assumptionText = `${answers.problem ?? ''}\n${answers.identification ?? ''}`.trim();
    const lenScore = Math.min(0.42, 0.18 + assumptionText.length / 320);
    const hasModelParam = /(?:K|T|ζ|ω|模型|参数|惯性|时间常数|残差|RMSE|FIT)/i.test(assumptionText) ? 0.30 : 0.14;
    const hasBoundary = /(?:假设|线性|工作点|代理|教学|适用|局限|忽略|边界)/i.test(assumptionText) ? 0.28 : 0.14;
    return clamp01(lenScore + hasModelParam + hasBoundary);
  }

  const key = getCourseStepAnswerKey(courseKey, stepSequence);
  const spec = STEP_SPECS_BY_COURSE[courseKey]?.[stepSequence];
  const rationale = (answers.predictionRationale ?? '').trim();
  const hasGoodRationale = rationale.length >= 12 && uniqueCharRatio(rationale) >= 0.35;
  let coreScore = 0.78;

  if (key?.strategyChoice) {
    const chosen = (answers.predictionChoice ?? '').trim();
    const mappedFaultStrategy = chosen === 'long_turn' ? 'long-turn' : chosen;
    const latestRun = stepRuns.at(-1);
    const actualStrategy = String(latestRun?.courseSettings?.faultStrategy ?? '');
    const interp = (answers.interpretation ?? '').trim();
    const postFaultPeak = latestRun?.cruiseDerivedMetrics?.postFaultRollPeakDeg ?? latestRun?.cruiseComfort?.rollPeakDeg ?? null;
    const strategyKeywordMap: Record<string, RegExp> = {
      slow: /(?:降速|减速|慢速|低速|航速)/,
      'long-turn': /(?:转向|改向|回转|顶浪|顺浪|浪向)/,
      keep: /(?:保持|原航向|原方案|单鳍|剩余鳍|恒速)/,
    };
    const contradictionMap: Record<string, RegExp> = {
      slow: /(?:未降速|没有降速|无故障|没有故障)/,
      'long-turn': /(?:未转向|没有转向|无故障|没有故障)/,
      keep: /(?:无故障|没有故障)/,
    };
    const mentionsStrategy = mappedFaultStrategy in strategyKeywordMap
      ? strategyKeywordMap[mappedFaultStrategy]!.test(interp)
      : false;
    const contradicts = mappedFaultStrategy in contradictionMap
      ? contradictionMap[mappedFaultStrategy]!.test(interp)
      : false;
    const rollSafeOrExplained = postFaultPeak === null
      || postFaultPeak <= 7.5
      || /(?:越限|超过|偏大|超限|过大|风险|剧烈|恶化)/.test(interp);

    if (!chosen) {
      coreScore = 0.35;
      flags.push('prediction_missing');
    } else if (actualStrategy && mappedFaultStrategy === actualStrategy) {
      if (contradicts) {
        coreScore = 0.50;
        flags.push('strategy_explanation_contradiction');
      } else if (interp.length >= 24 && mentionsStrategy && rollSafeOrExplained) {
        coreScore = 1.0;
      } else if (interp.length >= 16 && (mentionsStrategy || rollSafeOrExplained)) {
        coreScore = 0.80;
      } else {
        coreScore = 0.65;
        flags.push('strategy_outcome_unaligned');
      }
    } else {
      coreScore = 0.60;
      flags.push('strategy_run_mismatch');
    }
  } else if (key?.correctChoice) {
    const chosen = (answers.predictionChoice ?? '').trim();
    if (!chosen) {
      // 兼容仅有手写 prediction 文本的历史/脚本提交
      coreScore = (answers.prediction ?? '').trim().length >= 12 ? 0.72 : 0.3;
    } else if (chosen === key.correctChoice) {
      coreScore = spec?.predictionSpec?.allowRationale ? (hasGoodRationale ? 1.0 : 0.88) : 0.96;
    } else {
      coreScore = hasGoodRationale ? 0.55 : 0.45;
      flags.push('prediction_choice_incorrect');
    }
  } else if (key?.correctOrder) {
    const rankStr = (answers.predictionRank ?? '').trim();
    if (!rankStr) {
      coreScore = (answers.prediction ?? '').trim().length >= 12 ? 0.70 : 0.3;
    } else {
      const concordance = scoreRankingConcordance(rankStr, key.correctOrder);
      coreScore = spec?.predictionSpec?.allowRationale
        ? clamp01(concordance * 0.88 + (hasGoodRationale ? 0.12 : 0))
        : concordance;
      if (concordance < 0.95) flags.push('prediction_ranking_partial');
    }
  } else if (key?.numericTarget) {
    const rawTarget = (answers.predictionTarget ?? '').trim();
    const targetVal = rawTarget.length > 0 ? Number(rawTarget) : Number.NaN;
    if (!rawTarget || !Number.isFinite(targetVal)) {
      coreScore = (answers.prediction ?? '').trim().length >= 10 ? 0.65 : 0.35;
      if (!rawTarget) flags.push('prediction_missing');
    } else {
      const [low, high] = key.numericTarget.plausibleRange;
      const actual = extractTargetActualValue(key.numericTarget.metricHint, stepRuns, models);
      if (actual !== null && Number.isFinite(actual)) {
        const relErr = Math.abs(targetVal - actual) / Math.max(Math.abs(actual), 0.5);
        if (relErr <= 0.15) coreScore = 1.0;
        else if (relErr <= 0.35) coreScore = 0.85;
        else if (relErr <= 0.65 || (targetVal >= low && targetVal <= high)) coreScore = 0.72;
        else coreScore = 0.45;
      } else {
        coreScore = targetVal >= low && targetVal <= high ? (hasGoodRationale ? 0.92 : 0.80) : 0.48;
      }
    }
  } else {
    // 无预设 choice/ranking/numeric（如辨识分析步 S4 / 手绘特征步 S8）
    if (answers.sketchImage?.startsWith('data:image/')) {
      coreScore = answers.sketchBlank === '0' ? 0.95 : 0.75;
    } else if (models.length > 0) {
      coreScore = 0.85;
    } else {
      coreScore = (answers.prediction ?? '').trim().length >= 12 ? 0.78 : 0.55;
    }
  }

  // 若本步附带运行前手绘草图，与主预估加权融合
  if (spec?.predictionSpec?.sketch) {
    let sketchScore = 0.35;
    if (answers.sketchImage?.startsWith('data:image/')) {
      sketchScore = answers.sketchBlank === '0'
        ? ((answers.sketchEvaluation ?? '').trim().length >= 6 ? 1.0 : 0.88)
        : 0.55;
    }
    return clamp01(coreScore * 0.65 + sketchScore * 0.35);
  }
  return clamp01(coreScore);
}

function scoreOperationDimension(
  courseKey: VesselCourseKey,
  stepSequence: number,
  outcome: ScoreVesselStepV2Input['outcome'],
  answers: Record<string, string>,
  runs: readonly V2RunScoringSnapshot[],
  models: readonly V2ModelScoringSnapshot[],
  comparisons: readonly V2ComparisonScoringSnapshot[],
  flags: string[],
): number {
  if (outcome === 'invalid_run') return 0;
  if (outcome === 'model_mismatch') return 0.35;

  if (stepSequence === 20) {
    const validRuns = runs.filter((run) => run.status !== 'failed' && run.status !== 'running');
    const minRuns = courseKey === 'destroyer' ? 4 : ['lng', 'container', 'cruise'].includes(courseKey) ? 5 : 6;
    const runBonus = validRuns.length >= minRuns + 2 ? 0.35 : validRuns.length >= minRuns ? 0.25 : 0.1;
    const modelBonus = models.length >= 2 ? 0.25 : models.length === 1 ? 0.18 : 0;
    const valComp = comparisons.filter((c) => c.purpose !== 'forecast' && (c.actualSampleCount ?? 0) > 0);
    const verifiedValComp = valComp.filter((c) => c.metricsVerified !== false);
    const bestFit = verifiedValComp.reduce((best, c) => Math.max(best, typeof c.fitPercent === 'number' ? c.fitPercent : 0), 0);
    const compBonus = valComp.length === 0
      ? 0
      : verifiedValComp.length === 0
        ? 0.16
        : bestFit >= 80
          ? 0.25
          : bestFit >= 60
            ? 0.18
            : 0.12;
    const valTextBonus = (answers.validation ?? '').trim().length >= 60 ? 0.15 : 0.08;
    return clamp01(runBonus + modelBonus + compBonus + valTextBonus);
  }

  const key = getCourseStepAnswerKey(courseKey, stepSequence);
  const spec = STEP_SPECS_BY_COURSE[courseKey]?.[stepSequence];
  // 有效证据基础分 0.68，其余 0.32 由通道配对准确度、模型 FIT% 或结构化观测完整度决定
  let bonus = 0.18;

  if (key?.correctChannelPairs) {
    const entries = Object.entries(key.correctChannelPairs);
    const correctCount = entries.filter(([pairId, expected]) => answers[`obs_match_${pairId}`]?.trim() === expected).length;
    const accuracy = entries.length > 0 ? correctCount / entries.length : 1;
    bonus = 0.32 * accuracy;
    if (accuracy < 1) flags.push(`channel_match_${correctCount}_of_${entries.length}`);
  } else {
    const stepValidations = comparisons.filter((c) => c.purpose !== 'forecast' && (c.actualSampleCount ?? 0) > 0);
    if (stepValidations.length > 0) {
      const verifiedValidations = stepValidations.filter((c) => c.metricsVerified !== false);
      const bestFit = verifiedValidations.reduce(
        (best, item) => Math.max(best, typeof item.fitPercent === 'number' && Number.isFinite(item.fitPercent) ? item.fitPercent : -1),
        -1,
      );
      if (verifiedValidations.length === 0) bonus = 0.20;
      else if (bestFit >= 85) bonus = 0.32;
      else if (bestFit >= 70) bonus = 0.23;
      else if (bestFit >= 50) bonus = 0.16;
      else if (bestFit >= 0) {
        bonus = 0.08;
        flags.push('low_validation_fit');
      } else {
        bonus = 0.20;
      }
    } else if (spec?.observationSpec?.kind === 'structured_metrics' && spec.observationSpec.metrics?.length) {
      const total = spec.observationSpec.metrics.length;
      const filled = spec.observationSpec.metrics.filter((m) => Boolean(answers[`obs_metric_${m.key}`]?.trim())).length;
      bonus = 0.10 + 0.22 * (filled / total);
    } else if (spec?.observationSpec?.kind === 'multi_run_slots' && spec.observationSpec.slots?.length) {
      const keys = spec.observationSpec.slots.flatMap((slot) => slot.metrics.map((m) => `obs_slot_${slot.id}_${m.key}`));
      const filled = keys.filter((k) => Boolean(answers[k]?.trim())).length;
      bonus = keys.length > 0 ? 0.10 + 0.22 * (filled / keys.length) : 0.20;
    } else if (models.length > 0) {
      const hasLowResidual = models.some((m) => typeof m.residualRms === 'number' && Number.isFinite(m.residualRms) && m.residualRms >= 0);
      bonus = hasLowResidual ? 0.28 : 0.20;
    } else {
      const obsLen = (answers.observation ?? '').trim().length;
      bonus = obsLen >= 30 ? 0.26 : obsLen >= 10 ? 0.18 : 0.10;
    }
  }

  return clamp01(0.68 + bonus);
}

interface MetricScoreItem {
  value: number | null | undefined;
  direction: 'minimize' | 'maximize' | 'target';
  idealValue: number;
  unacceptableValue: number;
  weight: number;
}

function weightedMetricScore(items: readonly MetricScoreItem[], defaultRatio = 0.72): number {
  let weightedSum = 0;
  let weightTotal = 0;
  for (const item of items) {
    if (typeof item.value !== 'number' || !Number.isFinite(item.value)) continue;
    const norm = normalizeMetricValue(
      { direction: item.direction, idealValue: item.idealValue, unacceptableValue: item.unacceptableValue },
      item.value,
    );
    weightedSum += norm * item.weight;
    weightTotal += item.weight;
  }
  if (weightTotal <= 0) return defaultRatio;
  // 将归一化结果映射至 [0.50, 1.0]，使无硬越限的默认参数落在 ~0.70–0.78，主动调优 ~0.85–0.90，帕累托优异 0.94–1.0
  // （硬安全越限由调用方单独封顶至 <= 0.50）
  const raw = weightedSum / weightTotal;
  return clamp01(0.50 + 0.50 * raw);
}

function evaluateSingleRunPerformance(
  courseKey: VesselCourseKey,
  stepSequence: number,
  run: V2RunScoringSnapshot,
): { ratio: number; violation: boolean; reasons: string[] } {
  const m = run.metrics ?? {};
  const fine = run.fineStepMetrics?.values;
  const reasons: string[] = [];
  let violation = false;
  let ratio = 0.72;

  if (courseKey === 'destroyer') {
    if ((fine?.rollWarningDurationS ?? 0) > 5) {
      violation = true;
      reasons.push('横摇越过警戒阈值持续超 5 s');
    }
    if ((fine?.surfaceAngleViolationS ?? 0) > 5 || (fine?.shaftPowerViolationS ?? 0) > 5) {
      violation = true;
      reasons.push('舵角或主机功率触发硬约束越限');
    }
    ratio = weightedMetricScore([
      { value: m.headingRmseDeg, direction: 'minimize', idealValue: 1.8, unacceptableValue: 9.5, weight: 0.35 },
      { value: m.headingOvershootPercent, direction: 'minimize', idealValue: 6, unacceptableValue: 38, weight: 0.25 },
      { value: m.rudderTotalVariationDeg, direction: 'minimize', idealValue: 180, unacceptableValue: 1800, weight: 0.2 },
      { value: fine?.maximumRollDeg ?? m.maximumRollDeg, direction: 'minimize', idealValue: 3.5, unacceptableValue: 9.5, weight: 0.2 },
    ]);
  } else if (courseKey === 'lng') {
    const lng = fine?.lng;
    const crossedStopLine = run.berthTermination?.reason === 'stop_line_crossed'
      || (typeof lng?.finalBowClearanceM === 'number' && lng.finalBowClearanceM < 0);
    if (crossedStopLine) {
      violation = true;
      reasons.push('船艏越过靠泊停止线');
    }
    if ((lng?.outsideLiquidDomainDurationS ?? 0) > 15) {
      violation = true;
      reasons.push('液舱晃荡长时间超出小幅适用域');
    }
    const isBerth = [7, 8, 9, 16, 17, 18, 19].includes(stepSequence);
    if (isBerth && lng) {
      ratio = weightedMetricScore([
        { value: lng.finalBowClearanceM, direction: 'target', idealValue: 45, unacceptableValue: 260, weight: 0.35 },
        { value: lng.final60sLateralMaximumM, direction: 'minimize', idealValue: 10, unacceptableValue: 85, weight: 0.25 },
        { value: lng.maximumCornerHeightM, direction: 'minimize', idealValue: 0.45, unacceptableValue: 1.8, weight: 0.25 },
        { value: Math.abs(lng.finalNorthGroundSpeedMps ?? 0), direction: 'minimize', idealValue: 0.15, unacceptableValue: 1.6, weight: 0.15 },
      ]);
    } else {
      ratio = weightedMetricScore([
        { value: lng?.maximumCornerHeightM, direction: 'minimize', idealValue: 0.35, unacceptableValue: 1.6, weight: 0.5 },
        { value: fine?.maximumRollDeg ?? m.maximumRollDeg, direction: 'minimize', idealValue: 2.5, unacceptableValue: 8.5, weight: 0.5 },
      ]);
    }
  } else if (courseKey === 'container') {
    const isVoyage = stepSequence >= 11 && stepSequence <= 19;
    const arrived = run.voyage?.termination?.reason === 'arrived' || run.stopReason === 'arrival';
    if (isVoyage && run.voyage && !arrived) {
      violation = true;
      reasons.push('航次未在时限内抵达 6000 m 终点');
    }
    if ((fine?.shaftPowerViolationS ?? 0) > 15 || (fine?.systemPowerViolationS ?? 0) > 15) {
      violation = true;
      reasons.push('推进功率持续超限');
    }
    if (isVoyage) {
      ratio = weightedMetricScore([
        { value: run.voyage?.maximumCrossTrackM, direction: 'minimize', idealValue: 15, unacceptableValue: 160, weight: 0.3 },
        { value: run.fuelKg, direction: 'minimize', idealValue: 2600, unacceptableValue: 6800, weight: 0.35 },
        { value: run.timeS, direction: 'minimize', idealValue: 780, unacceptableValue: 1180, weight: 0.35 },
      ]);
    } else {
      ratio = weightedMetricScore([
        { value: fine?.maximumRollDeg ?? m.maximumRollDeg, direction: 'minimize', idealValue: 2.0, unacceptableValue: 8.0, weight: 0.5 },
        { value: m.headingRmseDeg, direction: 'minimize', idealValue: 1.5, unacceptableValue: 8.0, weight: 0.5 },
      ]);
    }
  } else if (courseKey === 'cruise') {
    const comfort = run.cruiseComfort;
    const derived = run.cruiseDerivedMetrics;
    if ((fine?.rollWarningDurationS ?? 0) > 5) {
      violation = true;
      reasons.push('横摇超警戒角持续超 5 s');
    }
    if (stepSequence === 19 && typeof derived?.postFaultRollPeakDeg === 'number' && derived.postFaultRollPeakDeg > 7.5) {
      violation = true;
      reasons.push('单鳍卡滞故障后横摇峰值超过 7.5° 安全包络');
    }
    ratio = weightedMetricScore([
      { value: comfort?.rollRmsDeg, direction: 'minimize', idealValue: 0.55, unacceptableValue: 3.2, weight: 0.35 },
      { value: comfort?.rollPeakDeg, direction: 'minimize', idealValue: 1.6, unacceptableValue: 6.5, weight: 0.25 },
      { value: derived?.msiPercent, direction: 'minimize', idealValue: 6, unacceptableValue: 35, weight: 0.2 },
      { value: derived?.momentSaturationPercent, direction: 'minimize', idealValue: 8, unacceptableValue: 60, weight: 0.2 },
    ]);
  } else if (courseKey === 'drilling') {
    if (typeof m.maximumPositionErrorM === 'number' && m.maximumPositionErrorM > 2.5) {
      violation = true;
      reasons.push('平台最大偏移超出 2.5 m 井口红色警戒圈');
    }
    if ((fine?.systemPowerViolationS ?? 0) > 10) {
      violation = true;
      reasons.push('动力定位系统总功率持续超限');
    }
    ratio = weightedMetricScore([
      { value: m.positionRmsM, direction: 'minimize', idealValue: 0.45, unacceptableValue: 2.5, weight: 0.35 },
      { value: m.maximumPositionErrorM, direction: 'minimize', idealValue: 1.0, unacceptableValue: 2.8, weight: 0.3 },
      { value: m.headingRmsDeg, direction: 'minimize', idealValue: 0.8, unacceptableValue: 6.0, weight: 0.2 },
      { value: m.normalizedAllocationResidualRms, direction: 'minimize', idealValue: 0.02, unacceptableValue: 0.35, weight: 0.15 },
    ]);
  } else if (courseKey === 'icebreaker') {
    const isIceCorridor = stepSequence >= 10 && stepSequence <= 19;
    const isJamFaultRun = stepSequence === 19 && run.courseSettings?.jamFault === true;
    if (isIceCorridor && !isJamFaultRun && typeof m.stallDurationS === 'number' && m.stallDurationS > 45) {
      violation = true;
      reasons.push('冰区通道长时间停滞超 45 s');
    }
    if ((fine?.rollWarningDurationS ?? 0) > 5 || (fine?.systemPowerViolationS ?? 0) > 10) {
      violation = true;
      reasons.push('破冰工况横摇或总功率超限');
    }
    if (isIceCorridor) {
      ratio = weightedMetricScore([
        { value: m.maximumCrossTrackM, direction: 'minimize', idealValue: 15, unacceptableValue: 120, weight: 0.35 },
        { value: m.stallDurationS, direction: 'minimize', idealValue: 0, unacceptableValue: 60, weight: 0.3 },
        { value: m.energyPerDistanceJPerM, direction: 'minimize', idealValue: 2.5e6, unacceptableValue: 1.2e7, weight: 0.35 },
      ]);
    } else {
      ratio = weightedMetricScore([
        { value: m.headingRmseDeg, direction: 'minimize', idealValue: 1.8, unacceptableValue: 9.0, weight: 0.5 },
        { value: m.headingOvershootPercent, direction: 'minimize', idealValue: 8, unacceptableValue: 40, weight: 0.5 },
      ]);
    }
  } else if (courseKey === 'dredger') {
    if ((m.dredgerHardViolationDurationS ?? 0) > 1.0) {
      violation = true;
      reasons.push('绞吸机构硬约束（张力/钢桩/功率）超限');
    }
    if ((m.dredgerSoilDomainViolationDurationS ?? 0) > 10.0) {
      violation = true;
      reasons.push('切削适用域长时间越界');
    }
    ratio = weightedMetricScore([
      { value: m.dredgerSwayRmsMps, direction: 'minimize', idealValue: 0.012, unacceptableValue: 0.055, weight: 0.3 },
      { value: m.dredgerDepthRmsM, direction: 'minimize', idealValue: 0.08, unacceptableValue: 0.35, weight: 0.3 },
      { value: m.dredgerSpecificEnergyJPerM3, direction: 'minimize', idealValue: 1.5e6, unacceptableValue: 8.0e6, weight: 0.2 },
      { value: m.dredgerChatterEventCount, direction: 'minimize', idealValue: 0, unacceptableValue: 8, weight: 0.2 },
    ]);
  }

  if (violation) {
    ratio = Math.min(ratio, 0.5);
  }
  return { ratio: clamp01(ratio), violation, reasons };
}

function scorePerformanceDimension(
  courseKey: VesselCourseKey,
  stepSequence: number,
  limits: { performance: number },
  outcome: ScoreVesselStepV2Input['outcome'],
  runs: readonly V2RunScoringSnapshot[],
  answers: Record<string, string>,
): { ratio: number; safetyViolation: boolean; safetyReasons: string[] } {
  if (limits.performance <= 0) {
    return { ratio: 0, safetyViolation: false, safetyReasons: [] };
  }
  if (outcome === 'invalid_run') {
    return { ratio: 0, safetyViolation: false, safetyReasons: [] };
  }
  if (stepSequence === 20) {
    // 第 20 步 performance = 方案比较 (2分)
    const compText = `${answers.comparison ?? ''}\n${answers.revision ?? ''}`.trim();
    const hasContrast = /(?:相比|对比|方案|改善|降低|提高|权衡|代价|未见|修正)/i.test(compText);
    const nums = extractNumbers(compText);
    const lenRatio = Math.min(0.45, 0.22 + compText.length / 320);
    const ratio = clamp01(lenRatio + (hasContrast ? 0.30 : 0.16) + (nums.length >= 2 ? 0.25 : nums.length === 1 ? 0.16 : 0.08));
    return { ratio, safetyViolation: false, safetyReasons: [] };
  }

  const completeStepRuns = runs.filter(
    (run) => run.stepSequence === stepSequence && isCompleteScoringRun(courseKey, stepSequence, run),
  );
  if (completeStepRuns.length === 0) {
    return {
      ratio: 0.45,
      safetyViolation: false,
      safetyReasons: ['缺少满足本步时长要求的完整物理运行'],
    };
  }

  const evaluations = completeStepRuns.map((run) => evaluateSingleRunPerformance(courseKey, stepSequence, run));
  if (stepSequence === 19 && evaluations.length >= 2) {
    // 未见工况验证：取所有完整盲测运行均分；任意一次触发硬安全越限则强制封顶 ≤0.50 并保留学习过程
    const avgRatio = evaluations.reduce((sum, item) => sum + item.ratio, 0) / evaluations.length;
    const anyViolation = evaluations.some((item) => item.violation);
    const reasons = [...new Set(evaluations.flatMap((item) => item.reasons))];
    return {
      ratio: anyViolation ? Math.min(avgRatio, 0.5) : clamp01(avgRatio),
      safetyViolation: anyViolation,
      safetyReasons: reasons,
    };
  }
  if (stepSequence >= 16 && stepSequence <= 18) {
    // 综合设计步：取最近一次完整运行（不能被后续 1 秒未完整运行掩盖越限）
    const latest = evaluations.at(-1)!;
    return { ratio: latest.ratio, safetyViolation: latest.violation, safetyReasons: latest.reasons };
  }
  // 单因素探索步（步骤 5–15）：学生必须同时跑未优化基线与优化组，取本步最佳完整运行避免误伤基线对照
  const best = evaluations.reduce((acc, item) => (item.ratio >= acc.ratio ? item : acc), evaluations[0]!);
  return { ratio: best.ratio, safetyViolation: best.violation, safetyReasons: best.reasons };
}

function scoreDeterministicInterpretation(
  courseKey: VesselCourseKey,
  stepSequence: number,
  answers: Record<string, string>,
  runs: readonly V2RunScoringSnapshot[],
  models: readonly V2ModelScoringSnapshot[],
  comparisons: readonly V2ComparisonScoringSnapshot[],
  flags: string[],
): { ratio: number; copySuspect: boolean } {
  const text = stepSequence === 20
    ? [answers.conclusion, answers.problem, answers.comparison, answers.revision].filter(Boolean).join('\n').trim()
    : (answers.interpretation ?? '').trim();

  if (!text || text.length < 6) {
    flags.push('interpretation_empty');
    return { ratio: 0.2, copySuspect: false };
  }

  const spec = STEP_SPECS_BY_COURSE[courseKey]?.[stepSequence];
  const referenceCorpus = [
    ...(spec?.interpretationSpec?.checklist ?? []),
    spec?.suggestion ?? '',
    spec?.predictionSpec?.prompt ?? '',
  ].join(' ');
  const copyOverlap = referenceCorpus.length > 0 ? bigramOverlapRatio(text, referenceCorpus) : 0;
  const copySuspect = text.length >= 16 && copyOverlap >= 0.72;
  if (copySuspect) {
    flags.push('interpretation_copy_suspect');
  }

  // 1) 有效篇幅与字符多样性 (0–0.36)
  const diversity = uniqueCharRatio(text);
  const targetLen = stepSequence === 20 ? 280 : 125;
  const lengthRaw = Math.min(1, text.length / targetLen);
  const lengthScore = (diversity < 0.25 ? 0.35 : 1) * (0.20 + 0.16 * lengthRaw);

  // 2) 反照抄分 (0–0.24)
  const originalityScore = copySuspect ? 0.03 : copyOverlap >= 0.55 ? 0.14 : 0.24;

  // 3) 实测数值核验与因果边界深度 (0–0.40)
  const citedNumbers = extractNumbers(text);
  const pool = collectMeasuredNumericPool(runs, models, comparisons);
  const verifiedMatches = countVerifiedNumericMatches(citedNumbers, pool);
  const hasUnitsOrSymbols = /(?:°|%|m\/s|rad\/s|Hz|MW|MJ|kN|kg|m³|RMSE|FIT|RMS|Kp|Ki|Kd|秒|s\b)/i.test(text);

  let numericScore = 0.09;
  if (citedNumbers.length > 0) {
    numericScore = verifiedMatches >= 3 ? 0.28 : verifiedMatches === 2 ? 0.24 : verifiedMatches === 1 ? 0.19 : hasUnitsOrSymbols ? 0.14 : 0.11;
  } else if (hasUnitsOrSymbols) {
    numericScore = 0.12;
  }

  const causalHits = CAUSAL_KEYWORDS.filter((kw) => text.includes(kw)).length;
  const causalScore = causalHits >= 5 ? 0.12 : causalHits >= 3 ? 0.09 : causalHits >= 1 ? 0.06 : 0.03;

  const rawRatio = clamp01(lengthScore + originalityScore + numericScore + causalScore);
  return {
    ratio: copySuspect ? Math.min(rawRatio, 0.45) : rawRatio,
    copySuspect,
  };
}

/**
 * 七船 20 步 v2-tiered-rubric 核心客观初评引擎（纯函数）。
 * 保持 20 步固定总分分布与四维量规上限，区分手册默认跟做（72–82）、主动调优（83–91）与帕累托优异（92–100）。
 */
export function scoreVesselStepAttemptV2(input: ScoreVesselStepV2Input): StepV2ScoreBreakdown {
  const { courseKey, stepSequence, outcome, answers, runs, models, comparisons, aiRubric } = input;
  const limits = vesselCourseStepReviewLimits(courseKey, stepSequence);
  const maxPoints = round2(limits.prediction + limits.operation + limits.performance + limits.interpretation);
  const flags: string[] = [];

  const stepRuns = stepSequence === 20
    ? runs
    : runs.filter((run) => run.stepSequence === stepSequence);

  const predRatio = scorePredictionDimension(courseKey, stepSequence, answers, stepRuns, models, flags);
  const opRatio = scoreOperationDimension(courseKey, stepSequence, outcome, answers, runs, models, comparisons, flags);
  const perfResult = scorePerformanceDimension(courseKey, stepSequence, limits, outcome, runs, answers);
  if (perfResult.safetyViolation) {
    flags.push('safety_hard_constraint_cap');
  }

  const detInterp = scoreDeterministicInterpretation(courseKey, stepSequence, answers, runs, models, comparisons, flags);
  const aiEligible = isAiRubricEligibleStep(courseKey, stepSequence);
  let interpRatio = detInterp.ratio;
  let aiRubricMode: StepV2ScoreBreakdown['aiRubricMode'] = 'deterministic-only';
  let aiRubricTier: StepV2ScoreBreakdown['aiRubricTier'];
  let aiRubricFeedback: string | undefined;

  if (aiEligible) {
    if (aiRubric && typeof aiRubric.tier === 'number') {
      interpRatio = clamp01(detInterp.ratio * 0.6 + (aiRubric.tier / 100) * 0.4);
      aiRubricMode = 'hybrid-60-40';
      aiRubricTier = aiRubric.tier;
      aiRubricFeedback = aiRubric.conciseFeedback;
    } else {
      aiRubricMode = 'deterministic-fallback';
    }
  }

  const dimensions = {
    prediction: round2(limits.prediction * predRatio),
    operation: round2(limits.operation * opRatio),
    performance: round2(limits.performance * perfResult.ratio),
    interpretation: round2(limits.interpretation * interpRatio),
  };
  const earnedPoints = Math.min(
    maxPoints,
    round2(dimensions.prediction + dimensions.operation + dimensions.performance + dimensions.interpretation),
  );

  return {
    version: V2_SCORING_VERSION,
    stepSequence,
    maxPoints,
    earnedPoints,
    limits,
    dimensions,
    ratios: {
      prediction: round2(predRatio),
      operation: round2(opRatio),
      performance: round2(perfResult.ratio),
      interpretation: round2(interpRatio),
    },
    safetyViolation: perfResult.safetyViolation,
    safetyReasons: perfResult.safetyReasons,
    copySuspect: detInterp.copySuspect,
    aiRubricMode,
    ...(aiRubricTier !== undefined ? { aiRubricTier } : {}),
    ...(aiRubricFeedback ? { aiRubricFeedback } : {}),
    flags,
  };
}
