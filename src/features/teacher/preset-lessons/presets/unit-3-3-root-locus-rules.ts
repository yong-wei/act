import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_3_3InteractivePageType,
  UNIT_3_3_COURSE_TITLE,
  UNIT_3_3_LESSON_STEPS,
  UNIT_3_3_PRESET_KEY,
  UNIT_3_3_STAGE_MAP,
} from '@/lib/unit-3-3-course';

export const UNIT_3_3_ROOT_LOCUS_RULES_PRESET: PresetLessonConfig = {
  key: UNIT_3_3_PRESET_KEY,
  title: UNIT_3_3_COURSE_TITLE,
  description: '围绕附加实极点迟滞、左右半闭环零点效应、偶极子红线、尾一保静增益降阶三步闭环与三大反例的精品互动课堂。',
  totalDuration: 90,
  tags: ['精品课程', '闭环零点', '非最小相位', '主导极点', '偶极子', '可行域映射'],
  items: UNIT_3_3_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_3_3_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      step.pageType === 'summary'
        ? 'classroom-ai-report'
        : isUNIT_3_3InteractivePageType(step.pageType)
          ? 'classroom-assessment'
          : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
