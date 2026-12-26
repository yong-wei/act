import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import {
  classifyBrowserCompatibilityFailure,
  createBrowserUuid,
  createTimeoutSignal,
  isBrowserCompatibilityError,
  type TimeoutSignalHandle,
} from '@/lib/browser-compatibility';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { recoverLngBerthingSettings } from '@/resources/simulations/experiments/lng-course';
import type { VesselReportSections } from '@/features/ilab/course-artifact-contract';
import type { FrozenVesselStudentModel, VesselModelComparison } from '@/resources/simulations/experiments/student-analysis';
import { requestVesselEvidence, uploadVesselRunEvidence, type VesselEvidenceProgress } from './evidence-upload';
import {
  listRunEvidence, readRunEvidence, readRunEvidenceHeader, saveRunEvidence, readExperimentDraft, saveExperimentDraft,
  type VesselExperimentDraft, type VesselRunArchive, saveRunArchive,
  listFrozenStudentModels, listModelComparisons, listLocalStepAttempts,
  saveFrozenStudentModel, saveModelComparison, saveLocalStepAttempt, saveRunUploadReceipt,
} from './local-evidence-store';
import type { VesselLocalStepAttempt, VesselRunEvidence } from './run-evidence';
import { VESSEL_TRACE_COLUMNS } from './evidence-reference';

export type { CourseRecoveredRun } from './run-recovery';
export type { VesselRunArchive } from './local-evidence-store';
import { fetchRecoveredRunHeader, readRecoveredRunChunks, readRecoveredRunState, type CourseRecoveredRun, type CourseRunRecovery } from './run-recovery';

export interface CourseSessionRecoveryPayload<Run extends CourseRunRecovery = CourseRecoveredRun> {
  report: VesselReportProgress | null;
  reportClientRef: string | null;
  runs: Run[];
  archivedRuns?: VesselRunArchive[];
  models: FrozenVesselStudentModel[];
  comparisons: VesselModelComparison[];
  attempts: VesselLocalStepAttempt[];
  matchesLocalSave?: boolean;
  ilabRun: {
    originId: string;
    status: number;
    uploadStatus: string;
    retryableUpload: boolean;
    stepDrafts: Record<string, Record<string, string>>;
    draftActiveSeq?: number;
    courseState?: Record<string, unknown>;
    updatedAtMs: number;
  } | null;
}

export async function fetchCourseSessionRecovery(
  courseKey: VesselCourseKey,
  courseVersion?: string,
  round?: { originId?: string; reportClientRef?: string; localScope?: string },
): Promise<{ authenticated: boolean; userId: string | null; recovery: CourseSessionRecoveryPayload<CourseRunRecovery> | null }> {
  const params = new URLSearchParams({ courseKey, format: 'references', traceEncoding: VESSEL_TRACE_COLUMNS });
  if (courseVersion) params.set('courseVersion', courseVersion);
  if (round?.originId) params.set('originId', round.originId);
  if (round?.reportClientRef) params.set('reportClientRef', round.reportClientRef);
  if (round?.localScope && round.reportClientRef) {
    try {
      const saveId = localStorage.getItem(cloudSaveKey(round.localScope, round.reportClientRef));
      if (saveId) params.set('knownSave', saveId);
    } catch { /* IndexedDB recovery does not require this cache hint. */ }
  }
  const timeoutSignal = round?.localScope ? createTimeoutSignal(3000) : null;
  let response: Response;
  try {
    response = await fetch(`/api/ilab/course-session-recovery?${params.toString()}`, {
      cache: 'no-store',
      signal: timeoutSignal?.signal,
    });
  } finally {
    timeoutSignal?.cleanup();
  }
  if (!response.ok) {
    const payload = await response.json() as { error?: string };
    throw new Error(payload.error ?? '云端进度暂时无法读取，请稍后重试。');
  }
  return response.json() as Promise<{ authenticated: boolean; userId: string | null; recovery: CourseSessionRecoveryPayload<CourseRunRecovery> | null }>;
}

function cloudSaveKey(scopeKey: string, reportClientRef: string) {
  return `${scopeKey}:platform-save:${reportClientRef}`;
}

export function rememberVesselCloudSave(scopeKey: string, reportClientRef: string, saveId: unknown) {
  if (typeof saveId !== 'string') return;
  try { localStorage.setItem(cloudSaveKey(scopeKey, reportClientRef), saveId); }
  catch { /* The next recovery can check the full server manifest. */ }
}

