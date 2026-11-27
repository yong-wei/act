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

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
