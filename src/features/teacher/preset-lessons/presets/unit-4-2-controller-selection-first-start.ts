import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_4_2InteractivePageType,
  UNIT_4_2_COURSE_TITLE,
  UNIT_4_2_LESSON_STEPS,
  UNIT_4_2_PRESET_KEY,
  UNIT_4_2_STAGE_MAP,
} from '@/lib/unit-4-2-course';

export const UNIT_4_2_CONTROLLER_SELECTION_FIRST_START_PRESET: PresetLessonConfig = {
  key: UNIT_4_2_PRESET_KEY,
  title: UNIT_4_2_COURSE_TITLE,
  description:
    '围绕四灵敏度恒等分离、Bode 水床积分守恒、RHP 零极点夹逼、Ms 圆盘双裕度兜底与频域回路成形边界建立线性反馈设计底线。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', '灵敏度', '水床效应', '回路成形'],
  items: UNIT_4_2_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_2_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      isUNIT_4_2InteractivePageType(step.pageType)
        ? 'classroom-assessment'
        : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
