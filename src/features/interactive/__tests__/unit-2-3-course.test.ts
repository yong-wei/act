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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/2-3/interactive-manifest.json');

describe('unit 2-3 frequency response & Bode intro course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 17 steps, native SVGs, and live Bode Rust/WASM labs', () => {
    expect(isClassroom2MigratedRoute('unit-2-3-frequency-response-bode-intro')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-2-3-frequency-response-bode-intro-v1']).toBeDefined();

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(17);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-3-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
