import { createHash } from 'node:crypto';
import { Prisma, type VirtualSimulationReport } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { canonicalJson, studentModelContentHash } from '@/lib/student-model-artifact-contract/server-hash';
import { readSimulationTraceChunk,writeSimulationTraceChunk } from '@/lib/data-governance/simulation-trace-cas';
import { computeVirtualSimulationServerStep } from '@/lib/control-engine/server';
import { measuredWindow, type IdentificationChannel } from '@/resources/simulations/experiments/student-analysis';
import type { VesselRunEvidence } from '@/features/simulations/run-evidence';
import type { VesselTraceChunk } from './course-evidence-contract';
import { findVesselCourse } from '@/resources/simulations/experiments/course-catalog';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { VESSEL_EVIDENCE_DOMAIN, vesselRunStorageSummary } from './course-evidence-service';
import type { VesselCourseArtifactInput } from './course-artifact-contract';
import { IlabServiceError } from './run-lock';
import { validateSavedVesselAttempt } from './course-attempt-validation';
import { summarizeVesselReview, type VesselStepReview } from './course-report-review-contract';
import { vesselComparisonFactors } from '@/resources/simulations/experiments/comparison-factors';
import type { VesselEvidenceOpening } from './course-evidence-contract';
import { buildVesselCourseReportHtml, type VesselReportEvidence } from '@/features/simulations/course-report';
import { studentModelSaveSchema } from '@/lib/student-model-artifact-contract';
import { hasVerifiedVesselEvidence, verifyVesselEvidenceRun } from './course-evidence-chunks';
import { computeObjectiveCourseProvisionalScore, groupAttemptsBySeq } from './course-provisional-score';
import { evaluateStepInterpretationWithAiRubric, sanitizeSimulationPromptInput } from './course-ai-rubric-scorer';
import { isAiRubricEligibleStep } from './course-step-answer-keys';
import { scoreVesselStepAttemptV2, V2_SCORING_VERSION } from './course-v2-scoring';
import {
  generateAndPersistCourseReportAiAnalysis,
  seedSubmittedReportAiAnalysis,
  type VesselLearningPerformanceDigest,
} from './course-report-ai-analysis';
import {
  buildComparisonScoringSnapshot,
  buildModelScoringSnapshot,
  buildReportDigestAndOverview,
  buildRunScoringSnapshot,
} from './course-report-digest-builder';
import type { VesselReportOverviewData } from '@/features/simulations/report-learning-charts';
export { buildVesselCourseReportHtml } from '@/features/simulations/course-report';

const VESSEL_ID_BY_COURSE_KEY: Record<string, string> = {
  destroyer: 'destroyer-055',
  lng: 'fleet-lng-changheng',
  container: 'fleet-container-msc',
  cruise: 'fleet-cruise-adora',
  drilling: 'fleet-drill-hysy981',
  icebreaker: 'fleet-icebreaker-xuelong',
  dredger: 'fleet-dredger-tianjing',
};

function resolveStudentModelChannel(io: { inputChannel?: string; outputChannel?: string } | undefined): IdentificationChannel | null {
  if (!io) return null;
  if (io.inputChannel === 'WinchReferenceDifferential') return 'winch-reference-to-sway';
  if (io.inputChannel === 'WinchSpeedDifferential') return 'winch-speed-to-sway';
  if (io.inputChannel === 'EquivalentAzimuth' && io.outputChannel === 'YawRate') return 'azimuth-to-yaw';
  if (io.outputChannel === 'EquivalentAzimuth') return 'azimuth-servo';
  if (io.inputChannel === 'FinDifferential' && io.outputChannel === 'EstimatedRoll') return 'fin-to-roll';
  if (io.outputChannel === 'YawRate') return 'rudder-to-yaw';
  if (io.outputChannel?.startsWith('SurfaceEncoder')) return 'rudder-servo';
  if (io.inputChannel === 'ShaftReference0' && io.outputChannel === 'SpeedLog') return 'shaft-reference-to-speed';
  if (io.outputChannel === 'SpeedLog') return 'shaft-to-speed';
  return null;
}

/**
 * 服务端真实核验独立模型对照指标：
 * 从已核验运行的 CAS SimulationTrace 原始分块重建物理实测窗口，并基于服务端冻结模型调用 Rust WASM
 * `student_model_analysis` (`operation: 'predict'`) 重算 `rmse`/`fit_percent`/`peak_error`，完全不信任客户端数组。
 * 若运行未核验或属于闭环/3-DOF DP 等无法走线性 predict 的路径，返回 null（保持未核验状态，不获高 FIT 加分）。
 */
