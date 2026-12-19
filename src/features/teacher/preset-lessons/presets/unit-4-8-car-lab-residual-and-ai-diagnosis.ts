import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  UNIT_4_8_COURSE_TITLE,
  UNIT_4_8_LESSON_STEPS,
  UNIT_4_8_PRESET_KEY,
  UNIT_4_8_STAGE_MAP,
} from '@/lib/unit-4-8-course';

export const UNIT_4_8_CAR_LAB_RESIDUAL_AND_AI_DIAGNOSIS_PRESET: PresetLessonConfig = {
  key: UNIT_4_8_PRESET_KEY,
  title: UNIT_4_8_COURSE_TITLE,
  description:
    '基于 Car Lab 80 帧实测蓝牙遥测与教学线性剥离模型，串联船舶吃水漂移与舵机寄生惯性，开展虚实残差归因、延时容限量化与 AI 反例诊断。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', '一体化实践', 'Car Lab', '虚实偏差', '延时容限'],
  items: UNIT_4_8_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_8_STAGE_MAP[step.stage],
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
