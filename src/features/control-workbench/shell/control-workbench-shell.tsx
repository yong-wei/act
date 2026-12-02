'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import 'katex/dist/katex.min.css';
import { InlineMath } from 'react-katex';
import { Cloud, Plus, Settings2, Sparkles, X } from 'lucide-react';

import { AppShell } from '@/components/platform/app-shell';
import { describeExperienceLaunch } from '@/components/platform/platform-ui-contracts';
import { Button } from '@/components/ui/button';
import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import { JourneyCompanionBar } from '@/features/learning-path-v2/components/journey-companion-bar';
import {
  arenaMethodLabels,
  arenaWorkspaceLabels,
  formatArenaMetric,
} from '@/features/arena/display-labels';
import { ArenaWorkbenchSubmissionMount } from '@/features/arena/workbench/arena-workbench-submission-mount';
import type { PathBridgeContext } from '@/lib/path-bridge-v2';
import type { ControlWorkbenchResolutionResult, WorkbenchSessionContext } from '../types';
import type { WorkbenchDesignFlow, WorkbenchViewConfig, WorkbenchViewId } from '../contracts';
import {
  buildDefaultWorkbenchPanelInstances,
  buildWorkbenchPanelExplanations,
  buildWorkbenchPanelInstance,
  getPresetDefaultViewConfigs,
  getWorkbenchViewPlugin,
  keyedViewConfigsFromPanels,
  type WorkbenchPanelInstance,
} from '../views';
import { ClassicFourViewPreset } from '../presets/classic-four-view-preset';
import { BlackBoxIdentificationPreset } from '../presets/blackbox-identification-preset';
import {
  CompositeControlPreset,
  type PresetDraftSnapshotPayload,
} from '../presets/composite-control-preset';
import type { CompositeControlDraft } from '../presets/composite-control-draft';
import { PredictiveControlPreset } from '../presets/predictive-control-preset';
import type { PredictiveControlDraft } from '../presets/predictive-control-draft';
import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';
import { useWorkbenchCloudPersistence } from '../persistence/use-workbench-cloud-persistence';
import { WorkbenchSnapshotBar } from '../components/workbench-snapshot-bar';
import {
  getControlWorkbenchObjectGroups,
  selectControlWorkbenchObject,
  type WorkbenchObjectGroup,
  type WorkbenchObjectOption,
} from '../object-selection';
import { getControlWorkbenchLaunchKind, getControlWorkbenchReturnHref } from '../routing';
import { persistPathLaunchedControlWorkbenchRun } from '@/resources/simulations/persisted-run-client';
import type { ControlAnalysisRequest } from '@/resources/control-system/analysis/types';

function methodText(methods: string[]) {
  return methods.map((method) => arenaMethodLabels[method as keyof typeof arenaMethodLabels] ?? method).join('、');
}

function modeLabel(mode: string) {
  if (mode === 'assignment') return '作业模式';
  if (mode === 'challenge') return '挑战模式';
  if (mode === 'odyssey') return '奥德赛模式';
  return '自由探索模式';
}

function isSingleSelectionView(viewId: WorkbenchViewId) {
  return viewId === 'root-locus' || viewId === 'nyquist';
}

function createFallbackPanelConfig(
  viewId: WorkbenchViewId,
  session: WorkbenchSessionContext,
): WorkbenchViewConfig | null {
  const plugin = getWorkbenchViewPlugin(viewId);
  if (!plugin) return null;
  const selectedOptions = plugin.getOptions(session)
    .filter((option) => option.enabled)
    .slice(0, isSingleSelectionView(viewId) ? 1 : 3)
    .map((option) => option.id);
  return {
    id: viewId,
    title: plugin.title,
    enabled: true,
    selectedOptions,
  };
}

function getWorkbenchScopeKey(session: WorkbenchSessionContext) {
  const scope = 'taskId' in session
    ? `${session.taskId}:${'publicationId' in session ? session.publicationId : 'open'}`
    : `object:${'selectedObjectId' in session ? session.selectedObjectId : 'default'}`;
  return `${session.mode}:${session.defaultPreset}:${scope}`;
}

function getPanelStorageKey(session: WorkbenchSessionContext) {
  return `control-workbench-panels:${getWorkbenchScopeKey(session)}`;
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined;
}

