import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { emptyAiLedger, isAiUsageLedger, recordAiCall, type AiUsageLedger } from './ai-data';
import type { IlabGrantPayload } from './grant-cookie';
import { recognizeSketch } from './sketch-recognition';
import {
  buildIlabUploadBody,
  formatIlabProjectTitle,
  formatIlabStepTitle,
  type IlabUploadBody,
  type StoredIlabStep,
} from './payload';
import { assertIlabRunOpen, IlabServiceError, withIlabRunLock } from './run-lock';
import { buildSafeStepWindow, ilabConfig, safeUploadWithAutoRefresh } from './session-shared';
import type { IlabAuthUserSummary } from './adapters/ilab-account-service';
import { syncPlatformReportForIlabRun } from './adapters/ilab-report-sync';
import {
  mergeStepDrafts,
  openIlabRun,
  parseStepDrafts,
  resolveUnifiedSessionActor,
} from './adapters/ilab-session-lifecycle';
import { resolveAuthoritativeIlabSyncState, type IlabSyncReportInput } from './sync-state-projection';

export interface UnifiedRunRecord {
  id: string;
  userId: string | null;
  reportId: string | null;
  originId: string;
  appId: string;
  ilabUsername: string;
  displayName: string;
  accessToken: string;
  tokenExpiresAt: Date | null;
  startTimeMs: bigint;
  status: number;
  score: number;
  vesselId?: string;
  steps: Prisma.JsonValue;
  stepDrafts: Prisma.JsonValue;
  aiLedger: Prisma.JsonValue;
  reportHtml: string | null;
  uploadStatus: string;
  uploadResult?: Prisma.JsonValue | null;
  attachmentResult?: Prisma.JsonValue | null;
  experimentVersion?: string;
}

export interface StoredSessionStep<TSample> extends StoredIlabStep {
  samples: TSample[];
  readings: Record<string, string>;
}

export interface BaseSessionView<TSample> {
  experimentVersion: string;
  userId: string | null;
  originId: string;
  displayName: string;
  status: number;
  score: number;
  uploadStatus: string;
  uploadMode: 'local-only' | 'dev-bypass' | 'ilab-remote';
  retryableUpload: boolean;
  currentSeq: number;
  draftActiveSeq?: number;
  reportReady: boolean;
  reportId: string | null;
  reportClientRef?: string;
  reportHtml: string | null;
  stepDrafts: Record<string, Record<string, string>>;
  steps: Array<{
    seq: number;
    title: string;
    earnedPoints: number;
    maxPoints: number;
    evaluation: string;
    remarks: string;
    readings: Record<string, string>;
    samples: TSample[];
  }>;
}

export interface LinkedCourseReportRow {
  id: string;
  clientRef: string | null;
  experimentKey: string;
  status: string;
  revision: number;
  score: number;
  finalizedAt: Date | null;
}

export function readSessionReadings(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const readings: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') readings[key] = item.slice(0, 400);
    else if (typeof item === 'number' && Number.isFinite(item)) readings[key] = String(item);
  }
  return readings;
}

export function readSessionSteps<TSample>(
  value: Prisma.JsonValue,
  readSamples: (raw: unknown) => TSample[],
): StoredSessionStep<TSample>[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const record = item as unknown as StoredSessionStep<TSample>;
    if (typeof record.seq !== 'number') return [];
    return [{
      ...record,
      samples: readSamples(record.samples),
      readings: readSessionReadings(record.readings),
    }];
  });
}

export function readSessionLedger(value: Prisma.JsonValue): AiUsageLedger {
  return isAiUsageLedger(value) ? value : emptyAiLedger();
}

export function resolveCurrentStepSeq(
  steps: ReadonlyArray<{ seq: number }>,
  stepsCount: number,
  expectedSeqs?: readonly number[],
): number {
  const done = new Set(steps.map((step) => step.seq));
  if (expectedSeqs && expectedSeqs.length > 0) {
    for (const seq of expectedSeqs) {
      if (!done.has(seq)) return seq;
    }
    return expectedSeqs.length;
  }
  for (let seq = 1; seq <= stepsCount; seq += 1) {
    if (!done.has(seq)) return seq;
  }
  return stepsCount;
}

