import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_3_10InteractivePageType,
  UNIT_3_10_COURSE_TITLE,
  UNIT_3_10_LESSON_STEPS,
  UNIT_3_10_PRESET_KEY,
  UNIT_3_10_STAGE_MAP,
} from '@/lib/unit-3-10-course';

export const UNIT_3_10_THREE_DOMAIN_SYNTHESIS_AND_CO2_PRESET: PresetLessonConfig = {
  key: UNIT_3_10_PRESET_KEY,
  title: UNIT_3_10_COURSE_TITLE,
  description: '围绕闭环频域指标、三频段塑造、五阶弹性模态失稳反例与 CO2 参数盒扰动的综合实验课堂。',
  totalDuration: 90,
  tags: ['精品课程', '模块3', '三频段塑造', '弹性模态', 'CO2扰动'],
  items: UNIT_3_10_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_3_10_STAGE_MAP[step.stage],
    order: index + 1,
    registryId: isUNIT_3_10InteractivePageType(step.pageType) ? 'classroom-assessment' : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
