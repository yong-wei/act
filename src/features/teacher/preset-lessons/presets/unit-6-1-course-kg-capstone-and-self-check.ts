import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_6_1InteractivePageType,
  UNIT_6_1_COURSE_TITLE,
  UNIT_6_1_LESSON_STEPS,
  UNIT_6_1_PRESET_KEY,
  UNIT_6_1_STAGE_MAP,
} from '@/lib/unit-6-1-course';

export const UNIT_6_1_COURSE_KG_CAPSTONE_AND_SELF_CHECK_PRESET: PresetLessonConfig = {
  key: UNIT_6_1_PRESET_KEY,
  title: UNIT_6_1_COURSE_TITLE,
  description:
    '依托 289 项无环课程知识图谱与“五扇枢纽门”，打通闭卷 35/35/30 能力矩阵与十大止损自检清单，并衔接高阶拓展导航。',
  totalDuration: 90,
  tags: ['精品课程', '模块6', '知识图谱', '全局收束', '闭卷自诊'],
  items: UNIT_6_1_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_6_1_STAGE_MAP[step.stage],
    order: index + 1,
    registryId: isUNIT_6_1InteractivePageType(step.pageType) ? 'classroom-assessment' : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 6)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
