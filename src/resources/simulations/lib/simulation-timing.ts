/**
 * 仿真时间推进策略
 *
 * 目标：
 * - 在高倍率（如 8x）下保持可感知加速
 * - 避免切后台/卡顿后出现超大单帧步长导致数值不稳定
 */

export const SIMULATION_FIXED_STEP_SECONDS = 1 / 60;
export const SIMULATION_MAX_SUB_STEPS = 120;
export const SIMULATION_MAX_BATCH_SECONDS = 1.0;

const MAX_REAL_FRAME_DELTA_SECONDS = 0.25;

export interface SimulationInputRampWindow {
  readonly startS: number;
  readonly endS: number;
  readonly maxStepS?: number;
}

export interface SimulationInputSchedule {
  readonly eventTimesS?: readonly number[];
  readonly ramps?: readonly SimulationInputRampWindow[];
}

export interface AdaptiveBatchPlan {
  /** 本帧允许单次调用底层步进器的时间片长度（秒），0 表示无需推进。 */
  readonly stepS: number;
  /** 未消耗的时间预算结转到下一帧，避免跨越事件边界时丢时间或漂移。 */
  readonly carryS: number;
}

function clampRealFrameDelta(deltaSeconds: number): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return 0;
  }
  return Math.min(deltaSeconds, MAX_REAL_FRAME_DELTA_SECONDS);
}

function sanitizeSpeedScale(speedScale: number): number {
  if (!Number.isFinite(speedScale) || speedScale <= 0) {
    return 1;
  }
  return speedScale;
}

export function getSimulationDeltaFromMilliseconds(
  nowMs: number,
  lastMs: number,
  speedScale: number
): number {
  if (!Number.isFinite(lastMs) || lastMs <= 0) {
    return 0;
  }
  const realDeltaSeconds = (nowMs - lastMs) / 1000;
  return clampRealFrameDelta(realDeltaSeconds) * sanitizeSpeedScale(speedScale);
}

export function getSimulationDeltaFromSeconds(
  nowSeconds: number,
  lastSeconds: number,
  speedScale: number
): number {
  if (!Number.isFinite(lastSeconds) || lastSeconds <= 0) {
    return 0;
  }
  const realDeltaSeconds = nowSeconds - lastSeconds;
  return clampRealFrameDelta(realDeltaSeconds) * sanitizeSpeedScale(speedScale);
}

/**
 * 速率自适应单帧批处理规划：
 * 每帧最多调用 1 次底层 `Session::advance(stepS)`（0 < stepS <= 1.0 s），
 * 在保证离散事件零跨越与斜坡控制输入精细分段的同时，将剩余预算通过 `carryS` 结转到下一帧。
 */
export function planAdaptiveBatchStep({
  currentTimeS,
  durationS,
  budgetS,
  speedScale,
  schedule,
}: {
  readonly currentTimeS: number;
  readonly durationS: number;
  readonly budgetS: number;
  readonly speedScale: number;
  readonly schedule?: SimulationInputSchedule;
}): AdaptiveBatchPlan {
  const remaining = Math.max(0, durationS - currentTimeS);
  if (!Number.isFinite(budgetS) || budgetS <= 1e-9 || remaining <= 1e-8) {
    return { stepS: 0, carryS: 0 };
  }

  const BOUNDARY_EPS = 1e-5;
  const PHYSICS_CROSS_STEP = 1 / 120 + 1e-6;
  let nextBoundary = durationS;
  let crossBoundaryNow = false;
  const inspectBoundary = (boundary: number) => {
    const delta = boundary - currentTimeS;
    if (delta > BOUNDARY_EPS) {
      if (boundary < nextBoundary) nextBoundary = boundary;
    } else if (delta > 0) {
      // 当前时刻距边界不足 0.01ms（如定步长整数倍浮点尾差 59.99999999999999）：
      // 仅推进 1 个底层 120Hz 物理步以越过边界，绝不整批（如 0.25~1.0s）跨越事件。
      crossBoundaryNow = true;
    }
  };

  if (schedule?.eventTimesS) {
    for (const eventTime of schedule.eventTimesS) {
      inspectBoundary(eventTime);
    }
  }

  let inActiveRamp = false;
  let rampMaxStep = SIMULATION_MAX_BATCH_SECONDS;
  if (schedule?.ramps) {
    for (const ramp of schedule.ramps) {
      inspectBoundary(ramp.startS);
      inspectBoundary(ramp.endS);
      if (ramp.startS - BOUNDARY_EPS <= currentTimeS && currentTimeS < ramp.endS - BOUNDARY_EPS) {
        inActiveRamp = true;
        const span = Math.max(0.05, ramp.endS - ramp.startS);
        const cap = ramp.maxStepS ?? Math.max(0.05, Math.min(0.15, span / 20));
        rampMaxStep = Math.min(rampMaxStep, cap, Math.max(PHYSICS_CROSS_STEP, ramp.endS - currentTimeS));
      }
    }
  }

  const maxStep = Math.min(
    SIMULATION_MAX_BATCH_SECONDS,
    remaining,
    Math.max(0, nextBoundary - currentTimeS),
    inActiveRamp ? rampMaxStep : SIMULATION_MAX_BATCH_SECONDS,
    crossBoundaryNow ? PHYSICS_CROSS_STEP : SIMULATION_MAX_BATCH_SECONDS,
  );
  if (maxStep <= 1e-9) {
    return { stepS: 0, carryS: 0 };
  }

  const stepS = Math.min(budgetS, maxStep);
  const carryCap = inActiveRamp
    ? Math.min(0.15, maxStep)
    : Math.min(SIMULATION_MAX_BATCH_SECONDS, MAX_REAL_FRAME_DELTA_SECONDS * sanitizeSpeedScale(speedScale));
  const carryS = remaining - stepS <= 1e-8 ? 0 : Math.min(carryCap, Math.max(0, budgetS - stepS));
  return { stepS, carryS };
}
