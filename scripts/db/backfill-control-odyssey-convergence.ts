import 'dotenv/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { Pool, type PoolClient } from 'pg';

import { sceneTraceSourceRefId } from '../../src/lib/data-governance/simulation-scene-run-persistence';
import { getArenaTaskForOdysseyLevel } from '../../src/features/arena/odyssey/bridge';
import { CONTROL_ODYSSEY_LEVELS } from '../../src/features/control-odyssey/domain/levels';

const KNOWN_LEVEL_IDS = new Set(CONTROL_ODYSSEY_LEVELS.map((level) => level.id));
const BASE_LEGACY_CONTROLLERS = new Set(['P', 'PI', 'PD', 'PID']);

type ScriptMode = 'dry-run' | 'apply' | 'verify';
type LevelTier = 'bronze' | 'silver' | 'gold';
type LegacyControllerId = 'P' | 'PI' | 'PD' | 'PID' | 'VFB' | 'FF' | 'SMITH';

const LEGACY_CONTROLLER_IDS: readonly LegacyControllerId[] = [
  'P',
  'PI',
  'PD',
  'PID',
  'VFB',
  'FF',
  'SMITH',
];

const LEGACY_UPGRADE_BASE_PRICES: Record<LegacyControllerId, number> = {
  P: 200,
  PI: 600,
  PD: 600,
  PID: 1200,
  VFB: 800,
  FF: 800,
  SMITH: 900,
};

const MAX_LEGACY_CONTROLLER_LEVEL = 10;
const INITIAL_HARDWARE_LEVELS = { actuator: 1, sensor: 1, avionics: 1 } as const;
const VALID_BRIDGE_STATUSES = new Set([
  'not_applicable',
  'pending',
  'succeeded',
  'failed_retryable',
  'failed_permanent',
]);

const LEGACY_STUDENT_COLUMNS = [
  'controlCredits',
  'controlUnlocks',
  'controlOdysseyProgress',
  'controlControllerLevels',
] as const;

const LEGACY_LOG_COLUMNS = [
  'odysseyRunId',
  'odysseyCompletedAt',
  'odysseyCreditAppliedAt',
  'odysseyOfficialMetrics',
  'odysseySubmissionId',
  'odysseyLeaseToken',
  'odysseyLeaseExpiresAt',
] as const;

interface CliOptions {
  mode: ScriptMode;
  databaseUrl: string;
  allowNonLocal: boolean;
  allowEmpty: boolean;
  baselinePath: string | null;
  baselineOutPath: string | null;
}

interface ConvergenceBaseline {
  schemaVersion: 1;
  capturedAt: string;
  expectedProfiles: number;
  migratedProfiles: number;
  totalExpectedCredits: number;
  totalGameLogs: number;
  completedRuns: number;
  arenaSubmissionCount: number;
  traceCount: number;
  bestScoresDigest: string;
}

function parseCliArgs(argv: string[]): CliOptions {
  let mode: ScriptMode = 'dry-run';
  let databaseUrl = process.env.ODYSSEY_TEST_DATABASE_URL || process.env.DATABASE_URL || '';
  let allowNonLocal = false;
  let allowEmpty = false;
  let baselinePath: string | null = null;
  let baselineOutPath: string | null = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--mode=')) {
      const value = arg.slice('--mode='.length);
      if (value === 'dry-run' || value === 'apply' || value === 'verify') {
        mode = value;
      } else {
        throw new Error(`Invalid --mode value: ${value}`);
      }
    } else if (arg === '--mode') {
      const value = argv[i + 1];
      if (value === 'dry-run' || value === 'apply' || value === 'verify') {
        mode = value;
        i += 1;
      } else {
        throw new Error(`Invalid --mode value: ${value ?? 'missing'}`);
      }
    } else if (arg.startsWith('--database-url=')) {
      databaseUrl = arg.slice('--database-url='.length);
    } else if (arg === '--database-url') {
      const value = argv[i + 1];
      if (!value) throw new Error('Missing value for --database-url');
      databaseUrl = value;
      i += 1;
    } else if (arg === '--allow-non-local') {
      allowNonLocal = true;
    } else if (arg === '--allow-empty') {
      allowEmpty = true;
    } else if (arg.startsWith('--baseline=')) {
      baselinePath = arg.slice('--baseline='.length) || null;
    } else if (arg === '--baseline') {
      const value = argv[i + 1];
      if (!value) throw new Error('Missing value for --baseline');
      baselinePath = value;
      i += 1;
    } else if (arg.startsWith('--baseline-out=')) {
      baselineOutPath = arg.slice('--baseline-out='.length) || null;
    } else if (arg === '--baseline-out') {
      const value = argv[i + 1];
      if (!value) throw new Error('Missing value for --baseline-out');
      baselineOutPath = value;
      i += 1;
    }
  }

  if (!databaseUrl) {
    throw new Error('Database connection string is required (--database-url, ODYSSEY_TEST_DATABASE_URL, or DATABASE_URL).');
  }

  return { mode, databaseUrl, allowNonLocal, allowEmpty, baselinePath, baselineOutPath };
}

function assertDatabaseUrlAllowed(
  databaseUrl: string,
  allowNonLocal: boolean,
): { connectionString: string; schema: string | null } {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('Invalid database URL format.');
  }

  const host = parsed.hostname.toLowerCase();
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  if (!isLocalHost && !allowNonLocal) {
    throw new Error(
      `Refusing to connect to non-local database host "${parsed.hostname}". Pass --allow-non-local explicitly to confirm.`,
    );
  }

  const schema = parsed.searchParams.get('schema')?.trim() || null;
  parsed.searchParams.delete('schema');
  parsed.searchParams.delete('connection_limit');
  parsed.searchParams.delete('pool_timeout');

  return {
    connectionString: parsed.toString(),
    schema,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function finitePositiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
}

function nonNegativeSafeInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}

function isLevelTier(value: unknown): value is LevelTier {
  return value === 'bronze' || value === 'silver' || value === 'gold';
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, canonicalize(nested)]),
    );
  }
  return value;
}

function sha256Hex(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(value)))
    .digest('hex');
}

export function normalizeLegacyUnlockedStructures(value: unknown): LegacyControllerId[] {
  const validSet = new Set<string>(LEGACY_CONTROLLER_IDS);
  const items = Array.isArray(value)
    ? value.filter((entry): entry is LegacyControllerId => typeof entry === 'string' && validSet.has(entry))
    : [];
  const deduped: LegacyControllerId[] = [];
  if (!items.includes('P')) {
    deduped.push('P');
  }
  for (const item of items) {
    if (!deduped.includes(item)) deduped.push(item);
  }
  return deduped;
}

export function normalizeLegacyTierProgress(value: unknown): Record<string, LevelTier> {
  const raw = asRecord(value);
  const result: Record<string, LevelTier> = {};
  for (const [levelId, tier] of Object.entries(raw)) {
    if (isLevelTier(tier)) {
      result[levelId] = tier;
    }
  }
  return result;
}

export function computeLegacyUpgradeRefund(controllerLevelsRaw: unknown): {
  refundedCredits: number;
  breakdown: Partial<Record<LegacyControllerId, number>>;
} {
  const raw = asRecord(controllerLevelsRaw);
  const breakdown: Partial<Record<LegacyControllerId, number>> = {};
  let refundedCredits = 0;

  for (const controllerId of LEGACY_CONTROLLER_IDS) {
    const rawLevel = Number(raw[controllerId]);
    if (!Number.isFinite(rawLevel)) continue;
    const level = Math.max(0, Math.min(Math.floor(rawLevel), MAX_LEGACY_CONTROLLER_LEVEL));
    if (level <= 1) continue;

    const basePrice = LEGACY_UPGRADE_BASE_PRICES[controllerId];
    let controllerRefund = 0;
    for (let l = 1; l <= level - 1; l += 1) {
      controllerRefund += Math.round(basePrice * Math.pow(2, l - 1));
    }
    if (controllerRefund > 0) {
      breakdown[controllerId] = controllerRefund;
      refundedCredits += controllerRefund;
    }
  }

  return { refundedCredits, breakdown };
}

function parseStrictLegacyLevelsRecord(
  raw: unknown,
): Record<LegacyControllerId, number> | null {
  if (!isRecord(raw)) return null;
  const result = {} as Record<LegacyControllerId, number>;
  for (const id of LEGACY_CONTROLLER_IDS) {
    const rawVal = raw[id];
    if (rawVal === undefined || rawVal === null) {
      result[id] = 0;
      continue;
    }
    if (
      typeof rawVal !== 'number'
      || !Number.isInteger(rawVal)
      || rawVal < 0
      || rawVal > MAX_LEGACY_CONTROLLER_LEVEL
    ) {
      return null;
    }
    result[id] = rawVal;
  }
  if (result.P < 1) return null;
  return result;
}

