import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_4_4InteractivePageType,
  UNIT_4_4_COURSE_TITLE,
  UNIT_4_4_LESSON_STEPS,
  UNIT_4_4_PRESET_KEY,
  UNIT_4_4_STAGE_MAP,
} from '@/lib/unit-4-4-course';

export const UNIT_4_4_FIXED_STRUCTURE_OPTIMIZATION_MODELING_PRESET: PresetLessonConfig = {
  key: UNIT_4_4_PRESET_KEY,
  title: UNIT_4_4_COURSE_TITLE,
  description:
    '围绕超前/滞后/滞后-超前串联网络机理、Bode 频域与典型 I/II 型期望特性解析综合、根轨迹角亏平分线法及陷波滤波边界展开。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', '串联校正', '期望特性', '根轨迹校正'],
  items: UNIT_4_4_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_4_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      isUNIT_4_4InteractivePageType(step.pageType)
        ? 'classroom-assessment'
        : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
