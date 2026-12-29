import {
  CONTROL_BASE_CONTROLLERS,
  CONTROL_MODULES,
  HARDWARE_DIMENSIONS,
  type ActuatorConfig,
  type BaseControllerId,
  type CompensatorKind,
  type ControlHardwareLevels,
  type ControllerId,
  type HardwareDimension,
  type LevelTier,
  type OdysseyMetrics,
  type OdysseyStructureId,
  type SensorConfig,
} from '@/lib/control-engine/odyssey-types';
import { CONTROL_ODYSSEY_LEVELS, type TierRestriction } from './levels';

export interface ShopItem {
  id: string;
  label: string;
  price: number;
  unlocks: {
    structure: OdysseyStructureId;
    controller?: ControllerId;
  };
  requires?: OdysseyStructureId[];
  category: 'base' | 'compensator' | 'module';
  description?: string;
}

export interface ShopConfig {
  currency: 'credits';
  items: ShopItem[];
}

export interface HardwareUpgradeRule {
  dimension: HardwareDimension;
  label: string;
  subtitle: string;
  maxLevel: number;
  upgradePrices: readonly [number, number, number, number];
}

export interface ControllerUpgradeRule {
  controller: ControllerId;
  basePrice: number;
  maxLevel: number;
  paramLabel: string;
}

export interface HardwareSpecs {
  effectiveLevels: ControlHardwareLevels;
  actuator: ActuatorConfig;
  sensor: SensorConfig;
  avionicsSlots: number;
  antiWindup: boolean;
  adjustableDerivativeTau: boolean;
}

export interface TuningBounds {
  kp: readonly [number, number];
  ki: readonly [number, number];
  kd: readonly [number, number];
  derivativeTau: readonly [number, number];
  speedFeedbackTau: readonly [number, number];
  speedFeedbackGain: readonly [number, number];
  feedforwardGain: readonly [number, number];
  smithDelay: readonly [number, number];
  twoDofTauR: readonly [number, number];
  compensatorGain: readonly [number, number];
  compensatorFreq: readonly [number, number];
  avionicsSlots: number;
  bannedStructures: readonly OdysseyStructureId[];
  allowedBaseControllers: readonly BaseControllerId[];
  allowedCompensators: readonly CompensatorKind[];
  allowedModules: readonly ('VFB' | 'FF' | 'SMITH' | 'TWO_DOF')[];
}

export interface LegacyRefundBreakdown {
  totalRefund: number;
  breakdown: Partial<Record<ControllerId, number>>;
}

export const HARDWARE_UPGRADE_PRICES = [400, 900, 1600, 2800] as const;
export const HARDWARE_MAX_LEVEL = 5;
export const COMPENSATOR_MAX_FREQ_RATIO = 10;

export const FIRST_CLEAR_BONUS_BY_TIER: Readonly<Record<LevelTier, number>> = {
  bronze: 350,
  silver: 550,
  gold: 800,
};

export function getFirstClearBonus(tier: LevelTier): number {
  return FIRST_CLEAR_BONUS_BY_TIER[tier] ?? 0;
}

export const DEFAULT_HARDWARE_LEVELS: ControlHardwareLevels = {
  actuator: 1,
  sensor: 1,
  avionics: 1,
};

export const ARENA_STANDARD_HARDWARE_LEVELS: ControlHardwareLevels = {
  actuator: 3,
  sensor: 5,
  avionics: 5,
};

