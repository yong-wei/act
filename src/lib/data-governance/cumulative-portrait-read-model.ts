import { createHash } from 'node:crypto';

import {
  PORTRAIT_V2_CALCULATION_VERSION,
  createPortraitV2Payload,
  projectPortraitV2ForConsumer,
  summarizeCumulativePortraitV2,
  validatePortraitV2Payload,
  validatePortraitV2Projection,
  type PortraitV2Payload,
  type PortraitV2PayloadShape,
  type PortraitV2Consumer,
  type PortraitV2ProjectedPayload,
} from './portrait-v2-model';
import {
  PORTRAIT_V2_DIMENSION_IDS,
  type PortraitV2DimensionId,
} from './kaq-objective-taxonomy';
import {
  CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION,
  type CumulativeClassPortraitProjection,
} from './cumulative-class-materialization';
import {
  computeSimulationTaskCatalogDigest,
  projectSimulationTaskAttainment,
  SIMULATION_TASK_PORTRAIT_CALCULATION_VERSION,
  type SimulationTaskAttainmentProjection,
} from './simulation-task-portrait-projection';
import {
  reduceLearnerFactTransitions,
  type LearnerFactTransitionRow,
} from './cumulative-learner-state';
import {
  isPortraitV2ProfileEvidence,
  mapLearningFactsToPortraitEvidence,
  orderAndDedupePortraitV2Evidence,
  updatePortraitV2Incrementally,
  type PortraitLearningFactDelta,
} from './portrait-v2-incremental-update';
import { isTrustedLearningFact } from './trusted-learning-fact-filter';
import {
  detectCumulativePortraitRisks,
  type CumulativeRiskFact,
} from './risk-detector';

export type CumulativePortraitAvailabilityReason =
  | 'available'
  | 'no-eligible-evidence'
  | 'no-evidence-after-revocation'
  | 'migration-in-progress'
  | 'reconciliation-pending'
  | 'current-state-unavailable'
  | 'current-state-version-mismatch'
  | 'invalid-current-snapshot';

interface CutoverFenceRow {
  fence: bigint;
  calculationVersion: string;
  learnerGeneration: bigint;
  queueGeneration: bigint;
  activeMigrationRunId: string | null;
}

interface CurrentPortraitStateRow {
  userId: string;
  stateVersionId: string;
  calculationVersion: string;
  generation: bigint;
  queueGeneration: bigint;
  stateWatermark: bigint;
  taskInputDigest?: string;
  cutoverFence: bigint;
  stateVersion: {
    id: string;
    userId: string;
    calculationVersion: string;
    generation: bigint;
    queueGeneration: bigint;
    stateWatermark: bigint;
    taskInputDigest?: string;
    stateKind: 'SNAPSHOT' | 'NO_EVIDENCE';
    snapshotId: string | null;
    overallScore: number | null;
    dimensionCoverage: unknown;
    evidenceAsOf: Date | null;
    confidence: number | null;
    lastTrend: string | null;
    lastRisk: unknown;
    availabilityReason: string;
    generatedAt: Date;
    cutoverFence: bigint;
    migrationRunId: string | null;
    snapshot: {
      id: string;
      userId: string;
      snapshotAt: Date;
      payloadVersion: string;
      calculationVersion: string;
      migrationVersion: string;
      derivationKind: string;
      payload: unknown;
    } | null;
  };
}

export interface CumulativePortraitReadDb {
  cumulativePortraitCutoverFence: {
    findUnique: (args: any) => PromiseLike<CutoverFenceRow | null>;
  };
  cumulativePortraitMigrationRun: {
    findUnique: (args: any) => PromiseLike<{
      id: string;
      mode: 'DRY_RUN' | 'APPLY';
      status: 'PLANNED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
      calculationVersion: string;
      learnerGeneration: bigint;
      queueGeneration: bigint;
      cutoverFence: bigint;
    } | null>;
  };
  learnerPortraitCurrentState: {
    findUnique: (args: any) => PromiseLike<CurrentPortraitStateRow | null>;
  };
  learningMaterializationRebuildRequest?: {
    findFirst: (args: any) => PromiseLike<{ userId: string } | null>;
  };
  learnerFactTransitionSequence?: {
    findUnique: (args: any) => PromiseLike<{ lastSequence: bigint } | null>;
  };
}

interface CurrentClassPortraitStateRow {
  classId: string;
  versionId: string;
  materializationVersion: string;
  calculationVersion: string;
  generation: bigint;
  queueGeneration: bigint;
  migrationRunId: string;
  inputDigest: string;
  cutoverFence: bigint;
  version: {
    id: string;
    classId: string;
    materializationVersion: string;
    calculationVersion: string;
    generation: bigint;
    queueGeneration: bigint;
    migrationRunId: string;
    inputDigest: string;
    memberSetDigest: string;
    sourcePortraitVersions: unknown;
    evidenceAsOf: Date | null;
    aggregateJson: unknown;
    dimensionCoverage: unknown;
    trendDistribution: unknown;
    riskDistribution: unknown;
    diagnosis: unknown;
    activeStudentCount: number;
    totalStudentCount: number;
    cutoverFence: bigint;
    generatedAt: Date;
  };
}

export interface CumulativeClassPortraitReadDb {
  studentProfile: {
    findMany: (args: any) => PromiseLike<Array<{ userId: string }>>;
  };
  classEnrollmentWindow?: {
    findMany: (args: any) => PromiseLike<Array<{ studentUserId: string }>>;
  };
  cumulativePortraitCutoverFence: {
    findUnique: (args: any) => PromiseLike<(CutoverFenceRow & {
      classMaterializationVersion: string;
      classGeneration: bigint;
    }) | null>;
  };
  classCumulativePortraitCurrentState: {
    findUnique: (args: any) => PromiseLike<CurrentClassPortraitStateRow | null>;
  };
  cumulativePortraitMigrationRun: {
    findUnique: (args: any) => PromiseLike<{
      id: string;
      mode: 'DRY_RUN' | 'APPLY';
      status: 'PLANNED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
      calculationVersion: string;
      classMaterializationVersion: string;
      learnerGeneration: bigint;
      classGeneration: bigint;
      queueGeneration: bigint;
      cutoverFence: bigint;
    } | null>;
  };
}

export interface CumulativePortraitPublication {
  calculationVersion: string;
  generation: string;
  queueGeneration: string;
  cutoverFence: string;
  stateWatermark: string;
  processingWatermark: string;
  captureRevision: string;
  inputDigest: string | null;
}

