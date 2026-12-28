import { sceneTraceSourceRefId } from '@/lib/data-governance/simulation-scene-run-persistence';
import {
  PRACTICE_DISPLAY_BOUNDARY,
  PREVIEW_DISPLAY_BOUNDARY,
} from '@/lib/practice-lab-run-contract/types';
import { getAllRegisteredResourceMetadata } from '@/lib/resource-registry-metadata';

/**
 * 普通个人中心仿真证据投影（Issue #1991）。
 *
 * canonical 来源与 AI 实验档案（#1912）同一白名单口径：仅
 * `scene_simulation` + `simulation_scene` + `completed` 以及
 * `control-odyssey` + `control-odyssey` + `completed`（普通完成运行，非 Arena 指派）
 * 的学生自有运行；arena_preview / agent_experiment 等由竞技场画像与 AI 工坊专门视图消费，
 * 不在个人中心重复统计。旧 `SimulationLog`（PID/伦理沙盘等非奥德赛历史日志）做兼容回读。
 */

export type ProfileSimulationEvidenceState = 'available' | 'empty' | 'unavailable';

export interface ProfileSimulationEvidenceItem {
  id: string;
  sourceKind: 'canonical-run' | 'legacy-log';
  sourceRefId: string | null;
  title: string;
  sourceLabel: string;
  resultAuthority: 'preview' | 'official';
  /** 单条记录的真实分数，量纲由 scoreScale 标记；跨记录平均仅用质量量纲。 */
  score: number | null;
  /** canonical 质量分与历史百分制日志是 0-100；奥德赛 GAME 积分是万级游戏分。 */
  scoreScale: 'quality-percent' | 'game-points';
  durationSeconds: number | null;
  parameters: Record<string, number>;
  occurredAt: string;
  href: string | null;
}

export interface ProfileSimulationEvidenceProjection {
  state: ProfileSimulationEvidenceState;
  /** 去重后的可展示训练总数；读取失败时为 null，不伪造 0。 */
  total: number | null;
  /** 有时长记录贡献的秒数总和；无任何记录携带时长时为 null。 */
  totalDurationSeconds: number | null;
  /** 有得分记录的均分；无任何记录携带得分时为 null。 */
  averageScore: number | null;
  /** 最近活动（时间倒序，最多 RECENT_LIMIT 条）。 */
  items: ProfileSimulationEvidenceItem[];
}

export const PROFILE_SIMULATION_RECENT_LIMIT = 20;

export const PROFILE_SIMULATION_RUN_WHERE = {
  ownerUserId: '',
  status: 'completed',
  OR: [
    { runKind: 'scene_simulation', sourceDomain: 'simulation_scene' },
    { runKind: 'control-odyssey', sourceDomain: 'control-odyssey' },
  ],
} as const;

interface ProfileSimulationEvidenceDb {
  simulationRun: {
    findMany: (args?: any) => Promise<CanonicalRunRow[]>;
  };
  simulationLog: {
    findMany: (args?: any) => Promise<LegacyLogRow[]>;
  };
}

interface CanonicalOdysseyRunDetail {
  levelId: string;
  tier: string;
  score: number;
  arenaAssigned: boolean;
  completedAt: Date | null;
  controllerSummary: unknown;
}

interface CanonicalRunRow {
  id: string;
  ownerUserId: string | null;
  runKind: string;
  sourceDomain: string;
  sourceRefId: string;
  resourceId: string | null;
  status: string;
  summary: unknown;
  completedAt: Date | null;
  createdAt: Date;
  controlOdysseyRun?: CanonicalOdysseyRunDetail | null;
}