async function verifyComparisonMetricsFromServerTrace(input: {
  userId: string;
  experimentKey: string;
  comparison: NonNullable<VesselCourseArtifactInput['comparison']>;
}): Promise<Record<string, number | null> | null> {
  const { userId, experimentKey, comparison } = input;
  if (comparison.purpose !== 'validation') return null;
  if (comparison.mode !== 'hull_model' && comparison.mode !== 'command_to_output') return null;
  try {
    let physical = await prisma.simulationRun.findFirst({
      where: { ownerUserId: userId, sourceDomain: VESSEL_EVIDENCE_DOMAIN, sourceRefId: comparison.runRef },
      include: { traces: { orderBy: { chunkIndex: 'asc' }, select: { sampleStorageUri: true } } },
    });
    if (!physical) return null;
    const preSummary = vesselRunStorageSummary(physical);
    if (preSummary.experimentKey !== experimentKey) return null;
    // 若客户端以 deferVerification=true 上传运行并紧接着上传对照，在事务锁外先完成该运行核验，杜绝漏算服务端 FIT
    if ((preSummary.controlCount || preSummary.nativeCount || preSummary.fineCount) && !hasVerifiedVesselEvidence(physical)) {
      await verifyVesselEvidenceRun(userId, physical.sourceRefId);
      physical = await prisma.simulationRun.findFirst({
        where: { ownerUserId: userId, sourceDomain: VESSEL_EVIDENCE_DOMAIN, sourceRefId: comparison.runRef },
        include: { traces: { orderBy: { chunkIndex: 'asc' }, select: { sampleStorageUri: true } } },
      });
    }
    const [model, actuator] = await Promise.all([
      prisma.studentModelArtifact.findFirst({
        where: { clientRef: comparison.modelClientRef, userId, experimentKey },
      }),
      comparison.actuatorModelClientRef
        ? prisma.studentModelArtifact.findFirst({
            where: { clientRef: comparison.actuatorModelClientRef, userId, experimentKey },
          })
        : Promise.resolve(null),
    ]);
    if (!physical || !model || !hasVerifiedVesselEvidence(physical)) return null;
    const summary = vesselRunStorageSummary(physical);
    const structure = model.structure as { kind?: string } | null;
    if (!structure || structure.kind === 'dp_low_freq3') return null;
    const io = model.ioContract as { inputChannel?: string; outputChannel?: string } | null;
    const channel = resolveStudentModelChannel(io ?? undefined);
    if (!channel) return null;
    const jointReference = channel === 'shaft-reference-to-speed' || channel === 'winch-reference-to-sway';
    if (comparison.mode === 'command_to_output' && !jointReference && !actuator) return null;

    const tracePoints: VesselTraceChunk['points'] = [];
    const nativeSensorSamples: NonNullable<VesselTraceChunk['nativeSamples']> = [];
    for (const row of physical.traces) {
      if (!row.sampleStorageUri) continue;
      const chunk = await readSimulationTraceChunk<VesselTraceChunk>(row.sampleStorageUri);
      if (Array.isArray(chunk.points)) tracePoints.push(...chunk.points);
      if (Array.isArray(chunk.nativeSamples)) nativeSensorSamples.push(...chunk.nativeSamples);
    }
    if (tracePoints.length < 20) return null;

    const reconstructedRun = {
      id: physical.sourceRefId,
      lastTimeS: summary.lastTimeS,
      trace: tracePoints,
      nativeSensorSamples,
    } as unknown as VesselRunEvidence;
    const win = measuredWindow(
      reconstructedRun,
      channel,
      comparison.startS,
      comparison.endS,
      comparison.mode !== 'hull_model',
      false,
    );
    const op = model.operatingPoint as { inputOrigin?: unknown; outputOrigin?: unknown } | null;
    const actOp = actuator?.operatingPoint as { inputOrigin?: unknown; outputOrigin?: unknown } | null;
    const actuatorPrediction = !jointReference && comparison.mode !== 'hull_model' && actuator
      ? {
          structure: actuator.structure,
          inputOrigin: Number(actOp?.inputOrigin ?? 0),
          outputOrigin: Number(actOp?.outputOrigin ?? 0),
          initialOutput: win.initialMeasuredInput,
        }
      : undefined;
    const wasmResult = computeVirtualSimulationServerStep<{
      metrics?: Record<string, number | null> | null;
    }>({
      modelId: 'student_model_analysis',
      operation: 'predict',
      structure: model.structure,
      dtS: win.dtS,
      inputOrigin: Number(op?.inputOrigin ?? 0),
      outputOrigin: Number(op?.outputOrigin ?? 0),
      ...(actuatorPrediction ? { actuator: actuatorPrediction } : {}),
      input: win.input,
      output: win.output,
    });
    const m = wasmResult.metrics;
    if (!m || typeof m.fit_percent !== 'number' || !Number.isFinite(m.fit_percent)) return null;
    return m;
  } catch {
    return null;
  }
}

function selectBoundOrUniqueUnboundIlabRun<T extends { reportId: string | null; stepDrafts?: unknown }>(
  candidates: readonly T[],
  reportId: string,
  reportClientRef: string,
): T | null {
  const exact = candidates.filter((row) => row.reportId === reportId);
  if (exact.length === 1) return exact[0]!;
  if (exact.length > 1) return null;
  const unbound = candidates.filter((row) => row.reportId === null);
  const byClientRef = unbound.filter((row) => {
    const drafts = row.stepDrafts as { courseState?: { reportClientRef?: unknown } } | null;
    return Boolean(reportClientRef) && drafts?.courseState?.reportClientRef === reportClientRef;
  });
  if (byClientRef.length === 1) return byClientRef[0]!;
  if (byClientRef.length > 1) return null;
  const unconflicting = unbound.filter((row) => {
    const drafts = row.stepDrafts as { courseState?: { reportClientRef?: unknown } } | null;
    const ref = drafts?.courseState?.reportClientRef;
    return typeof ref !== 'string' || ref.trim() === '' || ref === reportClientRef;
  });
  return unconflicting.length === 1 ? unconflicting[0]! : null;
}

const contentHash = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex');
export function vesselExperimentKey(report: Pick<VirtualSimulationReport,'experimentKey'|'clientRef'>) {
  return `${report.experimentKey}:${report.clientRef}`;
}

