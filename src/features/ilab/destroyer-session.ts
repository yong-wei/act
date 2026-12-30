import { prisma } from '@/lib/prisma';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import {
  assertDestroyerStepOrder,
  chooseBetterDestroyerAttempt,
  buildDestroyerReportHtml,
  DESTROYER_EXPERIMENT_KEY,
  DESTROYER_EXPERIMENT_TITLE,
  DESTROYER_MAX_POINTS,
  DESTROYER_STEP_BY_SEQ,
  readDestroyerSamples,
  scoreDestroyerStep,
  thinDestroyerSamples,
  type DestroyerReadings,
  type DestroyerSample,
} from '@/resources/simulations/simulations/destroyer-experiment';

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

export { toIlabHttpError };

export type DestroyerSessionView = BaseSessionView<DestroyerSample>;

type RunRecord = UnifiedRunRecord;

function viewOf(run: RunRecord, report?: IlabSyncReportInput | null): DestroyerSessionView {
  return buildBaseSessionView({
    run,
    readSamples: readDestroyerSamples,
    stepsCount: DESTROYER_STEP_BY_SEQ.size,
    report,
  }).view;
}

async function findRun(originId: string): Promise<RunRecord> {
  if (!/^dds_[A-Za-z0-9_]{1,48}$/.test(originId)) {
    throw new IlabServiceError('实验记录编号无效。', 400);
  }
  const run = await prisma.ilabExperimentRun.findUnique({ where: { originId } });
  if (!run) throw new IlabServiceError('实验记录不存在。', 404);
  return run;
}

export type OpenDestroyerSessionResult =
  | { connected: false }
  | {
      connected: true;
      resumed: boolean;
      session: DestroyerSessionView;
      grantToSet: IlabGrantPayload | null;
      user: IlabAuthUserSummary | null;
    };

export async function openDestroyerSession(input: {
  ticket?: string;
  grant?: IlabGrantPayload | null;
  experimentVersion?: string;
  forceNew?: boolean;
  platformUser?: { id: string; name?: string | null } | null;
}): Promise<OpenDestroyerSessionResult> {
  const experimentVersion = input.experimentVersion ?? 'legacy-v1';
  if (experimentVersion !== 'legacy-v1' && experimentVersion !== VESSEL_COURSE_VERSION) {
    throw new IlabServiceError('实验步骤版本无效。', 400);
  }
  return openUnifiedVesselSession({
    ticket: input.ticket,
    grant: input.grant,
    platformUser: input.platformUser,
    vesselId: 'destroyer-055',
    originPrefix: 'dds_',
    experimentVersion,
    forceNew: input.forceNew,
    courseVersion: VESSEL_COURSE_VERSION,
    experimentKey: 'destroyer',
    buildView: viewOf,
  });
}

export async function readDestroyerSession(
  originId: string,
  actor?: { userId?: string | null; grant?: IlabGrantPayload | null },
): Promise<DestroyerSessionView> {
  const run = await findRun(originId);
  if (actor) {
    await assertIlabRunAccess(run, actor);
  }
  const linkedReport = await loadLinkedCourseReportForRun({
    run,
    courseVersion: VESSEL_COURSE_VERSION,
    experimentKey: 'destroyer',
  });
  return viewOf(run, linkedReport);
}

export async function submitDestroyerStep(originId: string, input: {
  seq: number;
  readings: DestroyerReadings;
  samples: DestroyerSample[];
  startedAtMs: number;
  sketchImage?: string;
}): Promise<DestroyerSessionView> {
  if (!/^dds_[A-Za-z0-9_]{1,48}$/.test(originId)) {
    throw new IlabServiceError('实验记录编号无效。', 400);
  }
  const definition = DESTROYER_STEP_BY_SEQ.get(input.seq);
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
    stepsCount: DESTROYER_STEP_BY_SEQ.size,
    maxPoints: DESTROYER_MAX_POINTS,
    findRun: () => findRun(originId),
    validateLockedRun: (run) => {
      if (!run.originId.startsWith('dds_')) {
        throw new IlabServiceError('实验记录不存在。', 404);
      }
    },
    readSamples: readDestroyerSamples,
    thinSamples: thinDestroyerSamples,
    assertOrder: assertDestroyerStepOrder,
    chooseBetter: chooseBetterDestroyerAttempt,
    score: (samples, readings) => scoreDestroyerStep(input.seq, samples, readings),
  });
  return viewOf(saved);
}

export async function completeDestroyerSession(originId: string): Promise<{
  session: DestroyerSessionView;
  upload: IlabUploadBody | null;
  remote: { message: string };
  refreshedGrant: IlabGrantPayload | null;
  reportSaved: boolean;
  reportId: string | null;
  retryableUpload: boolean;
}> {
  return completeLegacyVesselSession({
    originId,
    experimentKey: DESTROYER_EXPERIMENT_KEY,
    experimentTitle: DESTROYER_EXPERIMENT_TITLE,
    shortLabel: ILAB_VESSEL_SHORT_LABEL.destroyer,
    maxPoints: DESTROYER_MAX_POINTS,
    expectedSeqs: [...DESTROYER_STEP_BY_SEQ.keys()],
    reportFilename: 'destroyer-experiment-report.html',
    localOnlyNoReportMessage: '报告已在本机生成。',
    devBypassReportSavedMessage: '本地演示没有回传实验空间。报告已保存到账号。',
    devBypassNoReportMessage: '本地演示没有回传实验空间。报告已生成。',
    findRun: () => findRun(originId),
    validateLockedRun: (run) => {
      if (!run.originId.startsWith('dds_')) {
        throw new IlabServiceError('实验记录不存在。', 404);
      }
    },
    readSamples: readDestroyerSamples,
    buildReportHtml: (run, steps) => buildDestroyerReportHtml({ displayName: run.displayName, steps }),
    buildView: viewOf,
  });
}
