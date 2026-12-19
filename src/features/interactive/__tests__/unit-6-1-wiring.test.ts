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
  JSON.parse(readFileSync(join(repoRoot, 'course-content/runtime/lessons/6-1/interactive-manifest.json'), 'utf8')),
);

if (!manifest) throw new Error('6-1 interactive manifest is invalid');

const UNIT_6_1_ROUTE_SEGMENT = 'unit-6-1-course-kg-capstone-and-self-check';
const UNIT_6_1_PRESET_KEY = 'unit-6-1-course-kg-capstone-and-self-check-v1';
const UNIT_6_1_COURSE_ID = 'unit-6-1-course-kg-capstone-and-self-check';
const UNIT_6_1_COURSE_TITLE = manifest.courseTitle;

describe('unit 6-1 platform wiring', () => {
  it('registers the 6-1 AI context registry entry and quick questions from manifest page goals', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY[UNIT_6_1_PRESET_KEY];

    expect(registry).toBeDefined();
    expect(registry?.courseMeta.courseTitle).toBe(UNIT_6_1_COURSE_TITLE);

    const quickQuestions = getStepQuickQuestions(UNIT_6_1_PRESET_KEY, 'step-08');

    expect(quickQuestions).toHaveLength(2);
    expect(quickQuestions[0]?.question).toContain('k_lim=5.0');
  });

  it('registers the course in the featured catalog, module 6, and classroom route resolver', () => {
    const lesson = FEATURED_LESSONS.find((item) => item.id === UNIT_6_1_COURSE_ID);
    const module6 = INTERACTIVE_COURSE_MODULES.find((module) => module.id === 'module-6');

    expect(lesson).toMatchObject({
      id: UNIT_6_1_COURSE_ID,
      title: UNIT_6_1_COURSE_TITLE,
      href: `/interactive-learning/courses/${UNIT_6_1_ROUTE_SEGMENT}`,
      badge: '精品课程',
    });
    expect(module6?.lessons.map((item) => ({ id: item.id, unitLabel: item.unitLabel }))).toContainEqual({
      id: UNIT_6_1_COURSE_ID,
      unitLabel: '6-1',
    });
    expect(resolveSessionRouteFromPlanTitle(UNIT_6_1_COURSE_TITLE)).toEqual({
      routeSegment: UNIT_6_1_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
    expect(resolveSessionRouteFromPlanTitle('6-1：课程知识图谱全局收束与闭卷综合自诊')).toEqual({
      routeSegment: UNIT_6_1_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
  });

  it('exposes a dedicated preset generated from the 13-step runtime manifest flow', async () => {
    const presetsModule = await import('@/features/teacher/preset-lessons/presets');
    const preset = presetsModule.UNIT_6_1_COURSE_KG_CAPSTONE_AND_SELF_CHECK_PRESET;

    expect(preset).toBeDefined();
    expect(preset?.key).toBe(UNIT_6_1_PRESET_KEY);
    expect(preset?.totalDuration).toBe(90);
    expect(preset?.items).toHaveLength(13);
    expect(preset?.items.map((item: { title: string }) => item.title)).toEqual(
      manifest.steps.map((step) => step.title),
    );
    expect(preset?.items[11]).toMatchObject({
      title: manifest.steps[11]?.title,
      stage: 'POST_ASSESSMENT',
    });
    expect(preset?.items[12]).toMatchObject({
      title: manifest.steps[12]?.title,
      stage: 'SUMMARY',
    });
    expect(ALL_PRESETS.some((item) => item.key === UNIT_6_1_PRESET_KEY)).toBe(true);
  });
});