export function vesselReportView(report: VirtualSimulationReport) {
  const reviewSteps = (report.rubric as {steps?:VesselStepReview[]}|null)?.steps;
  return { id:report.id, clientRef:report.clientRef, courseKey:report.experimentKey, courseVersion:report.experimentVersion,
    title:report.title, status:report.status, revision:report.revision, sections:report.sections,
    evidenceRefs:report.evidenceRefs, rubric:report.rubric, teacherFeedback:report.teacherFeedback,
    hasReportHtml:Boolean(report.reportHtml),
    reviewProgress:reviewSteps ? summarizeVesselReview(reviewSteps) : null,
    score: ['submitted', 'pending-review', 'reviewed', 'finalized'].includes(report.status) ? report.score : null,
    maxScore:report.maxScore, reviewedAt:report.reviewedAt, finalizedAt:report.finalizedAt, updatedAt:report.updatedAt };
}

async function requireOwnedReport(userId: string, input: VesselCourseArtifactInput) {
  const course = findVesselCourse(input.courseKey);
  if (!course || input.courseVersion !== VESSEL_COURSE_VERSION) throw new IlabServiceError('实验课程版本不匹配。',409);
  const profile = await prisma.studentProfile.findUnique({ where:{userId},select:{classId:true} });
  const report = await prisma.virtualSimulationReport.upsert({
    where:{clientRef:input.reportClientRef}, update:{}, create:{
      clientRef:input.reportClientRef, userId, experimentKey:course.key, experimentVersion:input.courseVersion,
      status:'draft', title:course.title, score:0, maxScore:100, reportHtml:'', stepScores:[],
      sections:{}, evidenceRefs:{}, classId:profile?.classId ?? null,
    },
  });
  if (report.userId !== userId) throw new IlabServiceError('实验报告不存在。',404);
  if (report.experimentKey !== course.key || report.experimentVersion !== input.courseVersion) throw new IlabServiceError('报告已绑定其他实验版本。',409);
  return report;
}

async function ownedRuns(db: Prisma.TransactionClient, userId: string, experimentKey: string, refs: string[]) {
  const unique = [...new Set(refs)];
  const runs = await db.simulationRun.findMany({ where:{ ownerUserId:userId, sourceDomain:VESSEL_EVIDENCE_DOMAIN, sourceRefId:{in:unique} }, orderBy:{ createdAt:'asc' } });
  if (runs.length !== unique.length || runs.some((run) => vesselRunStorageSummary(run).experimentKey !== experimentKey)) {
    throw new IlabServiceError('引用的运行记录不属于本次实验。',404);
  }
  return runs;
}

