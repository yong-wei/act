import {
  CONTROL_ODYSSEY_LEVELS,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  getLevelConfigById,
  getTierConfig,
  getTransferFunctionModel,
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
  findOrCreateProfile,
  queryAiHistory,
  queryTopControlConfigs,
  upsertAiHistory,
  withOdysseyAccountLock,
} from '../adapters/prisma-repository';
import {
  generateOdysseyAiAdvice,
} from '../adapters/ai-advisor-client';
import {
  InvalidAccountOperationError,
  refundAiCredits,
  reserveAiCredits,
} from './account-service';

export const ODYSSEY_AI_ADVICE_COST = 20;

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

  const rawPid = isRecord(raw.pidParams) ? raw.pidParams : {};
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
      : {
          kind: compKind,
          gain: clamp(finiteOr(rawComp?.gain, 1), bounds.compensatorGain),
          zeroFreq: clamp(finiteOr(rawComp?.zeroFreq, 1), bounds.compensatorFreq),
          poleFreq: clamp(finiteOr(rawComp?.poleFreq, 2), bounds.compensatorFreq),
          ...(compKind === 'lead_lag'
            ? {
                zeroFreq2: clamp(finiteOr(rawComp?.zeroFreq2, 0.5), bounds.compensatorFreq),
                poleFreq2: clamp(finiteOr(rawComp?.poleFreq2, 0.2), bounds.compensatorFreq),
              }
            : {}),
        };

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

  const collisionText = input.collisionSummary
    ? `撞壁归因：${input.collisionSummary.title ?? ''} — ${input.collisionSummary.explanation ?? ''}`.trim()
    : '';

  return [
    `关卡名称：${level.name}（对象类型：${level.plantLabel}）`,
    `传递函数（升幂系数）：numerator=${JSON.stringify(tf.numerator)}, denominator=${JSON.stringify(tf.denominator)}, delay=${tf.delay ?? 0}s`,
    `任务难度：${tierLabel}，航程=${tierConfig.distance}m，安全包络=±${tierConfig.envelope.margin}px`,
    `工况限制：${restrictionSummary}`,
    `硬件有效规格：Actuator(u_max=${specs.actuator.maxOutput}, du_max=${specs.actuator.maxRate}), Sensor(noise=${specs.sensor.noiseSigma}, q=${specs.sensor.quantizationStep}), Avionics槽位上限=${input.bounds.avionicsSlots}`,
    `已解锁结构：${input.unlockedStructures.join(', ')}`,
    `允许主控：${input.bounds.allowedBaseControllers.join(', ')}；允许串联校正：${input.bounds.allowedCompensators.join(', ')}；允许辅助模块：${input.bounds.allowedModules.join(', ') || '无'}`,
    `参数允许区间：Kp=${JSON.stringify(input.bounds.kp)}, Ki=${JSON.stringify(input.bounds.ki)}, Kd=${JSON.stringify(input.bounds.kd)}, Tf=${JSON.stringify(input.bounds.derivativeTau)}, VFB_tau=${JSON.stringify(input.bounds.speedFeedbackTau)}, VFB_gain=${JSON.stringify(input.bounds.speedFeedbackGain)}, FF=${JSON.stringify(input.bounds.feedforwardGain)}, SMITH=${JSON.stringify(input.bounds.smithDelay)}, 2DOF_tauR=${JSON.stringify(input.bounds.twoDofTauR)}, CompGain=${JSON.stringify(input.bounds.compensatorGain)}, CompFreq=${JSON.stringify(input.bounds.compensatorFreq)}`,
    `历史 Top 配置：\n${topSummary}`,
    input.currentConfig ? `当前参数配置：${JSON.stringify(input.currentConfig)}` : '',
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

  const tierConfig = getTierConfig(input.levelId, input.tier);

  // 1. Atomically reserve credits inside account lock before invoking LLM
  const remainingCredits = await reserveAiCredits(userId, ODYSSEY_AI_ADVICE_COST);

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
    const boundedContent = rawAdvice.content.slice(0, MAX_AI_HISTORY_CONTENT_LENGTH);
    const saved = await upsertAiHistory(userId, input.levelId, boundedContent);

    return {
      content: saved.content,
      updatedAt: saved.updatedAt,
      credits: remainingCredits,
      recommendedParams,
    };
  } catch (error) {
    const refundedCredits = await refundAiCredits(userId, ODYSSEY_AI_ADVICE_COST);
    const message = error instanceof Error ? error.message : 'AI 建议生成失败';
    throw new AiAdviceGenerationError(
      `${message}（已自动退还 ${ODYSSEY_AI_ADVICE_COST} 积分）`,
      true,
      refundedCredits,
    );
  }
}
