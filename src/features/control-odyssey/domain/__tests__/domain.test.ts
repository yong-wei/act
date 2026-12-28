import { describe, expect, it } from 'vitest';
import {
  computeControlOdysseyServerStep,
  replayControlOdysseyRunServer,
} from '@/lib/control-engine/server';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_ODYSSEY_LEVELS,
  HARDWARE_UPGRADE_PRICES,
  HARDWARE_UPGRADE_RULES,
  OdysseyExecution,
  SEA_SECTORS,
  buildRuntimeTierConfig,
  calculateOdysseyScore,
  computeLegacyRefundBreakdown,
  diagnoseCollision,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  getLevelConfigById,
  getTierConfig,
  maximumOdysseySteps,
  resolveLevelUnlock,
  resolveTierUnlock,
  sanitizeUnusedParams,
  validateOdysseyInputTrace,
} from '../public-api';
import {
  computeOfficialOdysseyTelemetry,
  replayOdysseyInput,
} from '../official-simulation';
import type { OdysseyRunConfig } from '@/lib/control-engine/odyssey-types';

describe('control-odyssey domain single source of truth', () => {
  it('defines 15 levels across 5 sea sectors and fixes level-2/3 unlocked=false', () => {
    expect(CONTROL_ODYSSEY_LEVELS).toHaveLength(15);
    expect(SEA_SECTORS).toHaveLength(5);

    const sectorLevelIds = SEA_SECTORS.flatMap((s) => [...s.levelIds]);
    expect(sectorLevelIds).toEqual(CONTROL_ODYSSEY_LEVELS.map((l) => l.id));

    expect(CONTROL_ODYSSEY_LEVELS[0].unlocked).toBe(true);
    for (const level of CONTROL_ODYSSEY_LEVELS.slice(1)) {
      expect(level.unlocked, level.id).toBe(false);
    }
  });

  it('mixes levelId into v2 sequence seeds and enforces |amplitude| >= 25', () => {
    const seenSeeds = new Set<number>();
    for (const level of CONTROL_ODYSSEY_LEVELS) {
      const silver = buildRuntimeTierConfig(getTierConfig(level.id, 'silver'), level.id, 2);
      const gold = buildRuntimeTierConfig(getTierConfig(level.id, 'gold'), level.id, 2);
      expect(silver.seedVersion).toBe(2);
      expect(gold.seedVersion).toBe(2);
      expect(silver.reference.events).toHaveLength(4);
      expect(gold.reference.events).toHaveLength(4);
      seenSeeds.add(silver.reference.seed!);
      seenSeeds.add(gold.reference.seed!);

      for (const ev of [...silver.reference.events, ...gold.reference.events]) {
        expect(Math.abs(ev.amplitude)).toBeGreaterThanOrEqual(25);
      }
    }
    expect(seenSeeds.size).toBe(30);
  });

  it('enforces bronze zero noise, hardware specs, tier restrictions, and legacy refund math', () => {
    expect(HARDWARE_UPGRADE_RULES).toHaveLength(3);
    expect(HARDWARE_UPGRADE_PRICES).toEqual([400, 900, 1600, 2800]);

    const bronzeLv1 = getHardwareSpecs({ actuator: 1, sensor: 1, avionics: 1 }, undefined, 'bronze', 42);
    expect(bronzeLv1.actuator).toEqual({ maxOutput: 2.0, maxRate: 45.0 });
    expect(bronzeLv1.sensor.noiseSigma).toBe(0);
    expect(bronzeLv1.sensor.quantizationStep).toBe(0);

    const silverLv1 = getHardwareSpecs({ actuator: 1, sensor: 1, avionics: 1 }, undefined, 'silver', 42);
    expect(silverLv1.sensor.noiseSigma).toBe(1.8);
    expect(silverLv1.sensor.quantizationStep).toBe(0.5);

    const gold10 = getTierConfig('level-10', 'gold');
    const restricted = getHardwareSpecs({ actuator: 5, sensor: 5, avionics: 5 }, gold10.restriction, 'gold', 42);
    expect(restricted.avionicsSlots).toBe(1);

    const gold15 = getTierConfig('level-15', 'gold');
    const extremeBounds = getEffectiveTuningBounds(
      ['P', 'PI', 'PD', 'PID', 'FF', 'SMITH'],
      { actuator: 5, sensor: 5, avionics: 5 },
      gold15.restriction,
    );
    expect(extremeBounds.bannedStructures).toContain('FF');
    expect(extremeBounds.allowedModules).not.toContain('FF');
    expect(extremeBounds.allowedModules).toContain('SMITH');

    // Legacy refund: P lv3 (200+400=600) + PID lv2 (1200) = 1800
    const refund = computeLegacyRefundBreakdown({ P: 3, PID: 2, PI: 1 });
    expect(refund.totalRefund).toBe(1800);
    expect(refund.breakdown).toEqual({ P: 600, PID: 1200 });
  });

  it('rejects mid-run difficultyScale changes and enforces v2 tuning/slot bounds', () => {
    const baseCfg: OdysseyRunConfig = {
      controlMode: 'AUTO',
      controllerId: 'P',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0, smithDelay: 0 },
      enableSpeedFeedback: false,
      enableFeedforward: false,
      enableSmithPredictor: false,
      difficultyScale: 1,
    };

    const cheatTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [
        { step: 0, command: 0, config: baseCfg },
        { step: 1150, command: 0, config: { ...baseCfg, difficultyScale: 0.7 } },
      ],
    };
    expect(() =>
      validateOdysseyInputTrace(cheatTrace, 'level-1', 'bronze', {
        unlockedStructures: ['P'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      }),
    ).toThrow('运行输入记录无效');

    // Avionics Lv1 allows only 1 auxiliary module
    const overSlotTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [
        {
          step: 0,
          command: 0,
          config: {
            ...baseCfg,
            enableSpeedFeedback: true,
            enableFeedforward: true,
            extraParams: { speedFeedbackTau: 0.2, speedFeedbackGain: 1, feedforwardGain: 0.5, smithDelay: 0 },
          },
        },
      ],
    };
    expect(() =>
      validateOdysseyInputTrace(overSlotTrace, 'level-1', 'bronze', {
        unlockedStructures: ['P', 'VFB', 'FF'],
        hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      }),
    ).toThrow('运行输入记录无效');

    // Default tierRestriction fallback blocks gold-banned FF on level-7 even when omitted
    const goldFfTrace = {
      version: 2,
      totalSteps: 1160,
      changes: [
        {
          step: 0,
          command: 0,
          config: {
            ...baseCfg,
            enableFeedforward: true,
            extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0.5, smithDelay: 0 },
          },
        },
      ],
    };
    expect(() =>
      validateOdysseyInputTrace(goldFfTrace, 'level-7', 'gold', {
        unlockedStructures: ['P', 'FF'],
        hardwareLevels: { actuator: 5, sensor: 5, avionics: 5 },
      }),
    ).toThrow('运行输入记录无效');

    // Sanitization zeroes unused parameters
    const dirty = sanitizeUnusedParams({
      ...baseCfg,
      controllerId: 'P',
      pidParams: { kp: 1.6, ki: 0.5, kd: 0.2 },
      enableSpeedFeedback: false,
      extraParams: { speedFeedbackTau: 0.4, speedFeedbackGain: 2, feedforwardGain: 0.5, smithDelay: 0.3 },
    });
    expect(dirty.pidParams.ki).toBe(0);
    expect(dirty.pidParams.kd).toBe(0);
    expect(dirty.extraParams.speedFeedbackTau).toBe(0);
    expect(dirty.extraParams.feedforwardGain).toBe(0);
    expect(dirty.extraParams.smithDelay).toBe(0);
  });

  it('resolves progression unlock and scoring rules deterministically', () => {
    expect(resolveLevelUnlock('level-1', {})).toBe(true);
    expect(resolveLevelUnlock('level-2', {})).toBe(false);
    expect(resolveLevelUnlock('level-2', { 'level-1': { overall: 9500 } })).toBe(true);

    expect(resolveTierUnlock('level-1', 'bronze', {})).toBe(true);
    expect(resolveTierUnlock('level-1', 'silver', {})).toBe(false);
    expect(resolveTierUnlock('level-1', 'silver', { 'level-1': 'bronze' })).toBe(true);
    expect(resolveTierUnlock('level-1', 'gold', { 'level-1': 'bronze' })).toBe(false);
    expect(resolveTierUnlock('level-1', 'gold', { 'level-1': 'silver' })).toBe(true);

    const score = calculateOdysseyScore(
      {
        maxOvershoot: 0,
        avgRelativeError: 0,
        steadyError: 0,
        settlingTime: 2.8,
        controlEnergy: 0.1,
        controlSmoothness: 0.1,
      },
      'bronze',
      1,
    );
    expect(score).toBe(10000);
  });

  it('produces actionable Chinese collision diagnosis', () => {
    const level1 = getLevelConfigById('level-1');
    const bronze = getTierConfig('level-1', 'bronze');
    const diag = diagnoseCollision({
      levelId: 'level-1',
      plantLabel: level1.plantLabel,
      worldX: 760,
      shipY: 335,
      shipV: 45,
      referenceY: 260,
      segment: { id: 38, x: 760, topY: 190, bottomY: 330, gapCenter: 260 },
      referenceConfig: bronze.reference,
      disturbanceConfig: bronze.disturbance,
      config: {
        controlMode: 'AUTO',
        controllerId: 'P',
        pidParams: { kp: 5.0, ki: 0, kd: 0 },
        extraParams: { speedFeedbackTau: 0, feedforwardGain: 0, smithDelay: 0 },
        enableSpeedFeedback: false,
        enableFeedforward: false,
        enableSmithPredictor: false,
        difficultyScale: 1,
      },
      actuatorSaturationRatio: 0.1,
    });
    expect(diag.causeCode).toBe('overshoot-hit');
    expect(diag.suggestedAdjustments.kpDelta).toBeLessThan(0);
  });

  it('keeps batch replay zero-deviation vs step-by-step and preserves level-1 bronze 2.8s calibration', () => {
    const exec = new OdysseyExecution('level-1', 'bronze', {
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      seedVersion: 2,
    });
    const cfg: OdysseyRunConfig = {
      controlMode: 'AUTO',
      controllerId: 'P',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0, smithDelay: 0 },
      enableSpeedFeedback: false,
      enableFeedforward: false,
      enableSmithPredictor: false,
      difficultyScale: 1,
    };

    while (!exec.terminal) {
      exec.advance(cfg, 0, computeControlOdysseyServerStep);
    }
    expect(exec.terminal).toBe('VICTORY');
    const stepMetrics = exec.getMetrics();
    expect(stepMetrics.settlingTime).toBeCloseTo(2.8, 10);

    const replay = replayOdysseyInput({
      levelId: 'level-1',
      tier: 'bronze',
      unlockedStructures: ['P'],
      hardwareLevels: { actuator: 1, sensor: 1, avionics: 1 },
      inputTrace: exec.getInputTrace(),
    });
    expect(replay.metrics.settlingTime).toBeCloseTo(stepMetrics.settlingTime, 12);
    expect(replay.metrics.maxOvershoot).toBeCloseTo(stepMetrics.maxOvershoot, 12);
    expect(replay.metrics.avgRelativeError).toBeCloseTo(stepMetrics.avgRelativeError, 12);
    expect(replay.metrics.steadyError).toBeCloseTo(stepMetrics.steadyError, 12);
    expect(replay.metrics.controlEnergy).toBeCloseTo(stepMetrics.controlEnergy, 12);
    expect(replay.metrics.controlSmoothness).toBeCloseTo(stepMetrics.controlSmoothness, 12);
    expect(Math.abs(replay.finalState.y - exec.state.y)).toBeLessThanOrEqual(1e-12);

    const official = computeOfficialOdysseyTelemetry({
      levelId: 'level-1',
      tier: 'bronze',
      controllerId: 'P',
      controlMode: 'AUTO',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      unlockedStructures: ['P'],
      hardwareLevels: ARENA_STANDARD_HARDWARE_LEVELS,
      seedVersion: 2,
    });
    expect(official.settlingTime).toBeCloseTo(2.8, 10);

    // Direct batch replay check with Lead compensator and 2-DOF
    const leadBatch = replayControlOdysseyRunServer({
      model: {
        type: 'transferFunction',
        coefficientOrder: 'ascending',
        numerator: [120],
        denominator: [0, 1],
        delay: 0,
      },
      disturbanceTau: 0.6,
      tierConfig: {
        ...buildRuntimeTierConfig(getTierConfig('level-1', 'bronze'), 'level-1', 2),
        seedVersion: 2,
      },
      difficultyScale: 1,
      actuator: { maxOutput: 4.2, maxRate: 150.0 },
      sensor: { noiseSigma: 0, quantizationStep: 0, seed: 1 },
      dt: 1 / 60,
      trace: {
        version: 2,
        totalSteps: maximumOdysseySteps('level-1', 'bronze'),
        changes: [
          {
            step: 0,
            command: 0,
            config: {
              ...cfg,
              compensator: { kind: 'lead', gain: 1.2, zeroFreq: 2.0, poleFreq: 8.0 },
              twoDof: { enabled: true, tauR: 0.25 },
            },
          },
        ],
      },
    });
    expect(leadBatch.terminal).toBe('VICTORY');
    expect(leadBatch.metrics.settlingTime).toBeGreaterThan(0);
  });
});
