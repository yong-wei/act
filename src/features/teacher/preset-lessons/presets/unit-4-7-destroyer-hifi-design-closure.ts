import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_4_7InteractivePageType,
  UNIT_4_7_COURSE_TITLE,
  UNIT_4_7_LESSON_STEPS,
  UNIT_4_7_PRESET_KEY,
  UNIT_4_7_STAGE_MAP,
} from '@/lib/unit-4-7-course';

export const UNIT_4_7_DESTROYER_HIFI_DESIGN_CLOSURE_PRESET: PresetLessonConfig = {
  key: UNIT_4_7_PRESET_KEY,
  title: UNIT_4_7_COURSE_TITLE,
  description:
    '考核 5 一体化实践：邮轮航向与 Car Lab 平衡内环无工具手写初设、超星提交锁定与教师步进放行及 CO3/CO4 双维度独立计分。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', '考核5', '一体化实践', '邮轮航向', 'Car Lab'],
  items: UNIT_4_7_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_7_STAGE_MAP[step.stage],
    order: index + 1,
    registryId: isUNIT_4_7InteractivePageType(step.pageType) ? 'classroom-assessment' : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