export const CONTROL_SHOP_CONFIG: ShopConfig = {
  currency: 'credits',
  items: [
    {
      id: 'controller-p',
      label: 'P 比例主控',
      price: 0,
      unlocks: { structure: 'P', controller: 'P' },
      category: 'base',
      description: '基础比例控制，可进行 Kp 调节。',
    },
    {
      id: 'controller-pi',
      label: 'PI 比例积分主控',
      price: 1200,
      unlocks: { structure: 'PI', controller: 'PI' },
      requires: ['P'],
      category: 'base',
      description: '引入积分消除稳态误差。',
    },
    {
      id: 'controller-pd',
      label: 'PD 比例微分主控',
      price: 1200,
      unlocks: { structure: 'PD', controller: 'PD' },
      requires: ['P'],
      category: 'base',
      description: '引入微分提升系统阻尼。',
    },
    {
      id: 'controller-pid',
      label: '实用 PID 主控',
      price: 2600,
      unlocks: { structure: 'PID', controller: 'PID' },
      requires: ['PI', 'PD'],
      category: 'base',
      description: '完整 PID 控制能力，支持抗积分饱和与不完全微分滤波。',
    },
    {
      id: 'compensator-lead',
      label: '超前校正器 (Lead)',
      price: 1000,
      unlocks: { structure: 'LEAD' },
      requires: ['P'],
      category: 'compensator',
      description: '串联超前校正网络，提升相角裕度与响应速度。',
    },
    {
      id: 'compensator-lag',
      label: '滞后校正器 (Lag)',
      price: 1000,
      unlocks: { structure: 'LAG' },
      requires: ['P'],
      category: 'compensator',
      description: '串联滞后校正网络，提升低频增益并减小稳态误差。',
    },
    {
      id: 'compensator-lead-lag',
      label: '滞后-超前校正 (Lead-Lag)',
      price: 1800,
      unlocks: { structure: 'LEAD_LAG' },
      requires: ['LEAD', 'LAG'],
      category: 'compensator',
      description: '双级串联滞后-超前校正，兼顾稳态精度与动态稳定性。',
    },
    {
      id: 'controller-vfb',
      label: '测速反馈模块 (VFB)',
      price: 1400,
      unlocks: { structure: 'VFB', controller: 'VFB' },
      requires: ['P'],
      category: 'module',
      description: '从扰动前引出速度反馈，可调增益 K_vfb 与滤波时间常数 τ。',
    },
    {
      id: 'controller-ff',
      label: '前馈补偿模块 (FF)',
      price: 1600,
      unlocks: { structure: 'FF', controller: 'FF' },
      requires: ['P'],
      category: 'module',
      description: '基于给定深度变化直接提供前馈推进补偿。',
    },
    {
      id: 'module-two-dof',
      label: '2-DOF 给定前置滤波',
      price: 1600,
      unlocks: { structure: 'TWO_DOF' },
      requires: ['P'],
      category: 'module',
      description: '独立平滑参考轨迹以抑制阶跃超调，不影响闭环抗扰刚度。',
    },
    {
      id: 'controller-smith',
      label: '史密斯预估器 (SMITH)',
      price: 2000,
      unlocks: { structure: 'SMITH', controller: 'SMITH' },
      requires: ['P'],
      category: 'module',
      description: '基于无延迟内模预估消除水声与传输纯延时滞后。',
    },
  ],
};

export const HARDWARE_UPGRADE_RULES: readonly HardwareUpgradeRule[] = [
  {
    dimension: 'actuator',
    label: '推进执行器 (Actuator)',
    subtitle: '提升最大推力 u_max 与推力变化速率上限，降低空化饱和风险',
    maxLevel: HARDWARE_MAX_LEVEL,
    upgradePrices: HARDWARE_UPGRADE_PRICES,
  },
  {
    dimension: 'sensor',
    label: '姿态传感器 (Sensor)',
    subtitle: '降低白银/黄金水声测量噪声 σ 与深度量化步长',
    maxLevel: HARDWARE_MAX_LEVEL,
    upgradePrices: HARDWARE_UPGRADE_PRICES,
  },
  {
    dimension: 'avionics',
    label: '飞控航电核心 (Avionics)',
    subtitle: '扩展辅助模块同时挂载槽位 (1→3) 与可调不完全微分时间常数 T_f',
    maxLevel: HARDWARE_MAX_LEVEL,
    upgradePrices: HARDWARE_UPGRADE_PRICES,
  },
] as const;

export const LEGACY_CONTROLLER_UPGRADE_RULES: readonly ControllerUpgradeRule[] = [
  { controller: 'P', basePrice: 200, maxLevel: 10, paramLabel: 'Kp' },
  { controller: 'PI', basePrice: 600, maxLevel: 10, paramLabel: 'Ki' },
  { controller: 'PD', basePrice: 600, maxLevel: 10, paramLabel: 'Kd' },
  { controller: 'PID', basePrice: 1200, maxLevel: 10, paramLabel: '综合等级' },
  { controller: 'VFB', basePrice: 800, maxLevel: 10, paramLabel: 'τ' },
  { controller: 'FF', basePrice: 800, maxLevel: 10, paramLabel: 'Kff' },
  { controller: 'SMITH', basePrice: 900, maxLevel: 10, paramLabel: 'L_est' },
] as const;

/** Backward-compatible alias for legacy consumers during transition. */
export const CONTROLLER_UPGRADE_RULES = LEGACY_CONTROLLER_UPGRADE_RULES;

export function getHardwareUpgradePrice(currentLevel: number): number | null {
  if (!Number.isInteger(currentLevel) || currentLevel < 1 || currentLevel >= HARDWARE_MAX_LEVEL) {
    return null;
  }
  return HARDWARE_UPGRADE_PRICES[currentLevel - 1] ?? null;
}

