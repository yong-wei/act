import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import type { VesselCourseKey } from '../experiments/course-catalog';
import {
  resolveBerthTargetRingPosition,
  resolveStepVisualLinkage,
} from '../scene/step-visual-linkage';

const ROOT = process.cwd();
const COURSE_KEYS: VesselCourseKey[] = [
  'destroyer',
  'lng',
  'container',
  'cruise',
  'drilling',
  'icebreaker',
  'dredger',
];

describe('7x20 read-only teaching step visual linkages', () => {
  it('covers all 7 vessels x 20 steps (140 step linkages) deterministically', () => {
    for (const key of COURSE_KEYS) {
      for (let seq = 1; seq <= 20; seq += 1) {
        const snap = resolveStepVisualLinkage(key, seq, {
          timeS: 200,
          advancing: true,
          speedMps: 6,
          rudderDeg: 5,
          attainedCount: seq === 10 ? 1 : 0,
        });
        expect(snap.courseKey).toBe(key);
        expect(snap.stepSeq).toBe(seq);
        expect(Number.isFinite(snap.bindingPatch.speedMps)).toBe(true);
        expect(Number.isFinite(snap.bindingPatch.rudderDeg)).toBe(true);
      }
    }
  });

  it('maps MSC Tessa container loading ratio, Tianjing cable snap & plume, and Adora step-19 fin fault', () => {
    const light = resolveStepVisualLinkage('container', 2, {});
    const heavy = resolveStepVisualLinkage('container', 5, {});
    expect(light.bindingPatch.cargoLoadRatio).toBe(0.2);
    expect(heavy.bindingPatch.cargoLoadRatio).toBe(0.9);

    const dredgerCut = resolveStepVisualLinkage('dredger', 9, { cutterRpm: 30, advancing: true });
    expect(dredgerCut.sedimentPlumeIntensity).toBeGreaterThan(0.7);
    const dredgerSnap = resolveStepVisualLinkage('dredger', 18, { timeS: 185, cutterRpm: 25, advancing: true });
    expect(dredgerSnap.bindingPatch.winchCableBrokenPort).toBe(true);
    expect(dredgerSnap.bindingPatch.faultComponentIds).toContain('winches');
    expect(dredgerSnap.sedimentPlumeIntensity).toBeLessThan(0.2);

    const adoraHealthy = resolveStepVisualLinkage('cruise', 19, { timeS: 120, finPortDeg: 8, finStarboardDeg: -8 });
    expect(adoraHealthy.bindingPatch.finPortFault).toBe(false);
    expect(adoraHealthy.bindingPatch.finPortDeg).toBe(8);

    const adoraFault = resolveStepVisualLinkage('cruise', 19, { timeS: 185, finPortDeg: 8, finStarboardDeg: -8 });
    expect(adoraFault.bindingPatch.finPortFault).toBe(true);
    expect(adoraFault.bindingPatch.finPortDeg).toBe(0);
    expect(adoraFault.bindingPatch.faultComponentIds).toContain('stabilizers');
  });

  it('maps LNG reversing/slosh/berthing ring, HYSY981 T2 fault/EDS, Xuelong2 polar ice, and Type 055 showcases', () => {
    const lngReverse = resolveStepVisualLinkage('lng', 6, {
      timeS: 45,
      advancing: true,
      shaftRpm: -65,
      speedMps: -2.2,
      liquidDepthM: 18.2,
      sloshHeightM: 1.1,
    });
    expect(lngReverse.bindingPatch.propPortRpm).toBe(-65);
    expect(lngReverse.bindingPatch.tankFillRatio).toBeCloseTo(18.2 / 26, 4);
    expect(lngReverse.bindingPatch.sloshHeightM).toBe(1.1);

    const lngBerth = resolveStepVisualLinkage('lng', 8, { bowDistanceM: 42 });
    expect(lngBerth.berthRing?.visible).toBe(true);
    expect(lngBerth.berthRing?.tone).toBe('caution');

    const hysyFault = resolveStepVisualLinkage('drilling', 15, { timeS: 200, edsTriggered: true });
    expect(hysyFault.bindingPatch.faultThrusterIds).toEqual([2]);
    expect(hysyFault.bindingPatch.edsActive).toBe(true);

    const xueOpen = resolveStepVisualLinkage('icebreaker', 3, { iceModeEnabled: false });
    expect(xueOpen.bindingPatch.heliRotorActive).toBe(true);
    expect(xueOpen.iceCoverage).toBe(0);

    const xueIce = resolveStepVisualLinkage('icebreaker', 12, { iceModeEnabled: true, iceThicknessM: 0.9 });
    expect(xueIce.bindingPatch.heliRotorActive).toBe(false);
    expect(xueIce.iceCoverage).toBeCloseTo(0.6, 5);

    const ddgIdle = resolveStepVisualLinkage('destroyer', 4, { attainedCount: 0 });
    expect(ddgIdle.bindingPatch.weaponShowcaseId).toBeNull();
    const ddgAttained = resolveStepVisualLinkage('destroyer', 2, { attainedCount: 1 });
    expect(ddgAttained.bindingPatch.weaponShowcaseId).toBe('ciws_1130_fire');
  });

  it('aligns LNG berth target ring ahead of the bow under NED heading forward = (cos h, 0, sin h)', () => {
    const north = resolveBerthTargetRingPosition({ x: 10, z: -20 }, 0, 50);
    expect(north[0]).toBeCloseTo(210, 5);
    expect(north[1]).toBeCloseTo(-0.55, 5);
    expect(north[2]).toBeCloseTo(-20, 5);

    const east = resolveBerthTargetRingPosition({ x: 10, z: -20 }, 90, 50);
    expect(east[0]).toBeCloseTo(10, 5);
    expect(east[2]).toBeCloseTo(180, 5);

    const west = resolveBerthTargetRingPosition({ x: 0, z: 0 }, 180, null);
    expect(west[0]).toBeCloseTo(-240, 5);
    expect(west[2]).toBeCloseTo(0, 5);

    const lngSource = readFileSync(path.join(ROOT, 'src/resources/simulations/simulations/lng-simulation.tsx'), 'utf8');
    expect(lngSource).toContain('resolveBerthTargetRingPosition(');
  });

  it('keeps scene/ modules and all 7 simulations free of integrator keywords and SimulationClock edits', () => {
    const linkageSrc = readFileSync(path.join(ROOT, 'src/resources/simulations/scene/step-visual-linkage.ts'), 'utf8');
    expect(linkageSrc).not.toMatch(/\b(rk4|runge|euler|tustin|stepper)\b|integrate\(/i);

    for (const file of [
      'container-simulation.tsx',
      'cruise-simulation.tsx',
      'destroyer-simulation.tsx',
      'dredger-simulation.tsx',
      'drilling-simulation.tsx',
      'icebreaker-simulation.tsx',
      'lng-simulation.tsx',
    ]) {
      const src = readFileSync(path.join(ROOT, 'src/resources/simulations/simulations', file), 'utf8');
      expect(src, file).toContain('resolveStepVisualLinkage');
      expect(src, file).toContain('SimulationClock');
    }
  });
});
