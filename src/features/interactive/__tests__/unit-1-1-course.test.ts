import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ClassroomMotionRoot } from '@/features/interactive/classroom-runtime/motion-primitives';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import {
  computeStageTextVisualWidth,
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH,
  STAGE_SUBTITLE_MAX_VISUAL_WIDTH,
  STAGE_TITLE_MAX_VISUAL_WIDTH,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

vi.mock('server-only', () => ({}));

const repoRoot = process.cwd();
const featureBase = join(repoRoot, 'src/features/interactive/unit-1-1-see-the-full-picture');
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/1-1/interactive-manifest.json');

const FORBIDDEN_1_1_TERMS = [
  '传递函数',
  '拉氏变换',
  's 平面',
  's平面',
  '极点',
  '零点',
  '根轨迹',
  '频率响应',
  'Bode',
  '相角裕度',
  '微分方程',
  '超前校正',
  'MATLAB',
  'Nomoto',
  'Kp2',
  'G(s)',
  'H(s)',
  'c(t)',
] as const;

function readManifest() {
  const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
  if (!manifest) throw new Error('1-1 interactive manifest is invalid');
  return manifest;
}

describe('unit 1-1 interactive course (2026 Classroom 2.0 zero-jargon rebuild)', () => {
  it('uses Manifest v2 with 13 registered 16:9 stage layouts, ship_cruise_static_lab, and 2-card step-12 without legacy assets or premature jargon', () => {
    const manifest = readManifest();
    expect(manifest.contractVersion).toBe(2);
    expect(manifest.courseTitle).toBe('1-1：自动控制的基本概念与调节机制');
    expect(manifest.steps).toHaveLength(13);

    // step-01: single native vector hero, no intro video, no legacy comic/info fallback
    const step01 = manifest.steps[0]!;
    expect(step01.stageLayout).toBe('hero-media-bridge');
    expect(step01.mediaBridge?.introVideoFilename).toBeUndefined();
    expect(JSON.stringify(step01)).not.toMatch(/1-1-intro-video\.mp4|1-1-cover-comic\.png|1-1-info\.png/);
    expect(JSON.stringify(step01)).toContain('unit-1-1-cruise-hero-2026');

    // step-10: Rust/WASM ship_cruise_static_lab + parameter.set card
    const step10 = manifest.steps.find((s) => s.id === 'step-10')!;
    expect(step10.stageLayout).toBe('compute-lab-stage');
    const labMod = step10.modules.find((m) => m.kind === 'compute.panel');
    expect(labMod?.payload?.capabilityRef).toBe('control-stage-lab');
    expect(labMod?.payload?.scene).toBe('ship_cruise_static_lab');
    const labCard = step10.interactionSpec.activityCards?.[0];
    expect(labCard?.id).toBe('card-ship-lab');
    expect(labCard?.responseKind).toBe('parameter.set');

    // step-12: 2 isolated choice.single cards with misconceptionTag on distractors
    const step12 = manifest.steps.find((s) => s.id === 'step-12')!;
    expect(step12.stageLayout).toBe('live-poll-arena');
    expect(step12.interactionSpec.activityCards).toHaveLength(2);
    expect(step12.interactionSpec.activityCards?.map((c) => c.id)).toEqual(['card-post-1', 'card-post-2']);
    for (const card of step12.interactionSpec.activityCards ?? []) {
      expect(card.responseKind).toBe('choice.single');
      expect(card.options.some((o) => Boolean(o.misconceptionTag))).toBe(true);
    }

    // Header width gates across all 13 steps
    for (const step of manifest.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
      expect(computeStageTextVisualWidth(step.title), `${step.id} title`).toBeLessThanOrEqual(
        STAGE_TITLE_MAX_VISUAL_WIDTH,
      );
      if (step.subtitle) {
        expect(computeStageTextVisualWidth(step.subtitle), `${step.id} subtitle`).toBeLessThanOrEqual(
          STAGE_SUBTITLE_MAX_VISUAL_WIDTH,
        );
      }
      for (const beat of step.beats ?? []) {
        expect(computeStageTextVisualWidth(beat.label), `${step.id}/${beat.id}`).toBeLessThanOrEqual(
          STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH,
        );
      }
    }

    // Student projection strips speakerNotes, referenceAnswer, explanation, and misconceptionTag
    const studentProjection = stripTeacherOnlyManifestFields(manifest);
    for (const step of studentProjection.steps) {
      expect(step.speakerNotes).toBeUndefined();
      for (const card of step.interactionSpec.activityCards ?? []) {
        expect(card.referenceAnswer).toBeUndefined();
        expect(card.explanation).toBeUndefined();
        for (const opt of card.options) {
          expect(opt.misconceptionTag).toBeUndefined();
          expect(opt.misconceptionLabel).toBeUndefined();
          expect(opt.remediationHint).toBeUndefined();
        }
      }

      // Check zero forbidden premature terms in stripped student manifest (excluding aiContextSpec.forbiddenScope)
      const sanitizedStepForAudit = {
        ...step,
        aiContextSpec: { ...step.aiContextSpec, forbiddenScope: undefined },
      };
      const manifestBlob = JSON.stringify(sanitizedStepForAudit);
      for (const forbidden of FORBIDDEN_1_1_TERMS) {
        expect(manifestBlob, `${step.id} manifest leaked ${forbidden}`).not.toContain(forbidden);
      }

      // Render static HTML of every step for student role and assert zero forbidden premature terms
      const html = renderToStaticMarkup(
        createElement(
          ClassroomMotionRoot,
          null,
          createElement(ClassroomStageRenderer, {
            manifest: studentProjection,
            step,
            stepIndex: manifest.steps.findIndex((s) => s.id === step.id),
            totalSteps: 13,
            beatIndex: 0,
            role: 'student',
            mediaBaseUrl: '/course-runtime/lessons/1-1/media',
            isActivityReleased: false,
            isAnswerRevealed: false,
          }),
        ),
      );
      expect(html).toContain(`data-stage-step="${step.id}"`);
      for (const forbidden of FORBIDDEN_1_1_TERMS) {
        expect(html, `${step.id} HTML leaked ${forbidden}`).not.toContain(forbidden);
      }
    }

    // step-01: Beat 0 lists all 3 right-hand items upfront (dimmed), Beat 1 clarifies all 3 items (active)
    const step01Student = studentProjection.steps[0]!;
    const step01Beat0Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step01Student,
          stepIndex: 0,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    const step01Beat1Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step01Student,
          stepIndex: 0,
          totalSteps: 13,
          beatIndex: 1,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step01Beat0Html).toContain('data-beat-block="h1" data-beat-state="dimmed"');
    expect(step01Beat0Html).toContain('data-beat-block="h3" data-beat-state="dimmed"');
    expect(step01Beat1Html).toContain('data-beat-block="h1" data-beat-state="active"');
    expect(step01Beat1Html).toContain('data-beat-block="h3" data-beat-state="active"');

    // step-02: 4 beats — Beat 0 already lists all 4 goals upfront, Beat 3 clarifies goal 4
    const step02 = studentProjection.steps.find((s) => s.id === 'step-02')!;
    expect(step02.beats).toHaveLength(4);
    const step02Beat0Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step02,
          stepIndex: 1,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    const step02Beat3Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step02,
          stepIndex: 1,
          totalSteps: 13,
          beatIndex: 3,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step02Beat0Html).toContain('data-beat-block="g1" data-beat-state="active"');
    expect(step02Beat0Html).toContain('data-beat-block="g4" data-beat-state="dimmed"');
    expect(step02Beat3Html).toContain('data-beat-block="g1" data-beat-state="dimmed"');
    expect(step02Beat3Html).toContain('data-beat-block="g4" data-beat-state="active"');
    expect(step02Beat3Html).toContain('1. 辨别四种控制方式');
    expect(step02Beat3Html).toContain('4. 权衡代价与改方案');

    // step-05: dashed callout encloses 3 structured operating-point cards without horizontal overflow
    const step05 = studentProjection.steps.find((s) => s.id === 'step-05')!;
    const step05Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step05,
          stepIndex: 4,
          totalSteps: 13,
          beatIndex: 2,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step05Html).toContain('width="832"');
    expect(step05Html).toContain('y = 10.0 节（达标）');
    expect(step05Html).toContain('y = 8.0 节（掉 2.0 节）');

    // step-07: Beat 0 already lists all 4 formula lines upfront (f1 active, f2-f4 dimmed) + zero scale overlap
    const step07 = studentProjection.steps.find((s) => s.id === 'step-07')!;
    const step07Beat0Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step07,
          stepIndex: 6,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step07Beat0Html).toContain('data-formula-line="f1" data-formula-active="true"');
    expect(step07Beat0Html).toContain('data-formula-line="f4" data-formula-active="false"');
    const motionSource = readFileSync(
      join(repoRoot, 'src/features/interactive/classroom-runtime/motion-primitives.tsx'),
      'utf8',
    );
    expect(motionSource).not.toContain('scale: isFocus ? 1.06 : 1');

    // step-08: 2 purposeful non-spoiler beats list both guides upfront and clarify sequentially
    const step08 = studentProjection.steps.find((s) => s.id === 'step-08')!;
    expect(step08.beats).toHaveLength(2);
    const step08Beat0Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step08,
          stepIndex: 7,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    const step08Beat1Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step08,
          stepIndex: 7,
          totalSteps: 13,
          beatIndex: 1,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step08Beat0Html).toContain('data-beat-block="g1" data-beat-state="active"');
    expect(step08Beat0Html).toContain('data-beat-block="g2" data-beat-state="dimmed"');
    expect(step08Beat1Html).toContain('data-beat-block="g1" data-beat-state="dimmed"');
    expect(step08Beat1Html).toContain('data-beat-block="g2" data-beat-state="active"');

    // step-09: widescreen split dual-compare layout with spacious right-hand diagram pane
    const step09 = studentProjection.steps.find((s) => s.id === 'step-09')!;
    const step09Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step09,
          stepIndex: 8,
          totalSteps: 13,
          beatIndex: 2,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step09Html).toContain('data-testid="dual-compare-composite-diagram"');
    expect(step09Html).toContain('col-span-7 flex min-h-0 flex-col gap-3.5');

    // step-11: high-res 300 DPI PNG + full-pane scaling
    const step11 = studentProjection.steps.find((s) => s.id === 'step-11')!;
    const step11Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step11,
          stepIndex: 10,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step11Html).toContain('h-full min-h-0 w-full rounded-xl object-contain');
    const step11Png = readFileSync(
      join(repoRoot, 'course-content/runtime/lessons/1-1/media/1-1-static-comparison-2026.webp'),
    );
    const pngWidth = step11Png.readUInt32BE(16);
    expect(pngWidth).toBeGreaterThanOrEqual(1500);

    // step-10 Beat 0 student HTML must not leak exact solver threshold conclusions (P1-07)
    const step10Student = studentProjection.steps.find((s) => s.id === 'step-10')!;
    const step10Beat0Html = renderToStaticMarkup(
      createElement(
        ClassroomMotionRoot,
        null,
        createElement(ClassroomStageRenderer, {
          manifest: studentProjection,
          step: step10Student,
          stepIndex: 9,
          totalSteps: 13,
          beatIndex: 0,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/1-1/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      ),
    );
    expect(step10Beat0Html).not.toContain('9.31');
    expect(step10Beat0Html).not.toContain('K≥9.5');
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
