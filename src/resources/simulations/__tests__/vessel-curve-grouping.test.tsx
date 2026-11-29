// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chart } from 'chart.js';
import type { VesselExperiment } from '../simulations/vessel-experiment';
import { DESTROYER_CURVE_SERIES, DESTROYER_EXPERIMENT_STEPS } from '../simulations/destroyer-experiment';
import { cruiseCourseExperiment } from '../experiments/cruise-experiment';
import { lngCourseExperiment } from '../experiments/lng-experiment';
import { containerCourseExperiment } from '../experiments/container-experiment';
import { DRILLING_COURSE_EXPERIMENT } from '../experiments/drilling-experiment';
import { icebreakerCourseExperiment } from '../experiments/icebreaker-experiment';
import { dredgerCourseExperiment } from '../experiments/dredger-experiment';
import {
  ACTUAL_DATASET_DRAW_ORDER,
  PREDICTION_TARGET_DRAW_ORDER,
  extractSeriesUnit,
  groupSeriesByUnit,
  isVerticalCurveUnit,
  parsePredictionTargetNumber,
  resolveDestroyerDefaultVisibleSeries,
  resolveStepDefaultVisibleSeries,
} from '../simulations/curve-series-grouping';
import { VesselCurve } from '../simulations/vessel-experiment-panels';
import { DestroyerCurve } from '../simulations/destroyer-experiment-panels';

const ALL_SIX_EXPERIMENTS: readonly VesselExperiment[] = [
  cruiseCourseExperiment,
  lngCourseExperiment,
  containerCourseExperiment,
  DRILLING_COURSE_EXPERIMENT,
  icebreakerCourseExperiment,
  dredgerCourseExperiment,
];

function createCanvas2dStub(canvas: HTMLCanvasElement) {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    transform: vi.fn(),
    setTransform: vi.fn(),
    resetTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: vi.fn(() => ({
      width: 24,
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2,
      fontBoundingBoxAscent: 10,
      fontBoundingBoxDescent: 2,
    })),
    setLineDash: vi.fn(),
    getLineDash: vi.fn(() => []),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createPattern: vi.fn(() => null),
    drawImage: vi.fn(),
    canvas,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    shadowBlur: 0,
    shadowColor: 'rgba(0,0,0,0)',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  } as unknown as CanvasRenderingContext2D;
}

const activeRoots: Array<{ root: Root; host: HTMLDivElement }> = [];

function renderIntoDom(element: React.ReactElement) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(element);
  });
  activeRoots.push({ root, host });
  return {
    container: host,
    rerender: (next: React.ReactElement) => {
      act(() => {
        root.render(next);
      });
    },
  };
}

beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return createCanvas2dStub(this);
  });
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  while (activeRoots.length > 0) {
    const entry = activeRoots.pop()!;
    act(() => {
      entry.root.unmount();
    });
    entry.host.remove();
  }
  vi.restoreAllMocks();
});

