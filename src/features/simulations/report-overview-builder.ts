import { normalizeMetricValue } from '@/features/arena/evaluation/scoring';
import { STEP_SCORE_DISTRIBUTION } from '@/resources/simulations/contracts/experiment-step';
import { VESSEL_COURSES, type VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import {
  renderCompetencyRadarSvg,
  renderStepTrajectorySvg,
  renderVesselTradeoffSvg,
  resolveScoreTierLabel,
  type OverviewRadarAxis,
  type OverviewStepTrajectoryPoint,
  type OverviewTradeoffSeries,
  type VesselReportOverviewData,
} from './report-learning-charts';
import type { VesselReportEvidence } from './course-report';

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const fmt = (value: number | null | undefined, digits = 2, suffix = '') =>
  value === null || value === undefined || !Number.isFinite(value)
    ? '—'
    : `${value.toFixed(digits)}${suffix}`;

function inferCourseKeyFromEvidence(evidence?: VesselReportEvidence): VesselCourseKey | 'generic' {
  const vessel = evidence?.runs[0]?.configuration.vessel;
  if (!vessel) return 'generic';
  const found = Object.values(VESSEL_COURSES).find((entry) => entry.vessel === vessel);
  return found?.key ?? 'generic';
}

function normPct(direction: 'minimize' | 'maximize' | 'target', idealValue: number, unacceptableValue: number, value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 25;
  return Math.round(normalizeMetricValue({ direction, idealValue, unacceptableValue }, value) * 100);
}

/**
 * 为七船分别挑选最具代表性的 2–3 次运行（基线 vs 综合优化 vs 未见盲测），
 * 生成“船型专属核心控制权衡对比图”数据。
 */
export function buildVesselTradeoffComparison(
  courseKey: VesselCourseKey | 'generic',
  runs: readonly VesselReportEvidence['runs'][number][],
): { title: string; series: OverviewTradeoffSeries[] } {
  const completed = runs.filter((r) => r.status !== 'running');
  if (completed.length === 0) {
    return { title: '核心控制指标多目标权衡对比', series: [] };
  }

  // 选最多 3 次代表运行：单因素/初版方案、综合调优方案、未见盲测/故障方案
  const bySeq = [...completed].sort((a, b) => a.stepSequence - b.stepSequence);
  const pickLastInRange = (minSeq: number, maxSeq: number) =>
    bySeq.filter((r) => r.stepSequence >= minSeq && r.stepSequence <= maxSeq).at(-1);

  const candidates: Array<{ label: string; color: string; run: VesselReportEvidence['runs'][number] }> = [];
  const baseline = pickLastInRange(8, 16);
  const tuned = pickLastInRange(17, 18);
  const unseen = pickLastInRange(19, 19);

  if (baseline) candidates.push({ label: `基线/探索方案（第${baseline.stepSequence}步）`, color: '#64748b', run: baseline });
  if (tuned && tuned.id !== baseline?.id) candidates.push({ label: `综合优化方案（第${tuned.stepSequence}步）`, color: '#0b7285', run: tuned });
  if (unseen && unseen.id !== tuned?.id && unseen.id !== baseline?.id) candidates.push({ label: `未见/边界验证（第${unseen.stepSequence}步）`, color: '#b45309', run: unseen });
  if (candidates.length === 0) {
    const fallbackRuns = bySeq.slice(-Math.min(3, bySeq.length));
    const palette = ['#64748b', '#0b7285', '#b45309'];
    fallbackRuns.forEach((run, i) => {
      candidates.push({ label: `代表运行${i + 1}（第${run.stepSequence}步）`, color: palette[i % palette.length]!, run });
    });
  }

  const key = courseKey === 'generic' ? inferCourseKeyFromEvidence({ runs: [...runs], models: [], comparisons: [] }) : courseKey;

  if (key === 'destroyer') {
    return {
      title: '055 驱逐舰 · 航向精度、操舵代价与横摇安全权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const m = run.metrics ?? {};
        const roll = run.fineStepMetrics?.values.maximumRollDeg ?? m.maximumRollDeg;
        return {
          label,
          color,
          values: [
            { metricLabel: '航向 RMSE（越小越优）', displayValue: fmt(m.headingRmseDeg, 2, '°'), scorePct: normPct('minimize', 1.8, 9.5, m.headingRmseDeg) },
            { metricLabel: '航向超调（越小越优）', displayValue: fmt(m.headingOvershootPercent, 1, '%'), scorePct: normPct('minimize', 6, 38, m.headingOvershootPercent) },
            { metricLabel: '舵角总变差（越小越优）', displayValue: fmt(m.rudderTotalVariationDeg, 0, '°'), scorePct: normPct('minimize', 180, 1800, m.rudderTotalVariationDeg) },
            { metricLabel: '最大横摇角（越小越优）', displayValue: fmt(roll, 2, '°'), scorePct: normPct('minimize', 3.5, 9.5, roll) },
          ],
        };
      }),
    };
  }

  if (key === 'lng') {
    return {
      title: 'LNG 船 · 靠泊余量、末段横偏与液舱晃荡权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const lng = run.fineStepMetrics?.values.lng;
        return {
          label,
          color,
          values: [
            { metricLabel: '船艏剩余距离（目标 45m）', displayValue: fmt(lng?.finalBowClearanceM, 1, ' m'), scorePct: normPct('target', 45, 260, lng?.finalBowClearanceM) },
            { metricLabel: '末60s最大横偏（越小越优）', displayValue: fmt(lng?.final60sLateralMaximumM, 1, ' m'), scorePct: normPct('minimize', 10, 85, lng?.final60sLateralMaximumM) },
            { metricLabel: '液面角点峰值（越小越优）', displayValue: fmt(lng?.maximumCornerHeightM, 2, ' m'), scorePct: normPct('minimize', 0.45, 1.8, lng?.maximumCornerHeightM) },
            { metricLabel: '末态北向对地速（越小越优）', displayValue: fmt(lng?.finalNorthGroundSpeedMps, 2, ' m/s'), scorePct: normPct('minimize', 0.15, 1.6, Math.abs(lng?.finalNorthGroundSpeedMps ?? 0)) },
          ],
        };
      }),
    };
  }

  if (key === 'container') {
    return {
      title: '大型集装箱船 · 准点耗时、教学燃油与航迹横偏权衡对比',
      series: candidates.map(({ label, color, run }) => ({
        label,
        color,
        values: [
          { metricLabel: '航次到达耗时（越小越优）', displayValue: fmt(run.timeS, 0, ' s'), scorePct: normPct('minimize', 780, 1180, run.timeS) },
          { metricLabel: '教学估计燃油（越小越优）', displayValue: fmt(run.fuelKg, 0, ' kg'), scorePct: normPct('minimize', 2600, 6800, run.fuelKg) },
          { metricLabel: '最大航迹横偏（越小越优）', displayValue: fmt(run.voyage?.maximumCrossTrackM, 1, ' m'), scorePct: normPct('minimize', 15, 160, run.voyage?.maximumCrossTrackM) },
          { metricLabel: '实际航程完成（越高越优）', displayValue: fmt(run.voyage?.northM, 0, ' m'), scorePct: normPct('maximize', 6000, 3000, run.voyage?.northM) },
        ],
      })),
    };
  }

  if (key === 'cruise') {
    return {
      title: '大型邮轮 · 舒适性横摇、教学 MSI 与鳍伺服代价权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const c = run.cruiseComfort;
        const finMj = c ? c.finServoElectricWorkJ / 1e6 : null;
        return {
          label,
          color,
          values: [
            { metricLabel: '横摇 RMS（越小越优）', displayValue: fmt(c?.rollRmsDeg, 2, '°'), scorePct: normPct('minimize', 0.55, 3.2, c?.rollRmsDeg) },
            { metricLabel: '横摇峰值（越小越优）', displayValue: fmt(c?.rollPeakDeg, 2, '°'), scorePct: normPct('minimize', 1.6, 6.5, c?.rollPeakDeg) },
            { metricLabel: '客点1水平加速度峰值', displayValue: fmt(c?.passengers?.[0]?.horizontalAccelerationPeakMps2, 3, ' m/s²'), scorePct: normPct('minimize', 0.15, 1.2, c?.passengers?.[0]?.horizontalAccelerationPeakMps2) },
            { metricLabel: '鳍伺服电能（越小越优）', displayValue: fmt(finMj, 2, ' MJ'), scorePct: normPct('minimize', 0.5, 12, finMj) },
          ],
        };
      }),
    };
  }

  if (key === 'drilling') {
    return {
      title: '海洋石油 981 平台 · 井口定位精度、航向稳持与推进分配权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const m = run.metrics ?? {};
        return {
          label,
          color,
          values: [
            { metricLabel: '末180s位置 RMS（越小越优）', displayValue: fmt(m.positionRmsM, 2, ' m'), scorePct: normPct('minimize', 0.45, 2.5, m.positionRmsM) },
            { metricLabel: '最大位置偏移（红圈 2.5m）', displayValue: fmt(m.maximumPositionErrorM, 2, ' m'), scorePct: normPct('minimize', 1.0, 2.8, m.maximumPositionErrorM) },
            { metricLabel: '航向 RMS（越小越优）', displayValue: fmt(m.headingRmsDeg, 2, '°'), scorePct: normPct('minimize', 0.8, 6.0, m.headingRmsDeg) },
            { metricLabel: '归一化分配残差（越小越优）', displayValue: fmt(m.normalizedAllocationResidualRms, 4, ''), scorePct: normPct('minimize', 0.02, 0.35, m.normalizedAllocationResidualRms) },
          ],
        };
      }),
    };
  }

  if (key === 'icebreaker') {
    return {
      title: '雪龙 2 破冰船 · 通道横偏、停滞风险与单位航程能耗权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const m = run.metrics ?? {};
        const kjPerM = typeof m.energyPerDistanceJPerM === 'number' ? m.energyPerDistanceJPerM / 1000 : null;
        return {
          label,
          color,
          values: [
            { metricLabel: '最大走廊横偏（越小越优）', displayValue: fmt(m.maximumCrossTrackM, 1, ' m'), scorePct: normPct('minimize', 15, 120, m.maximumCrossTrackM) },
            { metricLabel: '最长前进停滞（越小越优）', displayValue: fmt(m.stallDurationS, 1, ' s'), scorePct: normPct('minimize', 0, 60, m.stallDurationS) },
            { metricLabel: '单位航程能耗（越小越优）', displayValue: fmt(kjPerM, 0, ' kJ/m'), scorePct: normPct('minimize', 2500, 12000, kjPerM) },
            { metricLabel: '实际冰区航程（目标 800m）', displayValue: fmt(m.actualDistanceM, 0, ' m'), scorePct: normPct('maximize', 800, 200, m.actualDistanceM) },
          ],
        };
      }),
    };
  }

  if (key === 'dredger') {
    return {
      title: '天鲸号绞吸挖泥船 · 横移精度、切深稳控与单位产量能耗权衡对比',
      series: candidates.map(({ label, color, run }) => {
        const m = run.metrics ?? {};
        const mjPerM3 = typeof m.dredgerSpecificEnergyJPerM3 === 'number' ? m.dredgerSpecificEnergyJPerM3 / 1e6 : null;
        return {
          label,
          color,
          values: [
            { metricLabel: '横移速度 RMS（目标 0.02）', displayValue: fmt(m.dredgerSwayRmsMps, 3, ' m/s'), scorePct: normPct('minimize', 0.012, 0.055, m.dredgerSwayRmsMps) },
            { metricLabel: '刀位深度 RMS（目标 0.15）', displayValue: fmt(m.dredgerDepthRmsM, 3, ' m'), scorePct: normPct('minimize', 0.08, 0.35, m.dredgerDepthRmsM) },
            { metricLabel: '单位产量能耗（越小越优）', displayValue: fmt(mjPerM3, 2, ' MJ/m³'), scorePct: normPct('minimize', 1.5, 8.0, mjPerM3) },
            { metricLabel: '实际移除土方量（越高越优）', displayValue: fmt(m.dredgerProductionM3, 1, ' m³'), scorePct: normPct('maximize', 120, 10, m.dredgerProductionM3) },
          ],
        };
      }),
    };
  }

  return {
    title: '核心运行指标多目标权衡对比',
    series: candidates.map(({ label, color, run }) => ({
      label,
      color,
      values: [
        { metricLabel: '仿真覆盖时长', displayValue: fmt(run.timeS, 0, ' s'), scorePct: normPct('maximize', 600, 60, run.timeS) },
      ],
    })),
  };
}