export function normalizeHardwareLevels(
  levels?: Partial<Record<HardwareDimension, unknown>> | null,
): ControlHardwareLevels {
  const clampLevel = (value: unknown) => {
    const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 1;
    return Math.min(HARDWARE_MAX_LEVEL, Math.max(1, n));
  };
  return {
    actuator: clampLevel(levels?.actuator),
    sensor: clampLevel(levels?.sensor),
    avionics: clampLevel(levels?.avionics),
  };
}

const ACTUATOR_BY_LEVEL: Record<number, ActuatorConfig> = {
  1: { maxOutput: 2.0, maxRate: 45.0 },
  2: { maxOutput: 3.0, maxRate: 90.0 },
  3: { maxOutput: 4.2, maxRate: 150.0 },
  4: { maxOutput: 5.6, maxRate: 240.0 },
  5: { maxOutput: 7.5, maxRate: 600.0 },
};

const SENSOR_BY_LEVEL: Record<number, Omit<SensorConfig, 'seed'>> = {
  1: { noiseSigma: 1.8, quantizationStep: 0.5 },
  2: { noiseSigma: 1.1, quantizationStep: 0.25 },
  3: { noiseSigma: 0.6, quantizationStep: 0.1 },
  4: { noiseSigma: 0.2, quantizationStep: 0.05 },
  5: { noiseSigma: 0.0, quantizationStep: 0.0 },
};

export function getHardwareSpecs(
  levels: ControlHardwareLevels,
  tierRestriction?: TierRestriction,
  tier: LevelTier = 'silver',
  seed: number = 20261228,
): HardwareSpecs {
  const normalized = normalizeHardwareLevels(levels);
  const capDim = (dim: HardwareDimension) => {
    const cap = tierRestriction?.maxHardwareLevels?.[dim];
    if (typeof cap === 'number' && Number.isFinite(cap)) {
      return Math.min(normalized[dim], Math.max(1, Math.floor(cap)));
    }
    return normalized[dim];
  };
  const effectiveLevels: ControlHardwareLevels = {
    actuator: capDim('actuator'),
    sensor: capDim('sensor'),
    avionics: capDim('avionics'),
  };

  const actuator = ACTUATOR_BY_LEVEL[effectiveLevels.actuator] ?? ACTUATOR_BY_LEVEL[1];
  const baseSensor = tier === 'bronze'
    ? { noiseSigma: 0.0, quantizationStep: 0.0 }
    : (SENSOR_BY_LEVEL[effectiveLevels.sensor] ?? SENSOR_BY_LEVEL[1]);

  const rawSlots = effectiveLevels.avionics >= 4 ? 3 : effectiveLevels.avionics >= 2 ? 2 : 1;
  const avionicsSlots = tierRestriction?.maxAvionicsSlots !== undefined
    ? Math.max(1, Math.min(rawSlots, tierRestriction.maxAvionicsSlots))
    : rawSlots;

  return {
    effectiveLevels,
    actuator: { ...actuator },
    sensor: {
      noiseSigma: baseSensor.noiseSigma,
      quantizationStep: baseSensor.quantizationStep,
      seed,
    },
    avionicsSlots,
    antiWindup: true,
    adjustableDerivativeTau: effectiveLevels.avionics >= 3,
  };
}

