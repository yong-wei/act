import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_2_4InteractivePageType,
  UNIT_2_4_COURSE_DESCRIPTION,
  UNIT_2_4_COURSE_TITLE,
  UNIT_2_4_LESSON_STEPS,
  UNIT_2_4_PRESET_KEY,
  UNIT_2_4_STAGE_MAP,
} from '@/lib/unit-2-4-course';

export const UNIT_2_4_NYQUIST_MARGIN_ENTRY_PRESET: PresetLessonConfig = {
  key: UNIT_2_4_PRESET_KEY,
  title: UNIT_2_4_COURSE_TITLE,
  description: UNIT_2_4_COURSE_DESCRIPTION,
  totalDuration: 90,
  tags: ['精品课程', '频率特性', '渐近稳定前提', '积分器 1/(jω)', '极坐标轨迹'],
  items: UNIT_2_4_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_2_4_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      step.pageType === 'summary'
        ? 'classroom-ai-report'
        : isUNIT_2_4InteractivePageType(step.pageType)
          ? 'classroom-assessment'
          : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
