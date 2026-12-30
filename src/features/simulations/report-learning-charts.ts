import type { StudentModelSaveInput } from '@/lib/student-model-artifact-contract';
import type { VesselSessionConfiguration, VesselSessionFrame, VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { VesselModelComparison } from '@/resources/simulations/experiments/student-analysis';
import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';

export interface VesselReportEvidence {
  runs:Array<{id:string;stepSequence:number;timeS:number;status:string;configuration:VesselSessionConfiguration;
    input:VesselSessionInput;metrics?:Record<string,number|null>;fineStepMetrics?:VesselSessionFrame['fineStepMetrics'];
    parameters?:VesselSessionFrame['parameters'];fuelKg?:number;
    cruiseComfort?:VesselSessionFrame['cruiseComfort'];
    voyage?:NonNullable<VesselSessionFrame['containerVoyage']>['progress']}>;
  models:Array<{id?:string;label:string;payload:Pick<StudentModelSaveInput,'structure'|'ioContract'|'operatingPoint'|'trainingRuns'>;frozenAtMs:number}>;
  comparisons:Array<Pick<VesselModelComparison,'runId'|'modelId'|'actuatorModelId'|'mode'|'purpose'|'timeS'|'actual'|'predicted'|'metrics'|'outputUnit'|'actualHeadingDeg'|'predictedHeadingDeg'|'actualEastM'|'predictedEastM'|'actualBowClearanceM'|'predictedBowClearanceM'> & {metricsVerified?:boolean}>;
}

export interface OverviewRadarAxis {
  key: 'prediction' | 'modeling' | 'operation' | 'performance' | 'interpretation';
  label: string;
  studentPct: number;
  benchmarkPct: number;
}

export interface OverviewStepTrajectoryPoint {
  seq: number;
  earnedPoints: number;
  maxPoints: number;
  ratioPct: number;
  attemptCount: number;
  durationS: number;
  status: string;
  safetyViolation?: boolean;
  copySuspect?: boolean;
}

export interface OverviewTradeoffSeries {
  label: string;
  color: string;
  values: Array<{
    metricLabel: string;
    displayValue: string;
    /** 0–100，越大表示该项综合表现越优，用于横向对比条长度。 */
    scorePct: number;
  }>;
}

export interface OverviewAiCommentary {
  status: 'ready' | 'fallback' | 'preview';
  personaTag: string;
  overallComment: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  generatedAtIso?: string;
}

export interface VesselReportOverviewData {
  courseKey: VesselCourseKey | 'generic';
  score: number | null;
  scoreLabel: string;
  tierLabel: string;
  completedSteps: number;
  totalAttempts: number;
  totalDurationS: number;
  bestFitPercent: number | null;
  /** null 表示提交前预览（尚未完成服务端安全越限汇总）。 */
  safetyViolationCount: number | null;
  konlingCalls: number;
  radarAxes: OverviewRadarAxis[];
  stepTrajectory: OverviewStepTrajectoryPoint[];
  tradeoffTitle: string;
  tradeoffSeries: OverviewTradeoffSeries[];
  aiCommentary: OverviewAiCommentary;
}

const escapeXml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function resolveScoreTierLabel(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return '待交卷核算';
  if (score >= 92) return '帕累托优异（92–100）';
  if (score >= 83) return '主动调优良好（83–91）';
  if (score >= 72) return '手册基线达标（72–82）';
  return '基础待加强（<72）';
}

/**
 * 图 1：五维工程能力雷达图（纯内联 SVG，A4 打印友好，零外部依赖）。
 */
export function renderCompetencyRadarSvg(axes: readonly OverviewRadarAxis[]): string {
  const safeAxes: OverviewRadarAxis[] = axes.length === 5
    ? [...axes]
    : [
        { key: 'prediction', label: '机理预测', studentPct: 0, benchmarkPct: 75 },
        { key: 'modeling', label: '建模辨识', studentPct: 0, benchmarkPct: 75 },
        { key: 'operation', label: '实验操作', studentPct: 0, benchmarkPct: 75 },
        { key: 'performance', label: '控制性能', studentPct: 0, benchmarkPct: 75 },
        { key: 'interpretation', label: '工程解释', studentPct: 0, benchmarkPct: 75 },
      ];

  const cx = 190;
  const cy = 152;
  const radius = 88;
  const n = safeAxes.length;
  const angleOf = (index: number) => -Math.PI / 2 + (index * 2 * Math.PI) / n;
  const pointAt = (index: number, pct: number) => {
    const r = (radius * clamp(pct, 0, 100)) / 100;
    const angle = angleOf(index);
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const ringLabelAngle = -Math.PI / 2 + Math.PI / n;
  const rings = [20, 40, 60, 80, 100].map((level) => {
    const pts = safeAxes.map((_, i) => {
      const p = pointAt(i, level);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="${level === 100 ? '#f8fafc' : 'none'}" stroke="#cbd5e1" stroke-width="${level === 100 ? '1.1' : '0.8'}" stroke-dasharray="${level === 100 ? '' : '2 2'}"/>`;
  }).join('');

  const ringLabels = [40, 80, 100].map((level) => {
    const lr = (radius * level) / 100;
    const lx = (cx + lr * Math.cos(ringLabelAngle)).toFixed(1);
    const ly = (cy + lr * Math.sin(ringLabelAngle) + 3).toFixed(1);
    return `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="8.5" fill="#64748b" paint-order="stroke" stroke="#ffffff" stroke-width="3">${level}%</text>`;
  }).join('');

  const spokes = safeAxes.map((axis, i) => {
    const outer = pointAt(i, 100);
    const labelPos = pointAt(i, i === 0 ? 129 : 126);
    const anchor = Math.abs(labelPos.x - cx) < 12 ? 'middle' : labelPos.x > cx ? 'start' : 'end';
    const titleDy = i === 0 ? -6 : -3;
    const valDy = i === 0 ? 8 : 11;
    return `<line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="#cbd5e1" stroke-width="0.9"/>`
      + `<text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y + titleDy).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="600" fill="#0f2942">${escapeXml(axis.label)}</text>`
      + `<text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y + valDy).toFixed(1)}" text-anchor="${anchor}" font-size="10" fill="#0b7285">${Math.round(clamp(axis.studentPct, 0, 100))}%</text>`;
  }).join('');

  const benchPts = safeAxes.map((axis, i) => {
    const p = pointAt(i, axis.benchmarkPct);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  const studentPts = safeAxes.map((axis, i) => {
    const p = pointAt(i, axis.studentPct);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  const dots = safeAxes.map((axis, i) => {
    const p = pointAt(i, axis.studentPct);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="#0b7285" stroke="#ffffff" stroke-width="1.4"/>`;
  }).join('');

  return `<svg viewBox="0 0 380 296" role="img" aria-label="五维工程能力雷达图">
  <rect x="0" y="0" width="380" height="296" rx="8" fill="#ffffff"/>
  ${rings}
  ${spokes}
  <polygon points="${benchPts}" fill="rgba(180,83,9,0.06)" stroke="#b45309" stroke-width="1.4" stroke-dasharray="4 3"/>
  <polygon points="${studentPts}" fill="rgba(11,114,133,0.22)" stroke="#0b7285" stroke-width="2.1"/>
  ${dots}
  ${ringLabels}
  <g transform="translate(82,276)">
    <line x1="0" y1="0" x2="14" y2="0" stroke="#0b7285" stroke-width="2.4"/>
    <text x="19" y="4" font-size="10.5" fill="#102a43">本人达成率</text>
    <line x1="108" y1="0" x2="122" y2="0" stroke="#b45309" stroke-width="1.6" stroke-dasharray="4 3"/>
    <text x="127" y="4" font-size="10.5" fill="#486581">手册基准线 (75%)</text>
  </g>
</svg>`;
}

/**
 * 图 2：20 步全过程表现、重试次数与活跃耗时轨迹图（纯内联 SVG）。
 */
export function renderStepTrajectorySvg(points: readonly OverviewStepTrajectoryPoint[]): string {
  const bySeq = new Map(points.map((p) => [p.seq, p]));
  const items: OverviewStepTrajectoryPoint[] = Array.from({ length: 20 }, (_, idx) => {
    const seq = idx + 1;
    return bySeq.get(seq) ?? {
      seq,
      earnedPoints: 0,
      maxPoints: seq <= 4 ? 3 : seq <= 8 ? 4 : seq <= 12 ? 5 : seq <= 19 ? 6 : 10,
      ratioPct: 0,
      attemptCount: 0,
      durationS: 0,
      status: 'pending',
    };
  });

  const left = 42;
  const right = 540;
  const top = 36;
  const bottom = 216;
  const plotW = right - left;
  const plotH = bottom - top;
  const slotW = plotW / 20;
  const barW = slotW * 0.62;
  const maxDur = Math.max(120, ...items.map((item) => item.durationS));

  const groups = [
    { label: 'G1 对象与建模', start: 0, end: 4, bg: '#f8fafc' },
    { label: 'G2 单因素机理', start: 4, end: 10, bg: '#f1f5f9' },
    { label: 'G3 扰动与约束', start: 10, end: 15, bg: '#f8fafc' },
    { label: 'G4 综合与盲测', start: 15, end: 20, bg: '#eff6ff' },
  ];

  const groupBg = groups.map((g) => {
    const gx = left + g.start * slotW;
    const gw = (g.end - g.start) * slotW;
    return `<rect x="${gx.toFixed(1)}" y="${top}" width="${gw.toFixed(1)}" height="${plotH}" fill="${g.bg}"/>`
      + `<text x="${(gx + gw / 2).toFixed(1)}" y="${top - 10}" text-anchor="middle" font-size="10" font-weight="600" fill="#486581">${escapeXml(g.label)}</text>`;
  }).join('');

  const hGrid = [0, 50, 75, 100].map((pct) => {
    const y = bottom - (plotH * pct) / 100;
    return `<line x1="${left}" y1="${y.toFixed(1)}" x2="${right}" y2="${y.toFixed(1)}" stroke="${pct === 75 ? '#cbd5e1' : '#e2e8f0'}" stroke-dasharray="${pct === 75 ? '4 3' : '2 2'}"/>`
      + `<text x="${left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#64748b">${pct}%</text>`;
  }).join('');

  const bars = items.map((item, idx) => {
    const cx = left + (idx + 0.5) * slotW;
    const x = cx - barW / 2;
    const isFailedPreview = item.status === 'failed' && item.ratioPct === 0;
    const pct = clamp(item.ratioPct, 0, 100);
    const h = (plotH * pct) / 100;
    const y = bottom - h;
    const color = item.safetyViolation || pct < 50
      ? '#dc2626'
      : pct < 72
        ? '#d97706'
        : pct < 85
          ? '#0284c7'
          : '#0b7285';
    const badge = item.attemptCount > 1
      ? `<text x="${cx.toFixed(1)}" y="${Math.max(top + 9, y - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#b45309" paint-order="stroke" stroke="#ffffff" stroke-width="3">×${item.attemptCount}</text>`
      : '';
    const barMark = isFailedPreview
      ? `<text x="${cx.toFixed(1)}" y="${(bottom - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626">✕</text>`
      : `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1.5, h).toFixed(1)}" rx="2.5" fill="${color}" opacity="0.88"/>`;
    return barMark
      + badge
      + `<text x="${cx.toFixed(1)}" y="${bottom + 14}" text-anchor="middle" font-size="9.5" fill="#334e68">${item.seq}</text>`;
  }).join('');

  const durPoints = items
    .map((item, idx) => {
      const cx = left + (idx + 0.5) * slotW;
      const y = bottom - (plotH * clamp(item.durationS / maxDur, 0, 1));
      return `${idx === 0 ? 'M' : 'L'}${cx.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const durNodes = items.map((item, idx) => {
    const cx = left + (idx + 0.5) * slotW;
    const y = bottom - (plotH * clamp(item.durationS / maxDur, 0, 1));
    return `<circle cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#475569"/>`;
  }).join('');

  const rightAxis = [0, 0.5, 1].map((r) => {
    const y = bottom - plotH * r;
    const label = `${Math.round(maxDur * r)}s`;
    return `<text x="${right + 6}" y="${(y + 3).toFixed(1)}" text-anchor="start" font-size="9" fill="#64748b">${label}</text>`;
  }).join('');

  return `<svg viewBox="0 0 584 268" role="img" aria-label="20步学习表现与活跃耗时轨迹图">
  <rect x="0" y="0" width="584" height="268" rx="8" fill="#ffffff"/>
  ${groupBg}
  ${hGrid}
  <path d="M${left} ${top} V${bottom} H${right}" stroke="#627d98" stroke-width="1.1" fill="none"/>
  ${bars}
  <path d="${durPoints}" stroke="#475569" stroke-width="1.4" fill="none" stroke-dasharray="3 2" opacity="0.85"/>
  ${durNodes}
  ${rightAxis}
  <text x="${left}" y="14" font-size="10" fill="#486581">左轴：步内得分率</text>
  <text x="${right}" y="14" text-anchor="end" font-size="10" fill="#486581">右轴：活跃操作耗时（虚线）</text>
  <g transform="translate(42,250)">
    <rect x="0" y="-8" width="9" height="9" rx="2" fill="#0b7285"/><text x="13" y="0" font-size="10" fill="#102a43">优异 ≥85%</text>
    <rect x="78" y="-8" width="9" height="9" rx="2" fill="#0284c7"/><text x="91" y="0" font-size="10" fill="#102a43">良好 72–84%</text>
    <rect x="166" y="-8" width="9" height="9" rx="2" fill="#d97706"/><text x="179" y="0" font-size="10" fill="#102a43">待优化 50–71%</text>
    <rect x="266" y="-8" width="9" height="9" rx="2" fill="#dc2626"/><text x="279" y="0" font-size="10" fill="#102a43">薄弱/越限 &lt;50%</text>
    <text x="380" y="0" font-size="10" fill="#b45309">×N 表示多次提交尝试</text>
  </g>
</svg>`;
}

/**
 * 图 3：船型专属核心控制权衡对比图（归一化横向进度条 + 真实物理量标签，纯内联 SVG）。
 */
export function renderVesselTradeoffSvg(
  title: string,
  series: readonly OverviewTradeoffSeries[],
): string {
  if (series.length === 0 || series[0]!.values.length === 0) {
    return `<svg viewBox="0 0 920 120" role="img" aria-label="${escapeXml(title)}">
  <rect x="0" y="0" width="920" height="120" rx="8" fill="#ffffff"/>
  <text x="460" y="64" text-anchor="middle" font-size="12.5" fill="#64748b">待提交代表性综合/盲测运行后自动生成本船核心指标权衡对比图。</text>
</svg>`;
  }

  const metricCount = series[0]!.values.length;
  const rowGap = 14;
  const barH = 14;
  const barGap = 4;
  const groupH = series.length * (barH + barGap) + 14;
  const topPad = 40;
  const bottomPad = 24;
  const height = topPad + metricCount * (groupH + rowGap) + bottomPad;
  const labelW = 162;
  const valueW = 112;
  const plotLeft = labelW;
  const plotRight = 920 - valueW - 18;
  const plotW = plotRight - plotLeft;

  const legend = series.map((s, idx) => {
    const lx = 16 + idx * 255;
    return `<rect x="${lx}" y="12" width="11" height="11" rx="2.5" fill="${escapeXml(s.color)}"/>`
      + `<text x="${lx + 16}" y="21" font-size="11" font-weight="600" fill="#102a43">${escapeXml(s.label)}</text>`;
  }).join('');

  const gridLines = [0, 50, 75, 100].map((pct) => {
    const x = plotLeft + (plotW * pct) / 100;
    return `<line x1="${x.toFixed(1)}" y1="${topPad - 4}" x2="${x.toFixed(1)}" y2="${height - bottomPad}" stroke="${pct === 75 ? '#cbd5e1' : '#e2e8f0'}" stroke-dasharray="3 3"/>`
      + `<text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="9.5" fill="#64748b">${pct}分位</text>`;
  }).join('');

  const rows = Array.from({ length: metricCount }, (_, metricIdx) => {
    const y0 = topPad + metricIdx * (groupH + rowGap);
    const metricLabel = series[0]!.values[metricIdx]!.metricLabel;
    const bars = series.map((s, sIdx) => {
      const entry = s.values[metricIdx];
      if (!entry) return '';
      const pct = clamp(entry.scorePct, 2, 100);
      const y = y0 + sIdx * (barH + barGap);
      const w = (plotW * pct) / 100;
      return `<rect x="${plotLeft}" y="${y}" width="${plotW}" height="${barH}" rx="3" fill="#f1f5f9"/>`
        + `<rect x="${plotLeft}" y="${y}" width="${w.toFixed(1)}" height="${barH}" rx="3" fill="${escapeXml(s.color)}" opacity="0.88"/>`
        + `<text x="${plotRight + 8}" y="${y + 11}" font-size="10.5" font-weight="600" fill="#243b53">${escapeXml(entry.displayValue)}</text>`;
    }).join('');
    const labelY = y0 + ((series.length * (barH + barGap)) / 2) + 3;
    return `<text x="${plotLeft - 12}" y="${labelY.toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0f2942">${escapeXml(metricLabel)}</text>${bars}`;
  }).join('');

  return `<svg viewBox="0 0 920 ${height}" role="img" aria-label="${escapeXml(title)}">
  <rect x="0" y="0" width="920" height="${height}" rx="8" fill="#ffffff"/>
  ${legend}
  ${gridLines}
  ${rows}
</svg>`;
}