/**
 * 依据四维累计得分 + 模型拟合优度生成五维工程能力雷达轴数据。
 */
export function buildFiveAxisRadarFromTotals(input: {
  predEarned: number;
  predMax: number;
  opEarned: number;
  opMax: number;
  perfEarned: number;
  perfMax: number;
  interpEarned: number;
  interpMax: number;
  bestFitPercent: number | null;
  modelCount: number;
}): OverviewRadarAxis[] {
  const pct = (earned: number, max: number) => (max > 0 ? Math.max(0, Math.min(100, Math.round((earned / max) * 100))) : 0);
  const modelingPct = input.bestFitPercent !== null
    ? Math.max(0, Math.min(100, Math.round(input.bestFitPercent)))
    : input.modelCount > 0
      ? Math.min(88, Math.max(60, pct(input.opEarned, input.opMax)))
      : 0;
  return [
    { key: 'prediction', label: '机理预测', studentPct: pct(input.predEarned, input.predMax), benchmarkPct: 75 },
    { key: 'modeling', label: '建模辨识', studentPct: modelingPct, benchmarkPct: 75 },
    { key: 'operation', label: '实验操作', studentPct: pct(input.opEarned, input.opMax), benchmarkPct: 75 },
    { key: 'performance', label: '控制性能', studentPct: pct(input.perfEarned, input.perfMax), benchmarkPct: 75 },
    { key: 'interpretation', label: '工程解释', studentPct: pct(input.interpEarned, input.interpMax), benchmarkPct: 75 },
  ];
}