export interface CumulativePortraitReadModel {
  stateKind: 'SNAPSHOT' | 'NO_EVIDENCE' | 'UNAVAILABLE';
  payload: PortraitV2ProjectedPayload | null;
  overallScore: number | null;
  dimensionCoverage: {
    evidencedDimensionIds: PortraitV2DimensionId[];
    missingDimensionIds: PortraitV2DimensionId[];
  };
  evidenceAsOf: string | null;
  confidence: number | null;
  lastTrend: 'up' | 'stable' | 'down' | 'not-comparable' | null;
  lastRisk: Array<{
    type: 'constraint' | 'stagnation' | 'cross_domain';
    severity: 'low' | 'medium' | 'high';
    occurredAt: string | null;
  }>;
  availabilityReason: CumulativePortraitAvailabilityReason;
  generatedAt: string | null;
  publication: CumulativePortraitPublication | null;
}

export interface CumulativeClassPortraitReadModel {
  stateKind: 'SNAPSHOT' | 'UNAVAILABLE';
  availabilityReason:
    | 'available'
    | 'migration-in-progress'
    | 'reconciliation-pending'
    | 'current-state-unavailable'
    | 'current-state-version-mismatch'
    | 'invalid-current-snapshot';
  materializationVersion: typeof CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION | null;
  aggregate: CumulativeClassPortraitProjection['aggregate'] | null;
  dimensionCoverage: CumulativeClassPortraitProjection['dimensionCoverage'] | null;
  trendDistribution: CumulativeClassPortraitProjection['trendDistribution'] | null;
  riskDistribution: CumulativeClassPortraitProjection['riskDistribution'] | null;
  diagnosis: CumulativeClassPortraitProjection['diagnosis'] | null;
  evidenceAsOf: string | null;
  generatedAt: string | null;
  activeStudentCount: number;
  totalStudentCount: number;
}

const EMPTY_COVERAGE = {
  evidencedDimensionIds: [],
  missingDimensionIds: [],
};

export async function readCurrentCumulativePortrait(
  database: unknown,
  userId: string,
  consumer: PortraitV2Consumer = 'student',
): Promise<CumulativePortraitReadModel> {
  const db = database as CumulativePortraitReadDb;
  const fence = await db.cumulativePortraitCutoverFence.findUnique({
    where: { id: 'global' },
  });
  if (
    !fence ||
    fence.calculationVersion !== PORTRAIT_V2_CALCULATION_VERSION ||
    !fence.activeMigrationRunId
  ) {
    return unavailable('migration-in-progress');
  }
  const run = await db.cumulativePortraitMigrationRun.findUnique({
    where: { id: fence.activeMigrationRunId },
  });
  if (
    !run ||
    run.mode !== 'APPLY' ||
    run.status !== 'COMPLETED' ||
    run.calculationVersion !== fence.calculationVersion ||
    run.learnerGeneration !== fence.learnerGeneration ||
    run.queueGeneration !== fence.queueGeneration ||
    run.cutoverFence !== fence.fence
  ) {
    return unavailable('migration-in-progress');
  }

  const pendingReconciliation = await db.learningMaterializationRebuildRequest?.findFirst({
    where: {
      userId,
      kind: 'CUMULATIVE_RECONCILIATION',
      migrationRunId: fence.activeMigrationRunId,
      calculationVersion: fence.calculationVersion,
      learnerGeneration: fence.learnerGeneration,
      queueGeneration: fence.queueGeneration,
      cutoverFence: fence.fence,
      status: { in: ['PENDING', 'CLAIMED'] },
    },
    select: { userId: true },
  });
  if (pendingReconciliation) {
    return unavailable('reconciliation-pending');
  }

  const current = await db.learnerPortraitCurrentState.findUnique({
    where: { userId },
    include: {
      stateVersion: {
        include: { snapshot: true },
      },
    },
  });
  if (!current) return unavailable('current-state-unavailable');
  if (!matchesActiveFence(current, fence, userId)) {
    return unavailable('current-state-version-mismatch');
  }

  const processingRow = await db.learnerFactTransitionSequence?.findUnique({
    where: { userId },
    select: { lastSequence: true },
  });
  const publication = publicationFromCurrent(current, processingRow?.lastSequence);

  const state = current.stateVersion;
  const coverage = readCoverage(state.dimensionCoverage);
  const lastTrend = readTrend(state.lastTrend);
  const lastRisk = readSafeRisks(state.lastRisk);
  const generatedAt = toIso(state.generatedAt);
  const evidenceAsOf = toIso(state.evidenceAsOf);

  if (state.stateKind === 'NO_EVIDENCE') {
    return {
      stateKind: 'NO_EVIDENCE',
      payload: null,
      overallScore: null,
      dimensionCoverage: coverage,
      evidenceAsOf,
      confidence: null,
      lastTrend,
      lastRisk,
      availabilityReason: state.availabilityReason === 'no-evidence-after-revocation'
        ? 'no-evidence-after-revocation'
        : 'no-eligible-evidence',
      generatedAt,
      publication,
    };
  }

  const snapshot = state.snapshot;
  if (!snapshot || snapshot.id !== state.snapshotId) {
    return unavailable('invalid-current-snapshot');
  }
  try {
    validatePortraitV2Payload(snapshot.payload);
    const payload = snapshot.payload as PortraitV2Payload;
    if (
      snapshot.userId !== userId ||
      payload.userId !== userId ||
      snapshot.calculationVersion !== PORTRAIT_V2_CALCULATION_VERSION ||
      snapshot.derivationKind !== 'native' ||
      payload.derivation.kind !== 'native' ||
      snapshot.payloadVersion !== payload.payloadVersion ||
      snapshot.migrationVersion !== payload.migrationVersion ||
      toIso(snapshot.snapshotAt) !== payload.generatedAt
    ) {
      return unavailable('invalid-current-snapshot');
    }
    const taskAttainment = payload.dimensions.find((dimension) =>
      dimension.id === 'simulationValidationEvidence')?.taskAttainment;
    if (
      taskAttainment
      && (
        taskAttainment.calculationVersion !== SIMULATION_TASK_PORTRAIT_CALCULATION_VERSION
        || taskAttainment.catalogDigest !== computeSimulationTaskCatalogDigest()
      )
    ) {
      return unavailable('current-state-version-mismatch');
    }
    const projected = projectPortraitV2ForConsumer(payload, consumer);
    const summary = summarizeCumulativePortraitV2(projected);
    return {
      stateKind: 'SNAPSHOT',
      payload: projected,
      overallScore: state.overallScore ?? summary.overallScore,
      dimensionCoverage: coverage,
      evidenceAsOf: evidenceAsOf ?? summary.evidenceAsOf,
      confidence: state.confidence ?? summary.confidence,
      lastTrend,
      lastRisk,
      availabilityReason: 'available',
      generatedAt,
      publication,
    };
  } catch {
    return unavailable('invalid-current-snapshot');
  }
}

