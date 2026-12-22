import type { InteractiveCategory } from '@prisma/client';
import {
  Activity,
  Boxes,
  GitBranch,
  Radio,
  Shuffle,
  Sliders,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

import { UNIT_1_1_PREMIUM_LESSON_CARD } from '@/lib/unit-1-1-course';
import { UNIT_1_2_PREMIUM_LESSON_CARD } from '@/lib/unit-1-2-course';
import { UNIT_1_3_PREMIUM_LESSON_CARD } from '@/lib/unit-1-3-course';
import { UNIT_1_4_PREMIUM_LESSON_CARD } from '@/lib/unit-1-4-course';
import { UNIT_1_5_PREMIUM_LESSON_CARD } from '@/lib/unit-1-5-course';
import { UNIT_2_1_PREMIUM_LESSON_CARD } from '@/lib/unit-2-1-course';
import { UNIT_2_2_PREMIUM_LESSON_CARD } from '@/lib/unit-2-2-course';
import { UNIT_2_3_PREMIUM_LESSON_CARD } from '@/lib/unit-2-3-course';
import { UNIT_2_4_PREMIUM_LESSON_CARD } from '@/lib/unit-2-4-course';
import { UNIT_2_5_PREMIUM_LESSON_CARD } from '@/lib/unit-2-5-course';
import { UNIT_3_1_PREMIUM_LESSON_CARD } from '@/lib/unit-3-1-course';
import { UNIT_3_2_PREMIUM_LESSON_CARD } from '@/lib/unit-3-2-course';
import { UNIT_3_3_PREMIUM_LESSON_CARD } from '@/lib/unit-3-3-course';
import { UNIT_3_4_PREMIUM_LESSON_CARD } from '@/lib/unit-3-4-course';
import { UNIT_3_5_PREMIUM_LESSON_CARD } from '@/lib/unit-3-5-course';
import { UNIT_3_6_PREMIUM_LESSON_CARD } from '@/lib/unit-3-6-course';
import { UNIT_3_7_PREMIUM_LESSON_CARD } from '@/lib/unit-3-7-course';
import { UNIT_3_8_PREMIUM_LESSON_CARD } from '@/lib/unit-3-8-course';
import { UNIT_3_9_PREMIUM_LESSON_CARD } from '@/lib/unit-3-9-course';
import { UNIT_3_10_PREMIUM_LESSON_CARD } from '@/lib/unit-3-10-course';
import { UNIT_4_1_PREMIUM_LESSON_CARD } from '@/lib/unit-4-1-course';
import { UNIT_4_2_PREMIUM_LESSON_CARD } from '@/lib/unit-4-2-course';
import { UNIT_4_3_PREMIUM_LESSON_CARD } from '@/lib/unit-4-3-course';
import { UNIT_4_4_PREMIUM_LESSON_CARD } from '@/lib/unit-4-4-course';
import { UNIT_4_6_PREMIUM_LESSON_CARD } from '@/lib/unit-4-6-course';
import { UNIT_4_7_PREMIUM_LESSON_CARD } from '@/lib/unit-4-7-course';
import { UNIT_4_8_PREMIUM_LESSON_CARD } from '@/lib/unit-4-8-course';
import { UNIT_4_9_PREMIUM_LESSON_CARD } from '@/lib/unit-4-9-course';
import { UNIT_5_1_PREMIUM_LESSON_CARD } from '@/lib/unit-5-1-course';
import { UNIT_5_2_PREMIUM_LESSON_CARD } from '@/lib/unit-5-2-course';
import { UNIT_5_3_PREMIUM_LESSON_CARD } from '@/lib/unit-5-3-course';
import { UNIT_5_4_PREMIUM_LESSON_CARD } from '@/lib/unit-5-4-course';
import { UNIT_5_5_PREMIUM_LESSON_CARD } from '@/lib/unit-5-5-course';
import { UNIT_5_6_PREMIUM_LESSON_CARD } from '@/lib/unit-5-6-course';
import { UNIT_6_1_PREMIUM_LESSON_CARD } from '@/lib/unit-6-1-course';
import { stripLessonUnitPrefix } from '@/lib/interactive-handout/volumes';

const UNIT_4_5_PREMIUM_LESSON_CARD = {
  id: 'unit-4-5-constraint-aware-parameter-optimization',
  title: '4-5：鲁棒控制基石与工程虚实校核：不确定性建模、卡里托诺夫定理、内模整定与 QFT 模板',
  description:
    '精品互动课：掌握乘性包络、卡里托诺夫四顶点、IMC 单参数 PID、小增益/QFT 模板与双实体虚实残差归因。',
  duration: '90 分钟',
  href: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization',
  badge: '精品课程',
} as const;

export interface InteractiveResource {
  id: string;
  title: string;
  displayName: string | null;
  description: string | null;
  registryId: string | null;
  type: string;
  category: InteractiveCategory | null;
  displayOrder: number;
}

export type InteractiveCourseKind = '理论课' | '实践课';

export interface InteractiveCourseHubLesson {
  id: string;
  title: string;
  description: string;
  href: string;
  courseKind: InteractiveCourseKind;
  runtimeCardMetadata: {
    durationLabel: string;
    statusLabel: string;
  };
  unitLabel: string;
  legacySourceLabel?: string;
}

export interface InteractiveCourseHubModule {
  id: string;
  title: string;
  description: string;
  chipLabel: string;
  lessons: InteractiveCourseHubLesson[];
}

export type CategoryConfig = {
  label: string;
  icon: LucideIcon;
  color: string;
  description: string;
  routeSlug: string;
};

export const CATEGORY_CONFIG: Record<string, CategoryConfig> = {
  SYSTEM_MODELING: {
    label: '系统建模',
    icon: Boxes,
    color: 'blue',
    description: '学习如何建立物理系统的数学模型',
    routeSlug: 'system-modeling',
  },
  TIME_DOMAIN: {
    label: '时域分析',
    icon: Activity,
    color: 'emerald',
    description: '分析系统的时间响应特性',
    routeSlug: 'time-domain',
  },
  ROOT_LOCUS: {
    label: '根轨迹分析',
    icon: GitBranch,
    color: 'violet',
    description: '探索闭环极点与系统稳定性的关系',
    routeSlug: 'root-locus',
  },
  FREQUENCY_DOMAIN: {
    label: '频域分析',
    icon: Radio,
    color: 'cyan',
    description: '通过频率响应分析系统特性',
    routeSlug: 'frequency-domain',
  },
  SYSTEM_CORRECTION: {
    label: '系统校正',
    icon: Sliders,
    color: 'amber',
    description: '设计控制器改善系统性能',
    routeSlug: 'system-correction',
  },
  NONLINEAR: {
    label: '非线性',
    icon: Shuffle,
    color: 'rose',
    description: '处理非线性系统和伦理决策',
    routeSlug: 'nonlinear',
  },
  FUN_EXPLORATION: {
    label: '跨域探索',
    icon: Sparkles,
    color: 'fuchsia',
    description: '以跨域问题驱动控制思维、模型与图形推理',
    routeSlug: 'cross-domain',
  },
};

export const CATEGORY_ORDER = [
  'SYSTEM_MODELING',
  'TIME_DOMAIN',
  'ROOT_LOCUS',
  'FREQUENCY_DOMAIN',
  'SYSTEM_CORRECTION',
  'NONLINEAR',
  'FUN_EXPLORATION',
] as const;

export const CHAPTER_COMPONENT_CATEGORIES = CATEGORY_ORDER.filter(
  (category) => category !== 'FUN_EXPLORATION'
);

export const FEATURED_LESSONS = [
  UNIT_1_1_PREMIUM_LESSON_CARD,
  UNIT_1_2_PREMIUM_LESSON_CARD,
  UNIT_1_3_PREMIUM_LESSON_CARD,
  UNIT_1_4_PREMIUM_LESSON_CARD,
  UNIT_1_5_PREMIUM_LESSON_CARD,
  UNIT_2_1_PREMIUM_LESSON_CARD,
  UNIT_2_2_PREMIUM_LESSON_CARD,
  UNIT_2_3_PREMIUM_LESSON_CARD,
  UNIT_2_4_PREMIUM_LESSON_CARD,
  UNIT_2_5_PREMIUM_LESSON_CARD,
  UNIT_3_1_PREMIUM_LESSON_CARD,
  UNIT_3_2_PREMIUM_LESSON_CARD,
  UNIT_3_3_PREMIUM_LESSON_CARD,
  UNIT_3_4_PREMIUM_LESSON_CARD,
  UNIT_3_5_PREMIUM_LESSON_CARD,
  UNIT_3_6_PREMIUM_LESSON_CARD,
  UNIT_3_7_PREMIUM_LESSON_CARD,
  UNIT_3_8_PREMIUM_LESSON_CARD,
  UNIT_3_9_PREMIUM_LESSON_CARD,
  UNIT_3_10_PREMIUM_LESSON_CARD,
  UNIT_4_1_PREMIUM_LESSON_CARD,
  UNIT_4_2_PREMIUM_LESSON_CARD,
  UNIT_4_3_PREMIUM_LESSON_CARD,
  UNIT_4_4_PREMIUM_LESSON_CARD,
  UNIT_4_5_PREMIUM_LESSON_CARD,
  UNIT_4_6_PREMIUM_LESSON_CARD,
  UNIT_4_7_PREMIUM_LESSON_CARD,
  UNIT_4_8_PREMIUM_LESSON_CARD,
  UNIT_4_9_PREMIUM_LESSON_CARD,
  UNIT_5_1_PREMIUM_LESSON_CARD,
  UNIT_5_2_PREMIUM_LESSON_CARD,
  UNIT_5_3_PREMIUM_LESSON_CARD,
  UNIT_5_4_PREMIUM_LESSON_CARD,
  UNIT_5_5_PREMIUM_LESSON_CARD,
  UNIT_5_6_PREMIUM_LESSON_CARD,
  UNIT_6_1_PREMIUM_LESSON_CARD,
  {
    id: 'cruise-comfort-boppps',
    title: '柔性之海：豪华邮轮舒适度控制',
    description: '45 分钟标准互动课：围绕舒适度约束、PID 参数整定、AI 诊断和工程取舍形成可提交的 BOPPPS 学习链。',
    duration: '45 分钟',
    href: '/interactive-learning/courses/cruise-comfort-boppps',
    badge: '精品课程',
  },
] as const;

export const LEGACY_LESSONS = FEATURED_LESSONS.filter(
  (lesson) =>
    lesson.id !== 'cruise-comfort-boppps' &&
    lesson.id !== 'unit-1-1-see-the-full-picture' &&
    lesson.id !== 'unit-1-2-modeling-from-object-to-system' &&
    lesson.id !== 'unit-1-4-time-frequency-views' &&
    lesson.id !== 'unit-1-5-three-domain-gain-sweep' &&
    lesson.id !== 'unit-2-1-modeling-language' &&
    lesson.id !== 'unit-2-2-time-domain-response' &&
    lesson.id !== 'unit-2-3-frequency-response-bode-intro' &&
    lesson.id !== 'unit-2-4-nyquist-margin-entry' &&
    lesson.id !== 'unit-2-5-bode-identification-and-margin' &&
    lesson.id !== 'unit-3-1-pure-pole-stability-and-dynamics' &&
    lesson.id !== 'unit-3-2-routh-stability-boundary' &&
    lesson.id !== 'unit-3-3-root-locus-rules' &&
    lesson.id !== 'unit-3-4-root-locus-reading-validation' &&
    lesson.id !== 'unit-3-5-zero-dynamic-improvement' &&
    lesson.id !== 'unit-3-6-zero-design-workshop' &&
    lesson.id !== 'unit-3-7-steady-error-low-frequency-compensation' &&
    lesson.id !== 'unit-3-8-frequency-domain-translation-judgment' &&
    lesson.id !== 'unit-3-9-cross-domain-mapping-lab' &&
    lesson.id !== 'unit-3-10-three-domain-synthesis-and-co2' &&
    lesson.id !== 'unit-4-1-design-task-expression' &&
    lesson.id !== 'unit-4-2-controller-selection-first-start' &&
    lesson.id !== 'unit-4-3-initial-scheme-practice-first-validation' &&
    lesson.id !== 'unit-4-4-fixed-structure-optimization-modeling' &&
    lesson.id !== 'unit-4-5-constraint-aware-parameter-optimization' &&
    lesson.id !== 'unit-4-6-fixed-structure-boundary-structural-encoding' &&
    lesson.id !== 'unit-4-7-destroyer-hifi-design-closure' &&
    lesson.id !== 'unit-4-8-car-lab-residual-and-ai-diagnosis' &&
    lesson.id !== 'unit-4-9-multiobjective-optimization-and-safety' &&
    lesson.id !== 'unit-5-1-linear-backbone-boundaries' &&
    lesson.id !== 'unit-5-2-nonlinear-analysis-entry' &&
    lesson.id !== 'unit-5-3-mass-coordination-chain' &&
    lesson.id !== 'unit-5-4-data-driven-mpc-transition' &&
    lesson.id !== 'unit-5-5-policy-learning-entry-risk' &&
    lesson.id !== 'unit-5-6-method-comparison-cold-chain' &&
    lesson.id !== 'unit-6-1-course-kg-capstone-and-self-check'
);

export const CHAPTER_LESSONS = LEGACY_LESSONS;

function getFeaturedLessonById(id: string) {
  const lesson = FEATURED_LESSONS.find((item) => item.id === id);

  if (!lesson) {
    throw new Error(`Unknown featured lesson: ${id}`);
  }

  return lesson;
}

export const SYLLABUS_2026_PRACTICE_UNITS = new Set([
  '3-7',
  '3-8',
  '3-9',
  '3-10',
  '4-7',
  '4-8',
  '4-9',
  '5-4',
]);

function getCourseKind(id: string, unitLabel?: string): InteractiveCourseKind {
  return id === 'cruise-comfort-boppps' || (unitLabel !== undefined && SYLLABUS_2026_PRACTICE_UNITS.has(unitLabel))
    ? '实践课'
    : '理论课';
}

function stripLegacyPremiumPrefix(description: string): string {
  return description
    .replace(/^精品互动实验课[：:]\s*/u, '')
    .replace(/^精品互动课[：:]\s*/u, '')
    .trim();
}

function createCourseHubLesson(
  lesson: (typeof FEATURED_LESSONS)[number],
  unitLabel: string,
  legacySourceLabel?: string
): InteractiveCourseHubLesson {
  return {
    id: lesson.id,
    title: stripLessonUnitPrefix(lesson.title, unitLabel),
    description: stripLegacyPremiumPrefix(lesson.description),
    href: lesson.href,
    courseKind: getCourseKind(lesson.id, unitLabel),
    runtimeCardMetadata: {
      durationLabel: lesson.duration,
      statusLabel: '已开放',
    },
    unitLabel,
    ...(legacySourceLabel ? { legacySourceLabel } : {}),
  };
}

function createModuleLesson(id: string, unitLabel: string, legacySourceLabel?: string): InteractiveCourseHubLesson {
  const lesson = getFeaturedLessonById(id);

  return createCourseHubLesson(lesson, unitLabel, legacySourceLabel);
}

export const PREMIUM_LESSONS: InteractiveCourseHubLesson[] = [];

export const INTERACTIVE_COURSE_MODULES: InteractiveCourseHubModule[] = [
  {
    id: 'module-1',
    title: '模块一 · 看见系统',
    description: '包含 1-1 至 1-3 共三讲，依次建立负反馈调节机理、稳快准与三域联动直觉，以及系统组成、多维分类与工程安全伦理。',
    chipLabel: '3 讲理论课',
    lessons: [
      createModuleLesson('unit-1-1-see-the-full-picture', '1-1'),
      createModuleLesson('unit-1-2-modeling-from-object-to-system', '1-2'),
      createModuleLesson('unit-1-3-parameter-pole-migration', '1-3'),
    ],
  },
  {
    id: 'module-2',
    title: '模块二 · 数学模型与三域入口',
    description: '包含 2-1 至 2-5 共五讲，完整建立 LTI 等价建模与拉氏变换、典型环节与结构图等效、一二阶时域基准、频率特性因果与 Bode 反识别基础。',
    chipLabel: '5 讲理论课',
    lessons: [
      createModuleLesson('unit-2-1-modeling-language', '2-1'),
      createModuleLesson('unit-2-2-time-domain-response', '2-2'),
      createModuleLesson('unit-2-3-frequency-response-bode-intro', '2-3'),
      createModuleLesson('unit-2-4-nyquist-margin-entry', '2-4'),
      createModuleLesson('unit-2-5-bode-identification-and-margin', '2-5'),
    ],
  },
  {
    id: 'module-3',
    title: '模块三 · 重塑骨架',
    description: '包含 3-1 至 3-10 共十讲，贯通劳斯稳定判据、根轨迹法则、零极点效应与轨迹整形、灵敏度与稳态误差、奈奎斯特双裕度以及四节三域映射综合实验。',
    chipLabel: '6 讲理论 · 4 讲实践',
    lessons: [
      createModuleLesson('unit-3-1-pure-pole-stability-and-dynamics', '3-1'),
      createModuleLesson('unit-3-2-routh-stability-boundary', '3-2'),
      createModuleLesson('unit-3-3-root-locus-rules', '3-3'),
      createModuleLesson('unit-3-4-root-locus-reading-validation', '3-4'),
      createModuleLesson('unit-3-5-zero-dynamic-improvement', '3-5'),
      createModuleLesson('unit-3-6-zero-design-workshop', '3-6'),
      createModuleLesson('unit-3-7-steady-error-low-frequency-compensation', '3-7'),
      createModuleLesson('unit-3-8-frequency-domain-translation-judgment', '3-8'),
      createModuleLesson('unit-3-9-cross-domain-mapping-lab', '3-9'),
      createModuleLesson('unit-3-10-three-domain-synthesis-and-co2', '3-10'),
    ],
  },
  {
    id: 'module-4',
    title: '模块四 · 总师设计',
    description: '包含 4-1 至 4-9 共九讲，覆盖任务约束表达、灵敏度极限、前馈复合架构、经典控制器整定、鲁棒稳定与不确定性、多目标优化及三节一体化实战。',
    chipLabel: '6 讲理论 · 3 讲实践',
    lessons: [
      createModuleLesson('unit-4-1-design-task-expression', '4-1'),
      createModuleLesson('unit-4-2-controller-selection-first-start', '4-2'),
      createModuleLesson('unit-4-3-initial-scheme-practice-first-validation', '4-3'),
      createModuleLesson('unit-4-4-fixed-structure-optimization-modeling', '4-4'),
      createModuleLesson('unit-4-5-constraint-aware-parameter-optimization', '4-5'),
      createModuleLesson('unit-4-6-fixed-structure-boundary-structural-encoding', '4-6'),
      createModuleLesson('unit-4-7-destroyer-hifi-design-closure', '4-7'),
      createModuleLesson('unit-4-8-car-lab-residual-and-ai-diagnosis', '4-8'),
      createModuleLesson('unit-4-9-multiobjective-optimization-and-safety', '4-9'),
    ],
  },
  {
    id: 'module-5',
    title: '模块五 · 走出温室',
    description: '包含 5-1 至 5-4 共四讲，从线性主干非线性边界与抗饱和设计、相平面与描述函数入口推进到 MASS 分层架构及约束冲突安全决策实践。',
    chipLabel: '3 讲理论 · 1 讲实践',
    lessons: [
      createModuleLesson('unit-5-1-linear-backbone-boundaries', '5-1'),
      createModuleLesson('unit-5-2-nonlinear-analysis-entry', '5-2'),
      createModuleLesson('unit-5-3-mass-coordination-chain', '5-3'),
      createModuleLesson('unit-5-4-data-driven-mpc-transition', '5-4'),
    ],
  },
  {
    id: 'module-6',
    title: '模块六 · 课程知识图谱全局收束',
    description: '包含 6-1 收官单元，串联 289 项课程知识图谱与五扇枢纽门，完成跨域机理贯通、止损自检与期末综合复习衔接。',
    chipLabel: '1 讲理论课',
    lessons: [
      createModuleLesson('unit-6-1-course-kg-capstone-and-self-check', '6-1'),
    ],
  },
] as const;

export function findCategoryKeyBySlug(slug: string): string | null {
  for (const [categoryKey, config] of Object.entries(CATEGORY_CONFIG)) {
    if (config.routeSlug === slug) {
      return categoryKey;
    }
  }
  return null;
}