export async function loadLinkedCourseReportForRun(input: {
  run: Pick<UnifiedRunRecord, 'experimentVersion' | 'userId' | 'reportId' | 'stepDrafts'>;
  courseVersion: string;
  experimentKey?: string;
}): Promise<LinkedCourseReportRow | null> {
  const { run, courseVersion, experimentKey } = input;
  if (run.experimentVersion !== courseVersion || !run.userId) return null;
  const drafts = parseStepDrafts(run.stepDrafts);
  const clientRef = drafts.courseState?.reportClientRef;
  if (!run.reportId && typeof clientRef !== 'string') return null;

  const select = {
    id: true,
    clientRef: true,
    experimentKey: true,
    status: true,
    revision: true,
    score: true,
    finalizedAt: true,
  } as const;

  if (typeof prisma.virtualSimulationReport?.findFirst === 'function') {
    return prisma.virtualSimulationReport.findFirst({
      where: {
        userId: run.userId,
        ...(experimentKey ? { experimentKey } : {}),
        experimentVersion: courseVersion,
        ...(run.reportId ? { id: run.reportId } : { clientRef: String(clientRef) }),
      },
      select,
    }).catch(() => null);
  }
  if (run.reportId && typeof prisma.virtualSimulationReport?.findUnique === 'function') {
    return prisma.virtualSimulationReport.findUnique({
      where: { id: run.reportId },
      select,
    }).catch(() => null);
  }
  return null;
}

export function buildBaseSessionView<TSample>(input: {
  run: UnifiedRunRecord;
  readSamples: (raw: unknown) => TSample[];
  stepsCount: number;
  expectedSeqs?: readonly number[];
  report?: IlabSyncReportInput | null;
}): {
  view: BaseSessionView<TSample>;
  steps: StoredSessionStep<TSample>[];
  syncState: ReturnType<typeof resolveAuthoritativeIlabSyncState>;
} {
  const { run, readSamples, stepsCount, expectedSeqs, report } = input;
  const steps = readSessionSteps(run.steps, readSamples);
  const drafts = parseStepDrafts(run.stepDrafts);
  const syncState = resolveAuthoritativeIlabSyncState(run, report);
  const view: BaseSessionView<TSample> = {
    experimentVersion: run.experimentVersion ?? 'legacy-v1',
    userId: run.userId,
    originId: run.originId,
    displayName: run.displayName,
    status: run.status,
    score: run.score,
    uploadStatus: run.uploadStatus,
    uploadMode: syncState.uploadMode,
    retryableUpload: syncState.retryableUpload,
    currentSeq: resolveCurrentStepSeq(steps, stepsCount, expectedSeqs),
    ...(drafts.activeSeq !== undefined ? { draftActiveSeq: drafts.activeSeq } : {}),
    reportReady: Boolean(run.reportHtml),
    reportId: run.reportId,
    reportHtml: run.reportHtml,
    stepDrafts: drafts.bySeq,
    ...(typeof drafts.courseState?.reportClientRef === 'string'
      ? { reportClientRef: drafts.courseState.reportClientRef }
      : {}),
    steps: steps.map((step) => ({
      seq: step.seq,
      title: step.title,
      earnedPoints: step.earnedPoints,
      maxPoints: step.maxPoints,
      evaluation: step.evaluation,
      remarks: step.remarks,
      readings: step.readings,
      samples: step.samples,
    })),
  };
  return { view, steps, syncState };
}

export async function openUnifiedVesselSession<TView>(input: {
  ticket?: string;
  grant?: IlabGrantPayload | null;
  platformUser?: { id: string; name?: string | null } | null;
  vesselId: string;
  originPrefix: string;
  experimentVersion: string;
  forceNew?: boolean;
  courseVersion: string;
  experimentKey?: string;
  buildView: (run: UnifiedRunRecord, report: LinkedCourseReportRow | null) => TView;
}): Promise<
  | { connected: false }
  | {
      connected: true;
      resumed: boolean;
      session: TView;
      grantToSet: IlabGrantPayload | null;
      user: IlabAuthUserSummary | null;
    }
> {
  const actor = await resolveUnifiedSessionActor({
    ticket: input.ticket,
    grant: input.grant,
    platformUser: input.platformUser,
  });
  if (!actor) {
    return { connected: false };
  }

  const { run, resumed } = await openIlabRun({
    actor,
    vesselId: input.vesselId,
    originPrefix: input.originPrefix,
    experimentVersion: input.experimentVersion,
    forceNew: input.forceNew,
  });
  const linkedReport = await loadLinkedCourseReportForRun({
    run,
    courseVersion: input.courseVersion,
    experimentKey: input.experimentKey,
  });
  return {
    connected: true,
    resumed,
    session: input.buildView(run, linkedReport),
    grantToSet: actor.grantToSet,
    user: actor.user,
  };
}

