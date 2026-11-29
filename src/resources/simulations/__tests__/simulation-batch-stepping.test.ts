import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { preloadServerControlEngine } from '@/lib/control-engine/wasm-server';
import { preloadVirtualSimulationRuntime } from '../physics/simulation-engine-facade';
import { SimulationClock } from '@/lib/simulation/clock';
import type { VesselSessionFrame, VesselSessionInput } from '@/lib/control-engine/vessel-session';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_BATCH_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  planAdaptiveBatchStep,
  type SimulationInputSchedule,
} from '../lib/simulation-timing';
import type { FrozenVesselStudentModel } from '../experiments/student-analysis';
import { lngCourseAdapter } from '../experiments/course-adapter';
import { cruiseCourseAdapter } from '../experiments/cruise-course';
import { containerCourseAdapter } from '../experiments/container-course';
import { icebreakerCourseAdapter } from '../experiments/icebreaker-course-adapter';
import { drillingCourseAdapter } from '../experiments/drilling-course';
import { dredgerCourseAdapter } from '../experiments/dredger-course-adapter';

const SIM_ROOT = path.resolve(process.cwd(), 'src/resources/simulations');

function makeInitialInput(): VesselSessionInput {
  return {
    controlMode: 'pd',
    pid: { kp: 1.5, ki: 0, kd: 20 },
    targetHeadingDeg: 0,
    feedback: 'measurement',
    actuators: {
      shafts: [
        { speed_reference_rad_s: 10, motor_torque_override_nm: null, azimuth_rad: 0, drive_cut: false, azimuth_jammed: false },
        { speed_reference_rad_s: 10, motor_torque_override_nm: null, azimuth_rad: 0, drive_cut: false, azimuth_jammed: false },
      ],
      surfaces: [
        { angle_rad: 0, jammed: false, enabled: true },
        { angle_rad: 0, jammed: false, enabled: true },
      ],
    },
  };
}

function makeFrame(timeS: number): VesselSessionFrame {
  return {
    timeS,
    parameters: {
      shaftConfigurations: [{ ratedRpm: 120 }, { ratedRpm: 120 }],
    },
  } as unknown as VesselSessionFrame;
}

