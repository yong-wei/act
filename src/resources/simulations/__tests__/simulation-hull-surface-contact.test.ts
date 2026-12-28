import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  createNearFieldSurfaceQuery,
  DEFAULT_GERSTNER_SEA_STATE,
  GERSTNER_WATER_BASE_Y,
  gerstnerAmplitudeScale,
  NEAR_FIELD_VISIBLE_WAVES,
} from '../scene/water/gerstner-water';
import { computeGerstnerDisplacement } from '../scene/water/gerstner-waves';
import { vesselWaterlineY } from '../scene/water/water-datum';
import type { MarineShoreSegment } from '../scene/environment/scene-layouts';

const ROOT = process.cwd();
const readSource = (relative: string) =>
  readFileSync(path.join(ROOT, 'src/resources/simulations', relative), 'utf8');

/** 测试岸线：世界 x=400 处的南北向长直岸（近场域内、远离原点）。 */
const SHORE: readonly MarineShoreSegment[] = [
  { id: 'east-test-shore', from: [400, -2000], to: [400, 2000], shoreDepthMeters: 6 },
];

describe('CPU near-field query shares the GPU surface definition (#2117)', () => {
  it('applies shore attenuation inside the query (same input as the GPU vertex path)', () => {
    const scale = gerstnerAmplitudeScale(DEFAULT_GERSTNER_SEA_STATE);
    const originX = 0;
    const originZ = 0;
    const probe = { x: 420, z: 30 };
    let withShoreRange = 0;
    let withoutShoreRange = 0;
    let analyticRange = 0;
    for (let step = 0; step < 40; step += 1) {
      const t = step * 0.35;
      const withShore = createNearFieldSurfaceQuery(scale, originX, originZ, t, {
        shoreSegments: SHORE,
        shoreFadeBandMeters: 400,
      }).heightAt(probe.x, probe.z);
      const withoutShore = createNearFieldSurfaceQuery(scale, originX, originZ, t).heightAt(
        probe.x,
        probe.z,
      );
      const analytic = computeGerstnerDisplacement(
        NEAR_FIELD_VISIBLE_WAVES,
        probe.x,
        probe.z,
        t,
      ).y * scale;
      withShoreRange = Math.max(withShoreRange, withShore);
      withoutShoreRange = Math.max(withoutShoreRange, withoutShore);
      analyticRange = Math.max(analyticRange, analytic);
    }
    // 岸线附近（距岸 20m）波幅被同公式衰减（岸边残量 0.15）。
    expect(withShoreRange).toBeLessThan(withoutShoreRange * 0.8);
    // 深水（无岸线输入）查询与解析带限场同口径（既有声明容差内）。
    expect(withoutShoreRange).toBeLessThan(analyticRange * 1.3 + 1.3);
  });

  it('keeps the query unchanged when no shore segments are declared', () => {
    const scale = gerstnerAmplitudeScale(4);
    const a = createNearFieldSurfaceQuery(scale, 0, 0, 3.25).heightAt(120, -80);
    const b = createNearFieldSurfaceQuery(scale, 0, 0, 3.25, {
      shoreSegments: [],
      shoreFadeBandMeters: 400,
    }).heightAt(120, -80);
    expect(a).toBe(b);
  });
});

describe('shared visual time across the fleet (#2117)', () => {
  it('drives wake history and wave sampling from the same visual time and pose', () => {
    const surface = readSource('scene/water/shared-ocean-surface.tsx');
    expect(surface).toContain('const seconds = visualTime(state, delta);');
    expect(surface).toContain('advanceRef.current(config.timeSampler?.(seconds) ?? seconds,');
    expect(surface).toContain('const pose = config.poseAt(seconds);');
    expect(surface).toContain('history?.advance(seconds);');
    for (const sim of ['destroyer', 'drilling', 'container', 'cruise', 'icebreaker', 'dredger', 'lng']) {
      const source = readSource(`simulations/${sim}-simulation.tsx`);
      const water = source.match(/<MarineWater\b[\s\S]*?\/>/)?.[0];
      for (const input of ['worldSpeedSampler', 'positionSampler', 'shipHeadingSampler', 'waveCondition', 'resetToken']) {
        expect(water, sim).toContain(input + '={');
      }
      expect(source, sim).not.toContain('timeRef.current = frameState.clock.getElapsedTime()');
      expect(source, sim).not.toContain('timeRef.current = state.clock.getElapsedTime()');
    }
  });

  it('the hook drives its time from the shared visual clock with frame memoization', () => {
    const water = readSource('scene/water/gerstner-water.tsx');
    expect(water).toContain('export function useNearFieldWaterHeight');
    expect(water).toContain('useMarineVisualTime()');
    expect(water).toContain('cacheRef.current = null');
  });
});