function buildStrictLegacyOfficialSnapshot(
  inputParams: Record<string, unknown>,
  rawLevelId: string | null,
  rawTier: unknown,
  rawArenaTaskId: string | null,
): Record<string, unknown> | null {
  if (!rawLevelId || !KNOWN_LEVEL_IDS.has(rawLevelId)) return null;
  if (!isLevelTier(rawTier)) return null;
  if (inputParams.controlMode !== 'AUTO') return null;

  const expectedArenaTaskId = getArenaTaskForOdysseyLevel(rawLevelId) ?? null;
  if (!rawArenaTaskId || !expectedArenaTaskId || rawArenaTaskId !== expectedArenaTaskId) {
    return null;
  }

  const controllerId = typeof inputParams.controllerId === 'string' ? inputParams.controllerId : '';
  if (!BASE_LEGACY_CONTROLLERS.has(controllerId)) return null;

  const pidParams = isRecord(inputParams.pidParams) ? inputParams.pidParams : null;
  if (!pidParams) return null;
  const kp = finiteNumber(pidParams.kp);
  const ki = finiteNumber(pidParams.ki);
  const kd = finiteNumber(pidParams.kd);
  if (kp === null || kp < 0) return null;
  if ((controllerId === 'PI' || controllerId === 'PID') && (ki === null || ki < 0)) return null;
  if ((controllerId === 'PD' || controllerId === 'PID') && (kd === null || kd < 0)) return null;

  // Official snapshot strictly requires explicit difficultyScale === 1 (never synthesize missing difficultyScale)
  if (inputParams.difficultyScale !== 1) return null;

  // Official Arena recovery strictly requires original per-run controllerLevels on the log itself;
  // never backfill missing historical authority from current StudentProfile.
  const ownLevels = parseStrictLegacyLevelsRecord(inputParams.controllerLevels);
  if (!ownLevels) return null;
  if (ownLevels[controllerId as LegacyControllerId] < 1) return null;
  const enableSpeedFeedback = Boolean(inputParams.enableSpeedFeedback);
  const enableFeedforward = Boolean(inputParams.enableFeedforward);
  const enableSmithPredictor = Boolean(inputParams.enableSmithPredictor);
  if (enableSpeedFeedback && ownLevels.VFB < 1) return null;
  if (enableFeedforward && ownLevels.FF < 1) return null;
  if (enableSmithPredictor && ownLevels.SMITH < 1) return null;

  const extraParams = isRecord(inputParams.extraParams) ? inputParams.extraParams : undefined;
  if (enableSpeedFeedback && finiteNumber(extraParams?.speedFeedbackTau) === null) return null;
  if (enableFeedforward && finiteNumber(extraParams?.feedforwardGain) === null) return null;
  if (enableSmithPredictor) {
    const smithDelay = finiteNumber(extraParams?.smithDelay);
    if (smithDelay === null || smithDelay < 0 || smithDelay > 2) return null;
  }

  return {
    levelId: rawLevelId,
    tier: rawTier,
    arenaTaskId: rawArenaTaskId,
    controlMode: 'AUTO',
    controllerId,
    pidParams: {
      kp,
      ki: ki ?? 0,
      kd: kd ?? 0,
    },
    ...(extraParams ? { extraParams } : {}),
    enableSpeedFeedback,
    enableFeedforward,
    enableSmithPredictor,
    difficultyScale: 1,
    controllerLevels: ownLevels,
  };
}

function extractControllerSummary(
  inputParams: Record<string, unknown>,
  rawLevelId: string | null,
  rawTier: unknown,
  rawArenaTaskId: string | null,
  profileLegacyLevels?: unknown,
): Record<string, unknown> {
  const summary: Record<string, unknown> = {};
  if (typeof inputParams.controlMode === 'string') summary.controlMode = inputParams.controlMode;
  if (typeof inputParams.controllerId === 'string') summary.controllerId = inputParams.controllerId;
  if (isRecord(inputParams.pidParams)) summary.pidParams = inputParams.pidParams;
  if (isRecord(inputParams.extraParams)) summary.extraParams = inputParams.extraParams;
  if (typeof inputParams.enableSpeedFeedback === 'boolean') {
    summary.enableSpeedFeedback = inputParams.enableSpeedFeedback;
  }
  if (typeof inputParams.enableFeedforward === 'boolean') {
    summary.enableFeedforward = inputParams.enableFeedforward;
  }
  if (typeof inputParams.enableSmithPredictor === 'boolean') {
    summary.enableSmithPredictor = inputParams.enableSmithPredictor;
  }
  if (typeof inputParams.difficultyScale === 'number' && Number.isFinite(inputParams.difficultyScale)) {
    summary.difficultyScale = inputParams.difficultyScale;
  }
  if (isRecord(inputParams.compensator)) summary.compensator = inputParams.compensator;
  if (isRecord(inputParams.twoDof)) summary.twoDof = inputParams.twoDof;

  const inputTrace = isRecord(inputParams.inputTrace) ? inputParams.inputTrace : null;
  const firstChange = inputTrace && Array.isArray(inputTrace.changes) && isRecord(inputTrace.changes[0])
    ? inputTrace.changes[0]
    : null;
  const firstConfig = firstChange && isRecord(firstChange.config) ? firstChange.config : null;
  const hasExplicitRunLevels =
    inputParams.controllerLevels !== undefined && inputParams.controllerLevels !== null
      ? true
      : firstConfig?.outputLevels !== undefined && firstConfig?.outputLevels !== null;
  const rawRunLevels =
    inputParams.controllerLevels !== undefined && inputParams.controllerLevels !== null
      ? inputParams.controllerLevels
      : firstConfig?.outputLevels;
  // Distinguish missing run levels vs explicitly invalid run levels:
  // NEVER overwrite explicitly invalid per-run levels (e.g. P=0) with account profile levels.
  const legacyControllerLevels = hasExplicitRunLevels
    ? parseStrictLegacyLevelsRecord(rawRunLevels)
    : inputTrace
      ? parseStrictLegacyLevelsRecord(profileLegacyLevels)
      : null;
  if (legacyControllerLevels) {
    summary.legacyControllerLevels = legacyControllerLevels;
  }

  // Preserve strict frozen legacy AUTO Arena snapshot ONLY when the log itself is complete & valid
  if (!inputTrace) {
    const strictSnapshot = buildStrictLegacyOfficialSnapshot(
      inputParams,
      rawLevelId,
      rawTier,
      rawArenaTaskId,
    );
    if (strictSnapshot) {
      summary.legacyOfficialSnapshot = strictSnapshot;
    }
  }

  return summary;
}

function extractGhostSamples(trajectoryData: unknown): unknown[] {
  if (!Array.isArray(trajectoryData) || trajectoryData.length === 0) return [];
  const maxSamples = 240;
  if (trajectoryData.length <= maxSamples) return trajectoryData;
  const stride = Math.ceil(trajectoryData.length / maxSamples);
  const sampled: unknown[] = [];
  for (let i = 0; i < trajectoryData.length; i += stride) {
    sampled.push(trajectoryData[i]);
  }
  const last = trajectoryData[trajectoryData.length - 1];
  if (sampled[sampled.length - 1] !== last) {
    sampled.push(last);
  }
  return sampled;
}

function resolveArenaBridgeStatus(params: {
  arenaSubmissionId: string | null;
  metrics: Record<string, unknown>;
  arenaTaskId: string | null;
  isCompleted: boolean;
  hasInputTrace: boolean;
  hasRecoverableLegacyAutoSnapshot: boolean;
}): string {
  if (params.arenaSubmissionId) return 'succeeded';
  const arenaBridge = asRecord(params.metrics.arenaBridge);
  if (arenaBridge.ok === false) {
    const reason = String(arenaBridge.reason ?? '').toLowerCase();
    if (
      reason.includes('manual') ||
      reason.includes('手动') ||
      reason.includes('not accessible') ||
      reason.includes('closed') ||
      reason.includes('关闭') ||
      reason.includes('mismatch')
    ) {
      return 'failed_permanent';
    }
    return params.hasInputTrace || params.hasRecoverableLegacyAutoSnapshot
      ? 'failed_retryable'
      : 'failed_permanent';
  }
  if (params.arenaTaskId) {
    if (!params.hasInputTrace) {
      return params.hasRecoverableLegacyAutoSnapshot ? 'failed_retryable' : 'failed_permanent';
    }
    if (!params.isCompleted) {
      return 'pending';
    }
  }
  return 'not_applicable';
}

