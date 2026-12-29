'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import { Compass, FileText, Loader2, Radio, Target } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import type { VesselTracePoint } from '@/features/simulations/run-evidence';
import { cn } from '@/lib/utils';
import { simulationScenePalette } from '../components/simulation-theme';
import { formatAxisTick, simulationUi, useSimulationChartTheme } from '../components/simulation-ui';
import {
  DESTROYER_CURVE_SERIES,
  DESTROYER_EXPERIMENT_STEPS,
  DESTROYER_EXPERIMENT_TITLE,
  destroyerFrontierSeq,
  type DestroyerExperimentStep,
  type DestroyerReadings,
  type DestroyerSample,
  type DestroyerSeriesId,
} from './destroyer-experiment';
import {
  SimChip,
  SimPanelSection,
  SimPanelStack,
  SimReadout,
  SimReadoutGrid,
  SimStatusStrip,
} from '../components/simulation-panels';
import { DESTROYER_COURSE_STEPS } from '../experiments/destroyer-course';
import { validateDestroyerCourseEvidence } from '../experiments/destroyer-evidence';
import { Step20EvidenceWorkbench, type VesselReportSectionKey } from '../experiments/step20-evidence-workbench';
import { designStudentHeadingController, type FrozenVesselStudentModel, type VesselModelComparison } from '../experiments/student-analysis';
import { SketchPad } from './sketch-pad';
import type { VesselSample } from './vessel-experiment';
import { StepNode } from './vessel-experiment-panels';
import { StepInterpretationStage, StepObservationStage } from './vessel-step-structured-fields';
import {
  ACTUAL_DATASET_DRAW_ORDER,
  PREDICTION_TARGET_DRAW_ORDER,
  groupSeriesByUnit,
  isVerticalCurveUnit,
  normalizeUnitKey,
  type GroupedSeriesBucket,
} from './curve-series-grouping';

Chart.register(...registerables);

const SERIES_COLOR: Record<DestroyerSeriesId, string> = {
  desiredHeading: simulationScenePalette.danger,
  actualHeading: simulationScenePalette.success,
  yawRate: simulationScenePalette.headingPrimary,
  rudder: simulationScenePalette.dredgerPrimary,
  manualRudder: simulationScenePalette.cruisePrimary,
  speed: simulationScenePalette.icebreakerPrimary,
  crossTrackError: simulationScenePalette.warning,
};