/**
 * 当调用方未传入完整服务端 overview（如本地预览或存量兼容路径）时，
 * 仅依据已有 evidence + provisionalScore 生成确定性学情概览与三图。
 */
export function buildPreviewOverviewFromEvidence(
  evidence: VesselReportEvidence,
  provisionalScore?: number | null,
): VesselReportOverviewData {
  const courseKey = inferCourseKeyFromEvidence(evidence);
  const valComps = evidence.comparisons.filter((c) => c.purpose !== 'forecast' && typeof c.metrics.fit_percent === 'number');
  const bestFitPercent = valComps.length > 0
    ? valComps.reduce((best, c) => Math.max(best, c.metrics.fit_percent ?? 0), 0)
    : null;
  const hasFormalScore = typeof provisionalScore === 'number' && Number.isFinite(provisionalScore);
  const completedRunsByStep = new Set(
    evidence.runs.filter((r) => r.status === 'completed').map((r) => r.stepSequence),
  );
  const failedRunsByStep = new Set(
    evidence.runs.filter((r) => r.status === 'failed').map((r) => r.stepSequence),
  );
  const stepTrajectory: OverviewStepTrajectoryPoint[] = Array.from({ length: 20 }, (_, i) => {
    const seq = i + 1;
    const maxPoints = STEP_SCORE_DISTRIBUTION[i] ?? 5;
    const hasCompletedRun = completedRunsByStep.has(seq);
    const hasFailedOnly = !hasCompletedRun && failedRunsByStep.has(seq);
    // 预览与缺少服务端分步明细的兼容回退路径绝不虚构单步分数、12% 失败得分率或 90s 耗时
    return {
      seq,
      earnedPoints: 0,
      maxPoints,
      ratioPct: 0,
      attemptCount: evidence.runs.filter((r) => r.stepSequence === seq).length,
      durationS: 0,
      status: hasCompletedRun ? 'preview-run' : hasFailedOnly ? 'failed' : 'pending',
      safetyViolation: hasFailedOnly,
    };
  });
  const pct = hasFormalScore ? Math.round(provisionalScore) : 0;
  const radarAxes: OverviewRadarAxis[] = [
    { key: 'prediction', label: '机理预测', studentPct: pct, benchmarkPct: 75 },
    { key: 'modeling', label: '建模辨识', studentPct: bestFitPercent !== null ? Math.round(bestFitPercent) : pct, benchmarkPct: 75 },
    { key: 'operation', label: '实验操作', studentPct: pct, benchmarkPct: 75 },
    { key: 'performance', label: '控制性能', studentPct: pct, benchmarkPct: 75 },
    { key: 'interpretation', label: '工程解释', studentPct: pct, benchmarkPct: 75 },
  ];
  const tradeoff = buildVesselTradeoffComparison(courseKey, evidence.runs.filter((r) => r.status !== 'failed'));
  const completedCount = completedRunsByStep.size;
  const validRunCount = evidence.runs.filter((r) => r.status === 'completed').length;
  return {
    courseKey,
    score: hasFormalScore ? Math.round(provisionalScore) : null,
    scoreLabel: hasFormalScore ? '实验总评成绩' : '报告预览（提交后正式核算）',
    tierLabel: resolveScoreTierLabel(hasFormalScore ? provisionalScore : null),
    completedSteps: completedCount,
    totalAttempts: evidence.runs.length,
    totalDurationS: 0,
    bestFitPercent,
    safetyViolationCount: null,
    konlingCalls: 0,
    radarAxes,
    stepTrajectory,
    tradeoffTitle: tradeoff.title,
    tradeoffSeries: tradeoff.series,
    aiCommentary: {
      status: 'preview',
      personaTag: hasFormalScore ? '全过程证据已归档' : '提交前学情预演',
      overallComment: hasFormalScore
        ? `本报告已汇总 ${validRunCount} 次实测运行、${evidence.models.length} 个冻结模型与 ${evidence.comparisons.length} 组独立对照证据，并按 20 步固定四维量规生成综合学情总览。`
        : `当前为提交前本地预览：已识别 ${validRunCount} 次已完成运行、${evidence.models.length} 个冻结模型与 ${evidence.comparisons.length} 组独立对照；各步得分、活跃耗时、安全越限核验与个性化 AI 学情诊断将在正式提交第 20 步后由服务端统一核算生成。`,
      strengths: [
        `已引用 ${validRunCount} 次有效运行与 ${evidence.models.length} 个冻结辨识模型。`,
        bestFitPercent !== null
          ? `独立模型验证最佳拟合优度 FIT 达到 ${bestFitPercent.toFixed(1)}%。`
          : '已建立运行证据与实验报告六部分的对应结构。',
      ],
      weaknesses: failedRunsByStep.size > 0
        ? [`已引用的运行中包含第 ${[...failedRunsByStep].sort((a, b) => a - b).join('、')} 步的异常中断记录，提交后将保留用于工程边界复盘。`]
        : ['提交正式报告后将基于全部 20 步四维客观初评逐项定位薄弱环节。'],
      suggestions: ['提交前建议复核六部分正文是否均已引用本人实测数值并明确教学模型适用边界。'],
    },
  };
}

