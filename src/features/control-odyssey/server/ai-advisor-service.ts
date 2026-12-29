import { createHash, randomUUID } from 'node:crypto';
import {
  COMPENSATOR_MAX_FREQ_RATIO,
  CONTROL_ODYSSEY_LEVELS,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  getLevelConfigById,
  getTierConfig,
  getTransferFunctionModel,
  isOpenLoopUnstableModel,
  normalizeCompensatorFrequencies,
  type TuningBounds,
} from '../domain/public-api';
import type {
  AiRecommendedParams,
  BaseControllerId,
  CompensatorKind,
  ControlAiAdviceResponse,
  ControlAiHistory,
  LevelTier,
} from '../public-api';
import {
  MAX_AI_HISTORY_CONTENT_LENGTH,
  completeAiAdviceRequest,
  findOrCreateProfile,
  queryAiHistory,
  queryTopControlConfigs,
  refundAiAdviceRequest,
  reserveAiAdviceRequest,
  withOdysseyAccountLock,
} from '../adapters/prisma-repository';
import {
  generateOdysseyAiAdvice,
} from '../adapters/ai-advisor-client';
import {
  InsufficientCreditsError,
  InvalidAccountOperationError,
} from './account-service';

export const ODYSSEY_AI_ADVICE_COST = 20;
const MAX_AI_HISTORY_BYTES = 16 * 1024;
const AI_REQUEST_LEASE_MS = 120 * 1000;

export class AiAdviceConflictError extends Error {
  constructor(message = '当前关卡的 AI 调参建议正在生成中，请稍候完成后再试。') {
    super(message);
    this.name = 'AiAdviceConflictError';
  }
}

function canonicalizeForHash(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalizeForHash);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonicalizeForHash(v)]),
    );
  }
  return value;
}

function computeAdvicePayloadHash(input: RequestOdysseyAiAdviceInput): string {
  return createHash('sha256')
    .update(
      JSON.stringify(
        canonicalizeForHash({
          levelId: input.levelId,
          tier: input.tier,
          contextType: input.contextType,
          currentConfig: input.currentConfig ?? null,
          metrics: input.metrics ?? null,
          collisionSummary: input.collisionSummary ?? null,
        }),
      ),
    )
    .digest('hex');
}

function truncateUtf8Bytes(text: string, maxBytes: number): string {
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) return text;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (Buffer.byteLength(text.slice(0, mid), 'utf8') <= maxBytes) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return text.slice(0, low);
}

export class AiAdviceGenerationError extends Error {
  readonly refunded: boolean;
  readonly credits: number;

  constructor(message: string, refunded: boolean, credits: number) {
    super(message);
    this.name = 'AiAdviceGenerationError';
    this.refunded = refunded;
    this.credits = credits;
  }
}