export async function hasRecoverableLocalDraft(scopeKey: string, draft: VesselExperimentDraft | undefined) {
  if (!draft?.reportClientRef) return false;
  if (!draft.activeRunId) return true;
  const run = await readRunEvidenceHeader(draft.activeRunId);
  if (!run || run.scopeKey !== scopeKey) return false;
  try {
    const snapshot: unknown = JSON.parse(run.checkpoint);
    return Boolean(snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot));
  } catch { return false; }
}

function recoveredSampleMatches(local: unknown, remote: unknown): boolean {
  if (local === remote) return true;
  if (Array.isArray(remote)) return Array.isArray(local) && local.length === remote.length
    && remote.every((item, index) => recoveredSampleMatches(local[index], item));
  if (!remote || typeof remote !== 'object' || !local || typeof local !== 'object') return false;
  const saved = remote as Record<string, unknown>;
  const original = local as Record<string, unknown>;
  // 服务端只持久化公开证据合同字段，本机诊断还可能携带滤波器内部状态。
  return Object.entries(saved).every(([key, value]) => key === 'value' && saved.quality === 'Undefined'
    ? original.quality === 'Undefined' : recoveredSampleMatches(original[key], value));
}

function recoveryConflict(): never {
  throw new Error('这次运行在不同设备上产生了不同的记录。本机记录已保留，请选择原实验轮次或新建一轮实验。');
}

function isLegacyDestroyerScopeAlias(
  storedScopeKey: string,
  currentScopeKey: string,
  courseKey: string,
): boolean {
  return (
    courseKey === 'destroyer' &&
    storedScopeKey.replace(':destroyer:', ':destroyer-course:') === currentScopeKey
  );
}

function assertRecoveryIdentity(local: Pick<VesselRunEvidence, 'scopeKey' | 'parameterHash' | 'initialCheckpoint' | 'stepSequence' | 'courseKey' | 'courseVersion'>,
  remote: VesselRunEvidence, scopeKey: string) {
  const scopeMatches =
    local.scopeKey === scopeKey ||
    isLegacyDestroyerScopeAlias(local.scopeKey, scopeKey, remote.courseKey);
  if (!scopeMatches || local.parameterHash !== remote.parameterHash
    || local.initialCheckpoint !== remote.initialCheckpoint || local.stepSequence !== remote.stepSequence
    || local.courseKey !== remote.courseKey || local.courseVersion !== remote.courseVersion) recoveryConflict();
}

function assertRecoveryPrefix(local: VesselRunEvidence, remote: VesselRunEvidence, scopeKey: string) {
  assertRecoveryIdentity(local, remote, scopeKey);
  for (const [left, right] of [[local.trace, remote.trace], [local.nativeSensorSamples, remote.nativeSensorSamples],
    [local.fineStepSamples ?? [], remote.fineStepSamples ?? []]]) {
    for (let index = 0; index < Math.min(left.length, right.length); index++) {
      if (!recoveredSampleMatches(left[index], right[index])) recoveryConflict();
    }
  }
  const counts = (run: VesselRunEvidence) => [run.lastTimeS, run.trace.length, run.nativeSensorSamples.length, run.fineStepSamples?.length ?? 0];
  const localCounts = counts(local);
  const remoteCounts = counts(remote);
  const localAhead = localCounts.some((count, index) => count > remoteCounts[index]);
  const remoteAhead = remoteCounts.some((count, index) => count > localCounts[index]);
  if ((localAhead && remoteAhead) || (!localAhead && !remoteAhead && local.checkpoint !== remote.checkpoint)
    || (localAhead && remote.stoppedAtMs !== null) || (remoteAhead && local.stoppedAtMs !== null)) recoveryConflict();
  return { localAhead, remoteAhead };
}

