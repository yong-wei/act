'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, BarChart3, Gauge, SlidersHorizontal } from 'lucide-react';

import { ArenaWorkbenchSubmissionMount } from '@/features/arena/workbench/arena-workbench-submission-mount';
import type { WorkbenchSessionContext } from '../types';
import type { WorkbenchPanelInstance } from '../views';
import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';
import { WorkbenchCurveChart } from '../components/workbench-curve-chart';
import { WorkbenchMetricStrip } from '../components/workbench-metric-strip';
import { WorkbenchParamField } from '../components/workbench-param-field';
import type { PresetDraftSnapshotPayload } from './composite-control-preset';
import {
  buildCommonAnalysisMetrics,
  buildMetricsSummaryForSnapshot,
  extractSnapshotOverlayCurves,
  usePresetLiveAnalysis,
} from './preset-analysis-helpers';
import {
  buildPredictiveControlArtifactFromDraft,
  DEFAULT_PREDICTIVE_CONTROL_DRAFT,
  PREDICTIVE_OFFICIAL_ONLY_METRICS,
  type PredictiveControlDraft,
  type PredictiveControlMethod,
} from './predictive-control-draft';

type PredictiveDraftField = keyof PredictiveControlDraft;

const mpcParameterLabels: Array<
  [PredictiveDraftField, string, string, { min: number; max: number; step: number }]
> = [
  ['predictionHorizon', '预测时域', '模型向前预测的离散步数。', { min: 4, max: 60, step: 1 }],
  ['controlHorizon', '控制时域', '优化中直接调整控制量的步数。', { min: 1, max: 20, step: 1 }],
  ['outputWeight', '输出误差权重', '提高跟踪误差在目标函数中的权重。', { min: 0.1, max: 10, step: 0.1 }],
  ['controlWeight', '控制量权重', '提高控制动作代价，抑制过大输入。', { min: 0.05, max: 5, step: 0.05 }],
  ['terminalWeight', '终端权重', '提高预测窗口末端状态的约束倾向。', { min: 0, max: 10, step: 0.1 }],
  ['inputLimit', '输入限幅', '有界执行器输入边界。', { min: 0.2, max: 15, step: 0.1 }],
  ['sampleTime', '采样时间', '离散预测模板采用的采样周期（秒）。', { min: 0.02, max: 0.5, step: 0.02 }],
];

const optimizedPidParameterLabels: Array<
  [PredictiveDraftField, string, string, { min: number; max: number; step: number }]
> = [
  ['speedWeight', '速度权重', '强调快速响应与调节时间。', { min: 0.1, max: 5, step: 0.1 }],
  ['energyWeight', '能量权重', '强调控制量消耗与执行代价。', { min: 0.1, max: 5, step: 0.1 }],
  ['robustnessWeight', '鲁棒权重', '强调参数扰动下的稳定裕量。', { min: 0.1, max: 5, step: 0.1 }],
  ['overshootWeight', '超调权重', '强调峰值约束与过渡过程平顺性。', { min: 0.1, max: 5, step: 0.1 }],
  ['searchBudget', '搜索预算', '限制优化模板的搜索轮次。', { min: 16, max: 240, step: 8 }],
];

function formatDraftNumber(value: string) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue.toFixed(2) : value;
}

function resolvePredictiveMethod(session: WorkbenchSessionContext): PredictiveControlMethod | null {
  if (session.allowedMethods.includes('mpc')) return 'mpc';
  if (session.allowedMethods.includes('optimized-pid')) return 'optimized-pid';
  return null;
}

function selectedPanelLabels(panelInstances?: WorkbenchPanelInstance[]) {
  return panelInstances
    ?.filter((panel) => panel.enabled)
    .map((panel) => panel.title) ?? [];
}

function PredictiveParameterPanel({
  method,
  draft,
  onChange,
}: {
  method: PredictiveControlMethod;
  draft: PredictiveControlDraft;
  onChange: (field: PredictiveDraftField, value: string) => void;
}) {
  const parameters = method === 'mpc' ? mpcParameterLabels : optimizedPidParameterLabels;
  return (
    <section className="surface-card rounded-lg border border-border p-5">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-primary" />
        <h3 className="text-base font-semibold text-foreground">
          {method === 'mpc' ? '有界线性 MPC 参数' : '优化辅助 PID 权重'}
        </h3>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {parameters.map(([field, label, description, bounds]) => (
          <WorkbenchParamField
            key={field}
            label={label}
            description={description}
            min={bounds.min}
            max={bounds.max}
            step={bounds.step}
            value={draft[field]}
            onChange={(nextValue) => onChange(field, nextValue)}
          />
        ))}
      </div>
    </section>
  );
}

