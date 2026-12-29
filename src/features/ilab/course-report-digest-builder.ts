import { STEP_SCORE_DISTRIBUTION } from '@/resources/simulations/contracts/experiment-step';
import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import { isAiUsageLedger } from './ai-data';
import {
  computeObjectiveCourseProvisionalScore,
  extractStepV2Score,
  groupAttemptsBySeq,
  type ObjectiveAttemptLike,
  type ObjectiveCourseProvisionalSummary,
} from './course-provisional-score';
import { vesselCourseStepReviewLimits } from './course-report-review-contract';
import {
  buildDeterministicReportAiAnalysis,
  buildVesselReportOverviewData,
  sanitizePerformanceDigestForAi,
  type VesselLearningPerformanceDigest,
} from './course-report-ai-analysis';
import { sanitizeSimulationPromptInput } from './course-ai-rubric-scorer';
import type {
  V2ComparisonScoringSnapshot,
  V2ModelScoringSnapshot,
  V2RunScoringSnapshot,
} from './course-v2-scoring';
import type { VesselReportEvidence } from '@/features/simulations/course-report';
import {
  buildFiveAxisRadarFromTotals,
  buildVesselTradeoffComparison,
} from '@/features/simulations/report-overview-builder';
import type {
  OverviewAiCommentary,
  OverviewStepTrajectoryPoint,
  VesselReportOverviewData,
} from '@/features/simulations/report-learning-charts';
import { resolveScoreTierLabel } from '@/features/simulations/report-learning-charts';

export function buildRunScoringSnapshot(run: {
  sourceRefId: string;
  status: string;
  summary: unknown;
}): V2RunScoringSnapshot {
  const s = (run.summary && typeof run.summary === 'object' && !Array.isArray(run.summary)
    ? run.summary
    : {}) as Record<string, unknown>;
  const recoveryHeader = (s.recoveryHeader && typeof s.recoveryHeader === 'object' && !Array.isArray(s.recoveryHeader)
    ? s.recoveryHeader
    : {}) as Record<string, unknown>;
  const cfg = (recoveryHeader.configuration && typeof recoveryHeader.configuration === 'object' && !Array.isArray(recoveryHeader.configuration)
    ? recoveryHeader.configuration
    : {}) as Record<string, unknown>;
  return {
    runRef: run.sourceRefId,
    stepSequence: typeof s.stepSequence === 'number' ? s.stepSequence : 0,
    status: run.status,
    timeS: typeof s.lastTimeS === 'number' ? s.lastTimeS : 0,
    stopReason: typeof s.stopReason === 'string' ? s.stopReason : null,
    seed: typeof cfg.seed === 'number' ? cfg.seed : undefined,
    courseSettings: (recoveryHeader.courseSettings && typeof recoveryHeader.courseSettings === 'object' && !Array.isArray(recoveryHeader.courseSettings))
      ? (recoveryHeader.courseSettings as Record<string, unknown>)
      : undefined,
    metrics: (s.metrics && typeof s.metrics === 'object' && !Array.isArray(s.metrics))
      ? (s.metrics as Record<string, number | null>)
      : null,
    fineStepMetrics: (s.fineStepMetrics as V2RunScoringSnapshot['fineStepMetrics']) ?? null,
    voyage: (s.voyage as V2RunScoringSnapshot['voyage']) ?? null,
    berthTermination: (s.berthTermination as V2RunScoringSnapshot['berthTermination']) ?? null,
    fuelKg: typeof s.fuelKg === 'number' ? s.fuelKg : null,
    cruiseComfort: (s.cruiseComfort as V2RunScoringSnapshot['cruiseComfort']) ?? null,
    cruiseDerivedMetrics: (s.cruiseDerivedMetrics as V2RunScoringSnapshot['cruiseDerivedMetrics']) ?? null,
  };
}

export function buildModelScoringSnapshot(model: {
  id: string;
  clientRef?: string | null;
  structure: unknown;
  identification: unknown;
  trainingRuns: unknown;
}): V2ModelScoringSnapshot {
  const structure = (model.structure && typeof model.structure === 'object' && !Array.isArray(model.structure)
    ? model.structure
    : {}) as Record<string, unknown>;
  const identification = (model.identification && typeof model.identification === 'object' && !Array.isArray(model.identification)
    ? model.identification
    : {}) as Record<string, unknown>;
  const natFreq = typeof structure.natural_freq_rad_s === 'number' && structure.natural_freq_rad_s > 0
    ? (2 * Math.PI) / structure.natural_freq_rad_s
    : null;
  const trainingRunRefs = Array.isArray(model.trainingRuns)
    ? model.trainingRuns
      .map((item) => (item && typeof item === 'object' ? (item as { runRef?: unknown }).runRef : null))
      .filter((ref): ref is string => typeof ref === 'string')
    : [];
  return {
    id: model.clientRef ?? model.id,
    residualRms: typeof identification.residualRms === 'number' ? identification.residualRms : null,
    naturalPeriodS: natFreq,
    trainingRunRefs,
  };
}

