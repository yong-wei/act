'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Database, EyeOff, Radar, Save, Send } from 'lucide-react';

import { buildArenaLeaderboard } from '@/features/arena/leaderboards/leaderboard';
import { ArenaPersonalFeedback } from '@/features/arena/student/arena-personal-feedback';
import { sendArenaCoreEvent } from '@/features/arena/telemetry';
import type {
  ArenaBlackBoxExperimentDataset,
  ArenaBlackBoxSignalType,
  ArenaVirtualSimulationPreviewRun,
  StoredArenaIdentificationModel,
} from '@/features/arena/blackbox/contracts';
import {
  buildBlackBoxExperimentBudgetCoverageEvidence,
  buildBlackBoxNominalModelConfidenceEvidence,
  type ArenaBlackBoxExperimentBudget,
  type BlackBoxExperimentBudgetCoverageEvidence,
  type BlackBoxNominalModelConfidenceEvidence,
} from '@/features/arena/blackbox/engineering-evidence';
import { buildBlackBoxControlArtifactFromParams } from '@/features/arena/submissions/blackbox-artifact-builder';
import { hashControllerArtifact } from '@/features/arena/submissions/artifact-hash';
import {
  ARENA_CRUISE_ROLL_PREVIEW_MODEL_ID,
  ARENA_CRUISE_ROLL_PREVIEW_SAMPLE_TIME,
  ARENA_CRUISE_ROLL_PREVIEW_STEPS,
} from '@/lib/control-engine';
import {
  computeArenaVirtualPreviewBrowser,
  isBrowserControlEngineReady,
  preloadBrowserControlEngine,
} from '@/lib/control-engine/client';
import type { ArenaSubmissionRecord } from '@/features/arena/submissions/types';
import type { ChallengeTask } from '@/features/arena/types';
import { useArenaOfficialSubmissionPathSync } from '@/features/arena/arena-official-submission-sync';
import type {
  NominalModelArtifact,
  WorkbenchSessionContext,
  WorkbenchViewId,
} from '../contracts';
import type { WorkbenchPanelInstance } from '../views';
import { WorkbenchCurveChart } from '../components/workbench-curve-chart';
import { WorkbenchMetricStrip } from '../components/workbench-metric-strip';
import type { PresetDraftSnapshotPayload } from './composite-control-preset';

type ExperimentDatasetResponse = ArenaBlackBoxExperimentDataset & {
  id: string;
  registeredModel: StoredArenaIdentificationModel;
};
const BLACKBOX_PREVIEW_VISIBLE_METRIC_IDS = new Set(['trackingError', 'controlEnergy']);

interface BlackBoxIdentificationPanelProps {
  task: ChallengeTask;
  initialSubmissions: ArenaSubmissionRecord[];
  publicationId?: string;
  viewerUserId?: string;
  officialTargetHidden?: boolean;
  panelInstances?: WorkbenchPanelInstance[];
  externalDraft?: Record<string, string> | null;
  externalDraftVersion?: number;
  onSnapshotDataChange?: (payload: PresetDraftSnapshotPayload) => void;
}

function qualityStatus(value: number): NominalModelArtifact['validationMetrics'][number]['status'] {
  if (value >= 0.78) return 'pass';
  if (value >= 0.55) return 'warning';
  return 'fail';
}

export function buildClientNominalModelFromDataset(
  dataset: ExperimentDatasetResponse,
  now = new Date().toISOString(),
): NominalModelArtifact {
  const identificationModelId = dataset.registeredModel.id;

  return {
    id: `nominal-model:${identificationModelId}`,
    sourceObjectId: dataset.objectId,
    sourceDatasetHash: dataset.datasetHash,
    sourceExperimentId: dataset.id,
    sourceVisibility: 'black-box',
    modelType: 'data-driven',
    representation: {
      kind: 'data-driven',
      modelRef: identificationModelId,
      summary: `学生名义模型，来源于 ${dataset.samples.length} 个黑箱实验采样点。`,
    },
    validationMetrics: [
      {
        id: 'data-quality',
        label: '名义模型数据质量',
        value: dataset.registeredModel.validationSummary.dataQuality,
        status: qualityStatus(dataset.registeredModel.validationSummary.dataQuality),
      },
      {
        id: 'input-energy',
        label: '实验输入能量',
        value: dataset.summary.inputEnergy,
        status: 'unknown',
      },
    ],
    createdAt: now,
    notes: '学生名义模型用于工作台绘图、预演和控制器草稿，不代表官方隐藏对象。',
  };
}

