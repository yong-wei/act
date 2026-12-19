import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_2_5InteractivePageType,
  UNIT_2_5_COURSE_DESCRIPTION,
  UNIT_2_5_COURSE_TITLE,
  UNIT_2_5_LESSON_STEPS,
  UNIT_2_5_PRESET_KEY,
  UNIT_2_5_STAGE_MAP,
} from '@/lib/unit-2-5-course';

export const UNIT_2_5_BODE_IDENTIFICATION_AND_MARGIN_PRESET: PresetLessonConfig = {
  key: UNIT_2_5_PRESET_KEY,
  title: UNIT_2_5_COURSE_TITLE,
  description: UNIT_2_5_COURSE_DESCRIPTION,
  totalDuration: 90,
  tags: ['精品课程', 'Bode 骨架', 'Nichols 轮廓', '最小相位', '实测反识别'],
  items: UNIT_2_5_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_2_5_STAGE_MAP[step.stage],
    order: index + 1,
    registryId: isUNIT_2_5InteractivePageType(step.pageType) ? 'classroom-assessment' : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
