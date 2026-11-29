import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ClassroomMotionRoot } from '@/features/interactive/classroom-runtime/motion-primitives';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

vi.mock('server-only', () => ({}));

const repoRoot = process.cwd();
const featureBase = join(repoRoot, 'src/features/interactive/unit-1-1-see-the-full-picture');
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/1-1/interactive-manifest.json');

function readManifest() {
  const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
  if (!manifest) throw new Error('1-1 interactive manifest is invalid');
  return manifest;
}

describe('unit 1-1 interactive course (Classroom 2.0 pilot)', () => {
  it('uses Manifest v2 with 13 registered 16:9 stage layouts, intro video, and spotlight MATLAB walkthroughs', () => {
    const manifest = readManifest();
    expect(manifest.contractVersion).toBe(2);
    expect(manifest.steps).toHaveLength(13);
    expect(manifest.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest.steps[0]?.mediaBridge?.introVideoFilename).toBe('1-1-intro-video.mp4');

    for (const step of manifest.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const codeStep = manifest.steps.find((s) => s.id === 'step-09')!;
    expect(codeStep.stageLayout).toBe('code-walkthrough-stage');

    const html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest,
          step: codeStep,
          stepIndex: 8,
          totalSteps: 13,
          beatIndex: 1,
          role: 'teacher',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(html).toContain('code-walkthrough-stage');
    expect(html).toContain('Kp2');
    expect(html).toContain('feedback');
    expect(html).not.toContain('Python');

    const studentProjection = stripTeacherOnlyManifestFields(manifest);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });

  it('removes legacy hardcoded 1-1 step-panels, student-page, and teacher-page in favor of Classroom 2.0 runtime', () => {
    expect(existsSync(join(featureBase, 'step-panels.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'student-page.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'teacher-page.tsx'))).toBe(false);

    const routingSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/batch-a-classroom-pages.tsx'),
      'utf8',
    );
    expect(routingSource).toContain('Unit11Classroom2EntryPage');
  });
});
