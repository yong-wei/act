import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  UNIT_4_9_COURSE_TITLE,
  UNIT_4_9_LESSON_STEPS,
  UNIT_4_9_PRESET_KEY,
  UNIT_4_9_STAGE_MAP,
} from '@/lib/unit-4-9-course';

export const UNIT_4_9_MULTIOBJECTIVE_OPTIMIZATION_AND_SAFETY_PRESET: PresetLessonConfig = {
  key: UNIT_4_9_PRESET_KEY,
  title: UNIT_4_9_COURSE_TITLE,
  description:
    '围绕大型邮轮与驱逐舰设计闭环，在固定超前结构下建立五项工程硬约束与解析初始变化率双口径验收，完成 Pareto 前沿权衡、AI 三步反例排雷与考核 6 安全裁决签署。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', '一体化实践', '考核6', 'Pareto前沿', '安全裁决'],
  items: UNIT_4_9_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_9_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      step.pageType === 'quiz_group' || step.pageType === 'single_choice' || step.pageType === 'parameter_slider'
        ? 'classroom-assessment'
        : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