function encodeOverviewMeta(data: VesselReportOverviewData): string {
  // Base64 编码仅包含 [A-Za-z0-9+/=]，数学上杜绝任何 HTML 注释逃逸（--> / --!>）风险
  const json = JSON.stringify(data);
  const b64 = typeof Buffer !== 'undefined'
    ? Buffer.from(json, 'utf8').toString('base64')
    : btoa(unescape(encodeURIComponent(json)));
  return `<!-- REPORT_OVERVIEW_META_B64:${b64} -->`;
}

export function decodeOverviewMetaFromHtml(html: string): VesselReportOverviewData | null {
  const b64Match = /<!-- REPORT_OVERVIEW_META_B64:([A-Za-z0-9+/=]+) -->/.exec(html);
  if (b64Match?.[1]) {
    try {
      const json = typeof Buffer !== 'undefined'
        ? Buffer.from(b64Match[1], 'base64').toString('utf8')
        : decodeURIComponent(escape(atob(b64Match[1])));
      const parsed = JSON.parse(json) as VesselReportOverviewData;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.radarAxes)) return parsed;
    } catch {
      // fall through
    }
  }
  const legacyMatch = /<!-- REPORT_OVERVIEW_META:([\s\S]*?) -->/.exec(html);
  if (!legacyMatch?.[1]) return null;
  try {
    const parsed = JSON.parse(legacyMatch[1]) as VesselReportOverviewData;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.radarAxes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * 读取/终审/回传报告 HTML 时，按独立 1:1 子表 `VirtualSimulationReportAiAnalysis` 无损升级置顶 Section 00，
 * 全程不触碰主表 `VirtualSimulationReport.updatedAt`。
 */
export function hydrateReportHtmlWithAiAnalysis(
  reportHtml: string,
  aiAnalysis: {
    status: string;
    personaTag: string;
    overallComment: string;
    strengths: unknown;
    weaknesses: unknown;
    suggestions: unknown;
    generatedAt: Date | string;
  } | null | undefined,
): string {
  if (!reportHtml || !aiAnalysis || aiAnalysis.status !== 'ready') return reportHtml;
  const meta = decodeOverviewMetaFromHtml(reportHtml);
  if (!meta || meta.aiCommentary.status === 'ready') return reportHtml;
  const generatedAtIso = aiAnalysis.generatedAt instanceof Date
    ? aiAnalysis.generatedAt.toISOString()
    : String(aiAnalysis.generatedAt);
  const upgraded = renderReportOverviewSectionHtml({
    ...meta,
    aiCommentary: {
      status: 'ready',
      personaTag: aiAnalysis.personaTag,
      overallComment: aiAnalysis.overallComment,
      strengths: Array.isArray(aiAnalysis.strengths) ? aiAnalysis.strengths.map(String) : [],
      weaknesses: Array.isArray(aiAnalysis.weaknesses) ? aiAnalysis.weaknesses.map(String) : [],
      suggestions: Array.isArray(aiAnalysis.suggestions) ? aiAnalysis.suggestions.map(String) : [],
      generatedAtIso,
    },
  });
  return reportHtml.replace(
    /<!-- REPORT_OVERVIEW_START -->[\s\S]*?<!-- REPORT_OVERVIEW_END -->/,
    () => upgraded,
  );
}

export function renderReportOverviewSectionHtml(data: VesselReportOverviewData): string {
  const radarSvg = renderCompetencyRadarSvg(data.radarAxes);
  const trajectorySvg = renderStepTrajectorySvg(data.stepTrajectory);
  const tradeoffSvg = renderVesselTradeoffSvg(data.tradeoffTitle, data.tradeoffSeries);
  const scoreDisplay = data.score !== null ? `${Math.round(data.score)} / 100` : '待核算';
  const fitDisplay = data.bestFitPercent !== null ? `${data.bestFitPercent.toFixed(1)}%` : '—';
  const durationMin = data.totalDurationS > 0 ? `${Math.max(1, Math.round(data.totalDurationS / 60))} 分钟` : '待交卷统计';
  const safetyDisplay = data.safetyViolationCount === null
    ? '待交卷核验'
    : data.safetyViolationCount === 0
      ? '零硬越限'
      : `${data.safetyViolationCount} 步越限`;
  const safetySub = data.safetyViolationCount === null
    ? '提交第 20 步后自动汇总全部安全约束'
    : data.safetyViolationCount === 0
      ? '严守船舶与执行器安全包络'
      : '已保留真实越限记录供复盘';
  const aiBadge = data.aiCommentary.status === 'ready'
    ? 'AI 全过程生成式学情分析'
    : data.aiCommentary.status === 'preview'
      ? '提交前学情预演'
      : '规则引擎学情诊断（低负载自动补全）';

  const listItems = (items: readonly string[]) =>
    items.length > 0
      ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '<p class="muted-note">暂无补充条目。</p>';

  return `<!-- REPORT_OVERVIEW_START -->
${encodeOverviewMeta(data)}
<section id="report-learning-overview" class="overview-section">
  <h2><span class="sec-index">00</span>个人学情分析与全过程表现总览</h2>
  <div class="kpi-grid">
    <div class="kpi-card kpi-card-primary">
      <div class="kpi-label">${escapeHtml(data.scoreLabel)}</div>
      <div class="kpi-value">${escapeHtml(scoreDisplay)}</div>
      <div class="kpi-sub">${escapeHtml(data.tierLabel)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">步骤完成与迭代</div>
      <div class="kpi-value">${data.completedSteps} / 20 步</div>
      <div class="kpi-sub">累计提交 ${data.totalAttempts} 次 · 活跃 ${escapeHtml(durationMin)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">最佳模型独立验证 FIT</div>
      <div class="kpi-value">${escapeHtml(fitDisplay)}</div>
      <div class="kpi-sub">控灵过程助教交互 ${data.konlingCalls} 次</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">工程安全约束达成</div>
      <div class="kpi-value">${escapeHtml(safetyDisplay)}</div>
      <div class="kpi-sub">${escapeHtml(safetySub)}</div>
    </div>
  </div>
  <div class="ai-comment-card">
    <div class="ai-comment-header">
      <span class="ai-badge">${escapeHtml(aiBadge)}</span>
      <span class="persona-pill">学情画像：${escapeHtml(data.aiCommentary.personaTag)}</span>
    </div>
    <p class="ai-overall">${escapeHtml(data.aiCommentary.overallComment)}</p>
    <div class="ai-columns">
      <div class="ai-col ai-col-strength">
        <h4>核心优势与证据亮点</h4>
        ${listItems(data.aiCommentary.strengths)}
      </div>
      <div class="ai-col ai-col-weakness">
        <h4>薄弱环节与边界缺口</h4>
        ${listItems(data.aiCommentary.weaknesses)}
      </div>
      <div class="ai-col ai-col-suggestion">
        <h4>下一步工程优化建议</h4>
        ${listItems(data.aiCommentary.suggestions)}
      </div>
    </div>
  </div>
  <div class="charts-top-grid">
    <div class="chart-card">
      <h3><span>五维工程能力雷达图</span><span class="chart-tag">本人达成率 vs 手册基准</span></h3>
      ${radarSvg}
    </div>
    <div class="chart-card">
      <h3><span>20 步全过程表现、重试与耗时轨迹</span><span class="chart-tag">分阶段达成率与迭代次数</span></h3>
      ${trajectorySvg}
    </div>
  </div>
  <div class="chart-card chart-card-full">
    <h3><span>${escapeHtml(data.tradeoffTitle)}</span><span class="chart-tag">多目标物理指标实测对比</span></h3>
    ${tradeoffSvg}
  </div>
</section>
<!-- REPORT_OVERVIEW_END -->`;
}
