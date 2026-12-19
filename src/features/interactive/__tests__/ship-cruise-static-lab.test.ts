import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
  buildControlStageLabRequest,
  ControlStageLab,
  type ControlStageLabScene,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import { controlStageLabPluginSet } from '@/features/interactive/shared/manifest-runtime/plugins/control-stage-lab-module';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';

describe('ship_cruise_static_lab Rust/WASM kernel & fail-closed contract', () => {
  it('computes authoritative static ship cruise metrics across all 5 modes and boundary gains via Rust WASM', () => {
    const reqP45 = buildControlStageLabRequest('ship_cruise_static_lab', {
      K: 4.5,
      T: 1,
      zeta: 0.5,
      wn: 2,
      gain: 1,
      shipCruise: {
        mode: 'prop_negative',
        feedbackGainK: 4.5,
        windDisturbanceD: -1.0,
        actualCoeffA: 2.0,
        noiseStepDn: 0.2,
        constantBiasN: 0.0,
      },
    });
    expect(reqP45.outputs).toEqual(['static_ship_cruise']);

    const resP45 = computeControlAnalysisServer(reqP45).staticShipCruise!;
    expect(resP45.calmSteadySpeed).toBeCloseTo(9.0, 9);
    expect(resP45.windSteadySpeed).toBeCloseTo(8.8, 9);
    expect(resP45.windExtraDrop).toBeCloseTo(0.2, 9);
    expect(resP45.noiseAbsDeltaU).toBeCloseTo(0.9, 9);
    expect(resP45.comparisonBars).toHaveLength(5);

    const resP95Bias = computeControlAnalysisServer(
      buildControlStageLabRequest('ship_cruise_static_lab', {
        K: 9.5,
        T: 1,
        zeta: 0.5,
        wn: 2,
        gain: 1,
        shipCruise: {
          mode: 'prop_negative',
          feedbackGainK: 9.5,
          windDisturbanceD: 0.0,
          actualCoeffA: 2.0,
          noiseStepDn: 0.2,
          constantBiasN: 0.2,
        },
      }),
    ).staticShipCruise!;
    expect(resP95Bias.calmSteadySpeed).toBeCloseTo(9.5, 9);
    expect(resP95Bias.windExtraDrop).toBeCloseTo(0.1, 9);
    expect(resP95Bias.noiseAbsDeltaU).toBeCloseTo(1.9, 9);
    expect(resP95Bias.biasSteadySpeed).toBeCloseTo(9.31, 9);
    expect(resP95Bias.windConstraintMet).toBe(true);
    expect(resP95Bias.noiseConstraintMet).toBe(false);
    expect(resP95Bias.singleKConflictExists).toBe(true);

    // K = 6.0 exact noise boundary
    const resK6 = computeControlAnalysisServer(
      buildControlStageLabRequest('ship_cruise_static_lab', {
        K: 6.0,
        T: 1,
        zeta: 0.5,
        wn: 2,
        gain: 1,
        shipCruise: {
          mode: 'prop_negative',
          feedbackGainK: 6.0,
          windDisturbanceD: -1.0,
          actualCoeffA: 2.0,
          noiseStepDn: 0.2,
        },
      }),
    ).staticShipCruise!;
    expect(resK6.noiseAbsDeltaU).toBeCloseTo(1.2, 9);
    expect(resK6.noiseConstraintMet).toBe(true);
    expect(resK6.windConstraintMet).toBe(false);

    // K = 0 pure proportional gives u = 0, not fixed open loop u = 5
    const resK0 = computeControlAnalysisServer(
      buildControlStageLabRequest('ship_cruise_static_lab', {
        K: 0.0,
        T: 1,
        zeta: 0.5,
        wn: 2,
        gain: 1,
        shipCruise: {
          mode: 'prop_negative',
          feedbackGainK: 0.0,
          windDisturbanceD: -1.0,
          actualCoeffA: 2.0,
          noiseStepDn: 0.2,
        },
      }),
    ).staticShipCruise!;
    expect(resK0.calmSteadySpeed).toBeCloseTo(0.0, 9);
    expect(resK0.actualSteadySpeed).toBeCloseTo(-2.0, 9);
    expect(resK0.steadyControlU).toBeCloseTo(0.0, 9);

    // Target FF + FB under full load a = 1.8 gives 180 / 18.1 ≈ 9.94475
    const resTargetCompLoad = computeControlAnalysisServer(
      buildControlStageLabRequest('ship_cruise_static_lab', {
        K: 9.5,
        T: 1,
        zeta: 0.5,
        wn: 2,
        gain: 1,
        shipCruise: {
          mode: 'target_ff_plus_fb',
          feedbackGainK: 9.5,
          windDisturbanceD: 0.0,
          actualCoeffA: 1.8,
          noiseStepDn: 0.2,
        },
      }),
    ).staticShipCruise!;
    expect(resTargetCompLoad.actualSteadySpeed).toBeCloseTo(180 / 18.1, 6);

    // Disturbance FF + mild FB (K = 5.0 <= 6.0) satisfies both constraints
    const resDistComp = computeControlAnalysisServer(
      buildControlStageLabRequest('ship_cruise_static_lab', {
        K: 5.0,
        T: 1,
        zeta: 0.5,
        wn: 2,
        gain: 1,
        shipCruise: {
          mode: 'dist_ff_plus_fb',
          feedbackGainK: 5.0,
          windDisturbanceD: -1.0,
          actualCoeffA: 2.0,
          noiseStepDn: 0.2,
        },
      }),
    ).staticShipCruise!;
    expect(resDistComp.windConstraintMet).toBe(true);
    expect(resDistComp.noiseConstraintMet).toBe(true);
    expect(resDistComp.bothConstraintsMet).toBe(true);
  });

  it('fails closed on unregistered lab scenes and registers parameter.set on plugin contract', () => {
    const html = renderToStaticMarkup(
      createElement(ControlStageLab, {
        config: {
          scene: 'unregistered_experimental_scene' as ControlStageLabScene,
        },
      }),
    );
    expect(html).toContain('control-stage-lab-invalid-scene');
    expect(html).not.toContain('阻尼比');

    const plugin = controlStageLabPluginSet.plugins[0]!;
    expect(plugin.evidence.responseKind).toBe('parameter.set');
  });
});
