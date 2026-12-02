// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const mockedModels = vi.fn().mockResolvedValue([]);
const mockedComparisons = vi.fn().mockResolvedValue([]);
const mockedReadRunEvidence = vi.fn().mockResolvedValue(null);
const mockedSaveFrozenStudentModel = vi.fn().mockResolvedValue(0 as never);
const mockedSaveModelComparison = vi.fn().mockResolvedValue(0 as never);

vi.mock('../physics/simulation-engine-facade', () => ({
  computeVirtualSimulationStep: (request: unknown) =>
    JSON.parse(invokeServerWasm('compute_virtual_simulation_step', JSON.stringify(request))),
  preloadVirtualSimulationRuntime: vi.fn(),
}));

vi.mock('@/features/simulations/local-evidence-store', () => ({
  listFrozenStudentModels: (...args: unknown[]) => mockedModels(...args),
  listModelComparisons: (...args: unknown[]) => mockedComparisons(...args),
  readRunEvidence: (...args: unknown[]) => mockedReadRunEvidence(...args),
  saveFrozenStudentModel: (...args: unknown[]) => mockedSaveFrozenStudentModel(...args),
  saveModelComparison: (...args: unknown[]) => mockedSaveModelComparison(...args),
}));

import {
  collectVesselTracePoint,
  type VesselRunEvidence,
  type VesselTracePoint,
} from '@/features/simulations/run-evidence';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import {
  createServerVesselSessionWithAssets,
  invokeServerWasm,
  preloadServerControlEngine,
} from '@/lib/control-engine/wasm-server';
import type { VesselSessionConfiguration, VesselSessionFrame, VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { ModelStructureValue } from '@/lib/student-model-artifact-contract';
import { SimulationActionAlert } from '../components/simulation-action-alert';
import { SimRunControls } from '../components/simulation-panels';
import { resolveValidatedCourseStepConfig } from '../simulations/course-step-draft-recovery';
import { VesselStepForm, VesselStepList } from '../simulations/vessel-experiment-panels';
import { DestroyerStepList } from '../simulations/destroyer-experiment-panels';
import { DESTROYER_EXPERIMENT_STEPS } from '../simulations/destroyer-experiment';
import { cruiseCourseExperiment } from '../experiments/cruise-experiment';
import { VesselModelWorkbench } from '../experiments/model-workbench';
import { clearWorkbenchStateCache } from '../experiments/workbench-state-cache';
import { identifyVesselStudentModel, type FrozenVesselStudentModel, type IdentificationChannel } from '../experiments/student-analysis';
import { studentModelFormula } from '../experiments/student-model-presentation';
import { defaultWindowForRun, validateIdentifiedModelForCourse } from '../experiments/vessel-workbench-policy';
import {
  CRUISE_COURSE_STEPS,
  cruiseCourseAdapter,
  cruiseCourseConfiguration,
  cruiseCourseDefaultSettings,
  cruiseCourseInput,
  validateCruiseCourseSettings,
} from '../experiments/cruise-course';
import { validateCruiseCourseEvidence } from '../experiments/cruise-evidence';
import { lngCourseAdapter } from '../experiments/course-adapter';
import {
  LNG_COURSE_STEPS,
  lngCourseConfiguration,
  lngCourseDefaultSettings,
  lngCourseInput,
  validateLngCourseSettings,
} from '../experiments/lng-course';
import { validateLngCourseEvidence } from '../experiments/lng-evidence';
import {
  CONTAINER_COURSE_STEPS,
  containerCourseAdapter,
  containerCourseDefaultSettings,
  containerCourseInput,
  validateContainerCourseSettings,
} from '../experiments/container-course';
import { validateContainerCourseEvidence } from '../experiments/container-evidence';
import {
  DRILLING_COURSE_STEPS,
  drillingCourseAdapter,
  drillingCourseDefaultSettings,
  drillingCourseInput,
  validateDrillingCourseSettings,
} from '../experiments/drilling-course';
import { validateDrillingCourseEvidence } from '../experiments/drilling-evidence';
import {
  ICEBREAKER_COURSE_STEPS,
  icebreakerCourseInput,
  icebreakerDefaultSettings,
  validateIcebreakerSettings,
} from '../experiments/icebreaker-course';
import { validateIcebreakerEvidence } from '../experiments/icebreaker-evidence';
import {
  DREDGER_COURSE_STEPS,
  dredgerCourseInput,
  dredgerDefaultSettings,
  validateDredgerSettings,
} from '../experiments/dredger-course';
import { dredgerCourseAdapter } from '../experiments/dredger-course-adapter';
import { validateDredgerEvidence } from '../experiments/dredger-evidence';
import { DESTROYER_COURSE_STEPS } from '../experiments/destroyer-course';
import { validateDestroyerCourseEvidence } from '../experiments/destroyer-evidence';

const mountedRoots: Root[] = [];
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function mount(node: React.ReactElement): HTMLDivElement {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  mountedRoots.push(root);
  act(() => {
    root.render(node);
  });
  return host;
}

afterEach(() => {
  while (mountedRoots.length > 0) {
    const root = mountedRoots.pop()!;
    act(() => root.unmount());
  }
  document.body.innerHTML = '';
  clearWorkbenchStateCache();
  mockedModels.mockReset().mockResolvedValue([]);
  mockedComparisons.mockReset().mockResolvedValue([]);
  mockedReadRunEvidence.mockReset().mockResolvedValue(null);
});

beforeAll(() => {
  preloadServerControlEngine();
});

const baseInput: VesselSessionInput = {
  controlMode: 'manual',
  pid: { kp: 1, ki: 0, kd: 10 },
  targetHeadingDeg: 0,
  feedback: 'measurement',
  actuators: {
    shafts: [0, 1].map(() => ({
      speed_reference_rad_s: 8,
      motor_torque_override_nm: null,
      azimuth_rad: 0,
      drive_cut: false,
      azimuth_jammed: false,
    })),
    surfaces: [0, 1].map(() => ({ angle_rad: 0, enabled: false, jammed: false })),
  },
};

function makeModel(
  id: string,
  channel: IdentificationChannel | 'dp-low-frequency',
  scopeKey: string,
  structure: ModelStructureValue,
  trainingRunIds: string[],
  operatingPoint: Record<string, unknown> = { speedMps: 8 },
): FrozenVesselStudentModel {
  return {
    id,
    scopeKey,
    label: id,
    channel,
    createdAtMs: 1000,
    payload: {
      experimentKey: scopeKey.split(':')[0] ?? 'course',
      lineageKey: 'fixture',
      structure,
      ioContract: { inputChannel: 'In', outputChannel: 'Out', inputUnit: 'u', outputUnit: 'y' },
      operatingPoint,
      identification: { algorithm: 'oe_lsq', settings: { trainingFitPercent: 91 }, identifiedOk: true, residualRms: 0.05 },
      trainingRuns: trainingRunIds.map((runRef) => ({ runRef, startS: 0, endS: 150 })),
      validationRuns: [],
      sampleDt: 0.2,
    },
  };
}

function makeSummary(
  id: string,
  seq: number,
  durationS: number,
  configuration: VesselSessionConfiguration,
  initialInput: VesselSessionInput = baseInput,
  overrides: Partial<VesselRunSummary> = {},
): VesselRunSummary {
  return {
    id,
    scopeKey: 'neg:r1',
    courseVersion: 'seven-vessel-2026.11.14',
    stepSequence: seq,
    createdAtMs: 2000,
    stoppedAtMs: 3000,
    lastTimeS: durationS,
    durationS,
    sampleCount: Math.max(40, Math.round(durationS)),
    stopReason: 'duration',
    configuration,
    initialInput,
    ...overrides,
  } as VesselRunSummary;
}

async function simulateCruiseCourseRun(stepSeq: number, totalS: number): Promise<VesselRunEvidence> {
  const cfg = cruiseCourseConfiguration(stepSeq);
  const native = await createServerVesselSessionWithAssets(cfg);
  const snapshotJson = native.snapshot();
  const parsedSnap = JSON.parse(snapshotJson) as { input?: VesselSessionInput };
  const initialBase = parsedSnap.input ?? baseInput;
  const input = cruiseCourseInput(stepSeq, cruiseCourseDefaultSettings(stepSeq), initialBase, { timeS: 0 } as VesselSessionFrame);
  const trace: VesselTracePoint[] = [];
  let prevMeas: VesselTracePoint['measurements'] = {};
  let lastParameters: VesselSessionFrame['parameters'] | undefined;
  for (let t = 0; t < totalS; t += 1) {
    const cmd = cruiseCourseInput(stepSeq, cruiseCourseDefaultSettings(stepSeq), input, { timeS: t } as VesselSessionFrame);
    const res = JSON.parse(native.advance(1, JSON.stringify(cmd))) as VesselSessionFrame;
    lastParameters = res.parameters;
    for (const s of res.controlSamples) {
      const pt = collectVesselTracePoint(s, prevMeas);
      prevMeas = pt.measurements;
      trace.push(pt);
    }
  }
  const checkpoint = native.snapshot();
  native.free();
  return {
    id: `cruise-real-${stepSeq}-${totalS}`,
    scopeKey: 'cruise:r1',
    courseKey: 'cruise',
    courseVersion: 'seven-vessel-2026.11.14',
    stepSequence: stepSeq,
    prediction: 'fixture',
    createdAtMs: 1000,
    stoppedAtMs: 2000,
    lastTimeS: totalS,
    durationS: totalS,
    sampleCount: trace.length,
    configuration: cfg,
    initialInput: input,
    parameters: lastParameters,
    checkpoint,
    initialCheckpoint: checkpoint,
    trace,
    nativeSensorSamples: [],
    changes: [],
    stopReason: 'duration',
    failure: null,
  };
}

describe('1. 真实 Rust/WASM 邮轮第 1/2 步辨识窗口与越界 period 阻断', () => {
  it('第 1 步平直横摇被真实内核拒绝；第 2 步默认 0..150s 窗口产出合法周期，10..300s 漂移窗触发显式阻断', async () => {
    const step1Run = await simulateCruiseCourseRun(1, 60);
    expect(() => identifyVesselStudentModel(step1Run, 'fin-to-roll', 'roll_oscillator', 10, 60)).toThrow('过零点不足');

    const step2Run = await simulateCruiseCourseRun(2, 300);
    const defaultWin = defaultWindowForRun({
      id: step2Run.id,
      scopeKey: step2Run.scopeKey,
      courseVersion: step2Run.courseVersion,
      stepSequence: 2,
      createdAtMs: 1000,
      stoppedAtMs: 2000,
      lastTimeS: 300,
      durationS: 300,
      sampleCount: step2Run.sampleCount,
      configuration: step2Run.configuration,
      initialInput: step2Run.initialInput,
      stopReason: 'duration',
    });
    expect(defaultWin).toEqual({ startS: 0, endS: 150 });

    const goodModel = identifyVesselStudentModel(step2Run, 'fin-to-roll', 'roll_oscillator', defaultWin.startS, defaultWin.endS);
    expect(goodModel.payload.structure.kind).toBe('roll_oscillator');
    const goodPeriod =
      goodModel.payload.structure.kind === 'roll_oscillator'
        ? (2 * Math.PI) / goodModel.payload.structure.natural_freq_rad_s
        : 0;
    expect(goodPeriod).toBeGreaterThanOrEqual(3.72);
    expect(goodPeriod).toBeLessThanOrEqual(23);
    expect(validateIdentifiedModelForCourse('cruise', 2, goodModel)).toBeNull();
    expect(studentModelFormula(goodModel.payload.structure)).toContain('固有周期 T =');

    const badPeriodModel = identifyVesselStudentModel(step2Run, 'fin-to-roll', 'roll_oscillator', 10, 300);
    const warning = validateIdentifiedModelForCourse('cruise', 2, badPeriodModel);
    expect(warning?.tone).toBe('danger');
    expect(warning?.message).toContain('3.72–23.0 s');
    expect(warning?.message).toContain('0–150 s');

    const badStep2Evidence = validateCruiseCourseEvidence(CRUISE_COURSE_STEPS[1], {
      runs: [{ ...step2Run, designStudentModelId: badPeriodModel.id }],
      models: [{ ...badPeriodModel, createdAtMs: 1000 }],
      comparisons: [],
      answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
    });
    expect(badStep2Evidence).toContain('3.72–23.0 s');

    const badSettings = { ...cruiseCourseDefaultSettings(6), identifiedPeriodS: 51.1 };
    expect(validateCruiseCourseSettings(badSettings)).toContain('3.72–23.0 s');
    expect(() => cruiseCourseInput(6, badSettings, baseInput, { timeS: 0 } as VesselSessionFrame, badPeriodModel)).toThrow('3.72–23.0 s');
  }, 30000);
});

describe('2. 草稿损坏安全恢复 vs 实时非法输入严格阻断（绝不隐藏学习错误）', () => {
  it('历史坏草稿（如 identifiedPeriodS = 51.1）自动安全重置并报告原因；实时输入非法直接抛错不回退', () => {
    const recoveredCruise = resolveValidatedCourseStepConfig({
      courseAdapter: cruiseCourseAdapter,
      sequence: 6,
      draftSettings: { ...cruiseCourseDefaultSettings(6), identifiedPeriodS: 51.1 },
    });
    expect(recoveredCruise.recoveredFromCorruptedDraft).toBe(true);
    expect(recoveredCruise.corruptionReason).toContain('3.72–23.0 s');
    expect(recoveredCruise.settings.identifiedPeriodS).toBe(20);

    expect(() =>
      resolveValidatedCourseStepConfig({
        courseAdapter: cruiseCourseAdapter,
        sequence: 6,
        replacementSettings: { ...cruiseCourseDefaultSettings(6), identifiedPeriodS: 51.1 },
      }),
    ).toThrow('3.72–23.0 s');

    const recoveredLng = resolveValidatedCourseStepConfig({
      courseAdapter: lngCourseAdapter,
      sequence: 8,
      draftSettings: { ...lngCourseDefaultSettings(8), brakingDistanceM: 50 },
    });
    expect(recoveredLng.recoveredFromCorruptedDraft).toBe(true);

    expect(() =>
      resolveValidatedCourseStepConfig({
        courseAdapter: lngCourseAdapter,
        sequence: 8,
        replacementSettings: { ...lngCourseDefaultSettings(8), brakingDistanceM: 50 },
      }),
    ).toThrow();

    const recoveredDredger = resolveValidatedCourseStepConfig({
      courseAdapter: dredgerCourseAdapter,
      sequence: 9,
      draftSettings: { ...dredgerDefaultSettings(9), safetyFraction: 2.0 },
    });
    expect(recoveredDredger.recoveredFromCorruptedDraft).toBe(true);
    expect(() =>
      resolveValidatedCourseStepConfig({
        courseAdapter: dredgerCourseAdapter,
        sequence: 9,
        replacementSettings: { ...dredgerDefaultSettings(9), safetyFraction: 2.0 },
      }),
    ).toThrow();
  });
});

describe('3. 全 7 艘船不完美操作阻止与明确中文提示矩阵', () => {
  it('邮轮（cruise）：缺模型、缺鳍效能模型、频点超限、运行次数不足、第 17 步未单维更改、第 19 步缺联合方案全部阻止', () => {
    expect(() =>
      cruiseCourseInput(6, cruiseCourseDefaultSettings(6), baseInput, { timeS: 0 } as VesselSessionFrame, undefined),
    ).toThrow('第 2 步');

    const decayOnly = makeModel('cr-decay', 'fin-to-roll', 'cruise:r1', {
      kind: 'roll_oscillator', natural_freq_rad_s: 0.32, damping: 0.05, control_gain: 0,
    }, ['cr-2'], { speedMps: 8, rollInertiaKgM2: 3.5e8 });
    expect(() =>
      cruiseCourseInput(8, cruiseCourseDefaultSettings(8), baseInput, { timeS: 0 } as VesselSessionFrame, decayOnly),
    ).toThrow('差动鳍激励');

    expect(validateCruiseCourseSettings({ ...cruiseCourseDefaultSettings(15), notchCenterHz: 5 })).toContain('0.02–2.00 Hz');

    const r6 = makeSummary('cr-6-1', 6, 600, cruiseCourseConfiguration(6), baseInput);
    expect(
      validateCruiseCourseEvidence(CRUISE_COURSE_STEPS[5], {
        runs: [r6], models: [], comparisons: [], answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toContain('3次完整独立运行');

    const validFull = makeModel('cr-full', 'fin-to-roll', 'cruise:r1', {
      kind: 'roll_oscillator', natural_freq_rad_s: 0.32, damping: 0.06, control_gain: 0.015,
    }, ['cr-2', 'cr-3'], { speedMps: 8, rollInertiaKgM2: 3.5e8 });
    const s16 = makeSummary('cr-16', 16, 400, cruiseCourseConfiguration(16), cruiseCourseInput(16, cruiseCourseDefaultSettings(16), baseInput, { timeS: 0 } as VesselSessionFrame, validFull), {
      designStudentModelId: validFull.id,
      courseSettings: { ...cruiseCourseDefaultSettings(16) },
    });
    const s17Same = makeSummary('cr-17', 17, 400, cruiseCourseConfiguration(17), cruiseCourseInput(17, cruiseCourseDefaultSettings(17), baseInput, { timeS: 0 } as VesselSessionFrame, validFull), {
      designStudentModelId: validFull.id,
      courseSettings: { ...cruiseCourseDefaultSettings(17) },
    });
    expect(
      validateCruiseCourseEvidence(CRUISE_COURSE_STEPS[16], {
        runs: [s16, s17Same], models: [validFull], comparisons: [], answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toContain('只调整一项策略');
  });

  it('LNG 船（lng）：缺 FOPDT 模型、节点非递减、越界减速起点、转向角超限、第 7 步缺预测、第 12 步缺三填充率全部阻止', () => {
    const fopdt = makeModel('lng-m', 'shaft-reference-to-speed', 'lng:r1', {
      kind: 'fopdt', k: 0.046, t_s: 155, delay_s: 2,
    }, ['lng-2'], { speedMps: 4, loadingRatio: 0.85, inputOrigin: 45, outputOrigin: 4 });
    expect(() => lngCourseAdapter.input(7, lngCourseDefaultSettings(7), baseInput, { timeS: 0 } as VesselSessionFrame, [], '')).toThrow();
    expect(validateLngCourseSettings({ ...lngCourseDefaultSettings(8), brakingDistanceM: 200 })).toBeTruthy();
    expect(validateLngCourseSettings({ ...lngCourseDefaultSettings(8), speedNodes: [{ distanceM: 50, speedMps: 1 }, { distanceM: 120, speedMps: 2 }] })).toContain('递减');
    expect(validateLngCourseSettings({ ...lngCourseDefaultSettings(16), headingNodes: [{ timeS: 0, headingDeg: 45 }] })).toBeTruthy();
    expect(
      validateLngCourseEvidence(LNG_COURSE_STEPS[6], {
        runs: [], models: [fopdt], comparisons: [], answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
    expect(
      validateLngCourseEvidence(LNG_COURSE_STEPS[11], {
        runs: [makeSummary('lng-12-0', 12, 600, lngCourseConfiguration(12), lngCourseInput(LNG_COURSE_STEPS[11], lngCourseDefaultSettings(12), baseInput, { timeS: 0 } as VesselSessionFrame))],
        models: [fopdt],
        comparisons: [],
        answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
  });

  it('集装箱船（container）：缺三点模型、航段速度/LOS/倍率越界、第 5 步缺双装载、第 18 步未单维调整全部阻止', () => {
    const invalidBank = containerCourseDefaultSettings(7);
    expect(() =>
      containerCourseInput(7, invalidBank, baseInput, { timeS: 0 } as VesselSessionFrame, []),
    ).toThrow();
    expect(validateContainerCourseSettings({ ...containerCourseDefaultSettings(12), segmentSpeedsMps: [4, 8, 8, 8] })).toBeTruthy();
    expect(validateContainerCourseSettings({ ...containerCourseDefaultSettings(13), losLookaheadM: 50 })).toBeTruthy();
    expect(validateContainerCourseSettings({ ...containerCourseDefaultSettings(7), kpMultiplier: 5 })).toBeTruthy();

    const r5 = makeSummary('c-5', 5, 600, CONTAINER_COURSE_STEPS[4].configuration);
    expect(
      validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[4], {
        runs: [r5], models: [], comparisons: [], answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
  });

  it('981 钻井平台（drilling）：缺模型开启解耦、带宽/权重越界、第 3 步缺单轴、第 20 步运行不足全部阻止', () => {
    const s7 = { ...drillingCourseDefaultSettings(7), decoupling: true };
    expect(() =>
      drillingCourseInput(7, s7, baseInput, { timeS: 0 } as VesselSessionFrame, undefined),
    ).toThrow();
    expect(validateDrillingCourseSettings({ ...drillingCourseDefaultSettings(6), bandwidthRadS: 0.9 as 0.015 })).toBeTruthy();
    expect(validateDrillingCourseSettings({ ...drillingCourseDefaultSettings(16), axisWeights: [5, 1, 1] })).toBeTruthy();

    const xOnly = makeSummary('dp-3x', 3, 300, DRILLING_COURSE_STEPS[2].configuration, baseInput, {
      courseSettings: { excitationAxis: 'x' },
    });
    expect(
      validateDrillingCourseEvidence(DRILLING_COURSE_STEPS[2], {
        runs: [xOnly], models: [], comparisons: [], answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
  });

  it('雪龙 2 破冰船（icebreaker）：缺开水模型、开调度却缺冰区模型、Kp/航速越界、缺第 2 步伺服全部阻止', () => {
    expect(() =>
      icebreakerCourseInput(ICEBREAKER_COURSE_STEPS[4], icebreakerDefaultSettings(5), baseInput, { timeS: 0 } as VesselSessionFrame, []),
    ).toThrow();
    const openHull = makeModel('ice-open', 'azimuth-to-yaw', 'ice:r1', { kind: 'nomoto1', k: 0.07, t_s: 28 }, ['ice-3'], { speedMps: 4, iceThicknessM: 0 });
    expect(() =>
      icebreakerCourseInput(ICEBREAKER_COURSE_STEPS[13], { ...icebreakerDefaultSettings(14), scheduling: true }, baseInput, { timeS: 0 } as VesselSessionFrame, [openHull], openHull.id),
    ).toThrow();
    expect(validateIcebreakerSettings({ ...icebreakerDefaultSettings(5), kpMultiplier: 10 })).toBeTruthy();
    expect(validateIcebreakerSettings({ ...icebreakerDefaultSettings(17), speedReferenceMps: 5 })).toBeTruthy();

    expect(
      validateIcebreakerEvidence(ICEBREAKER_COURSE_STEPS[1], {
        runs: [makeSummary('ice-2', 2, 120, ICEBREAKER_COURSE_STEPS[1].configuration)],
        models: [],
        comparisons: [],
        answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
  });

  it('首次冻结的航向模型可以继续用于驱逐舰和破冰船后续控制设计', () => {
    const answers = { prediction: 'p', observation: 'o', interpretation: 'i' };
    const secondOrder = { kind: 'nomoto2', k: 0.08, t1_s: 20, t2_s: 3 } as const;
    const firstOrder = { kind: 'nomoto1', k: 0.08, t_s: 20 } as const;
    const destroyerRun = makeSummary('d-3', 3, 120, DESTROYER_COURSE_STEPS[2]!.configuration);
    const iceRun = makeSummary('ice-3', 3, 300, ICEBREAKER_COURSE_STEPS[2]!.configuration);
    const checkDestroyer = (structure: ModelStructureValue) => validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[3]!, {
      runs: [destroyerRun], comparisons: [], answers,
      models: [makeModel('d-hull', 'rudder-to-yaw', 'd:r1', structure, [destroyerRun.id], { speedMps: 8 })],
    });
    const checkIcebreaker = (structure: ModelStructureValue) => validateIcebreakerEvidence(ICEBREAKER_COURSE_STEPS[2]!, {
      runs: [iceRun], comparisons: [], answers,
      models: [makeModel('ice-hull', 'azimuth-to-yaw', 'ice:r1', structure, [iceRun.id], { speedMps: 4, iceThicknessM: 0 })],
    });
    expect(checkDestroyer(secondOrder)).toContain('一阶');
    expect(checkDestroyer(firstOrder)).toBeNull();
    expect(checkIcebreaker(secondOrder)).toContain('一阶');
    expect(checkIcebreaker(firstOrder)).toBeNull();
  });

  it('绞吸挖泥船（dredger）：第 5 步只冻结单通道、缺模型开第 9 步、数值字段越界、第 4 步缺双舷全部阻止', () => {
    expect(() =>
      dredgerCourseInput(9, dredgerDefaultSettings(9), baseInput, { timeS: 0 } as VesselSessionFrame, []),
    ).toThrow();
    expect(validateDredgerSettings({ ...dredgerDefaultSettings(7), targetDepthM: 10 })).toBeTruthy();
    expect(validateDredgerSettings({ ...dredgerDefaultSettings(8), cutterRpm: 5 })).toBeTruthy();
    expect(validateDredgerSettings({ ...dredgerDefaultSettings(15), safetyFraction: 1.5 })).toBeTruthy();
    expect(validateDredgerSettings({ ...dredgerDefaultSettings(4), manualWinchMps: Number.NaN })).toBeTruthy();

    const step5Run = makeSummary('drg-5', 5, 300, DREDGER_COURSE_STEPS[4].configuration);
    const singleChannel = makeModel('drg-joint', 'winch-reference-to-sway', 'drg:r1', { kind: 'nomoto1', k: 0.8, t_s: 8 }, ['drg-5'], { dredgerSoil: 'sand' });
    expect(
      validateDredgerEvidence(DREDGER_COURSE_STEPS[4], {
        runs: [step5Run],
        models: [singleChannel],
        comparisons: [],
        answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();
  });

  it('055 驱逐舰（destroyer）：缺预测/观察/解释、缺 8 m/s 船体模型、第 10 步缺闭环预测、第 20 步少于 4 次运行全部阻止', () => {
    expect(
      validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[8], {
        runs: [],
        models: [],
        comparisons: [],
        answers: { observation: 'o', interpretation: 'i' },
      }),
    ).toContain('预测');

    const hull8 = makeModel('d-hull-8', 'rudder-to-yaw', 'd:r1', { kind: 'nomoto1', k: 0.085, t_s: 26 }, ['d-3'], { speedMps: 8 });
    const d10Run = makeSummary('d-10', 10, 600, DESTROYER_COURSE_STEPS[9].configuration, {
      ...baseInput,
      controlMode: 'pd',
      headingController: { mode: 'pd', designModelId: hull8.id, actuatorModelId: 'missing', kpMultiplier: 1 },
    }, { designStudentModelId: hull8.id });
    expect(
      validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[9], {
        runs: [d10Run],
        models: [hull8],
        comparisons: [],
        answers: { prediction: 'p', observation: 'o', interpretation: 'i' },
      }),
    ).toBeTruthy();

    expect(
      validateDestroyerCourseEvidence(DESTROYER_COURSE_STEPS[19], {
        runs: [d10Run],
        models: [hull8],
        comparisons: [],
        answers: { problem: 'a', identification: 'b', validation: 'c', comparison: 'd', revision: 'e', conclusion: 'f' },
      }),
    ).toBeTruthy();
  });
});

describe('4. UI 显式报错弹窗、锁定步骤点击引导与保留原有禁用契约验证', () => {
  it('SimulationActionAlert 支持重复弹出同文案报错；锁定步骤/窗控提交/禁用开始保持 disabled 且点击弹出指引', () => {
    const onDismiss = vi.fn();
    let seq = 1;
    const host = mount(
      React.createElement(SimulationActionAlert, {
        message: '第 6 步尚未解锁：请先完成第 5 步',
        tone: 'warning',
        triggerSeq: seq,
        onDismiss,
      }),
    );
    expect(host.querySelector('[data-sim-action-alert]')?.getAttribute('role')).toBe('alert');
    expect(host.textContent).toContain('第 6 步尚未解锁');

    act(() => {
      (host.querySelector('[data-sim-action-alert-dismiss]') as HTMLButtonElement).click();
    });
    expect(host.querySelector('[data-sim-action-alert]')).toBeNull();
    expect(onDismiss).toHaveBeenCalledTimes(1);

    // 再次递增 triggerSeq，即便文案完全相同也要重新弹出
    seq = 2;
    act(() => {
      mountedRoots.at(-1)!.render(
        React.createElement(SimulationActionAlert, {
          message: '第 6 步尚未解锁：请先完成第 5 步',
          tone: 'warning',
          triggerSeq: seq,
          onDismiss,
        }),
      );
    });
    expect(host.querySelector('[data-sim-action-alert]')).not.toBeNull();

    // VesselStepList 锁定步骤：button.disabled === true 且点击外层弹出指引；adminStepBypass=true 可直接点击但只做导航
    const onOpen = vi.fn();
    const onLockedOpen = vi.fn();
    const stepHost = mount(
      React.createElement(VesselStepList, {
        experiment: cruiseCourseExperiment,
        activeSeq: 1,
        viewSeq: 1,
        doneSeqs: [],
        onOpen,
        onLockedOpen,
      }),
    );
    const lockedBtn = stepHost.querySelector('[data-vessel-step="2"]') as HTMLButtonElement;
    expect(lockedBtn.disabled).toBe(true);
    act(() => {
      (stepHost.querySelector('[data-locked-step-wrapper="2"]') as HTMLElement).click();
    });
    expect(onLockedOpen).toHaveBeenCalledTimes(1);
    expect(onLockedOpen.mock.calls[0][0].seq).toBe(2);

    const destroyerLockedOpen = vi.fn();
    const destroyerHost = mount(
      React.createElement(DestroyerStepList, {
        steps: DESTROYER_EXPERIMENT_STEPS,
        activeSeq: 1,
        viewSeq: 1,
        doneSeqs: [],
        onOpen: vi.fn(),
        onLockedOpen: destroyerLockedOpen,
      }),
    );
    expect((destroyerHost.querySelector('[data-destroyer-step="2"]') as HTMLButtonElement).disabled).toBe(true);
    act(() => {
      (destroyerHost.querySelector('[data-locked-step-wrapper="2"]') as HTMLElement).click();
    });
    expect(destroyerLockedOpen).toHaveBeenCalledTimes(1);

    // SimRunControls 禁用开始按钮保留 disabled 并触发原因回调
    const onDisabledPrimaryClick = vi.fn();
    const runCtrlHost = mount(
      React.createElement(SimRunControls, {
        running: false,
        primaryLabel: '开始',
        onPrimary: vi.fn(),
        onReset: vi.fn(),
        primaryDisabled: true,
        primaryDisabledReason: '本步为离线分析步，请前往「评估」页签。',
        onDisabledPrimaryClick,
      }),
    );
    expect((runCtrlHost.querySelector('[data-sound-start]') as HTMLButtonElement).disabled).toBe(true);
    act(() => {
      (runCtrlHost.querySelector('[data-disabled-primary-wrapper]') as HTMLElement).click();
    });
    expect(onDisabledPrimaryClick).toHaveBeenCalledWith('本步为离线分析步，请前往「评估」页签。');

    // VesselStepForm 窗口拦截时保留 [data-vessel-submit].disabled === true 并点击弹窗
    const onBlockedSubmit = vi.fn();
    const formHost = mount(
      React.createElement(VesselStepForm, {
        step: cruiseCourseExperiment.steps[1],
        readings: {},
        message: '',
        busy: false,
        reportEnabled: false,
        showReport: false,
        samples: [{ time: 2, values: { roll: 1 } }],
        courseRunning: true,
        onBlockedSubmit,
        onChange: vi.fn(),
        onSubmit: vi.fn(),
        onReport: vi.fn(),
        onAsk: vi.fn(),
      }),
    );
    expect((formHost.querySelector('[data-vessel-submit]') as HTMLButtonElement).disabled).toBe(true);
    act(() => {
      (formHost.querySelector('[data-disabled-submit-wrapper]') as HTMLElement).click();
    });
    expect(onBlockedSubmit).toHaveBeenCalledTimes(1);
    expect(onBlockedSubmit.mock.calls[0][0]).toContain('暂不可正式提交');
  });

  it('VesselModelWorkbench 针对超限周期的邮轮辨识模型立即展示周期数值与红框整改提示', async () => {
    const scopeKey = 'cruise:neg-wb';
    const badModel = makeModel('cr-bad-period', 'fin-to-roll', scopeKey, {
      kind: 'roll_oscillator',
      natural_freq_rad_s: (2 * Math.PI) / 51.1,
      damping: 0.08,
      control_gain: 0,
    }, ['cr-run-2'], { speedMps: 8, rollInertiaKgM2: 3.5e8 });
    mockedModels.mockResolvedValue([badModel]);

    const run2Summary = makeSummary('cr-run-2', 2, 300, cruiseCourseConfiguration(2), baseInput, {
      scopeKey,
    });
    const wbHost = mount(
      React.createElement(VesselModelWorkbench, {
        scopeKey,
        runs: [run2Summary],
        onArtifactsChange: vi.fn(),
        courseKey: 'cruise',
        stepSequence: 2,
        defaultChannel: 'fin-to-roll',
        onNotify: vi.fn(),
      }),
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    const select = wbHost.querySelector('select[aria-label="冻结的学生模型"]') as HTMLSelectElement;
    expect(select).not.toBeNull();
    act(() => {
      select.value = badModel.id;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => {
      await Promise.resolve();
    });

    const warningBanner = wbHost.querySelector('[data-workbench-model-warning]');
    expect(warningBanner).not.toBeNull();
    expect(warningBanner?.textContent).toContain('3.72–23.0 s');
    expect(warningBanner?.textContent).toContain('0–150 s');
    expect(wbHost.textContent).toContain('固有周期 T = 51.1 s');
  });
});
