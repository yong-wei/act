'use client';

import { useEffect, useRef, useState } from 'react';

import { buildArenaControlAnalysisRequest } from '@/features/arena/evaluation/controller-to-analysis-request';
import type { ChallengeObject, ChallengeTask, ControllerArtifact } from '@/features/arena/types';
import { computeAnalysisBrowser } from '@/lib/control-engine/client';
import type { ControlAnalysisResult } from '@/resources/control-system/analysis/types';
import type { WorkbenchCurvePoint } from '../components/workbench-curve-chart';
import type { WorkbenchMetricItem } from '../components/workbench-metric-strip';
import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';

export interface PresetLiveAnalysisState {
  loading: boolean;
  error: string | null;
  result: ControlAnalysisResult | null;
}

export function decimateCurvePoints(
  points: Array<{ x: number; y: number }> | undefined,
  maxPoints = 96,
): WorkbenchCurvePoint[] {
  if (!points || points.length === 0) return [];
  if (points.length <= maxPoints) {
    return points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  const stride = Math.ceil(points.length / maxPoints);
  const out: WorkbenchCurvePoint[] = [];
  for (let i = 0; i < points.length; i += stride) {
    const pt = points[i];
    if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
      out.push({ x: pt.x, y: pt.y });
    }
  }
  const last = points[points.length - 1];
  if (
    Number.isFinite(last.x) &&
    Number.isFinite(last.y) &&
    out[out.length - 1]?.x !== last.x
  ) {
    out.push({ x: last.x, y: last.y });
  }
  return out;
}

export function extractSnapshotOverlayCurves(snapshot: ControlWorkbenchSnapshotRecord | null | undefined): {
  stepPoints: WorkbenchCurvePoint[];
  controlPoints: WorkbenchCurvePoint[];
} {
  if (!snapshot || !snapshot.metricsSummary || typeof snapshot.metricsSummary !== 'object') {
    return { stepPoints: [], controlPoints: [] };
  }
  const summary = snapshot.metricsSummary as {
    stepPoints?: unknown;
    controlPoints?: unknown;
  };
  const toPoints = (raw: unknown): WorkbenchCurvePoint[] => {
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((entry) => {
      if (!entry || typeof entry !== 'object') return [];
      const x = (entry as { x?: unknown }).x;
      const y = (entry as { y?: unknown }).y;
      return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)
        ? [{ x, y }]
        : [];
    });
  };
  return {
    stepPoints: toPoints(summary.stepPoints),
    controlPoints: toPoints(summary.controlPoints),
  };
}

export function buildMetricsSummaryForSnapshot(result: ControlAnalysisResult | null): Record<string, unknown> {
  if (!result) return {};
  const m = result.metrics;
  return {
    closedLoopStable: m.closedLoopStable ?? null,
    overshootPct: m.overshootPct ?? null,
    settlingTimeSec: m.settlingTimeSec ?? null,
    controlEnergy: m.controlEnergy ?? null,
    phaseMarginDeg: m.phaseMarginDeg ?? null,
    comfortBandPeak: m.comfortBandPeak ?? null,
    stepPoints: decimateCurvePoints(result.stepResponse?.points, 96),
    controlPoints: decimateCurvePoints(result.controlSignal ?? undefined, 96),
  };
}

