import { prisma } from '@/lib/prisma';
import {
  assertVesselStepOrder,
  chooseBetterVesselAttempt,
  buildVesselReportHtml,
  readVesselSamples,
  thinVesselSamples,
  vesselMaxPoints,
  type VesselExperiment,
  type VesselReadings,
  type VesselSample,
} from '@/resources/simulations/simulations/vessel-experiment';
import { findVesselExperiment, VESSEL_EXPERIMENTS } from '@/resources/simulations/simulations/vessel-experiments';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';

import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';

import { buildAuditTelemetry, maskOriginId, type VesselAuditTelemetry } from './telemetry-redaction';
import type { IlabGrantPayload } from './grant-cookie';
import { ILAB_VESSEL_SHORT_LABEL, type IlabUploadBody } from './payload';
import { IlabServiceError, toIlabHttpError } from './run-lock';
import type { IlabAuthUserSummary } from './adapters/ilab-account-service';
import { assertIlabRunAccess } from './adapters/ilab-session-lifecycle';
import type { IlabSyncReportInput } from './sync-state-projection';
import {
  buildBaseSessionView,
  completeLegacyVesselSession,
  loadLinkedCourseReportForRun,
  openUnifiedVesselSession,
  submitLegacyVesselStep,
  type BaseSessionView,
  type UnifiedRunRecord,
} from './vessel-session-core';

export { toIlabHttpError, maskOriginId, type VesselAuditTelemetry };

export interface VesselSessionView extends BaseSessionView<VesselSample> {
  auditTelemetry: VesselAuditTelemetry;
}

type RunRecord = UnifiedRunRecord;

function experimentFromOrigin(originId: string): VesselExperiment {
  const experiment = VESSEL_EXPERIMENTS.find((item) => new RegExp(`^${item.originPrefix}[A-Za-z0-9_]{1,48}$`).test(originId));
  if (!experiment) throw new IlabServiceError('实验记录编号无效。', 400);
  return experiment;
}

function viewOf(
  experiment: VesselExperiment,
  run: RunRecord,
  report?: IlabSyncReportInput | null,
): VesselSessionView {
  const { view, steps, syncState } = buildBaseSessionView({
    run,
    readSamples: readVesselSamples,
    stepsCount: experiment.steps.length,
    expectedSeqs: experiment.steps.map((step) => step.seq),
    report,
  });
  return {
    ...view,
    auditTelemetry: buildAuditTelemetry({
      originId: run.originId,
      uploadMode: syncState.uploadMode,
      uploadStatus: run.uploadStatus,
      completedStepCount: steps.length,
      totalSamplePoints: steps.reduce((sum, step) => sum + step.samples.length, 0),
      ledgerValue: run.aiLedger,
      syncState,
    }),
  };
}

async function findRun(originId: string): Promise<{ experiment: VesselExperiment; run: RunRecord }> {
  const experiment = experimentFromOrigin(originId);
  const run = await prisma.ilabExperimentRun.findUnique({ where: { originId } });
  if (!run || run.vesselId !== experiment.vesselId) throw new IlabServiceError('实验记录不存在。', 404);
  return { experiment, run };
}

function clip(value: string): string {
  return value.length <= 200 ? value : value.slice(0, 200);
}

export type OpenVesselSessionResult =
  | { connected: false }
  | {
      connected: true;
      resumed: boolean;
      session: VesselSessionView;
      grantToSet: IlabGrantPayload | null;
      user: IlabAuthUserSummary | null;
    };

export async function openVesselSession(input: {
  ticket?: string;
  grant?: IlabGrantPayload | null;
  experimentKey: string;
  forceNew?: boolean;
  experimentVersion?: string;
  platformUser?: { id: string; name?: string | null } | null;
}): Promise<OpenVesselSessionResult> {
  const experiment = findVesselExperiment(input.experimentKey);
  if (!experiment) throw new IlabServiceError('实验不存在。', 404);
  if (input.experimentVersion && !['legacy-v1', VESSEL_COURSE_VERSION].includes(input.experimentVersion)) {
    throw new IlabServiceError('实验课程版本不存在。', 400);
  }
  return openUnifiedVesselSession({
    ticket: input.ticket,
    grant: input.grant,
    platformUser: input.platformUser,
    vesselId: experiment.vesselId,
    originPrefix: experiment.originPrefix,
    experimentVersion: input.experimentVersion ?? 'legacy-v1',
    forceNew: input.forceNew,
    courseVersion: VESSEL_COURSE_VERSION,
    experimentKey: experiment.route.split('/').at(-1),
    buildView: (run, linkedReport) => viewOf(experiment, run, linkedReport),
  });
}

