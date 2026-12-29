import type { VesselSessionConfiguration } from '@/lib/control-engine/vessel-session';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import type { VesselCourseKey } from './course-catalog';
import { fnv1a32, mulberry32 } from '../simulations/deterministic-shuffle';

export interface PersonalizedScenarioProfile {
  seedA: number;
  seedB: number;
  /** [-1, 1] 有界扰动因子，用于步骤 16–19 轻微个性化工况微调。 */
  perturbationA: number;
  perturbationB: number;
}

/**
 * 基于学生/轮次身份（reportClientRef / scopeKey）和船型生成确定性个性化未见工况配置。
 * - 同一轮次刷新可 100% 复现，保证服务端核验与恢复点一致；
 * - 不同学生或开启新一轮实验时，种子与物理环境微扰随之变化，避免背诵固定参数。
 */
export function derivePersonalizedScenarioProfile(
  courseKey: VesselCourseKey,
  roundKey: string,
): PersonalizedScenarioProfile {
  const rng = mulberry32(fnv1a32(`vsim-scenario-v2:${courseKey}:${roundKey}`));
  const seedA = 1001 + Math.floor(rng() * 44000);
  let seedB = 46001 + Math.floor(rng() * 44000);
  if (seedB === seedA) seedB += 1;
  const perturbationA = Math.round((rng() * 2 - 1) * 100) / 100;
  const perturbationB = Math.round((rng() * 2 - 1) * 100) / 100;
  return { seedA, seedB, perturbationA, perturbationB };
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * 为步骤 16–19 注入轮次级有界个性化工况（仅当 roundKey 非空时生效；
 * 单元测试与历史恢复若不传入 roundKey 则保持既有静态配置，实现零破坏向后兼容）。
 */
export function applyPersonalizedCourseScenario(
  courseKey: VesselCourseKey,
  sequence: number,
  baseConfig: VesselSessionConfiguration,
  roundKey?: string | null,
  validationSeedSlot?: 17 | 29,
): VesselSessionConfiguration {
  if (!roundKey || !roundKey.trim() || sequence < 16 || sequence > 19) {
    return baseConfig;
  }
  const config = structuredClone(baseConfig);
  const profile = derivePersonalizedScenarioProfile(courseKey, roundKey.trim());
  const isSlotB = validationSeedSlot === 29 || config.seed === 29;
  const isSlotA = validationSeedSlot === 17 || config.seed === 17;

  if (sequence === 19 || (courseKey === 'destroyer' && sequence === 18) || (courseKey === 'cruise' && sequence === 18)) {
    config.seed = isSlotB ? profile.seedB : isSlotA ? profile.seedA : profile.seedA;
  } else if (sequence === 16 || sequence === 17 || sequence === 18) {
    // 第 16/17 步（或集装箱/破冰 17/18 步）共用同轮次确定性综合种子，保证 16 vs 17 同条件公平对比
    config.seed = fnv1a32(`vsim-synthesis-v2:${courseKey}:${roundKey.trim()}`) % 89000 + 10000;
  }

  // 有界物理扰动（严格留在各船已验证安全域内，且保留核心步骤对比不变量）
  if (courseKey === 'destroyer' && sequence === 19) {
    const baseWind = config.environmentOverrides?.windSpeedMps ?? 12;
    const baseHs = config.environmentOverrides?.wave?.hs_m ?? 0.55;
    config.environmentOverrides = {
      ...config.environmentOverrides,
      windSpeedMps: roundTo(clamp(baseWind * (1 + 0.1 * profile.perturbationB), 10.5, 13.5), 2),
      wave: {
        ...(config.environmentOverrides?.wave ?? { hs_m: 0.55, tp_s: 6.5, direction_to_deg: 45, water_depth_m: 200 }),
        hs_m: roundTo(clamp(baseHs * (1 + 0.1 * profile.perturbationB), 0.48, 0.62), 3),
      },
    };
  } else if (courseKey === 'cruise' && sequence === 18) {
    const baseWave = config.environmentOverrides?.wave ?? { hs_m: 1.5, tp_s: 10, direction_to_deg: 90, water_depth_m: 200 };
    config.environmentOverrides = {
      ...config.environmentOverrides,
      wave: {
        ...baseWave,
        hs_m: roundTo(clamp(baseWave.hs_m * (1 + 0.08 * profile.perturbationA), 1.35, 1.65), 2),
        tp_s: roundTo(clamp(baseWave.tp_s + 0.6 * profile.perturbationB, 9.2, 10.8), 2),
      },
    };
  } else if (courseKey === 'icebreaker' && sequence === 19 && config.ice) {
    const baseThickness = config.ice.thicknessM;
    const delta = isSlotB ? 0.03 * profile.perturbationB : 0.03 * profile.perturbationA;
    config.ice = {
      ...config.ice,
      thicknessM: roundTo(clamp(baseThickness + delta, 0.4, 0.8), 3),
    };
  } else if (courseKey === 'lng' && sequence === 19 && typeof config.loadingRatio === 'number') {
    const delta = isSlotB ? 0.02 * profile.perturbationB : 0.03 * profile.perturbationA;
    config.loadingRatio = roundTo(clamp(config.loadingRatio + delta, 0.66, 0.96), 3);
  } else if (courseKey === 'container' && sequence === 19 && typeof config.loadingRatio === 'number') {
    const delta = isSlotB ? 0.03 * profile.perturbationB : 0.03 * profile.perturbationA;
    config.loadingRatio = roundTo(clamp(config.loadingRatio + delta, 0.32, 0.84), 3);
  } else if (courseKey === 'dredger' && sequence === 19 && config.environmentOverrides?.wave) {
    const baseWave = config.environmentOverrides.wave;
    config.environmentOverrides = {
      ...config.environmentOverrides,
      wave: {
        ...baseWave,
        hs_m: roundTo(clamp(baseWave.hs_m + 0.05 * (isSlotB ? profile.perturbationB : profile.perturbationA), 0.44, 0.56), 3),
      },
    };
  }

  return config;
}

/**
 * 轮次个性化未见工况正式启用时间点（UTC 2026-12-29T06:00:00Z）：
 * 仅早于该时间点创建的存量报告允许静态 seed 17/29 历史兼容；新报告一律严格核验轮次派生种子与对应物理扰动。
 */
export const PERSONALIZED_SCENARIO_ROLLOUT_MS = Date.UTC(2026, 11, 29, 6, 0, 0);

export interface ValidationSeedRoundContext {
  courseKey: VesselCourseKey;
  roundKey?: string | null;
  /** 仅历史存量报告（createdAt < PERSONALIZED_SCENARIO_ROLLOUT_MS）或纯前端历史展示可置为 true。 */
  allowLegacyStatic?: boolean;
}

function matchesPersonalizedPhysicalPerturbation(
  courseKey: VesselCourseKey,
  slot: 17 | 29,
  profile: PersonalizedScenarioProfile,
  config: VesselSessionConfiguration,
): boolean {
  const isSlotB = slot === 29;
  const tol = 1e-4;
  if (courseKey === 'lng') {
    const base = isSlotB ? 0.95 : 0.7;
    const delta = isSlotB ? 0.02 * profile.perturbationB : 0.03 * profile.perturbationA;
    const expected = roundTo(clamp(base + delta, 0.66, 0.96), 3);
    return typeof config.loadingRatio === 'number' && Math.abs(config.loadingRatio - expected) <= tol;
  }
  if (courseKey === 'container') {
    const base = isSlotB ? 0.8 : 0.35;
    const delta = 0.03 * (isSlotB ? profile.perturbationB : profile.perturbationA);
    const expected = roundTo(clamp(base + delta, 0.32, 0.84), 3);
    return typeof config.loadingRatio === 'number' && Math.abs(config.loadingRatio - expected) <= tol;
  }
  if (courseKey === 'icebreaker') {
    const base = isSlotB ? 0.75 : 0.45;
    const delta = 0.03 * (isSlotB ? profile.perturbationB : profile.perturbationA);
    const expected = roundTo(clamp(base + delta, 0.4, 0.8), 3);
    return typeof config.ice?.thicknessM === 'number' && Math.abs(config.ice.thicknessM - expected) <= tol;
  }
  if (courseKey === 'dredger') {
    const baseHs = 0.5;
    const delta = 0.05 * (isSlotB ? profile.perturbationB : profile.perturbationA);
    const expected = roundTo(clamp(baseHs + delta, 0.44, 0.56), 3);
    const actualHs = config.environmentOverrides?.wave?.hs_m;
    return typeof actualHs === 'number' && Math.abs(actualHs - expected) <= tol;
  }
  return true;
}

/**
 * 判断运行是否命中未见验证槽位（17=工况甲，29=工况乙）。
 * - 无 roundKey 时（历史单元测试）：仅接受真实静态种子 configuration.seed === slot；
 * - 有 roundKey 时（生产轮次）：
 *   1) 仅当 allowLegacyStatic === true（升级前存量报告）才放行无矛盾的静态 17/29；
 *   2) 否则严格按 (courseKey, roundKey) 重新派生预期种子并逐项核对对应个性化物理扰动（装载率/冰厚/有效波高）。
 */
export function matchesValidationSeedSlot(
  run: Pick<VesselRunSummary, 'configuration' | 'courseSettings'>,
  slot: 17 | 29,
  roundContext?: ValidationSeedRoundContext,
): boolean {
  const declaredSlot = run.courseSettings?.validationSeed;
  const cleanRoundKey = roundContext?.roundKey?.trim();
  if (!cleanRoundKey) {
    return run.configuration.seed === slot;
  }
  if (run.configuration.seed === 17 || run.configuration.seed === 29) {
    if (!roundContext?.allowLegacyStatic) return false;
    if ((declaredSlot === 17 || declaredSlot === 29) && declaredSlot !== run.configuration.seed) {
      return false;
    }
    return run.configuration.seed === slot;
  }
  const profile = derivePersonalizedScenarioProfile(roundContext!.courseKey, cleanRoundKey);
  const expectedSeed = slot === 17 ? profile.seedA : profile.seedB;
  if (run.configuration.seed !== expectedSeed || declaredSlot !== slot) {
    return false;
  }
  return matchesPersonalizedPhysicalPerturbation(roundContext!.courseKey, slot, profile, run.configuration);
}

/**
 * 校验两次未见工况运行覆盖了槽位 17 与 29，且实际使用了两个不同的随机种子。
 */
export function coversBothValidationSlots(
  runs: ReadonlyArray<Pick<VesselRunSummary, 'configuration' | 'courseSettings'>>,
  predicate?: (run: Pick<VesselRunSummary, 'configuration' | 'courseSettings'>) => boolean,
  roundContext?: ValidationSeedRoundContext,
): boolean {
  const slotA = runs.filter((run) => matchesValidationSeedSlot(run, 17, roundContext) && (!predicate || predicate(run)));
  const slotB = runs.filter((run) => matchesValidationSeedSlot(run, 29, roundContext) && (!predicate || predicate(run)));
  if (slotA.length === 0 || slotB.length === 0) return false;
  return slotA.some((a) => slotB.some((b) => a.configuration.seed !== b.configuration.seed));
}

function relativeDiff(x: number, y: number, absFloor: number): number {
  const denom = Math.max(Math.abs(x), Math.abs(y), absFloor);
  return Math.abs(x - y) / denom;
}

/**
 * 检验综合对比步骤中第二方案相对基线是否具有实质参数变化，
 * 阻断仅将 Kp/Ki/Kd/倍率微调 0.001 以绕过字符串签名校验的刷分行为。
 */
export function hasSubstantiveDestroyerPidDelta(
  baseline: VesselRunSummary,
  candidate: VesselRunSummary,
): boolean {
  const b = baseline.finalInput ?? baseline.initialInput;
  const c = candidate.finalInput ?? candidate.initialInput;
  if (b.controlMode !== c.controlMode) return true;
  if ((b.derivativeFilterTauS ?? 0.2) !== (c.derivativeFilterTauS ?? 0.2)) return true;
  if ((b.headingIntegralTracking?.enabled ?? true) !== (c.headingIntegralTracking?.enabled ?? true)) return true;
  return (
    relativeDiff(b.pid.kp, c.pid.kp, 0.05) >= 0.05 ||
    relativeDiff(b.pid.kd, c.pid.kd, 0.5) >= 0.05 ||
    relativeDiff(b.pid.ki, c.pid.ki, 0.002) >= 0.08 ||
    relativeDiff(b.headingIntegralTracking?.timeS ?? 1, c.headingIntegralTracking?.timeS ?? 1, 0.2) >= 0.1
  );
}

/**
 * 检验集装箱船第 18 步单维度修订是否具备实质调节幅度，阻断连续倍率/滤波/前视微调 0.001 刷分。
 */
export function hasSubstantiveContainerDelta(
  baseline: VesselRunSummary,
  candidate: VesselRunSummary,
): boolean {
  const b = baseline.courseSettings ?? {};
  const c = candidate.courseSettings ?? {};
  // 离散结构变化直接放行
  if (
    JSON.stringify(b.modelIds) !== JSON.stringify(c.modelIds)
    || b.antiWindup !== c.antiWindup
    || b.bumpless !== c.bumpless
    || b.schedulingEnabled !== c.schedulingEnabled
  ) {
    return true;
  }
  if (Array.isArray(b.segmentSpeedsMps) && Array.isArray(c.segmentSpeedsMps)
    && JSON.stringify(b.segmentSpeedsMps) !== JSON.stringify(c.segmentSpeedsMps)) {
    const cSpeeds = c.segmentSpeedsMps;
    const maxDelta = b.segmentSpeedsMps.reduce((best: number, val: unknown, idx: number) => {
      const n1 = Number(val);
      const n2 = Number(cSpeeds[idx]);
      return Number.isFinite(n1) && Number.isFinite(n2) ? Math.max(best, Math.abs(n1 - n2)) : best;
    }, 0);
    return maxDelta >= 0.15 - 1e-6;
  }
  const numericChecks: Array<[string, number, number]> = [
    ['kpMultiplier', 0.1, 0.05],
    ['tiMultiplier', 0.1, 0.05],
    ['filterTauS', 0.5, 0.08],
    ['losLookaheadM', 20, 0.05],
  ];
  return numericChecks.some(([key, floor, minRel]) => {
    const v1 = Number(b[key]);
    const v2 = Number(c[key]);
    return Number.isFinite(v1) && Number.isFinite(v2) && relativeDiff(v1, v2, floor) >= minRel;
  });
}

/**
 * 检验破冰船第 18 步策略修正是否具备实质幅度，阻断 0.001 微调绕过签名对比。
 */
export function hasSubstantiveIcebreakerDelta(
  baseline: VesselRunSummary,
  candidate: VesselRunSummary,
): boolean {
  const bIn = baseline.finalInput ?? baseline.initialInput;
  const cIn = candidate.finalInput ?? candidate.initialInput;
  const bSet = baseline.courseSettings ?? {};
  const cSet = candidate.courseSettings ?? {};
  // 离散结构或模型选择变化直接放行
  if (
    bIn.controlMode !== cIn.controlMode
    || Boolean(bIn.iceHeadingSchedule) !== Boolean(cIn.iceHeadingSchedule)
    || baseline.designStudentModelId !== candidate.designStudentModelId
    || bSet.rampS !== cSet.rampS
    || bSet.scheduling !== cSet.scheduling
    || bSet.integralEnabled !== cSet.integralEnabled
    || bSet.iceModelId !== cSet.iceModelId
    || bSet.filterTauS !== cSet.filterTauS
  ) {
    return true;
  }
  // 破冰船第 18 步明确允许修改航向参考补偿（headingBiasDeg，实质门槛 ≥ 1°）与对水航速参考（speedReferenceMps，实质门槛 ≥ 0.1 m/s，含浮点容差）
  const bBias = Number(bSet.headingBiasDeg ?? bIn.targetHeadingDeg ?? 0);
  const cBias = Number(cSet.headingBiasDeg ?? cIn.targetHeadingDeg ?? 0);
  if (Number.isFinite(bBias) && Number.isFinite(cBias) && Math.abs(bBias - cBias) >= 1.0 - 1e-6) {
    return true;
  }
  const bSpeedRef = Number(bSet.speedReferenceMps ?? bIn.longitudinal?.referenceMps ?? 0);
  const cSpeedRef = Number(cSet.speedReferenceMps ?? cIn.longitudinal?.referenceMps ?? 0);
  if (Number.isFinite(bSpeedRef) && Number.isFinite(cSpeedRef) && Math.abs(bSpeedRef - cSpeedRef) >= 0.1 - 1e-6) {
    return true;
  }
  const bNums = [
    bIn.pid.kp,
    bIn.pid.ki,
    bIn.pid.kd,
    bIn.derivativeFilterTauS ?? 0.2,
    Number(bSet.kpMultiplier ?? 1),
    Number(bSet.kdMultiplier ?? 1),
    Number(bSet.integralTimeS ?? 100),
  ];
  const cNums = [
    cIn.pid.kp,
    cIn.pid.ki,
    cIn.pid.kd,
    cIn.derivativeFilterTauS ?? 0.2,
    Number(cSet.kpMultiplier ?? 1),
    Number(cSet.kdMultiplier ?? 1),
    Number(cSet.integralTimeS ?? 100),
  ];
  const floors = [0.05, 0.002, 0.5, 0.05, 0.1, 0.1, 5];
  return bNums.some((v1, idx) => {
    const v2 = cNums[idx]!;
    return Number.isFinite(v1) && Number.isFinite(v2) && relativeDiff(v1, v2, floors[idx]!) >= 0.05;
  });
}
