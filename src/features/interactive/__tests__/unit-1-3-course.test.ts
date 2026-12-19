import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY, getStepQuickQuestions } from '@/lib/course-ai-contexts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_1_3_COURSE_TITLE, UNIT_1_3_PRESET_KEY, UNIT_1_3_ROUTE_SEGMENT } from '@/lib/unit-1-3-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/1-3/interactive-manifest.json');

describe('unit 1-3 architecture, taxonomy, evolution & ethics course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, declarative SVG & 2026 PNG figures, 4 response steps, and anti-spoiler projection', () => {
    expect(isClassroom2MigratedRoute(UNIT_1_3_ROUTE_SEGMENT)).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY[UNIT_1_3_PRESET_KEY]).toBeDefined();
    expect(getStepQuickQuestions(UNIT_1_3_PRESET_KEY, 'step-07').length).toBeGreaterThan(0);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.courseTitle).toBe(UNIT_1_3_COURSE_TITLE);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[12]?.stageLayout).toBe('summary-infograph-hub');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const responseStepIds = manifest!.steps
      .filter((s) => (s.interactionSpec.activityCards?.length ?? 0) > 0)
      .map((s) => s.id);
    expect(responseStepIds).toEqual(['step-03', 'step-07', 'step-09', 'step-12']);

    const contractRaw = readFileSync(
      join(process.cwd(), 'course-content/authoring/lessons/1-3/design/1-3-interactive-contract.yaml'),
      'utf8',
    );
    expect(contractRaw).toBe(readFileSync(manifestPath, 'utf8'));

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    expect(
      studentProjection.steps
        .flatMap((s) => s.interactionSpec.activityCards ?? [])
        .every((c) => c.referenceAnswer === undefined),
    ).toBe(true);
  });
});