function sanitizePanelList(raw: unknown, session: WorkbenchSessionContext): WorkbenchPanelInstance[] | null {
  if (!Array.isArray(raw)) return null;

  const allowedViews = new Set(session.allowedViews);
  const panels = raw.flatMap((item): WorkbenchPanelInstance[] => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Partial<WorkbenchPanelInstance>;
    if (typeof record.id !== 'string' || typeof record.viewId !== 'string') return [];
    const viewId = record.viewId as WorkbenchViewId;
    if (!allowedViews.has(viewId)) return [];

    const plugin = getWorkbenchViewPlugin(viewId);
    const availability = plugin?.getAvailability(session) ?? { available: true };
    if (!plugin || !availability.available) return [];

    const optionIds = new Set<string>(plugin.getOptions(session).map((option) => option.id));
    const selectedOptions = readStringArray(record.selectedOptions)?.filter((optionId) => optionIds.has(optionId));

    return [{
      id: record.id,
      viewId,
      title: typeof record.title === 'string' ? record.title : plugin.title,
      enabled: record.enabled !== false,
      selectedOptions,
      signalKinds: readStringArray(record.signalKinds) as WorkbenchPanelInstance['signalKinds'],
      signalSources: readStringArray(record.signalSources) as WorkbenchPanelInstance['signalSources'],
      settings: record.settings,
    }];
  });

  return panels.length ? panels : null;
}

function readStoredPanels(storageKey: string, session: WorkbenchSessionContext): WorkbenchPanelInstance[] | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    return sanitizePanelList(JSON.parse(raw), session);
  } catch {
    return null;
  }
}

