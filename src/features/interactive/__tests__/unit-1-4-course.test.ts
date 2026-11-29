import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { VOL1_AND_2_1_DIAGRAMS } from '@/lib/interactive-handout/diagrams/vol1-and-2-1';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/1-4/interactive-manifest.json');

describe('unit 1-4 time & frequency views course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 12 steps, native SVG diagrams, and Bode/Nyquist Rust/WASM lab', () => {
    expect(isClassroom2MigratedRoute('unit-1-4-time-frequency-views')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-1-4-time-frequency-views-v1']).toBeDefined();

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(12);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('1-4-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);
    expect(labScenes).toEqual(expect.arrayContaining(['root_locus_lab', 'bode_nyquist_lab', 'three_domain_ship']));

    const step05Lab = manifest!.steps.find((s) => s.id === 'step-05')?.modules.find((m) => m.id === 'ref-lab-1-4');
    expect(step05Lab?.payload.plantDenominator).toEqual([1, 4, 0]);
    expect(step05Lab?.payload.settlingBandRatio).toBe(0.05);

    const step07Lab = manifest!.steps.find((s) => s.id === 'step-07')?.modules.find((m) => m.id === 'bode-nyquist-1-4-lab');
    expect(step07Lab?.payload.plantDenominator).toEqual([1, 4, 0]);
    expect(step07Lab?.payload.settlingBandRatio).toBe(0.05);
    expect(step07Lab?.payload.initialParams).toEqual({ gain: 8.0 });

    const step08Fig = manifest!.steps.find((s) => s.id === 'step-08')?.modules.find((m) => m.id === 'four-views-pipeline');
    expect(step08Fig?.payload.diagramRef).toBe('1-4-four-views');

    const step10Lab = manifest!.steps.find((s) => s.id === 'step-10')?.modules.find((m) => m.id === 'ship-1-4-lab');
    expect(step10Lab?.payload.plantDenominator).toEqual([1, 4, 0]);
    expect(step10Lab?.payload.settlingBandRatio).toBe(0.05);

    const threeDomSpec = VOL1_AND_2_1_DIAGRAMS['1-4-three-domain-reading'];
    expect(threeDomSpec.kind).toBe('live-plot');
    if (threeDomSpec.kind === 'live-plot') {
      const tMag = threeDomSpec.panels?.find((p) => p.id === 'td-bode-mag')?.curves[0]?.request;
      expect(tMag?.feedbackMode).toBe('open_loop');
      expect(tMag?.plant.denominator).toEqual([1, 4, 8]);
    }

    const step12Fig = manifest!.steps.find((s) => s.id === 'step-12')?.modules.find((m) => m.id === 'sum-1-4-svg');
    expect(step12Fig?.payload.diagramRef).toBe('1-4-interactive-overview');

    const contractRaw = readFileSync(
      join(process.cwd(), 'course-content/authoring/lessons/1-4/design/1-4-interactive-contract.yaml'),
      'utf8',
    );
    expect(contractRaw).toBe(readFileSync(manifestPath, 'utf8'));

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