const TEST_MODELS: FrozenVesselStudentModel[] = [
  {
    id: 'm-cruise-roll',
    scopeKey: 'test',
    label: '邮轮横摇模型',
    channel: 'fin-to-roll',
    createdAtMs: 1,
    serverId: null,
    contentHash: 'h-cruise',
    payload: {
      experimentKey: 'cruise-comfort',
      lineageKey: 'cruise',
      structure: { kind: 'roll_oscillator', natural_freq_rad_s: (2 * Math.PI) / 18.5, damping: 0.08, control_gain: 0.25 },
      ioContract: { inputChannel: 'fin_deg', outputChannel: 'roll_deg', inputUnit: 'deg', outputUnit: 'deg' },
      operatingPoint: { speedMps: 8, rollInertiaKgM2: 3.2e9 },
      identification: { algorithm: 'lsq', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r1', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  },
  ...[0.2, 0.6, 0.9].map((loadingRatio, idx): FrozenVesselStudentModel => ({
    id: `m-speed-${idx}`,
    scopeKey: 'test',
    label: `航速模型 ${loadingRatio}`,
    channel: 'shaft-reference-to-speed',
    createdAtMs: 2 + idx,
    serverId: null,
    contentHash: `h-speed-${idx}`,
    payload: {
      experimentKey: 'vessel-speed',
      lineageKey: `speed-${idx}`,
      structure: { kind: 'fopdt', k: 0.12, t_s: 40, delay_s: 1.5 },
      ioContract: { inputChannel: 'rpm', outputChannel: 'speed', inputUnit: 'rpm', outputUnit: 'm/s' },
      operatingPoint: { loadingRatio, speedMps: 8 },
      identification: { algorithm: 'step', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r1', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  })),
  {
    id: 'm-yaw-open',
    scopeKey: 'test',
    label: '破冰船航向模型',
    channel: 'azimuth-to-yaw',
    createdAtMs: 10,
    serverId: null,
    contentHash: 'h-yaw-open',
    payload: {
      experimentKey: 'icebreaker-ice',
      lineageKey: 'yaw-open',
      structure: { kind: 'nomoto1', k: 0.08, t_s: 25 },
      ioContract: { inputChannel: 'deg', outputChannel: 'deg/s', inputUnit: 'deg', outputUnit: 'deg/s' },
      operatingPoint: { iceThicknessM: 0, speedMps: 4 },
      identification: { algorithm: 'step', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r-open', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  },
  {
    id: 'm-yaw-ice',
    scopeKey: 'test',
    label: '破冰船冰区模型',
    channel: 'azimuth-to-yaw',
    createdAtMs: 11,
    serverId: null,
    contentHash: 'h-yaw-ice',
    payload: {
      experimentKey: 'icebreaker-ice',
      lineageKey: 'yaw-ice',
      structure: { kind: 'nomoto1', k: 0.05, t_s: 32 },
      ioContract: { inputChannel: 'deg', outputChannel: 'deg/s', inputUnit: 'deg', outputUnit: 'deg/s' },
      operatingPoint: { iceThicknessM: 0.6, speedMps: 1.5 },
      identification: { algorithm: 'step', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r-ice', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  },
  {
    id: 'm-dp',
    scopeKey: 'test',
    label: '钻井低频模型',
    channel: 'dp-low-frequency',
    createdAtMs: 12,
    serverId: null,
    contentHash: 'h-dp',
    payload: {
      experimentKey: 'drilling-dp',
      lineageKey: 'dp',
      structure: { kind: 'dp_low_freq3', a: [0.02, 0, 0, 0, 0.03, 0, 0, 0, 0.015], b: [0.08, 0, 0, 0, 0.07, 0, 0, 0, 0.04] },
      ioContract: { inputChannel: 'kN', outputChannel: 'm', inputUnit: 'kN', outputUnit: 'm' },
      operatingPoint: { draftM: 19 },
      identification: { algorithm: 'mimo', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r-dp', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  },
  {
    id: 'm-dredger',
    scopeKey: 'test',
    label: '挖泥绞车模型',
    channel: 'winch-reference-to-sway',
    createdAtMs: 13,
    serverId: null,
    contentHash: 'h-dredger',
    payload: {
      experimentKey: 'dredger-mode',
      lineageKey: 'dredger',
      structure: { kind: 'nomoto1', k: 1.0, t_s: 12 },
      ioContract: { inputChannel: 'm/s', outputChannel: 'm/s', inputUnit: 'm/s', outputUnit: 'm/s' },
      operatingPoint: { speedMps: 0.1 },
      identification: { algorithm: 'step', settings: {}, identifiedOk: true, residualRms: 0.1 },
      trainingRuns: [{ runRef: 'r-dredger', startS: 0, endS: 100 }],
      validationRuns: [],
      sampleDt: 0.5,
    },
  },
];

function isInsideRamp(t: number, schedule: SimulationInputSchedule): number | null {
  for (const ramp of schedule.ramps ?? []) {
    if (ramp.startS - 1e-7 <= t && t < ramp.endS - 1e-7) {
      const span = Math.max(0.05, ramp.endS - ramp.startS);
      return ramp.maxStepS ?? Math.max(0.05, Math.min(0.15, span / 20));
    }
  }
  return null;
}

describe('Adaptive single-call-per-frame batch stepping', () => {
  beforeAll(async () => {
    preloadServerControlEngine();
    await preloadVirtualSimulationRuntime();
  }, 120000);

  it('caps single call <= 1.0s, preserves speedScale carry across event boundaries, and refines ramps', () => {
    const emptyPlan = planAdaptiveBatchStep({
      currentTimeS: 0,
      durationS: 600,
      budgetS: 1.5,
      speedScale: 8,
    });
    expect(emptyPlan.stepS).toBe(SIMULATION_MAX_BATCH_SECONDS);
    expect(emptyPlan.carryS).toBeCloseTo(0.5, 6);

    const eventPlan = planAdaptiveBatchStep({
      currentTimeS: 19.8,
      durationS: 600,
      budgetS: 0.5,
      speedScale: 8,
      schedule: { eventTimesS: [20] },
    });
    expect(eventPlan.stepS).toBeCloseTo(0.2, 6);
    expect(eventPlan.carryS).toBeCloseTo(0.3, 6);

    const rampPlan = planAdaptiveBatchStep({
      currentTimeS: 30,
      durationS: 300,
      budgetS: 0.4,
      speedScale: 8,
      schedule: { ramps: [{ startS: 30, endS: 31, maxStepS: 0.05 }] },
    });
    expect(rampPlan.stepS).toBeCloseTo(0.05, 6);
    expect(rampPlan.carryS).toBeCloseTo(0.05, 6);
  });

  it('achieves ~80s in 10 wall seconds at 8x speed across 60/30/15/10 fps with <= 1 advance per frame', () => {
    for (const fps of [60, 30, 15, 10]) {
      const frameRealDt = 1 / fps;
      const totalFrames = fps * 10;
      const clock = new SimulationClock({ dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS });
      let simTime = 0;
      let carry = 0;
      let calls = 0;
      for (let f = 0; f < totalFrames; f += 1) {
        let pending = 0;
        clock.advance(frameRealDt * 8, (dt) => {
          pending += dt;
        });
        const plan = planAdaptiveBatchStep({
          currentTimeS: simTime,
          durationS: 600,
          budgetS: carry + pending,
          speedScale: 8,
          schedule: { eventTimesS: [20] },
        });
        carry = plan.carryS;
        if (plan.stepS > 0) {
          simTime += plan.stepS;
          calls += 1;
        }
      }
      expect(calls).toBeLessThanOrEqual(totalFrames);
      expect(simTime).toBeGreaterThan(79.5);
      expect(simTime).toBeLessThanOrEqual(80.5);
    }
  });

  it('proves inputSchedule completeness across all steps of all six courses', () => {
    const initial = makeInitialInput();

    const auditCourse = <S extends object>(
      name: string,
      adapter: {
        steps: ReadonlyArray<{ sequence: number; stepKind?: string; runDurationS?: number }>;
        defaultSettings: (seq: number) => S;
        inputSchedule?: (seq: number, settings: S) => SimulationInputSchedule;
        input: (
          seq: number,
          settings: S,
          initialInput: VesselSessionInput,
          frame: VesselSessionFrame,
          models: FrozenVesselStudentModel[],
          designModelId: string,
        ) => VesselSessionInput;
      },
      designModelIdForSeq: (seq: number) => string,
      settingsForSeq: (seq: number, base: S) => S[],
    ) => {
      for (const step of adapter.steps) {
        if (step.stepKind === 'analysis' || !step.runDurationS) continue;
        const baseSettings = adapter.defaultSettings(step.sequence);
        for (const settings of settingsForSeq(step.sequence, baseSettings)) {
          const schedule = adapter.inputSchedule?.(step.sequence, settings) ?? {};
          const duration = step.runDurationS;
          let t = 0;
          let carry = 0;
          let guard = 0;
          while (t < duration - 1e-8 && guard < 10000) {
            guard += 1;
            const plan = planAdaptiveBatchStep({
              currentTimeS: t,
              durationS: duration,
              budgetS: carry + 8 / 30,
              speedScale: 8,
              schedule,
            });
            expect(plan.stepS, `${name} step ${step.sequence} stalled at t=${t}`).toBeGreaterThan(0);
            const rampCap = isInsideRamp(t, schedule);
            if (rampCap !== null) {
              expect(plan.stepS, `${name} step ${step.sequence} ramp step too large at t=${t}`).toBeLessThanOrEqual(
                rampCap + 1e-6,
              );
            } else if (plan.stepS > 1 / 120 + 2e-6) {
              const designId = designModelIdForSeq(step.sequence);
              const atStart = adapter.input(step.sequence, settings, initial, makeFrame(t), TEST_MODELS, designId);
              const atEnd = adapter.input(
                step.sequence,
                settings,
                initial,
                makeFrame(t + plan.stepS - 1e-6),
                TEST_MODELS,
                designId,
              );
              expect(
                JSON.stringify(atEnd),
                `${name} step ${step.sequence} input mutated across [${t}, ${t + plan.stepS}]`,
              ).toBe(JSON.stringify(atStart));
            }
            t += plan.stepS;
            carry = plan.carryS;
          }
          expect(t).toBeCloseTo(duration, 4);
        }
      }
    };

    auditCourse(
      'cruise',
      cruiseCourseAdapter,
      () => 'm-cruise-roll',
      (seq, base) => {
        if (seq === 6) return [{ ...base, identifiedPeriodS: 18.5, resonanceRatio: 1.0 }];
        if (seq === 19) return [{ ...base, faultStrategy: 'slow' }, { ...base, faultStrategy: 'long-turn' }];
        return [base];
      },
    );

    auditCourse(
      'container',
      containerCourseAdapter,
      () => 'm-speed-1',
      (seq, base) => (seq >= 7 ? [{ ...base, modelIds: ['m-speed-0', 'm-speed-1', 'm-speed-2'] }] : [base]),
    );

    auditCourse(
      'lng',
      lngCourseAdapter,
      () => 'm-speed-1',
      (_seq, base) => [base],
    );

    auditCourse(
      'icebreaker',
      icebreakerCourseAdapter,
      () => 'm-yaw-open',
      (seq, base) => (seq === 19 ? [{ ...base, jamFault: true, stopOnJam: true }] : [base]),
    );

    auditCourse(
      'drilling',
      drillingCourseAdapter,
      () => 'm-dp',
      (seq, base) => {
        if (seq >= 8 && seq <= 19) return [{ ...base, decoupling: false }];
        return [base];
      },
    );

    auditCourse(
      'dredger',
      dredgerCourseAdapter,
      () => 'm-dredger',
      (_seq, base) => [base],
    );
  });

  it('wires all seven vessel hosts to single-call-per-frame planAdaptiveBatchStep', () => {
    const courseHosts = [
      'simulations/cruise-simulation.tsx',
      'simulations/container-simulation.tsx',
      'simulations/lng-simulation.tsx',
      'simulations/icebreaker-simulation.tsx',
      'simulations/drilling-simulation.tsx',
      'simulations/dredger-simulation.tsx',
    ];
    for (const rel of courseHosts) {
      const src = fs.readFileSync(path.join(SIM_ROOT, rel), 'utf8');
      expect(src, `${rel} should use planAdaptiveBatchStep`).toContain('planAdaptiveBatchStep(');
      expect(src, `${rel} should use course.traceSlice`).toContain('course.traceSlice(');
      expect(src, `${rel} should reset batchCarryRef`).toContain('batchCarryRef.current = 0');
    }
    const destroyerSrc = fs.readFileSync(path.join(SIM_ROOT, 'simulations/destroyer-simulation.tsx'), 'utf8');
    expect(destroyerSrc).toContain('planAdaptiveBatchStep(');
    expect(destroyerSrc).toContain('batchCarryRef.current = 0');
  });
});
