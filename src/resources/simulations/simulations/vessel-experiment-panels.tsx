'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chart, registerables } from 'chart.js';
import { CheckCircle2, Crosshair, FileText, Loader2, Lock, Radio, RotateCcw, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import { readRunEvidence, type VesselRunSummary } from '@/features/simulations/local-evidence-store';
import type { VesselSessionConfiguration, VesselSessionInput } from '@/lib/control-engine/vessel-session';
import { cn } from '@/lib/utils';
import type { VesselCourseKey } from '../experiments/course-catalog';
import { resolveVesselCourseKey } from '../experiments/vessel-workbench-policy';
import type { VesselReportSectionKey } from '../experiments/step20-evidence-workbench';
import { simulationScenePalette } from '../components/simulation-theme';
import {
  ExperimentStepAreas,
  SimulationDock,
  SimulationMissionTracker,
  formatAxisTick,
  simulationUi,
  useSimulationChartTheme,
} from '../components/simulation-ui';
import {
  vesselFrontierSeq,
  vesselValue,
  type VesselExperiment,
  type VesselReadings,
  type VesselSample,
  type VesselStep,
} from './vessel-experiment';
import { SketchPad } from './sketch-pad';
import {
  StepInterpretationStage,
  StepObservationStage,
  StepPredictionStage,
  resolveActiveObservationSlotKey,
  synthesizeObservationSummary,
} from './vessel-step-structured-fields';
import type { VesselExperimentController } from './use-vessel-experiment';
import { SimulationActionAlert } from '../components/simulation-action-alert';
import { SimNotice } from '../components/simulation-panels';
import { VesselModelWorkbench } from '../experiments/model-workbench';
import { ThreeLayerTopology } from '../experiments/three-layer-topology';
import { computeResidualDiagnostics } from '../experiments/mismatch-diagnostics';
import { detectVesselCurveAnomalies } from '../experiments/curve-anomaly-detector';
import {
  ACTUAL_DATASET_DRAW_ORDER,
  PREDICTION_TARGET_DRAW_ORDER,
  extractSeriesUnit,
  groupSeriesByUnit,
  isVerticalCurveUnit,
  normalizeUnitKey,
  parsePredictionTargetNumber,
  type GroupedSeriesBucket,
} from './curve-series-grouping';
import { IlabTelemetryDrawer, IlabTelemetryToggleButton } from '../experiments/ilab-telemetry-inspector';
import { HighlightTourBanner, HighlightTourToggleButton } from '../experiments/highlight-tour-bar';
import { DESTROYER_COURSE_STEPS } from '../experiments/destroyer-course';
import { validateDestroyerCourseEvidence } from '../experiments/destroyer-evidence';
import { Step20EvidenceWorkbench, type Step20RunSummary } from '../experiments/step20-evidence-workbench';
import { designStudentHeadingController, type FrozenVesselStudentModel, type IdentificationChannel, type VesselModelComparison } from '../experiments/student-analysis';

function resolveStepReferenceModel(
  courseKey: VesselCourseKey,
  stepSeq: number,
  models: FrozenVesselStudentModel[],
  designModelId?: string,
): FrozenVesselStudentModel | null {
  if (stepSeq >= 9 && designModelId) {
    const selected = models.find((model) => model.id === designModelId);
    if (selected) return selected;
  }
  if (courseKey === 'destroyer' && [4, 5, 6, 8].includes(stepSeq)) {
    const hull8 = models.filter(
      (model) => model.channel === 'rudder-to-yaw' && Number(model.payload.operatingPoint.speedMps) === 8,
    );
    const nomoto8 = hull8.filter((model) => model.payload.structure.kind === 'nomoto1').at(-1);
    if (nomoto8 ?? hull8.at(-1)) return nomoto8 ?? hull8.at(-1)!;
  }
  return models.at(-1) ?? null;
}
import { useOptionalTeachingAnnotations } from '../scene/annotations';
import { SimulationOnboardingTour } from '../components/simulation-onboarding-tour';
import {
  buildStepTaskHintSummary,
  usePublishSimulationStepHint,
} from '../components/simulation-step-hint-context';

Chart.register(...registerables);

const EMPTY_TOUR_INPUT: VesselSessionInput = {
  controlMode: 'manual',
  pid: { kp: 0, ki: 0, kd: 0 },
  targetHeadingDeg: 0,
  feedback: 'measurement',
  actuators: { shafts: [], surfaces: [] },
};

const VALID_STOP_REASONS = new Set(['student', 'duration', 'failure', 'arrival', 'time_limit']);

function asVesselRunSummary(run: VesselRunSummary | Step20RunSummary): VesselRunSummary {
  if ('scopeKey' in run && 'sampleCount' in run) return run;
  const stopReason =
    run.stopReason && VALID_STOP_REASONS.has(run.stopReason)
      ? (run.stopReason as VesselRunSummary['stopReason'])
      : null;
  const configuration: VesselSessionConfiguration = run.configuration ?? {};
  return {
    id: run.id,
    scopeKey: 'tour-readonly',
    courseVersion: '',
    stepSequence: run.stepSequence,
    createdAtMs: run.createdAtMs,
    stoppedAtMs: run.createdAtMs,
    lastTimeS: run.lastTimeS,
    durationS: run.lastTimeS,
    sampleCount: 0,
    configuration,
    initialInput: EMPTY_TOUR_INPUT,
    stopReason,
  };
}

export function VesselCourseEvidencePanel<Settings extends object>({
  session,
  defaultChannel,
  courseKey,
  stepSequence,
}: {
  session: VesselExperimentController<Settings>;
  defaultChannel: IdentificationChannel | 'dp-low-frequency';
  courseKey?: VesselCourseKey;
  stepSequence?: number;
}) {
  const course = session.course;
  const tourActive = Boolean(session.tour?.active);
  const resolvedStepSequence = stepSequence ?? session.step.seq;
  const isStep20 = resolvedStepSequence >= 20;
  const [roundOpen, setRoundOpen] = useState(isStep20);
  useEffect(() => {
    setRoundOpen(isStep20);
  }, [isStep20]);

  if (!course) return null;
  const resolvedCourseKey = resolveVesselCourseKey(courseKey, defaultChannel);

  return (
    <div className="space-y-4">
      <details
        data-round-manager
        open={roundOpen}
        onToggle={(event) => setRoundOpen(event.currentTarget.open)}
        className="sim-panel-section"
      >
        <summary className="cursor-pointer select-none text-xs font-semibold tracking-wide text-platform-fg-primary">
          本机实验轮次与新开一轮（{course.rounds.length} 轮记录）
        </summary>
        <div className="mt-2.5 space-y-2">
          <select
            className="sim-hud-input"
            aria-label="本机实验轮次"
            value={course.scopeKey}
            disabled={session.busy || tourActive || !course.canSelectRound}
            onChange={(event) => {
              void course.selectRound(event.target.value);
            }}
          >
            {course.rounds.map((draft) => (
              <option key={draft.scopeKey} value={draft.scopeKey}>
                {new Date(draft.updatedAtMs).toLocaleString('zh-CN')} · 已保存{draft.completedSteps.length}步
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            className={simulationUi.buttonOutline}
            disabled={session.busy || tourActive || !course.canSelectRound}
            onClick={() => {
              void session.restartIlabSession();
            }}
          >
            开启新一轮实验
          </Button>
        </div>
      </details>
      {tourActive ? (
        <div className="sim-hud-tile p-2.5 text-xs text-platform-fg-secondary" data-tour-workbench-locked>
          只读高光导览中：已隔离本机实验轮次与模型辨识库，退出导览后可继续编辑本人模型。
        </div>
      ) : (
        <VesselModelWorkbench
          scopeKey={course.scopeKey}
          runs={course.runs}
          courseModels={course.models}
          onArtifactsChange={course.onArtifactsChange}
          defaultChannel={defaultChannel}
          courseKey={resolvedCourseKey}
          stepSequence={resolvedStepSequence}
          onNotify={session.notifyFeedback}
        />
      )}
    </div>
  );
}

const SERIES_COLORS = [
  simulationScenePalette.danger,
  simulationScenePalette.success,
  simulationScenePalette.headingPrimary,
  simulationScenePalette.dredgerPrimary,
  simulationScenePalette.cruisePrimary,
  simulationScenePalette.icebreakerPrimary,
  simulationScenePalette.warning,
  simulationScenePalette.containerPrimary,
];

function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length];
}

export const VesselStepList = memo(function VesselStepList({
  experiment,
  activeSeq,
  viewSeq,
  doneSeqs,
  onOpen,
  onLockedOpen,
  adminStepBypass = false,
  recovering = false,
}: {
  experiment: VesselExperiment;
  activeSeq: number;
  viewSeq: number;
  doneSeqs: number[];
  onOpen: (seq: number) => void;
  onLockedOpen?: (step: VesselStep, frontierStep: VesselStep | undefined) => void;
  adminStepBypass?: boolean;
  recovering?: boolean;
}) {
  const frontier = vesselFrontierSeq(experiment.steps, doneSeqs);
  const frontierStep = experiment.steps.find((item) => item.seq === frontier);
  const progress = Math.round((doneSeqs.length / Math.max(experiment.steps.length, 1)) * 100);
  return (
    <div className="w-full space-y-3" data-vessel-experiment={experiment.key} data-vessel-step-nav={experiment.key}>
      <div className="sim-hud-tile p-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-platform-fg-secondary">任务进度</span>
          <span className="sim-hud-value font-semibold">{doneSeqs.length}/{experiment.steps.length}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-platform-fg-primary/10">
          <div className="h-full rounded-full bg-platform-action-primary shadow-[0_0_10px_hsl(var(--platform-action-primary))] transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
        {recovering ? (
          <div role="status" data-course-recovering className="mt-2 flex items-center gap-1.5 rounded border border-platform-action-primary/30 bg-platform-action-primary/10 px-2 py-1 text-[11px] text-platform-action-primary">
            <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
            <span>正在同步云端实验进度与证据，请稍候…</span>
          </div>
        ) : null}
        <p className="mt-2 text-[11px] leading-4 text-platform-fg-muted">
          当前进行第 {activeSeq} 步。
          {adminStepBypass
            ? '本地管理员审核模式：可直接点击任意步骤或免填跳下一步。'
            : `${experiment.courseVersion
              ? '提交第 20 步报告后将立即生成客观初评并同步实验空间，教师可在平台复核。' : '已完成的步骤可以回去重做，只保留更好的成绩。'}还没完成的后续步骤不能打开。`}
        </p>
      </div>
      <ol className="relative space-y-1.5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-platform-fg-primary/10">
        {experiment.steps.map((step) => {
          const done = doneSeqs.includes(step.seq);
          const locked = !adminStepBypass && step.seq > frontier;
          const viewing = step.seq === viewSeq;
          const buttonEl = (
            <button
              type="button"
              disabled={locked}
              onClick={() => onOpen(step.seq)}
              data-vessel-step={step.seq}
              data-vessel-step-state={done ? 'done' : locked ? 'locked' : 'current'}
              className={cn(
                'group flex w-full items-start gap-2.5 rounded-lg border px-2 py-2 text-left text-xs transition',
                viewing
                  ? 'border-platform-action-primary/60 bg-platform-action-primary/12 shadow-[0_0_18px_-8px_hsl(var(--platform-action-primary))]'
                  : 'border-transparent hover:border-platform-fg-primary/15 hover:bg-platform-fg-primary/5',
                'disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-transparent disabled:hover:bg-transparent',
                locked && onLockedOpen && 'disabled:pointer-events-none',
              )}
            >
              <StepNode done={done} locked={locked} viewing={viewing} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-platform-fg-primary">{step.seq}. {step.title}</span>
                <span className="mt-0.5 block leading-4 text-platform-fg-secondary">
                  <span className={done ? 'text-[hsl(var(--platform-brand-success))]' : locked ? '' : 'text-platform-action-primary'}>
                    {done ? '已完成，可重做' : locked ? '未解锁' : '进行中'}
                  </span>
                  {' · '}{step.goal}
                </span>
              </span>
            </button>
          );
          return (
            <li key={step.seq} className="relative">
              {locked && onLockedOpen ? (
                <div
                  className="cursor-not-allowed"
                  data-locked-step-wrapper={step.seq}
                  onClick={() => onLockedOpen(step, frontierStep)}
                >
                  {buttonEl}
                </div>
              ) : (
                buttonEl
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
});

export function StepNode({ done, locked, viewing }: { done: boolean; locked: boolean; viewing: boolean }) {
  return (
    <span
      className={cn(
        'relative z-[1] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border text-[9px] font-bold',
        done
          ? 'border-[hsl(var(--platform-brand-success))] bg-[hsl(var(--platform-brand-success)/0.18)] text-[hsl(var(--platform-brand-success))]'
          : locked
            ? 'border-platform-fg-primary/20 bg-platform-canvas text-platform-fg-muted'
            : 'border-platform-action-primary bg-platform-canvas text-platform-action-primary shadow-[0_0_10px_hsl(var(--platform-action-primary))]',
        viewing && !done && !locked ? 'ring-2 ring-platform-action-primary/30' : null,
      )}
      aria-hidden="true"
    >
      {done ? <CheckCircle2 className="h-3 w-3" /> : locked ? <Lock className="h-2.5 w-2.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-platform-action-primary" />}
    </span>
  );
}

type CurveChartDataset = {
  label: string;
  data: number[];
  borderColor: string;
  borderDash?: number[];
  pointRadius: number;
  borderWidth: number;
  tension: number;
  fill: boolean;
  order: number;
};

const VesselUnitGroupChart = memo(function VesselUnitGroupChart({
  group,
  samples,
  colorById,
  chartTheme,
  predictionTarget,
  primarySeriesId,
  onPickPoint,
}: {
  group: GroupedSeriesBucket<VesselExperiment['series'][number]>;
  samples: VesselSample[];
  colorById: ReadonlyMap<string, string>;
  chartTheme: ReturnType<typeof useSimulationChartTheme>;
  predictionTarget: number | null;
  primarySeriesId?: string;
  onPickPoint?: (series: VesselExperiment['series'][number], sample: VesselSample) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const samplesRef = useRef(samples);
  const groupSeriesRef = useRef(group.series);
  const primarySeriesIdRef = useRef(primarySeriesId);
  const onPickPointRef = useRef(onPickPoint);
  const chartStateRef = useRef<{
    seriesKey: string;
    targetValue: number | null;
    count: number;
    firstSample: VesselSample | null;
    lastAppendedSample: VesselSample | null;
    minRaw: number;
    maxRaw: number;
  }>({
    seriesKey: '',
    targetValue: null,
    count: -1,
    firstSample: null,
    lastAppendedSample: null,
    minRaw: Infinity,
    maxRaw: -Infinity,
  });
  samplesRef.current = samples;
  groupSeriesRef.current = group.series;
  primarySeriesIdRef.current = primarySeriesId;
  onPickPointRef.current = onPickPoint;

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'nearest', intersect: false },
        onClick: (_event, elements) => {
          const first = elements[0];
          const idx = first?.index;
          const clicked =
            first?.datasetIndex != null && first.datasetIndex < groupSeriesRef.current.length
              ? groupSeriesRef.current[first.datasetIndex]
              : groupSeriesRef.current.find((item) => item.id === primarySeriesIdRef.current) ??
                groupSeriesRef.current[0];
          const sampleList = samplesRef.current;
          if (idx == null || !clicked || !sampleList[idx] || !onPickPointRef.current) return;
          onPickPointRef.current(clicked, sampleList[idx]);
        },
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { maxTicksLimit: 6, font: { size: 10 } }, grid: {}, border: { display: false } },
          y: {
            ticks: { maxTicksLimit: 5, font: { size: 10 }, callback: (value) => formatAxisTick(Number(value)) },
            grid: {},
            border: { display: false },
          },
        },
      },
    });
    chartStateRef.current = {
      seriesKey: '',
      targetValue: null,
      count: -1,
      firstSample: null,
      lastAppendedSample: null,
      minRaw: Infinity,
      maxRaw: -Infinity,
    };
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const hasSamples = samples.length > 0;
    const hasTarget = typeof predictionTarget === 'number' && Number.isFinite(predictionTarget);
    const targetValue = hasTarget ? predictionTarget : null;
    const seriesKey = group.series.map((item) => item.id).join(',');
    const expectedDatasetCount = group.series.length + (hasTarget ? 1 : 0);
    const prev = chartStateRef.current;

    const canAppendIncrementally =
      hasSamples &&
      prev.count > 0 &&
      samples.length > prev.count &&
      samples[0] === prev.firstSample &&
      samples[prev.count - 1] === prev.lastAppendedSample &&
      prev.seriesKey === seriesKey &&
      prev.targetValue === targetValue &&
      chart.data.datasets.length === expectedDatasetCount &&
      Array.isArray(chart.data.labels);

    let minRaw = Infinity;
    let maxRaw = -Infinity;

    if (canAppendIncrementally) {
      const labels = chart.data.labels as string[];
      minRaw = prev.minRaw;
      maxRaw = prev.maxRaw;
      for (let i = prev.count; i < samples.length; i += 1) {
        const sample = samples[i]!;
        labels.push(sample.time.toFixed(0));
        for (let s = 0; s < group.series.length; s += 1) {
          const val = vesselValue(sample, group.series[s]!.id);
          (chart.data.datasets[s]!.data as number[]).push(val);
          if (Number.isFinite(val)) {
            if (val < minRaw) minRaw = val;
            if (val > maxRaw) maxRaw = val;
          }
        }
        if (targetValue !== null) {
          (chart.data.datasets[group.series.length]!.data as number[]).push(targetValue);
        }
      }
      chartStateRef.current = {
        seriesKey,
        targetValue,
        count: samples.length,
        firstSample: samples[0]!,
        lastAppendedSample: samples[samples.length - 1]!,
        minRaw,
        maxRaw,
      };
    } else {
      const labels: string[] = hasSamples
        ? new Array<string>(samples.length)
        : targetValue !== null
          ? ['0', '运行前预览']
          : [];
      const datasets: CurveChartDataset[] = group.series.map((series) => ({
        label: series.label,
        data: hasSamples ? new Array<number>(samples.length) : [],
        borderColor: colorById.get(series.id) ?? simulationScenePalette.headingPrimary,
        pointRadius: 0,
        borderWidth: 1.75,
        tension: 0.25,
        fill: false,
        order: ACTUAL_DATASET_DRAW_ORDER,
      }));
      const targetData: number[] | null = targetValue !== null
        ? hasSamples
          ? new Array<number>(samples.length)
          : [targetValue, targetValue]
        : null;

      if (hasSamples) {
        for (let i = 0; i < samples.length; i += 1) {
          const sample = samples[i]!;
          labels[i] = sample.time.toFixed(0);
          for (let s = 0; s < group.series.length; s += 1) {
            const val = vesselValue(sample, group.series[s]!.id);
            datasets[s]!.data[i] = val;
            if (Number.isFinite(val)) {
              if (val < minRaw) minRaw = val;
              if (val > maxRaw) maxRaw = val;
            }
          }
          if (targetData) targetData[i] = targetValue!;
        }
      }
      if (targetValue !== null && targetData) {
        if (targetValue < minRaw) minRaw = targetValue;
        if (targetValue > maxRaw) maxRaw = targetValue;
        datasets.push({
          label: `预估靶标 (${targetValue.toFixed(2)} ${group.unitLabel})`,
          data: targetData,
          borderColor: '#f59e0b',
          borderDash: [6, 4],
          pointRadius: 0,
          borderWidth: 2,
          tension: 0,
          fill: false,
          order: PREDICTION_TARGET_DRAW_ORDER,
        });
      }

      chart.data.labels = labels;
      chart.data.datasets = datasets;
      chartStateRef.current = {
        seriesKey,
        targetValue,
        count: samples.length,
        firstSample: samples[0] ?? null,
        lastAppendedSample: samples[samples.length - 1] ?? null,
        minRaw,
        maxRaw,
      };
    }

    let min = 0;
    let max = 1;
    if (Number.isFinite(minRaw) && Number.isFinite(maxRaw) && minRaw <= maxRaw) {
      min = minRaw;
      max = maxRaw;
      if (min === max) {
        const pad = Math.max(1, Math.abs(min) * 0.15);
        min -= pad;
        max += pad;
      } else {
        const pad = (max - min) * 0.08;
        min -= pad;
        max += pad;
      }
    }

    const { x, y } = chart.options.scales ?? {};
    if (x) {
      if (x.ticks) x.ticks.color = chartTheme.tick;
      if (x.grid) x.grid.color = chartTheme.gridFaint;
    }
    if (y) {
      y.min = min;
      y.max = max;
      if (y.ticks) y.ticks.color = chartTheme.tick;
      if (y.grid) y.grid.color = chartTheme.grid;
    }
    chart.update('none');
  }, [chartTheme, colorById, group.series, group.unitLabel, predictionTarget, samples]);

  const hasTarget = typeof predictionTarget === 'number' && Number.isFinite(predictionTarget);
  return (
    <div className="space-y-1" data-curve-unit-group={group.unitKey}>
      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-platform-fg-secondary">
        <span className="font-medium text-platform-fg-primary">
          {group.groupTitle} · {group.series.map((item) => item.label).join(' + ')}
        </span>
        {hasTarget ? (
          <span className="rounded bg-amber-500/12 px-1 py-0.5 font-mono text-amber-800 dark:text-amber-200">
            靶标 {predictionTarget.toFixed(2)} {group.unitLabel}
          </span>
        ) : null}
      </div>
      <div className="sim-hud-tile h-40 w-full p-1.5">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
});

export const VesselCurve = memo(function VesselCurve({
  experiment,
  samples,
  visible,
  onToggle,
  stepSeq = 1,
  stepTitle = '',
  predictionTarget = null,
  predictionTargetUnit,
  predictionTargetChartable = true,
  comparison = null,
  requestedPickSeriesId,
  onPickSample,
  onResetVisible,
  live = false,
}: {
  experiment: VesselExperiment;
  samples: VesselSample[];
  visible: Record<string, boolean>;
  onToggle: (id: string) => void;
  stepSeq?: number;
  stepTitle?: string;
  predictionTarget?: number | null;
  predictionTargetUnit?: string | null;
  predictionTargetChartable?: boolean;
  comparison?: VesselModelComparison | null;
  requestedPickSeriesId?: string;
  onPickSample?: (
    snippet: string,
    detail?: { seriesId: string; timeS: number; value: number; formattedValue: string },
  ) => void;
  onResetVisible?: () => void;
  live?: boolean;
}) {
  const chartTheme = useSimulationChartTheme();
  const globalAi = useOptionalGlobalAI();
  const last = samples[samples.length - 1];
  const [focusedSeriesId, setFocusedSeriesId] = useState<string | null>(null);
  const visibleSeries = useMemo(
    () => experiment.series.filter((item) => visible[item.id] !== false),
    [experiment.series, visible],
  );
  const colorById = useMemo(
    () => new Map(experiment.series.map((item, index) => [item.id, seriesColor(index)])),
    [experiment.series],
  );
  const unitGroups = useMemo(() => groupSeriesByUnit(experiment.series), [experiment.series]);
  const activeUnitGroups = useMemo(
    () =>
      unitGroups
        .map((group) => ({
          ...group,
          series: group.series.filter((item) => visible[item.id] !== false),
        }))
        .filter((group) => group.series.length > 0),
    [unitGroups, visible],
  );
  const primarySeries =
    visibleSeries.find((item) => item.id === requestedPickSeriesId) ??
    visibleSeries.find((item) => item.id === focusedSeriesId) ??
    visibleSeries[0] ??
    experiment.series[0];
  const [pickedHint, setPickedHint] = useState('');

  const hasNumericTarget = typeof predictionTarget === 'number' && Number.isFinite(predictionTarget);
  const explicitTargetUnit =
    typeof predictionTargetUnit === 'string' && predictionTargetUnit.trim() !== ''
      ? normalizeUnitKey(predictionTargetUnit)
      : null;
  const targetIsVertical = explicitTargetUnit ? isVerticalCurveUnit(explicitTargetUnit) : true;
  const targetCanPlot = hasNumericTarget && predictionTargetChartable !== false && targetIsVertical;
  const targetGroupKey = targetCanPlot
    ? explicitTargetUnit ?? activeUnitGroups[0]?.unitKey ?? unitGroups[0]?.unitKey ?? null
    : null;
  const targetMatchedActive = Boolean(
    targetGroupKey && activeUnitGroups.some((group) => group.unitKey === targetGroupKey),
  );
  const targetUnitExistsInSeries = Boolean(
    targetGroupKey && unitGroups.some((group) => group.unitKey === targetGroupKey),
  );

  const anomalyCacheRef = useRef<{
    key: string;
    sampleCount: number;
    firstSample: VesselSample | null;
    lastSample: VesselSample | null;
    result: ReturnType<typeof detectVesselCurveAnomalies>;
  }>({ key: '', sampleCount: -1, firstSample: null, lastSample: null, result: [] });
  const anomalies = useMemo(() => {
    if (!primarySeries) return [];
    const targetValue = targetCanPlot ? predictionTarget : null;
    const key = `${experiment.vesselId}|${stepSeq}|${stepTitle}|${primarySeries.id}|${targetValue ?? ''}`;
    const cache = anomalyCacheRef.current;
    const firstSample = samples[0] ?? null;
    const lastSample = samples[samples.length - 1] ?? null;
    const canReuseLiveCache =
      live
      && cache.key === key
      && samples.length > 0
      && cache.sampleCount > 0
      && samples.length >= cache.sampleCount
      && firstSample === cache.firstSample
      && samples[cache.sampleCount - 1] === cache.lastSample
      && (samples.length - cache.sampleCount) < 4;
    if (canReuseLiveCache) return cache.result;
    const next = detectVesselCurveAnomalies({
      shipKey: experiment.vesselId,
      stepSeq,
      stepTitle: stepTitle || experiment.title,
      samples,
      targetValue,
      primarySignalKey: primarySeries.id,
      primaryLabel: primarySeries.label,
      unit: extractSeriesUnit(primarySeries),
    });
    anomalyCacheRef.current = {
      key,
      sampleCount: samples.length,
      firstSample,
      lastSample,
      result: next,
    };
    return next;
  }, [experiment.title, experiment.vesselId, live, predictionTarget, primarySeries, samples, stepSeq, stepTitle, targetCanPlot]);

  const comparisonDiagnostics = useMemo(() => {
    if (!comparison || comparison.actual.length === 0 || comparison.predicted.length === 0) return null;
    return computeResidualDiagnostics({
      actual: comparison.actual,
      predicted: comparison.predicted,
      timeS: comparison.timeS,
      outputChannel: comparison.outputChannel,
      outputUnit: comparison.outputUnit,
    });
  }, [comparison]);

  const handlePickPoint = (seriesItem: VesselExperiment['series'][number], sample: VesselSample) => {
    if (!onPickSample) return;
    setFocusedSeriesId(seriesItem.id);
    const val = vesselValue(sample, seriesItem.id);
    if (!Number.isFinite(val)) return;
    const formattedValue = val.toFixed(seriesItem.digits ?? 2);
    const text = `[实测 t=${sample.time.toFixed(1)}s: ${seriesItem.label}=${formattedValue}]`;
    onPickSample(text, { seriesId: seriesItem.id, timeS: sample.time, value: val, formattedValue });
    setPickedHint(text);
  };

  const handlePickExtrema = (mode: 'peak' | 'steady') => {
    if (!primarySeries || samples.length === 0 || !onPickSample) return;
    const valid = samples
      .map((item) => ({ t: item.time, v: vesselValue(item, primarySeries.id) }))
      .filter((item) => Number.isFinite(item.v));
    if (valid.length === 0) return;
    let chosen = valid[valid.length - 1];
    if (mode === 'peak') {
      chosen = valid.reduce((best, item) => (Math.abs(item.v) >= Math.abs(best.v) ? item : best), valid[0]);
    }
    const label = mode === 'peak' ? '峰值' : '稳态';
    const formattedValue = chosen.v.toFixed(primarySeries.digits ?? 2);
    const text = `[实测 t=${chosen.t.toFixed(1)}s ${label}: ${primarySeries.label}=${formattedValue}]`;
    onPickSample(text, { seriesId: primarySeries.id, timeS: chosen.t, value: chosen.v, formattedValue });
    setPickedHint(text);
  };

  const topAnomaly = anomalies[0] ?? null;
  const targetBadgeText = hasNumericTarget
    ? !targetCanPlot
      ? `预期参考: ${predictionTarget.toFixed(2)}${explicitTargetUnit ? ` ${explicitTargetUnit}` : ''}（非纵轴量纲对照）`
      : targetMatchedActive
        ? `黄虚线预估靶标: ${predictionTarget.toFixed(2)}${targetGroupKey ? ` (${targetGroupKey})` : ''}`
        : targetUnitExistsInSeries
          ? `预估靶标: ${predictionTarget.toFixed(2)} ${targetGroupKey}（勾选该单位曲线后显示）`
          : `预期参考: ${predictionTarget.toFixed(2)}${targetGroupKey ? ` ${targetGroupKey}` : ''}（用于运行后对照）`
    : null;

  return (
    <div className="w-full min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <p className={simulationUi.sectionTitle}>
          <span className="flex items-center gap-1.5"><Radio className="h-3 w-3" aria-hidden="true" />实时曲线</span>
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {targetBadgeText ? (
            <span
              className="rounded border border-amber-500/40 bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] text-amber-800 dark:text-amber-200"
              data-prediction-target-badge
            >
              {targetBadgeText}
            </span>
          ) : null}
          {onResetVisible ? (
            <button
              type="button"
              onClick={onResetVisible}
              data-curve-reset-default
              className="rounded border border-platform-border-subtle px-1.5 py-0.5 text-[10px] text-platform-fg-secondary hover:border-platform-action-primary/50 hover:text-platform-fg-primary"
            >
              恢复本步默认
            </button>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" data-vessel-series>
        {experiment.series.map((series, index) => {
          const on = visible[series.id] !== false;
          const isPrimary = primarySeries?.id === series.id;
          return (
            <div
              key={series.id}
              className={cn(
                'flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] transition',
                on
                  ? isPrimary && visibleSeries.length > 1
                    ? 'border-platform-action-primary/60 bg-platform-action-primary/10 text-platform-fg-primary'
                    : 'border-platform-fg-primary/15 bg-platform-fg-primary/5 text-platform-fg-primary'
                  : 'border-transparent text-platform-fg-muted',
              )}
            >
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" className="h-3 w-3" checked={on} onChange={() => onToggle(series.id)} aria-label={series.label} />
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seriesColor(index), boxShadow: on ? `0 0 6px ${seriesColor(index)}` : undefined }} />
                <span>{series.label}</span>
              </label>
              <button
                type="button"
                disabled={!on}
                onClick={() => setFocusedSeriesId(series.id)}
                title={on ? '设为当前拾取曲线' : '勾选显示后可拾取'}
                className="font-mono tabular-nums text-platform-fg-secondary hover:text-platform-action-primary disabled:cursor-default disabled:hover:text-platform-fg-secondary"
              >
                <span data-vessel-series-value={series.id}>
                  {Number.isFinite(vesselValue(last, series.id)) ? vesselValue(last, series.id).toFixed(series.digits ?? 1) : '—'}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {onPickSample && visibleSeries.length > 1 && primarySeries ? (
        <p className="text-[10px] text-platform-fg-muted">
          当前拾取曲线：{primarySeries.label}（点击曲线点或数值芯片可快速切换拾取通道）
        </p>
      ) : null}
      {activeUnitGroups.length === 0 ? (
        <div
          className="sim-hud-tile flex h-24 w-full items-center justify-center px-3 text-center text-xs text-platform-fg-secondary"
          data-curve-empty-hint
        >
          未勾选任何实时曲线通道，请勾选上方通道查看对应物理量波形。
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeUnitGroups.map((group) => (
            <VesselUnitGroupChart
              key={group.unitKey}
              group={group}
              samples={samples}
              colorById={colorById}
              chartTheme={chartTheme}
              predictionTarget={targetCanPlot && targetGroupKey === group.unitKey ? predictionTarget : null}
              primarySeriesId={primarySeries?.id}
              onPickPoint={onPickSample ? handlePickPoint : undefined}
            />
          ))}
        </div>
      )}
      {comparisonDiagnostics?.isExceeded ? (() => {
        const unit = comparisonDiagnostics.thresholds.unitLabel;
        const thresholdText = comparisonDiagnostics.thresholds.rmseThreshold.toFixed(3);
        const globalExceeded = comparisonDiagnostics.rmse > comparisonDiagnostics.thresholds.rmseThreshold;
        const worst = comparisonDiagnostics.intervals.length > 0
          ? comparisonDiagnostics.intervals.reduce((a, b) => (b.rmsResidual > a.rmsResidual ? b : a), comparisonDiagnostics.intervals[0])
          : null;
        return (
          <div
            className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-900 dark:text-amber-200"
            data-vessel-curve-mismatch
          >
            {globalExceeded || !worst
              ? `线性模型失配区（|Truth - StudentModel| 全段 RMSE ${comparisonDiagnostics.rmse.toFixed(3)} ${unit} > 阈值 ${thresholdText} ${unit}）`
              : `线性模型局部失配区（全段 RMSE ${comparisonDiagnostics.rmse.toFixed(3)} ${unit} ≤ 阈值 ${thresholdText} ${unit}；${worst.startS.toFixed(1)}–${worst.endS.toFixed(1)}s 区间 RMSE ${worst.rmsResidual.toFixed(3)} ${unit} > 阈值）`}
          </div>
        );
      })() : null}
      {onPickSample && samples.length > 0 && stepSeq <= 18 ? (
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePickExtrema('peak')}
              data-curve-pick-peak
              className="inline-flex items-center gap-1 rounded border border-platform-border-subtle bg-platform-surface/80 px-2 py-0.5 text-platform-fg-primary hover:border-primary/50"
            >
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              <span>拾取峰值</span>
            </button>
            <button
              type="button"
              onClick={() => handlePickExtrema('steady')}
              data-curve-pick-steady
              className="inline-flex items-center gap-1 rounded border border-platform-border-subtle bg-platform-surface/80 px-2 py-0.5 text-platform-fg-primary hover:border-primary/50"
            >
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              <span>拾取末态</span>
            </button>
          </div>
          {pickedHint ? (
            <span className="truncate font-mono text-[10px] text-emerald-700 dark:text-emerald-300" data-picked-sample-hint>
              已回填：{pickedHint}
            </span>
          ) : (
            <span className="text-[10px] text-platform-fg-muted">点击曲线点或按钮回填带时间戳实测值</span>
          )}
        </div>
      ) : null}
      {topAnomaly ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1.5 text-[11px]">
          <span className="text-platform-fg-primary">
            <strong>{topAnomaly.badgeLabel}</strong> · t={topAnomaly.timeS.toFixed(1)}s（{topAnomaly.valueLabel}）
          </span>
          <button
            type="button"
            data-anomaly-ask-konling
            onClick={() => {
              globalAi?.triggerSimulationAnomalyInquiry?.({
                title: `${experiment.title} · ${topAnomaly.badgeLabel}`,
                shipKey: experiment.vesselId,
                stepSeq,
                timeS: topAnomaly.timeS,
                snapshotSummary: topAnomaly.snapshotSummary,
                question: topAnomaly.socraticQuestion,
              });
            }}
            className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-500/20 px-2 py-0.5 font-medium text-amber-900 hover:bg-amber-500/30 dark:text-amber-100"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>⚡ 异常拐点：问控灵成因</span>
          </button>
        </div>
      ) : null}
    </div>
  );
});

export const VesselStatusReadouts = memo(function VesselStatusReadouts({ rows }: { rows: Array<{ label: string; value: string; readout?: string }> }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {rows.map((row) => (
        <div key={row.label} className="sim-hud-tile min-w-0 px-2.5 py-2">
          <span className="block truncate text-[10px] tracking-wide text-platform-fg-muted">{row.label}</span>
          <span className="sim-hud-value mt-0.5 block truncate text-base font-semibold leading-5" data-vessel-readout={row.readout}>{row.value}</span>
        </div>
      ))}
    </div>
  );
});

export function VesselStepForm({
  step,
  readings,
  message,
  busy,
  reportEnabled,
  showReport,
  courseKey,
  reportRunIds,
  validateReportEvidence,
  shuffleSeed,
  roundKey,
  showRestart = false,
  showRetryUpload = false,
  showPartialUpload = false,
  connectionStatus = '',
  studentModel = null,
  plannedRunId,
  models = [],
  comparisons = [],
  runs = [],
  samples,
  courseRunning = false,
  courseCompleted = false,
  stepHasRunStarted = false,
  showInlinePrediction = true,
  stepDone = false,
  tourActive = false,
  adminStepBypass = false,
  hasNextStep = false,
  onAdminNextStep,
  activePickSlot,
  onChangeActivePickSlot,
  onBlockedSubmit,
  onChange,
  onChangeBatch,
  resolveRunSamples,
  onSubmit,
  onReport,
  onAsk,
  onRestart,
  onRetryUpload,
  onPartialUpload,
}: {
  step: VesselStep;
  readings: VesselReadings;
  message: string;
  busy: boolean;
  reportEnabled: boolean;
  showReport: boolean;
  courseKey?: VesselCourseKey;
  reportRunIds?: string[];
  validateReportEvidence?: (evidence: import('../experiments/course-adapter').VesselCourseEvidence) => string | null;
  shuffleSeed?: string;
  roundKey?: string | null;
  showRestart?: boolean;
  showRetryUpload?: boolean;
  showPartialUpload?: boolean;
  connectionStatus?: string;
  studentModel?: FrozenVesselStudentModel | null;
  plannedRunId?: string;
  models?: FrozenVesselStudentModel[];
  comparisons?: VesselModelComparison[];
  runs?: Array<VesselRunSummary | Step20RunSummary>;
  samples?: VesselSample[];
  courseRunning?: boolean;
  courseCompleted?: boolean;
  stepHasRunStarted?: boolean;
  showInlinePrediction?: boolean;
  stepDone?: boolean;
  tourActive?: boolean;
  adminStepBypass?: boolean;
  hasNextStep?: boolean;
  onAdminNextStep?: () => void;
  activePickSlot?: string | null;
  onChangeActivePickSlot?: (slotKey: string) => void;
  onBlockedSubmit?: (reason: string) => void;
  onChange: (key: string, value: string) => void;
  onChangeBatch?: (patch: Record<string, string>) => void;
  resolveRunSamples?: (runId: string) => Promise<VesselSample[]>;
  onSubmit: () => void;
  onReport: () => void;
  onAsk: () => void;
  onRestart?: () => void;
  onRetryUpload?: () => void;
  onPartialUpload?: () => void;
}) {
  const [step20Section, setStep20Section] = useState<VesselReportSectionKey>('problem');
  const structuredRuns = useMemo(() => runs.map(asVesselRunSummary), [runs]);
  const hasObservationField = step.fields.some((field) => field.key === 'observation');
  const hasInterpretationField = step.fields.some((field) => field.key === 'interpretation');
  const hasPredictionField = step.fields.some((field) => field.key === 'prediction');
  const latestSampleTime = samples && samples.length > 0 ? samples[samples.length - 1].time : null;
  const requiredWindowS =
    step.seq === 19 && step.minRunS >= 180 ? 180 : Math.min(step.minRunS || 0, 15);
  const stepCompletedRuns = structuredRuns.filter(
    (run) =>
      run.stepSequence === step.seq &&
      run.stoppedAtMs !== null &&
      run.stopReason !== 'failure' &&
      (run.stopReason === 'duration' ||
        run.stopReason === 'arrival' ||
        run.stopReason === 'time_limit' ||
        run.lastTimeS >= requiredWindowS - 1e-6),
  );
  const hasCompletedStepRun = courseCompleted || stepCompletedRuns.length > 0;
  const windowBlockedReason =
    !tourActive &&
    !stepDone &&
    step.seq < 20 &&
    requiredWindowS > 0 &&
    !hasCompletedStepRun &&
    ((courseRunning && (latestSampleTime === null || latestSampleTime < requiredWindowS)) ||
      (latestSampleTime !== null && latestSampleTime > 0 && latestSampleTime < requiredWindowS))
      ? `尚未到达有效稳态/故障观测窗口（当前 ${(latestSampleTime ?? 0).toFixed(1)}s，需运行至 ≥${requiredWindowS}s），暂不可正式提交。`
      : null;
  const submitDisabled = busy || tourActive || Boolean(windowBlockedReason);
  const handleValidatedSubmit = () => {
    if (!tourActive && step.observationSpec?.kind === 'channel_match') {
      const pairs = step.observationSpec.pairs ?? [];
      const filled = pairs.filter((pair) => Boolean(readings[`obs_match_${pair.id}`]?.trim())).length;
      if (filled < pairs.length) {
        onBlockedSubmit?.(
          `请先完成上方通道角色配对（已完成 ${filled}/${pairs.length} 项）；仿真结束后仍可继续点击配对或修改。`,
        );
        return;
      }
    }
    onSubmit();
  };
  const predictionLocked = Boolean(courseRunning || stepHasRunStarted || (samples?.length ?? 0) > 0);
  const step20ServerFeedback = useMemo(() => {
    if (step.seq !== 20 || reportRunIds === undefined) return null;
    const selectedRuns = structuredRuns.filter((run) => reportRunIds.includes(run.id));
    const evidence = {
      runs: selectedRuns,
      models,
      comparisons: comparisons.map((item) => ({ ...item, actualSampleCount: item.actual.length })),
      answers: readings,
    };
    if (validateReportEvidence) return validateReportEvidence(evidence);
    if (courseKey === 'destroyer') {
      return validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[19]!, {
        ...evidence,
        designKp: (model) => designStudentHeadingController(model).kp,
      });
    }
    return null;
  }, [step.seq, reportRunIds, courseKey, structuredRuns, models, comparisons, readings, validateReportEvidence]);

  return (
    <div className="w-full space-y-2.5">
      {step.seq === 20 ? (
        <Step20EvidenceWorkbench
          readings={readings}
          activeSection={step20Section}
          onSelectSection={setStep20Section}
          onInsertSnippet={(section, nextText) => onChange(section, nextText)}
          models={models}
          comparisons={comparisons}
          runs={runs}
          autoRouteSections
          reportRunIds={reportRunIds}
          serverEvidenceFeedback={step20ServerFeedback}
        />
      ) : null}
      {step.seq !== 20 && showInlinePrediction && step.predictionSpec && !hasPredictionField ? (
        <StepPredictionStage
          spec={step.predictionSpec}
          stepSeq={step.seq}
          stepTitle={step.title}
          readings={readings}
          samples={samples ?? []}
          runs={structuredRuns}
          locked={predictionLocked}
          shuffleSeed={shuffleSeed}
          studentModel={studentModel}
          onChange={onChange}
        />
      ) : null}
      {step.fields.map((field) => {
        if (step.seq !== 20 && field.key === 'prediction' && !showInlinePrediction) {
          return null;
        }
        if (step.seq !== 20 && field.key === 'prediction' && step.predictionSpec) {
          return (
            <StepPredictionStage
              key={field.key}
              spec={step.predictionSpec}
              stepSeq={step.seq}
              stepTitle={step.title}
              readings={readings}
              samples={samples ?? []}
              runs={structuredRuns}
              locked={predictionLocked}
              shuffleSeed={shuffleSeed}
              studentModel={studentModel}
              onChange={onChange}
            />
          );
        }
        if (step.seq !== 20 && field.key === 'observation' && step.observationSpec) {
          return (
            <StepObservationStage
              key={`${step.seq}-${field.key}`}
              spec={step.observationSpec}
              readings={readings}
              samples={samples ?? []}
              runs={structuredRuns}
              models={models}
              comparisons={comparisons}
              stepSeq={step.seq}
              referenceModel={studentModel}
              plannedRunId={plannedRunId}
              shuffleSeed={shuffleSeed}
              roundKey={roundKey}
              onChange={onChange}
              onChangeBatch={onChangeBatch}
              resolveRunSamples={resolveRunSamples}
              activePickSlot={activePickSlot}
              onChangeActivePickSlot={onChangeActivePickSlot}
            />
          );
        }
        if (step.seq !== 20 && field.key === 'interpretation' && step.interpretationSpec) {
          return (
            <StepInterpretationStage
              key={field.key}
              spec={step.interpretationSpec}
              value={readings.interpretation ?? ''}
              checksValue={readings.interpChecks ?? ''}
              onChange={onChange}
            />
          );
        }
        return (
          <label key={field.key} className="block space-y-1 text-xs text-platform-fg-secondary">
            <span className="flex items-baseline justify-between gap-2">
              <span>{field.label}</span>
              {field.unit ? <span className="font-mono text-[10px] text-platform-fg-muted">{field.unit}</span> : null}
            </span>
            {field.kind === 'text' ? (
              <textarea value={readings[field.key] ?? ''} onChange={(event) => onChange(field.key, event.target.value)} aria-label={field.label} rows={3} className="sim-hud-input" />
            ) : null}
            {field.kind === 'number' ? (
              <input value={readings[field.key] ?? ''} onChange={(event) => onChange(field.key, event.target.value)} aria-label={field.label} inputMode="decimal" className="sim-hud-input font-mono tabular-nums" />
            ) : null}
            {field.kind === 'choice' ? (
              <span className="flex flex-wrap gap-1">
                {field.choices?.map((choice) => (
                  <Button key={choice} type="button" size="sm" variant={readings[field.key] === choice ? 'default' : 'outline'} className={readings[field.key] === choice ? simulationUi.buttonPrimary : simulationUi.buttonOutline} onClick={() => onChange(field.key, choice)}>
                    {choice}
                  </Button>
                ))}
              </span>
            ) : null}
            {field.kind === 'sketch' ? (
              <SketchPad
                label={field.label}
                hint="画出奈奎斯特图、伯德图、根轨迹图或时域响应图。"
                value={readings.sketchImage}
                studentModel={studentModel}
                onChange={(dataUrl) => onChange('sketchImage', dataUrl)}
              />
            ) : null}
          </label>
        );
      })}
      {step.seq !== 20 && step.observationSpec && !hasObservationField ? (
        <StepObservationStage
          key={step.seq}
          spec={step.observationSpec}
          readings={readings}
          samples={samples ?? []}
          runs={structuredRuns}
          models={models}
          comparisons={comparisons}
          stepSeq={step.seq}
          referenceModel={studentModel}
          plannedRunId={plannedRunId}
          shuffleSeed={shuffleSeed}
          roundKey={roundKey}
          onChange={onChange}
          onChangeBatch={onChangeBatch}
          resolveRunSamples={resolveRunSamples}
          activePickSlot={activePickSlot}
          onChangeActivePickSlot={onChangeActivePickSlot}
        />
      ) : null}
      {step.seq !== 20 && step.interpretationSpec && !hasInterpretationField ? (
        <StepInterpretationStage
          spec={step.interpretationSpec}
          value={readings.interpretation ?? ''}
          checksValue={readings.interpChecks ?? ''}
          onChange={onChange}
        />
      ) : null}
      {step.sketchSpec ? (
        <SketchPad
          key={`step-sketch-${step.seq}-${step.sketchSpec.plotId}`}
          mode={step.sketchSpec.mode}
          defaultPlotId={step.sketchSpec.plotId}
          lockPlotId={step.sketchSpec.lockPlotId}
          label={step.sketchSpec.label}
          hint={step.sketchSpec.hint}
          coordinateOverride={step.sketchSpec.coordinateOverride}
          context={{
            mode: step.sketchSpec.mode,
            plotId: step.sketchSpec.plotId,
            stepSeq: step.seq,
            stepTitle: step.title,
            promptFocus: step.sketchSpec.promptFocus,
          }}
          value={readings.sketchImage}
          studentModel={studentModel}
          disabled={step.sketchSpec.mode === 'prediction' ? predictionLocked : false}
          actualSeries={step.sketchSpec.overlayExtractor?.(samples ?? [], structuredRuns)}
          onChange={(dataUrl) => onChange('sketchImage', dataUrl)}
          onRecognized={(verdict) => {
            onChange('sketchKind', verdict.sketchKind);
            onChange('sketchBlank', verdict.sketchBlank ? '1' : '0');
            onChange('sketchEvaluation', verdict.sketchEvaluation);
          }}
        />
      ) : null}
      {tourActive ? (
        <p
          className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200"
          data-tour-submit-locked="true"
        >
          只读高光工况导览模式下严禁正式提交或向实验空间回传成绩，请先退出导览。
        </p>
      ) : null}
      {windowBlockedReason ? (
        <p
          className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200"
          data-window-gate-notice
        >
          {windowBlockedReason}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {(() => {
          const blockedReason = tourActive
            ? '只读高光工况导览模式下严禁正式提交或向实验空间回传成绩，请先退出导览。'
            : windowBlockedReason ?? (busy ? '当前系统正在处理或尚未完成初态加载，请稍候后再提交。' : null);
          const submitButton = (
            <Button
              type="button"
              size="sm"
              disabled={submitDisabled}
              onClick={handleValidatedSubmit}
              data-vessel-submit
              className={cn(
                simulationUi.buttonPrimary,
                'h-9',
                submitDisabled && blockedReason && onBlockedSubmit ? 'w-full disabled:pointer-events-none' : 'col-span-2',
              )}
            >
              {tourActive ? '导览只读锁定' : busy ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>正在提交核验…</span>
                </>
              ) : step.seq === 20 ? (step20ServerFeedback ? '保存本次尝试' : '提交实验报告') : '提交本步'}
            </Button>
          );
          if (submitDisabled && blockedReason && onBlockedSubmit) {
            return (
              <div
                className="col-span-2 cursor-not-allowed"
                data-disabled-submit-wrapper
                onClick={() => onBlockedSubmit(blockedReason)}
              >
                {submitButton}
              </div>
            );
          }
          return submitButton;
        })()}
        {adminStepBypass && !tourActive && hasNextStep && onAdminNextStep ? (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onAdminNextStep} data-admin-next-step="true" className={cn(simulationUi.buttonOutline, 'col-span-2 h-8')}>
            下一步（管理员跳过）
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="outline" onClick={onAsk} className={cn(simulationUi.buttonOutline, showReport ? '' : 'col-span-2')}>问控灵这一步</Button>
        {showReport ? (
          <Button type="button" size="sm" variant="outline" disabled={!reportEnabled || tourActive} onClick={onReport} data-vessel-report className={simulationUi.buttonOutline}>查看实验报告</Button>
        ) : null}
        {showRetryUpload && onRetryUpload ? (
          <Button type="button" size="sm" variant="outline" disabled={busy || tourActive} onClick={onRetryUpload} data-vessel-retry-upload className={cn(simulationUi.buttonPrimary, 'col-span-2')}>重新回传实验空间</Button>
        ) : null}
        {showPartialUpload && onPartialUpload ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || tourActive}
            onClick={onPartialUpload}
            data-vessel-partial-upload
            className={cn(simulationUi.buttonOutline, 'col-span-2')}
          >
            {busy ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>正在回传进度…</span>
              </>
            ) : '提前回传当前进度（累计次数与时长）'}
          </Button>
        ) : null}
        {showRestart && onRestart ? (
          <Button type="button" size="sm" variant="outline" disabled={busy || tourActive} onClick={onRestart} data-vessel-restart className={cn(simulationUi.buttonOutline, 'col-span-2')}>开启新一轮实验</Button>
        ) : null}
      </div>
      {connectionStatus ? <p className="text-xs leading-5 text-platform-fg-secondary" data-ilab-connection-status>{connectionStatus}</p> : null}
      {message ? <p className="rounded-md border border-platform-action-primary/25 bg-platform-action-primary/10 px-2.5 py-2 text-xs leading-5 text-platform-fg-primary" data-vessel-message>{message}</p> : null}
    </div>
  );
}

export const VesselReportHistory = memo(function VesselReportHistory({
  signedIn,
  reports,
  onOpen,
  defaultExpanded = false,
}: {
  signedIn: boolean;
  reports: Array<{ id: string; score: number | null; maxScore: number; createdAt: string }>;
  onOpen: (id: string) => void;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  return (
    <details
      className="w-full min-w-0 rounded-lg border border-platform-fg-primary/10 bg-platform-canvas/40 px-2.5 py-2"
      data-vessel-report-history
      open={expanded}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer select-none items-center justify-between gap-2 text-xs font-semibold tracking-wide text-platform-fg-primary">
        <span>过往实验报告</span>
        <span className="font-mono text-[11px] font-normal text-platform-fg-secondary">
          {signedIn ? `${reports.length} 份` : '未登录'}
        </span>
      </summary>
      <div className="mt-2 space-y-2">
        {!signedIn ? <p className="text-xs text-platform-fg-secondary">登录后可以查看这个实验已经保存的报告和成绩。</p> : null}
        {signedIn && reports.length === 0 ? <p className="text-xs text-platform-fg-secondary">还没有保存过报告。完成最后一步后，报告会记在当前账号下。</p> : null}
        {signedIn ? (
          <ul className="space-y-1.5">
            {reports.map((report) => (
              <li key={report.id} className="sim-hud-tile flex items-center gap-2 px-2.5 py-2 text-xs text-platform-fg-secondary">
                <FileText className="h-3.5 w-3.5 shrink-0 text-platform-action-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{new Date(report.createdAt).toLocaleString('zh-CN', { hour12: false })}</span>
                <span className="sim-hud-value shrink-0">{report.score === null ? '待复核' : `成绩 ${report.score}/${report.maxScore}`}</span>
                <Button type="button" size="sm" variant="outline" className={cn(simulationUi.buttonOutline, 'h-7 px-2')} onClick={() => onOpen(report.id)}>查看</Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
});

export function VesselExperimentDocks<Settings extends object>({
  experiment,
  session,
  status,
  controls,
  assessment,
  hasExternalOnboardingTour = false,
  simTimeS,
  simDurationS,
}: {
  experiment: VesselExperiment;
  session: VesselExperimentController<Settings>;
  status?: ReactNode;
  controls: ReactNode;
  assessment?: ReactNode;
  hasExternalOnboardingTour?: boolean;
  simTimeS?: number;
  simDurationS?: number;
}) {
  const [telemetryOpen, setTelemetryOpen] = useState(false);
  const [activePickSlot, setActivePickSlot] = useState<string | null>(null);
  const observation = session.step.observationSpec;
  const pickSeriesId = observation?.metrics?.find((metric) => `obs_metric_${metric.key}` === activePickSlot)?.seriesId
    ?? observation?.slots?.flatMap((slot) => slot.metrics.map((metric) => ({
      key: `obs_slot_${slot.id}_${metric.key}`, seriesId: metric.seriesId,
    }))).find((target) => target.key === activePickSlot)?.seriesId;
  const [localOnboardingOpen, setLocalOnboardingOpen] = useState(false);
  const annotations = useOptionalTeachingAnnotations();
  const prevReplaySignalRef = useRef(annotations?.replayOnboardingSignal ?? 0);
  useEffect(() => {
    const signal = annotations?.replayOnboardingSignal ?? 0;
    if (signal !== prevReplaySignalRef.current) {
      prevReplaySignalRef.current = signal;
      if (!hasExternalOnboardingTour) {
        setLocalOnboardingOpen(true);
      }
    }
  }, [annotations?.replayOnboardingSignal, hasExternalOnboardingTour]);
  useEffect(() => {
    setActivePickSlot(null);
  }, [session.step.seq]);

  const hintCourseKey: VesselCourseKey = useMemo(() => {
    const slug = experiment.route.split('/').at(-1) ?? 'cruise';
    return (['destroyer', 'lng', 'container', 'cruise', 'drilling', 'icebreaker', 'dredger'].includes(slug)
      ? slug
      : 'cruise') as VesselCourseKey;
  }, [experiment.route]);

  const stepHintSummary = useMemo(
    () =>
      buildStepTaskHintSummary({
        courseKey: hintCourseKey,
        seq: session.step.seq,
        total: experiment.steps.length,
        title: session.step.title,
        goal: session.step.goal,
        actionSteps: session.step.actionSteps,
        watch: session.step.watch,
        suggestion: session.step.suggestion,
      }),
    [
      hintCourseKey,
      session.step.seq,
      experiment.steps.length,
      session.step.title,
      session.step.goal,
      session.step.actionSteps,
      session.step.watch,
      session.step.suggestion,
    ],
  );
  usePublishSimulationStepHint(stepHintSummary);

  const last = session.shownSamples[session.shownSamples.length - 1];
  const tourActive = Boolean(session.tour?.active);
  const effectiveModels = useMemo(() =>
    tourActive && session.tour?.node ? session.tour.node.models : (session.course?.models ?? []),
  [tourActive, session.tour?.node, session.course?.models]);
  const effectiveComparisons = useMemo(() =>
    tourActive && session.tour?.node ? session.tour.node.comparisons : (session.course?.comparisons ?? []),
  [tourActive, session.tour?.node, session.course?.comparisons]);
  const effectiveCourseRuns: VesselRunSummary[] = useMemo(
    () =>
      tourActive && session.tour?.node
        ? session.tour.node.runs.map(asVesselRunSummary)
        : (session.course?.runs ?? []),
    [tourActive, session.tour?.node, session.course?.runs],
  );
  const resolvedCourseKey = resolveVesselCourseKey(experiment.key.replace(/-course$/, '') as VesselCourseKey);
  const latestModel = useMemo(
    () => resolveStepReferenceModel(resolvedCourseKey, session.step.seq, effectiveModels, session.course?.designModelId),
    [resolvedCourseKey, session.step.seq, effectiveModels, session.course?.designModelId],
  );
  const stepRunIds = useMemo(
    () => new Set(effectiveCourseRuns.filter((run) => run.stepSequence === session.step.seq).map((run) => run.id)),
    [effectiveCourseRuns, session.step.seq],
  );
  const latestComparison = useMemo(
    () => effectiveComparisons.filter((comparison) => stepRunIds.has(comparison.runId)).at(-1) ?? null,
    [effectiveComparisons, stepRunIds],
  );
  const traceSamplesFn = session.course?.traceSamples;
  const resolveRunSamples = useCallback(async (runId: string): Promise<VesselSample[]> => {
    if (!traceSamplesFn) return [];
    const run = await readRunEvidence(runId);
    return run?.trace?.length ? traceSamplesFn(run.trace) : [];
  }, [traceSamplesFn]);
  const latestDiagnostics = useMemo(() => {
    if (!latestComparison || latestComparison.actual.length === 0 || latestComparison.predicted.length === 0) {
      return null;
    }
    return computeResidualDiagnostics({
      actual: latestComparison.actual,
      predicted: latestComparison.predicted,
      timeS: latestComparison.timeS,
      outputChannel: latestComparison.outputChannel,
      outputUnit: latestComparison.outputUnit,
      minimumFitPercent: latestComparison.outputChannel === 'EstimatedRoll' ? 70 : undefined,
    });
  }, [latestComparison]);

  const predictionTarget =
    session.step.seq <= 18 ? parsePredictionTargetNumber(session.readings.predictionTarget) : null;

  const stepHasRunStarted = Boolean(session.course?.hasStarted || (session.shownSamples?.length ?? 0) > 0);
  const predictionLocked = Boolean(session.course?.running || stepHasRunStarted);

  const pickSampleCtxRef = useRef({
    step: session.step,
    readings: session.readings,
    activePickSlot,
    setReading: session.setReading,
  });
  pickSampleCtxRef.current = {
    step: session.step,
    readings: session.readings,
    activePickSlot,
    setReading: session.setReading,
  };

  const handlePickSample = useCallback((
    snippet: string,
    detail?: { seriesId: string; timeS: number; value: number; formattedValue: string },
  ) => {
    const { step, readings, activePickSlot: slotKey, setReading } = pickSampleCtxRef.current;
    const obsSpec = step.observationSpec;
    if (obsSpec && (obsSpec.kind === 'structured_metrics' || obsSpec.kind === 'multi_run_slots')) {
      const targetKey = resolveActiveObservationSlotKey(
        obsSpec,
        slotKey,
        detail?.seriesId,
        readings,
      );
      if (targetKey) {
        const nextVal = detail ? detail.formattedValue : snippet;
        setActivePickSlot(null);
        const nextReadings: VesselReadings = { ...readings, [targetKey]: nextVal };
        setReading(targetKey, nextVal);
        setReading('observation', synthesizeObservationSummary(obsSpec, nextReadings));
        return;
      }
    }
    if (obsSpec && (obsSpec.kind === 'channel_match' || obsSpec.kind === 'artifact_binding')) {
      const prevNote = readings.obs_note?.trim() ?? '';
      const nextNote = prevNote ? `${prevNote}\n${snippet}` : snippet;
      const nextReadings: VesselReadings = { ...readings, obs_note: nextNote };
      setReading('obs_note', nextNote);
      setReading('observation', synthesizeObservationSummary(obsSpec, nextReadings));
      return;
    }
    const obsField =
      step.fields.find((field) => field.key === 'observation') ??
      step.fields.find((field) => field.kind === 'text') ??
      step.fields[0];
    if (!obsField) return;
    const prev = readings[obsField.key]?.trim() ?? '';
    setReading(obsField.key, prev ? `${prev}\n${snippet}` : snippet);
  }, []);

  const notifyFeedbackRef = useRef(session.notifyFeedback);
  notifyFeedbackRef.current = session.notifyFeedback;
  const handleLockedStepOpen = useCallback((lockedStep: VesselStep, frontierStep: VesselStep | undefined) => {
    notifyFeedbackRef.current?.(
      `第 ${lockedStep.seq} 步「${lockedStep.title}」尚未解锁：请先完成并提交第 ${frontierStep?.seq ?? 1} 步「${frontierStep?.title ?? ''}」。`,
      'warning',
    );
  }, []);

  const openStoredReportRef = useRef(session.openStoredReport);
  openStoredReportRef.current = session.openStoredReport;
  const handleOpenPastReport = useCallback((id: string) => {
    void openStoredReportRef.current(id);
  }, []);

  const statusReadoutRows = useMemo(
    () =>
      experiment.series.map((series) => ({
        label: series.label,
        readout: series.id,
        value: Number.isFinite(vesselValue(last, series.id))
          ? vesselValue(last, series.id).toFixed(series.digits ?? 1)
          : '—',
      })),
    [experiment.series, last],
  );

  const chunkCount = session.auditTelemetry?.persistedChunkCount ?? 0;
  const currentRunId = session.course?.plannedRunId;
  const liveControlCount = session.course?.ready && session.course.hasStarted
    ? session.course.read()?.controllerTicks ?? 0 : 0;
  const activeStoredRun = session.course?.runs.find((run) => run.id === currentRunId);
  const controlSampleCount = session.course && !tourActive
    ? session.course.runs.reduce((total, run) => total + (run.id === currentRunId
      ? Math.max(run.sampleCount, liveControlCount) : run.sampleCount), 0) + (activeStoredRun ? 0 : liveControlCount)
    : undefined;

  const resolvedTimeS = typeof simTimeS === 'number' ? simTimeS : (session.course?.read()?.timeS ?? last?.time ?? 0);
  const resolvedDurationS =
    typeof simDurationS === 'number'
      ? simDurationS
      : session.step.seq === experiment.steps.length && !session.course?.durationS
        ? undefined
        : (session.course?.durationS ?? session.step.duration);
  const resolvedCompleted = Boolean(
    session.course?.completed ||
      (typeof resolvedDurationS === 'number' && resolvedDurationS > 0 && resolvedTimeS >= resolvedDurationS - 0.05),
  );

  return (
    <>
      <SimulationActionAlert
        message={session.alertMessage ?? ''}
        tone={session.feedbackTone ?? 'info'}
        triggerSeq={session.feedbackSeq ?? 0}
      />
      <SimulationMissionTracker
        seq={session.activeSeq}
        total={experiment.steps.length}
        title={session.step.title}
        doneSeqs={session.doneSeqs}
        earnedPoints={session.earnedPoints}
        scoreLabel={session.scoreLabel}
        maxPoints={session.maxPoints}
        simTimeS={resolvedTimeS}
        simDurationS={resolvedDurationS}
        simRunning={Boolean(session.course?.running)}
        simCompleted={resolvedCompleted}
        actions={
          <>
            <HighlightTourToggleButton
              active={tourActive}
              onToggle={() => {
                if (tourActive) {
                  session.tour?.exit();
                } else {
                  session.tour?.enter();
                }
              }}
            />
            <IlabTelemetryToggleButton
              open={telemetryOpen}
              onToggle={() => {
                if (!telemetryOpen && !tourActive) {
                  void session.refreshAuditTelemetry();
                }
                setTelemetryOpen((open) => !open);
              }}
              aiCallCount={session.auditTelemetry?.aiData.ai_call_count ?? 0}
              chunkCount={chunkCount}
            />
          </>
        }
        banner={
          tourActive && session.tour?.node ? (
            <HighlightTourBanner
              activeNode={session.tour.node}
              currentVesselId={experiment.route.split('/').at(-1) ?? experiment.vesselId}
              onSelectNode={(node) => session.tour?.enter(node.id)}
              onExit={() => session.tour?.exit()}
            />
          ) : null
        }
        drawer={
          telemetryOpen ? (
            <IlabTelemetryDrawer
              auditTelemetry={session.auditTelemetry}
              originId={session.originId}
              doneSeqs={new Set(session.doneSeqs)}
              samples={session.shownSamples}
              controlSampleCount={controlSampleCount}
              models={effectiveModels}
              tourActive={tourActive}
              onRefresh={!tourActive ? () => { void session.refreshAuditTelemetry(); } : undefined}
            />
          ) : null
        }
      />
      <SimulationDock
        side="left"
        title="实验状态"
        fitContent
        defaultTab="status"
        tabs={[
          {
            id: 'steps',
            label: '实验步骤',
            content: (
              <VesselStepList
                experiment={experiment}
                activeSeq={session.activeSeq}
                viewSeq={session.viewSeq}
                doneSeqs={session.doneSeqs}
                adminStepBypass={session.adminStepBypass}
                recovering={Boolean(session.course?.recovering)}
                onOpen={session.openStep}
                onLockedOpen={handleLockedStepOpen}
              />
            ),
          },
          {
            id: 'status',
            label: '状态',
            content: (
              <div className="w-full min-w-0 space-y-4">
                <ThreeLayerTopology
                  truthActive={Boolean(session.course?.running || session.shownSamples.length > 0)}
                  observerActive={session.shownSamples.length > 0}
                  studentModelLabel={latestModel?.label ?? null}
                  studentModelActive={Boolean(latestModel)}
                  diagnostics={latestDiagnostics}
                />
                {status ? <div className="sim-hud-tile p-2.5">{status}</div> : null}
                <div className="space-y-2">
                  <p className={simulationUi.sectionTitle}>关键读数</p>
                  <VesselStatusReadouts rows={statusReadoutRows} />
                </div>
                <VesselCurve
                  experiment={experiment}
                  requestedPickSeriesId={pickSeriesId}
                  samples={session.shownSamples}
                  visible={session.seriesVisible}
                  onToggle={session.toggleSeries}
                  stepSeq={session.step.seq}
                  stepTitle={session.step.title}
                  predictionTarget={predictionTarget}
                  predictionTargetUnit={session.step.predictionSpec?.unit ?? null}
                  predictionTargetChartable={session.step.predictionSpec?.targetChartable !== false}
                  comparison={latestComparison}
                  onPickSample={handlePickSample}
                  onResetVisible={session.resetSeriesVisible}
                  live={Boolean(session.course?.running)}
                />
              </div>
            ),
          },
        ]}
      />
      <SimulationDock
        side="right"
        title="控制与探究"
        fitContent
        tabs={[
          {
            id: 'control',
            label: '控制',
            content: (
              <ExperimentStepAreas
                seq={session.step.seq}
                title={session.step.title}
                goal={session.step.goal}
                actionSteps={session.step.actionSteps}
                watch={session.step.watch}
                conditionText={session.step.conditionText}
                hint={session.step.suggestion}
                headerAction={session.step.seq === 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-step1-replay-onboarding="true"
                    className={cn(simulationUi.buttonOutline, 'h-7 px-2 text-[11px]')}
                    onClick={() => {
                      if (annotations?.triggerReplayOnboarding) {
                        annotations.triggerReplayOnboarding();
                      } else {
                        setLocalOnboardingOpen(true);
                      }
                    }}
                  >
                    <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                    重放引导
                  </Button>
                ) : undefined}
                actionNotice={
                  session.alertMessage && (session.feedbackTone === 'danger' || session.feedbackTone === 'warning') ? (
                    <SimNotice tone={session.feedbackTone} data-step-action-notice>
                      {session.alertMessage}
                    </SimNotice>
                  ) : session.course?.recovering ? (
                    <SimNotice tone="accent" data-course-recovering-notice>
                      正在同步云端实验进度与证据，请稍候…
                    </SimNotice>
                  ) : undefined
                }
                prediction={session.step.predictionSpec ? (
                  <StepPredictionStage
                    key={`pred-stage-${session.originId ?? ''}-${session.step.seq}`}
                    spec={session.step.predictionSpec}
                    stepSeq={session.step.seq}
                    stepTitle={session.step.title}
                    vesselTitle={experiment.title}
                    readings={session.readings}
                    samples={session.shownSamples}
                    runs={effectiveCourseRuns}
                    locked={predictionLocked}
                    originId={session.originId}
                    shuffleSeed={session.course?.scopeKey || session.originId || experiment.key}
                    studentModel={latestModel}
                    onChange={session.setReading}
                    onChangeBatch={session.setReadingBatch}
                  />
                ) : undefined}
                controls={controls}
                submission={(
                  <div className="min-w-0">
                    <VesselStepForm
                      step={session.step}
                      readings={session.readings}
                      message={session.message}
                      connectionStatus={session.connectionStatus}
                      busy={session.busy || Boolean(!tourActive && session.course && !session.course.ready)}
                      reportEnabled={session.reportEnabled}
                      showReport={session.step.seq === experiment.steps.length}
                      courseKey={resolvedCourseKey}
                      reportRunIds={session.course?.reportRunIds}
                      validateReportEvidence={session.course?.validateReportEvidence}
                      shuffleSeed={session.course?.scopeKey || session.originId || experiment.key}
                      roundKey={session.course?.roundKey ?? null}
                      showRestart={session.sessionCompleted || Boolean(session.course && session.reportEnabled)}
                      showRetryUpload={session.uploadFailed}
                      showPartialUpload={Boolean(session.canPartialIlabUpload)}
                      studentModel={latestModel}
                      plannedRunId={session.course?.plannedRunId}
                      models={effectiveModels}
                      comparisons={effectiveComparisons}
                      runs={effectiveCourseRuns}
                      samples={session.shownSamples}
                      courseRunning={Boolean(session.course?.running)}
                      courseCompleted={resolvedCompleted}
                      stepHasRunStarted={stepHasRunStarted}
                      showInlinePrediction={!session.step.predictionSpec}
                      stepDone={session.doneSeqs.includes(session.step.seq)}
                      tourActive={tourActive}
                      adminStepBypass={session.adminStepBypass}
                      hasNextStep={session.step.seq < experiment.steps.length}
                      onAdminNextStep={session.adminSkipToNextStep}
                      activePickSlot={activePickSlot}
                      onChangeActivePickSlot={setActivePickSlot}
                      onBlockedSubmit={(reason) => session.notifyFeedback?.(reason, 'warning')}
                      onChange={session.setReading}
                      onChangeBatch={session.setReadingBatch}
                      resolveRunSamples={resolveRunSamples}
                      onSubmit={() => { void session.submitStep(); }}
                      onReport={session.openReport}
                      onAsk={session.ask}
                      onRestart={() => { void session.restartIlabSession(); }}
                      onRetryUpload={() => { void session.retryIlabUpload(); }}
                      onPartialUpload={() => { void session.uploadPartialIlabProgress(); }}
                    />
                    {session.course && !tourActive ? <div className="mt-2 space-y-1">
                      {session.course.canSaveToPlatform ? (
                        <Button type="button" size="sm" variant="outline" className={simulationUi.buttonOutline}
                          disabled={session.busy || !session.course.ready}
                          onClick={() => { void session.course?.upload(); }}>
                          {session.busy ? (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              <span>保存同步中…</span>
                            </>
                          ) : '保存到平台'}
                        </Button>
                      ) : null}
                      <p className="text-xs text-platform-fg-secondary">
                        {session.canPartialIlabUpload
                          ? '保存后可换设备继续，并自动同步当前阶段进度与时长至实验空间。'
                          : '普通操作保存在本机。保存到平台后可换设备继续。'}
                      </p>
                    </div> : null}
                  </div>
                )}
              />
            ),
          },
          {
            id: 'evaluate',
            label: '评估',
            content: (
              <div className="w-full min-w-0 space-y-4">
                <VesselReportHistory
                  signedIn={session.signedIn}
                  reports={session.pastReports ?? []}
                  onOpen={handleOpenPastReport}
                  defaultExpanded={session.step.seq === experiment.steps.length}
                />
                {assessment}
              </div>
            ),
          },
        ]}
      />
      {!hasExternalOnboardingTour ? (
        <SimulationOnboardingTour open={localOnboardingOpen} onClose={() => setLocalOnboardingOpen(false)} />
      ) : null}
    </>
  );
}