/** 复用四类工件表，同一报告锁串行保护版本、尝试序号和报告状态。 */
export async function saveVesselCourseArtifact(userId: string, input: VesselCourseArtifactInput,
  pinned?: Readonly<Record<string, string>>) {
  const report = await requireOwnedReport(userId, input);
  const experimentKey = vesselExperimentKey(report);
  if (input.attempt && !['draft', 'revision-requested'].includes(report.status)) {
    const existingAttempt = await prisma.stepSubmissionAttempt.findUnique({
      where: { clientRef: input.attempt.clientRef },
      select: { id: true },
    });
    if (!existingAttempt) {
      throw new IlabServiceError('报告已提交复核，无需重复提交步骤；如需同步实验空间请点击“重新回传实验空间”。', 409);
    }
  }
  const neededRunRefs = input.attempt?.runRefs ?? (input.report?.action === 'submit' ? input.report.runRefs : []);
  if (neededRunRefs.length) {
    const runs = await prisma.simulationRun.findMany({ where: { ownerUserId: userId,
      sourceDomain: VESSEL_EVIDENCE_DOMAIN, sourceRefId: { in: neededRunRefs }, summary: { path: ['reportId'], equals: report.id } } });
    for (const run of runs) {
      const summary = vesselRunStorageSummary(run);
      if (pinned && summary.lastCheckpointReference !== pinned[run.sourceRefId]) {
        throw new IlabServiceError('所选运行的保存点已变化，请重新提交。', 409);
      }
      if ((summary.controlCount || summary.nativeCount || summary.fineCount) && !hasVerifiedVesselEvidence(run)) {
        await verifyVesselEvidenceRun(userId, run.sourceRefId);
      }
    }
  }
  const comparison = input.comparison;
  const curve = comparison ? await writeSimulationTraceChunk({schema:'act.vessel-comparison.v1',...comparison}) : null;
  const serverVerifiedComparisonMetrics = comparison
    ? await verifyComparisonMetricsFromServerTrace({ userId, experimentKey, comparison })
    : null;
  const attempt = input.attempt;
  const work = attempt ? await writeSimulationTraceChunk({schema:'act.vessel-step-work.v1',...attempt}) : null;
  const recordHash = contentHash(input);

  // 在 DB 事务锁外执行有界 AI 量规初评（关键分析步 + 第 20 步），避免持有 FOR UPDATE 行锁等待外部网络。
  const courseMeta = findVesselCourse(input.courseKey);
  const stepAiRubric = attempt && attempt.stepSequence < 20 && isAiRubricEligibleStep(input.courseKey, attempt.stepSequence)
    ? await evaluateStepInterpretationWithAiRubric({
        courseKey: input.courseKey,
        courseTitle: courseMeta?.title ?? report.title,
        stepSequence: attempt.stepSequence,
        stepTitle: courseMeta?.steps[attempt.stepSequence - 1]?.title ?? `第${attempt.stepSequence}步`,
        studentText: attempt.answers.interpretation ?? '',
        measuredSummary: {
          stepSequence: attempt.stepSequence,
          runCount: attempt.runRefs.length,
          modelCount: attempt.modelClientRefs.length,
          comparisonCount: attempt.comparisonClientRefs.length,
          observationExcerpt: sanitizeSimulationPromptInput(attempt.answers.observation ?? '').slice(0, 400),
        },
        idempotencySeed: `${report.id}:${attempt.clientRef}`,
      })
    : null;
  const reportStep20AiRubric = input.report?.action === 'submit'
    ? await evaluateStepInterpretationWithAiRubric({
        courseKey: input.courseKey,
        courseTitle: courseMeta?.title ?? report.title,
        stepSequence: 20,
        stepTitle: courseMeta?.steps[19]?.title ?? '综合实验报告',
        studentText: Object.values(input.report.sections).join('\n').trim(),
        measuredSummary: {
          stepSequence: 20,
          citedRunCount: new Set(input.report.runRefs).size,
        },
        idempotencySeed: `${report.id}:step20:${recordHash}`,
      })
    : null;

  let postSubmitContext: {
    reportId: string;
    reportClientRef: string;
    digest: VesselLearningPerformanceDigest;
  } | null = null;

  const txOutcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "VirtualSimulationReport" WHERE "id" = ${report.id} FOR UPDATE`;
    const current = await tx.virtualSimulationReport.findUniqueOrThrow({where:{id:report.id}});
    if (input.model) {
      const existing = await tx.studentModelArtifact.findUnique({where:{clientRef:input.model.clientRef}});
      const payload = {...input.model.payload, experimentKey};
      const hash = studentModelContentHash(payload);
      if (existing) {
        if (existing.userId !== userId || existing.experimentKey !== experimentKey) throw new IlabServiceError('学生模型不存在。',404);
        if (existing.contentHash !== hash) throw new IlabServiceError('该冻结模型内容已保存，请以新版本重新辨识。',409);
        return {kind:'model',id:existing.id,contentHash:hash,version:existing.version};
      }
      assertReportEditable(current);
      const windows = [...payload.trainingRuns,...payload.validationRuns];
      const runs = await ownedRuns(tx,userId,experimentKey,windows.map((window) => window.runRef));
      if (windows.some((window) => window.startS < 0 || window.endS > vesselRunStorageSummary(runs.find((run) => run.sourceRefId === window.runRef)!).lastTimeS + 1e-7)) {
        throw new IlabServiceError('模型分析窗口超出已经上传的量测范围。',400);
      }
      const previous = await tx.studentModelArtifact.findFirst({where:{userId,experimentKey,lineageKey:payload.lineageKey},orderBy:{version:'desc'}});
      const saved = await tx.studentModelArtifact.create({data:{
        clientRef:input.model.clientRef, userId, experimentKey, lineageKey:payload.lineageKey, version:(previous?.version ?? 0)+1,
        structure:payload.structure, ioContract:payload.ioContract, operatingPoint:payload.operatingPoint,
        identification:payload.identification, trainingRuns:payload.trainingRuns, validationRuns:payload.validationRuns,
        sampleDt:payload.sampleDt, contentHash:hash,
      }});
      return {kind:'model',id:saved.id,contentHash:hash,version:saved.version};
    }
    if (comparison && curve) {
      const existing = await tx.comparisonArtifact.findUnique({where:{clientRef:comparison.clientRef}});
      if (existing) {
        if (existing.userId !== userId || existing.experimentKey !== experimentKey) throw new IlabServiceError('对照记录不存在。',404);
        if ((existing.curveRefs as {recordHash?:string}).recordHash !== recordHash) throw new IlabServiceError('该对照内容已冻结。',409);
        return {kind:'comparison',id:existing.id};
      }
      assertReportEditable(current);
      const physical = await tx.simulationRun.findFirst({
        where:{ownerUserId:userId,sourceDomain:VESSEL_EVIDENCE_DOMAIN,sourceRefId:comparison.runRef},
      });
      if (comparison.purpose === 'validation') {
        if (!physical || vesselRunStorageSummary(physical).experimentKey !== experimentKey) {
          throw new IlabServiceError('引用的运行记录不属于本次实验。',404);
        }
      } else if (physical) {
        if (vesselRunStorageSummary(physical).experimentKey !== experimentKey) {
          throw new IlabServiceError('引用的运行记录不属于本次实验。',404);
        }
      } else if (comparison.actual.length > 0) {
        throw new IlabServiceError('运行前预测不得携带实际运行采样。',400);
      }
      const summary = physical ? vesselRunStorageSummary(physical) : null;
      const opening = summary ? await readSimulationTraceChunk<VesselEvidenceOpening>(summary.openingReference) : null;
      const model = await tx.studentModelArtifact.findFirst({where:{clientRef:comparison.modelClientRef,userId,experimentKey}});
      const actuator = comparison.actuatorModelClientRef ? await tx.studentModelArtifact.findFirst({where:{clientRef:comparison.actuatorModelClientRef,userId,experimentKey}}) : null;
      const io = model?.ioContract as {inputChannel?:string;outputChannel?:string;outputUnit?:string} | undefined;
      const speedReference = ['lng','container'].includes(input.courseKey) && io?.inputChannel === 'ShaftReference0'
        && io.outputChannel === 'SpeedLog' && (model?.structure as {kind?:string} | undefined)?.kind === 'fopdt';
      const winchReference = input.courseKey === 'dredger' && io?.inputChannel === 'WinchReferenceDifferential'
        && io.outputChannel === 'DredgerSwaySpeed';
      const jointReference = speedReference || winchReference;
      if (input.courseKey === 'cruise' && io?.inputChannel === 'FinDifferential'
        && (comparison.mode !== 'hull_model' || comparison.actuatorModelClientRef)) {
        throw new IlabServiceError('横摇局部模型需要A模式的实际差动鳍量测对照。',400);
      }
      const dpModel = input.courseKey === 'drilling' && io?.inputChannel === 'EstimatedTauBody3';
      if (dpModel && (comparison.mode !== 'hull_model' || comparison.actuatorModelClientRef
        || !comparison.actualEastM || !comparison.predictedEastM || !comparison.actualHeadingDeg || !comparison.predictedHeadingDeg)) {
        throw new IlabServiceError('三通道低频模型需要保存位置和航向的A模式独立对照。',400);
      }
      if (!model || (comparison.mode !== 'hull_model' && !jointReference && !actuator)) throw new IlabServiceError('所引用的冻结模型不存在。',404);
      if (speedReference && (comparison.mode === 'hull_model' || comparison.actuatorModelClientRef
        || comparison.outputChannel !== 'SpeedLog')) {
        throw new IlabServiceError('轴速参考联合模型需要B或C对照及相同的航速输出通道。',400);
      }
      if (winchReference && (comparison.mode === 'hull_model' || comparison.actuatorModelClientRef)) {
        throw new IlabServiceError('绞车指令联合模型需要B或C对照，A模式使用实际绞车速度模型。',400);
      }
      if ((comparison.outputChannel && comparison.outputChannel !== io?.outputChannel)
        || (comparison.outputUnit && comparison.outputUnit !== io?.outputUnit)) {
        throw new IlabServiceError('对照输出通道或单位与冻结模型不一致。',400);
      }
      if (speedReference && comparison.mode === 'independent_closed_loop'
        && ((opening && !(opening.input.longitudinal || opening.input.containerSpeed))
          || !(comparison.controllerInput?.longitudinal || comparison.controllerInput?.containerSpeed)
          || (opening && contentHash(comparison.controllerInput) !== contentHash(opening.input)))) {
        throw new IlabServiceError('独立航速闭环需要本次物理运行的冻结控制器。',400);
      }
      if (winchReference && comparison.mode === 'independent_closed_loop'
        && ((opening && !opening.input.dredger) || !comparison.controllerInput?.dredger
          || (opening && contentHash(comparison.controllerInput) !== contentHash(opening.input)))) {
        throw new IlabServiceError('独立横移闭环需要本次物理运行的冻结控制器。',400);
      }
      if (comparison.purpose === 'validation' && (!summary || comparison.endS > summary.lastTimeS + 1e-7)) throw new IlabServiceError('对照窗口超出已上传的原始采样。',400);
      const training = model.trainingRuns as Array<{runRef:string;startS:number;endS:number}>;
      if (comparison.purpose === 'validation' && training.some((window) => window.runRef === comparison.runRef && window.startS < comparison.endS && comparison.startS < window.endS)) {
        throw new IlabServiceError('独立验证窗口与训练窗口重叠。',400);
      }
      const forecastStepSeq = comparison.stepSequence ?? (input.courseKey === 'lng' ? 7 : 0);
      const stepKey = summary ? `${input.courseKey}-step-${summary.stepSequence}` : `${input.courseKey}-step-${forecastStepSeq}`;
      const factorFlags = opening && summary
        ? { ...vesselComparisonFactors(opening.configuration, comparison.mode, summary.appliedFactors) }
        : { physical: [], student: [], unmodeled: [] };
      const persistedMetrics = serverVerifiedComparisonMetrics ?? comparison.metrics;
      const metricsSource = serverVerifiedComparisonMetrics ? 'server-verified' : 'browser-wasm';
      const saved = await tx.comparisonArtifact.create({data:{
        clientRef:comparison.clientRef,userId,experimentKey,stepKey,
        mode:comparison.mode,studentModelId:model.id,physicalRunRef:comparison.runRef,
        controllerArtifactHash:comparison.controllerInput ? contentHash(comparison.controllerInput) : null,
        inputSource:dpModel ? 'estimated_thrust' : comparison.mode === 'hull_model' ? 'actuator_measurement' : 'command',
        alignmentWindow:{startS:comparison.startS,endS:comparison.endS},
        factorFlags,
        metrics:persistedMetrics,curveRefs:{uri:curve.uri,checksum:curve.checksum,recordHash,
          purpose:comparison.purpose,actuatorModelId:actuator?.id ?? null,clientFrozenAtMs:comparison.createdAtMs,
          modelClientRef:comparison.modelClientRef,actuatorModelClientRef:comparison.actuatorModelClientRef,
          actualSampleCount:comparison.actual.length,
          predictionSource:serverVerifiedComparisonMetrics ? 'server-student-model' : 'student-model',metricsSource},
      }});
      return {kind:'comparison',id:saved.id};
    }
    if (attempt && work) {
      const existing = await tx.stepSubmissionAttempt.findUnique({where:{clientRef:attempt.clientRef}});
      if (existing) {
        if (existing.userId !== userId || existing.experimentKey !== experimentKey) throw new IlabServiceError('步骤提交不存在。',404);
        if ((existing.scoreResult as {recordHash?:string})?.recordHash !== recordHash) throw new IlabServiceError('这次提交已经保存，请新增尝试。',409);
        return {kind:'attempt',id:existing.id,status:existing.status,
          validationFeedback:(existing.scoreResult as {validationFeedback?:string})?.validationFeedback ?? null};
      }
      assertReportEditable(current);
      const referenced = await ownedRuns(tx,userId,experimentKey,attempt.runRefs);
      if (pinned && referenced.some(run => vesselRunStorageSummary(run).lastCheckpointReference !== pinned[run.sourceRefId])) {
        throw new IlabServiceError('所选运行的保存点已变化，请重新提交。', 409);
      }
      const modelRefs = [...new Set(attempt.modelClientRefs)];
      const comparisonRefs = [...new Set(attempt.comparisonClientRefs)];
      const models = await tx.studentModelArtifact.findMany({
        where:{userId,experimentKey,clientRef:{in:modelRefs}},
        select:{id:true,clientRef:true,structure:true,identification:true,trainingRuns:true},
      });
      const comparisons = await tx.comparisonArtifact.findMany({
        where:{userId,experimentKey,clientRef:{in:comparisonRefs}},
        select:{id:true,clientRef:true,physicalRunRef:true,mode:true,metrics:true,curveRefs:true},
      });
      if (models.length !== modelRefs.length || comparisons.length !== comparisonRefs.length) throw new IlabServiceError('步骤引用的模型或对照记录不存在。',404);
      const stepKey = `${input.courseKey}-step-${attempt.stepSequence}`;
      const validation = await validateSavedVesselAttempt(tx,userId,report.id,experimentKey,input.courseKey,attempt);
      const validationFeedback = validation.feedback;
      // 与 validateSavedVesselAttempt 共享同一报告内的已核验运行集合，防止前端省略越限运行或追加 1s 未完整运行绕过安全封顶
      const reportRunsForStep = await tx.simulationRun.findMany({
        where: { ownerUserId: userId, sourceDomain: VESSEL_EVIDENCE_DOMAIN, summary: { path: ['reportId'], equals: report.id } },
        orderBy: { createdAt: 'asc' },
      });
      const scoringRunMap = new Map(referenced.map((r) => [r.sourceRefId, r]));
      for (const candidateRun of reportRunsForStep) {
        const s = vesselRunStorageSummary(candidateRun);
        if (s.stepSequence !== attempt.stepSequence) continue;
        if ((s.controlCount || s.nativeCount || s.fineCount) && !hasVerifiedVesselEvidence(candidateRun)) continue;
        if (!scoringRunMap.has(candidateRun.sourceRefId)) {
          scoringRunMap.set(candidateRun.sourceRefId, candidateRun);
        }
      }
      const scoringRuns = [...scoringRunMap.values()].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const v2Score = scoreVesselStepAttemptV2({
        courseKey: input.courseKey,
        stepSequence: attempt.stepSequence,
        outcome: validation.outcome,
        answers: attempt.answers,
        runs: scoringRuns.map(buildRunScoringSnapshot),
        models: models.map(buildModelScoringSnapshot),
        comparisons: comparisons.map(buildComparisonScoringSnapshot),
        aiRubric: stepAiRubric,
      });
      const outcome = validation.outcome === 'submitted' && v2Score.safetyViolation
        ? 'below_target'
        : validation.outcome;
      const previous = await tx.stepSubmissionAttempt.findFirst({where:{userId,experimentKey,stepKey},orderBy:{attemptSeq:'desc'}});
      const saved = await tx.stepSubmissionAttempt.create({data:{
        clientRef:attempt.clientRef,userId,experimentKey,stepKey,attemptSeq:(previous?.attemptSeq ?? 0)+1,
        status:outcome,runRefs:attempt.runRefs,studentModelIds:models.map((model)=>model.id),
        comparisonIds:comparisons.map((item)=>item.id),sketchRefs:attempt.answers.sketchImage ? [work.uri] : [],
        explanation:attempt.answers.interpretation ?? null,scoringVersion:V2_SCORING_VERSION,
        scoreResult:{
          recordHash,
          workReference:work.uri,
          score:v2Score.earnedPoints,
          reviewStatus:'pending-review',
          validationFeedback,
          v2Score:v2Score as unknown as Prisma.JsonObject,
        },
      }});
      return {kind:'attempt',id:saved.id,status:saved.status,validationFeedback,v2Score};
    }
    if (!input.report) throw new IlabServiceError('保存内容为空。',400);
    assertReportEditable(current);
    const draft = input.report;
    if (draft.expectedRevision !== undefined && draft.expectedRevision !== current.revision) throw new IlabServiceError('报告已在另一页面更新，请重新读取后保存。',409);
    const runs = await ownedRuns(tx,userId,experimentKey,draft.runRefs);
    const assembly = await assembleVesselReportEvidence(tx,userId,experimentKey,runs);
    let nextScore = current.score;
    let nextStepScores: Prisma.InputJsonValue | undefined;
    let initialOverview: VesselReportOverviewData | null = null;
    if (draft.action === 'submit') {
      const minimum = input.courseKey === 'destroyer' ? 4 : ['lng','container','cruise'].includes(input.courseKey) ? 5 : 6;
      if (new Set(draft.runRefs).size < minimum || runs.some((run) => run.status === 'running')) throw new IlabServiceError(`报告需要至少${minimum}次独立的已结束运行，失败与修正前记录均可引用。`,400);
      if (Object.values(draft.sections).some((section)=>!section.trim())) throw new IlabServiceError('请完成报告的六部分说明。',400);
      const steps = await tx.stepSubmissionAttempt.findMany({
        where:{userId,experimentKey},
        select:{id:true,stepKey:true,attemptSeq:true,status:true,selectedFinalAt:true,explanation:true,scoreResult:true,createdAt:true,updatedAt:true},
        orderBy:[{stepKey:'asc'},{attemptSeq:'asc'}],
      });
      if (new Set(steps.map((step)=>step.stepKey)).size !== 20) throw new IlabServiceError('请保留全部20步的提交尝试后提交报告。',400);
      // 强制门禁：前 19 步必须均含至少一次已接受尝试（submitted / scored / below_target）
      const acceptedStatuses = new Set(['submitted', 'scored', 'below_target']);
      const groupedBefore = groupAttemptsBySeq(steps);
      for (let seq = 1; seq <= 19; seq += 1) {
        const seqList = groupedBefore.get(seq) ?? [];
        if (!seqList.some((item) => acceptedStatuses.has(item.status))) {
          throw new IlabServiceError(`第 ${seq} 步尚未通过有效证据核验，请完成前 19 步后再提交第 20 步综合报告。`, 400);
        }
      }
      const validation = await validateSavedVesselAttempt(tx,userId,report.id,experimentKey,input.courseKey,
        {stepSequence:20,runRefs:draft.runRefs,modelClientRefs:[],comparisonClientRefs:[],answers:draft.sections,outcome:'submitted'},true);
      if (validation.feedback) throw new IlabServiceError(validation.feedback,400);

      // 以报告六部分正文、正式报告引用的运行/模型/对照闭包及步20 AI量规计算第 20 步 v2Score，并回写到最新步20尝试
      const citedRunRefs = runs.map((r) => r.sourceRefId);
      const citedRunRefSet = new Set(citedRunRefs);
      const vesselId = VESSEL_ID_BY_COURSE_KEY[input.courseKey];
      const [allModelsRaw, citedComparisons, ilabRunCandidates, processOutboxRows] = await Promise.all([
        tx.studentModelArtifact.findMany({
          where:{userId,experimentKey},
          select:{id:true,clientRef:true,structure:true,identification:true,trainingRuns:true},
        }),
        tx.comparisonArtifact.findMany({
          where:{userId,experimentKey,physicalRunRef:{in:citedRunRefs}},
          select:{id:true,clientRef:true,studentModelId:true,physicalRunRef:true,mode:true,metrics:true,curveRefs:true},
        }),
        typeof tx.ilabExperimentRun?.findMany === 'function'
          ? tx.ilabExperimentRun.findMany({
              where:{
                userId,
                OR:[
                  { reportId: current.id },
                  ...(vesselId ? [{ reportId: null, vesselId }] : []),
                ],
              },
              orderBy:{startTimeMs:'desc'},
              select:{reportId:true,startTimeMs:true,aiLedger:true,stepDrafts:true},
            })
          : Promise.resolve([]),
        typeof tx.evidenceOutbox?.findMany === 'function'
          ? tx.evidenceOutbox.findMany({
              where:{eventType:'simulation.course.process-analysis.v1',correlationId:current.id,status:'applied'},
              select:{payload:true},
            })
          : Promise.resolve([]),
      ]);
      const ilabRun = selectBoundOrUniqueUnboundIlabRun(ilabRunCandidates, current.id, current.clientRef ?? '');
      const citedModelIds = new Set(citedComparisons.map((c) => c.studentModelId));
      const citedModels = allModelsRaw.filter((m) => {
        if (citedModelIds.has(m.id)) return true;
        const train = Array.isArray(m.trainingRuns) ? (m.trainingRuns as Array<{ runRef?: unknown }>) : [];
        return train.some((w) => typeof w?.runRef === 'string' && citedRunRefSet.has(w.runRef));
      });
      const step20V2 = scoreVesselStepAttemptV2({
        courseKey: input.courseKey,
        stepSequence: 20,
        outcome: 'submitted',
        answers: draft.sections,
        runs: runs.map(buildRunScoringSnapshot),
        models: citedModels.map(buildModelScoringSnapshot),
        comparisons: citedComparisons.map(buildComparisonScoringSnapshot),
        aiRubric: reportStep20AiRubric,
      });
      const step20Attempts = groupedBefore.get(20) ?? [];
      const latestStep20 = step20Attempts.at(-1);
      if (latestStep20) {
        const nextStep20Result = {
          ...((latestStep20.scoreResult && typeof latestStep20.scoreResult === 'object' && !Array.isArray(latestStep20.scoreResult))
            ? (latestStep20.scoreResult as Prisma.JsonObject)
            : {}),
          score: step20V2.earnedPoints,
          v2Score: step20V2 as unknown as Prisma.JsonObject,
        };
        await tx.stepSubmissionAttempt.update({
          where:{id:latestStep20.id},
          data:{scoringVersion:V2_SCORING_VERSION,scoreResult:nextStep20Result},
        });
        latestStep20.scoreResult = nextStep20Result;
      }

      const controlChangesTotal = processOutboxRows.reduce((sum, row) => {
        const p = row.payload as { controlChanges?: unknown } | null;
        return sum + (typeof p?.controlChanges === 'number' && Number.isFinite(p.controlChanges) ? p.controlChanges : 0);
      }, 0);
      const runStartMs = ilabRun ? Number(ilabRun.startTimeMs) : current.createdAt.getTime();
      const built = buildReportDigestAndOverview({
        courseKey: input.courseKey,
        courseTitle: current.title,
        sections: draft.sections,
        assembly,
        attempts: steps,
        runStartMs,
        aiLedger: ilabRun?.aiLedger,
        controlChangesTotal,
      });
      nextScore = built.provisional.totalScore;
      nextStepScores = built.stepScoresPayload as unknown as Prisma.InputJsonValue;
      initialOverview = built.overview;
      // 在交卷事务内登记本次权威 digestHash 至独立 1:1 子表，阻断此前旧补算任务回写覆盖新版报告
      if (typeof tx.virtualSimulationReportAiAnalysis?.findUnique === 'function') {
        await seedSubmittedReportAiAnalysis(tx, { reportId: current.id, digest: built.digest });
      }
      postSubmitContext = {
        reportId: current.id,
        reportClientRef: current.clientRef ?? '',
        digest: built.digest,
      };
    }
    const saved = await tx.virtualSimulationReport.update({where:{id:current.id},data:{
      sections:draft.sections,evidenceRefs:{runRefs:[...new Set(draft.runRefs)]},
      score:nextScore,
      ...(nextStepScores !== undefined ? {stepScores:nextStepScores} : {}),
      status:draft.action === 'submit' ? 'submitted' : current.status,revision:{increment:1},
      reportHtml:buildVesselCourseReportHtml(
        current.title,
        draft.sections,
        assembly,
        draft.action === 'submit' ? nextScore : undefined,
        initialOverview,
      ),
    }});
    return {kind:'report',report:vesselReportView(saved)};
  }, {timeout:15000});

  // 事务提交后（不占行锁，且绝不回写 VirtualSimulationReport 主表或 updatedAt，杜绝覆盖教师终审/重交竞态）：
  // 8 秒同步预算生成全过程 AI 学情评语、记入真实 aiLedger，仅按权威 digestHash 条件更新独立 1:1 子表；
  // 读视图、教师终审与 iLab 回传统一通过 hydrateReportHtmlWithAiAnalysis 动态组合最新 Section 00。
  if (postSubmitContext && txOutcome.kind === 'report') {
    const ctx = postSubmitContext as {
      reportId: string;
      reportClientRef: string;
      digest: VesselLearningPerformanceDigest;
    };
    try {
      await generateAndPersistCourseReportAiAnalysis(prisma, {
        reportId: ctx.reportId,
        reportClientRef: ctx.reportClientRef,
        userId,
        digest: ctx.digest,
        allowAsyncBackfill: true,
        recordLedger: true,
        requireCurrentDigest: true,
      });
    } catch (error) {
      console.warn('[vsim-ai-report] 交卷后同步 AI 学情分析失败（已保留确定性三图与回退评语）:', error);
    }
  }

  return txOutcome;
}

function assertReportEditable(report: VirtualSimulationReport) {
  if (!['draft','revision-requested'].includes(report.status)) {
    throw new IlabServiceError('报告已提交复核，无需重复提交步骤；如需同步实验空间请点击“重新回传实验空间”。',409);
  }
}

async function assembleVesselReportEvidence(tx:Prisma.TransactionClient,userId:string,experimentKey:string,
  runs:Awaited<ReturnType<typeof ownedRuns>>):Promise<VesselReportEvidence> {
  const sortedRuns = [...runs].sort((a,b) => vesselRunStorageSummary(a).stepSequence - vesselRunStorageSummary(b).stepSequence
    || a.createdAt.getTime() - b.createdAt.getTime()
    || a.sourceRefId.localeCompare(b.sourceRefId));
  const [models,comparisons] = await Promise.all([
    tx.studentModelArtifact.findMany({where:{userId,experimentKey},orderBy:{createdAt:'asc'}}),
    tx.comparisonArtifact.findMany({where:{userId,experimentKey,physicalRunRef:{in:sortedRuns.map((run)=>run.sourceRefId)}},orderBy:{createdAt:'asc'}}),
  ]);
  const runData = await Promise.all(sortedRuns.map(async (run)=> {
    const summary = vesselRunStorageSummary(run);
    const opening = await readSimulationTraceChunk<VesselEvidenceOpening>(summary.openingReference);
    const end = run.completedAt ? await readSimulationTraceChunk<{appliedFinalInput?:VesselEvidenceOpening['input']}>(summary.lastCheckpointReference) : null;
    const stored = run.summary as unknown as Partial<VesselReportEvidence['runs'][number]>;
    return {id:run.sourceRefId,stepSequence:summary.stepSequence,timeS:summary.lastTimeS,status:run.status,
      configuration:opening.configuration,input:end?.appliedFinalInput ?? opening.input,
      metrics:(run.summary as {metrics?:Record<string,number|null>}).metrics,
      parameters:stored.parameters,voyage:stored.voyage ?? undefined,fuelKg:stored.fuelKg ?? undefined,
      cruiseComfort:stored.cruiseComfort ?? undefined,
      fineStepMetrics:(run.summary as {fineStepMetrics?:VesselReportEvidence['runs'][number]['fineStepMetrics']}).fineStepMetrics};
  }));
  return {runs:runData,models:models.map((model)=> {
    const payload = studentModelSaveSchema.parse({experimentKey,lineageKey:model.lineageKey,
      structure:model.structure,ioContract:model.ioContract,operatingPoint:model.operatingPoint,
      identification:model.identification,trainingRuns:model.trainingRuns,validationRuns:model.validationRuns,sampleDt:model.sampleDt});
    return {id:model.clientRef ?? undefined,label:`本人模型 · 版本${model.version}`,payload,
      frozenAtMs:Number(payload.operatingPoint.clientFrozenAtMs ?? model.frozenAt.getTime())};
    }),
    comparisons:await Promise.all(comparisons.map(async (comparison)=> {
      const reference = comparison.curveRefs as {uri:string;metricsSource?:string};
      const work = await readSimulationTraceChunk<NonNullable<VesselCourseArtifactInput['comparison']>>(reference.uri);
      const dbMetrics = (comparison.metrics && typeof comparison.metrics === 'object' && !Array.isArray(comparison.metrics))
        ? (comparison.metrics as Record<string, number | null>)
        : work.metrics;
      return {
        ...work,
        metrics: dbMetrics,
        metricsVerified: reference.metricsSource === 'server-verified',
        runId: work.runRef,
        modelId: work.modelClientRef,
        actuatorModelId: work.actuatorModelClientRef,
      };
    }))};
}
