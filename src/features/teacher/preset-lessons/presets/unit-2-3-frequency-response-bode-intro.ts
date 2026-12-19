import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_2_3InteractivePageType,
  UNIT_2_3_COURSE_TITLE,
  UNIT_2_3_LESSON_STEPS,
  UNIT_2_3_PRESET_KEY,
  UNIT_2_3_STAGE_MAP,
} from '@/lib/unit-2-3-course';

export const UNIT_2_3_FREQUENCY_RESPONSE_BODE_INTRO_PRESET: PresetLessonConfig = {
  key: UNIT_2_3_PRESET_KEY,
  title: UNIT_2_3_COURSE_TITLE,
  description: '围绕典型测试输入、一阶 3T/4T 与微积分同构律、二阶极点几何及欠阻尼定量计算、黑箱辨识与 PD/测速对照的精品互动课堂。',
  totalDuration: 90,
  tags: ['精品课程', '时域分析', '一阶3T', '二阶系统', '黑箱辨识'],
  items: UNIT_2_3_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_2_3_STAGE_MAP[step.stage],
    order: index + 1,
    registryId:
      step.pageType === 'summary'
        ? 'classroom-ai-report'
        : isUNIT_2_3InteractivePageType(step.pageType)
          ? 'classroom-assessment'
          : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
