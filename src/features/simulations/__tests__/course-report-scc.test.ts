import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDeclaredEdges, stronglyConnectedComponents } from '@/lib/architecture-census/graph';
import { collectResolvedImports, importContext } from '@/lib/architecture-census/imports';
import {
  buildVesselCourseReportHtml,
  finalizeVesselReportHtml,
  type VesselReportEvidence,
} from '../course-report';
import {
  buildPreviewOverviewFromEvidence,
  decodeOverviewMetaFromHtml,
  renderReportOverviewSectionHtml,
} from '../report-overview-builder';
import type { VesselReportEvidence as ChartEvidence } from '../report-learning-charts';
import { vesselCourseStepReviewLimits } from '@/features/ilab/contracts';

function collectSimulationSourceFiles(rootDir: string): Map<string, string> {
  const files = new Map<string, string>();
  const simDir = join(rootDir, 'src/features/simulations');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(?:ts|tsx|js|mjs)$/u.test(entry.name)) {
        const rel = relative(rootDir, full).replaceAll('\\', '/');
        files.set(rel, readFileSync(full, 'utf8'));
      }
    }
  };
  walk(simDir);
  return files;
}

describe('course-report 与 report-overview-builder 循环依赖解耦（R2.2）', () => {
  it('course-report.ts 与 report-overview-builder.ts 之间零强连通分量（0 SCC）', () => {
    const repoRoot = process.cwd();
    const files = collectSimulationSourceFiles(repoRoot);
    const resolvedImports = collectResolvedImports(files);
    const edges = buildDeclaredEdges(resolvedImports, importContext);
    const productionEdges = edges.filter((edge) => edge.context === 'production');
    const sccs = stronglyConnectedComponents(productionEdges);

    const targetMembers = new Set([
      'src/features/simulations/course-report.ts',
      'src/features/simulations/report-overview-builder.ts',
      'src/features/simulations/report-learning-charts.ts',
    ]);
    const violatingSccs = sccs.filter((scc) => scc.members.some((member) => targetMembers.has(member)));
    expect(violatingSccs).toEqual([]);
    expect(sccs).toEqual([]);

    // 显式核验单向依赖：course-report -> report-overview-builder -> report-learning-charts，无反向边
    const edgeIds = new Set(productionEdges.map((edge) => edge.id));
    expect(edgeIds.has('src/features/simulations/course-report.ts->src/features/simulations/report-overview-builder.ts')).toBe(true);
    expect(edgeIds.has('src/features/simulations/course-report.ts->src/features/simulations/report-learning-charts.ts')).toBe(true);
    expect(edgeIds.has('src/features/simulations/report-overview-builder.ts->src/features/simulations/report-learning-charts.ts')).toBe(true);
    expect(edgeIds.has('src/features/simulations/report-overview-builder.ts->src/features/simulations/course-report.ts')).toBe(false);
    expect(edgeIds.has('src/features/simulations/report-learning-charts.ts->src/features/simulations/course-report.ts')).toBe(false);
    expect(edgeIds.has('src/features/simulations/report-learning-charts.ts->src/features/simulations/report-overview-builder.ts')).toBe(false);
  });

  it('VesselReportEvidence 公开重导出保持类型等价且 HTML/SVG 渲染输出完全一致', () => {
    const evidence: VesselReportEvidence & ChartEvidence = {
      runs: [
        {
          id: 'run-17',
          stepSequence: 17,
          timeS: 600,
          status: 'completed',
          configuration: { vessel: 'destroyer-055', initialWaterSpeedMps: 8, environment: 'E1', noiseLevel: 'N1', seed: 1001 },
          input: { controlMode: 'pid', pid: { kp: 1.2, ki: 0.01, kd: 28 }, targetHeadingDeg: 10, feedback: 'measurement', actuators: { shafts: [], surfaces: [] } },
          metrics: { headingRmseDeg: 2.2, headingOvershootPercent: 8.1, rudderTotalVariationDeg: 320, maximumRollDeg: 3.8 },
        },
      ],
      models: [
        {
          id: 'model-1',
          label: '8m/s 模型',
          payload: {
            structure: { kind: 'nomoto1', k: 0.12, t_s: 28 },
            ioContract: { inputChannel: 'RudderCommand', outputChannel: 'YawRate', inputUnit: '°', outputUnit: '°/s' },
            operatingPoint: { speedMps: 8 },
            trainingRuns: [{ runRef: 'run-17', startS: 10, endS: 120 }],
          },
          frozenAtMs: 1_700_000_000_000,
        },
      ],
      comparisons: [
        {
          runId: 'run-17',
          modelId: 'model-1',
          actuatorModelId: null,
          mode: 'hull_model',
          purpose: 'validation',
          timeS: [0, 60],
          actual: [0, 0.8],
          predicted: [0, 0.78],
          outputUnit: '°/s',
          metrics: { rmse: 0.02, fit_percent: 89.4, peak_error: 0.04 },
        },
      ],
    };

    const previewOverview = buildPreviewOverviewFromEvidence(evidence, 86);
    const overviewSection = renderReportOverviewSectionHtml(previewOverview);
    expect(overviewSection).toContain('五维工程能力雷达图');
    expect(overviewSection).toContain('20步学习表现与活跃耗时轨迹图');
    expect(overviewSection).toContain('055 驱逐舰 · 航向精度、操舵代价与横摇安全权衡对比');

    const html = buildVesselCourseReportHtml(
      '055型驱逐舰航向控制与操纵性综合实验',
      { problem: '问题定义', conclusion: '实验结论' },
      evidence,
      86,
      previewOverview,
    );
    expect(html).toContain(overviewSection);
    expect(decodeOverviewMetaFromHtml(html)?.score).toBe(86);

    const finalized = finalizeVesselReportHtml(html, {
      score: 90,
      reviewerName: '李教授',
      confirmedAt: new Date('2026-12-30T08:00:00Z'),
      feedback: '论据充分',
      steps: Array.from({ length: 20 }, (_, i) => {
        const l = vesselCourseStepReviewLimits('destroyer', i + 1);
        return {
          stepSequence: i + 1,
          attemptId: `att-${i + 1}`,
          prediction: Math.round(l.prediction * 0.9 * 100) / 100,
          operation: Math.round(l.operation * 0.9 * 100) / 100,
          performance: Math.round(l.performance * 0.9 * 100) / 100,
          interpretation: Math.round(l.interpretation * 0.9 * 100) / 100,
          feedback: '合格',
        };
      }),
    });
    expect(finalized).toContain('最终总评成绩（教师确认）');
    expect(finalized).toContain('90 / 100');
  });
});
