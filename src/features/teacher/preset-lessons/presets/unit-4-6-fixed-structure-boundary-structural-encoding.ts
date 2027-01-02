import { ResourceType } from '@prisma/client';

import type { PresetLessonConfig } from '../types';
import {
  isUNIT_4_6InteractivePageType,
  UNIT_4_6_COURSE_TITLE,
  UNIT_4_6_LESSON_STEPS,
  UNIT_4_6_PRESET_KEY,
  UNIT_4_6_STAGE_MAP,
} from '@/lib/unit-4-6-course';

export const UNIT_4_6_FIXED_STRUCTURE_BOUNDARY_STRUCTURAL_ENCODING_PRESET: PresetLessonConfig = {
  key: UNIT_4_6_PRESET_KEY,
  title: UNIT_4_6_COURSE_TITLE,
  description:
    '从优化视角补齐经典整定直觉，掌握硬约束多目标 Pareto 前沿、多工况 {S0,S+,S-} 漂移筛选、SLSQP 可行热启动与 AI 四道合规闸门。',
  totalDuration: 90,
  tags: ['精品课程', '模块4', 'Pareto前沿', '多工况筛选', '可行热启动', 'AI合规复核'],
  items: UNIT_4_6_LESSON_STEPS.map((step, index) => ({
    stage: UNIT_4_6_STAGE_MAP[step.stage],
    order: index + 1,
    registryId: isUNIT_4_6InteractivePageType(step.pageType) ? 'classroom-assessment' : 'classroom-objective',
    resourceType: ResourceType.INTERACTIVE_COMP,
    duration: Math.max(1, Math.round(Number.parseFloat(step.duration) || 1)),
    title: step.title,
    description: step.hint,
    config: {},
  })),
};
