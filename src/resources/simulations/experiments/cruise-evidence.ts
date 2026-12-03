import type { VesselCruiseComfort } from '@/lib/control-engine/vessel-session';
import type { VesselSample } from '../simulations/vessel-experiment';
import type { VesselCourseEvidence } from './course-adapter';
import { CRUISE_COURSE_STEPS, cruiseStudentRollModel, type CruiseCourseStep } from './cruise-course';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import type { VesselRunEvidence } from '@/features/simulations/run-evidence';

function condition(run: VesselRunSummary, variable?: 'speed') {
  const config = { ...run.configuration };
  if (variable === 'speed') delete config.initialWaterSpeedMps;
  return JSON.stringify(config);
}

function scheme(
  run: VesselRunSummary,
  variable?:
    | 'finsEnabled'
    | 'dampingRatio'
    | 'lowPassCutoffHz'
    | 'notch'
    | 'headingRampS'
    | 'speedMps'
    | 'resonanceRatio',
) {
  const settings = { ...run.courseSettings };
  if (variable === 'notch') {
    delete settings.notchEnabled;
    delete settings.notchCenterHz;
    delete settings.notchBandwidthHz;
  } else if (variable) delete settings[variable];
  return JSON.stringify([run.designStudentModelId, settings, run.initialInput.pid]);
}