function nominalModelId(model: NominalModelArtifact) {
  const representation = model.representation;
  if ('modelRef' in representation) return representation.modelRef;
  return model.id;
}

function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs text-subtle">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputMode="decimal"
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary"
      />
    </label>
  );
}

function BlackBoxExperimentEvidence({
  evidence,
}: {
  evidence: BlackBoxExperimentBudgetCoverageEvidence;
}) {
  return (
    <div className="mt-4 grid gap-2 rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs text-foreground">
      <div className="font-medium text-primary">实验预算与覆盖证据</div>
      <div className="text-subtle">{evidence.summary}</div>
      <div className="text-subtle">
        信号 {evidence.signalType} · 输入覆盖 {evidence.inputRange.toFixed(2)} · 输出覆盖 {evidence.outputRange.toFixed(2)}
      </div>
      {evidence.suggestions.length > 0 ? (
        <div className="text-primary">{evidence.suggestions[0]}</div>
      ) : null}
    </div>
  );
}

function BlackBoxNominalEvidence({
  evidence,
}: {
  evidence: BlackBoxNominalModelConfidenceEvidence;
}) {
  return (
    <div className="mt-4 grid gap-2 rounded-lg border border-border bg-background/60 p-3 text-xs text-subtle">
      <div className="font-medium text-foreground">名义模型置信度与预演偏差</div>
      <div>{evidence.summary}</div>
      <div>{evidence.boundaryNote}</div>
      {evidence.suggestions.length > 0 ? (
        <div className="text-amber-700 dark:text-amber-300">{evidence.suggestions[0]}</div>
      ) : null}
    </div>
  );
}

function activePanelLabels(panelInstances?: WorkbenchPanelInstance[]) {
  return panelInstances
    ?.filter((panel) => panel.enabled)
    .map((panel) => panel.title) ?? [];
}

function isBlackBoxWorkbenchOptionSelected(
  panelInstances: WorkbenchPanelInstance[] | undefined,
  viewId: WorkbenchViewId,
  optionId: string,
) {
  const panels = panelInstances?.filter((panel) => panel.enabled && panel.viewId === viewId) ?? [];
  return panels.some((panel) => !panel.selectedOptions || panel.selectedOptions.includes(optionId));
}

function getBlackBoxOfficialOnlyMetricIds(task: ChallengeTask) {
  return task.primaryMetrics.filter((metricId) => !BLACKBOX_PREVIEW_VISIBLE_METRIC_IDS.has(metricId));
}

