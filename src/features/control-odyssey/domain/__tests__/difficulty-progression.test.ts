import { describe, expect, it } from 'vitest';
import { computeControlOdysseyServerStep } from '@/lib/control-engine/server';
import type {
  CompensatorConfig,
  ControlHardwareLevels,
  LevelTier,
  OdysseyRunConfig,
  OdysseyStructureId,
  TwoDofConfig,
} from '@/lib/control-engine/odyssey-types';
import {
  CONTROL_ODYSSEY_LEVELS,
  FIRST_CLEAR_BONUS_BY_TIER,
  LevelGenerator,
  OdysseyExecution,
  buildRuntimeTierConfig,
  diagnoseCollision,
  getEffectiveTuningBounds,
  getFirstClearBonus,
  getLevelModelForSeedVersion,
  getTierConfig,
  getTransferFunctionModel,
  isOpenLoopUnstableModel,
  isValidCompensatorFrequencies,
  normalizeCompensatorFrequencies,
  validateOdysseyInputTrace,
} from '../public-api';
import { replayOdysseyInput } from '../official-simulation';

const ALL_STRUCTURES: readonly OdysseyStructureId[] = [
  'P',
  'PI',
  'PD',
  'PID',
  'LEAD',
  'LAG',
  'LEAD_LAG',
  'VFB',
  'FF',
  'SMITH',
  'TWO_DOF',
];

interface VerifiedPassSpec {
  levelId: string;
  tier: LevelTier;
  hw: ControlHardwareLevels;
  controllerId: 'P' | 'PI' | 'PD' | 'PID';
  kp: number;
  ki?: number;
  kd?: number;
  derivativeTau?: number;
  smithDelay?: number;
  vfb?: { gain: number; tau: number };
  ff?: number;
  compensator?: CompensatorConfig;
  twoDof?: TwoDofConfig;
}

const hw = (actuator: number, sensor: number, avionics: number): ControlHardwareLevels => ({
  actuator,
  sensor,
  avionics,
});

const lead = (gain: number, zeroFreq: number, poleFreq: number): CompensatorConfig => ({
  kind: 'lead',
  gain,
  zeroFreq,
  poleFreq,
});

const buildRunConfig = (spec: VerifiedPassSpec, difficultyScale: number): OdysseyRunConfig => ({
  controlMode: 'AUTO',
  controllerId: spec.controllerId,
  pidParams: {
    kp: spec.kp,
    ki: spec.ki ?? 0,
    kd: spec.kd ?? 0,
    ...(spec.derivativeTau !== undefined ? { derivativeTau: spec.derivativeTau } : {}),
  },
  extraParams: {
    speedFeedbackTau: spec.vfb?.tau ?? 0,
    speedFeedbackGain: spec.vfb?.gain ?? 0,
    feedforwardGain: spec.ff ?? 0,
    smithDelay: spec.smithDelay ?? 0,
  },
  enableSpeedFeedback: Boolean(spec.vfb),
  enableFeedforward: spec.ff !== undefined,
  enableSmithPredictor: spec.smithDelay !== undefined,
  ...(spec.compensator ? { compensator: spec.compensator } : {}),
  ...(spec.twoDof ? { twoDof: spec.twoDof } : {}),
  difficultyScale,
  hardwareLevels: spec.hw,
  seedVersion: 2,
});