function allocateUniqueSyntheticRunId(
  base: string,
  claimed: Set<string>,
  reserved: Set<string> | undefined,
): string {
  let candidate = base;
  let suffix = 1;
  while (claimed.has(candidate) || reserved?.has(candidate)) {
    candidate = `${base}:${suffix}`;
    suffix += 1;
  }
  return candidate;
}

interface SchemaInspection {
  hasControlOdysseyProfile: boolean;
  hasControlOdysseyRun: boolean;
  legacyStudentColumns: string[];
  legacyLogColumns: string[];
}

async function inspectSchema(client: PoolClient): Promise<SchemaInspection> {
  const tablesResult = await client.query<{ table_name: string }>(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = current_schema()
      AND table_name IN ('ControlOdysseyProfile', 'ControlOdysseyRun')
  `);
  const tableSet = new Set(tablesResult.rows.map((r) => r.table_name));

  const colsResult = await client.query<{ table_name: string; column_name: string }>(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND (
        (table_name = 'StudentProfile' AND column_name = ANY($1::text[]))
        OR
        (table_name = 'SimulationLog' AND column_name = ANY($2::text[]))
      )
  `, [[...LEGACY_STUDENT_COLUMNS], [...LEGACY_LOG_COLUMNS]]);

  return {
    hasControlOdysseyProfile: tableSet.has('ControlOdysseyProfile'),
    hasControlOdysseyRun: tableSet.has('ControlOdysseyRun'),
    legacyStudentColumns: colsResult.rows
      .filter((r) => r.table_name === 'StudentProfile')
      .map((r) => r.column_name),
    legacyLogColumns: colsResult.rows
      .filter((r) => r.table_name === 'SimulationLog')
      .map((r) => r.column_name),
  };
}

interface LegacyProfileSourceRow {
  userId: string;
  controlCredits: number | null;
  controlUnlocks: unknown;
  controlOdysseyProgress: unknown;
  controlControllerLevels: unknown;
  studentUpdatedAt: Date | null;
}

async function fetchLegacyProfileSources(client: PoolClient): Promise<LegacyProfileSourceRow[]> {
  const res = await client.query<LegacyProfileSourceRow>(`
    SELECT
      u.id AS "userId",
      COALESCE(sp."controlCredits", 0) AS "controlCredits",
      COALESCE(sp."controlUnlocks", '["P"]'::jsonb) AS "controlUnlocks",
      COALESCE(sp."controlOdysseyProgress", '{}'::jsonb) AS "controlOdysseyProgress",
      COALESCE(sp."controlControllerLevels", '{}'::jsonb) AS "controlControllerLevels",
      sp."updatedAt" AS "studentUpdatedAt"
    FROM "User" u
    LEFT JOIN "StudentProfile" sp ON sp."userId" = u.id
    WHERE sp.id IS NOT NULL
       OR EXISTS (
         SELECT 1 FROM "SimulationLog" sl
         WHERE sl."userId" = u.id AND sl."controlMode" = 'GAME'
       )
    ORDER BY u.id ASC
  `);
  return res.rows;
}

interface LegacyGameLogRow {
  id: string;
  userId: string;
  missionId: string | null;
  inputParams: unknown;
  metrics: unknown;
  trajectoryData: unknown;
  score: number | null;
  duration: number | null;
  odysseyRunId: string | null;
  odysseyCompletedAt: Date | null;
  odysseyCreditAppliedAt: Date | null;
  odysseyOfficialMetrics: unknown;
  odysseySubmissionId: string | null;
  odysseyLeaseToken: string | null;
  odysseyLeaseExpiresAt: Date | null;
  createdAt: Date;
}

function buildPreparedRun(
  log: LegacyGameLogRow,
  claimedRunIdsByUser: Map<string, Set<string>>,
  reservedColumnRunIdsByUser: Map<string, Set<string>>,
  profileLegacyLevelsByUser: Map<string, unknown>,
) {
  const inputParams = asRecord(log.inputParams);
  const metrics = asRecord(log.metrics);
  const rawColumnRunId = nonEmptyString(log.odysseyRunId);
  const rawInputRunId = nonEmptyString(inputParams.runId);

  let userSet = claimedRunIdsByUser.get(log.userId);
  if (!userSet) {
    userSet = new Set<string>();
    claimedRunIdsByUser.set(log.userId, userSet);
  }
  const reservedColumnSet = reservedColumnRunIdsByUser.get(log.userId);
  let odysseyRunId: string;
  let originalRunIdDisambiguatedFrom: string | null = null;
  if (rawColumnRunId) {
    // Official column odysseyRunId always retains its canonical identity unless duplicated in-column
    if (!userSet.has(rawColumnRunId)) {
      odysseyRunId = rawColumnRunId;
    } else {
      odysseyRunId = allocateUniqueSyntheticRunId(`${rawColumnRunId}:legacy:${log.id}`, userSet, reservedColumnSet);
      originalRunIdDisambiguatedFrom = rawColumnRunId;
    }
  } else if (rawInputRunId) {
    // JSON-only runId and any synthetic fallback must never preempt a formal column odysseyRunId
    if (!userSet.has(rawInputRunId) && !reservedColumnSet?.has(rawInputRunId)) {
      odysseyRunId = rawInputRunId;
    } else {
      odysseyRunId = allocateUniqueSyntheticRunId(`${rawInputRunId}:legacy:${log.id}`, userSet, reservedColumnSet);
      originalRunIdDisambiguatedFrom = rawInputRunId;
    }
  } else {
    odysseyRunId = allocateUniqueSyntheticRunId(`legacy:${log.id}`, userSet, reservedColumnSet);
  }
  userSet.add(odysseyRunId);

  const sourceRefId = sceneTraceSourceRefId(log.userId, odysseyRunId);
  const rawLevelId = nonEmptyString(inputParams.levelId) ?? nonEmptyString(log.missionId);
  const levelId = rawLevelId ?? 'level-1';
  const tier = isLevelTier(inputParams.tier) ? inputParams.tier : 'bronze';
  const score = Math.round(finiteNumber(log.score) ?? 0);
  const difficultyScale = finiteNumber(inputParams.difficultyScale) ?? 1;
  const inputTrace = isRecord(inputParams.inputTrace) ? inputParams.inputTrace : null;
  const seedVersion = inputTrace?.version === 2 || inputParams.seedVersion === 2 ? 2 : 1;
  const arenaAssigned = inputParams.arenaAssigned === true;
  const requestedArenaTaskId = nonEmptyString(inputParams.arenaTaskId);
  const expectedArenaTaskId =
    rawLevelId && KNOWN_LEVEL_IDS.has(rawLevelId)
      ? (getArenaTaskForOdysseyLevel(rawLevelId) ?? null)
      : null;
  const hasValidArenaPair = Boolean(
    requestedArenaTaskId && expectedArenaTaskId && requestedArenaTaskId === expectedArenaTaskId,
  );
  const arenaTaskId = requestedArenaTaskId;
  const publicationId = nonEmptyString(inputParams.publicationId);
  const arenaSubmissionId = nonEmptyString(log.odysseySubmissionId);

  // Only true pre-idempotency rows (no odysseyRunId AND no inputParams.runId) were legacy one-shot completed writes.
  // Rows with a runId (in column or inputParams) and null odysseyCompletedAt remain uncompleted until verified.
  const isLegacyOneShotWithoutRunId = rawColumnRunId === null && rawInputRunId === null;
  const isCompleted = log.odysseyCompletedAt !== null || isLegacyOneShotWithoutRunId;
  const completedAt = log.odysseyCompletedAt ?? (isLegacyOneShotWithoutRunId ? log.createdAt : null);
  const creditAppliedAt = log.odysseyCreditAppliedAt ?? (isLegacyOneShotWithoutRunId ? log.createdAt : null);

  const controllerSummary = extractControllerSummary(
    inputParams,
    rawLevelId,
    inputParams.tier,
    requestedArenaTaskId,
    profileLegacyLevelsByUser.get(log.userId),
  );
  const hasRecoverableLegacyAutoSnapshot = Boolean(
    !inputTrace
    && !arenaSubmissionId
    && hasValidArenaPair
    && isRecord(controllerSummary.legacyOfficialSnapshot),
  );
  const arenaBridgeStatus = resolveArenaBridgeStatus({
    arenaSubmissionId,
    metrics,
    arenaTaskId,
    isCompleted,
    hasInputTrace: inputTrace !== null,
    hasRecoverableLegacyAutoSnapshot,
  });
  const ghostSamples = extractGhostSamples(log.trajectoryData);
  const sampleCount =
    finitePositiveInt(inputTrace?.totalSteps) ??
    (Array.isArray(log.trajectoryData) ? log.trajectoryData.length : 0);
  const checksum = sha256Hex(inputTrace ?? inputParams);

  const summaryMetricsObj = { ...metrics };
  if (summaryMetricsObj.duration === undefined && typeof log.duration === 'number' && Number.isFinite(log.duration)) {
    summaryMetricsObj.duration = log.duration;
  }

  const runSummary = {
    score,
    levelId,
    tier,
    metrics: summaryMetricsObj,
    controllerSummary,
    arenaAssigned,
    arenaTaskId,
    legacySimulationLogId: log.id,
    ...(inputTrace === null ? { legacyHistoricalNoTrace: true } : {}),
    ...(originalRunIdDisambiguatedFrom ? { originalRunIdDisambiguatedFrom } : {}),
  };

  const traceSummaryMetrics = {
    metrics: summaryMetricsObj,
    inputTrace,
    ghostSamples,
  };

  return {
    log,
    odysseyRunId,
    sourceRefId,
    levelId,
    tier,
    score,
    difficultyScale,
    seedVersion,
    arenaAssigned,
    arenaTaskId,
    publicationId,
    arenaSubmissionId,
    arenaBridgeStatus,
    isCompleted,
    completedAt,
    creditAppliedAt,
    controllerSummary,
    officialMetrics: log.odysseyOfficialMetrics ?? null,
    leaseToken: isCompleted ? null : log.odysseyLeaseToken,
    leaseExpiresAt: isCompleted ? null : log.odysseyLeaseExpiresAt,
    checksum,
    sampleCount,
    runSummary,
    traceSummaryMetrics,
  };
}

