import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_4_1InteractivePageType,
  UNIT_4_1_COURSE_TITLE,
  UNIT_4_1_LESSON_STEPS,
  UNIT_4_1_PRESET_KEY,
  UNIT_4_1_STAGE_MAP,
} from '@/lib/unit-4-1-course';

export const UNIT_4_1_DESIGN_TASK_EXPRESSION_PRESET: PresetLessonConfig = {
  key: UNIT_4_1_PRESET_KEY,
  title: UNIT_4_1_COURSE_TITLE,
  description: '建立硬约束/软目标/观察指标契约，掌握误差积分准则、物理限幅平方封顶与二自由度前置预滤波裁决。',
  totalDuration: 90,
  tags: ['精品课程', '模块4入口', '积分准则', '物理限幅', '二自由度'],
  items: UNIT_4_1_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_1_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      isUNIT_4_1InteractivePageType(step.pageType)
        ? 'classroom-assessment'
        : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