const VERIFIED_STANDARD_SPECS: readonly VerifiedPassSpec[] = [
  // Sector 1: Shallow Bay
  { levelId: 'level-1', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 1.6 },
  { levelId: 'level-1', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'P', kp: 3.0 },
  { levelId: 'level-1', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'P', kp: 3.0 },
  { levelId: 'level-2', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.0 },
  { levelId: 'level-2', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PI', kp: 3.0, ki: 4.8 },
  { levelId: 'level-2', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'PI', kp: 3.0, ki: 4.8 },
  { levelId: 'level-3', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 4.0 },
  { levelId: 'level-3', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.0 },
  { levelId: 'level-3', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.0 },
  // Sector 2: Thermocline Shelf
  { levelId: 'level-4', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.5 },
  { levelId: 'level-4', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.5 },
  { levelId: 'level-4', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.5 },
  { levelId: 'level-5', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-5', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-5', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-6', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 3.8, smithDelay: 0.75 },
  { levelId: 'level-6', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 8.5, kd: 2.5, smithDelay: 0.75 },
  { levelId: 'level-6', tier: 'gold', hw: hw(2, 1, 1), controllerId: 'PD', kp: 9.0, kd: 3.5, smithDelay: 0.75 },
  // Sector 3: Abyssal Trench
  { levelId: 'level-7', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-7', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-7', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-8', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 3.5 },
  { levelId: 'level-8', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PID', kp: 5.0, ki: 4.8, kd: 2.5 },
  { levelId: 'level-8', tier: 'gold', hw: hw(2, 1, 1), controllerId: 'PID', kp: 5.0, ki: 4.8, kd: 2.5 },
  { levelId: 'level-9', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PID', kp: 3.5, ki: 4.8, kd: 1.8, smithDelay: 0.7 },
  { levelId: 'level-9', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PID', kp: 4.5, ki: 4.8, kd: 1.8, smithDelay: 0.7 },
  { levelId: 'level-9', tier: 'gold', hw: hw(2, 1, 1), controllerId: 'PID', kp: 3.5, ki: 4.8, kd: 1.8, smithDelay: 0.7 },
  // Sector 4: Hydrothermal Vent
  { levelId: 'level-10', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 7.5, ki: 4.8 },
  { levelId: 'level-10', tier: 'silver', hw: hw(2, 2, 3), controllerId: 'PID', kp: 7.5, ki: 4.8, kd: 1.5, derivativeTau: 0.15, ff: 2.0 },
  { levelId: 'level-10', tier: 'gold', hw: hw(3, 2, 3), controllerId: 'PID', kp: 7.5, ki: 3.5, kd: 1.5, derivativeTau: 0.15, ff: 2.0 },
  { levelId: 'level-11', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-11', tier: 'silver', hw: hw(2, 2, 1), controllerId: 'PD', kp: 9.0, kd: 4.8, vfb: { gain: 3.5, tau: 0.08 } },
  { levelId: 'level-11', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PD', kp: 10.0, kd: 4.8, vfb: { gain: 4.0, tau: 0.08 } },
  // Sector 5: Polar Ice Rift
  { levelId: 'level-12', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 10.0, ki: 4.8, twoDof: { enabled: true, tauR: 1.1 } },
  { levelId: 'level-12', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PI', kp: 9.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.8 } },
  { levelId: 'level-12', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PI', kp: 9.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.8 } },
  { levelId: 'level-13', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 7.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.2 } },
  { levelId: 'level-13', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PI', kp: 7.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.9 } },
  { levelId: 'level-13', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.5, compensator: lead(1.5, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.9 } },
  { levelId: 'level-14', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 8.0, ki: 4.8, compensator: lead(2.2, 0.8, 7.5) },
  { levelId: 'level-14', tier: 'silver', hw: hw(3, 2, 1), controllerId: 'PI', kp: 8.0, ki: 4.8, compensator: lead(2.2, 0.8, 7.5) },
  { levelId: 'level-14', tier: 'gold', hw: hw(3, 2, 1), controllerId: 'PI', kp: 8.0, ki: 4.8, compensator: lead(2.2, 0.8, 7.5) },
  { levelId: 'level-15', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
  { levelId: 'level-15', tier: 'silver', hw: hw(2, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
  { levelId: 'level-15', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
];

const VERIFIED_NARROW_SPECS: readonly VerifiedPassSpec[] = [
  { levelId: 'level-1', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 1.6 },
  { levelId: 'level-1', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'P', kp: 3.0 },
  { levelId: 'level-1', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'P', kp: 3.0 },
  { levelId: 'level-2', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PI', kp: 3.0, ki: 4.8 },
  { levelId: 'level-2', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PI', kp: 3.0, ki: 4.8 },
  { levelId: 'level-2', tier: 'gold', hw: hw(2, 1, 1), controllerId: 'PI', kp: 3.0, ki: 4.8 },
  { levelId: 'level-3', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.0 },
  { levelId: 'level-3', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 3.5 },
  { levelId: 'level-3', tier: 'gold', hw: hw(2, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.0 },
  { levelId: 'level-4', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.5 },
  { levelId: 'level-4', tier: 'silver', hw: hw(2, 1, 1), controllerId: 'PD', kp: 9.0, kd: 4.5 },
  { levelId: 'level-4', tier: 'gold', hw: hw(2, 2, 3), controllerId: 'PD', kp: 9.0, kd: 4.5, derivativeTau: 0.15 },
  { levelId: 'level-5', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-5', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-5', tier: 'gold', hw: hw(1, 1, 1), controllerId: 'P', kp: 9.5, smithDelay: 0.9 },
  { levelId: 'level-6', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PD', kp: 10.0, kd: 3.8, smithDelay: 0.75 },
  { levelId: 'level-6', tier: 'silver', hw: hw(2, 2, 1), controllerId: 'PD', kp: 8.5, kd: 2.5, smithDelay: 0.75 },
  { levelId: 'level-6', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PD', kp: 10.0, kd: 3.8, smithDelay: 0.75 },
  { levelId: 'level-7', tier: 'bronze', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-7', tier: 'silver', hw: hw(1, 1, 1), controllerId: 'PD', kp: 6.5, kd: 4.5 },
  { levelId: 'level-7', tier: 'gold', hw: hw(2, 2, 3), controllerId: 'PD', kp: 6.5, kd: 4.5, derivativeTau: 0.15 },
  { levelId: 'level-8', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 1.0, 6.0) },
  { levelId: 'level-8', tier: 'silver', hw: hw(2, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 1.0, 6.0) },
  { levelId: 'level-8', tier: 'gold', hw: hw(2, 2, 3), controllerId: 'PID', kp: 5.0, ki: 4.8, kd: 2.0, derivativeTau: 0.15, compensator: lead(1.3, 1.0, 6.0) },
  { levelId: 'level-9', tier: 'bronze', hw: hw(2, 1, 3), controllerId: 'PID', kp: 3.5, ki: 4.8, kd: 1.8, derivativeTau: 0.15, smithDelay: 0.7 },
  { levelId: 'level-9', tier: 'silver', hw: hw(2, 2, 3), controllerId: 'PID', kp: 3.5, ki: 4.8, kd: 1.8, derivativeTau: 0.15, smithDelay: 0.7 },
  { levelId: 'level-9', tier: 'gold', hw: hw(2, 2, 3), controllerId: 'PID', kp: 4.5, ki: 4.8, kd: 2.5, derivativeTau: 0.15, smithDelay: 0.7 },
  { levelId: 'level-10', tier: 'bronze', hw: hw(3, 1, 3), controllerId: 'PID', kp: 7.5, ki: 4.8, kd: 1.5, derivativeTau: 0.15, ff: 2.0 },
  { levelId: 'level-10', tier: 'silver', hw: hw(3, 2, 3), controllerId: 'PID', kp: 7.5, ki: 4.8, kd: 1.5, derivativeTau: 0.15, ff: 2.0 },
  { levelId: 'level-10', tier: 'gold', hw: hw(3, 2, 3), controllerId: 'PID', kp: 7.5, ki: 3.5, kd: 1.5, derivativeTau: 0.15, ff: 2.0 },
  { levelId: 'level-11', tier: 'bronze', hw: hw(2, 1, 3), controllerId: 'PD', kp: 9.0, kd: 4.8, derivativeTau: 0.2, vfb: { gain: 3.5, tau: 0.08 } },
  { levelId: 'level-11', tier: 'silver', hw: hw(3, 2, 3), controllerId: 'PD', kp: 10.0, kd: 4.8, derivativeTau: 0.2, vfb: { gain: 4.0, tau: 0.08 } },
  { levelId: 'level-11', tier: 'gold', hw: hw(3, 2, 3), controllerId: 'PD', kp: 10.0, kd: 4.8, derivativeTau: 0.2, vfb: { gain: 4.0, tau: 0.08 } },
  { levelId: 'level-12', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'PI', kp: 10.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.1 } },
  { levelId: 'level-12', tier: 'silver', hw: hw(2, 2, 1), controllerId: 'PI', kp: 10.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.5 } },
  { levelId: 'level-12', tier: 'gold', hw: hw(2, 2, 1), controllerId: 'PI', kp: 10.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 0.8 } },
  { levelId: 'level-13', tier: 'bronze', hw: hw(3, 1, 1), controllerId: 'PI', kp: 5.0, ki: 4.5, compensator: lead(1.5, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.2 } },
  { levelId: 'level-13', tier: 'silver', hw: hw(3, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.5, compensator: lead(1.5, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.2 } },
  { levelId: 'level-13', tier: 'gold', hw: hw(3, 2, 1), controllerId: 'PI', kp: 4.5, ki: 5.0, compensator: lead(1.5, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.2 } },
  { levelId: 'level-14', tier: 'bronze', hw: hw(3, 1, 1), controllerId: 'PI', kp: 8.0, ki: 4.8, compensator: lead(2.2, 0.8, 7.5) },
  { levelId: 'level-14', tier: 'silver', hw: hw(3, 2, 1), controllerId: 'PI', kp: 6.0, ki: 3.5, compensator: lead(1.5, 0.8, 5.5) },
  { levelId: 'level-14', tier: 'gold', hw: hw(3, 2, 1), controllerId: 'PI', kp: 6.0, ki: 3.5, compensator: lead(1.5, 0.8, 5.5) },
  { levelId: 'level-15', tier: 'bronze', hw: hw(3, 1, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
  { levelId: 'level-15', tier: 'silver', hw: hw(3, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
  { levelId: 'level-15', tier: 'gold', hw: hw(3, 2, 1), controllerId: 'PI', kp: 5.0, ki: 4.8, compensator: lead(1.4, 0.8, 5.5), twoDof: { enabled: true, tauR: 1.8 } },
];

describe('Control Odyssey progressive difficulty v2.3 regression gate', () => {
  it('enforces nested corridors across scales {0.7, 1.0, 1.3}: full-route Gold ⊂ Silver and shared-prefix Gold ⊂ Silver ⊂ Bronze', () => {
    for (const level of CONTROL_ODYSSEY_LEVELS) {
      const b = buildRuntimeTierConfig(getTierConfig(level.id, 'bronze'), level.id, 2);
      const s = buildRuntimeTierConfig(getTierConfig(level.id, 'silver'), level.id, 2);
      const g = buildRuntimeTierConfig(getTierConfig(level.id, 'gold'), level.id, 2);

      expect(g.envelope.margin, level.id).toBeLessThan(s.envelope.margin);
      expect(s.envelope.margin, level.id).toBeLessThan(b.envelope.margin);
      expect(s.reference.events, level.id).toEqual(g.reference.events);
      expect(s.reference.events[0], level.id).toEqual(b.reference.events[0]);
      expect(s.reference.seed, level.id).not.toBe(g.reference.seed);

      const secondStepAt = s.reference.events[1].at;

      for (const scale of [0.7, 1.0, 1.3]) {
        const scaleEnv = (env: typeof b.envelope) => ({
          ...env,
          margin: Math.max(20, env.margin * scale),
        });
        const bSegs = new LevelGenerator().generateSegments(
          b.distance,
          b.distance,
          b.reference,
          scaleEnv(b.envelope),
          b.disturbance,
        );
        const sSegs = new LevelGenerator().generateSegments(
          s.distance,
          s.distance,
          s.reference,
          scaleEnv(s.envelope),
          s.disturbance,
        );
        const gSegs = new LevelGenerator().generateSegments(
          g.distance,
          g.distance,
          g.reference,
          scaleEnv(g.envelope),
          g.disturbance,
        );

        expect(gSegs.length).toBe(sSegs.length);
        expect(bSegs.length).toBe(sSegs.length);
        for (let i = 0; i < gSegs.length; i += 1) {
          if (gSegs[i].x < g.distance) {
            // Full route: Gold strictly nested inside Silver
            expect(gSegs[i].topY, `${level.id}@${gSegs[i].x} s=${scale}`).toBeGreaterThanOrEqual(sSegs[i].topY - 1e-9);
            expect(gSegs[i].bottomY, `${level.id}@${gSegs[i].x} s=${scale}`).toBeLessThanOrEqual(sSegs[i].bottomY + 1e-9);
            // Shared e1 prefix (before Silver/Gold diverge at e2): Gold ⊂ Silver ⊂ Bronze
            if (gSegs[i].x < secondStepAt) {
              expect(sSegs[i].topY, `${level.id}@${sSegs[i].x} s=${scale}`).toBeGreaterThanOrEqual(bSegs[i].topY - 1e-9);
              expect(sSegs[i].bottomY, `${level.id}@${sSegs[i].x} s=${scale}`).toBeLessThanOrEqual(bSegs[i].bottomY + 1e-9);
            }
          }
        }
      }
    }
  });

  it('blocks Kp=0 zero-control exploit across all 45 level-tiers and difficultyScale in {0.7, 1.0, 1.3} (0/135)', () => {
    for (const level of CONTROL_ODYSSEY_LEVELS) {
      for (const tier of ['bronze', 'silver', 'gold'] as const) {
        for (const scale of [0.7, 1.0, 1.3]) {
          const exec = new OdysseyExecution(level.id, tier, {
            unlockedStructures: ['P'],
            hardwareLevels: hw(1, 1, 1),
            seedVersion: 2,
          });
          const zeroCfg: OdysseyRunConfig = {
            controlMode: 'AUTO',
            controllerId: 'P',
            pidParams: { kp: 0, ki: 0, kd: 0 },
            extraParams: { speedFeedbackTau: 0, speedFeedbackGain: 0, feedforwardGain: 0, smithDelay: 0 },
            enableSpeedFeedback: false,
            enableFeedforward: false,
            enableSmithPredictor: false,
            difficultyScale: scale,
            seedVersion: 2,
          };
          while (!exec.terminal) {
            exec.advance(zeroCfg, 0, computeControlOdysseyServerStep);
          }
          expect(exec.terminal, `${level.id} ${tier} scale=${scale}`).toBe('GAME_OVER');
        }
      }
    }
  }, 30_000);

  it('verifies all 45 level-tiers pass at scale=1.0 with zero TS/Rust batch replay deviation', () => {
    expect(VERIFIED_STANDARD_SPECS).toHaveLength(45);
    for (const spec of VERIFIED_STANDARD_SPECS) {
      const exec = new OdysseyExecution(spec.levelId, spec.tier, {
        unlockedStructures: ALL_STRUCTURES,
        hardwareLevels: spec.hw,
        seedVersion: 2,
      });
      const cfg = buildRunConfig(spec, 1.0);
      while (!exec.terminal) {
        exec.advance(cfg, 0, computeControlOdysseyServerStep);
      }
      expect(exec.terminal, `${spec.levelId} ${spec.tier} @1.0`).toBe('VICTORY');

      const replay = replayOdysseyInput({
        levelId: spec.levelId,
        tier: spec.tier,
        inputTrace: exec.getInputTrace(),
        unlockedStructures: ALL_STRUCTURES,
        hardwareLevels: spec.hw,
        seedVersion: 2,
      });
      const stepMetrics = exec.getMetrics();
      expect(Math.abs(replay.metrics.settlingTime - stepMetrics.settlingTime)).toBeLessThanOrEqual(1e-12);
      expect(Math.abs(replay.finalState.y - exec.state.y)).toBeLessThanOrEqual(1e-12);
    }
  }, 45_000);

  it('verifies all 45 level-tiers remain solvable at narrow high-score scale=0.7', () => {
    expect(VERIFIED_NARROW_SPECS).toHaveLength(45);
    for (const spec of VERIFIED_NARROW_SPECS) {
      const exec = new OdysseyExecution(spec.levelId, spec.tier, {
        unlockedStructures: ALL_STRUCTURES,
        hardwareLevels: spec.hw,
        seedVersion: 2,
      });
      const cfg = buildRunConfig(spec, 0.7);
      while (!exec.terminal) {
        exec.advance(cfg, 0, computeControlOdysseyServerStep);
      }
      expect(exec.terminal, `${spec.levelId} ${spec.tier} @0.7`).toBe('VICTORY');

      const replay = replayOdysseyInput({
        levelId: spec.levelId,
        tier: spec.tier,
        inputTrace: exec.getInputTrace(),
        unlockedStructures: ALL_STRUCTURES,
        hardwareLevels: spec.hw,
        seedVersion: 2,
      });
      expect(replay.trace.totalSteps).toBe(exec.trace.totalSteps);
    }
  }, 45_000);

  it('enforces compensator gain [0.2, 2.5], frequency ratio <= 10, unstable-plant detection, first-clear rewards, and 380px diagnosis window', () => {
    const bounds = getEffectiveTuningBounds(ALL_STRUCTURES, hw(3, 3, 3));
    expect(bounds.compensatorGain).toEqual([0.2, 2.5]);
    expect(isValidCompensatorFrequencies({ kind: 'lead', zeroFreq: 0.8, poleFreq: 8.0 })).toBe(true);
    expect(isValidCompensatorFrequencies({ kind: 'lead', zeroFreq: 0.5, poleFreq: 6.0 })).toBe(false);
    expect(isValidCompensatorFrequencies({ kind: 'lag', zeroFreq: 6.0, poleFreq: 0.5 })).toBe(false);

    const normalizedLead = normalizeCompensatorFrequencies({
      kind: 'lead',
      gain: 1.5,
      zeroFreq: 0.4,
      poleFreq: 20,
    });
    expect(isValidCompensatorFrequencies(normalizedLead)).toBe(true);
    expect(normalizedLead.poleFreq / normalizedLead.zeroFreq).toBeLessThanOrEqual(10 + 1e-9);

    expect(() =>
      validateOdysseyInputTrace(
        {
          version: 2,
          totalSteps: 1160,
          changes: [
            {
              step: 0,
              command: 0,
              config: buildRunConfig(
                {
                  levelId: 'level-1',
                  tier: 'bronze',
                  hw: hw(2, 2, 2),
                  controllerId: 'P',
                  kp: 1.6,
                  compensator: lead(3.0, 1.0, 5.0),
                },
                1.0,
              ),
            },
          ],
        },
        'level-1',
        'bronze',
        { unlockedStructures: ALL_STRUCTURES, hardwareLevels: hw(2, 2, 2) },
      ),
    ).toThrow('运行输入记录无效');

    const unstableIds = CONTROL_ODYSSEY_LEVELS.filter((l) => isOpenLoopUnstableModel(l.model)).map((l) => l.id);
    expect(unstableIds).toEqual(['level-12', 'level-13', 'level-15']);

    expect(FIRST_CLEAR_BONUS_BY_TIER).toEqual({ bronze: 350, silver: 550, gold: 800 });
    expect(getFirstClearBonus('bronze')).toBe(350);
    expect(getFirstClearBonus('silver')).toBe(550);
    expect(getFirstClearBonus('gold')).toBe(800);

    // 350px after step at 700m (within 380px causal ramp diagnosis window)
    const diag = diagnoseCollision({
      levelId: 'level-15',
      plantLabel: '终极混合',
      worldX: 1050,
      shipY: 220,
      shipV: 5,
      referenceY: 280,
      segment: { id: 52, x: 1050, topY: 238, bottomY: 322, gapCenter: 280 },
      referenceConfig: { type: 'step', base: 200, events: [{ at: 700, amplitude: 80 }] },
      config: buildRunConfig(
        { levelId: 'level-15', tier: 'bronze', hw: hw(2, 1, 1), controllerId: 'P', kp: 1.0 },
        1.0,
      ),
      actuatorSaturationRatio: 0,
    });
    expect(diag.causeCode).toBe('lag-hit');
  });

  it('freezes complete seedVersion=1 legacy plants, bronze +60 steps, gold disturbances, and legacy replay parity', () => {
    const v1L2 = getLevelModelForSeedVersion('level-2', 1);
    const v2L2 = getLevelModelForSeedVersion('level-2', 2);
    expect(getTransferFunctionModel(v1L2.model)).toEqual({
      type: 'transfer_function',
      numerator: [120],
      denominator: [1, 0.6],
      delay: undefined,
    });
    expect(getTransferFunctionModel(v2L2.model)).toEqual({
      type: 'transfer_function',
      numerator: [44],
      denominator: [1, 0.8],
      delay: undefined,
    });

    const v1L5 = getLevelModelForSeedVersion('level-5', 1);
    expect(v1L5.model.delay).toBe(0.5);

    const v1L2Bronze = buildRuntimeTierConfig(getTierConfig('level-2', 'bronze'), 'level-2', 1);
    expect(v1L2Bronze.envelope).toEqual({ margin: 70 });
    expect(v1L2Bronze.reference.events).toEqual([{ at: 700, amplitude: 60 }]);

    const v1L1Gold = buildRuntimeTierConfig(getTierConfig('level-1', 'gold'), 'level-1', 1);
    expect(v1L1Gold.envelope).toEqual({ margin: 55 });
    expect(v1L1Gold.disturbance.events).toEqual([
      { at: 900, amplitude: 24, duration: 140 },
      { at: 1700, amplitude: -30, duration: 160 },
      { at: 2400, amplitude: 20, duration: 120 },
    ]);

    // Historical v1 replay on level-2 bronze with P(kp=1.6) succeeds on frozen v1 (120/(1+0.6s), +60, margin=70)
    // even though v2 level-2 bronze uses 44/(1+0.8s), +70, margin=44
    const legacyLevels = { P: 5, PI: 0, PD: 0, PID: 0, VFB: 0, FF: 0, SMITH: 0 };
    const exec = new OdysseyExecution('level-2', 'bronze', legacyLevels);
    const legacyCfg: OdysseyRunConfig = {
      controlMode: 'AUTO',
      controllerId: 'P',
      pidParams: { kp: 1.6, ki: 0, kd: 0 },
      extraParams: { speedFeedbackTau: 0, feedforwardGain: 0, smithDelay: 0 },
      enableSpeedFeedback: false,
      enableFeedforward: false,
      enableSmithPredictor: false,
      difficultyScale: 1,
      outputLevels: legacyLevels,
    };
    while (!exec.terminal) {
      exec.advance(legacyCfg, 0, computeControlOdysseyServerStep);
    }
    expect(exec.terminal).toBe('VICTORY');

    const replay = replayOdysseyInput({
      levelId: 'level-2',
      tier: 'bronze',
      controllerLevels: legacyLevels,
      inputTrace: exec.getInputTrace(),
    });
    expect(Math.abs(replay.finalState.y - exec.state.y)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs(replay.metrics.steadyError - exec.getMetrics().steadyError)).toBeLessThanOrEqual(1e-12);
  });
});
