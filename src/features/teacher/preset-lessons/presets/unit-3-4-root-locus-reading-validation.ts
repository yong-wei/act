import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_3_4InteractivePageType,
  UNIT_3_4_COURSE_TITLE,
  UNIT_3_4_LESSON_STEPS,
  UNIT_3_4_PRESET_KEY,
  UNIT_3_4_STAGE_MAP,
} from '@/lib/unit-3-4-course';

export const UNIT_3_4_ROOT_LOCUS_READING_VALIDATION_PRESET: PresetLessonConfig = {
  key: UNIT_3_4_PRESET_KEY,
  title: UNIT_3_4_COURSE_TITLE,
  description: '围绕闭环特征根灵敏度、附加零极点轨迹整形、PD 与测速负反馈分化、等阻尼定参、条件稳定区间与船舶阻尼分析的精品互动课堂。',
  totalDuration: 90,
  tags: ['精品课程', '根轨迹', '根灵敏度', '轨迹整形', '等阻尼线', '条件稳定', '近原点偶极子'],
  items: UNIT_3_4_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_3_4_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      step.pageType === 'summary'
        ? 'classroom-ai-report'
        : isUNIT_3_4InteractivePageType(step.pageType)
          ? 'classroom-assessment'
          : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
