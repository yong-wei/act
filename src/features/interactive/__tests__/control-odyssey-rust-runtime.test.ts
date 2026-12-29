import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  CONTROL_ODYSSEY_LEVELS,
  OdysseyExecution,
  buildRuntimeTierConfig,
  buildRustSimulationRequest,
  createInitialRustSimulationState,
  getHardwareSpecs,
  getTierConfig,
  getTransferFunctionModel,
} from '@/features/control-odyssey/domain/public-api';
import {
  buildOfficialOdysseyReplayControllerConfig,
  computeOfficialOdysseyTelemetry,
  replayOdysseyInput,
} from '@/features/control-odyssey/domain/official-simulation';
import {
  computeControlOdysseyServerStep,
  replayControlOdysseyRunServer,
} from '@/lib/control-engine/server';

describe('control odyssey Rust runtime adapter', () => {
  it('marks level-data transfer function coefficients as ascending for Rust', () => {
    const level = CONTROL_ODYSSEY_LEVELS.find((item) => item.id === 'level-1');
    expect(level).toBeTruthy();

    const model = getTransferFunctionModel(level!.model);
    const request = buildRustSimulationRequest({
      dt: 1 / 60,
      inputCommand: 0,
      disturbance: 0,
      plantModel: model,
      mode: 'MANUAL',
      state: createInitialRustSimulationState(200),
      pid: { kp: 0, ki: 0, kd: 0 },
      outputLimits: { manual: 1 },
    });

    expect(request.model.coefficientOrder).toBe('ascending');
    expect(request.model.denominator).toEqual([0, 1]);
  });

  it('maps controller levels, setpoint state, and output disturbance into the Rust request', () => {
    const level = CONTROL_ODYSSEY_LEVELS.find((item) => item.id === 'level-15')!;
    const state = createInitialRustSimulationState(200);
    state.r = 240;

    const request = buildRustSimulationRequest({
      dt: 1 / 60,
      inputCommand: 0,
      disturbance: -18,
      plantModel: getTransferFunctionModel(level.model),
      mode: 'AUTO',
      state,
      pid: { kp: 2.2, ki: 0.4, kd: 0.1 },
      speedFeedback: { enabled: true, tau: 0.7 },
      feedforward: { enabled: true, gain: 0.5, base: 200 },
      smithPredictor: { enabled: true, delay: 0.3 },
      outputLimits: { manual: 3, p: 3, i: 2, d: 1, vfb: 4, ff: 5 },
    });

    expect(request.input.disturbance).toBe(-18);
    expect(request.state.r).toBe(240);
    expect(request.controller.limits).toEqual({ manual: 3, p: 3, i: 2, d: 1, vfb: 4, ff: 5 });
    expect(request.controller.speedFeedback?.enabled).toBe(true);
    expect(request.controller.feedforward?.enabled).toBe(true);
    expect(request.controller.smithPredictor?.enabled).toBe(true);
    expect(request.model.delay).toBe(0.15);
  });

  it('initializes derivative-on-measurement state for the Rust stepper', () => {
    const state = createInitialRustSimulationState(200);

    expect(state.prevFeedbackY).toBe(200);
    expect(state.derivativeState).toBe(0);
  });

  it('keeps game level transfer functions strictly proper to avoid instant ship teleports', () => {
    for (const level of CONTROL_ODYSSEY_LEVELS) {
      const model = getTransferFunctionModel(level.model);
      const numeratorOrder = model.numerator.length - 1;
      const denominatorOrder = model.denominator.length - 1;

      expect(
        numeratorOrder,
        `${level.id} should not have a direct feedthrough term in the game plant`,
      ).toBeLessThan(denominatorOrder);
    }
  });

  it('keeps the production domain execution and canvas off the old TypeScript numeric plant', () => {
    const executionSource = readFileSync(
      path.join(process.cwd(), 'src/features/control-odyssey/domain/run-execution.ts'),
      'utf8',
    );
    const canvasSource = readFileSync(
      path.join(process.cwd(), 'src/features/control-odyssey/ui/GameCanvas.tsx'),
      'utf8',
    );

    expect(executionSource).not.toContain('createLinearPlant');
    expect(executionSource).toContain('buildRustSimulationRequest');
    expect(canvasSource).toContain('computeSimulationStepBrowserSync');
  });

  it('computes official Odyssey telemetry on the server instead of trusting client metrics', () => {
    const metrics = computeOfficialOdysseyTelemetry({
      levelId: 'level-1',
      tier: 'bronze',
      controllerId: 'PID',
      controlMode: 'AUTO',
      pidParams: { kp: 2.1, ki: 0.4, kd: 0.12 },
      controllerLevels: { P: 3, PI: 3, PD: 3, PID: 1, VFB: 0, FF: 0, SMITH: 0 },
    });

    expect(metrics.officialTelemetrySource).toBe('server-rust-simulation');
    expect(metrics.settlingTime).toBeGreaterThan(0);
    expect(metrics.settlingTime).toBeLessThan(20);
    expect(metrics.controlEnergy).toBeGreaterThanOrEqual(0);
  });

  it('keeps P level 5 and v2 level-1 bronze Kp=1.6 settling time calibrated at 2.8s', () => {
    const tierConfig = getTierConfig('level-1', 'bronze');
    const originalDistance = tierConfig.distance;
    const runPLevelFive = () => computeOfficialOdysseyTelemetry({
      levelId: 'level-1',
      tier: 'bronze',
      controllerId: 'P',
      controlMode: 'AUTO',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      controllerLevels: { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
    });
    const runV2Bronze = () => computeOfficialOdysseyTelemetry({
      levelId: 'level-1',
      tier: 'bronze',
      controllerId: 'P',
      controlMode: 'AUTO',
      pidParams: { kp: 1.6, ki: 0, kd: 0, derivativeTau: 0.05 },
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      seedVersion: 2,
    });

    expect(originalDistance).toBe(3000);
    try {
      const standardRoute = runPLevelFive();
      const v2Route = runV2Bronze();
      tierConfig.distance = originalDistance * 2;
      const extendedRoute = runPLevelFive();

      expect(standardRoute.settlingTime).toBeCloseTo(2.8, 10);
      expect(v2Route.settlingTime).toBeCloseTo(2.8, 10);
      expect(extendedRoute.settlingTime).toBeCloseTo(standardRoute.settlingTime, 10);
    } finally {
      tierConfig.distance = originalDistance;
    }
  });

  it('labels maintained Odyssey settling-time copy as 调节时间', () => {
    const arenaDocs = readFileSync(
      path.join(process.cwd(), 'docs/arena/11-odyssey-and-advanced-workbenches.md'),
      'utf8',
    );
    const resultSource = readFileSync(
      path.join(process.cwd(), 'src/features/control-odyssey/ui/ResultModal.tsx'),
      'utf8',
    );

    expect(arenaDocs).toContain('settlingTime：调节时间；');
    expect(arenaDocs).not.toContain('settlingTime：通关时间');
    expect(resultSource).toContain('调节时间');
    expect(resultSource).toContain('metrics.settlingTime.toFixed(2)');
    expect(resultSource).not.toContain('通关时间');
  });

  it('builds deterministic sequence references with |amplitude| >= 25 and per-level seeds in seedVersion=2', () => {
    for (const tier of ['silver', 'gold'] as const) {
      const level1A = buildRuntimeTierConfig(getTierConfig('level-1', tier), 'level-1', 2);
      const level1B = buildRuntimeTierConfig(getTierConfig('level-1', tier), 'level-1', 2);
      const level4 = buildRuntimeTierConfig(getTierConfig('level-4', tier), 'level-4', 2);
      const v1 = buildRuntimeTierConfig(getTierConfig('level-1', tier), 'level-1', 1);

      expect(level1A.reference.seed).toBe(level1B.reference.seed);
      expect(level1A.reference.events).toEqual(level1B.reference.events);
      expect(level1A.reference.events).toHaveLength(4);
      expect(level1A.reference.seed).not.toBe(level4.reference.seed);
      expect(level1A.reference.seed).not.toBe(v1.reference.seed);

      for (const ev of [...level1A.reference.events, ...level4.reference.events]) {
        expect(Math.abs(ev.amplitude)).toBeGreaterThanOrEqual(25);
      }
    }
  });

  it('clamps official replay controller parameters to server-side unlock levels', () => {
    const replayController = buildOfficialOdysseyReplayControllerConfig({
      controllerId: 'PID',
      pidParams: { kp: 2.1, ki: 0.4, kd: 0.12 },
      extraParams: { speedFeedbackTau: 2, feedforwardGain: 2, smithDelay: 2 },
      enableSpeedFeedback: true,
      enableFeedforward: true,
      enableSmithPredictor: true,
      controllerLevels: { P: 1, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
    });

    expect(replayController.controllerId).toBe('P');
    expect(replayController.pid).toEqual({ kp: 0.1, ki: 0, kd: 0 });
    expect(replayController.enableSpeedFeedback).toBe(false);
    expect(replayController.enableFeedforward).toBe(false);
    expect(replayController.enableSmithPredictor).toBe(false);
    expect(replayController.extraParams).toEqual({
      speedFeedbackTau: 0,
      feedforwardGain: 0,
      smithDelay: 0,
    });
  });

  it('rejects manual official Odyssey replay until input traces are persisted', () => {
    expect(() => computeOfficialOdysseyTelemetry({
      levelId: 'level-1',
      tier: 'bronze',
      controllerId: 'P',
      controlMode: 'MANUAL',
      pidParams: { kp: 2.1, ki: 0, kd: 0 },
      controllerLevels: { P: 3, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 },
    })).toThrow('Manual Odyssey runs require input trace replay');
  });

  it('keeps the PD visual layer from redrawing the full AUV hull silhouette', () => {
    const source = readFileSync(
      path.join(process.cwd(), 'src/features/control-odyssey/ui/AuvAvatar.tsx'),
      'utf8',
    );
    const dLayerStart = source.indexOf('{hasD && (');
    const dLayerEnd = source.indexOf('{hasTwoDof && (', dLayerStart);
    const dLayerSource = source.slice(dLayerStart, dLayerEnd);

    expect(dLayerStart).toBeGreaterThan(0);
    expect(dLayerSource).not.toContain('hullGradId');
    expect(dLayerSource).not.toContain('M54 51');
  });

  it('discretizes Lead, Lag, and Lead-Lag compensators via Tustin and rejects invalid frequencies', () => {
    const plantModel = getTransferFunctionModel(CONTROL_ODYSSEY_LEVELS[0].model);
    const baseState = {
      ...createInitialRustSimulationState(200),
      lastMode: 'auto' as const,
      r: 260,
    };

    const runStep = (compensator: {
      kind: 'none' | 'lead' | 'lag' | 'lead_lag';
      gain: number;
      zeroFreq: number;
      poleFreq: number;
      zeroFreq2?: number;
      poleFreq2?: number;
    }) =>
      computeControlOdysseyServerStep(
        buildRustSimulationRequest({
          dt: 1 / 60,
          inputCommand: 0,
          disturbance: 0,
          plantModel,
          mode: 'AUTO',
          state: { ...baseState },
          pid: { kp: 1.5, ki: 0, kd: 0 },
          compensator,
          actuator: { maxOutput: 10, maxRate: 1000 },
        }),
      );

    const baseline = runStep({ kind: 'none', gain: 1, zeroFreq: 2, poleFreq: 8 });
    const lead = runStep({ kind: 'lead', gain: 1.5, zeroFreq: 2, poleFreq: 10 });
    const lag = runStep({ kind: 'lag', gain: 1.2, zeroFreq: 8, poleFreq: 1 });
    const leadLag = runStep({
      kind: 'lead_lag',
      gain: 1.2,
      zeroFreq: 2,
      poleFreq: 10,
      zeroFreq2: 4,
      poleFreq2: 0.8,
    });

    expect(lead.sample.control).toBeGreaterThan(baseline.sample.control);
    expect(lead.sample.controllerTerms.compensator).toBeGreaterThan(0);
    expect(Number.isFinite(lag.sample.control)).toBe(true);
    expect(leadLag.state.compensatorState).toHaveLength(4);

    expect(() => runStep({ kind: 'lead', gain: 1, zeroFreq: 0, poleFreq: 8 })).toThrow();
    expect(() => runStep({ kind: 'lag', gain: 1, zeroFreq: 2, poleFreq: -2 })).toThrow();
  });

  it('applies VFB gain K_vfb from pre-disturbance velocity and isolates 2-DOF setpoint filtering', () => {
    const plantModel = getTransferFunctionModel(CONTROL_ODYSSEY_LEVELS[0].model);
    const state = {
      ...createInitialRustSimulationState(200),
      lastMode: 'auto' as const,
      r: 260,
      v: 120,
    };

    const vfbOne = computeControlOdysseyServerStep(
      buildRustSimulationRequest({
        dt: 1 / 60,
        inputCommand: 0,
        disturbance: 30,
        plantModel,
        mode: 'AUTO',
        state: { ...state },
        pid: { kp: 1.2, ki: 0, kd: 0 },
        speedFeedback: { enabled: true, tau: 0.02, gain: 1.0 },
        actuator: { maxOutput: 10, maxRate: 1000 },
      }),
    );

    const vfbScaled = computeControlOdysseyServerStep(
      buildRustSimulationRequest({
        dt: 1 / 60,
        inputCommand: 0,
        disturbance: 30,
        plantModel,
        mode: 'AUTO',
        state: { ...state },
        pid: { kp: 1.2, ki: 0, kd: 0 },
        speedFeedback: { enabled: true, tau: 0.02, gain: 2.5 },
        actuator: { maxOutput: 10, maxRate: 1000 },
      }),
    );

    expect(vfbOne.sample.controllerTerms.vfb).toBeLessThan(0);
    expect(vfbScaled.sample.controllerTerms.vfb).toBeCloseTo(
      vfbOne.sample.controllerTerms.vfb * 2.5,
      10,
    );
    expect(() =>
      computeControlOdysseyServerStep(
        buildRustSimulationRequest({
          dt: 1 / 60,
          inputCommand: 0,
          disturbance: 30,
          plantModel,
          mode: 'AUTO',
          state: { ...state },
          pid: { kp: 1.2, ki: 0, kd: 0 },
          speedFeedback: { enabled: true, tau: 0, gain: 1.0 },
          actuator: { maxOutput: 10, maxRate: 1000 },
        }),
      ),
    ).toThrow(/speed feedback tau/i);

    const twoDofStep = computeControlOdysseyServerStep(
      buildRustSimulationRequest({
        dt: 1 / 60,
        inputCommand: 0,
        disturbance: 0,
        plantModel,
        mode: 'AUTO',
        state: { ...createInitialRustSimulationState(200), lastMode: 'auto', r: 260, setpointFilterState: 200 },
        pid: { kp: 1.5, ki: 0, kd: 0 },
        feedforward: { enabled: true, gain: 1.0, base: 200 },
        twoDof: { enabled: true, tauR: 0.5 },
        actuator: { maxOutput: 10, maxRate: 1000 },
      }),
    );

    expect(twoDofStep.sample.reference).toBe(260);
    expect(twoDofStep.sample.filteredReference).toBeGreaterThan(200);
    expect(twoDofStep.sample.filteredReference).toBeLessThan(260);
    // Feedforward uses raw state.r (260), not filteredReference
    expect(twoDofStep.sample.controllerTerms.ff).toBeCloseTo((260 - 200) / 200, 10);
  });

  it('prevents integral windup under actuator saturation and supports deterministic sensor noise/quantization', () => {
    const plantModel = getTransferFunctionModel(CONTROL_ODYSSEY_LEVELS[0].model);

    const runSaturatedSteps = (antiWindup: boolean) => {
      let state = { ...createInitialRustSimulationState(200), lastMode: 'auto' as const, r: 360 };
      for (let i = 0; i < 15; i += 1) {
        const res = computeControlOdysseyServerStep(
          buildRustSimulationRequest({
            dt: 1 / 60,
            inputCommand: 0,
            disturbance: 0,
            plantModel,
            mode: 'AUTO',
            state,
            pid: { kp: 3.0, ki: 2.0, kd: 0.1, derivativeTau: 0.05, antiWindup },
            actuator: { maxOutput: 0.5, maxRate: 100 },
            stepIndex: i,
          }),
        );
        expect(res.sample.actuatorSaturated).toBe(true);
        state = res.state;
      }
      return state.integral;
    };

    const clampedIntegral = runSaturatedSteps(true);
    const woundUpIntegral = runSaturatedSteps(false);
    expect(clampedIntegral).toBeLessThan(woundUpIntegral);

    const sensorCfg = { noiseSigma: 1.5, quantizationStep: 0.5, seed: 20261228 };
    const runNoisy = () => {
      let state = { ...createInitialRustSimulationState(200), lastMode: 'auto' as const, r: 240 };
      const outputs: number[] = [];
      for (let i = 0; i < 10; i += 1) {
        const res = computeControlOdysseyServerStep(
          buildRustSimulationRequest({
            dt: 1 / 60,
            inputCommand: 0,
            disturbance: 0,
            plantModel,
            mode: 'AUTO',
            state,
            pid: { kp: 1.6, ki: 0, kd: 0 },
            actuator: { maxOutput: 4.0, maxRate: 150 },
            sensor: sensorCfg,
            stepIndex: i,
          }),
        );
        expect(res.sample.output).toBeCloseTo(Math.round(res.sample.output / 0.5) * 0.5, 10);
        outputs.push(res.sample.output);
        state = res.state;
      }
      return outputs;
    };

    expect(runNoisy()).toEqual(runNoisy());

    const bronzeSpecs = getHardwareSpecs({ actuator: 1, sensor: 1, avionics: 1 }, undefined, 'bronze');
    expect(bronzeSpecs.sensor.noiseSigma).toBe(0);
    expect(bronzeSpecs.sensor.quantizationStep).toBe(0);
  });

  it('guards invert() against non-finite matrices without panicking', () => {
    const rustSource = readFileSync(
      path.join(process.cwd(), 'rust/control-engine/src/control_odyssey_runtime.rs'),
      'utf8',
    );
    const invertStart = rustSource.indexOf('fn invert(');
    const invertEnd = rustSource.indexOf('#[cfg(test)]', invertStart);
    const invertBody = rustSource.slice(invertStart, invertEnd);

    expect(invertBody).toContain('is_finite()');
    expect(invertBody).toContain('matrix contains non-finite value');
    expect(invertBody).toContain('.unwrap_or(std::cmp::Ordering::Equal)');
    expect(invertBody).not.toContain('.unwrap()');

    // Extreme coefficients produce +/-Inf in A = [-a0/a2, ...] and must return Err without panicking
    expect(() =>
      computeControlOdysseyServerStep(
        buildRustSimulationRequest({
          dt: 1 / 60,
          inputCommand: 0,
          disturbance: 0,
          plantModel: {
            type: 'transfer_function',
            numerator: [1],
            denominator: [1e308, 1, 1e-11],
            delay: 0,
          },
          mode: 'AUTO',
          state: createInitialRustSimulationState(200),
          pid: { kp: 1, ki: 0, kd: 0 },
        }),
      ),
    ).toThrow(/non-finite|singular/i);
  });

  it('matches replay_odyssey_run_json batch replay to step-by-step execution within 1e-12', () => {
    const execution = new OdysseyExecution('level-1', 'silver', {
      unlockedStructures: ['P', 'PI', 'PD', 'PID', 'LEAD', 'VFB', 'FF', 'TWO_DOF'],
      hardwareLevels: { actuator: 3, sensor: 3, avionics: 4 },
      seedVersion: 2,
    });
    const baseConfig = {
      controlMode: 'AUTO' as const,
      controllerId: 'PID' as const,
      pidParams: { kp: 2.0, ki: 0.2, kd: 0.1, derivativeTau: 0.05 },
      extraParams: { speedFeedbackTau: 0.15, speedFeedbackGain: 0.8, feedforwardGain: 0.4, smithDelay: 0 },
      enableSpeedFeedback: true,
      enableFeedforward: true,
      enableSmithPredictor: false,
      difficultyScale: 1,
      compensator: { kind: 'lead' as const, gain: 1.1, zeroFreq: 3, poleFreq: 12 },
      twoDof: { enabled: true, tauR: 0.15 },
      hardwareLevels: { actuator: 3, sensor: 3, avionics: 4 },
      seedVersion: 2 as const,
    };

    while (!execution.terminal) {
      const step = execution.trace.totalSteps;
      const tuned = step >= 300
        ? { ...baseConfig, pidParams: { ...baseConfig.pidParams, kp: 2.2 } }
        : baseConfig;
      execution.advance(tuned, 0, computeControlOdysseyServerStep);
    }

    expect(execution.terminal).toBe('VICTORY');

    const replay = replayOdysseyInput({
      levelId: 'level-1',
      tier: 'silver',
      inputTrace: execution.getInputTrace(),
      unlockedStructures: ['P', 'PI', 'PD', 'PID', 'LEAD', 'VFB', 'FF', 'TWO_DOF'],
      hardwareLevels: { actuator: 3, sensor: 3, avionics: 4 },
      seedVersion: 2,
    });

    const stepMetrics = execution.getMetrics();
    expect(Math.abs(replay.metrics.settlingTime - stepMetrics.settlingTime)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.maxOvershoot - stepMetrics.maxOvershoot)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.steadyError - stepMetrics.steadyError)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.avgRelativeError - stepMetrics.avgRelativeError)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.controlEnergy - stepMetrics.controlEnergy)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.controlSmoothness - stepMetrics.controlSmoothness)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.finalState.y - execution.state.y)).toBeLessThanOrEqual(1e-12);

    // Also verify direct batch WASM invocation
    const tierCfg = execution.tierConfig;
    const hwSpecs = execution.hardwareSpecs!;
    const directBatch = replayControlOdysseyRunServer({
      model: {
        type: 'transferFunction',
        coefficientOrder: 'ascending',
        numerator: execution.plantModel.numerator,
        denominator: execution.plantModel.denominator,
        delay: execution.plantModel.delay ?? 0,
      },
      disturbanceTau: execution.levelConfig.disturbanceTau ?? 0.6,
      tierConfig: {
        tier: 'silver',
        distance: tierCfg.distance,
        reference: tierCfg.reference,
        disturbance: tierCfg.disturbance,
        envelope: tierCfg.envelope,
        seedVersion: 2,
      },
      difficultyScale: 1,
      hardwareSpecs: {
        actuator: hwSpecs.actuator,
        sensor: hwSpecs.sensor,
        avionicsSlots: hwSpecs.avionicsSlots,
      },
      dt: 1 / 60,
      trace: {
        version: 2,
        totalSteps: execution.trace.totalSteps,
        changes: execution.trace.changes,
      },
    });
    expect(directBatch.terminal).toBe('VICTORY');
    expect(directBatch.totalSteps).toBe(execution.trace.totalSteps);
  });
});