export function buildComparisonScoringSnapshot(comparison: {
  id: string;
  clientRef?: string | null;
  physicalRunRef: string;
  mode: string;
  metrics: unknown;
  curveRefs: unknown;
}): V2ComparisonScoringSnapshot {
  const m = (comparison.metrics && typeof comparison.metrics === 'object' && !Array.isArray(comparison.metrics)
    ? comparison.metrics
    : {}) as Record<string, unknown>;
  const refs = (comparison.curveRefs && typeof comparison.curveRefs === 'object' && !Array.isArray(comparison.curveRefs)
    ? comparison.curveRefs
    : {}) as Record<string, unknown>;
  const metricsSource = typeof refs.metricsSource === 'string' ? refs.metricsSource : undefined;
  return {
    id: comparison.clientRef ?? comparison.id,
    runRef: comparison.physicalRunRef,
    mode: comparison.mode,
    purpose: typeof refs.purpose === 'string' ? refs.purpose : undefined,
    fitPercent: typeof m.fit_percent === 'number' ? m.fit_percent : null,
    rmse: typeof m.rmse === 'number' ? m.rmse : null,
    peakError: typeof m.peak_error === 'number' ? m.peak_error : null,
    actualSampleCount: typeof refs.actualSampleCount === 'number' ? refs.actualSampleCount : undefined,
    metricsVerified: metricsSource === 'server-verified',
  };
}

export interface ReportDigestAndOverviewInput {
  courseKey: VesselCourseKey;
  courseTitle: string;
  sections: Record<string, string>;
  assembly: VesselReportEvidence;
  attempts: ReadonlyArray<ObjectiveAttemptLike & { stepKey: string; createdAt: Date; updatedAt?: Date }>;
  runStartMs: number;
  aiLedger?: unknown;
  controlChangesTotal?: number;
  aiCommentaryOverride?: OverviewAiCommentary | null;
}

function computeStepActiveDurationsSeconds(
  runStartMs: number,
  attemptsBySeq: ReadonlyMap<number, ReadonlyArray<{ createdAt: Date; updatedAt?: Date }>>,
): Map<number, number> {
  const result = new Map<number, number>();
  let prevEndMs = Math.floor(runStartMs);
  for (let seq = 1; seq <= 20; seq += 1) {
    const times = (attemptsBySeq.get(seq) ?? [])
      .map((item) => (item.createdAt ?? item.updatedAt)?.getTime())
      .filter((t): t is number => typeof t === 'number' && Number.isFinite(t))
      .sort((a, b) => a - b);
    if (times.length === 0) {
      result.set(seq, 0);
      continue;
    }
    const first = times[0]!;
    const last = times[times.length - 1]!;
    const rawMs = last > prevEndMs ? Math.min(last - prevEndMs, 1_800_000) : Math.max(0, last - first);
    const durationS = Math.max(15, Math.min(1800, Math.round(rawMs / 1000)));
    result.set(seq, durationS);
    prevEndMs = Math.max(prevEndMs, last);
  }
  return result;
}

