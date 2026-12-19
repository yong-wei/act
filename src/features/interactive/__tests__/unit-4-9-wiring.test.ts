import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FEATURED_LESSONS } from '@/features/interactive/learning-catalog';
import { resolveBatchBLesson } from '@/features/interactive/shared/batch-b-classroom-shell';
import { ALL_PRESETS } from '@/features/teacher/preset-lessons/presets';
import { resolveSessionRouteFromPlanTitle } from '@/lib/classroom-session-route';
import { COURSE_AI_CONTEXT_REGISTRY, getStepQuickQuestions } from '@/lib/course-ai-contexts';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import { normalizeInteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

const repoRoot = process.cwd();
const manifest = normalizeInteractiveRuntimeManifest(
  JSON.parse(readFileSync(join(repoRoot, 'course-content/runtime/lessons/4-9/interactive-manifest.json'), 'utf8')),
);
if (!manifest) throw new Error('4-9 interactive manifest is invalid');

const UNIT_4_9_ROUTE_SEGMENT = 'unit-4-9-multiobjective-optimization-and-safety';
const UNIT_4_9_PRESET_KEY = 'unit-4-9-multiobjective-optimization-and-safety-v1';
const UNIT_4_9_COURSE_ID = 'unit-4-9-multiobjective-optimization-and-safety';
const UNIT_4_9_COURSE_TITLE = '4-9：一体化实践：约束多目标寻优、AI 交叉验证与工程安全裁决（考核 6）';

describe('unit 4-9 platform wiring', () => {
  it('registers the 4-9 AI context registry entry and quick questions', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY[UNIT_4_9_PRESET_KEY];
    expect(registry).toBeDefined();
    expect(registry?.courseMeta.courseTitle).toBe(UNIT_4_9_COURSE_TITLE);
    const qs = getStepQuickQuestions(UNIT_4_9_PRESET_KEY, 'step-08');
    expect(qs).toHaveLength(2);
    expect(qs[0]?.question).toContain('S2');
  });

  it('registers the course in the learning catalog and classroom route resolver', () => {
    expect(FEATURED_LESSONS.find((i) => i.id === UNIT_4_9_COURSE_ID)).toMatchObject({
      id: UNIT_4_9_COURSE_ID,
      title: UNIT_4_9_COURSE_TITLE,
      href: `/interactive-learning/courses/${UNIT_4_9_ROUTE_SEGMENT}`,
      badge: '精品课程',
    });
    expect(resolveSessionRouteFromPlanTitle(UNIT_4_9_COURSE_TITLE)).toEqual({
      routeSegment: UNIT_4_9_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
    expect(resolveSessionRouteFromPlanTitle('4-9：约束多目标寻优与安全裁决')).toEqual({
      routeSegment: UNIT_4_9_ROUTE_SEGMENT,
      isPremiumCourse: true,
    });
    expect(resolveBatchBLesson('unit-4-9-constrained-opt-safety-quiz6-2026')).toEqual({
      canonicalId: '4-9',
      routeSegment: UNIT_4_9_ROUTE_SEGMENT,
    });
    const resolvedV2026 = resolveInteractiveLessonIdentity('4-9-v2026');
    expect(resolvedV2026.status).toBe('resolved');
    if (resolvedV2026.status === 'resolved') {
      expect(resolvedV2026.record.canonicalId).toBe('4-9');
      expect(resolvedV2026.record.routeSegments[0]).toBe(UNIT_4_9_ROUTE_SEGMENT);
    }
  });

  it('exposes a dedicated preset with the 13-step 4-9 lesson flow', async () => {
    const mod = await import('@/features/teacher/preset-lessons/presets');
    const preset = mod.UNIT_4_9_MULTIOBJECTIVE_OPTIMIZATION_AND_SAFETY_PRESET;
    expect(preset?.key).toBe(UNIT_4_9_PRESET_KEY);
    expect(preset?.totalDuration).toBe(90);
    expect(preset?.items).toHaveLength(13);
    expect(preset?.items[11]).toMatchObject({ stage: 'POST_ASSESSMENT' });
    expect(preset?.items[12]).toMatchObject({ stage: 'SUMMARY' });
    expect(ALL_PRESETS.some((i) => i.key === UNIT_4_9_PRESET_KEY)).toBe(true);
  });
});
