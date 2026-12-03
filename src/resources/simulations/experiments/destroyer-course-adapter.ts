import type { PIDGains } from '../core/types';
import { DEFAULT_PID_GAINS } from '../core/constants';
import type { VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { VesselCourseAdapter } from './course-adapter';
import {
  DESTROYER_COURSE_STEPS,
  destroyerCourseCommands,
  destroyerCourseVariants,
} from './destroyer-course';
import { destroyerCourseTraceSamples } from './destroyer-experiment';
import { headingControllerSignature, validateDestroyerCourseEvidence } from './destroyer-evidence';
import { designStudentHeadingController, forecastDestroyerClosedLoop } from './student-analysis';

export interface DestroyerCourseSettings {
  variant: string;
  controlMode: VesselSessionInput['controlMode'];
  pid: PIDGains;
  manualRudderDeg: number;
  derivativeFilterTauS: 0 | 0.2 | 1 | 3;
  integralTrackingEnabled: boolean;
  integralTrackingTimeS: number;
  controllerSourceRunId: string;
  predictionActuatorId: string;
  kpMultiplier?: number;
}

export function destroyerDefaultSettings(sequence: number): DestroyerCourseSettings {
  const step = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
  const variants = destroyerCourseVariants(sequence);
  return {
    variant: variants[0]?.value ?? '',
    controlMode: step.controlMode,
    pid: { ...DEFAULT_PID_GAINS },
    manualRudderDeg: 0,
    derivativeFilterTauS: 0.2,
    integralTrackingEnabled: true,
    integralTrackingTimeS: 1,
    controllerSourceRunId: '',
    predictionActuatorId: '',
  };
}

export const destroyerCourseAdapter: VesselCourseAdapter<DestroyerCourseSettings> = {
  courseKey: 'destroyer',
  experimentKey: 'destroyer-course',
  steps: DESTROYER_COURSE_STEPS,
  defaultSettings: destroyerDefaultSettings,
  restoreSettings(value, sequence) {
    const defaults = destroyerDefaultSettings(sequence);
    const partial = (value && typeof value === 'object' ? value : {}) as Partial<DestroyerCourseSettings>;
    const step = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
    const mode = partial.controlMode && step.allowedModes.includes(partial.controlMode)
      ? partial.controlMode
      : defaults.controlMode;
    const filter = [0, 0.2, 1, 3].includes(Number(partial.derivativeFilterTauS))
      ? (Number(partial.derivativeFilterTauS) as 0 | 0.2 | 1 | 3)
      : defaults.derivativeFilterTauS;
    const rawPid = partial.pid;
    const pid: PIDGains = {
      kp: typeof rawPid?.kp === 'number' && Number.isFinite(rawPid.kp) && rawPid.kp >= 0 ? rawPid.kp : defaults.pid.kp,
      ki: typeof rawPid?.ki === 'number' && Number.isFinite(rawPid.ki) && rawPid.ki >= 0 ? rawPid.ki : defaults.pid.ki,
      kd: typeof rawPid?.kd === 'number' && Number.isFinite(rawPid.kd) && rawPid.kd >= 0 ? rawPid.kd : defaults.pid.kd,
    };
    const trackingTimeS = typeof partial.integralTrackingTimeS === 'number'
      && Number.isFinite(partial.integralTrackingTimeS)
      && partial.integralTrackingTimeS >= 0.05
      && partial.integralTrackingTimeS <= 100
      ? partial.integralTrackingTimeS
      : defaults.integralTrackingTimeS;
    const variants = destroyerCourseVariants(sequence);
    const variant = typeof partial.variant === 'string' && variants.some((v) => v.value === partial.variant)
      ? partial.variant
      : defaults.variant;
    return {
      variant,
      controlMode: mode,
      pid: { ...pid, ki: Math.min(pid.ki, pid.kp / 30) },
      manualRudderDeg: typeof partial.manualRudderDeg === 'number' && Number.isFinite(partial.manualRudderDeg)
        ? Math.max(-35, Math.min(35, partial.manualRudderDeg))
        : 0,
      derivativeFilterTauS: filter,
      integralTrackingEnabled: typeof partial.integralTrackingEnabled === 'boolean'
        ? partial.integralTrackingEnabled
        : defaults.integralTrackingEnabled,
      integralTrackingTimeS: trackingTimeS,
      controllerSourceRunId: typeof partial.controllerSourceRunId === 'string' ? partial.controllerSourceRunId : '',
      predictionActuatorId: typeof partial.predictionActuatorId === 'string' ? partial.predictionActuatorId : '',
      ...(typeof partial.kpMultiplier === 'number' && Number.isFinite(partial.kpMultiplier) && partial.kpMultiplier > 0
        ? { kpMultiplier: partial.kpMultiplier }
        : {}),
    };
  },
  configuration(sequence, settings) {
    const step = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
    const variants = destroyerCourseVariants(sequence);
    const activeVariant = variants.find((v) => v.value === settings.variant) ?? variants[0];
    if (!activeVariant) return structuredClone(step.configuration);
    return {
      ...structuredClone(step.configuration),
      ...structuredClone(activeVariant.configuration),
    };
  },
  inputSchedule(sequence) {
    const step = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
    return { eventTimesS: step.events.map((event) => event.timeS) };
  },
  input(sequence, settings, initial, frame) {
    const step = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
    const commands = destroyerCourseCommands(step, frame.timeS);
    const scriptedRudder = step.events.some((event) => event.rudderDeg !== undefined) ? commands.rudderDeg : null;
    const rudderDeg = scriptedRudder ?? settings.manualRudderDeg;
    const mode = settings.controlMode;
    return {
      ...initial,
      controlMode: mode,
      pid: {
        kp: settings.pid.kp,
        ki: mode === 'pid' ? settings.pid.ki : 0,
        kd: mode === 'pd' || mode === 'pid' ? settings.pid.kd : 0,
      },
      targetHeadingDeg: commands.headingDeg,
      derivativeFilterTauS: settings.derivativeFilterTauS,
      headingIntegralTracking: {
        enabled: settings.integralTrackingEnabled,
        timeS: settings.integralTrackingTimeS,
      },
      feedback: 'measurement',
      actuators: {
        ...initial.actuators,
        surfaces: initial.actuators.surfaces.map((surface) => ({
          ...surface,
          angle_rad: (rudderDeg * Math.PI) / 180,
        })),
      },
    };
  },
  traceSamples: destroyerCourseTraceSamples,
  validateEvidence: (step, evidence) =>
    validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[step.sequence - 1], {
      ...evidence,
      designKp: (model) => designStudentHeadingController(model).kp,
    }),
  validateBeforeStart(scopeKey, sequence, settings, models, designModelId, runs) {
    const step = DESTROYER_COURSE_STEPS[sequence - 1];
    if (!step) return null;
    if (sequence >= 9) {
      const model = models.find(
        (item) =>
          item.scopeKey === scopeKey &&
          item.id === designModelId &&
          item.channel === 'rudder-to-yaw' &&
          item.payload.structure.kind === 'nomoto1' &&
          Number(item.payload.operatingPoint.speedMps) === 8,
      );
      if (!model) {
        return '请先在下方选择本人冻结的 8 m/s 一阶船体模型，生成控制设计建议与可调范围。';
      }
      const design = designStudentHeadingController(model);
      if (sequence === 9 && ![0.5, 1, 2].some((ratio) => Math.abs(settings.pid.kp / design.kp - ratio) < 1e-6)) {
        return '请先在比例增益对比中选择建议值的 0.5、1 或 2 倍，再开始本组运行。';
      }
      if (
        settings.pid.kp < design.kpMinimum ||
        settings.pid.kp > design.kpMaximum ||
        (settings.controlMode !== 'p' && (settings.pid.kd < 0 || settings.pid.kd > design.kdMaximum)) ||
        (settings.controlMode === 'pid' && (settings.pid.ki < 0 || settings.pid.ki > settings.pid.kp / 30))
      ) {
        return '当前控制参数超出本步基于辨识模型的允许范围，请调整后再运行。';
      }
    }
    if (sequence === 18 || sequence === 19) {
      const sourceRun = (runs ?? []).find(
        (run) =>
          run.scopeKey === scopeKey &&
          run.id === settings.controllerSourceRunId &&
          [16, 17].includes(run.stepSequence) &&
          run.lastTimeS >= 600,
      );
      if (!sourceRun) {
        return '请先选择第16步或第17步保存的控制方案。';
      }
      const sourceSig = headingControllerSignature(sourceRun.finalInput ?? sourceRun.initialInput);
      const currentSig = headingControllerSignature({
        controlMode: settings.controlMode,
        pid: {
          kp: settings.pid.kp,
          ki: settings.controlMode === 'pid' ? settings.pid.ki : 0,
          kd: settings.controlMode === 'pd' || settings.controlMode === 'pid' ? settings.pid.kd : 0,
        },
        targetHeadingDeg: 0,
        derivativeFilterTauS: settings.derivativeFilterTauS,
        headingIntegralTracking: {
          enabled: settings.integralTrackingEnabled,
          timeS: settings.integralTrackingTimeS,
        },
        feedback: 'measurement',
        actuators: { shafts: [], surfaces: [] },
      });
      if (sourceSig !== currentSig) {
        return '未见工况验证需要保持第16或第17步的完整控制参数，请重新引用该方案。';
      }
    }
    return null;
  },
  controllerSourceRunId: (settings) => settings.controllerSourceRunId || undefined,
  requiresForecast: (sequence) => sequence === 10,
  forecast(scopeKey, runId, sequence, _configuration, _durationS, input, _frame, model, settings, models) {
    const actuator = models.find(
      (item) =>
        item.id === settings.predictionActuatorId &&
        item.channel === 'rudder-servo' &&
        item.scopeKey === scopeKey,
    );
    if (!actuator) {
      throw new Error('请先选择本人冻结的舵机模型，再冻结独立闭环预测。');
    }
    return forecastDestroyerClosedLoop(
      scopeKey,
      runId,
      DESTROYER_COURSE_STEPS[sequence - 1],
      input,
      model,
      actuator,
    );
  },
};