export function validateCruiseCourseEvidence(
  step: CruiseCourseStep,
  evidence: VesselCourseEvidence,
): string | null {
  const { runs, models, comparisons, answers } = evidence;
  const complete = (run: VesselRunSummary) =>
    run.stoppedAtMs !== null &&
    run.stopReason !== 'failure' &&
    run.lastTimeS + 1e-7 >= (CRUISE_COURSE_STEPS[run.stepSequence - 1]?.runDurationS ?? Infinity);
  const own = runs.filter((run) => run.stepSequence === step.sequence && complete(run));
  const rollModels = models.filter(
    (model) => model.channel === 'fin-to-roll' && model.payload.structure.kind === 'roll_oscillator',
  );
  if (
    step.sequence !== 20 &&
    (!answers.prediction?.trim() || !answers.observation?.trim() || !answers.interpretation?.trim())
  )
    return '请保存运行前预测、本人观察，并解释因果关系与模型边界。';
  if (step.stepKind === 'run' && own.length < step.minimumRuns)
    return `本步需要至少${step.minimumRuns}次完整独立运行。`;
  if (
    step.finControl &&
    own.some(
      (run) =>
        !rollModels.some((model) => {
          if (
            model.id !== run.designStudentModelId ||
            model.createdAtMs > run.createdAtMs ||
            model.payload.structure.kind !== 'roll_oscillator' ||
            model.payload.structure.control_gain <= 0
          )
            return false;
          if (
            !Number.isFinite(Number(model.payload.operatingPoint.rollInertiaKgM2)) ||
            Number(model.payload.operatingPoint.rollInertiaKgM2) <= 0
          )
            return false;
          const expected = cruiseStudentRollModel(model),
            actual = run.initialInput.cruiseFins?.model;
          return (
            expected.inertiaKgM2 === actual?.inertiaKgM2 &&
            expected.dampingNmSRad === actual?.dampingNmSRad &&
            expected.stiffnessNmRad === actual?.stiffnessNmRad
          );
        }),
    )
  )
    return '请使用在运行开始前已冻结的本人自由衰减与鳍控制效能模型。';
  if ([2, 3].includes(step.sequence)) {
    const stepModels = rollModels.filter(
      (model) =>
        model.payload.trainingRuns.some((window) => own.some((run) => run.id === window.runRef)) &&
        (step.sequence !== 3 ||
          (model.payload.structure.kind === 'roll_oscillator' && model.payload.structure.control_gain > 0)),
    );
    if (stepModels.length === 0) {
      return step.sequence === 2
        ? '请从本人第2步记录辨识并冻结固有频率与阻尼。'
        : '请引用本人自由衰减和本步脉冲记录，辨识并冻结鳍控制效能。';
    }
    const hasValidPeriod = stepModels.some((model) => {
      if (model.payload.structure.kind !== 'roll_oscillator' || model.payload.structure.natural_freq_rad_s <= 0) {
        return false;
      }
      const periodS = (2 * Math.PI) / model.payload.structure.natural_freq_rad_s;
      return Number.isFinite(periodS) && periodS >= 3.72 && periodS <= 23;
    });
    if (!hasValidPeriod) {
      return '已冻结模型的横摇固有周期 T 超出合理范围（3.72–23.0 s），请在「评估」页签将分析窗口调至主自由衰减振荡段（建议 0–150 s）重新辨识并冻结。';
    }
  }
  if (
    step.sequence === 4 &&
    !comparisons.some(
      (comparison) =>
        comparison.mode === 'hull_model' &&
        comparison.actualSampleCount > 0 &&
        own.some(
          (run) =>
            run.id === comparison.runId &&
            rollModels.some(
              (model) =>
                model.id === comparison.modelId &&
                model.createdAtMs <= run.createdAtMs &&
                model.payload.structure.kind === 'roll_oscillator' &&
                model.payload.structure.control_gain > 0 &&
                !model.payload.trainingRuns.some((window) => window.runRef === run.id),
            ),
        ),
    )
  )
    return '请保存本步独立横摇模型对照。';
  if (
    step.sequence === 6 &&
    !own.some((reference) =>
      [0.7, 1, 1.3].every((ratio) =>
        own.some(
          (run) =>
            run.courseSettings?.resonanceRatio === ratio &&
            scheme(run, 'resonanceRatio') === scheme(reference, 'resonanceRatio'),
        ),
      ),
    )
  )
    return '请保留本人固有周期的.7、1与1.3倍三次规则波运行。';
  if ([7, 13].includes(step.sequence)) {
    const speeds = step.sequence === 7 ? [0, 2, 8] : [4, 8, 10];
    if (
      !own.some((reference) =>
        speeds.every((speed) =>
          own.some(
            (run) =>
              run.configuration.initialWaterSpeedMps === speed &&
              condition(run, 'speed') === condition(reference, 'speed') &&
              scheme(run, 'speedMps') === scheme(reference, 'speedMps'),
          ),
        ),
      )
    )
      return '请固定其余条件和控制方案，保留本步三个指定航速的完整运行。';
  }
  if ([9, 10, 12, 14, 15].includes(step.sequence)) {
    const variable =
      step.sequence === 9
        ? 'finsEnabled'
        : step.sequence === 10
          ? 'dampingRatio'
          : step.sequence === 12
            ? 'headingRampS'
            : step.sequence === 14
              ? 'lowPassCutoffHz'
              : 'notch';
    if (
      !own.some((a, i) =>
        own
          .slice(i + 1)
          .some(
            (b) =>
              condition(a) === condition(b) &&
              scheme(a, variable) === scheme(b, variable) &&
              scheme(a) !== scheme(b),
          ),
      )
    )
      return '请固定其余条件，保留本步要求的单因素完整对照。';
    if (
      step.sequence === 10 &&
      ![0.3, 0.7].every((ratio) => own.some((run) => run.initialInput.cruiseFins?.dampingRatio === ratio))
    )
      return '本步需要比较.3与.7目标阻尼比。';
  }
  if (
    step.sequence === 17 &&
    !own.some((run) =>
      runs.some(
        (source) =>
          source.stepSequence === 16 &&
          complete(source) &&
          condition(source) === condition(run) &&
          [
            'headingRampS',
            'dampingRatio',
            'stiffnessFraction',
            'lowPassCutoffHz',
            'notchEnabled',
            'notchCenterHz',
            'notchBandwidthHz',
          ].filter(
            (key) =>
              JSON.stringify(source.courseSettings?.[key]) !== JSON.stringify(run.courseSettings?.[key]),
          ).length === 1 &&
          source.designStudentModelId === run.designStudentModelId,
      ),
    )
  )
    return '请在第16步相同工况下只调整一项策略，保留两客点比较。';
  if (
    step.sequence === 18 &&
    !own.some((run) =>
      runs.some(
        (source) =>
          [16, 17].includes(source.stepSequence) && complete(source) && scheme(source) === scheme(run),
      ),
    )
  )
    return '请保持已冻结的联合方案，验证不同波谱。';
  if (
    step.sequence === 19 &&
    !own.some((run) =>
      runs.some((source) => {
        if (![16, 17].includes(source.stepSequence) || !complete(source)) return false;
        const sourceSettings = { ...source.courseSettings };
        const faultSettings = { ...run.courseSettings };
        delete sourceSettings.faultStrategy;
        delete faultSettings.faultStrategy;
        return (
          source.designStudentModelId === run.designStudentModelId &&
          JSON.stringify(sourceSettings) === JSON.stringify(faultSettings)
        );
      }),
    )
  )
    return '请引用第16或17步已冻结的联合方案，再选择故障后的保持、减速或延长转向策略。';
  if (step.sequence === 20) {
    if (new Set(runs.filter(complete).map((run) => run.id)).size < 5)
      return '报告需要引用至少五次本人完整运行及两个客点的实际指标。';
    const selected = new Map(runs.filter(complete).map((run) => [run.id, run]));
    const hasSelectedValidation = comparisons.some((comparison) => {
      const validation = selected.get(comparison.runId);
      if (validation?.stepSequence !== 4 || comparison.mode !== 'hull_model'
        || comparison.purpose === 'forecast' || comparison.actualSampleCount <= 0) return false;
      return rollModels.some((model) => model.id === comparison.modelId
        && model.createdAtMs <= validation.createdAtMs
        && !model.payload.trainingRuns.some((window) => window.runRef === validation.id)
        && model.payload.trainingRuns.some((window) => selected.get(window.runRef)?.stepSequence === 3));
    });
    if (!hasSelectedValidation)
      return '请勾选第 3 步横摇辨识运行，以及使用该模型的第 4 步独立验证运行。';
    if (
      ['problem', 'identification', 'validation', 'comparison', 'revision', 'conclusion'].some(
        (key) => !answers[key]?.trim(),
      )
    )
      return '请完成报告六部分，并说明教学舒适性代理的适用范围。';
  }
  return null;
}