/** 将服务端恢复的运行证据、辨识模型、对照、步骤尝试及草稿写入当前 scopeKey 的 IndexedDB 缓存。 */
export async function hydrateRecoveredCourseSession(
  scopeKey: string,
  recovery: CourseSessionRecoveryPayload<CourseRunRecovery>,
  courseKey?: VesselCourseKey,
): Promise<{ hydratedCount: number }> {
  if (recovery.matchesLocalSave) {
    const current = new Map((await listLocalStepAttempts(scopeKey)).map(attempt => [attempt.id, attempt]));
    for (const attempt of recovery.attempts) {
      const local = current.get(attempt.id);
      if (!local || (!local.serverId && attempt.verificationReceipt
        && (!local.verificationReceipt || (local.verificationPending && !attempt.verificationPending)))) {
        await saveLocalStepAttempt({ ...attempt, scopeKey, answers: local?.answers ?? attempt.answers });
      }
    }
    return { hydratedCount: 0 };
  }
  let hydratedCount = 0;
  const localDraft = await readExperimentDraft(scopeKey);
  if (localDraft?.reportClientRef && recovery.reportClientRef && localDraft.reportClientRef !== recovery.reportClientRef) {
    throw new Error('本机草稿与云端实验的轮次不一致，请重新选择该轮实验。');
  }
  const recoveredIds = new Set([...recovery.runs, ...(recovery.archivedRuns ?? [])].map((run) => run.id));
  const headers = [...recovery.runs];
  const archivedRuns = recovery.archivedRuns ?? [];
  const storedArchiveHeaders = await Promise.all(archivedRuns.map((archive) => readRunEvidenceHeader(archive.id)));
  const archiveOps: Array<{ archive: VesselRunArchive; needsRefetch: boolean; skipSaveArchive: boolean }> = [];
  for (let i = 0; i < archivedRuns.length; i += 1) {
    const archive = archivedRuns[i]!;
    const stored = storedArchiveHeaders[i];
    const archiveScopeMatches =
      !stored ||
      stored.scopeKey === scopeKey ||
      isLegacyDestroyerScopeAlias(stored.scopeKey, scopeKey, archive.courseKey);
    if (stored && (!archiveScopeMatches || stored.parameterHash !== archive.parameterHash)) recoveryConflict();
    const receipt = archive.uploadReceipt;
    const needsRefetch = Boolean(stored && (stored.lastTimeS !== archive.lastTimeS || stored.traceLength !== archive.sampleCount
      || stored.nativeSampleCount !== receipt?.nativeCount || (stored.fineSampleCount ?? 0) !== (receipt?.fineCount ?? 0)
      || (stored.stoppedAtMs === null) !== (archive.stoppedAtMs === null)));
    const receiptMatches = Boolean(stored && (
      (!receipt && !stored.uploadReceipt)
      || (receipt && stored.uploadReceipt
        && stored.uploadReceipt.reportClientRef === receipt.reportClientRef
        && stored.uploadReceipt.status === receipt.status
        && stored.uploadReceipt.savedReason === receipt.savedReason
        && stored.uploadReceipt.controlCount === receipt.controlCount
        && stored.uploadReceipt.nativeCount === receipt.nativeCount
        && (stored.uploadReceipt.fineCount ?? 0) === (receipt.fineCount ?? 0)
        && Math.abs(stored.uploadReceipt.lastTimeS - receipt.lastTimeS) < 1e-7)
    ));
    archiveOps.push({
      archive,
      needsRefetch,
      skipSaveArchive: Boolean(stored && !needsRefetch && receiptMatches),
    });
  }
  const refetchedArchives = await Promise.all(
    archiveOps.filter((item) => item.needsRefetch).map((item) => fetchRecoveredRunHeader(item.archive.id)),
  );
  headers.push(...refetchedArchives);
  await Promise.all(
    archiveOps.filter((item) => !item.skipSaveArchive).map((item) => saveRunArchive({ ...item.archive, scopeKey })),
  );
  let hasLocalAdvance = (await listRunEvidence(scopeKey)).some((run) => !recoveredIds.has(run.id));
  let hasRemoteAdvance = false;
  // 按运行逐一恢复，已有相同恢复点仅同步回执，避免读取整份实验的全部采样。
  for (const received of headers) {
    const stored = received.traceManifest ? await readRunEvidenceHeader(received.id) : undefined;
    const header = await readRecoveredRunState(received);
    if (header.resumable === false) { hasLocalAdvance ||= Boolean(stored); continue; }
    if (stored && header.traceManifest) {
      assertRecoveryIdentity(stored, header, scopeKey);
      if (stored.lastTimeS === header.lastTimeS && stored.traceLength === header.traceManifest.controlCount
        && stored.nativeSampleCount === header.traceManifest.nativeCount
        && (stored.fineSampleCount ?? 0) === (header.traceManifest.fineCount ?? 0)) {
        if (stored.checkpoint !== header.checkpoint) recoveryConflict();
        const pendingLocalStop = stored.stoppedAtMs !== null && header.stoppedAtMs === null;
        const endingMatches = (stored.stoppedAtMs === null) === (header.stoppedAtMs === null)
          && stored.stopReason === header.stopReason && stored.failure === header.failure && stored.durationS === header.durationS;
        hasLocalAdvance ||= pendingLocalStop;
        if (pendingLocalStop || endingMatches) {
          if (header.uploadReceipt) await saveRunUploadReceipt(header.id, header.uploadReceipt.reportClientRef, header.uploadReceipt);
          continue;
        }
      }
    }
    const recovered = await readRecoveredRunChunks(header);
    const existing = await readRunEvidence(recovered.id);
    const progress = existing ? assertRecoveryPrefix(existing, recovered, scopeKey) : { localAhead: false, remoteAhead: true };
    hasLocalAdvance ||= progress.localAhead;
    hasRemoteAdvance ||= progress.remoteAhead;
    if (!progress.localAhead) {
      const { uploadReceipt, resumable: _resumable, ...rawEvidence } = recovered;
      const pendingLocalStop = existing && existing.stoppedAtMs !== null && recovered.stoppedAtMs === null ? existing : {};
      await saveRunEvidence({ ...rawEvidence, ...pendingLocalStop, scopeKey }, existing?.revision ?? 0);
      if (uploadReceipt) {
        await saveRunUploadReceipt(recovered.id, uploadReceipt.reportClientRef, uploadReceipt);
      }
      hydratedCount += 1;
    }
  }

  const existingModels = new Set((await listFrozenStudentModels(scopeKey)).map((item) => item.id));
  for (const model of recovery.models) {
    if (!existingModels.has(model.id)) {
      await saveFrozenStudentModel({ ...model, scopeKey });
      hydratedCount += 1;
    }
  }

  const existingComparisons = new Set((await listModelComparisons(scopeKey)).map((item) => item.id));
  for (const comparison of recovery.comparisons) {
    if (!existingComparisons.has(comparison.id)) {
      await saveModelComparison({ ...comparison, scopeKey });
      hydratedCount += 1;
    }
  }

  const existingAttempts = new Map((await listLocalStepAttempts(scopeKey)).map((item) => [item.id, item]));
  for (const attempt of recovery.attempts) {
    const local = existingAttempts.get(attempt.id);
    if (!local || (!local.serverId && (attempt.serverId || (attempt.verificationReceipt
      && (!local.verificationReceipt || (local.verificationPending && !attempt.verificationPending)))))) {
      await saveLocalStepAttempt({ ...attempt, scopeKey });
      hasRemoteAdvance = true;
      hydratedCount += 1;
    }
  }

  const doneSeqs = Array.from(new Set(recovery.attempts.filter((item) => !item.verificationPending && item.status === 'pending-review').map((item) => item.stepSequence)));
  const draftStep = recovery.ilabRun?.draftActiveSeq ?? Math.min(20, Math.max(1, (doneSeqs.length ? Math.max(...doneSeqs) + 1 : 1)));
  if (recovery.reportClientRef || recovery.ilabRun) {
    const draftAnswers = recovery.ilabRun?.stepDrafts[String(draftStep)] ?? {};
    const courseState = recovery.ilabRun?.courseState as Partial<VesselExperimentDraft> | undefined;
    const stepRuns = recovery.runs.filter((run) => run.stepSequence === draftStep && run.resumable !== false);
    const savedRun = stepRuns.find((run) => run.id === courseState?.activeRunId)
      ?? stepRuns.filter((run) => run.stoppedAtMs === null).at(-1);
    const acceptedPlan = recovery.attempts.filter((attempt) => attempt.stepSequence === 7
      && !attempt.verificationPending && ['pending-review', 'below_target'].includes(attempt.status)).at(-1);
    const legacyForecast = courseKey === 'lng' && draftStep === 8 && !savedRun && !courseState?.plannedRunId
      ? recovery.comparisons.filter((comparison) => comparison.purpose === 'forecast'
        && acceptedPlan?.comparisonIds.includes(comparison.id)
        && recovery.models.some((model) => model.id === comparison.modelId))
        .sort((left, right) => right.createdAtMs - left.createdAtMs)[0]
      : undefined;
    const legacyPlanSettings = legacyForecast && recoverLngBerthingSettings(legacyForecast.controllerInput);
    const restoredForecast = legacyPlanSettings ? legacyForecast : undefined;
    const preserveLocalDraft = localDraft && (hasLocalAdvance
      || (!hasRemoteAdvance && localDraft.updatedAtMs > (recovery.ilabRun?.updatedAtMs ?? 0)));
    await saveExperimentDraft({
      scopeKey,
      stepSequence: draftStep,
      activeRunId: savedRun?.id ?? null,
      prediction: draftAnswers.prediction ?? '',
      explanation: draftAnswers.explanation ?? '',
      durationS: savedRun?.durationS ?? 0,
      checkpoint: null,
      runConfiguration: savedRun?.configuration ?? null,
      completedSteps: doneSeqs,
      updatedAtMs: recovery.ilabRun?.updatedAtMs ?? Date.now(),
      answers: draftAnswers,
      reportClientRef: recovery.reportClientRef ?? (typeof courseState?.reportClientRef === 'string' ? courseState.reportClientRef : undefined),
      plannedRunId: courseState?.plannedRunId ?? savedRun?.id ?? restoredForecast?.runId,
      reportRunIds: Array.isArray(courseState?.reportRunIds) ? courseState.reportRunIds : [],
      courseSettings: courseState?.courseSettings ?? savedRun?.courseSettings
        ?? (legacyPlanSettings ? { ...legacyPlanSettings } : undefined),
      designStudentModelId: courseState?.designStudentModelId ?? savedRun?.designStudentModelId ?? restoredForecast?.modelId,
      controls: courseState?.controls,
      ...(preserveLocalDraft ? localDraft : {}),
      originId: recovery.ilabRun?.originId ?? localDraft?.originId,
    });
  }

  if (recovery.reportClientRef) rememberVesselCloudSave(scopeKey, recovery.reportClientRef, recovery.ilabRun?.courseState?.platformSaveId);
  return { hydratedCount };
}