export function buildCommonAnalysisMetrics(
  result: ControlAnalysisResult | null,
  options?: { includeHiddenPlaceholder?: boolean },
): WorkbenchMetricItem[] {
  if (!result) {
    return [
      { id: 'stability', label: '闭环稳定性', valueText: '--', status: 'neutral' },
      { id: 'overshoot', label: '超调量', valueText: '--', status: 'neutral' },
      { id: 'settling', label: '调节时间', valueText: '--', status: 'neutral' },
      { id: 'energy', label: '控制能耗', valueText: '--', status: 'neutral' },
      { id: 'phaseMargin', label: '相位裕度', valueText: '--', status: 'neutral' },
      options?.includeHiddenPlaceholder
        ? {
            id: 'hiddenScenarioWorst',
            label: '隐藏场景最差指标',
            valueText: '仅官方评测后显示',
            status: 'official-only',
          }
        : { id: 'comfort', label: '舒适带峰值', valueText: '--', status: 'neutral' },
    ];
  }

  const m = result.metrics;
  const stable = m.closedLoopStable === true;
  const settlingOk = stable && typeof m.settlingTimeSec === 'number' && Number.isFinite(m.settlingTimeSec);
  const overshootOk = typeof m.overshootPct === 'number' && Number.isFinite(m.overshootPct);
  const energyOk = typeof m.controlEnergy === 'number' && Number.isFinite(m.controlEnergy);
  const pmOk = typeof m.phaseMarginDeg === 'number' && Number.isFinite(m.phaseMarginDeg);
  const comfortOk = typeof m.comfortBandPeak === 'number' && Number.isFinite(m.comfortBandPeak);

  return [
    {
      id: 'stability',
      label: '闭环稳定性',
      valueText: m.closedLoopStable === undefined ? '未知' : stable ? '稳定' : '不稳定',
      status: stable ? 'good' : 'bad',
    },
    {
      id: 'overshoot',
      label: '超调量',
      valueText: overshootOk ? `${m.overshootPct!.toFixed(1)}%` : '--',
      status: !overshootOk ? 'neutral' : m.overshootPct! <= 15 ? 'good' : m.overshootPct! <= 30 ? 'warn' : 'bad',
    },
    {
      id: 'settling',
      label: '调节时间',
      valueText: settlingOk ? `${m.settlingTimeSec!.toFixed(2)} s` : '--',
      status: settlingOk ? 'good' : stable ? 'warn' : 'bad',
    },
    {
      id: 'energy',
      label: '控制能耗',
      valueText: energyOk ? m.controlEnergy!.toFixed(2) : '--',
      status: energyOk ? 'neutral' : 'warn',
    },
    {
      id: 'phaseMargin',
      label: '相位裕度',
      valueText: pmOk ? `${m.phaseMarginDeg!.toFixed(1)}°` : '--',
      status: !pmOk ? 'neutral' : m.phaseMarginDeg! >= 35 ? 'good' : 'warn',
    },
    options?.includeHiddenPlaceholder
      ? {
          id: 'hiddenScenarioWorst',
          label: '隐藏场景最差指标',
          valueText: '仅官方评测后显示',
          status: 'official-only',
        }
      : {
          id: 'comfort',
          label: '舒适带峰值',
          valueText: comfortOk ? `${m.comfortBandPeak!.toFixed(2)} dB` : '--',
          status: !comfortOk ? 'neutral' : m.comfortBandPeak! <= 3 ? 'good' : 'warn',
        },
  ];
}

export function toStudentSafeAnalysisError(error: unknown, fallback = '控制参数无效或控制引擎暂不可用'): string {
  const raw = error instanceof Error ? error.message.trim() : '';
  if (!raw) return fallback;
  if (/wasm|rust|integrator|timed\s*out|timeout|control\s*engine|not ready/i.test(raw)) {
    if (/timed\s*out|timeout/i.test(raw)) {
      return '实时控制引擎计算超时，请检查参数后重试。';
    }
    if (/not\s*ready|wasm/i.test(raw)) {
      return '实时控制引擎尚未准备就绪，请稍后重试。';
    }
    return '控制引擎暂不支持当前配置或计算异常，请调整参数后重试。';
  }
  if (/[\u4e00-\u9fa5]/.test(raw)) {
    return raw;
  }
  return fallback;
}

export function usePresetLiveAnalysis({
  task,
  object,
  artifact,
  debounceMs = 150,
}: {
  task: ChallengeTask | null | undefined;
  object: ChallengeObject | null | undefined;
  artifact: ControllerArtifact | null;
  debounceMs?: number;
}): PresetLiveAnalysisState {
  const [state, setState] = useState<PresetLiveAnalysisState>({
    loading: false,
    error: null,
    result: null,
  });
  const requestSeqRef = useRef(0);

  const requestKey = artifact ? JSON.stringify(artifact.params) + `:${artifact.method}` : null;

  useEffect(() => {
    if (!task || !object || !object.model || !artifact || !requestKey) {
      setState({ loading: false, error: null, result: null });
      return undefined;
    }

    const seq = ++requestSeqRef.current;
    let cancelled = false;
    const timer = setTimeout(() => {
      let request;
      try {
        request = buildArenaControlAnalysisRequest({ task, object, artifact });
        request.perturbationScenarios = undefined;
      } catch (err) {
        if (!cancelled && requestSeqRef.current === seq) {
          setState({
            loading: false,
            error: toStudentSafeAnalysisError(err, '控制参数无效，无法生成响应曲线。'),
            result: null,
          });
        }
        return;
      }

      if (!cancelled && requestSeqRef.current === seq) {
        setState((prev) => ({ ...prev, loading: true, error: null }));
      }

      void computeAnalysisBrowser(request)
        .then((envelope) => {
          if (cancelled || requestSeqRef.current !== seq) return;
          setState({ loading: false, error: null, result: envelope.result });
        })
        .catch((err) => {
          if (cancelled || requestSeqRef.current !== seq) return;
          setState({
            loading: false,
            error: toStudentSafeAnalysisError(err, '控制引擎计算失败，请调整参数后重试。'),
            result: null,
          });
        });
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [artifact, debounceMs, object, requestKey, task]);

  return state;
}
