'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Gauge, Network, SlidersHorizontal } from 'lucide-react';

import { ArenaWorkbenchSubmissionMount } from '@/features/arena/workbench/arena-workbench-submission-mount';
import type { WorkbenchSessionContext } from '../types';
import type { WorkbenchPanelInstance } from '../views';
import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';
import { WorkbenchCurveChart } from '../components/workbench-curve-chart';
import { WorkbenchMetricStrip } from '../components/workbench-metric-strip';
import { WorkbenchParamField } from '../components/workbench-param-field';
import {
  buildCommonAnalysisMetrics,
  buildMetricsSummaryForSnapshot,
  extractSnapshotOverlayCurves,
  usePresetLiveAnalysis,
} from './preset-analysis-helpers';
import {
  buildCompositeCompensationArtifactFromDraft,
  DEFAULT_COMPOSITE_CONTROL_DRAFT,
  type CompositeControlDraft,
} from './composite-control-draft';

const parameterLabels: Record<keyof CompositeControlDraft, string> = {
  prefilterGain: '前置滤波增益',
  forwardGain: '前馈通道增益',
  localFeedbackGain: '局部反馈增益',
  disturbanceCompensation: '扰动补偿强度',
  controlLimit: '控制量限幅',
};

const parameterSpecs: Record<
  keyof CompositeControlDraft,
  { min: number; max: number; step: number; description: string }
> = {
  prefilterGain: {
    min: 0.1,
    max: 3.0,
    step: 0.05,
    description: '调整参考输入进入主通道前的幅值。',
  },
  forwardGain: {
    min: 0.2,
    max: 8.0,
    step: 0.1,
    description: '设置主前向通道的模板增益。',
  },
  localFeedbackGain: {
    min: 0,
    max: 5.0,
    step: 0.05,
    description: '提高局部反馈对中间状态偏差的抑制作用。',
  },
  disturbanceCompensation: {
    min: 0,
    max: 4.5,
    step: 0.05,
    description: '设置扰动估计与抵消的模板强度。',
  },
  controlLimit: {
    min: 0.5,
    max: 20.0,
    step: 0.25,
    description: '记录第一版模板的控制量约束。',
  },
};

function formatDraftNumber(value: string) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue.toFixed(2) : value;
}

function selectedPanelLabels(panelInstances?: WorkbenchPanelInstance[]) {
  return panelInstances
    ?.filter((panel) => panel.enabled)
    .map((panel) => panel.title) ?? [];
}

export interface PresetDraftSnapshotPayload {
  draft: Record<string, unknown>;
  controllerSpec: Record<string, unknown>;
  metricsSummary: Record<string, unknown>;
  isUserEdit?: boolean;
}