export function getEffectiveTuningBounds(
  unlockedStructures: readonly OdysseyStructureId[],
  hardwareLevels: ControlHardwareLevels,
  tierRestriction?: TierRestriction,
): TuningBounds {
  const unlocked = new Set<OdysseyStructureId>(unlockedStructures);
  unlocked.add('P');
  const banned = new Set<OdysseyStructureId>(tierRestriction?.bannedStructures ?? []);
  const specs = getHardwareSpecs(hardwareLevels, tierRestriction);

  const isAllowed = (id: OdysseyStructureId) => unlocked.has(id) && !banned.has(id);

  const allowedBaseControllers = CONTROL_BASE_CONTROLLERS.filter((id) => isAllowed(id));
  const allowedCompensators: CompensatorKind[] = ['none'];
  if (isAllowed('LEAD')) allowedCompensators.push('lead');
  if (isAllowed('LAG')) allowedCompensators.push('lag');
  if (isAllowed('LEAD_LAG')) allowedCompensators.push('lead_lag');

  const allowedModules = (['VFB', 'FF', 'SMITH', 'TWO_DOF'] as const).filter((id) => isAllowed(id));

  const hasI = isAllowed('PI') || isAllowed('PID');
  const hasD = isAllowed('PD') || isAllowed('PID');

  return {
    kp: [0, 10],
    ki: hasI ? [0, 5] : [0, 0],
    kd: hasD ? [0, 5] : [0, 0],
    derivativeTau: specs.adjustableDerivativeTau ? [0.01, 0.5] : [0.05, 0.05],
    speedFeedbackTau: isAllowed('VFB') ? [0.02, 1.5] : [0, 0],
    speedFeedbackGain: isAllowed('VFB') ? [0, 4.0] : [0, 0],
    feedforwardGain: isAllowed('FF') ? [0, 2.0] : [0, 0],
    smithDelay: isAllowed('SMITH') ? [0, 2.0] : [0, 0],
    twoDofTauR: isAllowed('TWO_DOF') ? [0.01, 5.0] : [0, 0],
    compensatorGain: [0.2, 2.5],
    compensatorFreq: [0.05, 50.0],
    avionicsSlots: specs.avionicsSlots,
    bannedStructures: [...banned],
    allowedBaseControllers,
    allowedCompensators,
    allowedModules,
  };
}

export function calculateOdysseyScore(
  metrics: OdysseyMetrics,
  tier: LevelTier,
  difficultyScale: number,
): number {
  const base = tier === 'gold' ? 15000 : tier === 'silver' ? 12000 : 10000;
  const penalty = metrics.maxOvershoot * 20 + metrics.steadyError * 50 + metrics.avgRelativeError * 30;
  const rawScore = Math.max(0, Math.floor(base - penalty));
  const multiplier = Math.max(0.7, Math.min(1.4, 1 / difficultyScale));
  return Math.max(0, Math.floor(rawScore * multiplier));
}

export function resolveLevelUnlock(
  levelId: string,
  bestScores: Record<string, { overall?: number } | undefined>,
): boolean {
  const index = CONTROL_ODYSSEY_LEVELS.findIndex((level) => level.id === levelId);
  if (index <= 0) {
    return levelId === CONTROL_ODYSSEY_LEVELS[0].id;
  }
  const previousLevelId = CONTROL_ODYSSEY_LEVELS[index - 1]?.id;
  if (!previousLevelId) return false;
  return (bestScores[previousLevelId]?.overall ?? 0) > 0;
}

export function isValidCompensatorFrequencies(comp: {
  kind: CompensatorKind;
  zeroFreq: number;
  poleFreq: number;
  zeroFreq2?: number;
  poleFreq2?: number;
}): boolean {
  if (comp.kind === 'none') return true;
  if (!Number.isFinite(comp.zeroFreq) || !Number.isFinite(comp.poleFreq)) return false;
  if (comp.zeroFreq <= 0 || comp.poleFreq <= 0) return false;
  const maxRatio = COMPENSATOR_MAX_FREQ_RATIO + 1e-9;
  if (comp.kind === 'lead') {
    return comp.zeroFreq < comp.poleFreq && comp.poleFreq / comp.zeroFreq <= maxRatio;
  }
  if (comp.kind === 'lag') {
    return comp.zeroFreq > comp.poleFreq && comp.zeroFreq / comp.poleFreq <= maxRatio;
  }
  if (comp.kind === 'lead_lag') {
    if (
      typeof comp.zeroFreq2 !== 'number'
      || typeof comp.poleFreq2 !== 'number'
      || !Number.isFinite(comp.zeroFreq2)
      || !Number.isFinite(comp.poleFreq2)
      || comp.zeroFreq2 <= 0
      || comp.poleFreq2 <= 0
    ) {
      return false;
    }
    return (
      comp.zeroFreq < comp.poleFreq
      && comp.poleFreq / comp.zeroFreq <= maxRatio
      && comp.zeroFreq2 > comp.poleFreq2
      && comp.zeroFreq2 / comp.poleFreq2 <= maxRatio
    );
  }
  return false;
}

export function normalizeCompensatorFrequencies<
  T extends {
    kind: CompensatorKind;
    gain: number;
    zeroFreq: number;
    poleFreq: number;
    zeroFreq2?: number;
    poleFreq2?: number;
  },