export async function readCurrentCumulativeClassPortrait(
  database: unknown,
  classId: string,
): Promise<CumulativeClassPortraitReadModel> {
  const db = database as CumulativeClassPortraitReadDb;
  const fence = await db.cumulativePortraitCutoverFence.findUnique({
    where: { id: 'global' },
  });
  if (
    !fence ||
    fence.calculationVersion !== PORTRAIT_V2_CALCULATION_VERSION ||
    fence.classMaterializationVersion !== CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION ||
    !fence.activeMigrationRunId
  ) {
    return unavailableClass('migration-in-progress');
  }
  const run = await db.cumulativePortraitMigrationRun.findUnique({
    where: { id: fence.activeMigrationRunId },
  });
  if (!run || run.mode !== 'APPLY' || run.status !== 'COMPLETED') {
    return unavailableClass('migration-in-progress');
  }
  if (
    run.calculationVersion !== fence.calculationVersion ||
    run.classMaterializationVersion !== fence.classMaterializationVersion ||
    run.learnerGeneration !== fence.learnerGeneration ||
    run.classGeneration !== fence.classGeneration ||
    run.queueGeneration !== fence.queueGeneration ||
    run.cutoverFence !== fence.fence
  ) {
    return unavailableClass('current-state-version-mismatch');
  }

  const current = await db.classCumulativePortraitCurrentState.findUnique({
    where: { classId },
    include: { version: true },
  });
  if (!current) return unavailableClass('current-state-unavailable');
  if (!matchesActiveClassFence(current, fence, classId)) {
    return unavailableClass('current-state-version-mismatch');
  }

  const version = current.version;
  if (!isValidClassProjection(version)) {
    return unavailableClass('invalid-current-snapshot');
  }
  const currentMemberIds = typeof db.classEnrollmentWindow?.findMany === 'function'
    ? (await db.classEnrollmentWindow.findMany({
        where: { classId, status: 'ACTIVE', leftAt: null },
        select: { studentUserId: true },
        orderBy: { studentUserId: 'asc' },
      })).map(({ studentUserId }) => studentUserId).sort()
    : (await db.studentProfile.findMany({
        where: { classId },
        select: { userId: true },
        orderBy: { userId: 'asc' },
      })).map(({ userId }) => userId).sort();
  if (digestClassMemberSet(currentMemberIds) !== version.memberSetDigest) {
    return unavailableClass('reconciliation-pending');
  }
  return {
    stateKind: 'SNAPSHOT',
    availabilityReason: 'available',
    materializationVersion: CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION,
    aggregate: version.aggregateJson as CumulativeClassPortraitProjection['aggregate'],
    dimensionCoverage: version.dimensionCoverage as CumulativeClassPortraitProjection['dimensionCoverage'],
    trendDistribution: version.trendDistribution as CumulativeClassPortraitProjection['trendDistribution'],
    riskDistribution: sanitizeClassRiskDistribution(version.riskDistribution),
    diagnosis: version.diagnosis as CumulativeClassPortraitProjection['diagnosis'],
    evidenceAsOf: toIso(version.evidenceAsOf),
    generatedAt: toIso(version.generatedAt),
    activeStudentCount: version.activeStudentCount,
    totalStudentCount: version.totalStudentCount,
  };
}

function digestClassMemberSet(memberIds: string[]): string {
  return createHash('sha256').update(JSON.stringify(memberIds)).digest('hex');
}

function matchesActiveFence(
  current: CurrentPortraitStateRow,
  fence: CutoverFenceRow,
  userId: string,
): boolean {
  const state = current.stateVersion;
  return current.userId === userId &&
    current.stateVersionId === state.id &&
    current.calculationVersion === fence.calculationVersion &&
    current.generation === fence.learnerGeneration &&
    current.queueGeneration === fence.queueGeneration &&
    current.cutoverFence === fence.fence &&
    state.userId === userId &&
    state.calculationVersion === fence.calculationVersion &&
    state.generation === fence.learnerGeneration &&
    state.queueGeneration === fence.queueGeneration &&
    state.cutoverFence === fence.fence &&
    state.migrationRunId === fence.activeMigrationRunId &&
    state.stateWatermark === current.stateWatermark &&
    (state.taskInputDigest ?? '') === (current.taskInputDigest ?? '');
}

function matchesActiveClassFence(
  current: CurrentClassPortraitStateRow,
  fence: CutoverFenceRow & {
    classMaterializationVersion: string;
    classGeneration: bigint;
  },
  classId: string,
): boolean {
  const version = current.version;
  return current.classId === classId &&
    current.versionId === version.id &&
    current.materializationVersion === CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION &&
    current.materializationVersion === fence.classMaterializationVersion &&
    current.calculationVersion === fence.calculationVersion &&
    current.generation === fence.classGeneration &&
    current.queueGeneration === fence.queueGeneration &&
    current.migrationRunId === fence.activeMigrationRunId &&
    current.cutoverFence === fence.fence &&
    version.classId === classId &&
    version.materializationVersion === current.materializationVersion &&
    version.calculationVersion === current.calculationVersion &&
    version.generation === current.generation &&
    version.queueGeneration === current.queueGeneration &&
    version.migrationRunId === current.migrationRunId &&
    version.inputDigest === current.inputDigest &&
    version.cutoverFence === current.cutoverFence;
}

function publicationFromCurrent(
  current: CurrentPortraitStateRow,
  processingSequence?: bigint | null,
): CumulativePortraitPublication {
  return {
    calculationVersion: current.calculationVersion,
    generation: String(current.generation),
    queueGeneration: String(current.queueGeneration),
    cutoverFence: String(current.cutoverFence),
    stateWatermark: String(current.stateWatermark),
    processingWatermark: String(processingSequence ?? current.stateWatermark),
    captureRevision: current.stateVersion.id,
    inputDigest: current.taskInputDigest || current.stateVersion.taskInputDigest || null,
  };
}