export function CompositeControlPreset({
  session,
  panelInstances,
  externalDraft,
  externalDraftVersion,
  compareSnapshot,
  onSnapshotDataChange,
}: {
  session: WorkbenchSessionContext;
  panelInstances?: WorkbenchPanelInstance[];
  externalDraft?: Partial<CompositeControlDraft> | null;
  externalDraftVersion?: number;
  compareSnapshot?: ControlWorkbenchSnapshotRecord | null;
  onSnapshotDataChange?: (payload: PresetDraftSnapshotPayload) => void;
}) {
  const [draft, setDraft] = useState<CompositeControlDraft>(DEFAULT_COMPOSITE_CONTROL_DRAFT);
  const userEditedRef = useRef(false);

  useEffect(() => {
    if (!externalDraft) return;
    userEditedRef.current = false;
    setDraft((current) => ({ ...current, ...externalDraft }));
  }, [externalDraft, externalDraftVersion]);

  const viewLabels = selectedPanelLabels(panelInstances);
  const artifactPreview = useMemo(() => {
    if (!('task' in session)) return null;
    try {
      return buildCompositeCompensationArtifactFromDraft({
        task: session.task,
        draft,
      });
    } catch {
      return null;
    }
  }, [draft, session]);

  const analysisState = usePresetLiveAnalysis({
    task: 'task' in session ? session.task : null,
    object: 'object' in session ? session.object : null,
    artifact: artifactPreview,
  });

  useEffect(() => {
    if (!onSnapshotDataChange) return;
    onSnapshotDataChange({
      draft: { ...draft },
      controllerSpec: artifactPreview
        ? { method: artifactPreview.method, params: artifactPreview.params }
        : { method: 'composite-compensation', params: { ...draft } },
      metricsSummary: buildMetricsSummaryForSnapshot(analysisState.result),
      isUserEdit: userEditedRef.current,
    });
  }, [analysisState.result, artifactPreview, draft, onSnapshotDataChange]);

  const updateDraft = (field: keyof CompositeControlDraft, value: string) => {
    userEditedRef.current = true;
    setDraft((current) => ({ ...current, [field]: value }));
  };

  if (!('taskId' in session) || !('recommendedWorkspaceMode' in session)) {
    return (
      <section className="surface-card rounded-lg border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-foreground">
        <p className="text-xs font-medium text-amber-600 dark:text-amber-300">工作台模式不匹配</p>
        <h2 className="mt-2 text-lg font-semibold">当前上下文不能使用复合校正工作台</h2>
        <p className="mt-2 leading-6 text-subtle">复合校正预设只服务于框图工作台类型的竞技场挑战。</p>
      </section>
    );
  }

  const metricItems = buildCommonAnalysisMetrics(analysisState.result);
  const compareCurves = extractSnapshotOverlayCurves(compareSnapshot);
  const stepSeries = [
    {
      id: 'live-step',
      label: '当前闭环响应 y(t)',
      points: analysisState.result?.stepResponse.points ?? [],
    },
    ...(compareCurves.stepPoints.length >= 2
      ? [
          {
            id: 'compare-step',
            label: `对比：${compareSnapshot?.name ?? '快照'}`,
            points: compareCurves.stepPoints,
            dashed: true,
          },
        ]
      : []),
  ];
  const controlLimitNum = Number(draft.controlLimit);
  const controlSeries = [
    {
      id: 'live-control',
      label: '控制信号 u(t)',
      points: analysisState.result?.controlSignal ?? [],
    },
    ...(compareCurves.controlPoints.length >= 2
      ? [
          {
            id: 'compare-control',
            label: `对比：${compareSnapshot?.name ?? '快照'}`,
            points: compareCurves.controlPoints,
            dashed: true,
          },
        ]
      : []),
  ];

  return (
    <section className="grid gap-5">
      <div className="surface-card rounded-lg border border-primary/25 bg-primary/5 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Network className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-primary">参数化模板评测</p>
            <h2 className="text-lg font-semibold text-foreground">复合校正结构</h2>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-subtle">
          当前版本固定为前置滤波、前馈通道、局部反馈和扰动补偿的复合结构，可实时预览响应与控制代价，官方提交生成复合校正控制器数据。
        </p>
      </div>

      <WorkbenchMetricStrip items={metricItems} title="复合校正实时性能指标" />

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkbenchCurveChart
          title="闭环阶跃响应 y(t)"
          subtitle="统一控制引擎实时求解"
          xLabel="时间 (s)"
          yLabel="输出 y(t)"
          series={stepSeries}
          referenceLines={[{ y: 1, label: '目标 r=1' }]}
          loading={analysisState.loading}
          error={analysisState.error}
        />
        <WorkbenchCurveChart
          title="执行器控制信号 u(t)"
          subtitle="反映能耗积分与执行饱和边界"
          xLabel="时间 (s)"
          yLabel="控制量 u(t)"
          series={controlSeries}
          referenceLines={
            Number.isFinite(controlLimitNum) && controlLimitNum > 0
              ? [
                  { y: controlLimitNum, label: `+${controlLimitNum.toFixed(1)}`, tone: 'warning' },
                  { y: -controlLimitNum, label: `-${controlLimitNum.toFixed(1)}`, tone: 'warning' },
                ]
              : []
          }
          loading={analysisState.loading}
          error={analysisState.error}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        <section className="surface-card rounded-lg border border-border p-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">校正方法参数</h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(Object.keys(parameterLabels) as Array<keyof CompositeControlDraft>).map((field) => {
              const spec = parameterSpecs[field];
              return (
                <WorkbenchParamField
                  key={field}
                  label={parameterLabels[field]}
                  value={draft[field]}
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  description={spec.description}
                  onChange={(nextValue) => updateDraft(field, nextValue)}
                />
              );
            })}
          </div>
        </section>

        <section className="surface-card rounded-lg border border-border p-5">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">结构摘要</h3>
          </div>
          <dl className="mt-4 grid gap-2.5 text-sm">
            {(Object.keys(parameterLabels) as Array<keyof CompositeControlDraft>).map((field) => (
              <div
                key={field}
                className="flex items-center justify-between gap-4 rounded-md border border-border/80 bg-background/60 px-3 py-2"
              >
                <dt className="text-subtle">{parameterLabels[field]}</dt>
                <dd className="font-mono font-medium text-foreground">{formatDraftNumber(draft[field])}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 rounded-md border border-border/80 bg-background/60 p-3 text-xs leading-5 text-subtle">
            <p>模板结构：前置滤波 + 前馈通道 + 局部反馈 + 扰动补偿</p>
            <p>控制器方法：{artifactPreview?.method === 'composite-compensation' ? '复合校正' : '参数未形成有效控制器数据'}</p>
            {viewLabels.length ? <p>当前视图：{viewLabels.join('、')}</p> : null}
          </div>
        </section>
      </div>

      <ArenaWorkbenchSubmissionMount
        workspaceMode={session.recommendedWorkspaceMode}
        className=""
        compositeDraft={draft}
        onCompositeDraftChange={(nextDraft) => {
          userEditedRef.current = true;
          setDraft(nextDraft);
        }}
        evaluationModeLabel="参数化模板评测"
        preferredControllerMethod="composite-compensation"
      />
    </section>
  );
}