export async function triggerCourseReportIlabUpload(
  reportId: string,
  originId?: string | null,
): Promise<{
  uploaded: boolean;
  retryableUpload: boolean;
  uploadMode: 'local-only' | 'dev-bypass' | 'ilab-remote';
  originId: string | null;
  score: number | null;
  timeUsedSeconds: number | null;
  retryAfterMs: number | null;
  message: string;
}> {
  const response = await fetch(`/api/ilab/experiment-reports/${encodeURIComponent(reportId)}/ilab-upload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...(originId ? { originId } : {}) }),
  });
  const payload = await response.json() as {
    uploaded?: boolean;
    retryableUpload?: boolean;
    uploadMode?: 'local-only' | 'dev-bypass' | 'ilab-remote';
    originId?: string | null;
    score?: number | null;
    timeUsedSeconds?: number | null;
    retryAfterMs?: number | null;
    message?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error ?? '同步实验空间报告失败。');
  }
  return {
    uploaded: Boolean(payload.uploaded),
    retryableUpload: Boolean(payload.retryableUpload),
    uploadMode: payload.uploadMode ?? 'local-only',
    originId: payload.originId ?? null,
    score: typeof payload.score === 'number' ? payload.score : null,
    timeUsedSeconds: typeof payload.timeUsedSeconds === 'number' ? payload.timeUsedSeconds : null,
    retryAfterMs: typeof payload.retryAfterMs === 'number' ? payload.retryAfterMs : null,
    message: payload.message ?? '实验报告已保存。',
  };
}

export async function triggerPartialCourseIlabUpload(input: {
  courseKey: VesselCourseKey;
  originId?: string | null;
  reportClientRef?: string | null;
}): Promise<{
  uploaded: boolean;
  uploadMode: 'local-only' | 'dev-bypass' | 'ilab-remote';
  originId: string | null;
  score: number | null;
  timeUsedSeconds: number | null;
  uploadedStepCount: number;
  message: string;
}> {
  const response = await fetch('/api/ilab/experiment-reports/partial-upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      courseKey: input.courseKey,
      ...(input.originId ? { originId: input.originId } : {}),
      ...(input.reportClientRef ? { reportClientRef: input.reportClientRef } : {}),
    }),
  });
  const payload = await response.json() as {
    uploaded?: boolean;
    uploadMode?: 'local-only' | 'dev-bypass' | 'ilab-remote';
    originId?: string | null;
    score?: number | null;
    timeUsedSeconds?: number | null;
    uploadedStepCount?: number;
    message?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error ?? '提前回传当前进度失败。');
  }
  return {
    uploaded: Boolean(payload.uploaded),
    uploadMode: payload.uploadMode ?? 'local-only',
    originId: payload.originId ?? null,
    score: typeof payload.score === 'number' ? payload.score : null,
    timeUsedSeconds: typeof payload.timeUsedSeconds === 'number' ? payload.timeUsedSeconds : null,
    uploadedStepCount: typeof payload.uploadedStepCount === 'number' ? payload.uploadedStepCount : 0,
    message: payload.message ?? '已处理阶段进度回传。',
  };
}

export interface VesselReportProgress {
  id:string;
  clientRef:string;
  status:string;
  revision:number;
  score:number | null;
  maxScore:number;
  teacherFeedback:string | null;
  sections:VesselReportSections;
  hasReportHtml?:boolean;
  reviewProgress?:{earned:number;complete:boolean;finalScore:number|null}|null;
}

export async function uploadVesselCourseRun(reportClientRef:string,run:VesselRunEvidence) {
  const receipt = await uploadVesselRunEvidence(reportClientRef,run,true);
  await saveRunUploadReceipt(run.id,reportClientRef,receipt);
  return receipt;
}

/** 所选实验记录上传后再更新跨设备恢复入口。 */
export async function saveVesselCourseDraftToPlatform(courseKey: VesselCourseKey, scopeKey: string,
  reportClientRef: string, originId: string | undefined, advanceTo?: number) {
  const draft = await readExperimentDraft(scopeKey);
  if (!draft || draft.reportClientRef !== reportClientRef || (draft.originId && originId && draft.originId !== originId)) {
    throw new Error('本机实验轮次已变化，请重新保存当前轮次。');
  }
  const target = draft.originId ?? originId;
  if (!target) throw new Error('本机进度已保存。请恢复平台连接后再次保存到平台。');
  const activeSeq = advanceTo ?? draft.stepSequence;
  const advances = activeSeq !== draft.stepSequence;
  const advancesWithBerthPlan = courseKey === 'lng' && draft.stepSequence === 7 && activeSeq === 8;
  const clearPlan = advances && !advancesWithBerthPlan;
  const platformSaveId = createBrowserUuid();
  const response = await fetch(`/api/ilab/${courseKey === 'destroyer' ? 'destroyer' : 'vessel'}/session/${encodeURIComponent(target)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      activeSeq, seq: draft.stepSequence, readings: draft.answers ?? {},
      courseState: {
        reportClientRef, platformSaveId, reportRunIds: draft.reportRunIds ?? [],
        activeRunId: advances ? null : draft.activeRunId,
        plannedRunId: clearPlan ? null : draft.plannedRunId ?? null,
        controls: advances ? null : draft.controls ?? null,
        courseSettings: clearPlan ? null : draft.courseSettings ?? null,
        designStudentModelId: clearPlan ? null : draft.designStudentModelId ?? null,
      },
    }),
  });
  const result = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
  if (!response.ok || result?.ok !== true) {
    throw new Error(result?.error ?? '平台草稿保存未完成，本机进度已保留。');
  }
  rememberVesselCloudSave(scopeKey, reportClientRef, platformSaveId);
}