describe('全 7 型船实时曲线按单位分组与按步默认勾选', () => {
  it('6 型原生船舶 + 055 驱逐舰的所有通道均解析出明确物理单位且按单位无混轴分组', () => {
    for (const exp of ALL_SIX_EXPERIMENTS) {
      for (const series of exp.series) {
        expect(extractSeriesUnit(series), `${exp.key}.${series.id}`).not.toBe('无量纲');
      }
      const groups = groupSeriesByUnit(exp.series);
      expect(groups.length).toBeGreaterThanOrEqual(2);
      for (const group of groups) {
        for (const item of group.series) {
          expect(extractSeriesUnit(item)).toBe(group.unitKey);
        }
      }
    }
    const destroyerGroups = groupSeriesByUnit(DESTROYER_CURVE_SERIES);
    expect(destroyerGroups.map((g) => g.unitKey)).toEqual(['°', '°/s', 'm/s', 'm']);

    expect(extractSeriesUnit(cruiseCourseExperiment.series.find((s) => s.id === 'speed')!)).toBe('m/s');
    expect(extractSeriesUnit(cruiseCourseExperiment.series.find((s) => s.id === 'rollRate')!)).toBe('°/s');
    expect(extractSeriesUnit(cruiseCourseExperiment.series.find((s) => s.id === 'finMoment')!)).toBe('N·m');
    expect(extractSeriesUnit(lngCourseExperiment.series.find((s) => s.id === 'shaftRpm')!)).toBe('r/min');
    expect(extractSeriesUnit(DRILLING_COURSE_EXPERIMENT.series.find((s) => s.id === 'waterSpeed')!)).toBe('m/s');
    expect(extractSeriesUnit(DRILLING_COURSE_EXPERIMENT.series.find((s) => s.id === 'requestedYaw')!)).toBe('MN·m');
  });

  it('7 船 × 20 步均存在默认勾选通道，且邮轮第 1/2/6/9 步不会默认勾选大数量级的分配横摇力矩 finMoment', () => {
    for (const exp of ALL_SIX_EXPERIMENTS) {
      expect(exp.steps.length).toBe(20);
      for (const step of exp.steps) {
        const visible = resolveStepDefaultVisibleSeries(exp, step);
        const checked = Object.entries(visible).filter(([, on]) => on).map(([id]) => id);
        expect(checked.length, `${exp.key} step ${step.seq}`).toBeGreaterThan(0);

        const obs = step.observationSpec;
        for (const metric of obs?.metrics ?? []) {
          if (metric.seriesId) {
            expect(visible[metric.seriesId], `${exp.key} step ${step.seq} ${metric.seriesId}`).toBe(true);
          }
        }
        for (const slot of obs?.slots ?? []) {
          for (const metric of slot.metrics) {
            if (metric.seriesId) {
              expect(visible[metric.seriesId], `${exp.key} step ${step.seq} ${metric.seriesId}`).toBe(true);
            }
          }
        }
      }
    }

    for (const seq of [1, 2, 6, 9]) {
      const step = cruiseCourseExperiment.steps.find((s) => s.seq === seq);
      const visible = resolveStepDefaultVisibleSeries(cruiseCourseExperiment, step);
      expect(visible.finMoment, `cruise step ${seq} finMoment`).toBe(false);
    }
    const step7Visible = resolveStepDefaultVisibleSeries(
      cruiseCourseExperiment,
      cruiseCourseExperiment.steps.find((s) => s.seq === 7),
    );
    expect(step7Visible.finMoment).toBe(true);
    expect(step7Visible.speed).toBe(true);

    for (const step of DESTROYER_EXPERIMENT_STEPS) {
      const visible = resolveDestroyerDefaultVisibleSeries(step);
      expect(Object.values(visible).some(Boolean), `destroyer step ${step.seq}`).toBe(true);
      expect(visible.desiredHeading).toBe(true);
      expect(visible.actualHeading).toBe(true);
    }
  });

  it('严格解析数值靶标，拒绝范围文本、空值与文字选项正则误抓', () => {
    expect(parsePredictionTargetNumber('18.5')).toBe(18.5);
    expect(parsePredictionTargetNumber(' -2.25 ')).toBe(-2.25);
    expect(parsePredictionTargetNumber('16-22')).toBeNull();
    expect(parsePredictionTargetNumber('120–600 s 窗口横摇均方根下降')).toBeNull();
    expect(parsePredictionTargetNumber('')).toBeNull();
    expect(parsePredictionTargetNumber(undefined)).toBeNull();
    expect(isVerticalCurveUnit('°')).toBe(true);
    expect(isVerticalCurveUnit('m/s')).toBe(true);
    expect(isVerticalCurveUnit('s')).toBe(false);
    expect(isVerticalCurveUnit('%')).toBe(false);
    expect(isVerticalCurveUnit('Hz')).toBe(false);
  });
});