function unavailable(
  availabilityReason: Extract<
    CumulativePortraitAvailabilityReason,
    'migration-in-progress' | 'reconciliation-pending' | 'current-state-unavailable' | 'current-state-version-mismatch' | 'invalid-current-snapshot'
  >,
): CumulativePortraitReadModel {
  return {
    stateKind: 'UNAVAILABLE',
    payload: null,
    overallScore: null,
    dimensionCoverage: EMPTY_COVERAGE,
    evidenceAsOf: null,
    confidence: null,
    lastTrend: null,
    lastRisk: [],
    availabilityReason,
    generatedAt: null,
    publication: null,
  };
}

function unavailableClass(
  availabilityReason: Exclude<CumulativeClassPortraitReadModel['availabilityReason'], 'available'>,
): CumulativeClassPortraitReadModel {
  return {
    stateKind: 'UNAVAILABLE',
    availabilityReason,
    materializationVersion: null,
    aggregate: null,
    dimensionCoverage: null,
    trendDistribution: null,
    riskDistribution: null,
    diagnosis: null,
    evidenceAsOf: null,
    generatedAt: null,
    activeStudentCount: 0,
    totalStudentCount: 0,
  };
}

function isValidClassProjection(
  version: CurrentClassPortraitStateRow['version'],
): boolean {
  return isAggregate(version.aggregateJson) &&
    isDimensionCoverage(version.dimensionCoverage) &&
    isTrendDistribution(version.trendDistribution) &&
    isRiskDistribution(version.riskDistribution) &&
    isDiagnosis(version.diagnosis) &&
    Number.isInteger(version.activeStudentCount) &&
    version.activeStudentCount >= 0 &&
    Number.isInteger(version.totalStudentCount) &&
    version.totalStudentCount >= version.activeStudentCount;
}

function isAggregate(value: unknown): boolean {
  if (!isRecord(value) || !isDimensionAggregate(value.overall)) {
    return false;
  }
  const dimensions = value.dimensions;
  if (!isRecord(dimensions)) return false;
  return PORTRAIT_V2_DIMENSION_IDS.every((id) => {
    const dimension = dimensions[id];
    return isRecord(dimension) &&
      typeof dimension.label === 'string' &&
      isDimensionAggregate(dimension);
  });
}

function isDimensionCoverage(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.totalMembers) ||
    !isNonNegativeInteger(value.portraitMembers) ||
    !isNonNegativeInteger(value.missingPortraitMembers) ||
    !isCoverageEntry(value.overall)
  ) return false;
  const dimensions = value.dimensions;
  return isRecord(dimensions) &&
    PORTRAIT_V2_DIMENSION_IDS.every((id) => isCoverageEntry(dimensions[id]));
}

function isTrendDistribution(value: unknown): boolean {
  return isRecord(value) &&
    ['up', 'stable', 'down', 'not-comparable'].every((key) => isNonNegativeInteger(value[key]));
}

function isRiskDistribution(value: unknown): boolean {
  return isRecord(value) &&
    isNonNegativeInteger(value.membersWithRisk) &&
    isNonNegativeInteger(value.membersWithoutRisk) &&
    isRecord(value.byType) &&
    isRecord(value.bySeverity) &&
    Object.values(value.byType).every(isNonNegativeInteger) &&
    Object.values(value.bySeverity).every(isNonNegativeInteger);
}

function isDiagnosis(value: unknown): boolean {
  return isRecord(value) &&
    isDimensionIdArray(value.strengths) &&
    isDimensionIdArray(value.improvementClusters) &&
    Array.isArray(value.limitations) &&
    value.limitations.every((item) => typeof item === 'string');
}

function isDimensionAggregate(value: unknown): boolean {
  return isRecord(value) &&
    (value.mean === null || isFiniteNumber(value.mean)) &&
    (value.meanConfidence === null || isFiniteNumber(value.meanConfidence)) &&
    isNonNegativeInteger(value.includedCount) &&
    isNonNegativeInteger(value.missingCount);
}

function isCoverageEntry(value: unknown): boolean {
  return isRecord(value) &&
    isNonNegativeInteger(value.includedCount) &&
    isNonNegativeInteger(value.missingCount) &&
    (value.meanConfidence === null || isFiniteNumber(value.meanConfidence));
}

function sanitizeClassRiskDistribution(
  value: unknown,
): CumulativeClassPortraitProjection['riskDistribution'] {
  const distribution = value as CumulativeClassPortraitProjection['riskDistribution'];
  return {
    membersWithRisk: distribution.membersWithRisk,
    membersWithoutRisk: distribution.membersWithoutRisk,
    byType: Object.fromEntries(Object.entries(distribution.byType).filter(([type]) =>
      type === 'constraint' || type === 'stagnation' || type === 'cross_domain')),
    bySeverity: { ...distribution.bySeverity },
  };
}

function isDimensionIdArray(value: unknown): boolean {
  const allowed = new Set<string>(PORTRAIT_V2_DIMENSION_IDS);
  return Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && allowed.has(item));
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readCoverage(value: unknown): CumulativePortraitReadModel['dimensionCoverage'] {
  if (!isRecord(value)) return EMPTY_COVERAGE;
  return {
    evidencedDimensionIds: readDimensionIds(value.evidencedDimensionIds),
    missingDimensionIds: readDimensionIds(value.missingDimensionIds),
  };
}

function readTrend(value: unknown): CumulativePortraitReadModel['lastTrend'] {
  return value === 'up' || value === 'stable' || value === 'down' || value === 'not-comparable'
    ? value
    : null;
}

function readSafeRisks(value: unknown): CumulativePortraitReadModel['lastRisk'] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    const type = item.type;
    const severity = item.severity;
    if (
      (type !== 'constraint' && type !== 'stagnation' && type !== 'cross_domain') ||
      (severity !== 'low' && severity !== 'medium' && severity !== 'high')
    ) {
      return [];
    }
    return [{
      type,
      severity,
      occurredAt: typeof item.occurredAt === 'string' && Number.isFinite(Date.parse(item.occurredAt))
        ? new Date(item.occurredAt).toISOString()
        : null,
    }];
  });
}

function readDimensionIds(value: unknown): PortraitV2DimensionId[] {
  const allowed = new Set<string>(PORTRAIT_V2_DIMENSION_IDS);
  return Array.isArray(value)
    ? value.filter((item): item is PortraitV2DimensionId =>
        typeof item === 'string' && allowed.has(item))
    : [];
}