export function assertLegacyV1StepSubmission(run: Pick<UnifiedRunRecord, 'experimentVersion'>): void {
  if ((run.experimentVersion ?? 'legacy-v1') !== 'legacy-v1') {
    throw new IlabServiceError('请通过本次实验的证据提交入口提交新版步骤。', 409);
  }
}

export function assertLegacyV1Completion(run: Pick<UnifiedRunRecord, 'experimentVersion'>): void {
  if ((run.experimentVersion ?? 'legacy-v1') !== 'legacy-v1') {
    throw new IlabServiceError('新版实验需通过课程报告提交流程同步至实验空间。', 409);
  }
}

export async function submitLegacyVesselStep<TSample, TScored extends
  | { ok: false; message: string }
  | { ok: true; earnedPoints: number; maxPoints: number; evaluation: string; remarks: string }>(input: {
  originId: string;
  seq: number;
  title: string;
  expectTime: number;
  readings: Record<string, string>;
  samples: TSample[];
  startedAtMs: number;
  sketchImage?: string;
  hasSketchField: boolean;
  stepsCount: number;
  expectedSeqs?: readonly number[];
  maxPoints: number;
  findRun: () => Promise<UnifiedRunRecord>;
  validateLockedRun: (run: UnifiedRunRecord) => void;
  readSamples: (raw: unknown) => TSample[];
  thinSamples: (samples: TSample[]) => TSample[];
  assertOrder: (completedSeqs: number[], seq: number) => string | null | undefined;
  chooseBetter: (
    previous: { earnedPoints: number },
    next: { earnedPoints: number },
  ) => { keptPrevious: boolean };
  score: (samples: TSample[], readings: Record<string, string>) => TScored;
  formatText?: (value: string) => string;
}): Promise<UnifiedRunRecord> {
  const existingRun = await input.findRun();
  assertLegacyV1StepSubmission(existingRun);

  const samples = input.thinSamples(input.readSamples(input.samples));
  const readings = { ...input.readings };
  delete readings.sketchImage;
  const recognition = input.hasSketchField
    ? await recognizeSketch({ image: input.sketchImage ?? '' })
    : null;
  if (recognition && !recognition.ok) {
    throw new IlabServiceError(recognition.message, 422);
  }
  if (recognition?.ok) {
    Object.assign(readings, recognition.fields);
  }
  const scored = input.score(samples, readings);
  if (!scored.ok) {
    throw new IlabServiceError(scored.message, 422);
  }
  const formatText = input.formatText ?? ((value: string) => value);

  return withIlabRunLock(input.originId, async (run, tx) => {
    input.validateLockedRun(run);
    assertLegacyV1StepSubmission(run);
    assertIlabRunOpen(run);
    const steps = readSessionSteps(run.steps, input.readSamples);
    const order = input.assertOrder(steps.map((step) => step.seq), input.seq);
    if (order) {
      throw new IlabServiceError(order, 422);
    }
    const existing = steps.find((step) => step.seq === input.seq);
    if (existing && input.chooseBetter({ earnedPoints: existing.earnedPoints }, { earnedPoints: scored.earnedPoints }).keptPrevious) {
      return run;
    }
    const window = buildSafeStepWindow({
      startedAtMs: input.startedAtMs,
      runStartTimeMs: run.startTimeMs,
      existingSteps: steps,
      seq: input.seq,
    });
    const stored: StoredSessionStep<TSample> = {
      seq: input.seq,
      title: input.title,
      startTime: window.startTime,
      endTime: window.endTime,
      timeUsed: window.timeUsed,
      expectTime: input.expectTime,
      earnedPoints: scored.earnedPoints,
      maxPoints: scored.maxPoints,
      repeatCount: (existing?.repeatCount ?? 0) + 1,
      evaluation: formatText(scored.evaluation),
      scoringModel: '对照曲线读数',
      remarks: formatText(scored.remarks),
      samples,
      readings,
    };
    const nextSteps = [...steps.filter((step) => step.seq !== input.seq), stored];
    const nextDrafts = mergeStepDrafts(run.stepDrafts, {
      removeSeq: input.seq,
      activeSeq: resolveCurrentStepSeq(nextSteps, input.stepsCount, input.expectedSeqs),
    });
    const ledger = recognition?.ok ? recordAiCall(readSessionLedger(run.aiLedger), recognition.call) : readSessionLedger(run.aiLedger);
    return tx.ilabExperimentRun.update({
      where: { originId: input.originId },
      data: {
        steps: nextSteps as unknown as Prisma.InputJsonValue,
        stepDrafts: nextDrafts as unknown as Prisma.InputJsonValue,
        aiLedger: ledger as unknown as Prisma.InputJsonValue,
        score: Math.round((nextSteps.reduce((sum, step) => sum + step.earnedPoints, 0) / input.maxPoints) * 100),
      },
    });
  });
}