export function BlackBoxIdentificationPanel({
  task,
  initialSubmissions,
  publicationId,
  viewerUserId,
  officialTargetHidden = true,
  panelInstances,
  externalDraft,
  externalDraftVersion,
  onSnapshotDataChange,
}: BlackBoxIdentificationPanelProps) {
  const pathSync = useArenaOfficialSubmissionPathSync(task.id);
  const [submissions, setSubmissions] = useState<ArenaSubmissionRecord[]>(initialSubmissions);
  const [signalType, setSignalType] = useState<ArenaBlackBoxSignalType>('step');
  const [amplitude, setAmplitude] = useState('0.8');
  const [duration, setDuration] = useState('8');
  const [sampleTime, setSampleTime] = useState('0.2');
  const [identificationQuality, setIdentificationQuality] = useState('0.82');
  const [experimentCount, setExperimentCount] = useState('6');
  const [controllerGain, setControllerGain] = useState('1.6');
  const [dampingCompensation, setDampingCompensation] = useState('0.72');
  const [energyBudget, setEnergyBudget] = useState('12');
  const [latestDataset, setLatestDataset] = useState<ExperimentDatasetResponse | null>(null);
  const [latestBudget, setLatestBudget] = useState<ArenaBlackBoxExperimentBudget | null>(null);
  const [nominalModel, setNominalModel] = useState<NominalModelArtifact | null>(null);
  const [previewRun, setPreviewRun] = useState<(ArenaVirtualSimulationPreviewRun & { id: string }) | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitInFlightRef = useRef(false);
  const submitAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const userEditedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      submitAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!externalDraft) return;
    userEditedRef.current = false;
    if (typeof externalDraft.identificationQuality === 'string') setIdentificationQuality(externalDraft.identificationQuality);
    if (typeof externalDraft.experimentCount === 'string') setExperimentCount(externalDraft.experimentCount);
    if (typeof externalDraft.controllerGain === 'string') setControllerGain(externalDraft.controllerGain);
    if (typeof externalDraft.dampingCompensation === 'string') setDampingCompensation(externalDraft.dampingCompensation);
    if (typeof externalDraft.energyBudget === 'string') setEnergyBudget(externalDraft.energyBudget);
  }, [externalDraft, externalDraftVersion]);

  useEffect(() => {
    if (!onSnapshotDataChange) return;
    onSnapshotDataChange({
      draft: {
        identificationQuality,
        experimentCount,
        controllerGain,
        dampingCompensation,
        energyBudget,
      },
      controllerSpec: {
        method: 'black-box-control',
        params: {
          identificationQuality: Number(identificationQuality),
          experimentCount: Number(experimentCount),
          controllerGain: Number(controllerGain),
          dampingCompensation: Number(dampingCompensation),
          energyBudget: Number(energyBudget),
        },
      },
      metricsSummary: previewRun
        ? {
            trackingError: previewRun.summary.trackingError,
            maxDeviation: previewRun.summary.maxDeviation,
            controlEnergy: previewRun.summary.controlEnergy,
            safetyViolations: previewRun.summary.safetyViolations,
          }
        : {},
      isUserEdit: userEditedRef.current,
    });
  }, [
    controllerGain,
    dampingCompensation,
    energyBudget,
    experimentCount,
    identificationQuality,
    onSnapshotDataChange,
    previewRun,
  ]);
  const personalSubmissions = viewerUserId
    ? submissions.filter((submission) => submission.userId === viewerUserId)
    : [];
  const latest = personalSubmissions[personalSubmissions.length - 1];
  const leaderboard = buildArenaLeaderboard(submissions, {
    taskId: task.id,
    type: task.leaderboardTypes.includes('method') ? 'method' : 'main',
    method: task.leaderboardTypes.includes('method') ? 'black-box-control' : undefined,
  });
  const viewLabels = activePanelLabels(panelInstances);
  const showExperimentDataset = isBlackBoxWorkbenchOptionSelected(
    panelInstances,
    'experiment-dataset',
    'persisted-experiment-dataset',
  );
  const showIdentificationModel = isBlackBoxWorkbenchOptionSelected(
    panelInstances,
    'identification',
    'student-nominal-model',
  );
  const showNominalResponse = isBlackBoxWorkbenchOptionSelected(
    panelInstances,
    'response-comparison',
    'nominal-model-response',
  );
  const showPreviewResponse = isBlackBoxWorkbenchOptionSelected(
    panelInstances,
    'response-comparison',
    'virtual-preview-response',
  );
  const showMetricSummary = isBlackBoxWorkbenchOptionSelected(
    panelInstances,
    'metric-summary',
    'leaderboard-official-metrics',
  );
  const showModelAndResponse = showIdentificationModel || showNominalResponse || showPreviewResponse;
  const experimentEvidence = latestDataset && latestBudget
    ? buildBlackBoxExperimentBudgetCoverageEvidence(latestDataset, latestBudget)
    : null;
  const nominalEvidence = latestDataset
    ? buildBlackBoxNominalModelConfidenceEvidence({
      dataset: latestDataset,
      budget: latestBudget ?? undefined,
      preview: previewRun,
    })
    : null;
  const blackBoxOfficialOnlyMetricIds = getBlackBoxOfficialOnlyMetricIds(task);

  const runExperiment = async () => {
    setStatus('正在运行黑箱实验...');
    void sendArenaCoreEvent('arena_simulation_run', {
      taskId: task.id,
      signalType,
    });

    const response = await fetch('/api/arena/blackbox-experiments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskId: task.id,
        experimentInput: {
          signalType,
          amplitude: Number(amplitude),
          duration: Number(duration),
          sampleTime: Number(sampleTime),
          initialRoll: 0.05,
          disturbanceLevel: 0.3,
        },
      }),
    });
    const payload = await response.json() as {
      dataset?: ExperimentDatasetResponse;
      budget?: { limit: number; used: number; remaining: number };
      error?: string;
    };

    if (!response.ok || !payload.dataset || !payload.budget) {
      setStatus(payload.error ?? '黑箱实验失败');
      return;
    }

    setLatestDataset(payload.dataset);
    setLatestBudget(payload.budget);
    setExperimentCount(String(payload.budget.used));
    setIdentificationQuality(payload.dataset.summary.dataQuality.toFixed(2));
    setNominalModel(null);
    setPreviewRun(null);
    setStatus(`黑箱实验数据集已导入工作台，剩余预算 ${payload.budget.remaining}/${payload.budget.limit}。`);
    void sendArenaCoreEvent('arena_virtual_simulation_import', {
      taskId: task.id,
      datasetHash: payload.dataset.datasetHash,
      budgetRemaining: payload.budget.remaining,
    });
  };

  const saveNominalModel = () => {
    if (!latestDataset) {
      setStatus('请先运行黑箱实验并导入数据集。');
      return;
    }

    const model = buildClientNominalModelFromDataset(latestDataset);
    setNominalModel(model);
    setStatus('学生名义模型已保存，可用于工作台响应对照、控制器草稿和虚拟仿真预演；该模型不代表官方隐藏对象。');
    void sendArenaCoreEvent('arena_identification_model_save', {
      taskId: task.id,
      datasetHash: latestDataset.datasetHash,
      identificationModelId: nominalModelId(model),
      identificationQuality: Number(identificationQuality),
      experimentCount: Number(experimentCount),
    });
  };

  const buildCurrentArtifact = () => {
    if (!latestDataset) {
      throw new Error('请先运行黑箱实验并导入数据集。');
    }
    if (!nominalModel) {
      throw new Error('请先保存学生名义模型。');
    }

    return buildBlackBoxControlArtifactFromParams({
      taskId: task.id,
      values: {
        identificationQuality,
        experimentCount,
        controllerGain,
        dampingCompensation,
        energyBudget,
      },
      experimentDatasetHash: latestDataset.datasetHash,
      identificationModelId: nominalModelId(nominalModel),
    });
  };

  const applyControllerPreview = async () => {
    setStatus('正在将控制器导入虚拟仿真预演...');
    let artifact;
    try {
      artifact = buildCurrentArtifact();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '黑箱控制参数无效');
      return;
    }

    void sendArenaCoreEvent('arena_simulation_run', {
      taskId: task.id,
      method: 'black-box-control',
      previewMode: 'virtual-simulation-controller',
    });

    try {
      await preloadBrowserControlEngine();
      if (isBrowserControlEngineReady() && latestDataset) {
        setStatus('正在用控制引擎预览内核计算展示结果...');
        await computeArenaVirtualPreviewBrowser({
          modelId: ARENA_CRUISE_ROLL_PREVIEW_MODEL_ID,
          taskId: task.id,
          datasetHash: latestDataset.datasetHash,
          identificationModelId: String(artifact.params.identificationModelId),
          controllerHash: hashControllerArtifact({ ...artifact, taskId: task.id }),
          controllerGain: Number(artifact.params.controllerGain),
          dampingCompensation: Number(artifact.params.dampingCompensation),
          energyBudget: Number(artifact.params.energyBudget),
          initialRoll: latestDataset.summary.finalOutput || 0.2,
          sampleTime: ARENA_CRUISE_ROLL_PREVIEW_SAMPLE_TIME,
          steps: ARENA_CRUISE_ROLL_PREVIEW_STEPS,
          modelRelation: 'surrogate',
        });
      } else {
        setStatus('浏览器内核尚未就绪，改由服务端控制引擎重算预演...');
      }
    } catch {
      setStatus('浏览器预览不可用，改由服务端控制引擎重算预演...');
    }

    const response = await fetch('/api/arena/virtual-simulation-runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: publicationId
        ? JSON.stringify({ taskId: task.id, artifact, publicationId })
        : JSON.stringify({ taskId: task.id, artifact }),
    });
    const payload = await response.json() as {
      preview?: ArenaVirtualSimulationPreviewRun & { id: string };
      error?: string;
    };

    if (!response.ok || !payload.preview) {
      setPreviewRun(null);
      setStatus(payload.error ?? '虚拟仿真预演失败');
      return;
    }

    setPreviewRun(payload.preview);
    setStatus('虚拟仿真预演已完成，该结果仅用于提交前检查，不进入榜单；虚拟仿真预演不是官方隐藏评测。');
  };

  const submitController = async () => {
    if (submitInFlightRef.current) return;
    setStatus('正在提交黑箱官方评测...');
    let artifact;
    try {
      artifact = buildCurrentArtifact();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '黑箱控制参数无效');
      return;
    }

    submitInFlightRef.current = true;
    setSubmitting(true);
    const abortController = new AbortController();
    submitAbortRef.current = abortController;

    void sendArenaCoreEvent('arena_identification_model_save', {
      taskId: task.id,
      datasetHash: String(artifact.params.experimentDatasetHash),
      identificationModelId: String(artifact.params.identificationModelId),
      identificationQuality: Number(identificationQuality),
      experimentCount: Number(experimentCount),
    });
    void sendArenaCoreEvent('arena_controller_save', {
      taskId: task.id,
      method: 'black-box-control',
    });
    void sendArenaCoreEvent('arena_submit', {
      taskId: task.id,
      method: 'black-box-control',
    });

    try {
      const response = await fetch('/api/arena/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: publicationId
          ? JSON.stringify({ taskId: task.id, artifact, publicationId })
          : JSON.stringify({ taskId: task.id, artifact }),
      });
      const payload = await response.json() as { submission?: ArenaSubmissionRecord; error?: string };

      if (!response.ok || !payload.submission) {
        if (mountedRef.current) setStatus(payload.error ?? '提交失败');
        return;
      }

      if (mountedRef.current) {
        setSubmissions((current) => [...current, payload.submission as ArenaSubmissionRecord]);
        setStatus(payload.submission.reusedEvaluation
          ? '重复黑箱控制器已复用官方隐藏评测聚合结果。'
          : '黑箱官方隐藏评测已完成，仅展示聚合指标。');
      }
      await pathSync.synchronize(payload.submission.id);
      void sendArenaCoreEvent('arena_evaluation_complete', {
        taskId: task.id,
        method: payload.submission.artifact.method,
        publicationId: publicationId ?? null,
        score: payload.submission.evaluation.score,
        valid: payload.submission.evaluation.valid,
        artifactHash: payload.submission.artifactHash,
        classId: payload.submission.classId ?? null,
        metricProfileId: task.metricProfileId,
        leaderboardPolicyId: task.leaderboardPolicyId,
        metricsJson: JSON.stringify(payload.submission.evaluation.metrics),
      });
      void sendArenaCoreEvent('arena_result_view', {
        taskId: task.id,
        score: payload.submission.evaluation.score,
        valid: payload.submission.evaluation.valid,
      });
      void sendArenaCoreEvent('arena_feedback_view', {
        taskId: task.id,
        valid: payload.submission.evaluation.valid,
      });
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') return;
      if (mountedRef.current) setStatus('网络请求失败，请检查连接后重试。');
    } finally {
      submitInFlightRef.current = false;
      if (submitAbortRef.current === abortController) submitAbortRef.current = null;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  return (
    <section className="surface-card rounded-lg border border-border p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">黑箱辨识工作台</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-subtle">
            实验数据来自竞技场持久化服务；学生名义模型只用于工作台分析、预演和控制器草稿。
          </p>
        </div>
        {officialTargetHidden ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <EyeOff className="h-4 w-4" />
            官方隐藏对象不展示
          </div>
        ) : null}
      </div>

      {viewLabels.length ? (
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-subtle">
          {viewLabels.map((label) => (
            <span key={label} className="rounded-md border border-border px-2 py-1">{label}</span>
          ))}
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {showExperimentDataset ? (
          <section className="rounded-md border border-border bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              <h3 className="text-base font-semibold text-foreground">黑箱实验数据</h3>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <label className="grid gap-1 text-xs text-subtle">
                实验信号
                <select
                  value={signalType}
                  onChange={(event) => setSignalType(event.target.value as ArenaBlackBoxSignalType)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary"
                >
                  <option value="step">阶跃</option>
                  <option value="impulse">脉冲</option>
                  <option value="prbs">PRBS</option>
                  <option value="sine">正弦</option>
                </select>
              </label>
              <NumberInput label="幅值" value={amplitude} onChange={setAmplitude} />
              <NumberInput label="实验时长" value={duration} onChange={setDuration} />
              <NumberInput label="采样周期" value={sampleTime} onChange={setSampleTime} />
            </div>
            <button
              type="button"
              onClick={runExperiment}
              className="btn-ghost-themed mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-foreground"
            >
              <Radar className="h-4 w-4" />
              运行黑箱实验并导入数据集
            </button>
            {latestDataset ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs text-foreground">
                  数据集 {latestDataset.datasetHash} · {latestDataset.samples.length} 个采样点 · 数据质量 {latestDataset.summary.dataQuality.toFixed(2)}
                </div>
                <WorkbenchCurveChart
                  title="公开黑箱实验输入/输出响应"
                  subtitle="仅展示持久化数据集中的输入激励与横摇观测样本"
                  xLabel="时间 (s)"
                  yLabel="幅值"
                  series={[
                    {
                      id: 'dataset-output',
                      label: '横摇输出 y(t)',
                      points: latestDataset.samples.map((s) => ({ x: s.t, y: s.output })),
                    },
                    {
                      id: 'dataset-input',
                      label: '激励输入 u(t)',
                      points: latestDataset.samples.map((s) => ({ x: s.t, y: s.input })),
                      strokeColor: '#f59e0b',
                      dashed: true,
                    },
                  ]}
                />
              </div>
            ) : null}
            {experimentEvidence ? (
              <BlackBoxExperimentEvidence evidence={experimentEvidence} />
            ) : null}
          </section>
          ) : null}

          {showModelAndResponse ? (
          <section className="rounded-md border border-border bg-card/60 p-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              <h3 className="text-base font-semibold text-foreground">学生名义模型与响应对照</h3>
            </div>
            <p className="mt-2 text-sm text-subtle">
              名义模型由当前学生拥有的数据集生成，响应图和频域图均标注为名义结果。
            </p>
            {showIdentificationModel ? (
              <button
                type="button"
                onClick={saveNominalModel}
                className="btn-ghost-themed mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-foreground"
              >
                <Save className="h-4 w-4" />
                保存学生名义模型
              </button>
            ) : null}
            {nominalModel ? (
              <div className="mt-4 grid gap-2 rounded-lg border border-border bg-background/60 p-3 text-xs text-subtle">
                <span className="text-foreground">模型编号：{nominalModelId(nominalModel)}</span>
                <span>来源数据集：{nominalModel.sourceDatasetHash}</span>
                <span>{nominalModel.notes}</span>
              </div>
            ) : null}
            {nominalModel && nominalEvidence ? (
              <BlackBoxNominalEvidence evidence={nominalEvidence} />
            ) : null}
            {previewRun && showPreviewResponse ? (
              <div className="mt-4 grid gap-4">
                <WorkbenchMetricStrip
                  title="六自由度虚拟预演摘要（非官方）"
                  items={[
                    { id: 'tracking', label: '预演跟踪误差', valueText: previewRun.summary.trackingError.toFixed(3), status: 'neutral' },
                    { id: 'deviation', label: '最大横摇偏差', valueText: previewRun.summary.maxDeviation.toFixed(3), status: 'neutral' },
                    { id: 'energy', label: '预演控制能耗', valueText: previewRun.summary.controlEnergy.toFixed(2), status: 'neutral' },
                    {
                      id: 'safety',
                      label: '安全违反次数',
                      valueText: String(previewRun.summary.safetyViolations),
                      status: previewRun.summary.safetyViolations === 0 ? 'good' : 'warn',
                    },
                    { id: 'smooth', label: '平滑度指标', valueText: previewRun.summary.smoothness.toFixed(3), status: 'neutral' },
                    { id: 'official', label: '官方隐藏评分', valueText: '仅官方提交评测', status: 'official-only' },
                  ]}
                />
                <WorkbenchCurveChart
                  title="虚拟仿真预演横摇轨迹（非官方评测）"
                  subtitle="基于邮轮六自由度预演内核"
                  xLabel="时间 (s)"
                  yLabel="横摇角度"
                  series={[
                    {
                      id: 'preview-roll',
                      label: '预演横摇 y(t)',
                      points: previewRun.trace.map((pt) => ({ x: pt.t, y: pt.output })),
                    },
                    {
                      id: 'preview-ref',
                      label: '目标参考 r(t)',
                      points: previewRun.trace.map((pt) => ({ x: pt.t, y: pt.reference })),
                      strokeColor: '#94a3b8',
                      dashed: true,
                    },
                  ]}
                />
                <WorkbenchCurveChart
                  title="预演减摇鳍控制指令"
                  xLabel="时间 (s)"
                  yLabel="舵/鳍指令 u(t)"
                  series={[
                    {
                      id: 'preview-fin',
                      label: '减摇鳍指令 u(t)',
                      points: previewRun.trace.map((pt) => ({ x: pt.t, y: pt.control })),
                      strokeColor: '#0ea5e9',
                    },
                  ]}
                />
              </div>
            ) : null}
          </section>
          ) : null}
          {!showExperimentDataset && !showModelAndResponse ? (
            <section className="rounded-md border border-border bg-card/60 p-4 text-sm text-subtle">
              当前视图配置未启用黑箱实验或名义模型视图。
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="rounded-md border border-border bg-card/60 p-4">
            <h3 className="text-base font-semibold text-foreground">黑箱控制器草稿</h3>
            <div className="mt-4 grid gap-3">
              <NumberInput label="辨识质量" value={identificationQuality} onChange={(val) => { userEditedRef.current = true; setIdentificationQuality(val); }} />
              <NumberInput label="实验次数" value={experimentCount} onChange={(val) => { userEditedRef.current = true; setExperimentCount(val); }} />
              <NumberInput label="控制增益" value={controllerGain} onChange={(val) => { userEditedRef.current = true; setControllerGain(val); }} />
              <NumberInput label="阻尼补偿" value={dampingCompensation} onChange={(val) => { userEditedRef.current = true; setDampingCompensation(val); }} />
              <NumberInput label="能耗预算" value={energyBudget} onChange={(val) => { userEditedRef.current = true; setEnergyBudget(val); }} />
            </div>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={applyControllerPreview}
                onMouseEnter={() => void preloadBrowserControlEngine()}
                className="btn-ghost-themed inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-foreground"
              >
                <Radar className="h-4 w-4" />
                导入虚拟仿真预演
              </button>
              <button
                type="button"
                onClick={submitController}
                disabled={submitting || pathSync.isSynchronizing}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? '提交中…' : '提交黑箱评测'}
              </button>
            </div>
            {status ? <div className="mt-3 text-xs text-subtle">{status}</div> : null}
            {pathSync.hasArenaPathContext && pathSync.state !== 'idle' ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
                <span className={pathSync.state === 'failed' ? 'text-destructive' : 'text-subtle'}>
                  {pathSync.state === 'pending' ? '官方提交已创建，正在同步学习路径…' : null}
                  {pathSync.state === 'succeeded' ? '官方提交已创建，学习路径已同步。' : null}
                  {pathSync.state === 'failed' ? '官方提交已创建，但学习路径尚未同步，请重试。' : null}
                </span>
                {pathSync.state === 'failed' ? (
                  <button
                    type="button"
                    onClick={() => void pathSync.retry()}
                    disabled={pathSync.isSynchronizing}
                    className="font-medium text-primary underline disabled:opacity-50"
                  >
                    重试同步路径
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>

          {previewRun && showPreviewResponse ? (
            <section className="rounded-md border border-primary/25 bg-primary/5 p-4 text-sm text-foreground">
              <div className="flex items-center justify-between">
                <span className="font-medium text-primary">虚拟仿真预演</span>
                <span className="font-semibold text-primary">误差 {previewRun.summary.trackingError.toFixed(3)}</span>
              </div>
              <div className="mt-2 text-xs text-subtle">
                最大偏差 {previewRun.summary.maxDeviation.toFixed(3)} · 能耗 {previewRun.summary.controlEnergy.toFixed(2)} · 安全违反 {previewRun.summary.safetyViolations}
              </div>
              <div className="mt-2 text-xs text-primary">
                虚拟仿真预演不是官方隐藏评测，正式提交会重新执行隐藏场景批量评测。
              </div>
            </section>
          ) : null}

          {latest ? (
            <ArenaPersonalFeedback
              latest={latest}
              previousSubmissions={personalSubmissions.slice(0, -1)}
              mode="black-box"
              officialOnlyMetricIds={blackBoxOfficialOnlyMetricIds}
            />
          ) : null}

          {showMetricSummary ? (
          <section className="rounded-md border border-border bg-card/60 p-4">
            <h3 className="text-base font-semibold text-foreground">黑箱榜单摘录</h3>
            <div className="mt-3 grid gap-2">
              {leaderboard.entries.slice(0, 4).map((entry) => (
                <div key={entry.submissionId} className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-sm">
                  <span className="text-foreground">#{entry.rank} {entry.studentLabel}</span>
                  <span className="font-mono text-primary">{entry.score.toFixed(1)}</span>
                </div>
              ))}
              {leaderboard.entries.length === 0 ? (
                <div className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-subtle">
                  暂无真实黑箱提交记录。
                </div>
              ) : null}
            </div>
          </section>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

export function BlackBoxIdentificationPreset({
  session,
  panelInstances,
  externalDraft,
  externalDraftVersion,
  onSnapshotDataChange,
}: {
  session: WorkbenchSessionContext;
  panelInstances?: WorkbenchPanelInstance[];
  externalDraft?: Record<string, string> | null;
  externalDraftVersion?: number;
  onSnapshotDataChange?: (payload: PresetDraftSnapshotPayload) => void;
}) {
  const task = 'task' in session ? session.task : null;
  const publicationId = 'publicationId' in session ? session.publicationId : undefined;
  const officialTargetHidden = Boolean(session.officialTarget?.hiddenTarget);
  const requestKey = task ? `${task.id}:${publicationId ?? 'open'}` : null;
  const [submissionState, setSubmissionState] = useState<{
    key: string;
    submissions: ArenaSubmissionRecord[];
    viewerUserId?: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!task || !requestKey) {
      return () => {
        cancelled = true;
      };
    }

    const submissionParams = new URLSearchParams({ taskId: task.id });
    if (publicationId) {
      submissionParams.set('publicationId', publicationId);
    }

    fetch(`/api/arena/submissions?${submissionParams.toString()}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const payload = await response.json() as {
          submissions?: ArenaSubmissionRecord[];
          viewerUserId?: string;
        };
        if (!cancelled) {
          setSubmissionState({
            key: requestKey,
            submissions: response.ok ? payload.submissions ?? [] : [],
            viewerUserId: response.ok ? payload.viewerUserId : undefined,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSubmissionState({ key: requestKey, submissions: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [publicationId, requestKey, task]);

  const incompatibleMessage = useMemo(() => {
    if (!task) return '黑箱辨识预设需要绑定竞技场任务。';
    if (!('recommendedWorkspaceMode' in session) || session.recommendedWorkspaceMode !== 'black-box-identification') {
      return '当前任务不属于黑箱辨识工作台。';
    }
    return null;
  }, [session, task]);

  if (incompatibleMessage) {
    return (
      <section className="surface-card rounded-lg border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-foreground">
        {incompatibleMessage}
      </section>
    );
  }

  const loadedSubmissionState = submissionState?.key === requestKey ? submissionState : null;

  if (!task || loadedSubmissionState === null) {
    return (
      <section className="surface-card rounded-lg border border-border p-6 text-sm text-subtle">
        正在加载黑箱工作台数据...
      </section>
    );
  }

  return (
    <BlackBoxIdentificationPanel
      key={`${task.id}:${publicationId ?? 'open'}`}
      task={task}
      initialSubmissions={loadedSubmissionState.submissions}
      publicationId={publicationId}
      viewerUserId={loadedSubmissionState.viewerUserId}
      officialTargetHidden={officialTargetHidden}
      panelInstances={panelInstances}
      externalDraft={externalDraft}
      externalDraftVersion={externalDraftVersion}
      onSnapshotDataChange={onSnapshotDataChange}
    />
  );
}