export function PredictiveControlPreset({
  session,
  panelInstances,
  externalDraft,
  externalDraftVersion,
  compareSnapshot,
  onSnapshotDataChange,
}: {
  session: WorkbenchSessionContext;
  panelInstances?: WorkbenchPanelInstance[];
  externalDraft?: Partial<PredictiveControlDraft> | null;
  externalDraftVersion?: number;
  compareSnapshot?: ControlWorkbenchSnapshotRecord | null;
  onSnapshotDataChange?: (payload: PresetDraftSnapshotPayload) => void;
}) {
  const [draft, setDraft] = useState<PredictiveControlDraft>(DEFAULT_PREDICTIVE_CONTROL_DRAFT);
  const userEditedRef = useRef(false);

  useEffect(() => {
    if (!externalDraft) return;
    userEditedRef.current = false;
    setDraft((current) => ({ ...current, ...externalDraft }));
  }, [externalDraft, externalDraftVersion]);

  const activeMethod = resolvePredictiveMethod(session);
  const viewLabels = selectedPanelLabels(panelInstances);
  const artifactPreview = useMemo(() => {
    if (!activeMethod || !('task' in session)) return null;
    try {
      return buildPredictiveControlArtifactFromDraft({
        task: session.task,
        method: activeMethod,
        draft,
      });
    } catch {
      return null;
    }
  }, [activeMethod, draft, session]);

  const analysisState = usePresetLiveAnalysis({
    task: 'task' in session ? session.task : null,
    object: 'object' in session ? session.object : null,
    artifact: artifactPreview,
  });

  useEffect(() => {
    if (!onSnapshotDataChange || !activeMethod) return;
    onSnapshotDataChange({
      draft: { ...draft },
      controllerSpec: artifactPreview
        ? { method: artifactPreview.method, params: artifactPreview.params }
        : { method: activeMethod, params: { ...draft } },
      metricsSummary: buildMetricsSummaryForSnapshot(analysisState.result),
      isUserEdit: userEditedRef.current,
    });
  }, [activeMethod, analysisState.result, artifactPreview, draft, onSnapshotDataChange]);

  const updateDraft = (field: PredictiveDraftField, value: string) => {
    userEditedRef.current = true;
    setDraft((current) => ({ ...current, [field]: value }));
  };

  if (!('taskId' in session) || !('recommendedWorkspaceMode' in session)) {
    return (
      <section className="surface-card rounded-lg border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-foreground">
        <p className="text-xs font-medium text-amber-600 dark:text-amber-300">工作台模式不匹配</p>
        <h2 className="mt-2 text-lg font-semibold">当前上下文不能使用预测控制工作台</h2>
        <p className="mt-2 leading-6 text-subtle">预测控制预设只服务于预测控制类竞技场挑战。</p>
      </section>
    );
  }

  if (!activeMethod) {
    return (
      <section className="surface-card rounded-lg border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-foreground">
        <p className="text-xs font-medium text-amber-600 dark:text-amber-300">方法不匹配</p>
        <h2 className="mt-2 text-lg font-semibold">当前任务没有可用的预测控制模板</h2>
        <p className="mt-2 leading-6 text-subtle">该预设仅支持 MPC 与优化辅助 PID。</p>
      </section>
    );
  }

  const metricItems = buildCommonAnalysisMetrics(analysisState.result, {
    includeHiddenPlaceholder: true,
  });
  const compareCurves = extractSnapshotOverlayCurves(compareSnapshot);
  const stepSeries = [
    {
      id: 'live-step',
      label: '标称预览响应 y(t)',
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
  const inputLimitNum = activeMethod === 'mpc' ? Number(draft.inputLimit) : Number.NaN;
  const solvedPid = analysisState.result?.solvedControllerParams;

  return (
    <section className="grid gap-5">
      <div className="surface-card rounded-lg border border-primary/25 bg-primary/5 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-primary">参数化模板评测</p>
            <h2 className="text-lg font-semibold text-foreground">
              {activeMethod === 'mpc' ? '有界线性模型预测控制' : '优化辅助 PID 模板'}
            </h2>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-subtle">
          当前版本提供可复现的有界模板参数与标称工况实时曲线，并通过统一提交通道进入官方隐藏场景评测。
        </p>
      </div>

      <WorkbenchMetricStrip items={metricItems} title="标称工况本地预览指标" />

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkbenchCurveChart
          title="标称阶跃响应 y(t)（局部预览）"
          subtitle="控制引擎实时求解，不含隐藏摄动工况"
          xLabel="时间 (s)"
          yLabel="输出 y(t)"
          series={stepSeries}
          referenceLines={[{ y: 1, label: '目标 r=1' }]}
          loading={analysisState.loading}
          error={analysisState.error}
        />
        <WorkbenchCurveChart
          title="执行器控制序列 u(t)"
          subtitle={activeMethod === 'mpc' ? '虚线标示输入饱和边界' : '反映最优搜索得到的 PID 控制代价'}
          xLabel="时间 (s)"
          yLabel="控制量 u(t)"
          series={controlSeries}
          referenceLines={
            Number.isFinite(inputLimitNum) && inputLimitNum > 0
              ? [
                  { y: inputLimitNum, label: `+${inputLimitNum.toFixed(1)}`, tone: 'warning' },
                  { y: -inputLimitNum, label: `-${inputLimitNum.toFixed(1)}`, tone: 'warning' },
                ]
              : []
          }
          loading={analysisState.loading}
          error={analysisState.error}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        <PredictiveParameterPanel method={activeMethod} draft={draft} onChange={updateDraft} />

        <section className="surface-card rounded-lg border border-border p-5">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">模板摘要</h3>
          </div>
          <dl className="mt-4 grid gap-2.5 text-sm">
            {(activeMethod === 'mpc' ? mpcParameterLabels : optimizedPidParameterLabels).map(([field, label]) => (
              <div
                key={field}
                className="flex items-center justify-between gap-4 rounded-md border border-border/80 bg-background/60 px-3 py-2"
              >
                <dt className="text-subtle">{label}</dt>
                <dd className="font-mono font-medium text-foreground">{formatDraftNumber(draft[field])}</dd>
              </div>
            ))}
          </dl>
          {activeMethod === 'optimized-pid' && solvedPid ? (
            <div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-xs text-foreground">
              <p className="font-semibold text-primary">搜索所得等效 PID 参数</p>
              <p className="mt-1 font-mono">
                Kp={Number(solvedPid.kp ?? 0).toFixed(2)} · Ki={Number(solvedPid.ki ?? 0).toFixed(2)} · Kd={Number(solvedPid.kd ?? 0).toFixed(2)}
              </p>
            </div>
          ) : null}
          <div className="mt-4 rounded-md border border-border/80 bg-background/60 p-3 text-xs leading-5 text-subtle">
            <p>控制器方法：{artifactPreview?.method === 'mpc' ? 'MPC' : artifactPreview?.method === 'optimized-pid' ? '优化 PID' : '参数未形成有效控制器数据'}</p>
            {viewLabels.length ? <p>当前视图：{viewLabels.join('、')}</p> : null}
          </div>
        </section>
      </div>

      <section className="surface-card rounded-lg border border-border p-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h3 className="text-base font-semibold text-foreground">官方指标说明</h3>
        </div>
        <div className="mt-3 grid gap-2 text-sm">
          {PREDICTIVE_OFFICIAL_ONLY_METRICS.map((metric) => (
            <div key={metric.id} className="rounded-md border border-border/80 bg-background/60 px-3 py-2">
              <p className="font-medium text-foreground">{metric.label}</p>
              <p className="mt-1 text-xs text-subtle">{metric.note}</p>
            </div>
          ))}
        </div>
      </section>

      <ArenaWorkbenchSubmissionMount
        workspaceMode={session.recommendedWorkspaceMode}
        className=""
        predictiveDraft={draft}
        onPredictiveDraftChange={(nextDraft) => {
          userEditedRef.current = true;
          setDraft(nextDraft);
        }}
        officialOnlyMetricIds={PREDICTIVE_OFFICIAL_ONLY_METRICS.map((metric) => metric.id)}
        evaluationModeLabel="预测控制模板评测"
        preferredControllerMethod={activeMethod}
      />
    </section>
  );
}