/** 模型和对照按本人引用顺序上传，回执保存后重试沿用同一工件标识。 */
type VerifiedAttempt = { id: string; status: 'submitted' | VesselLocalStepAttempt['status']; validationFeedback: string | null };
type VerificationReceipt = { verification: string; attemptRef: string; error?: string; result?: VerifiedAttempt };

function saveVerifiedAttempt(attempt: VesselLocalStepAttempt, receipt: VerifiedAttempt) {
  return saveLocalStepAttempt({ ...attempt, serverId: receipt.id, verificationPending: false,
    status: receipt.status === 'submitted' ? 'pending-review' : receipt.status, validationFeedback: receipt.validationFeedback });
}

async function waitForVerification(attempt: VesselLocalStepAttempt, initial?: VerificationReceipt, signal?: AbortSignal) {
  let receipt = initial;
  let poll = 0;
  let failures = 0;
  for (;;) {
    if (signal?.aborted) return;
    if (receipt?.verification === 'applied' && receipt.result) { await saveVerifiedAttempt(attempt, receipt.result); return; }
    if (receipt?.verification === 'failed') {
      await saveLocalStepAttempt({ ...attempt, verificationPending: false, status: 'invalid_run',
        validationFeedback: receipt.error ?? '核验暂未完成，请重新提交。' });
      return;
    }
    await new Promise(resolve => setTimeout(resolve, Math.min(5_000, 400 + poll++ * 500) + Math.random() * 250));
    if (signal?.aborted) return;
    let timeoutSignal: TimeoutSignalHandle | null = null;
    try {
      timeoutSignal = createTimeoutSignal(8000, [signal]);
      const response = await fetch(`/api/ilab/experiment-reports?verification=${encodeURIComponent(attempt.id)}`,
        { cache: 'no-store', signal: timeoutSignal.signal });
      if (!response.ok) throw new Error();
      receipt = await response.json() as VerificationReceipt;
      failures = 0;
    } catch (error) {
      if (signal?.aborted) return;
      if (isBrowserCompatibilityError(error)) throw error;
      const issue = classifyBrowserCompatibilityFailure(error, 'simulation');
      if (issue) throw new Error(issue.message);
      if (++failures >= 3) throw new Error('核验回执暂时无法读取，本机记录已保留。');
    } finally {
      timeoutSignal?.cleanup();
    }
  }
}