describe('explicit waterline mounts (#2117)', () => {
  it('mounts live heave against the shared datum once, without adding wave height a second time', () => {
    const component = readSource('components/versioned-fleet-ship.tsx');
    expect(component).toContain('waterYSampler ? waterYSampler() : (live?.waterY ?? waterY)');
    expect(component).toContain('position.set(px, resolvedWaterY, pz)');
    for (const heave of [-0.5, 0, 0.7]) {
      expect(vesselWaterlineY(heave)).toBeCloseTo(GERSTNER_WATER_BASE_Y + heave);
    }
    for (const sim of ['container', 'cruise', 'dredger', 'icebreaker', 'lng', 'drilling']) {
      const source = readSource('simulations/' + sim + '-simulation.tsx');
      expect(source, sim).toContain('poseRef={props.poseRef}');
      expect(source, sim).not.toContain('waterYSampler=');
      expect(source, sim).toMatch(/waterY=\{(?:vesselWaterlineY\(|GERSTNER_WATER_BASE_Y \+ )/);
      expect(source, sim).toMatch(/waterY: (?:vesselWaterlineY\(-|GERSTNER_WATER_BASE_Y - )\w+\.truth\.position_ned\[2\]/);
    }
  });

  it('uses measured roll for cruise and LNG without substituting the sloshing angle', () => {
    for (const sim of ['cruise', 'lng']) {
      const source = readSource('simulations/' + sim + '-simulation.tsx');
      expect(source, sim).toMatch(/rollRad: (?:toRadians\(frame\.attitudeDeg\.roll\)|frame\.attitudeDeg\.roll \* Math\.PI \/ 180)/);
      expect(source, sim).toMatch(/extraEuler=\{\{ x: props\.pitch\w+, z: props\.roll\w+ \}\}/);
      expect(source, sim).toContain('waveCondition={waveVisual}');
    }
    expect(readSource('components/versioned-fleet-ship.tsx')).toContain('live?.rollRad ?? extraEuler?.z ?? 0');
  });

  it('keeps the semi-submersible moon pool open without rectangular water cutouts', () => {
    const drilling = readSource('simulations/drilling-simulation.tsx');
    expect(drilling).not.toContain('hullExclusionSampler=');
    // 不再通过平台包围框挖空水面，月池由实际模型几何保留。
    const centerExcluded = /\{ centerX: 0,/.test(drilling);
    expect(centerExcluded).toBe(false);
  });
});

describe('simulation clocks restored after rig unification (#2117 review)', () => {
  it('advances a single fixed-step clock per experiment and resets on restart', () => {
    for (const sim of ['container', 'cruise', 'lng', 'dredger', 'drilling', 'icebreaker', 'destroyer']) {
      const source = readSource('simulations/' + sim + '-simulation.tsx');
      expect(source, sim).toMatch(/new SimulationClock\(\{\s*dt:\s*SIMULATION_FIXED_STEP_SECONDS/);
      expect(source.match(/clockRef\.current\.advance\(/g), sim).toHaveLength(1);
      expect(source, sim).toContain('clockRef.current.reset()');
      expect(source, sim).not.toMatch(/timeRef\.current\s*=\s*\w+\.clock\.getElapsedTime/);
    }
  });

  it('computes the shallow-water factor per fragment (tessellation-independent)', () => {
    const material = readSource('scene/water/gerstner-water-material.ts');
    expect(material).toContain('vec2 shoreEffects(vec2 worldXZ)');
    expect(material).toContain('shoreFx.x');
    // 顶点阶段不再输出浅水 varying（振幅衰减保留在顶点——几何量）。
    expect(material).not.toContain('vShoreShallow01');
  });
});

describe('far-field vertex budget (#2117)', () => {
  it('spends vertices on the near field: the waveless far plane uses minimal tessellation', () => {
    const bands = readSource('scene/water/ocean-bands.ts');
    expect(bands).toContain('high: { size: 60000, resolution: 32 }');
    expect(bands).toContain('medium: { size: 60000, resolution: 16 }');
    expect(bands).toContain('low: { size: 60000, resolution: 8 }');
    // 近场分辨率保持档位无关的交互基准（2048m/256²）。
    expect(bands).toContain('high: { size: 2048, resolution: 256 }');
  });
});
