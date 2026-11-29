import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/1-3/interactive-manifest.json');

describe('unit 1-3 parameter & pole migration course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 11 steps, native SVG diagrams, root_locus_lab, and MATLAB walkthrough', () => {
    expect(isClassroom2MigratedRoute('unit-1-3-parameter-pole-migration')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-1-3-parameter-pole-migration-v1']).toBeDefined();

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(11);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('1-3-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);
    expect(labScenes).toContain('root_locus_lab');

    const step06Lab = manifest!.steps.find((s) => s.id === 'step-06')?.modules.find((m) => m.id === 'rl-1-3-lab');
    expect(step06Lab?.payload.settlingBandRatio).toBe(0.05);
    expect(step06Lab?.payload.gainRange).toEqual([0.5, 25, 0.5]);

    const step07Fig = manifest!.steps.find((s) => s.id === 'step-07')?.modules.find((m) => m.id === 'rl-sketch-svg');
    expect(step07Fig?.payload.diagramRef).toBe('1-3-root-locus-anatomy');

    const step11Fig = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.id === 'sum-1-3-svg');
    expect(step11Fig?.payload.diagramRef).toBe('1-3-interactive-overview');

    const contractRaw = readFileSync(
      join(process.cwd(), 'course-content/authoring/lessons/1-3/design/1-3-interactive-contract.yaml'),
      'utf8',
    );
    expect(contractRaw).toBe(readFileSync(manifestPath, 'utf8'));

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