export async function resumeVesselVerifications(scopeKey: string, settled: () => void, signal: AbortSignal,
  onPending: () => void) {
  const saved = (await listLocalStepAttempts(scopeKey)).filter(attempt => attempt.verificationPending && attempt.verificationReceipt);
  if (saved.length && !signal.aborted) onPending();
  await Promise.all(saved.map(attempt => waitForVerification(attempt, undefined, signal).then(() => {
    if (!signal.aborted) settled();
  })));
}

export async function uploadVesselCourseArtifacts(reportClientRef: string, courseKey: VesselCourseKey, scopeKey: string,
  onQueued?: () => void, beforeAttempts?: () => Promise<void>, checkScope?: () => void,
  onProgress?: (message: string) => void, attemptId?: string) {
  const context = {reportClientRef,courseKey,courseVersion:VESSEL_COURSE_VERSION};
  const [allRuns, allModels, allComparisons, allAttempts] = await Promise.all([
    listRunEvidence(scopeKey), listFrozenStudentModels(scopeKey), listModelComparisons(scopeKey), listLocalStepAttempts(scopeKey),
  ]);
  const attempts = attemptId ? allAttempts.filter((attempt) => attempt.id === attemptId) : allAttempts;
  const requiredComparisons = new Set(attempts.flatMap((attempt) => attempt.comparisonIds));
  const localComparisons = attemptId ? allComparisons.filter((comparison) => requiredComparisons.has(comparison.id)) : allComparisons;
  const requiredModels = new Set(attempts.flatMap((attempt) => attempt.studentModelIds));
  for (const comparison of localComparisons) {
    requiredModels.add(comparison.modelId);
    if (comparison.actuatorModelId) requiredModels.add(comparison.actuatorModelId);
  }
  const models = attemptId ? allModels.filter((model) => requiredModels.has(model.id)) : allModels;
  const requiredRuns = new Set(attempts.flatMap((attempt) => attempt.runIds));
  for (const model of models) {
    if (!model.serverId) for (const training of model.payload.trainingRuns) requiredRuns.add(training.runRef);
  }
  for (const comparison of localComparisons) {
    if (comparison.purpose !== 'forecast' && !comparison.serverId) requiredRuns.add(comparison.runId);
  }
  if (attemptId) {
    const runsById = new Map(allRuns.map((run) => [run.id, run]));
    for (const runId of requiredRuns) {
      const sourceRunId = runsById.get(runId)?.controllerSourceRunId;
      if (sourceRunId) requiredRuns.add(sourceRunId);
    }
  }
  const localRuns = attemptId ? allRuns.filter((run) => requiredRuns.has(run.id)) : allRuns;
  const uploadedRunIds = new Set<string>();
  let pendingCount = 0;
  const toUploadCount = localRuns.filter((run) => run.uploadedToReportRef !== reportClientRef).length;
  let uploadedIdx = 0;
  for (const summary of localRuns) {
    checkScope?.();
    if (summary.uploadedToReportRef === reportClientRef) {uploadedRunIds.add(summary.id);continue;}
    const run = await readRunEvidence(summary.id);
    if (run) {
      uploadedIdx += 1;
      onProgress?.(`正在上传运行证据（${uploadedIdx}/${Math.max(uploadedIdx, toUploadCount)}）…`);
      await uploadVesselCourseRun(reportClientRef,run);
      uploadedRunIds.add(run.id);
    }
  }
  const uploadedModelIds = new Set<string>();
  for (const model of models) {
    checkScope?.();
    if (model.serverId) {uploadedModelIds.add(model.id);continue;}
    if (model.payload.trainingRuns.some((window) => !uploadedRunIds.has(window.runRef))) {pendingCount++;continue;}
    const receipt = await requestVesselEvidence<{id:string;contentHash:string}>('/api/ilab/experiment-reports', {
      ...context,model:{clientRef:model.id,payload:{...model.payload,
        operatingPoint:{...model.payload.operatingPoint,clientFrozenAtMs:model.createdAtMs}}},
    });
    await saveFrozenStudentModel({...model,serverId:receipt.id,contentHash:receipt.contentHash});
    uploadedModelIds.add(model.id);
  }
  const localRunIds = new Set(allRuns.map((run) => run.id));
  const forecastRunIds = new Set(localComparisons.filter((c) => (c.purpose ?? 'validation') === 'forecast').map((c) => c.runId));
  const uploadedComparisonIds = new Set<string>();
  for (const comparison of localComparisons) {
    checkScope?.();
    if (comparison.serverId) {uploadedComparisonIds.add(comparison.id);continue;}
    const requiresUploadedRun = (comparison.purpose ?? 'validation') !== 'forecast';
    if ((requiresUploadedRun && !uploadedRunIds.has(comparison.runId)) || !uploadedModelIds.has(comparison.modelId)
      || (comparison.actuatorModelId && !uploadedModelIds.has(comparison.actuatorModelId))) {pendingCount++;continue;}
    const receipt = await requestVesselEvidence<{id:string}>('/api/ilab/experiment-reports', {
      ...context, comparison:{clientRef:comparison.id,modelClientRef:comparison.modelId,
        actuatorModelClientRef:comparison.actuatorModelId,runRef:comparison.runId,mode:comparison.mode,
        startS:comparison.startS,endS:comparison.endS,
        ...(typeof comparison.stepSequence === 'number' ? {stepSequence: comparison.stepSequence} : {}),
        timeS:comparison.timeS,actual:comparison.actual,
        predicted:comparison.predicted,measuredInput:comparison.measuredInput,predictedInput:comparison.predictedInput,
        metrics:comparison.metrics,purpose:comparison.purpose ?? 'validation',controllerInput:comparison.controllerInput,
        outputUnit:comparison.outputUnit,outputChannel:comparison.outputChannel,
        actualHeadingDeg:comparison.actualHeadingDeg,predictedHeadingDeg:comparison.predictedHeadingDeg,
        actualEastM:comparison.actualEastM,predictedEastM:comparison.predictedEastM,
        actualBowClearanceM:comparison.actualBowClearanceM,predictedBowClearanceM:comparison.predictedBowClearanceM,
        createdAtMs:comparison.createdAtMs},
    });
    await saveModelComparison({...comparison,serverId:receipt.id});
    uploadedComparisonIds.add(comparison.id);
  }
  await beforeAttempts?.();
  for (const attempt of attempts) {
    checkScope?.();
    if (attempt.serverId || (attempt.verificationReceipt && !attempt.verificationPending)) continue;
    if (attempt.verificationPending && attempt.verificationReceipt) {
      onQueued?.();
      await waitForVerification(attempt);
      continue;
    }
    const cleanedRunIds = attempt.runIds.filter((id) => uploadedRunIds.has(id) || localRunIds.has(id) || !forecastRunIds.has(id));
    const effectiveAttempt = cleanedRunIds.length !== attempt.runIds.length
      ? { ...attempt, runIds: cleanedRunIds }
      : attempt;
    if (effectiveAttempt !== attempt) {
      await saveLocalStepAttempt(effectiveAttempt);
    }
    if (effectiveAttempt.runIds.some((id) => !uploadedRunIds.has(id))
      || effectiveAttempt.studentModelIds.some((id) => !uploadedModelIds.has(id))
      || effectiveAttempt.comparisonIds.some((id) => !uploadedComparisonIds.has(id))) {pendingCount++;continue;}
    const receipt = await requestVesselEvidence<VerifiedAttempt | VerificationReceipt>('/api/ilab/experiment-reports?queue=1', {
      ...context, attempt:{clientRef:effectiveAttempt.id,stepSequence:effectiveAttempt.stepSequence,runRefs:effectiveAttempt.runIds,
        modelClientRefs:effectiveAttempt.studentModelIds,comparisonClientRefs:effectiveAttempt.comparisonIds,answers:effectiveAttempt.answers,
        validationFeedback:effectiveAttempt.validationFeedback ?? null,outcome:effectiveAttempt.status === 'pending-review' ? 'submitted' : effectiveAttempt.status},
    });
    if ('verification' in receipt) {
      const accepted = { ...effectiveAttempt, verificationPending: true, verificationReceipt: true };
      await saveLocalStepAttempt(accepted);
      onQueued?.();
      await waitForVerification(accepted, receipt);
    } else {
      await saveVerifiedAttempt(effectiveAttempt, receipt);
    }
  }
  return {pendingCount};
}

export async function saveVesselCourseReport(reportClientRef: string, courseKey: VesselCourseKey,
  sections:VesselReportSections, runRefs:string[], action:'save'|'submit', expectedRevision?:number) {
  const result = await requestVesselEvidence<{report:VesselReportProgress}>('/api/ilab/experiment-reports', {
    reportClientRef,courseKey,courseVersion:VESSEL_COURSE_VERSION,report:{sections,runRefs,action,expectedRevision},
  });
  return result.report;
}