export async function readVesselSession(
  originId: string,
  actor?: { userId?: string | null; grant?: IlabGrantPayload | null },
): Promise<VesselSessionView> {
  const { experiment, run } = await findRun(originId);
  if (actor) {
    await assertIlabRunAccess(run, actor);
  }
  const report = await loadLinkedCourseReportForRun({
    run,
    courseVersion: VESSEL_COURSE_VERSION,
    experimentKey: experiment.route.split('/').at(-1),
  });
  const view = viewOf(experiment, run, report);
  if (run.experimentVersion === VESSEL_COURSE_VERSION && run.userId) {
    const [recordedRuns, attempts] = report ? await Promise.all([
      prisma.simulationRun.findMany({where: {ownerUserId: run.userId, sourceDomain: 'ilab-course',
        summary: {path: ['reportId'], equals: report.id}}, select: {summary: true}}),
      prisma.stepSubmissionAttempt.findMany({where: {userId: run.userId,
        experimentKey: `${report.experimentKey}:${report.clientRef}`,
        status: {notIn: ['invalid_run', 'model_mismatch']}}, select: {stepKey: true}, distinct: ['stepKey']}),
    ]) : [[], []];
    const totals = recordedRuns.reduce((sum, record) => {
      const summary = record.summary as {controlCount: number; chunkCount: number};
      return {points: sum.points + summary.controlCount, chunks: sum.chunks + summary.chunkCount};
    }, {points: 0, chunks: 0});
    view.auditTelemetry = {
      ...view.auditTelemetry,
      completedStepCount: attempts.length,
      totalSamplePoints: totals.points,
      persistedChunkCount: totals.chunks,
      controlSampleCadenceS: .05,
    };
  }
  return view;
}

export async function submitVesselStep(originId: string, input: {
  experimentKey: string;
  seq: number;
  readings: VesselReadings;
  samples: VesselSample[];
  startedAtMs: number;
  sketchImage?: string;
}): Promise<VesselSessionView> {
  const experiment = experimentFromOrigin(originId);
  if (input.experimentKey !== experiment.key) throw new IlabServiceError('实验记录和当前实验对不上。', 400);
  const definition = experiment.steps.find((step) => step.seq === input.seq);
  if (!definition) throw new IlabServiceError('实验步骤不存在。', 400);

  const saved = await submitLegacyVesselStep({
    originId,
    seq: definition.seq,
    title: definition.title,
    expectTime: definition.expectTime,
    readings: input.readings,
    samples: input.samples,
    startedAtMs: input.startedAtMs,
    sketchImage: input.sketchImage,
    hasSketchField: definition.fields.some((field) => field.kind === 'sketch'),
    stepsCount: experiment.steps.length,
    expectedSeqs: experiment.steps.map((step) => step.seq),
    maxPoints: vesselMaxPoints(experiment.steps),
    findRun: async () => (await findRun(originId)).run,
    validateLockedRun: (run) => {
      if (run.vesselId !== experiment.vesselId) {
        throw new IlabServiceError('实验记录不存在。', 404);
      }
    },
    readSamples: readVesselSamples,
    thinSamples: thinVesselSamples,
    assertOrder: (completedSeqs, seq) => assertVesselStepOrder(experiment.steps, completedSeqs, seq),
    chooseBetter: chooseBetterVesselAttempt,
    score: (samples, readings) => experiment.score(definition, samples, readings),
    formatText: clip,
  });
  return viewOf(experiment, saved);
}

export async function completeVesselSession(originId: string): Promise<{
  session: VesselSessionView;
  upload: IlabUploadBody | null;
  remote: { message: string };
  refreshedGrant: IlabGrantPayload | null;
  reportSaved: boolean;
  reportId: string | null;
  retryableUpload: boolean;
}> {
  const { experiment } = await findRun(originId);
  const routeSlug = experiment.route.split('/').at(-1) as VesselCourseKey | undefined;
  const shortLabel = (routeSlug && ILAB_VESSEL_SHORT_LABEL[routeSlug]) || experiment.title;

  return completeLegacyVesselSession({
    originId,
    experimentKey: experiment.key,
    experimentTitle: experiment.title,
    shortLabel,
    maxPoints: vesselMaxPoints(experiment.steps),
    expectedSeqs: experiment.steps.map((step) => step.seq),
    reportFilename: `${experiment.key}-report.html`,
    localOnlyNoReportMessage: '报告已在本机生成。',
    devBypassReportSavedMessage: '本地演示没有回传实验空间。报告已保存到账号。',
    devBypassNoReportMessage: '本地演示没有回传实验空间。报告已生成。',
    findRun: async () => (await findRun(originId)).run,
    validateLockedRun: (run) => {
      if (run.vesselId !== experiment.vesselId) {
        throw new IlabServiceError('实验记录不存在。', 404);
      }
    },
    readSamples: readVesselSamples,
    buildReportHtml: (run, steps) => buildVesselReportHtml(experiment, { displayName: run.displayName, steps }),
    buildView: (run) => viewOf(experiment, run),
  });
}
