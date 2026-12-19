import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FEATURED_LESSONS, INTERACTIVE_COURSE_MODULES } from '@/features/interactive/learning-catalog';
import { ALL_PRESETS } from '@/features/teacher/preset-lessons/presets';
import { resolveSessionRouteFromPlanTitle } from '@/lib/classroom-session-route';
import { COURSE_AI_CONTEXT_REGISTRY, getStepQuickQuestions } from '@/lib/course-ai-contexts';
import { normalizeInteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

const repoRoot = process.cwd();
const manifest = normalizeInteractiveRuntimeManifest(
  JSON.parse(readFileSync(join(repoRoot, 'course-content/runtime/lessons/5-2/interactive-manifest.json'), 'utf8')),
);
if (!manifest) throw new Error('5-2 interactive manifest is invalid');

const UNIT_5_2_ROUTE_SEGMENT = 'unit-5-2-nonlinear-analysis-entry';
const UNIT_5_2_PRESET_KEY = 'unit-5-2-nonlinear-analysis-entry-v1';
const UNIT_5_2_COURSE_ID = 'unit-5-2-nonlinear-analysis-entry';
const UNIT_5_2_COURSE_TITLE = manifest.courseTitle;

describe('unit 5-2 platform wiring', () => {
  it('registers the 5-2 AI context registry entry and quick questions', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY[UNIT_5_2_PRESET_KEY];
    expect(registry).toBeDefined();
    expect(registry?.courseMeta.courseTitle).toBe(UNIT_5_2_COURSE_TITLE);
    const qs = getStepQuickQuestions(UNIT_5_2_PRESET_KEY, 'step-08');
    expect(qs).toHaveLength(2);
    expect(qs[0]?.question).toContain('Hurwitz');
  });

  it('registers the course in featured catalog, module 5, and classroom route resolver', () => {
    expect(FEATURED_LESSONS.find((i) => i.id === UNIT_5_2_COURSE_ID)).toMatchObject({
      id: UNIT_5_2_COURSE_ID,
      title: UNIT_5_2_COURSE_TITLE,
      href: `/interactive-learning/courses/${UNIT_5_2_ROUTE_SEGMENT}`,
      badge: '精品课程',
    });
    expect(INTERACTIVE_COURSE_MODULES.find((m) => m.id === 'module-5')?.lessons.map((i) => ({ id: i.id, unitLabel: i.unitLabel }))).toContainEqual({
      id: UNIT_5_2_COURSE_ID,
      unitLabel: '5-2',
    });
    expect(resolveSessionRouteFromPlanTitle(UNIT_5_2_COURSE_TITLE)).toEqual({
      routeSegment: UNIT_5_2_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
  });

  it('exposes a dedicated preset generated from the 13-step runtime manifest flow', async () => {
    const mod = await import('@/features/teacher/preset-lessons/presets');
    const preset = mod.UNIT_5_2_NONLINEAR_ANALYSIS_ENTRY_PRESET;
    expect(preset?.key).toBe(UNIT_5_2_PRESET_KEY);
    expect(preset?.totalDuration).toBe(90);
    expect(preset?.items).toHaveLength(13);
    expect(preset?.items[11]).toMatchObject({ title: manifest.steps[11]?.title, stage: 'POST_ASSESSMENT' });
    expect(preset?.items[12]).toMatchObject({ title: manifest.steps[12]?.title, stage: 'SUMMARY' });
    expect(ALL_PRESETS.some((i) => i.key === UNIT_5_2_PRESET_KEY)).toBe(true);
  });
});