export interface RequestOdysseyAiAdviceInput {
  levelId: string;
  tier: LevelTier;
  contextType: 'config' | 'result';
  requestId?: string;
  currentConfig?: Record<string, unknown>;
  metrics?: {
    maxOvershoot: number;
    steadyError: number;
    avgRelativeError: number;
    settlingTime: number;
    controlEnergy?: number;
    controlSmoothness?: number;
  };
  collisionSummary?: {
    causeCode?: string;
    title?: string;
    explanation?: string;
    worldX?: number;
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const finiteOr = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const clamp = (value: number, [min, max]: readonly [number, number]): number =>
  Math.min(max, Math.max(min, Number(value.toFixed(4))));

export function clampRecommendedParams(
  raw: unknown,
  bounds: TuningBounds,
): AiRecommendedParams | null {
  if (!isRecord(raw)) return null;

  const requestedController = typeof raw.controllerId === 'string'
    ? (raw.controllerId as BaseControllerId)
    : 'P';
  const controllerId: BaseControllerId = bounds.allowedBaseControllers.includes(requestedController)
    ? requestedController
    : (bounds.allowedBaseControllers[0] ?? 'P');

  const hasI = controllerId === 'PI' || controllerId === 'PID';
  const hasD = controllerId === 'PD' || controllerId === 'PID';

  const rawPid = isRecord(raw.pidParams) ? raw.pidParams : null;
  if (!rawPid || typeof rawPid.kp !== 'number' || !Number.isFinite(rawPid.kp)) {
    return null;
  }
  const pidParams = {
    kp: clamp(finiteOr(rawPid.kp, 1), bounds.kp),
    ki: hasI ? clamp(finiteOr(rawPid.ki, 0), bounds.ki) : 0,
    kd: hasD ? clamp(finiteOr(rawPid.kd, 0), bounds.kd) : 0,
    ...(hasD && rawPid.derivativeTau !== undefined
      ? { derivativeTau: clamp(finiteOr(rawPid.derivativeTau, 0.05), bounds.derivativeTau) }
      : {}),
  };

  const allowedModuleSet = new Set(bounds.allowedModules);
  let remainingSlots = bounds.avionicsSlots;
  const takeSlot = (requested: boolean, id: 'VFB' | 'FF' | 'SMITH' | 'TWO_DOF'): boolean => {
    if (!requested || !allowedModuleSet.has(id) || remainingSlots <= 0) return false;
    remainingSlots -= 1;
    return true;
  };

  const enableSpeedFeedback = takeSlot(Boolean(raw.enableSpeedFeedback), 'VFB');
  const enableFeedforward = takeSlot(Boolean(raw.enableFeedforward), 'FF');
  const enableSmithPredictor = takeSlot(Boolean(raw.enableSmithPredictor), 'SMITH');
  const rawTwoDof = isRecord(raw.twoDof) ? raw.twoDof : null;
  const twoDofEnabled = takeSlot(Boolean(rawTwoDof?.enabled), 'TWO_DOF');

  const rawExtra = isRecord(raw.extraParams) ? raw.extraParams : {};
  const extraParams = {
    speedFeedbackTau: enableSpeedFeedback
      ? clamp(finiteOr(rawExtra.speedFeedbackTau, 0.05), bounds.speedFeedbackTau)
      : 0,
    speedFeedbackGain: enableSpeedFeedback
      ? clamp(finiteOr(rawExtra.speedFeedbackGain, 1.0), bounds.speedFeedbackGain)
      : 0,
    feedforwardGain: enableFeedforward
      ? clamp(finiteOr(rawExtra.feedforwardGain, 0.2), bounds.feedforwardGain)
      : 0,
    smithDelay: enableSmithPredictor
      ? clamp(finiteOr(rawExtra.smithDelay, 0.2), bounds.smithDelay)
      : 0,
  };

  const rawComp = isRecord(raw.compensator) ? raw.compensator : null;
  const requestedKind = (typeof rawComp?.kind === 'string' ? rawComp.kind : 'none') as CompensatorKind;
  const compKind: CompensatorKind = bounds.allowedCompensators.includes(requestedKind)
    ? requestedKind
    : 'none';

  const compensator =
    compKind === 'none'
      ? { kind: 'none' as const, gain: 1, zeroFreq: 1, poleFreq: 1 }
      : normalizeCompensatorFrequencies(
          {
            kind: compKind,
            gain: clamp(finiteOr(rawComp?.gain, 1), bounds.compensatorGain),
            zeroFreq: clamp(
              finiteOr(rawComp?.zeroFreq, compKind === 'lag' ? 2 : 1),
              bounds.compensatorFreq,
            ),
            poleFreq: clamp(
              finiteOr(rawComp?.poleFreq, compKind === 'lag' ? 0.5 : 4),
              bounds.compensatorFreq,
            ),
            ...(compKind === 'lead_lag'
              ? {
                  zeroFreq2: clamp(finiteOr(rawComp?.zeroFreq2, 1.0), bounds.compensatorFreq),
                  poleFreq2: clamp(finiteOr(rawComp?.poleFreq2, 0.3), bounds.compensatorFreq),
                }
              : {}),
          },
          bounds.compensatorFreq,
        );

  const twoDof = {
    enabled: twoDofEnabled,
    tauR: twoDofEnabled ? clamp(finiteOr(rawTwoDof?.tauR, 0.4), bounds.twoDofTauR) : 0,
  };

  return {
    controllerId,
    pidParams,
    enableSpeedFeedback,
    enableFeedforward,
    enableSmithPredictor,
    extraParams,
    compensator,
    twoDof,
  };
}

function buildAdvisorPrompt(input: {
  levelId: string;
  tier: LevelTier;
  contextType: 'config' | 'result';
  bounds: TuningBounds;
  unlockedStructures: readonly string[];
  hardwareLevels: { actuator: number; sensor: number; avionics: number };
  topConfigs: Awaited<ReturnType<typeof queryTopControlConfigs>>;
  currentConfig?: Record<string, unknown>;
  metrics?: RequestOdysseyAiAdviceInput['metrics'];
  collisionSummary?: RequestOdysseyAiAdviceInput['collisionSummary'];
}): string {
  const level = getLevelConfigById(input.levelId);
  const tierConfig = getTierConfig(input.levelId, input.tier);
  const tf = getTransferFunctionModel(level.model);
  const specs = getHardwareSpecs(input.hardwareLevels, tierConfig.restriction, input.tier);
  const tierLabel = input.tier === 'gold' ? '黄金' : input.tier === 'silver' ? '白银' : '青铜';

  const restrictionSummary = tierConfig.restriction
    ? `${tierConfig.restriction.label}：${tierConfig.restriction.description}`
    : '无额外工况限制';

  const topSummary = input.topConfigs.length
    ? input.topConfigs
        .map(
          (cfg, idx) =>
            `#${idx + 1} 得分=${cfg.score} (${cfg.config.tier ?? 'bronze'}) 主控=${cfg.config.controllerId ?? 'P'} PID=${JSON.stringify(cfg.config.pidParams ?? {})}`,
        )
        .join('\n')
    : '暂无个人历史最佳配置';

  const resultSummary =
    input.contextType === 'result' && input.metrics
      ? `最新仿真指标：最大超调=${input.metrics.maxOvershoot.toFixed(1)}%，稳态误差=${input.metrics.steadyError.toFixed(1)}%，平均相对误差=${input.metrics.avgRelativeError.toFixed(1)}%，调节时间=${input.metrics.settlingTime.toFixed(2)}s`
      : '';

  const safeCurrentConfig = (() => {
    if (!input.currentConfig) return '';
    const c = input.currentConfig;
    const picked: Record<string, unknown> = {};
    if (typeof c.controllerId === 'string') picked.controllerId = c.controllerId.slice(0, 16);
    if (typeof c.controlMode === 'string') picked.controlMode = c.controlMode.slice(0, 16);
    if (isRecord(c.pidParams)) {
      picked.pidParams = {
        kp: finiteOr(c.pidParams.kp, 0),
        ki: finiteOr(c.pidParams.ki, 0),
        kd: finiteOr(c.pidParams.kd, 0),
        ...(c.pidParams.derivativeTau !== undefined ? { derivativeTau: finiteOr(c.pidParams.derivativeTau, 0.05) } : {}),
      };
    }
    if (isRecord(c.extraParams)) {
      picked.extraParams = {
        speedFeedbackTau: finiteOr(c.extraParams.speedFeedbackTau, 0),
        speedFeedbackGain: finiteOr(c.extraParams.speedFeedbackGain, 0),
        feedforwardGain: finiteOr(c.extraParams.feedforwardGain, 0),
        smithDelay: finiteOr(c.extraParams.smithDelay, 0),
      };
    }
    if (isRecord(c.compensator)) {
      picked.compensator = {
        kind: typeof c.compensator.kind === 'string' ? c.compensator.kind.slice(0, 16) : 'none',
        gain: finiteOr(c.compensator.gain, 1),
        zeroFreq: finiteOr(c.compensator.zeroFreq, 1),
        poleFreq: finiteOr(c.compensator.poleFreq, 2),
      };
    }
    if (isRecord(c.twoDof)) {
      picked.twoDof = {
        enabled: Boolean(c.twoDof.enabled),
        tauR: finiteOr(c.twoDof.tauR, 0),
      };
    }
    return `当前参数配置：${JSON.stringify(picked)}`;
  })();

  const collisionText = input.collisionSummary
    ? `撞壁归因代码：${String(input.collisionSummary.causeCode ?? 'unknown').slice(0, 48)}，位置=${typeof input.collisionSummary.worldX === 'number' && Number.isFinite(input.collisionSummary.worldX) ? `${Math.round(input.collisionSummary.worldX)}m` : '未知'}，摘要：${String(input.collisionSummary.title ?? '').slice(0, 80)}`.trim()
    : '';

  const openLoopUnstableWarning = isOpenLoopUnstableModel(level.model)
    ? '稳定性提示：当前关卡属于开环不稳定对象，标准史密斯预估器会引入内部不稳定模态而长时发散，不建议启用 SMITH；请优先采用主控 + 超前校正（LEAD）/ 2-DOF 给定前置滤波组合。'
    : '';

  return [
    `关卡名称：${level.name}（对象类型：${level.plantLabel}）`,
    `传递函数（升幂系数）：numerator=${JSON.stringify(tf.numerator)}, denominator=${JSON.stringify(tf.denominator)}, delay=${tf.delay ?? 0}s`,
    `任务难度：${tierLabel}，航程=${tierConfig.distance}m，安全包络=±${tierConfig.envelope.margin}px`,
    `工况限制：${restrictionSummary}`,
    openLoopUnstableWarning,
    `硬件有效规格：Actuator(u_max=${specs.actuator.maxOutput}, du_max=${specs.actuator.maxRate}), Sensor(noise=${specs.sensor.noiseSigma}, q=${specs.sensor.quantizationStep}), Avionics槽位上限=${input.bounds.avionicsSlots}`,
    `已解锁结构：${input.unlockedStructures.join(', ')}`,
    `允许主控：${input.bounds.allowedBaseControllers.join(', ')}；允许串联校正：${input.bounds.allowedCompensators.join(', ')}；允许辅助模块：${input.bounds.allowedModules.join(', ') || '无'}`,
    `参数允许区间：Kp=${JSON.stringify(input.bounds.kp)}, Ki=${JSON.stringify(input.bounds.ki)}, Kd=${JSON.stringify(input.bounds.kd)}, Tf=${JSON.stringify(input.bounds.derivativeTau)}, VFB_tau=${JSON.stringify(input.bounds.speedFeedbackTau)}, VFB_gain=${JSON.stringify(input.bounds.speedFeedbackGain)}, FF=${JSON.stringify(input.bounds.feedforwardGain)}, SMITH=${JSON.stringify(input.bounds.smithDelay)}, 2DOF_tauR=${JSON.stringify(input.bounds.twoDofTauR)}, CompGain=${JSON.stringify(input.bounds.compensatorGain)}, CompFreq=${JSON.stringify(input.bounds.compensatorFreq)}, CompMaxFreqRatio=${COMPENSATOR_MAX_FREQ_RATIO}`,
    `历史 Top 配置：\n${topSummary}`,
    safeCurrentConfig,
    resultSummary,
    collisionText,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function getControlAiHistory(
  userId: string,
  levelId: string,
): Promise<ControlAiHistory | null> {
  if (!userId || !levelId || !CONTROL_ODYSSEY_LEVELS.some((level) => level.id === levelId)) {
    return null;
  }
  return queryAiHistory(userId, levelId);
}

export async function requestOdysseyAiAdvice(
  userId: string,
  input: RequestOdysseyAiAdviceInput,
): Promise<ControlAiAdviceResponse> {
  if (!CONTROL_ODYSSEY_LEVELS.some((level) => level.id === input.levelId)) {
    throw new InvalidAccountOperationError('无效的关卡标识');
  }

  const normalizedRequestId =
    typeof input.requestId === 'string' && input.requestId.trim()
      ? input.requestId.trim().slice(0, 128)
      : `ai-${randomUUID()}`;
  const payloadHash = computeAdvicePayloadHash(input);
  const tierConfig = getTierConfig(input.levelId, input.tier);

  // 1. Durable cross-instance idempotency, concurrency exclusion, and atomic credit reservation
  const reservation = await reserveAiAdviceRequest({
    userId,
    levelId: input.levelId,
    requestId: normalizedRequestId,
    payloadHash,
    cost: ODYSSEY_AI_ADVICE_COST,
    leaseExpiresAt: new Date(Date.now() + AI_REQUEST_LEASE_MS),
  });

  if (reservation.kind === 'cached') {
    return reservation.response as unknown as ControlAiAdviceResponse;
  }
  if (reservation.kind === 'conflict') {
    throw new AiAdviceConflictError();
  }
  if (reservation.kind === 'payload_mismatch') {
    throw new InvalidAccountOperationError('请求标识与当前调参上下文不匹配，请重新发起建议请求。');
  }
  if (reservation.kind === 'insufficient_credits') {
    throw new InsufficientCreditsError('积分不足');
  }

  const { requestDbId, leaseToken, remainingCredits } = reservation;

  try {
    const [profile, topConfigs] = await Promise.all([
      withOdysseyAccountLock(userId, (tx) => findOrCreateProfile(userId, tx)),
      queryTopControlConfigs(userId, input.levelId),
    ]);

    const bounds = getEffectiveTuningBounds(
      profile.unlockedStructures,
      profile.hardwareLevels,
      tierConfig.restriction,
    );

    const prompt = buildAdvisorPrompt({
      levelId: input.levelId,
      tier: input.tier,
      contextType: input.contextType,
      bounds,
      unlockedStructures: profile.unlockedStructures,
      hardwareLevels: profile.hardwareLevels,
      topConfigs,
      currentConfig: input.currentConfig,
      metrics: input.metrics,
      collisionSummary: input.collisionSummary,
    });

    const rawAdvice = await generateOdysseyAiAdvice(prompt);
    const recommendedParams = clampRecommendedParams(rawAdvice.rawRecommendedParams, bounds);
    if (!recommendedParams) {
      throw new Error('AI 未返回有效的结构化推荐参数');
    }

    const boundedContent = truncateUtf8Bytes(
      rawAdvice.content.slice(0, MAX_AI_HISTORY_CONTENT_LENGTH),
      MAX_AI_HISTORY_BYTES,
    );

    const completed = await completeAiAdviceRequest({
      userId,
      requestDbId,
      leaseToken,
      levelId: input.levelId,
      content: boundedContent,
      buildResponse: (saved) => ({
        content: saved.content,
        updatedAt: saved.updatedAt,
        credits: remainingCredits,
        recommendedParams,
      }),
    });

    return completed.response as unknown as ControlAiAdviceResponse;
  } catch (error) {
    const refundResult = await refundAiAdviceRequest({
      userId,
      requestDbId,
      leaseToken,
      cost: ODYSSEY_AI_ADVICE_COST,
    });
    const message = error instanceof Error ? error.message : 'AI 建议生成失败';
    throw new AiAdviceGenerationError(
      refundResult.refunded
        ? `${message}（已自动退还 ${ODYSSEY_AI_ADVICE_COST} 积分）`
        : message,
      refundResult.refunded,
      refundResult.credits,
    );
  }
}