describe('VesselCurve 与 DestroyerCurve 分单位图表、零空窗与预估靶标顶层绘制', () => {
  it('未勾选任何通道时不渲染任何 canvas 空窗，显示提示文案', () => {
    const allFalse = Object.fromEntries(cruiseCourseExperiment.series.map((s) => [s.id, false]));
    const { container } = renderIntoDom(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[]}
        visible={allFalse}
        onToggle={() => undefined}
        predictionTarget={-2}
        predictionTargetUnit="°"
      />,
    );
    expect(container.querySelectorAll('canvas')).toHaveLength(0);
    expect(container.querySelector('[data-curve-empty-hint]')).not.toBeNull();
    expect(container.querySelector('[data-prediction-target-badge]')?.textContent).toContain('勾选该单位曲线后显示');
  });

  it('多单位通道勾选时按单位拆分为独立 canvas 叠加展示，运行前预渲染黄虚线标靶且 order=-100 最后绘制', () => {
    const visible = Object.fromEntries(cruiseCourseExperiment.series.map((s) => [s.id, false]));
    visible.roll = true;
    visible.actualRoll = true;
    visible.speed = true;

    const { container } = renderIntoDom(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={-1.5}
        predictionTargetUnit="°"
      />,
    );

    const canvases = Array.from(container.querySelectorAll('canvas'));
    expect(canvases).toHaveLength(2);
    expect(container.querySelector('[data-curve-unit-group="°"]')).not.toBeNull();
    expect(container.querySelector('[data-curve-unit-group="m/s"]')).not.toBeNull();

    const degCanvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    const speedCanvas = container.querySelector('[data-curve-unit-group="m/s"] canvas') as HTMLCanvasElement;
    const degChart = Chart.getChart(degCanvas);
    const speedChart = Chart.getChart(speedCanvas);
    expect(degChart?.data.datasets.map((d) => d.order)).toEqual([
      ACTUAL_DATASET_DRAW_ORDER,
      ACTUAL_DATASET_DRAW_ORDER,
      PREDICTION_TARGET_DRAW_ORDER,
    ]);
    expect(degChart?.data.datasets.at(-1)?.data).toEqual([-1.5, -1.5]);
    expect(speedChart?.data.datasets).toHaveLength(1);
  });

  it('有采样时实测曲线 order=10、预估靶标 order=-100 且排在 datasets 末尾，避免遮挡', () => {
    const visible = Object.fromEntries(cruiseCourseExperiment.series.map((s) => [s.id, false]));
    visible.roll = true;
    const { container } = renderIntoDom(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[
          { time: 0, values: { roll: 2.0 } },
          { time: 1, values: { roll: 1.5 } },
        ]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={1.8}
        predictionTargetUnit="°"
      />,
    );
    const degCanvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    const chart = Chart.getChart(degCanvas);
    expect(chart?.data.datasets).toHaveLength(2);
    expect(chart?.data.datasets[0]?.order).toBe(ACTUAL_DATASET_DRAW_ORDER);
    expect(chart?.data.datasets[1]?.order).toBe(PREDICTION_TARGET_DRAW_ORDER);
    expect(chart?.data.datasets[1]?.order).toBeLessThan(chart?.data.datasets[0]?.order as number);
    expect(chart?.data.datasets[1]?.data).toEqual([1.8, 1.8]);
  });

  it('非纵轴量纲（s / %）或 targetChartable=false 不会误画进其它物理单位曲线', () => {
    const visible = Object.fromEntries(DRILLING_COURSE_EXPERIMENT.series.map((s) => [s.id, false]));
    visible.waterSpeed = true;

    const { container, rerender } = renderIntoDom(
      <VesselCurve
        experiment={DRILLING_COURSE_EXPERIMENT}
        samples={[{ time: 0, values: { waterSpeed: 0.2 } }]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={24}
        predictionTargetUnit="m/s"
        predictionTargetChartable={false}
      />,
    );
    const speedCanvas = container.querySelector('[data-curve-unit-group="m/s"] canvas') as HTMLCanvasElement;
    expect(Chart.getChart(speedCanvas)?.data.datasets).toHaveLength(1);
    expect(container.querySelector('[data-prediction-target-badge]')?.textContent).toContain('非纵轴量纲对照');

    const cruiseVisible = Object.fromEntries(cruiseCourseExperiment.series.map((s) => [s.id, false]));
    cruiseVisible.roll = true;
    rerender(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[]}
        visible={cruiseVisible}
        onToggle={() => undefined}
        predictionTarget={18}
        predictionTargetUnit="s"
      />,
    );
    const degCanvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    expect(Chart.getChart(degCanvas)?.data.datasets).toHaveLength(1);
    expect(container.querySelector('[data-prediction-target-badge]')?.textContent).toContain('非纵轴量纲对照');
  });

  it('DestroyerCurve 按单位分组、0 勾选不留空窗、预估靶标落入匹配单位组顶层', () => {
    const noneVisible = Object.fromEntries(DESTROYER_CURVE_SERIES.map((s) => [s.id, false])) as Record<
      (typeof DESTROYER_CURVE_SERIES)[number]['id'],
      boolean
    >;
    const { container, rerender } = renderIntoDom(
      <DestroyerCurve samples={[]} visible={noneVisible} onToggle={() => undefined} />,
    );
    expect(container.querySelectorAll('canvas')).toHaveLength(0);
    expect(container.querySelector('[data-curve-empty-hint]')).not.toBeNull();

    const stepVisible = resolveDestroyerDefaultVisibleSeries({ seq: 5 });
    rerender(
      <DestroyerCurve
        samples={[]}
        visible={stepVisible}
        onToggle={() => undefined}
        predictionTarget={15}
        predictionTargetUnit="°"
      />,
    );
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
    const degCanvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    const degChart = Chart.getChart(degCanvas);
    expect(degChart?.data.datasets.map((d) => d.order)).toEqual([
      ACTUAL_DATASET_DRAW_ORDER,
      ACTUAL_DATASET_DRAW_ORDER,
      ACTUAL_DATASET_DRAW_ORDER,
      PREDICTION_TARGET_DRAW_ORDER,
    ]);
  });

  it('单调追加采样时增量更新 Chart 数据与坐标范围，并在清空重置时完整重建', () => {
    const visible = Object.fromEntries(cruiseCourseExperiment.series.map((s) => [s.id, false]));
    visible.roll = true;

    const s0 = { time: 0, values: { roll: 1.0 } };
    const s1 = { time: 1, values: { roll: 2.0 } };
    const s2 = { time: 2, values: { roll: 5.0 } };

    const { container, rerender } = renderIntoDom(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[s0, s1]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={1.5}
        predictionTargetUnit="°"
      />,
    );
    const canvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    const chart = Chart.getChart(canvas)!;
    const refBeforeAppend = chart.data.datasets[0]?.data;
    expect(chart.data.labels).toEqual(['0', '1']);
    expect(chart.data.datasets[0]?.data).toEqual([1, 2]);
    expect(chart.data.datasets[1]?.data).toEqual([1.5, 1.5]);

    rerender(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[s0, s1, s2]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={1.5}
        predictionTargetUnit="°"
      />,
    );
    expect(chart.data.datasets[0]?.data).toBe(refBeforeAppend);
    expect(chart.data.labels).toEqual(['0', '1', '2']);
    expect(chart.data.datasets[0]?.data).toEqual([1, 2, 5]);
    expect(chart.data.datasets[1]?.data).toEqual([1.5, 1.5, 1.5]);
    expect(chart.options.scales?.y?.max).toBeCloseTo(5.32);

    rerender(
      <VesselCurve
        experiment={cruiseCourseExperiment}
        samples={[]}
        visible={visible}
        onToggle={() => undefined}
        predictionTarget={1.5}
        predictionTargetUnit="°"
      />,
    );
    expect(chart.data.labels).toEqual(['0', '运行前预览']);
    expect(chart.data.datasets[0]?.data).toEqual([]);
    expect(chart.data.datasets[1]?.data).toEqual([1.5, 1.5]);
  });

  it('DestroyerCurve 增量追加与滑动窗口头删（firstSample 变更）均正确更新', () => {
    const stepVisible = resolveDestroyerDefaultVisibleSeries({ seq: 5 });
    const makeSample = (t: number, hdg: number) => ({
      time: t,
      desiredHeading: 10,
      actualHeading: hdg,
      yawRate: 0.2,
      rudder: 2,
      manualRudder: 0,
      speed: 8,
      crossTrackError: 0,
    });
    const d0 = makeSample(0, 1);
    const d1 = makeSample(1, 2);
    const d2 = makeSample(2, 4);
    const d3 = makeSample(3, 6);

    const { container, rerender } = renderIntoDom(
      <DestroyerCurve
        samples={[d0, d1]}
        visible={stepVisible}
        onToggle={() => undefined}
        predictionTarget={12}
        predictionTargetUnit="°"
      />,
    );
    const degCanvas = container.querySelector('[data-curve-unit-group="°"] canvas') as HTMLCanvasElement;
    const degChart = Chart.getChart(degCanvas)!;
    const ds0Ref = degChart.data.datasets[0]?.data;

    rerender(
      <DestroyerCurve
        samples={[d0, d1, d2]}
        visible={stepVisible}
        onToggle={() => undefined}
        predictionTarget={12}
        predictionTargetUnit="°"
      />,
    );
    expect(degChart.data.datasets[0]?.data).toBe(ds0Ref);
    expect(degChart.data.labels).toEqual(['0', '1', '2']);
    expect(degChart.data.datasets[1]?.data).toEqual([1, 2, 4]);

    // Sliding-window eviction drops head sample -> triggers full rebuild matching new window
    rerender(
      <DestroyerCurve
        samples={[d1, d2, d3]}
        visible={stepVisible}
        onToggle={() => undefined}
        predictionTarget={12}
        predictionTargetUnit="°"
      />,
    );
    expect(degChart.data.labels).toEqual(['1', '2', '3']);
    expect(degChart.data.datasets[1]?.data).toEqual([2, 4, 6]);
    expect(degChart.data.datasets[0]?.data).not.toBe(ds0Ref);
  });
});