async function runDryRunOrApply(client: PoolClient, mode: 'dry-run' | 'apply', schema: SchemaInspection) {
  if (schema.legacyStudentColumns.length === 0 && schema.legacyLogColumns.length === 0) {
    const remainingGameLogs = await client.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM "SimulationLog" WHERE "controlMode" = 'GAME'`,
    );
    const pendingGameLogs = Number(remainingGameLogs.rows[0]?.count ?? '0');
    if (pendingGameLogs > 0) {
      throw new Error(`Contract phase detected but ${pendingGameLogs} SimulationLog(GAME) rows still exist.`);
    }
    console.log(
      JSON.stringify(
        {
          mode,
          phase: 'contracted',
          pendingProfiles: 0,
          pendingRuns: 0,
          message: 'Schema already contracted and no legacy GAME logs remain.',
        },
        null,
        2,
      ),
    );
    return;
  }

  if (
    schema.legacyStudentColumns.length !== LEGACY_STUDENT_COLUMNS.length ||
    schema.legacyLogColumns.length !== LEGACY_LOG_COLUMNS.length
  ) {
    throw new Error(
      `Partial legacy schema state detected. StudentProfile cols=${schema.legacyStudentColumns.join(',')}, SimulationLog cols=${schema.legacyLogColumns.join(',')}`,
    );
  }

  const migratedAtIso = new Date().toISOString();

  const profileSources = await fetchLegacyProfileSources(client);
  const existingProfilesRes = await client.query<{
    userId: string;
    credits: number;
    unlockedStructures: unknown;
    tierProgress: unknown;
    migratedFromLegacyAt: Date | null;
  }>(`SELECT "userId", credits, "unlockedStructures", "tierProgress", "migratedFromLegacyAt" FROM "ControlOdysseyProfile"`);
  const existingProfiles = new Map(existingProfilesRes.rows.map((r) => [r.userId, r]));

  let profilesToCreate = 0;
  let profilesToMigrate = 0;
  let profilesToResync = 0;
  let profilesAlreadyMigrated = 0;
  let totalRefundedCredits = 0;
  let pidRefundCount = 0;

  const profileActions: Array<{
    action: 'insert' | 'update' | 'resync';
    userId: string;
    credits: number;
    unlockedStructures: LegacyControllerId[];
    tierProgress: Record<string, LevelTier>;
    legacyMigrationNotice: Record<string, unknown> | null;
  }> = [];

  for (const src of profileSources) {
    const existing = existingProfiles.get(src.userId);
    const unlockedStructures = normalizeLegacyUnlockedStructures(src.controlUnlocks);
    const tierProgress = normalizeLegacyTierProgress(src.controlOdysseyProgress);
    const { refundedCredits, breakdown } = computeLegacyUpgradeRefund(src.controlControllerLevels);
    const baseCredits = src.controlCredits ?? 0;
    const expectedCredits = baseCredits + refundedCredits;

    if (existing?.migratedFromLegacyAt) {
      const staleTimestamp = Boolean(
        src.studentUpdatedAt && src.studentUpdatedAt > existing.migratedFromLegacyAt,
      );
      const driftedCredits = existing.credits !== expectedCredits;
      const driftedUnlocks =
        JSON.stringify(normalizeLegacyUnlockedStructures(existing.unlockedStructures))
        !== JSON.stringify(unlockedStructures);
      const driftedProgress =
        JSON.stringify(canonicalize(normalizeLegacyTierProgress(existing.tierProgress)))
        !== JSON.stringify(canonicalize(tierProgress));

      if (!staleTimestamp && !driftedCredits && !driftedUnlocks && !driftedProgress) {
        profilesAlreadyMigrated += 1;
        continue;
      }

      profilesToResync += 1;
      totalRefundedCredits += refundedCredits;
      if ((breakdown.PID ?? 0) > 0) pidRefundCount += 1;
      profileActions.push({
        action: 'resync',
        userId: src.userId,
        credits: expectedCredits,
        unlockedStructures,
        tierProgress,
        legacyMigrationNotice:
          refundedCredits > 0
            ? {
                refundedCredits,
                breakdown,
                acknowledged: false,
                migratedAt: migratedAtIso,
              }
            : null,
      });
      continue;
    }

    totalRefundedCredits += refundedCredits;
    if ((breakdown.PID ?? 0) > 0) pidRefundCount += 1;

    const legacyMigrationNotice =
      refundedCredits > 0
        ? {
            refundedCredits,
            breakdown,
            acknowledged: false,
            migratedAt: migratedAtIso,
          }
        : null;

    if (!existing) {
      profilesToCreate += 1;
      profileActions.push({
        action: 'insert',
        userId: src.userId,
        credits: expectedCredits,
        unlockedStructures,
        tierProgress,
        legacyMigrationNotice,
      });
    } else {
      profilesToMigrate += 1;
      profileActions.push({
        action: 'update',
        userId: src.userId,
        credits: expectedCredits,
        unlockedStructures,
        tierProgress,
        legacyMigrationNotice,
      });
    }
  }

  const totalLogsRes = await client.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM "SimulationLog" WHERE "controlMode" = 'GAME'`,
  );
  const totalGameLogs = Number(totalLogsRes.rows[0]?.count ?? '0');

  const existingRunsRes = await client.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM "ControlOdysseyRun"`,
  );
  const existingRunCount = Number(existingRunsRes.rows[0]?.count ?? '0');

  if (mode === 'dry-run') {
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          phase: 'expand',
          profiles: {
            totalLegacySources: profileSources.length,
            toCreate: profilesToCreate,
            toMigrate: profilesToMigrate,
            toResync: profilesToResync,
            alreadyMigrated: profilesAlreadyMigrated,
            totalRefundedCredits,
            usersWithPidRefund: pidRefundCount,
          },
          runs: {
            totalGameLogs,
            existingControlOdysseyRuns: existingRunCount,
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  // Apply mode
  await client.query('BEGIN');
  try {
    for (const item of profileActions) {
      if (item.action === 'insert') {
        await client.query(
          `INSERT INTO "ControlOdysseyProfile" (
            "id", "userId", "credits", "unlockedStructures", "hardwareLevels",
            "tierProgress", "legacyMigrationNotice", "migratedFromLegacyAt",
            "createdAt", "updatedAt"
          ) VALUES (
            $1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb,
            GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $2), NOW())),
            NOW(),
            GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $2), NOW()))
          )
          ON CONFLICT ("userId") DO NOTHING`,
          [
            `cop_${randomUUID().replace(/-/g, '')}`,
            item.userId,
            item.credits,
            JSON.stringify(item.unlockedStructures),
            JSON.stringify(INITIAL_HARDWARE_LEVELS),
            JSON.stringify(item.tierProgress),
            item.legacyMigrationNotice ? JSON.stringify(item.legacyMigrationNotice) : null,
          ],
        );
      } else if (item.action === 'update') {
        await client.query(
          `UPDATE "ControlOdysseyProfile"
           SET "credits" = $2,
               "unlockedStructures" = $3::jsonb,
               "hardwareLevels" = $4::jsonb,
               "tierProgress" = $5::jsonb,
               "legacyMigrationNotice" = $6::jsonb,
               "migratedFromLegacyAt" = GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $1), NOW())),
               "updatedAt" = GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $1), NOW()))
           WHERE "userId" = $1 AND "migratedFromLegacyAt" IS NULL`,
          [
            item.userId,
            item.credits,
            JSON.stringify(item.unlockedStructures),
            JSON.stringify(INITIAL_HARDWARE_LEVELS),
            JSON.stringify(item.tierProgress),
            item.legacyMigrationNotice ? JSON.stringify(item.legacyMigrationNotice) : null,
          ],
        );
      } else {
        await client.query(
          `UPDATE "ControlOdysseyProfile"
           SET "credits" = $2,
               "unlockedStructures" = $3::jsonb,
               "hardwareLevels" = $4::jsonb,
               "tierProgress" = $5::jsonb,
               "legacyMigrationNotice" = $6::jsonb,
               "migratedFromLegacyAt" = GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $1), NOW())),
               "updatedAt" = GREATEST(NOW(), COALESCE((SELECT "updatedAt" FROM "StudentProfile" WHERE "userId" = $1), NOW()))
           WHERE "userId" = $1`,
          [
            item.userId,
            item.credits,
            JSON.stringify(item.unlockedStructures),
            JSON.stringify(INITIAL_HARDWARE_LEVELS),
            JSON.stringify(item.tierProgress),
            item.legacyMigrationNotice ? JSON.stringify(item.legacyMigrationNotice) : null,
          ],
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }

  // Pass 0: Pre-reserve every formal column odysseyRunId per user so JSON-only runIds cannot preempt them
  const reservedColumnRunIdsByUser = new Map<string, Set<string>>();
  const reservedRes = await client.query<{ userId: string; runId: string }>(`
    SELECT DISTINCT "userId", btrim("odysseyRunId") AS "runId"
    FROM "SimulationLog"
    WHERE "controlMode" = 'GAME'
      AND NULLIF(btrim("odysseyRunId"), '') IS NOT NULL
  `);
  for (const row of reservedRes.rows) {
    let set = reservedColumnRunIdsByUser.get(row.userId);
    if (!set) {
      set = new Set<string>();
      reservedColumnRunIdsByUser.set(row.userId, set);
    }
    set.add(row.runId);
  }

  // Batch migrate SimulationLog(controlMode = 'GAME')
  const profileLegacyLevelsByUser = new Map(
    profileSources.map((src) => [src.userId, src.controlControllerLevels]),
  );
  const claimedRunIdsByUser = new Map<string, Set<string>>();
  const batchSize = 500;
  let lastCreatedAt: Date | null = null;
  let lastId = '';
  let processedLogs = 0;

  while (true) {
    const batchRes = lastCreatedAt
      ? await client.query<LegacyGameLogRow>(
          `SELECT id, "userId", "missionId", "inputParams", metrics, "trajectoryData",
                  score, duration, "odysseyRunId", "odysseyCompletedAt", "odysseyCreditAppliedAt",
                  "odysseyOfficialMetrics", "odysseySubmissionId", "odysseyLeaseToken",
                  "odysseyLeaseExpiresAt", "createdAt"
           FROM "SimulationLog"
           WHERE "controlMode" = 'GAME'
             AND ("createdAt" > $1 OR ("createdAt" = $1 AND id > $2))
           ORDER BY "createdAt" ASC, id ASC
           LIMIT $3`,
          [lastCreatedAt, lastId, batchSize],
        )
      : await client.query<LegacyGameLogRow>(
          `SELECT id, "userId", "missionId", "inputParams", metrics, "trajectoryData",
                  score, duration, "odysseyRunId", "odysseyCompletedAt", "odysseyCreditAppliedAt",
                  "odysseyOfficialMetrics", "odysseySubmissionId", "odysseyLeaseToken",
                  "odysseyLeaseExpiresAt", "createdAt"
           FROM "SimulationLog"
           WHERE "controlMode" = 'GAME'
           ORDER BY "createdAt" ASC, id ASC
           LIMIT $1`,
          [batchSize],
        );

    if (batchRes.rows.length === 0) break;

    const preparedBatch = batchRes.rows.map((row) =>
      buildPreparedRun(row, claimedRunIdsByUser, reservedColumnRunIdsByUser, profileLegacyLevelsByUser),
    );
    const lastRow = batchRes.rows[batchRes.rows.length - 1];
    lastCreatedAt = lastRow.createdAt;
    lastId = lastRow.id;

    await client.query('BEGIN');
    try {
      // 1. Upsert SimulationRun batch
      const simRunValues: unknown[] = [];
      const simRunPlaceholders: string[] = [];
      preparedBatch.forEach((item, idx) => {
        const base = idx * 14;
        simRunPlaceholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}::jsonb, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14})`,
        );
        simRunValues.push(
          `sr_${randomUUID().replace(/-/g, '')}`,
          item.log.userId,
          'control-odyssey-v1',
          'control-odyssey',
          'control-odyssey',
          item.sourceRefId,
          item.isCompleted ? 'completed' : 'running',
          JSON.stringify(item.runSummary),
          'control-odyssey/v2',
          'control-engine-wasm/v2',
          item.levelId,
          item.log.createdAt,
          item.completedAt,
          item.log.createdAt,
        );
      });

      const upsertedSimRuns = await client.query<{ id: string; sourceRefId: string }>(
        `INSERT INTO "SimulationRun" (
          "id", "ownerUserId", "resourceId", "runKind", "sourceDomain", "sourceRefId",
          "status", "summary", "protocolVersion", "runtimeVersion", "modelVersion",
          "startedAt", "completedAt", "updatedAt"
        ) VALUES ${simRunPlaceholders.join(', ')}
        ON CONFLICT ("sourceDomain", "sourceRefId") DO UPDATE SET
          "status" = EXCLUDED."status",
          "summary" = EXCLUDED."summary",
          "completedAt" = COALESCE("SimulationRun"."completedAt", EXCLUDED."completedAt"),
          "updatedAt" = EXCLUDED."updatedAt"
        RETURNING "id", "sourceRefId"`,
        simRunValues,
      );

      const simRunIdByRef = new Map(upsertedSimRuns.rows.map((r) => [r.sourceRefId, r.id]));

      // 2. Upsert SimulationTrace batch
      const traceValues: unknown[] = [];
      const tracePlaceholders: string[] = [];
      preparedBatch.forEach((item, idx) => {
        const simRunId = simRunIdByRef.get(item.sourceRefId);
        if (!simRunId) throw new Error(`Missing SimulationRun id for ${item.sourceRefId}`);
        const base = idx * 12;
        tracePlaceholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}::jsonb, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12})`,
        );
        traceValues.push(
          `st_${randomUUID().replace(/-/g, '')}`,
          simRunId,
          0,
          'control-odyssey/v2',
          'control-engine-wasm/v2',
          item.levelId,
          item.checksum,
          JSON.stringify(item.traceSummaryMetrics),
          item.sampleCount,
          60,
          null,
          item.log.createdAt,
        );
      });

      await client.query(
        `INSERT INTO "SimulationTrace" (
          "id", "runId", "chunkIndex", "protocolVersion", "runtimeVersion", "modelVersion",
          "checksum", "summaryMetrics", "sampleCount", "sampleCadence", "sampleStorageUri", "createdAt"
        ) VALUES ${tracePlaceholders.join(', ')}
        ON CONFLICT ("runId", "chunkIndex") DO UPDATE SET
          "protocolVersion" = EXCLUDED."protocolVersion",
          "runtimeVersion" = EXCLUDED."runtimeVersion",
          "modelVersion" = EXCLUDED."modelVersion",
          "checksum" = EXCLUDED."checksum",
          "summaryMetrics" = EXCLUDED."summaryMetrics",
          "sampleCount" = EXCLUDED."sampleCount",
          "sampleCadence" = EXCLUDED."sampleCadence",
          "sampleStorageUri" = EXCLUDED."sampleStorageUri"`,
        traceValues,
      );

      // 3. Upsert ControlOdysseyRun batch
      const odysseyValues: unknown[] = [];
      const odysseyPlaceholders: string[] = [];
      preparedBatch.forEach((item, idx) => {
        const simRunId = simRunIdByRef.get(item.sourceRefId);
        if (!simRunId) throw new Error(`Missing SimulationRun id for ${item.sourceRefId}`);
        const base = idx * 21;
        odysseyPlaceholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14}, $${base + 15}, $${base + 16}, $${base + 17}, $${base + 18}, $${base + 19}::jsonb, $${base + 20}::jsonb, $${base + 21}, $${base + 21})`,
        );
        odysseyValues.push(
          `cor_${randomUUID().replace(/-/g, '')}`,
          simRunId,
          item.log.userId,
          item.odysseyRunId,
          item.levelId,
          item.tier,
          item.score,
          item.difficultyScale,
          item.seedVersion,
          item.arenaAssigned,
          item.arenaTaskId,
          item.publicationId,
          item.arenaSubmissionId,
          item.arenaBridgeStatus,
          item.completedAt,
          item.creditAppliedAt,
          item.leaseToken,
          item.leaseExpiresAt,
          JSON.stringify(item.controllerSummary),
          item.officialMetrics ? JSON.stringify(item.officialMetrics) : null,
          item.log.createdAt,
        );
      });

      await client.query(
        `INSERT INTO "ControlOdysseyRun" (
          "id", "simulationRunId", "userId", "odysseyRunId", "levelId", "tier",
          "score", "difficultyScale", "seedVersion", "arenaAssigned", "arenaTaskId",
          "publicationId", "arenaSubmissionId", "arenaBridgeStatus", "completedAt",
          "creditAppliedAt", "leaseToken", "leaseExpiresAt", "controllerSummary",
          "officialMetrics", "createdAt", "updatedAt"
        ) VALUES ${odysseyPlaceholders.join(', ')}
        ON CONFLICT ("userId", "odysseyRunId") DO UPDATE SET
          "simulationRunId" = EXCLUDED."simulationRunId",
          "levelId" = EXCLUDED."levelId",
          "tier" = EXCLUDED."tier",
          "score" = EXCLUDED."score",
          "difficultyScale" = EXCLUDED."difficultyScale",
          "seedVersion" = EXCLUDED."seedVersion",
          "arenaAssigned" = EXCLUDED."arenaAssigned",
          "arenaTaskId" = EXCLUDED."arenaTaskId",
          "publicationId" = EXCLUDED."publicationId",
          "arenaSubmissionId" = COALESCE("ControlOdysseyRun"."arenaSubmissionId", EXCLUDED."arenaSubmissionId"),
          "arenaBridgeStatus" = EXCLUDED."arenaBridgeStatus",
          "completedAt" = COALESCE("ControlOdysseyRun"."completedAt", EXCLUDED."completedAt"),
          "creditAppliedAt" = COALESCE("ControlOdysseyRun"."creditAppliedAt", EXCLUDED."creditAppliedAt"),
          "controllerSummary" = EXCLUDED."controllerSummary",
          "officialMetrics" = COALESCE("ControlOdysseyRun"."officialMetrics", EXCLUDED."officialMetrics"),
          "updatedAt" = EXCLUDED."updatedAt"`,
        odysseyValues,
      );

      await client.query('COMMIT');
      processedLogs += batchRes.rows.length;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: 'apply',
        phase: 'expand',
        profiles: {
          created: profilesToCreate,
          migrated: profilesToMigrate,
          resynced: profilesToResync,
          alreadyMigrated: profilesAlreadyMigrated,
          totalRefundedCredits,
          usersWithPidRefund: pidRefundCount,
        },
        runs: {
          processedGameLogs: processedLogs,
        },
      },
      null,
      2,
    ),
  );
}