export function buildReportDigestAndOverview(input: ReportDigestAndOverviewInput): {
  provisional: ObjectiveCourseProvisionalSummary;
  stepScoresPayload: Array<{
    seq: number;
    maxPoints: number;
    earnedPoints: number;
    status: string;
    attemptCount: number;
    v2Score: ReturnType<typeof extractStepV2Score>;
  }>;
  digest: VesselLearningPerformanceDigest;
  overview: VesselReportOverviewData;
} {
  const grouped = groupAttemptsBySeq(input.attempts);
  const provisional = computeObjectiveCourseProvisionalScore(grouped);
  const stepDurations = computeStepActiveDurationsSeconds(input.runStartMs, grouped);

  let predEarned = 0;
  let predMax = 0;
  let opEarned = 0;
  let opMax = 0;
  let perfEarned = 0;
  let perfMax = 0;
  let interpEarned = 0;
  let interpMax = 0;

  const stepTrajectory: OverviewStepTrajectoryPoint[] = [];
  const safetyViolationSteps: number[] = [];
  const copySuspectSteps: number[] = [];
  const stepScoresPayload: Array<{
    seq: number;
    maxPoints: number;
    earnedPoints: number;
    status: string;
    attemptCount: number;
    v2Score: ReturnType<typeof extractStepV2Score>;
  }> = [];

  for (let seq = 1; seq <= 20; seq += 1) {
    const stepSummary = provisional.bySeq.get(seq)!;
    const limits = vesselCourseStepReviewLimits(input.courseKey, seq);
    const maxPoints = STEP_SCORE_DISTRIBUTION[seq - 1] ?? 5;
    predMax += limits.prediction;
    opMax += limits.operation;
    perfMax += limits.performance;
    interpMax += limits.interpretation;

    const v2 = stepSummary.v2Score ?? null;
    if (v2) {
      predEarned += v2.dimensions.prediction;
      opEarned += v2.dimensions.operation;
      perfEarned += v2.dimensions.performance;
      interpEarned += v2.dimensions.interpretation;
      if (v2.safetyViolation) safetyViolationSteps.push(seq);
      if (v2.copySuspect) copySuspectSteps.push(seq);
    } else {
      const ratio = maxPoints > 0 ? stepSummary.earnedPoints / maxPoints : 0;
      predEarned += limits.prediction * ratio;
      opEarned += limits.operation * ratio;
      perfEarned += limits.performance * ratio;
      interpEarned += limits.interpretation * ratio;
    }

    const durationS = stepDurations.get(seq) ?? 0;
    const ratioPct = maxPoints > 0 ? Math.round((stepSummary.earnedPoints / maxPoints) * 100) : 0;
    stepTrajectory.push({
      seq,
      earnedPoints: stepSummary.earnedPoints,
      maxPoints,
      ratioPct,
      attemptCount: stepSummary.attemptCount,
      durationS,
      status: stepSummary.status,
      safetyViolation: v2?.safetyViolation ?? false,
      copySuspect: v2?.copySuspect ?? false,
    });
    stepScoresPayload.push({
      seq,
      maxPoints,
      earnedPoints: stepSummary.earnedPoints,
      status: stepSummary.status,
      attemptCount: stepSummary.attemptCount,
      v2Score: v2,
    });
  }

  const valComparisons = input.assembly.comparisons.filter(
    (c) => c.purpose !== 'forecast' && c.metricsVerified !== false && typeof c.metrics.fit_percent === 'number' && Number.isFinite(c.metrics.fit_percent),
  );
  const bestFitPercent = valComparisons.length > 0
    ? Math.max(...valComparisons.map((c) => c.metrics.fit_percent as number))
    : null;

  const radarAxes = buildFiveAxisRadarFromTotals({
    predEarned,
    predMax,
    opEarned,
    opMax,
    perfEarned,
    perfMax,
    interpEarned,
    interpMax,
    bestFitPercent,
    modelCount: input.assembly.models.length,
  });

  const tradeoff = buildVesselTradeoffComparison(input.courseKey, input.assembly.runs);
  const konlingCalls = isAiUsageLedger(input.aiLedger) ? input.aiLedger.callCount : 0;

  const digest: VesselLearningPerformanceDigest = sanitizePerformanceDigestForAi({
    courseKey: input.courseKey,
    courseTitle: sanitizeSimulationPromptInput(input.courseTitle),
    totalScore: provisional.totalScore,
    tierLabel: resolveScoreTierLabel(provisional.totalScore),
    completedSteps: provisional.completedStepCount,
    totalAttempts: stepTrajectory.reduce((sum, item) => sum + item.attemptCount, 0),
    totalDurationS: stepTrajectory.reduce((sum, item) => sum + item.durationS, 0),
    bestFitPercent: bestFitPercent !== null ? Math.round(bestFitPercent * 10) / 10 : null,
    safetyViolationSteps,
    copySuspectSteps,
    konlingCalls,
    controlChangesTotal: input.controlChangesTotal ?? 0,
    radarAxes,
    stepHighlights: stepTrajectory.map((item) => ({
      seq: item.seq,
      earnedPoints: item.earnedPoints,
      maxPoints: item.maxPoints,
      ratioPct: item.ratioPct,
      attemptCount: item.attemptCount,
      durationS: item.durationS,
      status: item.status,
      safetyViolation: Boolean(item.safetyViolation),
      copySuspect: Boolean(item.copySuspect),
    })),
    tradeoffSnapshot: tradeoff.series.map((s) => ({
      label: s.label,
      metrics: s.values.map((v) => ({ name: v.metricLabel, value: v.displayValue })),
    })),
    studentConclusionExcerpts: {
      comparison: sanitizeSimulationPromptInput(input.sections.comparison ?? '').slice(0, 320),
      revision: sanitizeSimulationPromptInput(input.sections.revision ?? '').slice(0, 320),
      conclusion: sanitizeSimulationPromptInput(input.sections.conclusion ?? '').slice(0, 320),
    },
  });

  const fallback = buildDeterministicReportAiAnalysis(digest);
  const aiCommentary: OverviewAiCommentary = input.aiCommentaryOverride ?? {
    status: 'fallback',
    personaTag: fallback.personaTag,
    overallComment: fallback.overallComment,
    strengths: fallback.strengths,
    weaknesses: fallback.weaknesses,
    suggestions: fallback.suggestions,
  };

  const overview = buildVesselReportOverviewData({
    courseKey: input.courseKey,
    score: provisional.totalScore,
    scoreLabel: '实验总评成绩',
    radarAxes,
    stepTrajectory,
    tradeoffTitle: tradeoff.title,
    tradeoffSeries: tradeoff.series,
    bestFitPercent,
    konlingCalls,
    aiCommentary,
  });

  return { provisional, stepScoresPayload, digest, overview };
}