function nextCustomPanelSequence(panels: WorkbenchPanelInstance[]) {
  return panels.reduce((max, panel) => {
    const match = panel.id.match(/-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0) + 1;
}

function objectOptionClass(option: WorkbenchObjectOption) {
  if (option.selected) {
    return 'border-primary bg-primary/10 text-foreground shadow-sm';
  }
  if (!option.compatible) {
    return 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 hover:border-amber-500';
  }
  return 'border-border bg-card/70 text-foreground hover:border-primary hover:bg-primary/5';
}

function ObjectLabels({ labels }: { labels: WorkbenchObjectOption['labels'] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {labels.map((label) => (
        <span
          key={`${label.label}:${label.value}`}
          className="inline-flex min-h-6 items-center rounded-md border border-border bg-background/80 px-2 text-[11px] font-medium text-subtle"
          aria-label={`${label.label}：${label.value}`}
        >
          {label.value}
        </span>
      ))}
    </div>
  );
}

function designStepStatusText(status: WorkbenchDesignFlow['steps'][number]['status']) {
  if (status === 'active') return '当前';
  if (status === 'locked') return '待解锁';
  return '可进入';
}

function designStepClass(status: WorkbenchDesignFlow['steps'][number]['status']) {
  if (status === 'active') {
    return 'border-primary bg-primary/10 text-foreground';
  }
  if (status === 'locked') {
    return 'border-border/70 bg-background/40 text-subtle opacity-75';
  }
  return 'border-border bg-card/70 text-foreground';
}

function WorkbenchDesignFlowSection({ flow }: { flow: WorkbenchDesignFlow }) {
  return (
    <section className="space-y-3" aria-label="设计流程">
      <div>
        <p className="text-xs font-medium text-primary">{flow.modeLabel} · {flow.contextLabel}</p>
        <h2 className="mt-1 text-sm font-semibold text-foreground">设计流程</h2>
      </div>
      <dl className="grid gap-2 text-xs">
        <div>
          <dt className="text-subtle">当前步骤</dt>
          <dd className="mt-0.5 font-medium text-foreground">{flow.currentStep.title}</dd>
        </div>
        <div>
          <dt className="text-subtle">下一行动</dt>
          <dd className="mt-0.5 text-foreground">{flow.nextAction}</dd>
        </div>
        <div>
          <dt className="text-subtle">对象边界</dt>
          <dd className="mt-0.5 text-foreground">{flow.objectLabel}</dd>
        </div>
        <div>
          <dt className="text-subtle">方法边界</dt>
          <dd className="mt-0.5 text-foreground">{flow.methodBoundary}</dd>
        </div>
      </dl>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {flow.steps.map((step, index) => (
          <li
            key={step.id}
            aria-current={step.status === 'active' ? 'step' : undefined}
            className={`rounded-md border px-3 py-2.5 ${designStepClass(step.status)}`}
          >
            <span className="text-[11px] font-medium opacity-80">{index + 1}. {designStepStatusText(step.status)}</span>
            <span className="mt-0.5 block text-xs font-semibold">{step.title}</span>
            <span className="mt-0.5 block text-[11px] leading-4 opacity-80">{step.description}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function WorkbenchObjectSelector({
  expanded,
  groups,
  onSelect,
  onToggle,
  selectionError,
}: {
  expanded: boolean;
  groups: WorkbenchObjectGroup[];
  onSelect: (objectId: string) => void;
  onToggle: () => void;
  selectionError: string | null;
}) {
  const selectedOption = groups.flatMap((group) => group.options).find((option) => option.selected);

  return (
    <section className="rounded-md border border-border bg-background/70 p-3 text-foreground" aria-label="对象选择">
      <button
        className="flex w-full items-start justify-between gap-3 text-left"
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span>
          <span className="block text-sm font-semibold">对象选择</span>
          <span className="mt-1 block text-xs text-subtle">{selectedOption?.name ?? '未选择对象'}</span>
        </span>
        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-border text-xs text-subtle">
          {expanded ? '收' : '展'}
        </span>
      </button>
      {selectedOption ? (
        <div className="mt-3">
          <ObjectLabels labels={selectedOption.labels} />
        </div>
      ) : null}
      {selectionError ? (
        <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200" role="status">
          {selectionError}
        </p>
      ) : null}
      {expanded ? (
        <div className="mt-4 space-y-4">
          {groups.map((group) => (
            <div key={group.id} className="space-y-2">
              <h3 className="text-xs font-semibold text-subtle">{group.label}</h3>
              <div className="grid gap-2">
                {group.options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-disabled={false}
                    data-incompatible={!option.compatible}
                    className={`rounded-md border p-3 text-left transition ${objectOptionClass(option)}`}
                    onClick={() => onSelect(option.id)}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{option.name}</span>
                      {option.selected ? <span className="text-xs font-medium text-primary">当前</span> : null}
                    </span>
                    <span className="mt-2 block text-xs leading-6">
                      {option.modelLatex ? <InlineMath math={option.modelLatex} /> : option.modelDisplay}
                    </span>
                    <span className="mt-2 block">
                      <ObjectLabels labels={option.labels} />
                    </span>
                    {!option.compatible && option.disabledReason ? (
                      <span className="mt-2 block text-xs text-amber-700 dark:text-amber-300">{option.disabledReason}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function buildWorkbenchQuickQuestions(session: WorkbenchSessionContext, taskTitle: string) {
  if (session.defaultPreset === 'blackbox-identification') {
    return [
      { label: '实验信号怎么选？', question: `在“${taskTitle}”黑箱任务中，阶跃和 PRBS 实验信号各自适合辨识哪些动态特性？` },
      { label: '预演和官方差异', question: '黑箱工作台的本地虚拟预演和官方隐藏评测为什么结果会有差异？' },
    ];
  }
  if (session.defaultPreset === 'composite-control') {
    return [
      { label: '前馈与局部反馈分工', question: `针对“${taskTitle}”，前置滤波、前馈补偿和局部反馈分别主要改善哪类响应指标？` },
      { label: '扰动补偿权衡', question: '提高扰动补偿强度时为什么可能增大控制能耗或峰值？' },
    ];
  }
  if (session.defaultPreset === 'predictive-control') {
    return [
      { label: '预测时域与控制时域', question: `在“${taskTitle}”中，预测时域与控制时域如何影响响应速度与输入饱和？` },
      { label: '鲁棒权重设置', question: '为什么需要结合多工况鲁棒性而不仅是标称超调量来选择控制器权重？' },
    ];
  }
  return [
    { label: '多视图联动诊断', question: `结合“${taskTitle}”的时域与频域曲线，应该先看哪一项裕度或极点来定位不足？` },
    { label: '校正参数调优方向', question: '如何判断当前方案是需要加快响应还是增大阻尼与相位裕度？' },
  ];
}

function ResolvedControlWorkbenchShell({
  session: initialSession,
  accountHref,
  isAuthenticated = false,
  pathLaunchContext,
}: {
  session: WorkbenchSessionContext;
  accountHref?: string;
  isAuthenticated?: boolean;
  pathLaunchContext?: PathBridgeContext | null;
}) {
  const ai = useOptionalGlobalAI();
  const [session, setSession] = useState<WorkbenchSessionContext>(initialSession);
  const [objectSelectorExpanded, setObjectSelectorExpanded] = useState(false);
  const [objectSelectionError, setObjectSelectionError] = useState<string | null>(null);
  const defaultViewConfigs = useMemo(() => getPresetDefaultViewConfigs(session.defaultPreset), [session.defaultPreset]);
  const objectGroups = useMemo(() => getControlWorkbenchObjectGroups(session), [session]);
  const defaultPanelInstances = useMemo(() => buildDefaultWorkbenchPanelInstances(session), [session]);
  const scopeKey = useMemo(() => getWorkbenchScopeKey(session), [session]);
  const storageKey = useMemo(() => getPanelStorageKey(session), [session]);
  const [panels, setPanels] = useState<WorkbenchPanelInstance[]>(() => defaultPanelInstances);
  const [panelSequence, setPanelSequence] = useState(1);
  const [hydratedStorageKey, setHydratedStorageKey] = useState<string | null>(null);
  const cloudRestoredKeyRef = useRef<string | null>(null);

  const [snapshotPayload, setSnapshotPayload] = useState<PresetDraftSnapshotPayload | null>(null);
  const snapshotPayloadRef = useRef<PresetDraftSnapshotPayload | null>(null);
  snapshotPayloadRef.current = snapshotPayload;
  const panelsRef = useRef<WorkbenchPanelInstance[]>(panels);
  panelsRef.current = panels;
  const [restoredDraft, setRestoredDraft] = useState<{ version: number; draft: Record<string, string> } | null>(null);

  const objectId = 'selectedObjectId' in session
    ? session.selectedObjectId
    : ('object' in session ? session.object.id : null);
  const taskId = 'taskId' in session ? session.taskId : null;

  const cloud = useWorkbenchCloudPersistence({
    scopeKey,
    preset: session.defaultPreset,
    objectId,
    taskId,
    cloudEnabled: isAuthenticated,
  });

  const viewConfigs = useMemo(() => keyedViewConfigsFromPanels(panels, defaultViewConfigs), [defaultViewConfigs, panels]);
  const taskTitle = 'task' in session ? session.task.title : '综合仿真工作台';
  const objectName = session.officialTarget?.hiddenTarget
    ? '隐藏对象（不公开模型）'
    : ('object' in session ? session.object.name : '未绑定官方对象');
  const workspaceLabel = 'recommendedWorkspaceMode' in session
    ? arenaWorkspaceLabels[session.recommendedWorkspaceMode]
    : '自由探索';
  const metricNames = 'metricProfile' in session
    ? session.metricProfile.rankingMetrics.map((metric) => formatArenaMetric(metric.id, metric)).join('、')
    : '本地观察指标';
  const showClassicPreset = session.defaultPreset === 'classic-whitebox' || session.defaultPreset === 'free-explore';
  const showBlackBoxPreset = session.defaultPreset === 'blackbox-identification' && 'taskId' in session;
  const showCompositePreset = session.defaultPreset === 'composite-control' && 'taskId' in session;
  const showPredictivePreset = session.defaultPreset === 'predictive-control' && 'taskId' in session;
  const showArenaSubmissionMount = 'recommendedWorkspaceMode' in session
    && session.defaultPreset !== 'classic-whitebox'
    && session.defaultPreset !== 'blackbox-identification'
    && session.defaultPreset !== 'composite-control'
    && session.defaultPreset !== 'predictive-control';
  const availablePanelPlugins = session.allowedViews
    .map((viewId) => getWorkbenchViewPlugin(viewId))
    .filter((plugin): plugin is NonNullable<typeof plugin> => {
      if (!plugin) return false;
      return plugin.getAvailability(session).available;
    });
  const showObjectSelector = session.mode === 'explore';
  const launchKind = getControlWorkbenchLaunchKind(session);
  const launchDescription = describeExperienceLaunch(launchKind);
  const persistedPathRun = useRef(false);

  const persistPathLaunchedAnalysis = useCallback((input: { request: ControlAnalysisRequest }) => {
    setSnapshotPayload({
      draft: { structures: input.request.structures },
      controllerSpec: { method: 'classic', structures: input.request.structures },
      metricsSummary: {},
    });
    if (!pathLaunchContext || persistedPathRun.current) return;
    persistedPathRun.current = true;
    void persistPathLaunchedControlWorkbenchRun({
      pathId: pathLaunchContext.pathId,
      nodeId: pathLaunchContext.nodeId,
      request: input.request,
    });
  }, [pathLaunchContext]);

  const saveCloudState = cloud.saveState;
  const handleSnapshotDataChange = useCallback((payload: PresetDraftSnapshotPayload) => {
    snapshotPayloadRef.current = payload;
    setSnapshotPayload(payload);
    if (!payload.isUserEdit) return;
    saveCloudState({
      layoutConfig: { panels: panelsRef.current },
      controllerDraft: payload.draft,
      lastRunSummary: payload.metricsSummary,
    });
  }, [saveCloudState]);

  const returnHref = pathLaunchContext?.returnHref ?? getControlWorkbenchReturnHref(session);
  const missionDataState = 'taskId' in session ? 'available' : 'missing-task-context';
  const evidenceStatus = session.submissionPolicy.officialEvaluationEnabled
    ? '可提交到官方评价，合格证据将回流学习记录'
    : session.submissionPolicy.disabledReason;

  const selectObject = (nextObjectId: string) => {
    const result = selectControlWorkbenchObject(session, nextObjectId);
    setSession(result.session);
    setObjectSelectionError(result.error ?? null);
  };

  useEffect(() => {
    const restoredPanels = readStoredPanels(storageKey, session) ?? buildDefaultWorkbenchPanelInstances(session);
    setPanels(restoredPanels);
    setPanelSequence(nextCustomPanelSequence(restoredPanels));
    setHydratedStorageKey(storageKey);
  }, [session, storageKey]);

  useEffect(() => {
    setRestoredDraft(null);
    setSnapshotPayload(null);
    snapshotPayloadRef.current = null;
  }, [scopeKey]);

  useEffect(() => {
    if (!cloud.cloudState || cloud.cloudState.scopeKey !== scopeKey || cloudRestoredKeyRef.current === scopeKey) {
      return;
    }
    cloudRestoredKeyRef.current = scopeKey;
    const cloudPanels = sanitizePanelList(
      (cloud.cloudState.layoutConfig as { panels?: unknown })?.panels,
      session,
    );
    if (cloudPanels) {
      setPanels(cloudPanels);
      setPanelSequence(nextCustomPanelSequence(cloudPanels));
    }
    const draftEntries = Object.entries(cloud.cloudState.controllerDraft ?? {}).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    );
    if (draftEntries.length > 0) {
      setRestoredDraft({
        version: Date.now(),
        draft: Object.fromEntries(draftEntries),
      });
    }
  }, [cloud.cloudState, scopeKey, session]);

  useEffect(() => {
    if (hydratedStorageKey !== storageKey || typeof window === 'undefined') return;
    window.sessionStorage.setItem(storageKey, JSON.stringify(panels));
  }, [hydratedStorageKey, panels, storageKey]);

  const updateAiContext = ai?.updatePageContext;
  const clearAiContext = ai?.clearDynamicPageContext;
  const currentStepId = session.designFlow.currentStep.id;
  const isBlackBoxTarget = Boolean(session.officialTarget?.hiddenTarget);
  const workbenchUrl = taskId
    ? `/interactive-learning/control-workbench?arenaTask=${encodeURIComponent(taskId)}`
    : '/interactive-learning/control-workbench';

  useEffect(() => {
    if (!updateAiContext) return;
    updateAiContext({
      courseId: 'interactive',
      courseTitle: '控制工作台',
      pageType: 'practice',
      stepId: '/interactive-learning/control-workbench',
      url: workbenchUrl,
      topic: `${taskTitle} · ${currentStepId}`,
      learningObjectives: [session.designFlow.currentStep.description],
      knowledgeType: 'C',
      quickQuestions: buildWorkbenchQuickQuestions(session, taskTitle),
      assistantEntryPoint: null,
      systemPromptExtension: isBlackBoxTarget
        ? '当前为黑箱辨识挑战工作台：严禁推断、泄露或伪造隐藏船舶对象传递函数参数与隐藏评测工况数值。'
        : '当前为控制工作台设计会话：围绕频域裕度、阶跃超调、调节时间与控制代价进行苏格拉底式启发。',
    });
    return () => {
      clearAiContext?.();
    };
  }, [clearAiContext, currentStepId, isBlackBoxTarget, session, taskTitle, updateAiContext, workbenchUrl]);

  const resetPanels = () => {
    const nextPanels = buildDefaultWorkbenchPanelInstances(session);
    setPanels(nextPanels);
    cloud.saveState({ layoutConfig: { panels: nextPanels } });
  };

  const resetPanel = (panel: WorkbenchPanelInstance) => {
    const fallback = defaultPanelInstances.find((item) => item.viewId === panel.viewId);
    if (!fallback) return;
    setPanels((current) => {
      const next = current.map((item) => (
        item.id === panel.id ? { ...fallback, id: panel.id } : item
      ));
      cloud.saveState({ layoutConfig: { panels: next } });
      return next;
    });
  };

  const addPanel = (viewId: WorkbenchViewId) => {
    const plugin = getWorkbenchViewPlugin(viewId);
    const availability = plugin?.getAvailability(session) ?? { available: true };
    if (!plugin || !availability.available) return;

    const fallback = defaultViewConfigs.find((config) => config.id === viewId)
      ?? createFallbackPanelConfig(viewId, session);
    if (!fallback) return;

    const nextId = `panel-custom-${viewId}-${panelSequence}`;
    setPanelSequence((current) => current + 1);
    setPanels((current) => {
      const next = [
        ...current,
        buildWorkbenchPanelInstance({
          ...fallback,
          enabled: true,
          title: plugin.title,
          selectedOptions: fallback.selectedOptions ? [...fallback.selectedOptions] : undefined,
        }, nextId),
      ];
      cloud.saveState({ layoutConfig: { panels: next } });
      return next;
    });
  };

  const removePanel = (panelId: string) => {
    setPanels((current) => {
      if (current.length <= 1) return current;
      const next = current.filter((panel) => panel.id !== panelId);
      cloud.saveState({ layoutConfig: { panels: next } });
      return next;
    });
  };

  const updatePanelSelectedOptions = (panelId: string, selectedOptions: string[]) => {
    setPanels((current) => {
      const next = current.map((panel) => (
        panel.id === panelId ? { ...panel, selectedOptions } : panel
      ));
      cloud.saveState({ layoutConfig: { panels: next } });
      return next;
    });
  };

  const handleSaveSnapshot = async (name: string) => {
    const activePayload = snapshotPayloadRef.current ?? snapshotPayload;
    const spec = activePayload?.controllerSpec ?? {
      method: session.defaultPreset,
      draft: {},
    };
    await cloud.createSnapshot({
      name,
      controllerSpec: spec,
      metricsSummary: activePayload?.metricsSummary ?? {},
    });
  };

  const handleRestoreSnapshot = (snapshot: ControlWorkbenchSnapshotRecord) => {
    const rawParams = (snapshot.controllerSpec as { params?: unknown })?.params;
    const paramsSource = rawParams && typeof rawParams === 'object' ? rawParams : snapshot.controllerSpec;
    if (!paramsSource || typeof paramsSource !== 'object') return;
    const stringDraft: Record<string, string> = {};
    for (const [key, val] of Object.entries(paramsSource as Record<string, unknown>)) {
      if (typeof val === 'string') {
        stringDraft[key] = val;
      } else if (typeof val === 'number' && Number.isFinite(val)) {
        stringDraft[key] = String(val);
      }
    }
    if (Object.keys(stringDraft).length > 0) {
      setRestoredDraft((prev) => ({
        version: (prev?.version ?? 0) + 1,
        draft: stringDraft,
      }));
    }
  };

  const renderPanelConfiguration = (panel: WorkbenchPanelInstance) => {
    const plugin = getWorkbenchViewPlugin(panel.viewId);
    const availability = plugin?.getAvailability(session) ?? { available: true };
    const explanations = buildWorkbenchPanelExplanations(session, panel);
    return (
      <article key={panel.id} className="rounded-lg border border-border/70 bg-background/60 p-3" data-workbench-panel-config-id={panel.id}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-foreground">{panel.title}</p>
            <p className="mt-1 text-xs text-subtle">{availability.available ? plugin?.title ?? panel.viewId : availability.reason}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              className="btn-ghost-themed inline-flex h-8 w-8 items-center justify-center rounded-lg border p-0"
              type="button"
              onClick={() => resetPanel(panel)}
              aria-label={`重置 ${panel.title}`}
              title="重置默认"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              className="btn-ghost-themed inline-flex h-8 w-8 items-center justify-center rounded-lg border p-0 disabled:opacity-40"
              type="button"
              disabled={panels.length <= 1}
              onClick={() => removePanel(panel.id)}
              aria-label={`删除 ${panel.title}`}
              title="删除面板"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="mt-2.5 text-xs text-subtle">每个面板的配置在对应面板标题区调整。</p>
        {explanations.length > 0 ? (
          <div className="mt-2.5 space-y-2 border-t border-border/70 pt-2.5">
            <p className="text-xs font-semibold text-foreground">设计证据说明</p>
            {explanations.map((item) => (
              <div key={item.id} className="space-y-1 text-xs leading-5">
                <p className="font-medium text-foreground">{item.title}</p>
                <p className="text-subtle">{item.summary}</p>
                <p className="text-subtle">依据：{item.evidenceBasis.join(' / ')}</p>
                <p className="text-primary">{item.boundary}</p>
              </div>
            ))}
          </div>
        ) : null}
      </article>
    );
  };

  return (
    <AppShell
      viewerRole="student"
      accountHref={accountHref}
      title="控制工作台"
      subtitle={taskTitle}
      activeHref="/interactive-learning/control-workbench"
      sidebarMode="collapsible"
      journeyControl={<JourneyCompanionBar />}
      breadcrumbs={[
        { label: '首页', href: '/' },
        { label: '竞技场', href: returnHref.startsWith('/arena') ? '/arena' : undefined },
        { label: '控制工作台' },
      ].filter((item) => item.href !== undefined || item.label !== '竞技场')}
    >
      <section
        className="min-h-screen text-foreground"
        data-commercial-workspace="control-workbench"
        data-task-workspace-archetype="engineering-analysis"
        data-product-design-handoff-source="artifacts/product-design-audits/virtual-simulation-2026-06-13/design-handoff.md"
        data-product-design-concept-reference="concept-3-learning-mission-studio"
        data-learning-mission-semantics="objective-task-chain-evidence-next-action"
        data-learning-mission-data-state={missionDataState}
        data-launch-provenance={launchKind}
        data-return-target={returnHref}
      >
        <section className="border-b border-border/70 bg-card/80 px-4 py-4 sm:px-6 lg:px-8" data-commercial-workspace-zone="context-strip">
          <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-medium text-primary">
                  {session.mode === 'explore' ? modeLabel(session.mode) : `${modeLabel(session.mode)} · ${workspaceLabel}`}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/70 px-2.5 py-0.5 text-subtle">
                  <Cloud className="h-3 w-3 text-primary" />
                  {cloud.syncStatusLabel}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-normal sm:text-3xl">{taskTitle}</h1>
              <p className="mt-1.5 text-sm text-subtle">
                对象：{objectName} · {launchDescription.label}：{launchDescription.summary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ai ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => ai.openSidebar()}
                  className="gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  问控灵助手
                </Button>
              ) : null}
              <Link
                className="btn-ghost-themed inline-flex h-9 items-center justify-center rounded-lg border px-3.5 text-sm"
                href={returnHref}
                data-control-workbench-local-command="contextual-return"
                data-primary-route-local-command-zone="control-workbench-context-strip"
              >
                {'taskId' in session ? '返回挑战详情' : '返回跨域探索'}
              </Link>
            </div>
          </div>
        </section>

        <section className="grid w-full gap-5 px-4 py-5 sm:px-6 lg:px-8">
          <div className="grid gap-5 xl:grid-cols-[310px_minmax(0,1fr)] xl:items-start">
            <div
              className="grid min-h-[360px] gap-4 xl:order-2"
              data-commercial-workspace-zone="instrument-area"
              data-primary-instrument-entry="control-workbench"
            >
              <section
                className="surface-card rounded-lg p-4"
                data-current-workspace-step={session.designFlow.currentStep.id}
                data-primary-view-entry="control-workbench-instrument"
                data-concept-3-acceptance-sample="control-workbench"
              >
                <div className="grid gap-3 text-sm md:grid-cols-4">
                  <div>
                    <p className="text-subtle">当前目标</p>
                    <p className="mt-1 font-medium text-foreground">{session.designFlow.currentStep.description}</p>
                  </div>
                  <div>
                    <p className="text-subtle">任务链</p>
                    <p className="mt-1 font-medium text-foreground">{session.designFlow.currentStep.title}</p>
                  </div>
                  <div>
                    <p className="text-subtle">下一行动</p>
                    <p className="mt-1 text-foreground">{session.designFlow.nextAction}</p>
                  </div>
                  <div>
                    <p className="text-subtle">证据状态</p>
                    <p className="mt-1 text-foreground">{evidenceStatus}</p>
                  </div>
                </div>
              </section>

              {session.mode === 'explore' ? null : (
                <p className="surface-card rounded-lg px-4 py-3 text-xs leading-5 text-subtle">
                  已载入本次任务的对象、评价指标、允许方法和提交要求，可在主画布中实时调参并提交验证。
                </p>
              )}

              {showClassicPreset ? (
                <ClassicFourViewPreset
                  session={session}
                  viewConfigs={viewConfigs}
                  panelInstances={panels}
                  onPanelSelectedOptionsChange={updatePanelSelectedOptions}
                  onGovernedAnalysisReady={pathLaunchContext ? persistPathLaunchedAnalysis : undefined}
                />
              ) : null}
              {showBlackBoxPreset ? (
                <BlackBoxIdentificationPreset
                  session={session}
                  panelInstances={panels}
                  externalDraft={restoredDraft?.draft}
                  externalDraftVersion={restoredDraft?.version}
                  onSnapshotDataChange={handleSnapshotDataChange}
                />
              ) : null}
              {showCompositePreset ? (
                <CompositeControlPreset
                  session={session}
                  panelInstances={panels}
                  externalDraft={restoredDraft?.draft as Partial<CompositeControlDraft> | undefined}
                  externalDraftVersion={restoredDraft?.version}
                  compareSnapshot={cloud.selectedCompareSnapshot}
                  onSnapshotDataChange={handleSnapshotDataChange}
                />
              ) : null}
              {showPredictivePreset ? (
                <PredictiveControlPreset
                  session={session}
                  panelInstances={panels}
                  externalDraft={restoredDraft?.draft as Partial<PredictiveControlDraft> | undefined}
                  externalDraftVersion={restoredDraft?.version}
                  compareSnapshot={cloud.selectedCompareSnapshot}
                  onSnapshotDataChange={handleSnapshotDataChange}
                />
              ) : null}
              {showArenaSubmissionMount && 'recommendedWorkspaceMode' in session ? (
                <ArenaWorkbenchSubmissionMount
                  workspaceMode={session.recommendedWorkspaceMode}
                  className="mt-2"
                />
              ) : null}
            </div>

            <aside className="grid gap-3 xl:order-1 xl:sticky xl:top-4" data-workspace-mobile-sheets="secondary-controls">
              <details className="surface-card rounded-lg p-3.5" data-workspace-mobile-sheet="design-flow" open>
                <summary className="cursor-pointer text-sm font-semibold text-foreground">设计流程与边界</summary>
                <div className="mt-3">
                  <WorkbenchDesignFlowSection flow={session.designFlow} />
                </div>
              </details>

              {showObjectSelector ? (
                <details className="surface-card rounded-lg p-3.5" data-workspace-mobile-sheet="object-selection" open>
                  <summary className="cursor-pointer text-sm font-semibold text-foreground">对象选择</summary>
                  <div className="mt-3">
                    <WorkbenchObjectSelector
                      expanded={objectSelectorExpanded}
                      groups={objectGroups}
                      onSelect={selectObject}
                      onToggle={() => setObjectSelectorExpanded((current) => !current)}
                      selectionError={objectSelectionError}
                    />
                  </div>
                </details>
              ) : null}

              <WorkbenchSnapshotBar
                syncMode={cloud.syncMode}
                syncStatusLabel={cloud.syncStatusLabel}
                snapshots={cloud.snapshots}
                selectedCompareSnapshotId={cloud.selectedCompareSnapshotId}
                canSaveCurrent={true}
                onSaveSnapshot={handleSaveSnapshot}
                onRestoreSnapshot={handleRestoreSnapshot}
                onSelectCompare={cloud.setSelectedCompareSnapshotId}
                onTogglePin={cloud.togglePinSnapshot}
                onDeleteSnapshot={cloud.deleteSnapshot}
              />

              <details
                className="surface-card rounded-lg p-3.5"
                data-workspace-mobile-sheet="panel-setup"
                data-commercial-workspace-zone="command-bar"
              >
                <summary className="cursor-pointer text-sm font-semibold text-foreground">面板布置与添加面板</summary>
                <p className="mt-2.5 text-xs text-subtle">可以添加允许的面板；每个面板的配置在对应面板标题区调整。</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {availablePanelPlugins.map((plugin) => (
                    <button
                      key={plugin.id}
                      className="btn-ghost-themed inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs"
                      type="button"
                      onClick={() => addPanel(plugin.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      添加{plugin.title}
                    </button>
                  ))}
                  <button
                    className="btn-ghost-themed inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs"
                    type="button"
                    onClick={resetPanels}
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    重置默认
                  </button>
                </div>
                <div className="mt-3 grid gap-2.5">
                  {panels.map(renderPanelConfiguration)}
                </div>
              </details>
            </aside>
          </div>

          <details
            className="surface-card rounded-lg p-4"
            data-workspace-mobile-sheet="evidence-rail"
            data-commercial-workspace-zone="evidence-rail"
            data-evidence-flow-target="/profile/evidence"
            open
          >
            <summary className="cursor-pointer text-base font-semibold text-foreground">会话状态与证据流</summary>
            <dl className="mt-3 grid gap-3 text-sm md:grid-cols-4">
              <div>
                <dt className="text-subtle">允许方法</dt>
                <dd className="mt-1 text-foreground">{methodText(session.allowedMethods)}</dd>
              </div>
              <div>
                <dt className="text-subtle">指标</dt>
                <dd className="mt-1 text-foreground">{metricNames}</dd>
              </div>
              <div>
                <dt className="text-subtle">提交状态</dt>
                <dd className="mt-1 text-foreground">
                  {session.submissionPolicy.officialEvaluationEnabled
                    ? '提交结果进入竞技场官方评价；可用证据将回流到学习记录。'
                    : session.submissionPolicy.disabledReason}
                </dd>
              </div>
              {'publicationId' in session ? (
                <div>
                  <dt className="text-subtle">作业发布</dt>
                  <dd className="mt-1 text-foreground">{session.publicationId}</dd>
                </div>
              ) : null}
            </dl>
          </details>

          <details
            className="surface-card rounded-lg p-4"
            data-workspace-mobile-sheet="support"
            data-commercial-workspace-zone="support-drawer"
          >
            <summary className="cursor-pointer text-base font-semibold text-foreground">支持与说明</summary>
            <p className="mt-2 text-sm leading-6 text-subtle">
              可用面板、能否提交官方评价由当前任务决定；已登录用户的工作台布置与方案快照会同步到云端，未登录访客则临时保存在本次浏览器会话中。
            </p>
          </details>

          <div className="sr-only" data-task-workspace-zone="floating-dock-safe-area">
            全局浮动控件避让主仪表、提交按钮和本地工具。
          </div>
        </section>
      </section>
    </AppShell>
  );
}

export function ControlWorkbenchShell({
  result,
  accountHref,
  isAuthenticated = false,
  pathLaunchContext,
}: {
  result: ControlWorkbenchResolutionResult;
  accountHref?: string;
  isAuthenticated?: boolean;
  pathLaunchContext?: PathBridgeContext | null;
}) {
  if (!result.ok) {
    return (
      <main className="min-h-screen bg-background px-6 py-10 text-foreground">
        <div className="surface-card w-full rounded-lg border border-platform-evidence-unsupported bg-platform-surface p-6">
          <p className="text-sm text-platform-evidence-unsupported">无法解析竞技场挑战</p>
          <h1 className="mt-2 text-2xl font-semibold">工作台上下文不可用</h1>
          <p className="mt-3 text-sm leading-6 text-platform-fg-secondary">{result.error.message}</p>
          <Link className="mt-5 inline-flex text-sm font-medium text-platform-evidence-unsupported underline" href="/arena">
            返回竞技场大厅
          </Link>
        </div>
      </main>
    );
  }

  return (
    <ResolvedControlWorkbenchShell
      key={getPanelStorageKey(result.session)}
      session={result.session}
      accountHref={accountHref}
      isAuthenticated={isAuthenticated}
      pathLaunchContext={pathLaunchContext}
    />
  );
}