async function computeCurrentBestScoresDigest(client: PoolClient): Promise<string> {
  const res = await client.query<{ userId: string; levelId: string; tier: string; bestScore: number }>(`
    SELECT "userId", "levelId", tier, MAX(score)::int AS "bestScore"
    FROM "ControlOdysseyRun"
    GROUP BY "userId", "levelId", tier
    ORDER BY "userId" ASC, "levelId" ASC, tier ASC
  `);
  return sha256Hex(res.rows);
}

async function runVerify(client: PoolClient, schema: SchemaInspection, options: CliOptions) {
  const isExpandPhase =
    schema.legacyStudentColumns.length === LEGACY_STUDENT_COLUMNS.length &&
    schema.legacyLogColumns.length === LEGACY_LOG_COLUMNS.length;
  const isContractPhase =
    schema.legacyStudentColumns.length === 0 &&
    schema.legacyLogColumns.length === 0;

  if (!isExpandPhase && !isContractPhase) {
    throw new Error(
      `Unexpected partial legacy schema state during verify. Student cols=${schema.legacyStudentColumns.join(',')}, Log cols=${schema.legacyLogColumns.join(',')}`,
    );
  }

  // Common structural checks
  const orphanStatsRes = await client.query<{
    orphanOdysseyRuns: string;
    orphanSimRuns: string;
    missingTraces: string;
  }>(`
    SELECT
      (SELECT count(*)::text FROM "ControlOdysseyRun" cor
       LEFT JOIN "SimulationRun" sr ON sr.id = cor."simulationRunId"
       LEFT JOIN "User" u ON u.id = cor."userId"
       WHERE sr.id IS NULL OR u.id IS NULL) AS "orphanOdysseyRuns",
      (SELECT count(*)::text FROM "SimulationRun" sr
       LEFT JOIN "ControlOdysseyRun" cor ON cor."simulationRunId" = sr.id
       WHERE sr."sourceDomain" = 'control-odyssey' AND cor.id IS NULL) AS "orphanSimRuns",
      (SELECT count(*)::text FROM "SimulationRun" sr
       LEFT JOIN "SimulationTrace" st ON st."runId" = sr.id AND st."chunkIndex" = 0
       WHERE sr."sourceDomain" = 'control-odyssey' AND st.id IS NULL) AS "missingTraces"
  `);

  const orphanOdysseyRuns = Number(orphanStatsRes.rows[0].orphanOdysseyRuns);
  const orphanSimRuns = Number(orphanStatsRes.rows[0].orphanSimRuns);
  const missingTraces = Number(orphanStatsRes.rows[0].missingTraces);

  if (isExpandPhase) {
    const profileSources = await fetchLegacyProfileSources(client);
    const newProfilesRes = await client.query<{
      userId: string;
      credits: number;
      unlockedStructures: unknown;
      hardwareLevels: unknown;
      tierProgress: unknown;
      legacyMigrationNotice: unknown;
      migratedFromLegacyAt: Date | null;
    }>(`
      SELECT "userId", credits, "unlockedStructures", "hardwareLevels", "tierProgress",
             "legacyMigrationNotice", "migratedFromLegacyAt"
      FROM "ControlOdysseyProfile"
    `);
    const newProfilesByUser = new Map(newProfilesRes.rows.map((r) => [r.userId, r]));

    let missingProfiles = 0;
    let staleMigratedProfiles = 0;
    let creditConservationErrors = 0;
    let noticeMismatches = 0;
    let tierProgressMismatches = 0;
    let unlockMismatches = 0;
    let hardwareMismatches = 0;

    for (const src of profileSources) {
      const target = newProfilesByUser.get(src.userId);
      if (!target) {
        missingProfiles += 1;
        continue;
      }

      if (
        !target.migratedFromLegacyAt
        || (src.studentUpdatedAt && src.studentUpdatedAt > target.migratedFromLegacyAt)
      ) {
        staleMigratedProfiles += 1;
      }

      const { refundedCredits } = computeLegacyUpgradeRefund(src.controlControllerLevels);
      const expectedCredits = (src.controlCredits ?? 0) + refundedCredits;
      if (target.credits !== expectedCredits) {
        creditConservationErrors += 1;
      }

      const notice = asRecord(target.legacyMigrationNotice);
      const recordedRefund = finiteNumber(notice.refundedCredits) ?? 0;
      if (recordedRefund !== refundedCredits) {
        noticeMismatches += 1;
      }

      const expectedProgress = normalizeLegacyTierProgress(src.controlOdysseyProgress);
      const actualProgress = normalizeLegacyTierProgress(target.tierProgress);
      if (JSON.stringify(canonicalize(expectedProgress)) !== JSON.stringify(canonicalize(actualProgress))) {
        tierProgressMismatches += 1;
      }

      const expectedUnlocks = normalizeLegacyUnlockedStructures(src.controlUnlocks);
      const actualUnlocks = normalizeLegacyUnlockedStructures(target.unlockedStructures);
      if (JSON.stringify(expectedUnlocks) !== JSON.stringify(actualUnlocks)) {
        unlockMismatches += 1;
      }

      const hw = asRecord(target.hardwareLevels);
      if (hw.actuator !== 1 || hw.sensor !== 1 || hw.avionics !== 1) {
        hardwareMismatches += 1;
      }
    }

    const logCountRes = await client.query<{
      gameLogCount: string;
      odysseyRunCount: string;
    }>(`
      SELECT
        (SELECT count(*)::text FROM "SimulationLog" WHERE "controlMode" = 'GAME') AS "gameLogCount",
        (SELECT count(*)::text FROM "ControlOdysseyRun") AS "odysseyRunCount"
    `);
    const gameLogCount = Number(logCountRes.rows[0].gameLogCount);
    const odysseyRunCount = Number(logCountRes.rows[0].odysseyRunCount);

    const runParityRes = await client.query<{
      missingRuns: string;
      officialRunIdMismatches: string;
      scoreMismatches: string;
      completionMismatches: string;
      arenaAssignedMismatches: string;
      arenaSubmissionMismatches: string;
      traceContentMismatches: string;
    }>(`
      SELECT
        count(*) FILTER (WHERE cor.id IS NULL)::text AS "missingRuns",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND NULLIF(btrim(sl."odysseyRunId"), '') IS NOT NULL
            AND cor."odysseyRunId" IS DISTINCT FROM btrim(sl."odysseyRunId")
        )::text AS "officialRunIdMismatches",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND cor.score IS DISTINCT FROM ROUND(COALESCE(sl.score, 0))::int
        )::text AS "scoreMismatches",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND (cor."completedAt" IS NOT NULL) IS DISTINCT FROM (
              sl."odysseyCompletedAt" IS NOT NULL
              OR (
                NULLIF(btrim(sl."odysseyRunId"), '') IS NULL
                AND NULLIF(btrim(sl."inputParams"->>'runId'), '') IS NULL
              )
            )
        )::text AS "completionMismatches",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND cor."arenaAssigned" IS DISTINCT FROM COALESCE((sl."inputParams"->>'arenaAssigned') = 'true', false)
        )::text AS "arenaAssignedMismatches",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND cor."arenaSubmissionId" IS DISTINCT FROM NULLIF(btrim(sl."odysseySubmissionId"), '')
        )::text AS "arenaSubmissionMismatches",
        count(*) FILTER (
          WHERE cor.id IS NOT NULL
            AND NOT (
              st.id IS NOT NULL
              AND CASE
                WHEN jsonb_typeof(sl."inputParams"->'inputTrace') = 'object'
                  THEN (st."summaryMetrics"->'inputTrace') = (sl."inputParams"->'inputTrace')
                ELSE (st."summaryMetrics"->'inputTrace') IS NULL
                  OR (st."summaryMetrics"->'inputTrace') = 'null'::jsonb
              END
            )
        )::text AS "traceContentMismatches"
      FROM "SimulationLog" sl
      LEFT JOIN "SimulationRun" sr
        ON sr."sourceDomain" = 'control-odyssey'
       AND sr."summary"->>'legacySimulationLogId' = sl.id
      LEFT JOIN "ControlOdysseyRun" cor
        ON cor."simulationRunId" = sr.id
       AND cor."userId" = sl."userId"
      LEFT JOIN "SimulationTrace" st
        ON st."runId" = sr.id
       AND st."chunkIndex" = 0
      WHERE sl."controlMode" = 'GAME'
    `);
    const missingRuns = Number(runParityRes.rows[0].missingRuns);
    const officialRunIdMismatches = Number(runParityRes.rows[0].officialRunIdMismatches);
    const scoreMismatches = Number(runParityRes.rows[0].scoreMismatches);
    const completionMismatches = Number(runParityRes.rows[0].completionMismatches);
    const arenaAssignedMismatches = Number(runParityRes.rows[0].arenaAssignedMismatches);
    const arenaSubmissionMismatches = Number(runParityRes.rows[0].arenaSubmissionMismatches);
    const traceContentMismatches = Number(runParityRes.rows[0].traceContentMismatches);
    const runCountMismatch = Math.abs(odysseyRunCount - gameLogCount);

    const bestScoreDiffRes = await client.query<{ mismatches: string }>(`
      WITH legacy_best AS (
        SELECT
          "userId",
          COALESCE(NULLIF(btrim("inputParams"->>'levelId'), ''), NULLIF(btrim("missionId"), ''), 'level-1') AS "levelId",
          CASE
            WHEN ("inputParams"->>'tier') IN ('bronze', 'silver', 'gold') THEN "inputParams"->>'tier'
            ELSE 'bronze'
          END AS tier,
          MAX(ROUND(COALESCE(score, 0)))::int AS best_score
        FROM "SimulationLog"
        WHERE "controlMode" = 'GAME'
        GROUP BY 1, 2, 3
      ),
      new_best AS (
        SELECT
          "userId",
          "levelId",
          tier,
          MAX(score)::int AS best_score
        FROM "ControlOdysseyRun"
        GROUP BY 1, 2, 3
      )
      SELECT count(*)::text AS mismatches
      FROM legacy_best l
      FULL OUTER JOIN new_best n
        ON l."userId" = n."userId" AND l."levelId" = n."levelId" AND l.tier = n.tier
      WHERE l.best_score IS DISTINCT FROM n.best_score
    `);
    const bestScoreMismatches = Number(bestScoreDiffRes.rows[0].mismatches);

    const baselineStatsRes = await client.query<{
      migratedProfiles: string;
      totalCredits: string;
      completedRuns: string;
      arenaSubmissionCount: string;
      traceCount: string;
    }>(`
      SELECT
        (SELECT count(*)::text FROM "ControlOdysseyProfile" WHERE "migratedFromLegacyAt" IS NOT NULL) AS "migratedProfiles",
        (SELECT COALESCE(SUM(credits), 0)::text FROM "ControlOdysseyProfile") AS "totalCredits",
        (SELECT count(*)::text FROM "ControlOdysseyRun" WHERE "completedAt" IS NOT NULL) AS "completedRuns",
        (SELECT count(*)::text FROM "ControlOdysseyRun" WHERE "arenaSubmissionId" IS NOT NULL) AS "arenaSubmissionCount",
        (SELECT count(*)::text FROM "SimulationTrace" st
         JOIN "SimulationRun" sr ON sr.id = st."runId"
         WHERE sr."sourceDomain" = 'control-odyssey' AND st."chunkIndex" = 0) AS "traceCount"
    `);
    const baselineRow = baselineStatsRes.rows[0];
    const bestScoresDigest = await computeCurrentBestScoresDigest(client);

    const errors = {
      missingProfiles,
      staleMigratedProfiles,
      creditConservationErrors,
      noticeMismatches,
      tierProgressMismatches,
      unlockMismatches,
      hardwareMismatches,
      runCountMismatch,
      missingRuns,
      officialRunIdMismatches,
      scoreMismatches,
      completionMismatches,
      bestScoreMismatches,
      arenaAssignedMismatches,
      arenaSubmissionMismatches,
      traceContentMismatches,
      orphanOdysseyRuns,
      orphanSimRuns,
      missingTraces,
    };

    const totalErrors = Object.values(errors).reduce((sum, n) => sum + n, 0);
    if (totalErrors === 0 && options.baselineOutPath) {
      const baseline: ConvergenceBaseline = {
        schemaVersion: 1,
        capturedAt: new Date().toISOString(),
        expectedProfiles: profileSources.length,
        migratedProfiles: Number(baselineRow.migratedProfiles),
        totalExpectedCredits: Number(baselineRow.totalCredits),
        totalGameLogs: gameLogCount,
        completedRuns: Number(baselineRow.completedRuns),
        arenaSubmissionCount: Number(baselineRow.arenaSubmissionCount),
        traceCount: Number(baselineRow.traceCount),
        bestScoresDigest,
      };
      mkdirSync(path.dirname(path.resolve(options.baselineOutPath)), { recursive: true });
      writeFileSync(options.baselineOutPath, `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');
    }

    console.log(
      JSON.stringify(
        {
          mode: 'verify',
          phase: 'expand',
          status: totalErrors === 0 ? 'passed' : 'failed',
          counts: {
            expectedProfiles: profileSources.length,
            actualProfiles: newProfilesRes.rows.length,
            gameLogs: gameLogCount,
            controlOdysseyRuns: odysseyRunCount,
            completedRuns: Number(baselineRow.completedRuns),
            totalCredits: Number(baselineRow.totalCredits),
          },
          ...(options.baselineOutPath && totalErrors === 0 ? { baselineOut: options.baselineOutPath } : {}),
          errors,
        },
        null,
        2,
      ),
    );
    if (totalErrors > 0) process.exitCode = 1;
    return;
  }

  // Contract phase verification
  const contractRes = await client.query<{
    remainingLegacyGameLogs: string;
    totalProfiles: string;
    migratedProfiles: string;
    totalCredits: string;
    invalidProfiles: string;
    totalRuns: string;
    completedRuns: string;
    arenaSubmissionCount: string;
    traceCount: string;
    invalidRuns: string;
  }>(`
    SELECT
      (SELECT count(*)::text FROM "SimulationLog" WHERE "controlMode" = 'GAME') AS "remainingLegacyGameLogs",
      (SELECT count(*)::text FROM "ControlOdysseyProfile") AS "totalProfiles",
      (SELECT count(*)::text FROM "ControlOdysseyProfile" WHERE "migratedFromLegacyAt" IS NOT NULL) AS "migratedProfiles",
      (SELECT COALESCE(SUM(credits), 0)::text FROM "ControlOdysseyProfile") AS "totalCredits",
      (SELECT count(*)::text FROM "ControlOdysseyProfile"
       WHERE credits < 0
          OR jsonb_typeof("unlockedStructures") <> 'array'
          OR NOT ("unlockedStructures" @> '["P"]'::jsonb)
          OR jsonb_typeof("hardwareLevels") <> 'object'
          OR NOT ("hardwareLevels" ?& array['actuator','sensor','avionics'])
          OR COALESCE(("hardwareLevels"->>'actuator')::int, 0) NOT BETWEEN 1 AND 5
          OR COALESCE(("hardwareLevels"->>'sensor')::int, 0) NOT BETWEEN 1 AND 5
          OR COALESCE(("hardwareLevels"->>'avionics')::int, 0) NOT BETWEEN 1 AND 5
          OR jsonb_typeof("tierProgress") <> 'object') AS "invalidProfiles",
      (SELECT count(*)::text FROM "ControlOdysseyRun") AS "totalRuns",
      (SELECT count(*)::text FROM "ControlOdysseyRun" WHERE "completedAt" IS NOT NULL) AS "completedRuns",
      (SELECT count(*)::text FROM "ControlOdysseyRun" WHERE "arenaSubmissionId" IS NOT NULL) AS "arenaSubmissionCount",
      (SELECT count(*)::text FROM "SimulationTrace" st
       JOIN "SimulationRun" sr ON sr.id = st."runId"
       WHERE sr."sourceDomain" = 'control-odyssey' AND st."chunkIndex" = 0) AS "traceCount",
      (SELECT count(*)::text FROM "ControlOdysseyRun" cor
       JOIN "SimulationRun" sr ON sr.id = cor."simulationRunId"
       WHERE sr."sourceDomain" <> 'control-odyssey'
          OR sr."runKind" <> 'control-odyssey'
          OR (cor."completedAt" IS NOT NULL AND sr.status <> 'completed')
          OR NOT (cor."arenaBridgeStatus" = ANY($1::text[]))
          OR (cor."arenaAssigned" = true AND (cor."arenaTaskId" IS NULL OR btrim(cor."arenaTaskId") = ''))) AS "invalidRuns"
  `, [[...VALID_BRIDGE_STATUSES]]);

  const row = contractRes.rows[0];
  const totalProfiles = Number(row.totalProfiles);
  const migratedProfiles = Number(row.migratedProfiles);
  const totalCredits = Number(row.totalCredits);
  const totalRuns = Number(row.totalRuns);
  const completedRuns = Number(row.completedRuns);
  const arenaSubmissionCount = Number(row.arenaSubmissionCount);
  const traceCount = Number(row.traceCount);

  let baselineMissingOrEmptyError = 0;
  let baselineProfileCountMismatch = 0;
  let baselineRunCountMismatch = 0;
  let baselineCompletedRunMismatch = 0;
  let baselineCreditMismatch = 0;
  let baselineArenaSubmissionMismatch = 0;
  let baselineTraceCountMismatch = 0;
  let baselineBestScoreDigestMismatch = 0;

  if (options.baselinePath) {
    const rawBaseline = JSON.parse(readFileSync(options.baselinePath, 'utf8')) as unknown;
    const baselineObj = asRecord(rawBaseline);
    const expectedProfiles = nonNegativeSafeInt(baselineObj.expectedProfiles);
    const expectedMigratedProfiles = nonNegativeSafeInt(baselineObj.migratedProfiles);
    const expectedCredits = nonNegativeSafeInt(baselineObj.totalExpectedCredits);
    const expectedGameLogs = nonNegativeSafeInt(baselineObj.totalGameLogs);
    const expectedCompletedRuns = nonNegativeSafeInt(baselineObj.completedRuns);
    const expectedArenaSubs = nonNegativeSafeInt(baselineObj.arenaSubmissionCount);
    const expectedTraces = nonNegativeSafeInt(baselineObj.traceCount);
    const expectedDigest = nonEmptyString(baselineObj.bestScoresDigest);

    if (
      baselineObj.schemaVersion !== 1
      || expectedProfiles === null
      || expectedMigratedProfiles === null
      || expectedCredits === null
      || expectedGameLogs === null
      || expectedCompletedRuns === null
      || expectedArenaSubs === null
      || expectedTraces === null
      || !expectedDigest
    ) {
      baselineMissingOrEmptyError = 1;
    } else {
      const actualDigest = await computeCurrentBestScoresDigest(client);
      if (totalProfiles !== expectedProfiles || migratedProfiles !== expectedMigratedProfiles) {
        baselineProfileCountMismatch = 1;
      }
      if (totalRuns !== expectedGameLogs) {
        baselineRunCountMismatch = 1;
      }
      if (completedRuns !== expectedCompletedRuns) {
        baselineCompletedRunMismatch = 1;
      }
      if (totalCredits !== expectedCredits) {
        baselineCreditMismatch = 1;
      }
      if (arenaSubmissionCount !== expectedArenaSubs) {
        baselineArenaSubmissionMismatch = 1;
      }
      if (traceCount !== expectedTraces) {
        baselineTraceCountMismatch = 1;
      }
      if (actualDigest !== expectedDigest) {
        baselineBestScoreDigestMismatch = 1;
      }
    }
  } else if (!(totalProfiles === 0 && totalRuns === 0 && options.allowEmpty)) {
    // Contract verification requires an explicit pre-Contract baseline unless explicitly verifying an empty DB
    baselineMissingOrEmptyError = 1;
  }

  const errors = {
    remainingLegacyGameLogs: Number(row.remainingLegacyGameLogs),
    remainingLegacyColumns: schema.legacyStudentColumns.length + schema.legacyLogColumns.length,
    invalidProfiles: Number(row.invalidProfiles),
    invalidRuns: Number(row.invalidRuns),
    orphanOdysseyRuns,
    orphanSimRuns,
    missingTraces,
    baselineMissingOrEmptyError,
    baselineProfileCountMismatch,
    baselineRunCountMismatch,
    baselineCompletedRunMismatch,
    baselineCreditMismatch,
    baselineArenaSubmissionMismatch,
    baselineTraceCountMismatch,
    baselineBestScoreDigestMismatch,
  };
  const totalErrors = Object.values(errors).reduce((sum, n) => sum + n, 0);

  console.log(
    JSON.stringify(
      {
        mode: 'verify',
        phase: 'contract',
        status: totalErrors === 0 ? 'passed' : 'failed',
        counts: {
          totalProfiles,
          migratedProfiles,
          totalCredits,
          totalRuns,
          completedRuns,
          arenaSubmissionCount,
          traceCount,
        },
        errors,
      },
      null,
      2,
    ),
  );
  if (totalErrors > 0) process.exitCode = 1;
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  const { connectionString, schema: targetSchema } = assertDatabaseUrlAllowed(
    options.databaseUrl,
    options.allowNonLocal,
  );
  const pool = new Pool({ connectionString, max: 4 });

  try {
    const client = await pool.connect();
    try {
      if (targetSchema && /^[A-Za-z_][A-Za-z0-9_]*$/.test(targetSchema)) {
        await client.query(`SET search_path TO "${targetSchema}"`);
      }
      const schemaInfo = await inspectSchema(client);
      if (!schemaInfo.hasControlOdysseyProfile || !schemaInfo.hasControlOdysseyRun) {
        throw new Error(
          'Target tables ControlOdysseyProfile and/or ControlOdysseyRun do not exist. Apply Migration A (Expand) first.',
        );
      }

      if (options.mode === 'verify') {
        await runVerify(client, schemaInfo, options);
      } else {
        await runDryRunOrApply(client, options.mode, schemaInfo);
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('[backfill-control-odyssey-convergence] Failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
