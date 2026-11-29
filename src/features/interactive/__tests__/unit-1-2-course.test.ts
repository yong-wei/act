import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ClassroomMotionRoot } from '@/features/interactive/classroom-runtime/motion-primitives';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import { COURSE_AI_CONTEXT_REGISTRY, getStepQuickQuestions } from '@/lib/course-ai-contexts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_1_2_COURSE_TITLE, UNIT_1_2_PRESET_KEY, UNIT_1_2_ROUTE_SEGMENT } from '@/lib/unit-1-2-course';

vi.mock('server-only', () => ({}));

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/1-2/interactive-manifest.json');

describe('unit 1-2 modeling from object to system course (Classroom 2.0)', () => {
  it('migrates 1-2 to Classroom 2.0 Manifest v2 with 14 steps, native SVG diagrams, Rust/WASM labs, and anti-spoiler projection', () => {
    expect(isClassroom2MigratedRoute(UNIT_1_2_ROUTE_SEGMENT)).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY[UNIT_1_2_PRESET_KEY]).toBeDefined();
    expect(getStepQuickQuestions(UNIT_1_2_PRESET_KEY, 'step-10').length).toBeGreaterThan(0);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.courseTitle).toBe(UNIT_1_2_COURSE_TITLE);
    expect(manifest!.steps).toHaveLength(14);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('1-2-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);
    expect(labScenes).toEqual(expect.arrayContaining(['second_order_spectrum', 'routh_stability_lab']));

    const summaryStep = manifest!.steps[13]!;
    const html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: manifest!,
          step: summaryStep,
          stepIndex: 13,
          totalSteps: 14,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-2/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(html).toContain('data-live-diagram-ref="1-2-interactive-overview"');
    expect(html).not.toContain('<img');

    const step11 = manifest!.steps.find((s) => s.id === 'step-11');
    const step11Lab = step11?.modules.find((m) => m.id === 'three-ships-lab');
    expect(step11Lab?.payload.plantDenominator).toEqual([1, 3, 2, 0]);
    expect(step11?.beats?.map((b) => b.plotState?.gain)).toEqual([0.2, 3.2, 7.5]);

    const contractRaw = readFileSync(
      join(repoRoot, 'course-content/authoring/lessons/1-2/design/1-2-interactive-contract.yaml'),
      'utf8',
    );
    expect(contractRaw).toBe(readFileSync(manifestPath, 'utf8'));

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
