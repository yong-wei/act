import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FEATURED_LESSONS } from '@/features/interactive/learning-catalog';
import { ALL_PRESETS } from '@/features/teacher/preset-lessons/presets';
import { resolveSessionRouteFromPlanTitle } from '@/lib/classroom-session-route';
import { COURSE_AI_CONTEXT_REGISTRY, getStepQuickQuestions } from '@/lib/course-ai-contexts';
import { normalizeInteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

const repoRoot = process.cwd();
const manifest = normalizeInteractiveRuntimeManifest(
  JSON.parse(readFileSync(join(repoRoot, 'course-content/runtime/lessons/4-8/interactive-manifest.json'), 'utf8')),
);
if (!manifest) throw new Error('4-8 interactive manifest is invalid');

const UNIT_4_8_ROUTE_SEGMENT = 'unit-4-8-car-lab-residual-and-ai-diagnosis';
const UNIT_4_8_PRESET_KEY = 'unit-4-8-car-lab-residual-and-ai-diagnosis-v1';
const UNIT_4_8_COURSE_ID = 'unit-4-8-car-lab-residual-and-ai-diagnosis';
const UNIT_4_8_COURSE_TITLE = '4-8：一体化实践：Car Lab 虚实偏差归因与 AI 协同诊断实战';

describe('unit 4-8 platform wiring', () => {
  it('registers the 4-8 AI context registry entry and quick questions', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY[UNIT_4_8_PRESET_KEY];
    expect(registry).toBeDefined();
    expect(registry?.courseMeta.courseTitle).toBe(UNIT_4_8_COURSE_TITLE);
    const qs = getStepQuickQuestions(UNIT_4_8_PRESET_KEY, 'step-08');
    expect(qs).toHaveLength(2);
    expect(qs[0]?.question).toContain('舵机寄生滞后');
  });

  it('registers the course in the learning catalog and classroom route resolver', () => {
    expect(FEATURED_LESSONS.find((i) => i.id === UNIT_4_8_COURSE_ID)).toMatchObject({
      id: UNIT_4_8_COURSE_ID,
      title: UNIT_4_8_COURSE_TITLE,
      href: `/interactive-learning/courses/${UNIT_4_8_ROUTE_SEGMENT}`,
      badge: '精品课程',
    });
    expect(resolveSessionRouteFromPlanTitle(UNIT_4_8_COURSE_TITLE)).toEqual({
      routeSegment: UNIT_4_8_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
    expect(resolveSessionRouteFromPlanTitle('4-8：Car Lab 虚实偏差归因')).toEqual({
      routeSegment: UNIT_4_8_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
  });

  it('exposes a dedicated preset with the 13-step 4-8 lesson flow', async () => {
    const mod = await import('@/features/teacher/preset-lessons/presets');
    const preset = mod.UNIT_4_8_CAR_LAB_RESIDUAL_AND_AI_DIAGNOSIS_PRESET;
    expect(preset?.key).toBe(UNIT_4_8_PRESET_KEY);
    expect(preset?.totalDuration).toBe(90);
    expect(preset?.items).toHaveLength(13);
    expect(preset?.items[11]).toMatchObject({ stage: 'POST_ASSESSMENT' });
    expect(preset?.items[12]).toMatchObject({ stage: 'SUMMARY' });
    expect(ALL_PRESETS.some((i) => i.key === UNIT_4_8_PRESET_KEY)).toBe(true);
  });
});