function isFinalizedLegacyUploadStatus(uploadStatus: string): boolean {
  return uploadStatus === 'uploaded' || uploadStatus === 'local-only' || uploadStatus === 'skipped';
}

export async function completeLegacyVesselSession<TSample, TView>(input: {
  originId: string;
  experimentKey: string;
  experimentTitle: string;
  shortLabel: string;
  maxPoints: number;
  expectedSeqs: readonly number[];
  reportFilename: string;
  localOnlyNoReportMessage: string;
  devBypassReportSavedMessage: string;
  devBypassNoReportMessage: string;
  findRun: () => Promise<UnifiedRunRecord>;
  validateLockedRun: (run: UnifiedRunRecord) => void;
  readSamples: (raw: unknown) => TSample[];
  buildReportHtml: (run: UnifiedRunRecord, steps: StoredSessionStep<TSample>[]) => string;
  buildView: (run: UnifiedRunRecord) => TView;
}): Promise<{
  session: TView;
  upload: IlabUploadBody | null;
  remote: { message: string };
  refreshedGrant: IlabGrantPayload | null;
  reportSaved: boolean;
  reportId: string | null;
  retryableUpload: boolean;
}> {
  const initialRun = await input.findRun();
  assertLegacyV1Completion(initialRun);

  const preflight = await withIlabRunLock(input.originId, async (lockedRun) => {
    input.validateLockedRun(lockedRun);
    assertLegacyV1Completion(lockedRun);

    if (lockedRun.status === 1 && lockedRun.reportHtml && isFinalizedLegacyUploadStatus(lockedRun.uploadStatus)) {
      return {
        alreadyCompleted: true as const,
        run: lockedRun,
      };
    }

    const steps = readSessionSteps(lockedRun.steps, input.readSamples);
    const done = new Set(steps.map((step) => step.seq));
    for (const seq of input.expectedSeqs) {
      if (!done.has(seq)) {
        throw new IlabServiceError('请先完成全部实验步骤。', 422);
      }
    }

    const earnedTotal = steps.reduce((sum, item) => sum + item.earnedPoints, 0);
    const reportHtml = input.buildReportHtml(lockedRun, steps);
    const stepScores = steps.map((item) => ({
      seq: item.seq,
      title: item.title,
      earnedPoints: item.earnedPoints,
      maxPoints: item.maxPoints,
      evaluation: item.evaluation,
      remarks: item.remarks,
    }));

    return {
      alreadyCompleted: false as const,
      run: lockedRun,
      steps,
      earnedTotal,
      reportHtml,
      stepScores,
    };
  });

  if (preflight.alreadyCompleted) {
    return {
      session: input.buildView(preflight.run),
      upload: null,
      remote: {
        message: preflight.run.uploadStatus === 'local-only'
          ? '实验报告已保存到本平台账号。'
          : '实验成绩和报告已经回传。',
      },
      refreshedGrant: null,
      reportSaved: Boolean(preflight.run.reportId),
      reportId: preflight.run.reportId,
      retryableUpload: false,
    };
  }

  const { run, steps, earnedTotal, reportHtml, stepScores } = preflight;
  const { reportId } = await syncPlatformReportForIlabRun({
    runId: run.id,
    userId: run.userId,
    experimentKey: input.experimentKey,
    experimentVersion: 'legacy-v1',
    title: input.experimentTitle,
    score: earnedTotal,
    maxScore: input.maxPoints,
    reportHtml,
    stepScores,
  });

  const uploadMode = resolveAuthoritativeIlabSyncState(run).uploadMode;
  if (uploadMode === 'local-only') {
    const lockedSaved = await withIlabRunLock(input.originId, async (latest, tx) => {
      input.validateLockedRun(latest);
      assertLegacyV1Completion(latest);
      // 单调守卫：绝不将已成功回传的 uploaded 降级为 local-only
      if (latest.uploadStatus === 'uploaded') {
        if (reportId && !latest.reportId) {
          return tx.ilabExperimentRun.update({
            where: { originId: input.originId },
            data: { reportId },
          });
        }
        return latest;
      }
      const endTimeMs = Date.now();
      const timeUsedSeconds = Math.max(1, Math.floor((endTimeMs - Number(latest.startTimeMs)) / 1000));
      return tx.ilabExperimentRun.update({
        where: { originId: input.originId },
        data: {
          status: 1,
          score: Math.round((earnedTotal / input.maxPoints) * 100),
          endTimeMs: BigInt(endTimeMs),
          timeUsedSeconds,
          reportHtml,
          uploadStatus: 'local-only',
          ...(reportId ? { reportId } : {}),
        },
      });
    });

    if (lockedSaved.uploadStatus === 'uploaded') {
      return {
        session: input.buildView(lockedSaved),
        upload: null,
        remote: { message: '实验成绩和报告已经回传。' },
        refreshedGrant: null,
        reportSaved: Boolean(lockedSaved.reportId ?? reportId),
        reportId: lockedSaved.reportId ?? reportId,
        retryableUpload: false,
      };
    }

    return {
      session: input.buildView(lockedSaved),
      upload: null,
      remote: { message: reportId ? '实验报告已保存到本平台账号。' : input.localOnlyNoReportMessage },
      refreshedGrant: null,
      reportSaved: Boolean(reportId),
      reportId,
      retryableUpload: false,
    };
  }

  const bypass = uploadMode === 'dev-bypass';
  const config = ilabConfig();
  const labeledSteps = steps.map((step) => ({
    ...step,
    title: formatIlabStepTitle(input.shortLabel, step.title),
  }));
  const upload = buildIlabUploadBody({
    username: run.ilabUsername,
    appId: bypass ? 'dev' : run.appId,
    originId: run.originId,
    title: formatIlabProjectTitle(input.experimentTitle),
    childProjectTitle: input.experimentTitle,
    status: 1,
    steps: labeledSteps,
    ledger: readSessionLedger(run.aiLedger),
    pointTotal: input.maxPoints,
    runStartTimeMs: Number(run.startTimeMs),
  });

  if (bypass) {
    const lockedSaved = await withIlabRunLock(input.originId, async (latest, tx) => {
      input.validateLockedRun(latest);
      assertLegacyV1Completion(latest);
      // 单调守卫：绝不将已成功回传的 uploaded 降级为 skipped
      if (latest.uploadStatus === 'uploaded') {
        if (reportId && !latest.reportId) {
          return tx.ilabExperimentRun.update({
            where: { originId: input.originId },
            data: { reportId },
          });
        }
        return latest;
      }
      return tx.ilabExperimentRun.update({
        where: { originId: input.originId },
        data: {
          status: 1,
          score: upload.score,
          endTimeMs: BigInt(upload.endTime),
          timeUsedSeconds: upload.timeUsed,
          reportHtml,
          uploadStatus: 'skipped',
          uploadResult: { skipped: true, reason: 'dev-bypass' },
          ...(reportId ? { reportId } : {}),
        },
      });
    });

    if (lockedSaved.uploadStatus === 'uploaded') {
      return {
        session: input.buildView(lockedSaved),
        upload: null,
        remote: { message: '实验成绩和报告已经回传。' },
        refreshedGrant: null,
        reportSaved: Boolean(lockedSaved.reportId ?? reportId),
        reportId: lockedSaved.reportId ?? reportId,
        retryableUpload: false,
      };
    }

    return {
      session: input.buildView(lockedSaved),
      upload,
      remote: { message: reportId ? input.devBypassReportSavedMessage : input.devBypassNoReportMessage },
      refreshedGrant: null,
      reportSaved: Boolean(reportId),
      reportId,
      retryableUpload: false,
    };
  }

  const uploadOutcome = await safeUploadWithAutoRefresh<UnifiedRunRecord>({
    run: reportId ? { ...run, reportId } : run,
    config,
    upload,
    reportFilename: input.reportFilename,
    reportTitle: `${input.experimentTitle}实验报告`,
    reportHtml,
    uploadResultMeta: { stage: 'finalized' },
  });

  if (!uploadOutcome.ok) {
    return {
      session: input.buildView({ ...uploadOutcome.saved, reportId: uploadOutcome.saved.reportId ?? reportId }),
      upload,
      remote: {
        message: `实验记录与报告已保存到本平台，但实验空间回传暂未成功（${uploadOutcome.errorMessage}），请点击“重新回传实验空间”重试。`,
      },
      refreshedGrant: null,
      reportSaved: Boolean(reportId),
      reportId,
      retryableUpload: true,
    };
  }

  return {
    session: input.buildView({ ...uploadOutcome.saved, reportId: uploadOutcome.saved.reportId ?? reportId }),
    upload,
    remote: { message: reportId ? '成绩和实验报告已回传，并已同步保存到本平台账号。' : '成绩和实验报告已回传。' },
    refreshedGrant: uploadOutcome.refreshedGrant,
    reportSaved: Boolean(reportId),
    reportId,
    retryableUpload: false,
  };
}