function toIso(value: Date | string | null): string | null {
  if (value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function extractLearningFactClassId(contextJson: unknown): string | null {
  if (!isRecord(contextJson)) return null;
  if (typeof contextJson.classId === 'string' && contextJson.classId.trim().length > 0) {
    return contextJson.classId.trim();
  }
  if (isRecord(contextJson.arena) && typeof contextJson.arena.classId === 'string' && contextJson.arena.classId.trim().length > 0) {
    return contextJson.arena.classId.trim();
  }
  return null;
}

export function isLearningFactInClassWindow(
  fact: {
    startedAt: Date;
    sessionId?: string | null;
    contextJson?: unknown;
  },
  input: {
    classId: string;
    windowStart: Date;
    windowEnd: Date;
    classSessionIds: ReadonlySet<string>;
  },
): boolean {
  const startedMs = fact.startedAt.getTime();
  if (!Number.isFinite(startedMs) || startedMs < input.windowStart.getTime() || startedMs > input.windowEnd.getTime()) {
    return false;
  }
  if (fact.sessionId && !input.classSessionIds.has(fact.sessionId)) {
    return false;
  }
  const contextClassId = extractLearningFactClassId(fact.contextJson);
  if (contextClassId && contextClassId !== input.classId) {
    return false;
  }
  return true;
}

export async function studentHasOutOfWindowFactsOrClosedHistory(
  database: unknown,
  input: {
    studentUserId: string;
    classId: string;
    windowStart: Date;
  },
): Promise<boolean> {
  const db = database as {
    classEnrollmentWindow?: {
      count?: (args: any) => PromiseLike<number>;
      findFirst?: (args: any) => PromiseLike<{ id: string } | null>;
    };
    classSession?: {
      findMany?: (args: any) => PromiseLike<Array<{ id: string }>>;
    };
    learningFact?: {
      findFirst?: (args: any) => PromiseLike<{
        id: string;
        startedAt: Date;
        sessionId: string | null;
        contextJson: unknown;
      } | null>;
      findMany?: (args: any) => PromiseLike<Array<{
        id: string;
        startedAt: Date;
        sessionId: string | null;
        contextJson: unknown;
      }>>;
    };
  };

  if (typeof db.classEnrollmentWindow?.findFirst === 'function') {
    const priorOrOtherWindow = await db.classEnrollmentWindow.findFirst({
      where: {
        studentUserId: input.studentUserId,
        OR: [
          { status: { not: 'ACTIVE' } },
          { leftAt: { not: null } },
          { classId: { not: input.classId } },
        ],
      },
      select: { id: true },
    });
    if (priorOrOtherWindow) return true;
  }

  const hasFindFirst = typeof db.learningFact?.findFirst === 'function';
  const hasFindMany = typeof db.learningFact?.findMany === 'function';
  if (!hasFindFirst && !hasFindMany) {
    return false;
  }

  const classSessions = typeof db.classSession?.findMany === 'function'
    ? await db.classSession.findMany({
        where: { classId: input.classId },
        select: { id: true },
      })
    : [];
  const classSessionList = Array.isArray(classSessions) ? classSessions : [];
  const classSessionIdSet = new Set(classSessionList.map((session) => session.id));
  const now = new Date(Date.now() + 60_000);

  // 1. Targeted check for any fact prior to windowStart (no un-ordered take truncation)
  if (hasFindFirst) {
    const preWindowFact = await db.learningFact!.findFirst!({
      where: {
        userId: input.studentUserId,
        startedAt: { lt: input.windowStart },
      },
      select: {
        id: true,
        startedAt: true,
        sessionId: true,
        contextJson: true,
      },
    });
    if (preWindowFact && preWindowFact.startedAt < input.windowStart) {
      return true;
    }
  } else if (hasFindMany) {
    const preWindowFacts = await db.learningFact!.findMany!({
      where: {
        userId: input.studentUserId,
        startedAt: { lt: input.windowStart },
      },
      select: {
        id: true,
        startedAt: true,
        sessionId: true,
        contextJson: true,
      },
      take: 1,
    });
    if (
      Array.isArray(preWindowFacts)
      && preWindowFacts.some((fact) => fact.startedAt < input.windowStart)
    ) {
      return true;
    }
  }

  // 2. Targeted check for any fact bound to a disallowed classSession
  const foreignSessionWhere = {
    userId: input.studentUserId,
    AND: [
      { sessionId: { not: null } },
      ...(classSessionIdSet.size > 0
        ? [{ sessionId: { notIn: [...classSessionIdSet] } }]
        : []),
    ],
  };
  if (hasFindFirst) {
    const foreignSessionFact = await db.learningFact!.findFirst!({
      where: foreignSessionWhere,
      select: {
        id: true,
        startedAt: true,
        sessionId: true,
        contextJson: true,
      },
    });
    if (
      foreignSessionFact
      && !isLearningFactInClassWindow(foreignSessionFact, {
        classId: input.classId,
        windowStart: input.windowStart,
        windowEnd: now,
        classSessionIds: classSessionIdSet,
      })
    ) {
      return true;
    }
  }

  // 3. Check facts from windowStart onward without any arbitrary 250-row truncation
  if (hasFindMany) {
    const inRangeFacts = await db.learningFact!.findMany!({
      where: {
        userId: input.studentUserId,
        startedAt: { gte: input.windowStart },
      },
      select: {
        id: true,
        startedAt: true,
        sessionId: true,
        contextJson: true,
      },
    });
    if (
      Array.isArray(inRangeFacts)
      && inRangeFacts.some((fact) => !isLearningFactInClassWindow(fact, {
        classId: input.classId,
        windowStart: input.windowStart,
        windowEnd: now,
        classSessionIds: classSessionIdSet,
      }))
    ) {
      return true;
    }
  }

  return false;
}

type WindowedFactRow = PortraitLearningFactDelta & CumulativeRiskFact & {
  sessionId?: string | null;
};

function applyWindowedTaskProjection(
  payload: PortraitV2PayloadShape,
  projection: SimulationTaskAttainmentProjection,
  generatedAt: Date,
): PortraitV2Payload {
  const generatedAtIso = generatedAt.toISOString();
  const dimensions = payload.dimensions.map((dimension) => {
    if (dimension.id !== 'simulationValidationEvidence') return dimension;
    if (projection.state === 'NO_EVIDENCE') {
      return {
        ...dimension,
        score: 0,
        confidence: 0,
        trend: 'stable' as const,
        freshness: { state: 'missing' as const, asOf: null, evidenceAgeDays: null },
        evidenceSummary: { totalCount: 0, sourceFamilyCounts: {} },
        lastPositiveEvidenceAt: null,
        lastNegativeEvidenceAt: null,
        rationale: 'No safe legacy mapping exists.',
        limitations: ['missing-native-portrait-v2-evidence'],
        sourceLineage: [],
        calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
        taskAttainment: projection,
      };
    }
    const evidenceAgeDays = projection.evidenceAsOf
      ? Math.max(0, Math.floor((generatedAt.getTime() - Date.parse(projection.evidenceAsOf)) / 86_400_000))
      : 0;
    return {
      ...dimension,
      score: projection.score!,
      confidence: 1,
      trend: projection.score! > dimension.score
        ? 'up' as const
        : projection.score! < dimension.score
          ? 'down' as const
          : 'stable' as const,
      freshness: {
        state: 'current' as const,
        asOf: projection.evidenceAsOf,
        evidenceAgeDays,
      },
      evidenceSummary: {
        totalCount: projection.completedTaskCount,
        sourceFamilyCounts: { LearningFact: projection.completedTaskCount },
      },
      lastPositiveEvidenceAt: projection.evidenceAsOf,
      lastNegativeEvidenceAt: null,
      rationale: 'Governed evidence supports the current score.',
      limitations: [],
      sourceLineage: [{
        kind: 'evidence-family' as const,
        ref: 'LearningFact',
        privacyScope: 'student-visible' as const,
      }],
      calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
      taskAttainment: projection,
    };
  });
  return createPortraitV2Payload({
    userId: payload.userId,
    generatedAt: generatedAtIso,
    now: generatedAt,
    dimensions,
    derivation: payload.derivation,
    updateCursor: payload.updateCursor,
  });
}

export async function buildWindowedLearnerPortraitReadModel(
  database: unknown,
  input: {
    studentUserId: string;
    classId: string;
    windowStart: Date;
    windowEnd: Date;
    consumer?: PortraitV2Consumer;
  },
): Promise<CumulativePortraitReadModel> {
  const db = database as {
    classSession?: {
      findMany?: (args: any) => PromiseLike<Array<{ id: string }>>;
    };
    learningFact?: {
      findMany?: (args: any) => PromiseLike<WindowedFactRow[]>;
    };
    learnerFactTransition?: {
      findMany?: (args: any) => PromiseLike<LearnerFactTransitionRow[]>;
    };
  };

  const consumer = input.consumer ?? 'reviewer';
  const rawClassSessions = typeof db.classSession?.findMany === 'function'
    ? await db.classSession.findMany({
        where: { classId: input.classId },
        select: { id: true },
      })
    : [];
  const classSessions = Array.isArray(rawClassSessions) ? rawClassSessions : [];
  const classSessionIdSet = new Set(classSessions.map((session) => session.id));

  const maybeRawFacts = typeof db.learningFact?.findMany === 'function'
    ? await db.learningFact.findMany({
        where: {
          userId: input.studentUserId,
          startedAt: { gte: input.windowStart, lte: input.windowEnd },
          OR: [
            { sessionId: null },
            ...(classSessionIdSet.size > 0 ? [{ sessionId: { in: [...classSessionIdSet] } }] : []),
          ],
        },
        orderBy: [{ startedAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          factType: true,
          sessionId: true,
          startedAt: true,
          outcome: true,
          score: true,
          competencyContribution: true,
          contextJson: true,
          createdAt: true,
          sourceEventId: true,
          sourceLogId: true,
          knowledgeRevisionRef: true,
        },
      })
    : [];
  const rawFacts = Array.isArray(maybeRawFacts) ? maybeRawFacts : [];

  const scopedFacts = rawFacts
    .filter(isTrustedLearningFact)
    .filter((fact) => isLearningFactInClassWindow(fact, {
      classId: input.classId,
      windowStart: input.windowStart,
      windowEnd: input.windowEnd,
      classSessionIds: classSessionIdSet,
    }));

  const factIds = scopedFacts.map((fact) => fact.id);
  const maybeTransitions = factIds.length > 0 && typeof db.learnerFactTransition?.findMany === 'function'
    ? await db.learnerFactTransition.findMany({
        where: {
          userId: input.studentUserId,
          factId: { in: factIds },
        },
        orderBy: [{ sequence: 'asc' }],
      })
    : [];
  const transitions = Array.isArray(maybeTransitions) ? maybeTransitions : [];

  const activeFacts = transitions.length > 0
    ? (() => {
        const journaledFactIds = new Set(transitions.map((item) => item.factId));
        const unjournaledFacts = scopedFacts.filter((fact) => !journaledFactIds.has(fact.id));
        const reduced = reduceLearnerFactTransitions({
          facts: scopedFacts.filter((fact) => journaledFactIds.has(fact.id)),
          transitions,
        });
        return [...reduced.activeFacts, ...unjournaledFacts].sort((left, right) =>
          left.startedAt.getTime() - right.startedAt.getTime() || left.id.localeCompare(right.id));
      })()
    : scopedFacts;

  const mapped = mapLearningFactsToPortraitEvidence(activeFacts);
  const profileEvidence = orderAndDedupePortraitV2Evidence(
    mapped.evidence.filter(isPortraitV2ProfileEvidence),
  );
  const taskProjection = projectSimulationTaskAttainment(activeFacts);
  const taskProjectionActive = taskProjection.hasGovernedTaskEvidence;

  const windowDigest = createHash('sha256')
    .update(JSON.stringify({
      classId: input.classId,
      windowStart: input.windowStart.toISOString(),
      windowEnd: input.windowEnd.toISOString(),
      factIds: activeFacts.map((fact) => fact.id),
    }))
    .digest('hex');
  const publication: CumulativePortraitPublication = {
    calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
    generation: '1',
    queueGeneration: '1',
    cutoverFence: '1',
    stateWatermark: String(activeFacts.length),
    processingWatermark: String(activeFacts.length),
    captureRevision: `window:${input.classId}:${windowDigest.slice(0, 12)}`,
    inputDigest: windowDigest,
  };

  if (profileEvidence.length === 0 && (!taskProjectionActive || taskProjection.state === 'NO_EVIDENCE')) {
    return {
      stateKind: 'NO_EVIDENCE',
      payload: null,
      overallScore: null,
      dimensionCoverage: {
        evidencedDimensionIds: [],
        missingDimensionIds: [...PORTRAIT_V2_DIMENSION_IDS],
      },
      evidenceAsOf: null,
      confidence: null,
      lastTrend: 'not-comparable',
      lastRisk: [],
      availabilityReason: transitions.some((item) => item.operation === 'REVOKE' || item.operation === 'CORRECT')
        ? 'no-evidence-after-revocation'
        : 'no-eligible-evidence',
      generatedAt: input.windowEnd.toISOString(),
      publication,
    };
  }

  const latestFactAt = activeFacts.reduce<Date | null>(
    (latest, fact) => (!latest || fact.startedAt > latest ? fact.startedAt : latest),
    null,
  );
  const taskAsOf = taskProjection.evidenceAsOf ? new Date(taskProjection.evidenceAsOf) : null;
  const generatedAt = [latestFactAt, taskAsOf]
    .filter((item): item is Date => item instanceof Date && Number.isFinite(item.getTime()))
    .reduce<Date>((latest, item) => (item > latest ? item : latest), input.windowEnd);

  let previousPayload: PortraitV2PayloadShape | null = null;
  let foldedPayload: PortraitV2Payload | null = null;
  let lastTrend: CumulativePortraitReadModel['lastTrend'] = 'not-comparable';
  for (const item of profileEvidence) {
    const step = updatePortraitV2Incrementally({
      userId: input.studentUserId,
      previous: previousPayload,
      evidence: [item],
      generatedAt,
    });
    lastTrend = summarizeCumulativePortraitV2(step.payload, previousPayload).trend;
    previousPayload = step.payload;
    foldedPayload = step.payload;
  }
  if (!foldedPayload) {
    foldedPayload = updatePortraitV2Incrementally({
      userId: input.studentUserId,
      previous: null,
      evidence: [],
      generatedAt,
    }).payload;
  }
  const finalPayload = taskProjectionActive
    ? applyWindowedTaskProjection(foldedPayload, taskProjection, generatedAt)
    : foldedPayload;

  const risks = detectCumulativePortraitRisks({
    userId: input.studentUserId,
    facts: activeFacts as WindowedFactRow[],
    currentPortrait: finalPayload,
    previousPortrait: null,
  });
  const lastRisk: CumulativePortraitReadModel['lastRisk'] = risks
    .filter((risk): risk is typeof risk & { type: 'constraint' | 'stagnation' | 'cross_domain' } =>
      risk.type === 'constraint' || risk.type === 'stagnation' || risk.type === 'cross_domain')
    .map((risk) => ({
      type: risk.type,
      severity: risk.severity as 'low' | 'medium' | 'high',
      occurredAt: risk.triggeredAt.toISOString(),
    }));

  const projected = projectPortraitV2ForConsumer(finalPayload, consumer);
  const summary = summarizeCumulativePortraitV2(projected, previousPayload);
  return {
    stateKind: 'SNAPSHOT',
    payload: projected,
    overallScore: summary.overallScore,
    dimensionCoverage: {
      evidencedDimensionIds: summary.evidencedDimensionIds,
      missingDimensionIds: summary.missingDimensionIds,
    },
    evidenceAsOf: summary.evidenceAsOf ?? generatedAt.toISOString(),
    confidence: summary.confidence,
    lastTrend: lastTrend ?? summary.trend,
    lastRisk,
    availabilityReason: 'available',
    generatedAt: generatedAt.toISOString(),
    publication,
  };
}

export function readPortraitFromFrozenWindowSnapshot(
  snapshot: {
    id: string;
    classId: string;
    studentUserId: string;
    windowStart: Date;
    windowEnd: Date;
    overallScore: number | null;
    overallLevel: string | null;
    dimensionScores: unknown;
    riskSummary: unknown;
    trendDirection: string | null;
    inputDigest: string;
    frozenAt: Date;
  },
  consumer: PortraitV2Consumer = 'reviewer',
): CumulativePortraitReadModel {
  const scoresRecord = isRecord(snapshot.dimensionScores) ? snapshot.dimensionScores : {};
  const rawPayload = isRecord(scoresRecord.portraitPayload)
    ? scoresRecord.portraitPayload
    : isRecord(scoresRecord) && Array.isArray(scoresRecord.dimensions)
      ? scoresRecord
      : null;

  const lastRisk = readSafeRisks(snapshot.riskSummary);
  const lastTrend = readTrend(snapshot.trendDirection) ?? 'not-comparable';
  const publication: CumulativePortraitPublication = {
    calculationVersion: PORTRAIT_V2_CALCULATION_VERSION,
    generation: '1',
    queueGeneration: '1',
    cutoverFence: '1',
    stateWatermark: '1',
    processingWatermark: '1',
    captureRevision: `snapshot:${snapshot.id}`,
    inputDigest: snapshot.inputDigest,
  };

  if (rawPayload) {
    try {
      validatePortraitV2Projection(rawPayload, 'reviewer', { now: snapshot.frozenAt });
      const projected = projectPortraitV2ForConsumer(rawPayload as unknown as PortraitV2Payload, consumer);
      const summary = summarizeCumulativePortraitV2(projected);
      if (summary.evidencedDimensionIds.length === 0) {
        return {
          stateKind: 'NO_EVIDENCE',
          payload: null,
          overallScore: null,
          dimensionCoverage: {
            evidencedDimensionIds: [],
            missingDimensionIds: [...PORTRAIT_V2_DIMENSION_IDS],
          },
          evidenceAsOf: null,
          confidence: null,
          lastTrend,
          lastRisk,
          availabilityReason: 'no-eligible-evidence',
          generatedAt: toIso(snapshot.frozenAt),
          publication,
        };
      }
      return {
        stateKind: 'SNAPSHOT',
        payload: projected,
        overallScore: snapshot.overallScore ?? summary.overallScore,
        dimensionCoverage: {
          evidencedDimensionIds: summary.evidencedDimensionIds,
          missingDimensionIds: summary.missingDimensionIds,
        },
        evidenceAsOf: summary.evidenceAsOf ?? toIso(snapshot.windowEnd),
        confidence: summary.confidence,
        lastTrend,
        lastRisk,
        availabilityReason: 'available',
        generatedAt: toIso(snapshot.frozenAt),
        publication,
      };
    } catch {
      // Fall through to structured summary check below if payload shape drifted
    }
  }

  return {
    stateKind: 'NO_EVIDENCE',
    payload: null,
    overallScore: null,
    dimensionCoverage: {
      evidencedDimensionIds: [],
      missingDimensionIds: [...PORTRAIT_V2_DIMENSION_IDS],
    },
    evidenceAsOf: null,
    confidence: null,
    lastTrend,
    lastRisk,
    availabilityReason: 'no-eligible-evidence',
    generatedAt: toIso(snapshot.frozenAt),
    publication,
  };
}

export function buildWindowedClassPortraitReadModel(input: {
  classId: string;
  memberPortraits: Map<string, CumulativePortraitReadModel>;
}): CumulativeClassPortraitReadModel {
  const members = [...input.memberPortraits.entries()];
  const snapshots = members.filter(
    ([, portrait]) => portrait.stateKind === 'SNAPSHOT' && portrait.payload !== null,
  );
  const totalStudentCount = members.length;
  const activeStudentCount = snapshots.length;

  const avg = (values: number[]): number | null => {
    if (values.length === 0) return null;
    const sum = values.reduce((acc, value) => acc + value, 0);
    return Math.round((sum / values.length) * 10000) / 10000;
  };

  const dimensions = Object.fromEntries(
    PORTRAIT_V2_DIMENSION_IDS.map((id) => {
      const label = snapshots[0]?.[1].payload?.dimensions.find((item) => item.id === id)?.label ?? id;
      const values = snapshots.flatMap(([, portrait]) => {
        const dim = portrait.payload?.dimensions.find(
          (item) => item.id === id && item.evidenceSummary.totalCount > 0,
        );
        return dim ? [{ score: dim.score, confidence: dim.confidence }] : [];
      });
      return [
        id,
        {
          label,
          mean: avg(values.map((item) => item.score)),
          meanConfidence: avg(values.map((item) => item.confidence)),
          includedCount: values.length,
          missingCount: totalStudentCount - values.length,
        },
      ];
    }),
  ) as CumulativeClassPortraitProjection['aggregate']['dimensions'];

  const overallScores = snapshots
    .map(([, portrait]) => portrait.overallScore)
    .filter((score): score is number => typeof score === 'number' && Number.isFinite(score));
  const overallConfidences = snapshots
    .map(([, portrait]) => portrait.confidence)
    .filter((conf): conf is number => typeof conf === 'number' && Number.isFinite(conf));

  const taskProjections = snapshots.flatMap(([, portrait]) => {
    const ta = portrait.payload?.dimensions.find(
      (item) => item.id === 'simulationValidationEvidence',
    )?.taskAttainment;
    return ta && ta.state === 'EVIDENCE' && ta.relatedTaskCount > 0 ? [ta] : [];
  });
  const taskRatios = taskProjections.map((ta) => ta.completedTaskCount / ta.relatedTaskCount);
  const relatedTaskCounts = [...new Set(taskProjections.map((ta) => ta.relatedTaskCount))];

  const trendDistribution: Record<'up' | 'stable' | 'down' | 'not-comparable', number> = {
    up: 0,
    stable: 0,
    down: 0,
    'not-comparable': 0,
  };
  for (const [, portrait] of members) {
    const trend = portrait.stateKind === 'SNAPSHOT' && portrait.lastTrend
      ? portrait.lastTrend
      : 'not-comparable';
    trendDistribution[trend] += 1;
  }

  let membersWithRisk = 0;
  const byType: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  for (const [, portrait] of members) {
    if (portrait.lastRisk.length > 0) {
      membersWithRisk += 1;
      for (const risk of portrait.lastRisk) {
        byType[risk.type] = (byType[risk.type] ?? 0) + 1;
        bySeverity[risk.severity] = (bySeverity[risk.severity] ?? 0) + 1;
      }
    }
  }

  const ranked = PORTRAIT_V2_DIMENSION_IDS
    .filter((id) => dimensions[id].mean !== null)
    .sort((left, right) => dimensions[right].mean! - dimensions[left].mean!);
  const strengthCount = Math.min(2, Math.ceil(ranked.length / 2));
  const improvementCount = Math.min(2, Math.floor(ranked.length / 2));

  const evidenceTimes = snapshots
    .map(([, portrait]) => portrait.evidenceAsOf)
    .filter((value): value is string => typeof value === 'string')
    .sort();
  const generatedTimes = members
    .map(([, portrait]) => portrait.generatedAt)
    .filter((value): value is string => typeof value === 'string')
    .sort();

  return {
    stateKind: 'SNAPSHOT',
    availabilityReason: 'available',
    materializationVersion: CUMULATIVE_CLASS_PORTRAIT_MATERIALIZATION_VERSION,
    aggregate: {
      overall: {
        mean: avg(overallScores),
        meanConfidence: avg(overallConfidences),
        includedCount: overallScores.length,
        missingCount: totalStudentCount - overallScores.length,
      },
      dimensions,
      taskAttainment: {
        meanRatio: avg(taskRatios),
        meanScore: avg(taskRatios.map((ratio) => ratio * 100)),
        usableMemberCount: taskProjections.length,
        rosterTotal: totalStudentCount,
        missingMemberCount: totalStudentCount - taskProjections.length,
        relatedTaskCount: relatedTaskCounts.length === 1 ? relatedTaskCounts[0] : null,
        calculationVersion: taskProjections[0]?.calculationVersion ?? null,
        limitations: [
          ...(taskProjections.length === 0 ? ['no-current-member-task-attainment'] : []),
          'missing-member-task-attainment-is-not-zero',
        ],
      },
    },
    dimensionCoverage: {
      totalMembers: totalStudentCount,
      portraitMembers: activeStudentCount,
      missingPortraitMembers: totalStudentCount - activeStudentCount,
      overall: {
        includedCount: overallScores.length,
        missingCount: totalStudentCount - overallScores.length,
        meanConfidence: avg(overallConfidences),
      },
      dimensions: Object.fromEntries(
        PORTRAIT_V2_DIMENSION_IDS.map((id) => [
          id,
          {
            includedCount: dimensions[id].includedCount,
            missingCount: dimensions[id].missingCount,
            meanConfidence: dimensions[id].meanConfidence,
          },
        ]),
      ) as CumulativeClassPortraitProjection['dimensionCoverage']['dimensions'],
    },
    trendDistribution,
    riskDistribution: {
      membersWithRisk,
      membersWithoutRisk: totalStudentCount - membersWithRisk,
      byType,
      bySeverity,
    },
    diagnosis: {
      strengths: ranked.slice(0, strengthCount),
      improvementClusters: improvementCount > 0 ? ranked.slice(-improvementCount) : [],
      limitations: activeStudentCount === 0 ? ['no-current-member-portrait-evidence'] : [],
    },
    evidenceAsOf: evidenceTimes.at(-1) ?? null,
    generatedAt: generatedTimes.at(-1) ?? new Date().toISOString(),
    activeStudentCount,
    totalStudentCount,
  };
}