interface LegacyLogRow {
  id: string;
  userId: string;
  controlMode: string;
  inputParams: unknown;
  score: number | null;
  duration: number | null;
  isEthicalViolation: boolean;
  createdAt: Date;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/** 非官方展示边界值域：与运行合同真源绑定，preview（arena 预览）或
 * practice（场景/工作台练习）均可进入个人学习记录，official 一律排除。 */
const NON_OFFICIAL_DISPLAY_VISIBILITIES = new Set<string>([
  PREVIEW_DISPLAY_BOUNDARY.evaluationVisibility,
  PRACTICE_DISPLAY_BOUNDARY.evaluationVisibility,
]);

/** canonical summary 的展示资格：scene_simulation 需完整 metrics + 非官方显示边界；
 * control-odyssey 需为普通完成运行（非 arenaAssigned 且已结束）。 */
function canonicalRunDisplayable(row: CanonicalRunRow): boolean {
  if (row.status !== 'completed') return false;
  if (row.runKind === 'scene_simulation' && row.sourceDomain === 'simulation_scene') {
    const summary = record(row.summary);
    if (Object.keys(record(summary.metrics)).length === 0) return false;
    const runContract = record(summary.runContract);
    return NON_OFFICIAL_DISPLAY_VISIBILITIES.has(String(runContract.evaluationVisibility))
      && runContract.officialEligible === false;
  }
  if (row.runKind === 'control-odyssey' && row.sourceDomain === 'control-odyssey') {
    const odyssey = row.controlOdysseyRun;
    if (odyssey) {
      if (odyssey.arenaAssigned) return false;
      return odyssey.completedAt !== null || row.completedAt !== null;
    }
    const summary = record(row.summary);
    if (summary.arenaAssigned === true) return false;
    return row.completedAt !== null
      || finiteNumber(summary.score) !== null
      || Object.keys(record(summary.metrics)).length > 0;
  }
  return false;
}

/** 学生安全参数白名单：顶层或 odyssey snapshot 的嵌套 pidParams 均可，其余键不透出。 */
function pidParameters(source: unknown): Record<string, number> {
  const input = record(source);
  const nested = record(input.pidParams);
  const parameters: Record<string, number> = {};
  for (const key of ['kp', 'ki', 'kd'] as const) {
    const value = finiteNumber(nested[key] ?? input[key]);
    if (value !== null) parameters[key] = value;
  }
  return parameters;
}

function registeredResourceHref(resourceId: string | null): string | null {
  if (!resourceId) return null;
  const metadata = getAllRegisteredResourceMetadata().find((entry) => entry.id === resourceId);
  const href = metadata?.launchTarget ?? metadata?.renderTarget ?? null;
  return href && href.startsWith('/') ? href : null;
}

function canonicalRunItem(row: CanonicalRunRow): ProfileSimulationEvidenceItem {
  const summary = record(row.summary);
  const metrics = record(summary.metrics);
  if (row.runKind === 'control-odyssey' && row.sourceDomain === 'control-odyssey') {
    const odyssey = row.controlOdysseyRun;
    const occurredAt = odyssey?.completedAt ?? row.completedAt ?? row.createdAt;
    return {
      id: `simulation-run:${row.id}`,
      sourceKind: 'canonical-run',
      sourceRefId: row.sourceRefId,
      title: '控制奥德赛演练',
      sourceLabel: '控制奥德赛',
      resultAuthority: 'official',
      score: finiteNumber(odyssey?.score) ?? finiteNumber(summary.score) ?? finiteNumber(metrics.score),
      scoreScale: 'game-points',
      durationSeconds: finiteNumber(metrics.duration),
      parameters: pidParameters(odyssey?.controllerSummary ?? summary.controllerSummary ?? summary.metrics ?? summary),
      occurredAt: occurredAt.toISOString(),
      href: '/interactive-learning/control-odyssey',
    };
  }
  const isControlWorkbench = row.sourceRefId.startsWith('control-workbench:');
  const occurredAt = row.completedAt ?? row.createdAt;
  return {
    id: `simulation-run:${row.id}`,
    sourceKind: 'canonical-run',
    sourceRefId: row.sourceRefId,
    title: isControlWorkbench
      ? '控制工作台分析'
      : `场景仿真实验（${row.resourceId ?? row.runKind}）`,
    sourceLabel: isControlWorkbench ? '控制工作台' : '场景仿真',
    resultAuthority: 'preview',
    score: finiteNumber(metrics.score),
    scoreScale: 'quality-percent',
    durationSeconds: finiteNumber(metrics.duration),
    parameters: pidParameters(metrics),
    occurredAt: occurredAt.toISOString(),
    href: isControlWorkbench
      ? '/interactive-learning/control-workbench'
      : registeredResourceHref(row.resourceId),
  };
}

function legacyOdysseyRunId(log: LegacyLogRow): string | null {
  return nonEmptyString(record(log.inputParams).runId);
}

function legacyLogDisplayable(log: LegacyLogRow): boolean {
  return String(log.controlMode ?? '').trim().toUpperCase() !== 'GAME';
}

function legacyLogItem(log: LegacyLogRow): ProfileSimulationEvidenceItem {
  const mode = String(log.controlMode ?? '').trim();
  const odysseyRunId = legacyOdysseyRunId(log);
  const isPidMode = ['PID', 'P', 'PD', 'MANUAL'].includes(mode.toUpperCase());
  const title = log.isEthicalViolation
    ? '伦理沙盘演练'
    : isPidMode
      ? `仿真调参（${mode.toUpperCase()}）`
      : `仿真实验（${mode || '未标注模式'}）`;
  return {
    id: `simulation:${log.id}`,
    sourceKind: 'legacy-log',
    sourceRefId: odysseyRunId ? sceneTraceSourceRefId(log.userId, odysseyRunId) : null,
    title,
    sourceLabel: log.isEthicalViolation ? '伦理沙盘' : '仿真训练',
    resultAuthority: 'preview',
    score: finiteNumber(log.score),
    scoreScale: 'quality-percent',
    durationSeconds: finiteNumber(log.duration),
    parameters: pidParameters(log.inputParams),
    occurredAt: log.createdAt.toISOString(),
    href: isPidMode ? '/simulations/destroyer' : null,
  };
}

/**
 * legacy→canonical 归并去重：legacy 日志的确定性身份键命中 canonical
 * sourceRefId 时视为同一底层产物，只保留 canonical 代表项。canonical 侧
 * 身份唯一性由 `@@unique([sourceDomain, sourceRefId])` 保证；legacy 侧仅对
 * 兜底 inputParams.runId 路径额外防重（该路径无数据库唯一约束）。
 */
function bridgeDeduplicated(
  items: ProfileSimulationEvidenceItem[],
): ProfileSimulationEvidenceItem[] {
  const canonicalIdentities = new Set(
    items.filter((item) => item.sourceKind === 'canonical-run' && item.sourceRefId)
      .map((item) => item.sourceRefId as string),
  );
  const seenLegacyIdentities = new Set<string>();
  return items.filter((item) => {
    if (item.sourceKind !== 'legacy-log') return true;
    const identity = item.sourceRefId;
    if (!identity) return true;
    if (canonicalIdentities.has(identity)) return false;
    if (seenLegacyIdentities.has(identity)) return false;
    seenLegacyIdentities.add(identity);
    return true;
  });
}

export async function readProfileSimulationEvidence(
  db: ProfileSimulationEvidenceDb,
  userId: string,
): Promise<ProfileSimulationEvidenceProjection> {
  try {
    const [runRows, logRows] = await Promise.all([
      db.simulationRun.findMany({
        where: { ...PROFILE_SIMULATION_RUN_WHERE, ownerUserId: userId },
        orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true, ownerUserId: true, runKind: true, sourceDomain: true,
          sourceRefId: true, resourceId: true, status: true, summary: true,
          completedAt: true, createdAt: true,
          controlOdysseyRun: {
            select: {
              levelId: true, tier: true, score: true, arenaAssigned: true,
              completedAt: true, controllerSummary: true,
            },
          },
        },
      }),
      db.simulationLog.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true, userId: true, controlMode: true, inputParams: true,
          score: true, duration: true, isEthicalViolation: true,
          createdAt: true,
        },
      }),
    ]);

    const items = bridgeDeduplicated([
      ...runRows
        .filter((row) => row.ownerUserId === userId && canonicalRunDisplayable(row))
        .map(canonicalRunItem),
      ...logRows
        .filter((row) => row.userId === userId && legacyLogDisplayable(row))
        .map(legacyLogItem),
    ]).sort((left, right) =>
      Date.parse(right.occurredAt) - Date.parse(left.occurredAt)
      || left.id.localeCompare(right.id),
    );

    // 跨量纲分数不可直接平均：奥德赛万级积分与 0-100 质量分混算会伪造
    // 数千分“平均得分”，质量聚合仅使用同量纲（quality-percent）记录。
    const scored = items.filter((item) => item.scoreScale === 'quality-percent' && item.score !== null) as Array<{ score: number }>;
    const timed = items.filter((item) => item.durationSeconds !== null) as Array<{ durationSeconds: number }>;
    const total = items.length;

    return {
      state: total > 0 ? 'available' : 'empty',
      total,
      totalDurationSeconds: timed.length > 0
        ? timed.reduce((sum, item) => sum + item.durationSeconds, 0)
        : null,
      averageScore: scored.length > 0
        ? Math.round(scored.reduce((sum, item) => sum + item.score, 0) / scored.length)
        : null,
      items: items.slice(0, PROFILE_SIMULATION_RECENT_LIMIT),
    };
  } catch {
    return {
      state: 'unavailable',
      total: null,
      totalDurationSeconds: null,
      averageScore: null,
      items: [],
    };
  }
}
