import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

import { createPrismaClient } from '../../src/lib/prisma-client';
import {
  runHistoricalTaskEvidenceDryRun,
  type HistoricalRecord,
} from '../../src/lib/data-governance/simulation-task-historical-dryrun';
import { buildHistoricalSimulationTaskPlan } from '../../src/lib/data-governance/simulation-task-historical-application';
import {
  hashSemanticFingerprintValue,
  hashSimulationTaskSpecKeyInputs,
} from '../../src/lib/data-governance/simulation-task-evidence';
import { evaluatePersistedSimulationRunQuality } from '../../src/lib/data-governance/simulation-task-materialization';

const prisma = createPrismaClient();

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function readRole(value: string): string {
  return value.toLowerCase();
}

function hashIdentifier(kind: string, value: string): string {
  const digest = createHash('sha256').update(`${kind}\u001f${value}`).digest('hex');
  return `${kind}:v1:${digest}`;
}

async function collectHistoricalRecords(): Promise<HistoricalRecord[]> {
  const [simulationRuns, controlResponses, arenaSubmissions, odysseyRuns] = await Promise.all([
    prisma.simulationRun.findMany({
      where: {
        runKind: 'scene_simulation',
        sourceDomain: 'simulation_scene',
        status: 'completed',
        ownerUserId: { not: null },
        completedAt: { not: null },
      },
      select: {
        id: true,
        ownerUserId: true,
        owner: { select: { role: true } },
        resourceId: true,
        taskSpecSnapshot: true,
        controllerSnapshotRef: true,
        summary: true,
        modelVersion: true,
        completedAt: true,
      },
    }),
    prisma.studentStepResponse.findMany({
      where: {
        sourceLogId: { not: null },
      },
      select: {
        id: true,
        userId: true,
        user: { select: { role: true } },
        sourceLogId: true,
        submittedAt: true,
        responseData: true,
      },
    }),
    prisma.arenaSubmission.findMany({
      select: {
        id: true,
        userId: true,
        user: { select: { role: true } },
        taskId: true,
        artifactHash: true,
        valid: true,
        score: true,
        isLate: true,
        submittedAt: true,
      },
    }),
    prisma.controlOdysseyRun.findMany({
      where: {
        completedAt: { not: null },
      },
      include: {
        user: { select: { role: true } },
        simulationRun: {
          select: {
            id: true,
            summary: true,
            modelVersion: true,
          },
        },
      },
    }),
  ]);

  const records: HistoricalRecord[] = simulationRuns.map((run) => {
    const taskSpec = readRecord(run.taskSpecSnapshot);
    return {
      id: `SimulationRun:${run.id}`,
      userId: run.ownerUserId,
      actorRole: readRole(run.owner.role),
      occurredAt: run.completedAt?.toISOString() ?? null,
      source: 'virtual-simulation',
      eventType: 'simulation_finish',
      namedTaskId: run.resourceId
        ?? readString(taskSpec, 'resourceId')
        ?? readString(taskSpec, 'sceneId'),
      sourceArtifactId: run.id,
      tier: 'run',
      fingerprint: {
        plantRef: readString(taskSpec, 'plantRef') ?? readString(taskSpec, 'sceneId') ?? undefined,
        modelRef: run.modelVersion,
        controllerConfigHash: run.controllerSnapshotRef
          ? hashSemanticFingerprintValue(run.controllerSnapshotRef)
          : undefined,
        keyInputHash: hashSimulationTaskSpecKeyInputs(taskSpec),
      },
    };
  });
  const simulationRunById = new Map(simulationRuns.map((run) => [run.id, run]));

  for (const response of controlResponses) {
    const responseData = readRecord(response.responseData);
    const evidence = readRecord(responseData.controlWorkbenchEvidence);
    if (Object.keys(evidence).length === 0) continue;
    const payload = readRecord(evidence.payload);
    const selectedDesignState = readRecord(payload.selectedDesignState);
    const simulationRunRefs = Array.isArray(payload.derivedResultRefs)
      ? payload.derivedResultRefs.filter((value) => {
          const ref = readRecord(value);
          return readString(ref, 'kind') === 'SimulationRun' && readString(ref, 'id') !== null;
        })
      : [];
    const verifiedRuns = simulationRunRefs
      .map((value) => readString(readRecord(value), 'id'))
      .filter((value): value is string => value !== null)
      .map((runId) => simulationRunById.get(runId))
      .filter((run) => run?.ownerUserId === response.userId && run.completedAt !== null)
      .filter((run) => run !== undefined);
    const runsForRecord = verifiedRuns.length > 0 ? verifiedRuns : [undefined];
    for (const verifiedRun of runsForRecord) {
      const taskSpec = readRecord(verifiedRun?.taskSpecSnapshot);
      const quality = evaluatePersistedSimulationRunQuality(
        verifiedRun?.taskSpecSnapshot,
        verifiedRun?.summary,
      );
      records.push({
        id: verifiedRun
          ? `StudentStepResponse:${response.id}:SimulationRun:${verifiedRun.id}`
          : `StudentStepResponse:${response.id}`,
        userId: response.userId,
        actorRole: readRole(response.user.role),
        occurredAt: verifiedRun?.completedAt?.toISOString() ?? response.submittedAt.toISOString(),
        source: 'control-workbench',
        eventType: 'workspace_submission',
        sourceArtifactId: verifiedRun?.id ?? response.sourceLogId,
        tier: 'submission',
        hasPersistedDesign: Object.keys(selectedDesignState).length > 0
          && verifiedRun !== undefined,
        hasQualityTarget: quality.hasQualityTarget,
        meetsQualityTarget: quality.meetsQualityTarget,
        fingerprint: {
          plantRef: readString(taskSpec, 'plantRef')
            ?? readString(taskSpec, 'sceneId')
            ?? verifiedRun?.resourceId
            ?? undefined,
          modelRef: verifiedRun?.modelVersion,
          controllerConfigHash: verifiedRun?.controllerSnapshotRef
            ? hashSemanticFingerprintValue(verifiedRun.controllerSnapshotRef)
            : undefined,
          keyInputHash: hashSimulationTaskSpecKeyInputs(taskSpec),
        },
      });
    }
  }

  records.push(...arenaSubmissions.map((submission): HistoricalRecord => ({
    id: `ArenaSubmission:${submission.id}`,
    userId: submission.userId,
    actorRole: readRole(submission.user.role),
    occurredAt: submission.submittedAt.toISOString(),
    source: 'arena',
    eventType: 'arena_submit',
    arenaTaskId: submission.taskId,
    sourceArtifactId: submission.id,
    tier: 'submission',
    accepted: submission.valid && !submission.isLate && submission.score > 0,
    evaluationValid: submission.valid,
    fingerprint: {
      modelRef: submission.taskId,
      controllerConfigHash: submission.artifactHash,
    },
  })));

  records.push(...odysseyRuns.map((run): HistoricalRecord => {
    const summary = readRecord(run.simulationRun?.summary);
    const metrics = readRecord(summary.metrics);
    const controllerSummary = readRecord(run.controllerSummary);
    return {
      id: `ControlOdysseyRun:${run.id}`,
      userId: run.userId,
      actorRole: readRole(run.user.role),
      occurredAt: run.completedAt?.toISOString() ?? null,
      source: 'odyssey',
      eventType: 'odyssey_persistent_clear',
      odysseyLevelId: run.levelId,
      isArenaAssigned: run.arenaAssigned,
      arenaTaskId: run.arenaTaskId,
      sourceArtifactId: run.simulationRunId,
      tier: 'clear',
      persistentClear: true,
      fingerprint: {
        modelRef: run.levelId,
        controllerConfigHash: hashSemanticFingerprintValue(controllerSummary),
        keyInputHash: hashSemanticFingerprintValue(metrics),
      },
    };
  }));

  return records;
}