export interface CruiseRunObservation {
  rollPeakDeg: number | null;
  rollRmsDeg: number | null;
  msiPercent: number | null;
  finWorkMj: number | null;
  propulsionWorkMj: number | null;
  wearIntegralDeg: number | null;
  maxFinAbsDeg: number | null;
  finMomentSteadyNm: number | null;
  finMomentPeakNm: number | null;
  rollSteadyDeg: number | null;
  headingSettlingS: number | null;
  pax1AccelRms: number | null;
  pax1AccelPeak: number | null;
  pax1JerkRms: number | null;
  pax2AccelRms: number | null;
  pax2AccelPeak: number | null;
  pax2JerkRms: number | null;
}

const OBS_STORAGE_KEY = 'act-cruise-run-obs-v1';
const OBS_PERSIST_INTERVAL_MS = 2000;
const runObsCache = new Map<string, CruiseRunObservation>();
let storageHydrated = false;
let lastObsPersistMs = 0;

function hydrateObsCache(): void {
  if (storageHydrated || typeof window === 'undefined') return;
  storageHydrated = true;
  try {
    const raw = window.sessionStorage.getItem(OBS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, CruiseRunObservation>;
    for (const [id, entry] of Object.entries(parsed)) {
      if (entry && typeof entry === 'object' && !runObsCache.has(id)) runObsCache.set(id, entry);
    }
  } catch {
    // Ignore restricted storage environments.
  }
}

export function recordCruiseRunObservation(
  runId: string,
  obs: CruiseRunObservation,
  persistNow = false,
): void {
  if (!runId) return;
  hydrateObsCache();
  runObsCache.set(runId, obs);
  if (typeof window === 'undefined') return;
  const nowMs = Date.now();
  if (!persistNow && lastObsPersistMs > 0 && nowMs - lastObsPersistMs < OBS_PERSIST_INTERVAL_MS) {
    return;
  }
  lastObsPersistMs = nowMs;
  try {
    const entries = [...runObsCache.entries()].slice(-40);
    window.sessionStorage.setItem(OBS_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota or privacy errors.
  }
}

export function getCruiseRunObservation(runId: string): CruiseRunObservation | undefined {
  hydrateObsCache();
  return runObsCache.get(runId);
}

export function extractCruiseMetric(
  run: VesselRunSummary,
  key: keyof CruiseRunObservation,
  digits = 3,
): string | null {
  const val = getCruiseRunObservation(run.id)?.[key];
  return typeof val === 'number' && Number.isFinite(val) ? val.toFixed(digits) : null;
}

export function readCruiseEvidenceMetric(
  evidence: VesselRunEvidence,
  key: 'headingSettlingS' | 'rollPeakDeg' | 'rollRmsDeg' | 'finWorkMj' | 'propulsionWorkMj' | 'maxFinAbsDeg'
    | 'finMomentPeakNm' | 'pax1AccelRms' | 'pax1AccelPeak' | 'pax1JerkRms'
    | 'pax2AccelRms' | 'pax2AccelPeak' | 'pax2JerkRms' | 'paxPeakDifference' | 'msiPercent'
    | 'preFaultRollMean' | 'lateFaultRollMean' | 'postFaultRollPeakDeg' | 'momentSaturationPercent' | 'rightFinPeakDeg',
  digits: number,
): string | null {
  if (evidence.stoppedAtMs === null || evidence.stopReason === 'failure') return null;
  if (evidence.stepSequence >= 16 && evidence.stepSequence <= 19
    && evidence.lastTimeS + 1e-7 < (CRUISE_COURSE_STEPS[evidence.stepSequence - 1]?.runDurationS ?? Infinity)) return null;
  if (key === 'headingSettlingS') {
    const rampS = evidence.stepSequence === 11 ? 10 : evidence.courseSettings?.headingRampS;
    if (typeof rampS !== 'number') return null;
    const elapsed = cruiseHeadingSettlingTime(evidence.trace.map((point) => ({
      time: point.timeS,
      heading: point.truth.headingDeg,
    })), rampS);
    return elapsed === null ? '未达稳' : elapsed.toFixed(digits);
  }
  const comfort = evidence.cruiseComfort;
  if (key === 'preFaultRollMean' || key === 'lateFaultRollMean') {
    const start = key === 'preFaultRollMean' ? 120 : 540;
    const values = evidence.trace.filter((point) => point.timeS >= start && point.timeS < start + 60
      && Number.isFinite(point.truth.rollDeg)).map((point) => point.truth.rollDeg);
    return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(digits) : null;
  }
  if (key === 'postFaultRollPeakDeg') {
    const angles = evidence.trace.filter((point) => point.timeS >= 180 && point.timeS <= 600)
      .map((point) => Math.abs(point.truth.rollDeg)).filter(Number.isFinite);
    return angles.length ? angles.reduce((peak, angle) => Math.max(peak, angle), 0).toFixed(digits) : null;
  }
  if (key === 'rightFinPeakDeg' || key === 'momentSaturationPercent') {
    const start = evidence.stepSequence === 19 ? 180 : 120;
    const points = evidence.trace.filter((point) => point.timeS >= start && point.cruise);
    if (!points.length) return null;
    if (key === 'rightFinPeakDeg') {
      const angles = points.map((point) => Math.abs(point.truth.surfaceDeg[1])).filter(Number.isFinite);
      return angles.length ? angles.reduce((peak, angle) => Math.max(peak, angle), 0).toFixed(digits) : null;
    }
    const saturated = points.filter((point) => Math.abs(point.cruise!.requestedMomentNm) > point.cruise!.availableMomentNm + 1e-6);
    return (saturated.length / points.length * 100).toFixed(digits);
  }
  if (key === 'msiPercent') {
    const value = cruiseMsiPercent(comfort);
    return value === null ? null : value.toFixed(digits);
  }
  const firstPeak = comfort?.passengers[0]?.horizontalAccelerationPeakMps2;
  const secondPeak = comfort?.passengers[1]?.horizontalAccelerationPeakMps2;
  const observed = {
    rollPeakDeg: comfort?.rollPeakDeg,
    rollRmsDeg: comfort?.rollRmsDeg,
    finWorkMj: comfort ? comfort.finServoElectricWorkJ / 1e6 : null,
    propulsionWorkMj: comfort ? comfort.positivePropulsionWorkJ / 1e6 : null,
    pax1AccelRms: comfort?.passengers[0]?.horizontalAccelerationRmsMps2,
    pax1AccelPeak: comfort?.passengers[0]?.horizontalAccelerationPeakMps2,
    pax1JerkRms: comfort?.passengers[0]?.jerkRmsMps3,
    pax2AccelRms: comfort?.passengers[1]?.horizontalAccelerationRmsMps2,
    pax2AccelPeak: comfort?.passengers[1]?.horizontalAccelerationPeakMps2,
    pax2JerkRms: comfort?.passengers[1]?.jerkRmsMps3,
    paxPeakDifference: firstPeak !== undefined && secondPeak !== undefined ? Math.abs(secondPeak - firstPeak) : null,
  };
  let value: number | null | undefined;
  if (key === 'maxFinAbsDeg') {
    value = evidence.trace.length ? evidence.trace.reduce(
      (peak, point) => Math.max(peak, ...point.truth.surfaceDeg.map(Math.abs)), 0,
    ) : null;
  } else if (key === 'finMomentPeakNm') {
    const moments = evidence.trace.flatMap((point) => point.cruise ? [point.cruise.allocatedMomentNm] : []);
    value = moments.length ? moments.reduce((peak, moment) => Math.max(peak, Math.abs(moment)), 0) : null;
  } else {
    value = observed[key];
  }
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : null;
}

export function cruiseMsiPercent(comfort: VesselCruiseComfort | null | undefined): number | null {
  const passengerRms = comfort?.passengers.map((point) => point.horizontalAccelerationRmsMps2)
    .filter((value): value is number => value !== null && Number.isFinite(value)) ?? [];
  const acceleration = passengerRms.length ? Math.max(...passengerRms) : (comfort?.rollRmsDeg ?? 0) * 0.035;
  if (!passengerRms.length && comfort?.rollRmsDeg == null) return null;
  return Math.min(100, Math.max(0, 100 * (1 - Math.exp(-Math.pow(acceleration / 0.55, 1.6)))));
}

export function cruiseHeadingSettlingTime(
  samples: ReadonlyArray<{time: number; heading: number}>,
  rampS: number,
): number | null {
  const startS = 20;
  const rampEndS = startS + rampS;
  const last = samples.at(-1);
  // Require at least ten seconds continuously within 20° ± 1° after the ramp.
  if (!last || last.time < rampEndS + 10) return null;
  let entryS: number | undefined;
  let nextTime = last.time;
  for (let index = samples.length - 1; index >= 0; index -= 1) {
    const sample = samples[index];
    if (sample.time < rampEndS || nextTime - sample.time > 0.1
      || !Number.isFinite(sample.heading)
      || Math.abs(((sample.heading - 20 + 540) % 360) - 180) > 1) break;
    entryS = sample.time;
    nextTime = sample.time;
  }
  return entryS !== undefined && last.time - entryS >= 10 - 1e-8 ? entryS - startS : null;
}

export function readCruiseActuatorMoment(evidence: VesselRunEvidence): string | null {
  const value = evidence.trace.at(-1)?.dynamics?.external_components?.tau_actuator[3];
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(0) : null;
}

export function buildCruiseRunObservation(input: {
  comfort: VesselCruiseComfort | null;
  samples: VesselSample[];
  finAnglesDeg: [number, number];
  msiPercent: number | null;
  finWearIntegralDeg: number;
}): CruiseRunObservation {
  const { comfort, samples, finAnglesDeg, msiPercent, finWearIntegralDeg } = input;
  const rollVals = samples
    .map((s) => (Number.isFinite(s.values.roll) ? s.values.roll : s.values.actualRoll))
    .filter((v) => Number.isFinite(v));
  const finMomentVals = samples
    .map((s) => s.values.finMoment)
    .filter((v) => Number.isFinite(v));
  const windowRollVals = samples
    .filter((s) => s.time >= 120)
    .map((s) => (Number.isFinite(s.values.roll) ? s.values.roll : s.values.actualRoll))
    .filter((v) => Number.isFinite(v));
  const peakPool = windowRollVals.length >= 10 ? windowRollVals : rollVals;
  const fallbackPeak = peakPool.reduce((best, v) => Math.max(best, Math.abs(v)), 0);

  let headingSettlingS: number | null = null;
  const turnSamples = samples.filter((s) => s.time >= 20 && Number.isFinite(s.values.heading));
  if (turnSamples.length >= 5) {
    let settledIdx = -1;
    for (let i = turnSamples.length - 1; i >= 0; i -= 1) {
      if (Math.abs(turnSamples[i].values.heading - 20) > 1.0) break;
      settledIdx = i;
    }
    if (settledIdx >= 0 && settledIdx < turnSamples.length - 1) {
      headingSettlingS = Math.max(0, turnSamples[settledIdx].time - 20);
    }
  }

  const pax1 = comfort?.passengers[0];
  const pax2 = comfort?.passengers[1];
  return {
    rollPeakDeg: comfort?.rollPeakDeg ?? (peakPool.length > 0 ? fallbackPeak : null),
    rollRmsDeg: comfort?.rollRmsDeg ?? null,
    msiPercent,
    finWorkMj: comfort ? comfort.finServoElectricWorkJ / 1e6 : null,
    propulsionWorkMj: comfort ? comfort.positivePropulsionWorkJ / 1e6 : null,
    wearIntegralDeg: finWearIntegralDeg,
    maxFinAbsDeg: Math.max(Math.abs(finAnglesDeg[0]), Math.abs(finAnglesDeg[1])),
    finMomentSteadyNm: finMomentVals.length > 0 ? finMomentVals[finMomentVals.length - 1] : null,
    finMomentPeakNm: finMomentVals.length > 0 ? finMomentVals.reduce((m, v) => Math.max(m, Math.abs(v)), 0) : null,
    rollSteadyDeg: rollVals.length > 0 ? rollVals[rollVals.length - 1] : null,
    headingSettlingS,
    pax1AccelRms: pax1?.horizontalAccelerationRmsMps2 ?? null,
    pax1AccelPeak: pax1?.horizontalAccelerationPeakMps2 ?? null,
    pax1JerkRms: pax1?.jerkRmsMps3 ?? null,
    pax2AccelRms: pax2?.horizontalAccelerationRmsMps2 ?? null,
    pax2AccelPeak: pax2?.horizontalAccelerationPeakMps2 ?? null,
    pax2JerkRms: pax2?.jerkRmsMps3 ?? null,
  };
}