export const DestroyerStepList = memo(function DestroyerStepList({
  activeSeq,
  viewSeq,
  doneSeqs,
  onOpen,
  onLockedOpen,
  steps = DESTROYER_EXPERIMENT_STEPS,
  adminStepBypass = false,
}: {
  activeSeq: number;
  viewSeq: number;
  doneSeqs: number[];
  onOpen: (seq: number) => void;
  onLockedOpen?: (step: DestroyerExperimentStep, frontierStep: DestroyerExperimentStep | undefined) => void;
  steps?: readonly DestroyerExperimentStep[];
  adminStepBypass?: boolean;
}) {
  const frontier = destroyerFrontierSeq(doneSeqs);
  const frontierStep = steps.find((item) => item.seq === frontier);
  const progress = Math.round((doneSeqs.length / steps.length) * 100);
  return (
    <div className="w-full space-y-3" data-destroyer-step-nav>
      <div className="sim-hud-tile p-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-platform-fg-secondary">任务进度</span>
          <span className="sim-hud-value font-semibold">{doneSeqs.length}/{steps.length}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-platform-fg-primary/10">
          <div className="h-full rounded-full bg-platform-action-primary shadow-[0_0_10px_hsl(var(--platform-action-primary))] transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-[11px] leading-4 text-platform-fg-muted">
          当前进行第 {activeSeq} 步。
          {adminStepBypass
            ? '本地管理员审核模式：可直接点击任意步骤或免填跳下一步。'
            : `${steps[0]?.courseDefinition
              ? '已记录的步骤可以重做，各次运行和提交均会保留，成绩等待教师复核。'
              : '已完成的步骤可以回去重做，只保留更好的成绩。'}还没完成的后续步骤不能打开。`}
        </p>
      </div>
      <ol className="relative space-y-1.5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-platform-fg-primary/10">
        {steps.map((step) => {
          const done = doneSeqs.includes(step.seq);
          const locked = !adminStepBypass && step.seq > frontier;
          const viewing = step.seq === viewSeq;
          const buttonEl = (
            <button
              type="button"
              disabled={locked}
              onClick={() => onOpen(step.seq)}
              data-destroyer-step={step.seq}
              data-destroyer-step-state={done ? 'done' : locked ? 'locked' : 'current'}
              className={cn(
                'flex w-full items-start gap-2.5 rounded-lg border px-2 py-2 text-left text-xs transition',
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

export function DestroyerStatusPanel({
  heading,
  yawRate,
  rudder,
  manualRudder,
  speed,
  currentError,
  avgError,
  time,
  running,
  mode,
  samples,
  visible,
  onToggle,
  courseMeasurements,
  predictionTarget = null,
  predictionTargetUnit,
  predictionTargetChartable = true,
  onResetVisible,
}: {
  heading: number;
  yawRate: number;
  rudder: number;
  manualRudder: number;
  speed: number;
  currentError: number;
  avgError: number;
  time: number;
  running: boolean;
  mode: string;
  samples: DestroyerSample[];
  visible: Record<DestroyerSeriesId, boolean>;
  onToggle: (id: DestroyerSeriesId) => void;
  courseMeasurements?: VesselTracePoint['measurements'];
  predictionTarget?: number | null;
  predictionTargetUnit?: string | null;
  predictionTargetChartable?: boolean;
  onResetVisible?: () => void;
}) {
  const readout = (name: string) => ({ 'data-destroyer-readout': name });
  const value = (signal: string, fallback: number, digits: number) => {
    const measurement = courseMeasurements?.[signal];
    const selected = courseMeasurements ? measurement?.quality === 'Good' ? measurement.value : null : fallback;
    return typeof selected === 'number' && Number.isFinite(selected) ? selected.toFixed(digits) : '—';
  };
  return (
    <SimPanelStack>
      <SimStatusStrip
        state={running ? 'running' : time > 0 ? 'paused' : 'idle'}
        time={<span {...readout('time')}>{`${time.toFixed(1)} s`}</span>}
      >
        <SimChip tone="accent" className="font-mono uppercase">{mode}</SimChip>
      </SimStatusStrip>
      <SimPanelSection title="导航状态" icon={Compass} aside={courseMeasurements ? <SimChip tone="accent">仪器量测</SimChip> : undefined}>
        <SimReadoutGrid>
          <SimReadout label="航向" value={value('Heading',heading,1)} unit="°" size="lg" valueProps={readout('heading')} />
          <SimReadout label="转艏速率" value={value('YawRate',yawRate,2)} unit="°/s" size="lg" valueProps={readout('yaw')} />
          <SimReadout label="舵角" value={value('SurfaceEncoder0',rudder,1)} unit="°" valueProps={readout('rudder')} />
          <SimReadout label="手操舵角" value={manualRudder.toFixed(1)} unit="°" valueProps={readout('manual-rudder')} />
          <SimReadout label="航速" value={value('SpeedLog',speed,1)} unit="m/s" span valueProps={readout('speed')} />
        </SimReadoutGrid>
      </SimPanelSection>
      <SimPanelSection title={courseMeasurements ? '估计航迹误差' : '航迹误差'} icon={Target}>
        <SimReadoutGrid>
          <SimReadout label="当前误差" value={currentError.toFixed(1)} unit="m" />
          <SimReadout label="平均误差" value={avgError.toFixed(1)} unit="m" />
        </SimReadoutGrid>
      </SimPanelSection>
      <DestroyerCurve
        samples={samples}
        visible={visible}
        onToggle={onToggle}
        predictionTarget={predictionTarget}
        predictionTargetUnit={predictionTargetUnit}
        predictionTargetChartable={predictionTargetChartable}
        onResetVisible={onResetVisible}
      />
    </SimPanelStack>
  );
}

type DestroyerSeriesItem = (typeof DESTROYER_CURVE_SERIES)[number];

type DestroyerChartDataset = {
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

const DestroyerUnitGroupChart = memo(function DestroyerUnitGroupChart({
  group,
  samples,
  chartTheme,
  predictionTarget,
}: {
  group: GroupedSeriesBucket<DestroyerSeriesItem>;
  samples: DestroyerSample[];
  chartTheme: ReturnType<typeof useSimulationChartTheme>;
  predictionTarget: number | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const chartStateRef = useRef<{
    seriesKey: string;
    targetValue: number | null;
    count: number;
    firstSample: DestroyerSample | null;
    lastAppendedSample: DestroyerSample | null;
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
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { maxTicksLimit: 6, font: { size: 10 } }, grid: {}, border: { display: false } },
          y: { ticks: { maxTicksLimit: 5, font: { size: 10 }, callback: (value) => formatAxisTick(Number(value)) }, grid: {}, border: { display: false } },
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
          const val = sample[group.series[s]!.id];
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
      const datasets: DestroyerChartDataset[] = group.series.map((series) => ({
        label: series.label,
        data: hasSamples ? new Array<number>(samples.length) : [],
        borderColor: SERIES_COLOR[series.id],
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
            const val = sample[group.series[s]!.id];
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
  }, [chartTheme, group.series, group.unitLabel, predictionTarget, samples]);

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

export const DestroyerCurve = memo(function DestroyerCurve({
  samples,
  visible,
  onToggle,
  predictionTarget = null,
  predictionTargetUnit,
  predictionTargetChartable = true,
  onResetVisible,
}: {
  samples: DestroyerSample[];
  visible: Record<DestroyerSeriesId, boolean>;
  onToggle: (id: DestroyerSeriesId) => void;
  predictionTarget?: number | null;
  predictionTargetUnit?: string | null;
  predictionTargetChartable?: boolean;
  onResetVisible?: () => void;
}) {
  const chartTheme = useSimulationChartTheme();

  const last = samples[samples.length - 1];
  const { headingMin, headingMax } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < samples.length; i += 1) {
      const h = samples[i]!.actualHeading;
      if (Number.isFinite(h)) {
        if (h < min) min = h;
        if (h > max) max = h;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max)
      ? { headingMin: min, headingMax: max }
      : { headingMin: null as number | null, headingMax: null as number | null };
  }, [samples]);

  const unitGroups = useMemo(() => groupSeriesByUnit(DESTROYER_CURVE_SERIES), []);
  const activeUnitGroups = useMemo(
    () =>
      unitGroups
        .map((group) => ({
          ...group,
          series: group.series.filter((item) => Boolean(visible[item.id])),
        }))
        .filter((group) => group.series.length > 0),
    [unitGroups, visible],
  );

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
      <div className="flex flex-wrap gap-1.5" data-destroyer-series>
        {DESTROYER_CURVE_SERIES.map((series) => {
          const on = visible[series.id];
          const color = SERIES_COLOR[series.id];
          return (
            <label
              key={series.id}
              className={cn(
                'flex cursor-pointer items-center gap-1.5 rounded-md border px-1.5 py-1 text-[11px] transition',
                on ? 'border-platform-fg-primary/15 bg-platform-fg-primary/5 text-platform-fg-primary' : 'border-transparent text-platform-fg-muted',
              )}
            >
              <input
                type="checkbox"
                className="h-3 w-3"
                checked={on}
                onChange={() => onToggle(series.id)}
                aria-label={series.label}
              />
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color, boxShadow: on ? `0 0 6px ${color}` : undefined }} />
              <span>{series.label}</span>
              <span className="font-mono tabular-nums text-platform-fg-secondary" data-destroyer-series-value={series.id}>
                {formatSeriesValue(last, series.id)}
              </span>
            </label>
          );
        })}
      </div>
      {headingMin !== null && headingMax !== null ? (
        <p className="text-[11px] text-platform-fg-secondary" data-destroyer-heading-range>
          实际航向范围 <span className="sim-hud-value">{headingMin.toFixed(1)}° ~ {headingMax.toFixed(1)}°</span>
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
            <DestroyerUnitGroupChart
              key={group.unitKey}
              group={group}
              samples={samples}
              chartTheme={chartTheme}
              predictionTarget={targetCanPlot && targetGroupKey === group.unitKey ? predictionTarget : null}
            />
          ))}
        </div>
      )}
    </div>
  );
});

function formatSeriesValue(sample: DestroyerSample | undefined, id: DestroyerSeriesId): string {
  if (!sample || !Number.isFinite(sample[id])) return '—';
  const digits = id === 'yawRate' ? 2 : 1;
  return sample[id].toFixed(digits);
}

export function DestroyerStepForm({
  step,
  readings,
  message,
  busy,
  reportEnabled,
  showRestart = false,
  connectionStatus = '',
  studentModel = null,
  models = [],
  comparisons = [],
  runs = [],
  samples = [],
  originId,
  shuffleSeed,
  adminStepBypass = false,
  hasNextStep = false,
  onAdminNextStep,
  reportRunIds,
  onChange,
  onChangeBatch,
  resolveRunSamples,
  onSubmit,
  onReport,
  onAsk,
  onRestart,
}: {
  step: DestroyerExperimentStep;
  readings: DestroyerReadings;
  message: string;
  busy: boolean;
  reportEnabled: boolean;
  showRestart?: boolean;
  connectionStatus?: string;
  studentModel?: FrozenVesselStudentModel | null;
  models?: FrozenVesselStudentModel[];
  comparisons?: VesselModelComparison[];
  runs?: VesselRunSummary[];
  samples?: VesselSample[];
  originId?: string;
  shuffleSeed?: string;
  adminStepBypass?: boolean;
  hasNextStep?: boolean;
  onAdminNextStep?: () => void;
  reportRunIds?: string[];
  onChange: (key: string, value: string) => void;
  onChangeBatch?: (patch: Record<string, string>) => void;
  resolveRunSamples?: (runId: string) => Promise<VesselSample[]>;
  onSubmit: () => void;
  onReport: () => void;
  onAsk: () => void;
  onRestart?: () => void;
}) {
  const [step20Section, setStep20Section] = useState<VesselReportSectionKey>('problem');
  const isCourse = Boolean(step.courseDefinition);
  const showReport = isCourse ? step.seq === 20 : step.scene === 'review';
  const step20ServerFeedback = useMemo(() => {
    if (!isCourse || step.seq !== 20 || reportRunIds === undefined) return null;
    const selectedRuns = runs.filter((run) => reportRunIds.includes(run.id));
    return validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[19]!, {
      runs: selectedRuns,
      models,
      comparisons: comparisons.map((item) => ({ ...item, actualSampleCount: item.actual.length })),
      answers: readings,
      designKp: (model) => designStudentHeadingController(model).kp,
    });
  }, [isCourse, step.seq, reportRunIds, runs, models, comparisons, readings]);
  return (
    <div className="space-y-2.5">
      {isCourse && step.seq === 20 ? <>
        {step.observationSpec?.prompt ? <p className="text-xs leading-5 text-platform-fg-secondary">{step.observationSpec.prompt}</p> : null}
        <Step20EvidenceWorkbench readings={readings} activeSection={step20Section} onSelectSection={setStep20Section}
          onInsertSnippet={(section, nextText) => onChange(section, nextText)} models={models} comparisons={comparisons} runs={runs}
          autoRouteSections reportRunIds={reportRunIds} serverEvidenceFeedback={step20ServerFeedback} />
      </> : null}
      {step.fields.filter((field) => field.stage !== 'prediction').map((field) => {
        if (isCourse && step.seq !== 20 && field.key === 'observation' && step.observationSpec) {
          return <StepObservationStage key={field.key} spec={step.observationSpec} readings={readings} samples={samples} runs={runs} models={models} referenceModel={studentModel} comparisons={comparisons} stepSeq={step.seq} shuffleSeed={shuffleSeed || originId || 'destroyer-course'} onChange={onChange} onChangeBatch={onChangeBatch} resolveRunSamples={resolveRunSamples} />;
        }
        if (isCourse && step.seq !== 20 && field.key === 'interpretation' && step.interpretationSpec) {
          return <StepInterpretationStage key={field.key} spec={step.interpretationSpec} value={readings.interpretation ?? ''} checksValue={readings.interpChecks ?? ''} onChange={onChange} />;
        }
        if (isCourse && field.kind === 'sketch' && step.sketchSpec) {
          const sketch = step.sketchSpec;
          return <div key={field.key} className="space-y-1 text-xs text-platform-fg-secondary">
            <SketchPad key={`step-sketch-${step.seq}-${sketch.plotId}`} mode={sketch.mode} defaultPlotId={sketch.plotId} lockPlotId={sketch.lockPlotId}
              label={sketch.label} hint={sketch.hint} coordinateOverride={sketch.coordinateOverride}
              context={{ mode: sketch.mode, plotId: sketch.plotId, stepSeq: step.seq, stepTitle: step.title, vesselTitle: DESTROYER_EXPERIMENT_TITLE, promptFocus: sketch.promptFocus, originId }}
              value={readings.sketchImage ?? ''} studentModel={studentModel} actualSeries={sketch.overlayExtractor?.(samples, runs)}
              onChange={(dataUrl) => onChange('sketchImage', dataUrl)}
              onRecognized={(verdict) => { onChange('sketchKind', verdict.sketchKind); onChange('sketchBlank', verdict.sketchBlank ? '1' : '0'); onChange('sketchEvaluation', verdict.sketchEvaluation); }} />
          </div>;
        }
        return (
          <label key={field.key} className="block space-y-1 text-xs text-platform-fg-secondary">
            <span className="flex items-baseline justify-between gap-2">
              <span>{field.label}</span>
              {field.unit ? <span className="font-mono text-[10px] text-platform-fg-muted">{field.unit}</span> : null}
            </span>
            {field.kind === 'text' ? <textarea value={readings[field.key] ?? ''} onChange={(event) => onChange(field.key, event.target.value)} aria-label={field.label} rows={3} className="sim-hud-input" /> : null}
            {field.kind === 'number' ? <input value={readings[field.key] ?? ''} onChange={(event) => onChange(field.key, event.target.value)} aria-label={field.label} inputMode="decimal" className="sim-hud-input font-mono tabular-nums" /> : null}
            {field.kind === 'choice' ? (
              <span className="flex flex-wrap gap-1">
                {field.choices?.map((choice) => (
                  <Button key={choice} type="button" size="sm" variant={readings[field.key] === choice ? 'default' : 'outline'}
                    className={readings[field.key] === choice ? simulationUi.buttonPrimary : simulationUi.buttonOutline} onClick={() => onChange(field.key, choice)}>{choice}</Button>
                ))}
              </span>
            ) : null}
            {field.kind === 'sketch' ? <SketchPad label={field.label} hint="画出奈奎斯特图、伯德图、根轨迹图或时域响应图。" value={readings.sketchImage ?? ''} onChange={(dataUrl) => onChange('sketchImage', dataUrl)} /> : null}
          </label>
        );
      })}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={onSubmit} data-destroyer-submit className={cn(simulationUi.buttonPrimary, 'col-span-2 h-9')}>
          {busy ? (
            <>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>正在提交核验…</span>
            </>
          ) : '提交本步'}
        </Button>
        {adminStepBypass && hasNextStep && onAdminNextStep ? (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onAdminNextStep} data-admin-next-step="true" className={cn(simulationUi.buttonOutline, 'col-span-2 h-8')}>
            下一步（管理员跳过）
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="outline" onClick={onAsk} className={cn(simulationUi.buttonOutline, showReport ? '' : 'col-span-2')}>
          问控灵这一步
        </Button>
        {showReport ? (
          <Button type="button" size="sm" variant="outline" disabled={!reportEnabled} onClick={onReport} data-destroyer-report className={simulationUi.buttonOutline}>
            查看实验报告
          </Button>
        ) : null}
        {showRestart && onRestart ? (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onRestart} data-destroyer-restart className={cn(simulationUi.buttonOutline, 'col-span-2')}>
            开启新一轮实验
          </Button>
        ) : null}
      </div>
      {connectionStatus ? <p className="text-xs leading-5 text-platform-fg-secondary" data-ilab-connection-status>{connectionStatus}</p> : null}
      {message ? (
        <p className="rounded-md border border-platform-action-primary/25 bg-platform-action-primary/10 px-2.5 py-2 text-xs leading-5 text-platform-fg-primary" data-destroyer-message>{message}</p>
      ) : null}
    </div>
  );
}

export const DestroyerReportHistory = memo(function DestroyerReportHistory({
  signedIn,
  reports,
  onOpen,
}: {
  signedIn: boolean;
  reports: Array<{ id: string; score: number; maxScore: number; createdAt: string }>;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="w-full min-w-0 space-y-2" data-destroyer-report-history>
      <p className={simulationUi.sectionTitle}>过往实验报告</p>
      {!signedIn ? (
        <p className="text-xs text-platform-fg-secondary">登录后可以查看这个实验已经保存的报告和成绩。</p>
      ) : null}
      {signedIn && reports.length === 0 ? (
        <p className="text-xs text-platform-fg-secondary">还没有保存过报告。完成最后一步后，报告会记在当前账号下。</p>
      ) : null}
      {signedIn ? (
        <ul className="space-y-1.5">
          {reports.map((report) => (
            <li key={report.id} className="sim-hud-tile flex items-center gap-2 px-2.5 py-2 text-xs text-platform-fg-secondary">
              <FileText className="h-3.5 w-3.5 shrink-0 text-platform-action-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{new Date(report.createdAt).toLocaleString('zh-CN', { hour12: false })}</span>
              <span className="sim-hud-value shrink-0">成绩 {report.score}/{report.maxScore}</span>
              <Button type="button" size="sm" variant="outline" className={cn(simulationUi.buttonOutline, 'h-7 px-2')} onClick={() => onOpen(report.id)}>
                查看
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
});