function sanitizeReport(report: ReturnType<typeof runHistoricalTaskEvidenceDryRun>) {
  return {
    ...report,
    candidates: report.candidates.map((candidate) => ({
      ...candidate,
      recordId: hashIdentifier('record', candidate.recordId),
      userId: hashIdentifier('student', candidate.userId),
    })),
    skips: report.skips.map((skip) => ({
      ...skip,
      recordId: hashIdentifier('record', skip.recordId),
    })),
  };
}

async function main() {
  const records = await collectHistoricalRecords();
  const dryRun = runHistoricalTaskEvidenceDryRun(records);
  const planPath = argValue(process.argv.slice(2), '--plan');
  if (planPath) {
    const plan = buildHistoricalSimulationTaskPlan(dryRun);
    await writeFile(planPath, `${JSON.stringify(plan, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
    console.log(JSON.stringify({
      mode: 'dry-run',
      planWritten: true,
      planDigest: plan.planDigest,
      candidateCount: plan.candidates.length,
      affectedStudents: dryRun.affectedStudents,
      skipCount: dryRun.skips.length,
    }));
    return;
  }
  const report = sanitizeReport(dryRun);
  console.log(JSON.stringify(report, null, process.argv.includes('--compact') ? 0 : 2));
}

function argValue(argv: string[], name: string): string | null {
  const index = argv.indexOf(name);
  const value = index >= 0 ? argv[index + 1] ?? null : null;
  if (value?.startsWith('--')) throw new Error(`missing-required-argument:${name}`);
  return value;
}

main()
  .catch((error) => {
    console.error('[SimulationTaskEvidenceDryRun] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
