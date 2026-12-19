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
  JSON.parse(readFileSync(join(repoRoot, 'course-content/runtime/lessons/4-6/interactive-manifest.json'), 'utf8')),
);

if (!manifest) throw new Error('4-6 interactive manifest is invalid');

const UNIT_4_6_ROUTE_SEGMENT = 'unit-4-6-fixed-structure-boundary-structural-encoding';
const UNIT_4_6_PRESET_KEY = 'unit-4-6-fixed-structure-boundary-structural-encoding-v1';
const UNIT_4_6_COURSE_ID = 'unit-4-6-fixed-structure-boundary-structural-encoding';
const UNIT_4_6_COURSE_TITLE = '4-6：约束多目标权衡、期望特性综合、数值寻优热启动与 AI 合规复核';

describe('unit 4-6 platform wiring', () => {
  it('registers the 4-6 AI context registry entry and quick questions', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY[UNIT_4_6_PRESET_KEY];

    expect(registry).toBeDefined();
    expect(registry?.courseMeta.courseTitle).toBe(UNIT_4_6_COURSE_TITLE);

    const quickQuestions = getStepQuickQuestions(UNIT_4_6_PRESET_KEY, 'step-07');

    expect(quickQuestions).toHaveLength(2);
    expect(quickQuestions[0]?.question).toContain('Pareto');
  });

  it('registers the course in the learning catalog and classroom route resolver', () => {
    const lesson = FEATURED_LESSONS.find((item) => item.id === UNIT_4_6_COURSE_ID);

    expect(lesson).toMatchObject({
      id: UNIT_4_6_COURSE_ID,
      title: UNIT_4_6_COURSE_TITLE,
      href: `/interactive-learning/courses/${UNIT_4_6_ROUTE_SEGMENT}`,
      badge: '精品课程',
    });

    expect(resolveSessionRouteFromPlanTitle(UNIT_4_6_COURSE_TITLE)).toEqual({
      routeSegment: UNIT_4_6_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
    expect(resolveSessionRouteFromPlanTitle('4-6：约束多目标权衡')).toEqual({
      routeSegment: UNIT_4_6_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
  });

  it('exposes a dedicated preset with the 13-step 4-6 lesson flow', async () => {
    const presetsModule = await import('@/features/teacher/preset-lessons/presets');
    const preset = presetsModule.UNIT_4_6_FIXED_STRUCTURE_BOUNDARY_STRUCTURAL_ENCODING_PRESET;

    expect(preset).toBeDefined();
    expect(preset?.key).toBe(UNIT_4_6_PRESET_KEY);
    expect(preset?.totalDuration).toBe(90);
    expect(preset?.items).toHaveLength(13);
    expect(preset?.items[0]).toMatchObject({
      title: '两难权衡与合规防线：为什么误差小仍可能失格？',
      stage: 'BRIDGE_IN',
    });
    expect(preset?.items[11]).toMatchObject({
      title: '随堂后测：新工况迁移与合规判断（3 题）',
      stage: 'POST_ASSESSMENT',
    });
    expect(preset?.items[12]).toMatchObject({
      title: '单元总结与 4-7 衔接',
      stage: 'SUMMARY',
    });
    expect(ALL_PRESETS.some((item) => item.key === UNIT_4_6_PRESET_KEY)).toBe(true);
  });
});
