import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
} from '@/lib/interactive-lesson-manifest';

const repoRoot = process.cwd();
const featureBase = join(repoRoot, 'src/features/interactive/unit-2-2-time-response');
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-2/interactive-manifest.json');

describe('unit 2-2 interactive course (Classroom 2.0 pilot)', () => {
  it('registers the 2-2 AI context registry entry', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-2-time-domain-response-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('时域响应基础');
  });

  it('uses Manifest v2 with 13 steps covering intro video, 63.2% anchor, s-plane drag, hotspot quiz, Manim formula theater, and feasible-region challenge', () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-2-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
    }

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);

    expect(labScenes).toEqual(
      expect.arrayContaining([
        'first_order_anchor',
        'second_order_spectrum',
        'curve_hotspot_quiz',
        'feasible_region_challenge',
      ]),
    );
  });

  it('eliminates private TypeScript time-response-math and legacy hardcoded JSX in favor of Rust/WASM control-stage-lab', () => {
    expect(existsSync(join(featureBase, 'time-response-math.ts'))).toBe(false);
    expect(existsSync(join(featureBase, 'step-panels.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'student-page.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'teacher-page.tsx'))).toBe(false);

    // Example 1 (wn=4, zeta=0.5) is built strictly as an authoritative Rust/WASM request
    const ex1Request = buildControlStageLabRequest('second_order_spectrum', {
      K: 1,
      T: 1,
      zeta: 0.5,
      wn: 4,
      gain: 1,
    });
    expect(ex1Request.feedbackMode).toBe('open_loop');
    expect(ex1Request.includeTeachingAnnotations).toBe(true);
    expect(ex1Request.plant.numerator).toEqual([16]);
    expect(ex1Request.plant.denominator).toEqual([1, 4, 16]);
  });

  it('defines the second-order parameter mapping cards and metric callouts in workspace metadata', async () => {
    const { SECOND_ORDER_PARAMETER_CARDS, TIME_DOMAIN_METRIC_CALLOUTS, WORKED_EXAMPLE_SEQUENCE } = await import(
      '@/features/interactive/unit-2-2-time-response/workspace'
    );

    expect(SECOND_ORDER_PARAMETER_CARDS.map((card) => card.key)).toEqual(['wn', 'zeta', 'wd']);
    expect(TIME_DOMAIN_METRIC_CALLOUTS.map((item) => item.key)).toEqual(['tr', 'tp', 'mp', 'ts']);
    expect(WORKED_EXAMPLE_SEQUENCE.map((item) => item.key)).toEqual(['read', 'wd', 'metrics']);
  });
});