>(comp: T, freqRange: readonly [number, number] = [0.05, 50.0]): T {
  const [minF, maxF] = freqRange;
  const eps = 0.05;
  const clampF = (v: number) => Math.min(maxF, Math.max(minF, Number(v.toFixed(4))));
  const floor4 = (v: number) => Math.floor(v * 10000) / 10000;

  if (comp.kind === 'none') {
    return { ...comp };
  }

  let zeroFreq = clampF(Number.isFinite(comp.zeroFreq) ? comp.zeroFreq : 1);
  let poleFreq = clampF(Number.isFinite(comp.poleFreq) ? comp.poleFreq : 2);

  const normalizeLeadStage = (z: number, p: number): [number, number] => {
    let nz = z;
    let np = p;
    if (nz >= np) {
      if (nz + eps <= maxF) {
        np = clampF(Math.max(nz + eps, nz * 2));
      } else {
        np = maxF;
        nz = clampF(maxF - eps);
      }
    }
    if (np / nz > COMPENSATOR_MAX_FREQ_RATIO) {
      np = Math.min(maxF, floor4(nz * COMPENSATOR_MAX_FREQ_RATIO));
    }
    return [nz, np];
  };

  const normalizeLagStage = (z: number, p: number): [number, number] => {
    let nz = z;
    let np = p;
    if (nz <= np) {
      if (np + eps <= maxF) {
        nz = clampF(Math.max(np + eps, np * 2));
      } else {
        nz = maxF;
        np = clampF(maxF - eps);
      }
    }
    if (nz / np > COMPENSATOR_MAX_FREQ_RATIO) {
      nz = Math.min(maxF, floor4(np * COMPENSATOR_MAX_FREQ_RATIO));
    }
    return [nz, np];
  };

  if (comp.kind === 'lead') {
    [zeroFreq, poleFreq] = normalizeLeadStage(zeroFreq, poleFreq);
    return { ...comp, zeroFreq, poleFreq };
  }

  if (comp.kind === 'lag') {
    [zeroFreq, poleFreq] = normalizeLagStage(zeroFreq, poleFreq);
    return { ...comp, zeroFreq, poleFreq };
  }

  // lead_lag: stage 1 = lead (zeroFreq < poleFreq), stage 2 = lag (zeroFreq2 > poleFreq2)
  [zeroFreq, poleFreq] = normalizeLeadStage(zeroFreq, poleFreq);
  let zeroFreq2 = clampF(
    typeof comp.zeroFreq2 === 'number' && Number.isFinite(comp.zeroFreq2) ? comp.zeroFreq2 : 1,
  );
  let poleFreq2 = clampF(
    typeof comp.poleFreq2 === 'number' && Number.isFinite(comp.poleFreq2) ? comp.poleFreq2 : 0.3,
  );
  [zeroFreq2, poleFreq2] = normalizeLagStage(zeroFreq2, poleFreq2);

  return {
    ...comp,
    zeroFreq,
    poleFreq,
    zeroFreq2,
    poleFreq2,
  };
}

export function resolveTierUnlock(
  levelId: string,
  tier: LevelTier,
  tierProgress: Record<string, LevelTier | undefined>,
): boolean {
  if (tier === 'bronze') return true;
  const highestUnlocked = tierProgress[levelId];
  if (tier === 'silver') {
    return highestUnlocked === 'silver' || highestUnlocked === 'gold';
  }
  return highestUnlocked === 'gold';
}

export function computeLegacyRefundBreakdown(
  legacyControllerLevels: Partial<Record<ControllerId, unknown>> | null | undefined,
): LegacyRefundBreakdown {
  if (!legacyControllerLevels || typeof legacyControllerLevels !== 'object') {
    return { totalRefund: 0, breakdown: {} };
  }
  const breakdown: Partial<Record<ControllerId, number>> = {};
  let totalRefund = 0;

  for (const rule of LEGACY_CONTROLLER_UPGRADE_RULES) {
    const rawLevel = legacyControllerLevels[rule.controller];
    const level = typeof rawLevel === 'number' && Number.isFinite(rawLevel)
      ? Math.min(rule.maxLevel, Math.max(0, Math.floor(rawLevel)))
      : 0;
    if (level <= 1) continue;
    let controllerRefund = 0;
    for (let l = 1; l < level; l += 1) {
      controllerRefund += Math.round(rule.basePrice * Math.pow(2, l - 1));
    }
    if (controllerRefund > 0) {
      breakdown[rule.controller] = controllerRefund;
      totalRefund += controllerRefund;
    }
  }

  return { totalRefund, breakdown };
}

export function getLegacyParameterCap(level: number): number {
  if (!Number.isFinite(level) || level <= 0) return 0;
  return Math.max(0.1, 0.1 * Math.pow(2, Math.floor(level) - 1));
}

export { CONTROL_BASE_CONTROLLERS, CONTROL_MODULES, HARDWARE_DIMENSIONS };
