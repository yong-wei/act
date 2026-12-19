/**
 * 精品课程AI上下文统一注册表
 *
 * 统一管理所有精品互动课程的AI上下文配置
 * 用于全局AI助手框架动态读取当前步骤的上下文
 *
 * 设计原则：
 * 1. 每个步骤都有独立的AIContextConfig
 * 2. 配置包含主题、学习目标、核心概念、快捷问题
 * 3. 学生页面通过当前步骤ID动态获取配置
 * 4. AI助手根据配置生成针对性的系统提示词
 */

import type { AIContextConfig } from '@/types/ai-context';
import { resolveInteractiveLessonIdentity } from './interactive-lesson-identity';
import {
  getUnit12StepAIContextLocal,
  getUnit12StepQuickQuestionsLocal,
  UNIT_1_2_COURSE_META,
} from './unit-1-2-ai-contexts';
import {
  getUnit13StepAIContextLocal,
  getUnit13StepQuickQuestionsLocal,
  UNIT_1_3_COURSE_META,
} from './unit-1-3-ai-contexts';
import {
  getUnit14StepAIContextLocal,
  getUnit14StepQuickQuestionsLocal,
  UNIT_1_4_COURSE_META,
} from './unit-1-4-ai-contexts';
import {
  getUnit15StepAIContextLocal,
  getUnit15StepQuickQuestionsLocal,
  UNIT_1_5_COURSE_META,
} from './unit-1-5-ai-contexts';
import {
  getUnit21StepAIContext as getUnit21StepAIContextLocal,
  getUnit21StepQuickQuestions as getUnit21StepQuickQuestionsLocal,
} from './unit-2-1-ai-contexts';
import {
  getUnit22StepAIContext as getUnit22StepAIContextLocal,
  getUnit22StepQuickQuestions as getUnit22StepQuickQuestionsLocal,
} from './unit-2-2-ai-contexts';
import {
  getUnit23StepAIContext as getUnit23StepAIContextLocal,
  getUnit23StepQuickQuestions as getUnit23StepQuickQuestionsLocal,
} from './unit-2-3-ai-contexts';
import {
  getUnit24StepAIContext as getUnit24StepAIContextLocal,
  getUnit24StepQuickQuestions as getUnit24StepQuickQuestionsLocal,
} from './unit-2-4-ai-contexts';
import {
  getUnit25StepAIContext as getUnit25StepAIContextLocal,
  getUnit25StepQuickQuestions as getUnit25StepQuickQuestionsLocal,
} from './unit-2-5-ai-contexts';
import {
  getUnit31StepAIContext as getUnit31StepAIContextLocal,
  getUnit31StepQuickQuestions as getUnit31StepQuickQuestionsLocal,
} from './unit-3-1-ai-contexts';
import {
  getUnit32StepAIContext as getUnit32StepAIContextLocal,
  getUnit32StepQuickQuestions as getUnit32StepQuickQuestionsLocal,
} from './unit-3-2-ai-contexts';
import {
  getUnit33StepAIContext as getUnit33StepAIContextLocal,
  getUnit33StepQuickQuestions as getUnit33StepQuickQuestionsLocal,
} from './unit-3-3-ai-contexts';
import {
  getUnit34StepAIContext as getUnit34StepAIContextLocal,
  getUnit34StepQuickQuestions as getUnit34StepQuickQuestionsLocal,
} from './unit-3-4-ai-contexts';
import {
  getUnit35StepAIContext as getUnit35StepAIContextLocal,
  getUnit35StepQuickQuestions as getUnit35StepQuickQuestionsLocal,
} from './unit-3-5-ai-contexts';
import {
  getUnit36StepAIContext as getUnit36StepAIContextLocal,
  getUnit36StepQuickQuestions as getUnit36StepQuickQuestionsLocal,
} from './unit-3-6-ai-contexts';
import {
  getUnit37StepAIContext as getUnit37StepAIContextLocal,
  getUnit37StepQuickQuestions as getUnit37StepQuickQuestionsLocal,
} from './unit-3-7-ai-contexts';
import {
  getUnit38StepAIContext as getUnit38StepAIContextLocal,
  getUnit38StepQuickQuestions as getUnit38StepQuickQuestionsLocal,
} from './unit-3-8-ai-contexts';
import {
  getUnit39StepAIContext as getUnit39StepAIContextLocal,
  getUnit39StepQuickQuestions as getUnit39StepQuickQuestionsLocal,
} from './unit-3-9-ai-contexts';
import {
  getUnit310StepAIContext as getUnit310StepAIContextLocal,
  getUnit310StepQuickQuestions as getUnit310StepQuickQuestionsLocal,
} from './unit-3-10-ai-contexts';
import {
  getUnit41StepAIContext as getUnit41StepAIContextLocal,
  getUnit41StepQuickQuestions as getUnit41StepQuickQuestionsLocal,
} from './unit-4-1-ai-contexts';
import {
  getUnit42StepAIContext as getUnit42StepAIContextLocal,
  getUnit42StepQuickQuestions as getUnit42StepQuickQuestionsLocal,
} from './unit-4-2-ai-contexts';
import {
  getUnit43StepAIContext as getUnit43StepAIContextLocal,
  getUnit43StepQuickQuestions as getUnit43StepQuickQuestionsLocal,
} from './unit-4-3-ai-contexts';
import {
  getUnit44StepAIContext,
  getUnit44StepAIContextLocal,
  getUnit44StepQuickQuestions,
  getUnit44StepQuickQuestionsLocal,
  UNIT_4_4_COURSE_META,
} from './unit-4-4-ai-contexts';
import {
  getUnit45StepAIContextLocal,
  getUnit45StepQuickQuestionsLocal,
  UNIT_4_5_COURSE_META,
} from './unit-4-5-ai-contexts';
import {
  getUnit46StepAIContextLocal,
  getUnit46StepQuickQuestionsLocal,
  UNIT_4_6_COURSE_META,
} from './unit-4-6-ai-contexts';
import {
  getUnit47StepAIContextLocal,
  getUnit47StepQuickQuestionsLocal,
  UNIT_4_7_COURSE_META,
} from './unit-4-7-ai-contexts';
import {
  getUnit48StepAIContext,
  getUnit48StepQuickQuestions,
  UNIT_4_8_COURSE_META,
} from './unit-4-8-ai-contexts';
import {
  getUnit49StepAIContext,
  getUnit49StepQuickQuestions,
  UNIT_4_9_COURSE_META,
} from './unit-4-9-ai-contexts';
import {
  getUnit51StepAIContextLocal,
  getUnit51StepQuickQuestionsLocal,
  UNIT_5_1_COURSE_META,
} from './unit-5-1-ai-contexts';
import {
  getUnit52StepAIContextLocal,
  getUnit52StepQuickQuestionsLocal,
  UNIT_5_2_COURSE_META,
} from './unit-5-2-ai-contexts';
import {
  getUnit53StepAIContextLocal,
  getUnit53StepQuickQuestionsLocal,
  UNIT_5_3_COURSE_META,
} from './unit-5-3-ai-contexts';
import {
  getUnit54StepAIContextLocal,
  getUnit54StepQuickQuestionsLocal,
  UNIT_5_4_COURSE_META,
} from './unit-5-4-ai-contexts';
import {
  getUnit55StepAIContextLocal,
  getUnit55StepQuickQuestionsLocal,
  UNIT_5_5_COURSE_META,
} from './unit-5-5-ai-contexts';
import {
  getUnit56StepAIContextLocal,
  getUnit56StepQuickQuestionsLocal,
  UNIT_5_6_COURSE_META,
} from './unit-5-6-ai-contexts';
import {
  getUnit61StepAIContextLocal,
  getUnit61StepQuickQuestionsLocal,
  UNIT_6_1_COURSE_META,
} from './unit-6-1-ai-contexts';
import {
  getUnit11StepAIContext as getUnit11StepAIContextLocal,
  getUnit11StepQuickQuestions as getUnit11StepQuickQuestionsLocal,
} from './lesson-1-1-ai-contexts';
import { SIMULATION_COURSE_AI_CONTEXTS } from '@/resources/simulations/experiments/simulation-ai-contexts';

// 2-1 课程 AI 上下文
export {
  UNIT_2_1_COURSE_META,
  UNIT_2_1_STEP_AI_CONTEXTS,
  getUNIT_2_1StepAIContext,
  getUNIT_2_1StepQuickQuestions,
  getUnit21StepAIContext,
  getUnit21StepQuickQuestions,
} from './unit-2-1-ai-contexts';

// 2-2 课程 AI 上下文
export {
  UNIT_2_2_COURSE_META,
  UNIT_2_2_STEP_AI_CONTEXTS,
  getUNIT_2_2StepAIContext,
  getUNIT_2_2StepQuickQuestions,
  getUnit22StepAIContext,
  getUnit22StepQuickQuestions,
} from './unit-2-2-ai-contexts';

// 2-3 课程 AI 上下文
export {
  UNIT_2_3_COURSE_META,
  UNIT_2_3_STEP_AI_CONTEXTS,
  getUNIT_2_3StepAIContext,
  getUNIT_2_3StepQuickQuestions,
  getUnit23StepAIContext,
  getUnit23StepQuickQuestions,
} from './unit-2-3-ai-contexts';

// 2-4 课程 AI 上下文
export {
  UNIT_2_4_COURSE_META,
  UNIT_2_4_STEP_AI_CONTEXTS,
  getUNIT_2_4StepAIContext,
  getUNIT_2_4StepQuickQuestions,
  getUnit24StepAIContext,
  getUnit24StepQuickQuestions,
} from './unit-2-4-ai-contexts';

// 2-5 课程 AI 上下文
export {
  UNIT_2_5_COURSE_META,
  UNIT_2_5_STEP_AI_CONTEXTS,
  getUNIT_2_5StepAIContext,
  getUNIT_2_5StepQuickQuestions,
  getUnit25StepAIContext,
  getUnit25StepQuickQuestions,
} from './unit-2-5-ai-contexts';

// 3-1 课程 AI 上下文
export {
  UNIT_3_1_COURSE_META,
  UNIT_3_1_STEP_AI_CONTEXTS,
  getUNIT_3_1StepAIContext,
  getUNIT_3_1StepQuickQuestions,
  getUnit31StepAIContext,
  getUnit31StepQuickQuestions,
} from './unit-3-1-ai-contexts';

// 3-2 课程 AI 上下文
export {
  UNIT_3_2_COURSE_META,
  UNIT_3_2_STEP_AI_CONTEXTS,
  getUNIT_3_2StepAIContext,
  getUNIT_3_2StepQuickQuestions,
  getUnit32StepAIContext,
  getUnit32StepQuickQuestions,
} from './unit-3-2-ai-contexts';

// 3-3 课程 AI 上下文
export {
  UNIT_3_3_COURSE_META,
  UNIT_3_3_STEP_AI_CONTEXTS,
  getUNIT_3_3StepAIContext,
  getUNIT_3_3StepQuickQuestions,
  getUnit33StepAIContext,
  getUnit33StepQuickQuestions,
} from './unit-3-3-ai-contexts';

// 3-4 课程 AI 上下文
export {
  UNIT_3_4_COURSE_META,
  UNIT_3_4_STEP_AI_CONTEXTS,
  getUNIT_3_4StepAIContext,
  getUNIT_3_4StepQuickQuestions,
  getUnit34StepAIContext,
  getUnit34StepQuickQuestions,
} from './unit-3-4-ai-contexts';

// 3-5 课程 AI 上下文
export {
  UNIT_3_5_COURSE_META,
  UNIT_3_5_STEP_AI_CONTEXTS,
  getUnit35StepAIContext,
  getUnit35StepQuickQuestions,
} from './unit-3-5-ai-contexts';

// 3-6 课程 AI 上下文
export {
  UNIT_3_6_COURSE_META,
  UNIT_3_6_STEP_AI_CONTEXTS,
  getUnit36StepAIContext,
  getUnit36StepQuickQuestions,
} from './unit-3-6-ai-contexts';

export {
  UNIT_3_7_COURSE_META,
  UNIT_3_7_STEP_AI_CONTEXTS,
  getUNIT_3_7StepAIContext,
  getUNIT_3_7StepQuickQuestions,
  getUnit37StepAIContext,
  getUnit37StepQuickQuestions,
} from './unit-3-7-ai-contexts';

export {
  UNIT_3_8_COURSE_META,
  UNIT_3_8_STEP_AI_CONTEXTS,
  getUNIT_3_8StepAIContext,
  getUNIT_3_8StepQuickQuestions,
  getUnit38StepAIContext,
  getUnit38StepQuickQuestions,
} from './unit-3-8-ai-contexts';

export {
  UNIT_3_9_COURSE_META,
  UNIT_3_9_STEP_AI_CONTEXTS,
  getUNIT_3_9StepAIContext,
  getUNIT_3_9StepQuickQuestions,
  getUnit39StepAIContext,
  getUnit39StepQuickQuestions,
} from './unit-3-9-ai-contexts';

export {
  UNIT_3_10_COURSE_META,
  UNIT_3_10_STEP_AI_CONTEXTS,
  getUNIT_3_10StepAIContext,
  getUNIT_3_10StepQuickQuestions,
  getUnit310StepAIContext,
  getUnit310StepQuickQuestions,
} from './unit-3-10-ai-contexts';

export {
  UNIT_4_1_COURSE_META,
  UNIT_4_1_STEP_AI_CONTEXTS,
  getUNIT_4_1StepAIContext,
  getUNIT_4_1StepQuickQuestions,
  getUnit41StepAIContext,
  getUnit41StepQuickQuestions,
} from './unit-4-1-ai-contexts';

export {
  UNIT_4_2_COURSE_META,
  UNIT_4_2_STEP_AI_CONTEXTS,
  getUNIT_4_2StepAIContext,
  getUNIT_4_2StepQuickQuestions,
  getUnit42StepAIContext,
  getUnit42StepQuickQuestions,
} from './unit-4-2-ai-contexts';
export {
  UNIT_4_3_COURSE_META,
  UNIT_4_3_STEP_AI_CONTEXTS,
  getUNIT_4_3StepAIContext,
  getUNIT_4_3StepQuickQuestions,
  getUnit43StepAIContext,
  getUnit43StepQuickQuestions,
} from './unit-4-3-ai-contexts';
export {
  UNIT_4_4_COURSE_META,
  UNIT_4_4_STEP_AI_CONTEXTS,
  getUnit44StepAIContext,
  getUnit44StepQuickQuestions,
  getUnit44StepAIContextLocal,
  getUnit44StepQuickQuestionsLocal,
} from './unit-4-4-ai-contexts';
export {
  UNIT_4_5_COURSE_META,
  UNIT_4_5_STEP_AI_CONTEXTS,
  getUnit45StepAIContext,
  getUnit45StepQuickQuestions,
  getUnit45StepAIContextLocal,
  getUnit45StepQuickQuestionsLocal,
} from './unit-4-5-ai-contexts';
export {
  UNIT_4_6_COURSE_META,
  UNIT_4_6_STEP_AI_CONTEXTS,
  getUnit46StepAIContext,
  getUnit46StepQuickQuestions,
  getUnit46StepAIContextLocal,
  getUnit46StepQuickQuestionsLocal,
} from './unit-4-6-ai-contexts';
export {
  UNIT_4_7_COURSE_META,
  UNIT_4_7_STEP_AI_CONTEXTS,
  getUnit47StepAIContext,
  getUnit47StepQuickQuestions,
  getUnit47StepAIContextLocal,
  getUnit47StepQuickQuestionsLocal,
} from './unit-4-7-ai-contexts';
export {
  UNIT_4_8_COURSE_META,
  UNIT_4_8_STEP_AI_CONTEXTS,
  getUnit48StepAIContext,
  getUnit48StepQuickQuestions,
} from './unit-4-8-ai-contexts';
export {
  UNIT_4_9_COURSE_META,
  UNIT_4_9_STEP_AI_CONTEXTS,
  getUnit49StepAIContext,
  getUnit49StepQuickQuestions,
} from './unit-4-9-ai-contexts';
export {
  UNIT_5_1_COURSE_META,
  UNIT_5_1_STEP_AI_CONTEXTS,
  getUnit51StepAIContext,
  getUnit51StepQuickQuestions,
  getUnit51StepAIContextLocal,
  getUnit51StepQuickQuestionsLocal,
} from './unit-5-1-ai-contexts';
export {
  UNIT_5_2_COURSE_META,
  UNIT_5_2_STEP_AI_CONTEXTS,
  getUnit52StepAIContext,
  getUnit52StepQuickQuestions,
  getUnit52StepAIContextLocal,
  getUnit52StepQuickQuestionsLocal,
} from './unit-5-2-ai-contexts';
export {
  UNIT_5_3_COURSE_META,
  UNIT_5_3_STEP_AI_CONTEXTS,
  getUnit53StepAIContext,
  getUnit53StepQuickQuestions,
  getUnit53StepAIContextLocal,
  getUnit53StepQuickQuestionsLocal,
} from './unit-5-3-ai-contexts';
export {
  UNIT_5_4_COURSE_META,
  UNIT_5_4_STEP_AI_CONTEXTS,
  getUnit54StepAIContext,
  getUnit54StepQuickQuestions,
  getUnit54StepAIContextLocal,
  getUnit54StepQuickQuestionsLocal,
} from './unit-5-4-ai-contexts';
export {
  UNIT_5_5_COURSE_META,
  UNIT_5_5_STEP_AI_CONTEXTS,
  getUnit55StepAIContext,
  getUnit55StepQuickQuestions,
  getUnit55StepAIContextLocal,
  getUnit55StepQuickQuestionsLocal,
} from './unit-5-5-ai-contexts';
export {
  UNIT_5_6_COURSE_META,
  UNIT_5_6_STEP_AI_CONTEXTS,
  getUnit56StepAIContext,
  getUnit56StepQuickQuestions,
  getUnit56StepAIContextLocal,
  getUnit56StepQuickQuestionsLocal,
} from './unit-5-6-ai-contexts';
export {
  UNIT_6_1_COURSE_META,
  UNIT_6_1_STEP_AI_CONTEXTS,
  getUnit61StepAIContext,
  getUnit61StepQuickQuestions,
  getUnit61StepAIContextLocal,
  getUnit61StepQuickQuestionsLocal,
} from './unit-6-1-ai-contexts';

// 1-1 课程 AI 上下文
export {
  UNIT_1_1_COURSE_META,
  UNIT_1_1_STEP_AI_CONTEXTS,
  getUnit11StepAIContext,
  getUnit11StepQuickQuestions,
  getUnit11StepAIContext as getUNIT_1_1StepAIContext,
  getUnit11StepQuickQuestions as getUNIT_1_1StepQuickQuestions,
} from './lesson-1-1-ai-contexts';

// 1-2 课程 AI 上下文
export {
  UNIT_1_2_COURSE_META,
  UNIT_1_2_STEP_AI_CONTEXTS,
  getUNIT_1_2StepAIContext,
  getUNIT_1_2StepQuickQuestions,
  getUnit12StepAIContext,
  getUnit12StepQuickQuestions,
  getUnit12StepAIContextLocal,
  getUnit12StepQuickQuestionsLocal,
} from './unit-1-2-ai-contexts';

// 1-3 课程 AI 上下文
export {
  UNIT_1_3_COURSE_META,
  UNIT_1_3_STEP_AI_CONTEXTS,
  getUNIT_1_3StepAIContext,
  getUNIT_1_3StepQuickQuestions,
  getUnit13StepAIContext,
  getUnit13StepQuickQuestions,
  getUnit13StepAIContextLocal,
  getUnit13StepQuickQuestionsLocal,
} from './unit-1-3-ai-contexts';

export {
  UNIT_1_4_COURSE_META,
  UNIT_1_4_STEP_AI_CONTEXTS,
  getUNIT_1_4StepAIContext,
  getUNIT_1_4StepQuickQuestions,
  getUnit14StepAIContext,
  getUnit14StepQuickQuestions,
  getUnit14StepAIContextLocal,
  getUnit14StepQuickQuestionsLocal,
} from './unit-1-4-ai-contexts';

export {
  UNIT_1_5_COURSE_META,
  UNIT_1_5_STEP_AI_CONTEXTS,
  getUNIT_1_5StepAIContext,
  getUNIT_1_5StepQuickQuestions,
  getUnit15StepAIContext,
  getUnit15StepQuickQuestions,
  getUnit15StepAIContextLocal,
  getUnit15StepQuickQuestionsLocal,
} from './unit-1-5-ai-contexts';

/**
 * 课程AI上下文注册表
 * key: courseId, value: 步骤配置映射
 */
export const COURSE_AI_CONTEXT_REGISTRY: Record<
  string,
  {
    getStepContext: (stepId: string) => AIContextConfig | null;
    getQuickQuestions: (stepId: string) => Array<{ label: string; question: string }>;
    courseMeta: {
      courseId: string;
      courseTitle: string;
      courseDescription: string;
    };
  }
> = {
  'unit-1-1': {
    getStepContext: (stepId: string) => getUnit11StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit11StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-1-1',
      courseTitle: '1-1：自动控制的基本概念与调节机制',
      courseDescription:
        '以远洋船舶定速巡航为主线，从开环、负反馈、正反馈到前馈-反馈复合控制，90 分钟掌握自动控制基本概念与工程权衡。',
    },
  },
  'unit-1-1-see-the-full-picture-v1': {
    getStepContext: (stepId: string) => getUnit11StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit11StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-1-1-see-the-full-picture-v1',
      courseTitle: '1-1：自动控制的基本概念与调节机制',
      courseDescription:
        '以远洋船舶定速巡航为主线，从开环、负反馈、正反馈到前馈-反馈复合控制，90 分钟掌握自动控制基本概念与工程权衡。',
    },
  },
  'unit-1-2-modeling-from-object-to-system-v1': {
    getStepContext: (stepId: string) => getUnit12StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit12StepQuickQuestionsLocal(stepId),
    courseMeta: UNIT_1_2_COURSE_META,
  },
  'unit-1-3-parameter-pole-migration-v1': {
    getStepContext: (stepId: string) => getUnit13StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit13StepQuickQuestionsLocal(stepId),
    courseMeta: UNIT_1_3_COURSE_META,
  },
  'unit-1-4-time-frequency-views-v1': {
    getStepContext: (stepId: string) => getUnit14StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit14StepQuickQuestionsLocal(stepId),
    courseMeta: UNIT_1_4_COURSE_META,
  },
  'unit-1-5-three-domain-gain-sweep-v1': {
    getStepContext: (stepId: string) => getUnit15StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit15StepQuickQuestionsLocal(stepId),
    courseMeta: UNIT_1_5_COURSE_META,
  },

  'unit-2-1-modeling-language-v1': {
    getStepContext: (stepId: string) => getUnit21StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit21StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-2-1-modeling-language-v1',
      courseTitle: '2-1：LTI 模型等价基础、拉氏变换与传递函数',
      courseDescription:
        '围绕 0⁻ 单边拉氏变换与终值条件、零初始条件 LTI 卷积积分等价、多物理域“力—电压”类比建模、不稳定零极点对消红线与 K/K* 零极点图开展教学。',
    },
  },

  'unit-2-2-time-domain-response-v1': {
    getStepContext: (stepId: string) => getUnit22StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit22StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-2-2-time-domain-response-v1',
      courseTitle: '2-2：典型动态环节、方框图等效与信号流图补充',
      courseDescription:
        '围绕六类典型动态环节与 Padé 近似、结构图串并反馈及点搬移等效、给定/扰动四类传函共享特征式、梅森公式补充、海事机电多回路与控制工具箱 minreal 安全验证开展教学。',
    },
  },

  'unit-2-3-frequency-response-bode-intro-v1': {
    getStepContext: (stepId: string) => getUnit23StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit23StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-2-3-frequency-response-bode-intro-v1',
      courseTitle: '2-3：典型输入、一阶 3T 与二阶欠阻尼阶跃响应',
      courseDescription:
        '围绕四类典型测试输入与五大阶跃动态指标、一阶 3T/4T 及微积分同构律、二阶极点几何（cosβ=ζ）与欠阻尼定量计算、黑箱 FOPDT/二阶反推与 PD/测速负反馈结构对照开展教学。',
    },
  },

  'unit-2-4-nyquist-margin-entry-v1': {
    getStepContext: (stepId: string) => getUnit24StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit24StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-2-4-nyquist-margin-entry-v1',
      courseTitle: '2-4：频率特性时频因果、渐近稳定前提与 1/(jω) 辨析',
      courseDescription:
        '围绕阶跃—脉冲—方波时频因果桥、渐近稳定前提（含重极点归零）下正弦稳态推导、积分器 1/(jω) 交流成分与直流偏置边界、实频偶虚频奇对称与极坐标典型轨迹开展教学。',
    },
  },

  'unit-2-5-bode-identification-and-margin-v1': {
    getStepContext: (stepId: string) => getUnit25StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit25StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-2-5-bode-identification-and-margin-v1',
      courseTitle: '2-5：典型环节 Bode 骨架、反识别与基础裕度识读',
      courseDescription:
        '从极坐标跨数量级困境走向对数分贝坐标系：掌握六类典型环节骨架与 0dB/0° 镜像律、五步渐近线叠加、同幅频非最小相位辨析与四步实测反识别，严守考核 2 与课外 2h 实测边界。',
    },
  },

  'unit-3-1-pure-pole-stability-and-dynamics-v1': {
    getStepContext: (stepId: string) => getUnit31StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit31StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-1-pure-pole-stability-and-dynamics-v1',
      courseTitle: '3-1：纯极点视角下的稳定、模态与双域近似——为什么高阶系统仍能用低阶模型理解',
      courseDescription:
        '围绕稳定底线、极点到模态、主导极点近似、Bode 证据与卷积收束，建立模块 3 的第一堂结构机理精品互动课。',
    },
  },

  'unit-3-2-routh-stability-boundary-v1': {
    getStepContext: (stepId: string) => getUnit32StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit32StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-2-routh-stability-boundary-v1',
      courseTitle: '3-2：根轨迹相角条件、八大绘制法则与广义拓展',
      courseDescription:
        '建立闭环零极点分工与 180° 相角/模值充要条件，贯通八大常规绘制法则、极点之和守恒与根模之积关系、四阶标杆实测及广义参数、0° 正反馈、纯滞后与双回路拓展边界。',
    },
  },

  'unit-3-3-root-locus-rules-v1': {
    getStepContext: (stepId: string) => getUnit33StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit33StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-3-root-locus-rules-v1',
      courseTitle: '3-3：闭环零极点效应、主导极点近似与失效反例三步闭环',
      courseDescription:
        '解析附加实极点低通平滑、s 平面可行靶区映射、左右半闭环零点正反导数分解与偶极子红线，贯通尾一保静增益降阶三步闭环与三大失效反例。',
    },
  },

  'unit-3-4-root-locus-reading-validation-v1': {
    getStepContext: (stepId: string) => getUnit34StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit34StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-4-root-locus-reading-validation-v1',
      courseTitle: '3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界',
      courseDescription:
        '围绕闭环根灵敏度与重根脆弱性、附加零极点拉推规律与物理边界、误差 PD vs 测速反馈与 Car Lab 镇定、等阻尼定参、条件稳定及近原点偶极子与船舶阻尼构建工程决策链。',
    },
  },

  'unit-3-5-zero-dynamic-improvement-v1': {
    getStepContext: (stepId: string) => getUnit35StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit35StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-5-zero-dynamic-improvement-v1',
      courseTitle: '3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析',
      courseDescription:
        '围绕 S/T 复恒等式、参数摄动与抗扰抑噪冲突、系统型别与两步误差计算、动态误差级数、扰动积分位置效应、串级快速副环及稳准折中工具箱构建工程分析链。',
    },
  },

  'unit-3-6-zero-design-workshop-v1': {
    getStepContext: (stepId: string) => getUnit36StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit36StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-6-zero-design-workshop-v1',
      courseTitle: '3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度',
      courseDescription:
        '围绕概略奈氏曲线、辐角原理 R=P-Z、含虚轴极点补弧判据、对数频率判据与双稳定裕度联合规范，贯通三阶标杆求解与纯滞后允许上界分析。',
    },
  },

  'unit-3-7-steady-error-low-frequency-compensation-v1': {
    getStepContext: (stepId: string) => getUnit37StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit37StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-7-steady-error-low-frequency-compensation-v1',
      courseTitle: '3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比',
      courseDescription:
        '围绕工具前置体检、四阶二维参数稳定域与 σ0=0.25 左移收缩域、纯滞后频域真界与一阶 Padé 劳斯误判反例，以及考核 3 限时手写留痕构建一体化判稳实验。',
    },
  },

  'unit-3-8-frequency-domain-translation-judgment-v1': {
    getStepContext: (stepId: string) => getUnit38StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit38StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-8-frequency-domain-translation-judgment-v1',
      courseTitle: '3-8 实验：根轨迹读图验证与主导极点失效反例实验',
      courseDescription:
        '围绕四字段独立判断证据锁定流程、三阶航向系统双段非连通合规窗口与三大失效反例开关（附加零点、偶极子残余、第三实极点渐变）构建一体化根轨迹校验实验。',
    },
  },

  'unit-3-9-cross-domain-mapping-lab-v1': {
    getStepContext: (stepId: string) => getUnit39StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit39StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-9-cross-domain-mapping-lab-v1',
      courseTitle: '3-9 实验：零点改善、局部负反馈与 Car Lab 平衡内环挑战',
      courseDescription:
        '围绕四版本分离工况对照、RHP 非最小相位零点双向分析与归一化 Car Lab 平衡内环镇定挑战（P=1, R_CCW=1, γ>30°），打通零极点结构、控制代价与频域包围判稳。',
    },
  },

  'unit-3-10-three-domain-synthesis-and-co2-v1': {
    getStepContext: (stepId: string) => getUnit310StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit310StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-3-10-three-domain-synthesis-and-co2-v1',
      courseTitle: '3-10 综合实验：闭环频域指标、三频段塑造与三域映射收束',
      courseDescription:
        '建立闭环谐振峰值与带宽指标、高阶经验换算桥梁、低中高三频段塑造与 S/T 水床约束，实测高频弹性模态失稳反例并完成考核 4 CO2 参数盒摄动轻量留痕。',
    },
  },

  'unit-4-1-design-task-expression-v1': {
    getStepContext: (stepId: string) => getUnit41StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit41StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-4-1-design-task-expression-v1',
      courseTitle: '4-1 工程设计任务与约束表达：积分准则、物理限幅与二自由度架构',
      courseDescription:
        '建立硬约束/软目标/观察指标契约，掌握 ISE/IAE/ITSE/ITAE 与阶跃/斜坡原型边界、双积分带宽平方封顶与二自由度前置预滤波/无差拍同口径裁决。',
    },
  },

  'unit-4-2-controller-selection-first-start-v1': {
    getStepContext: (stepId: string) => getUnit42StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit42StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-4-2-controller-selection-first-start-v1',
      courseTitle: '4-2：灵敏度守恒极限、水床效应与频域回路成形设计',
      courseDescription:
        '围绕四灵敏度恒等分离、Bode 水床积分、RHP 零极点夹逼、Ms 圆盘禁区与 LQR/LQG 鲁棒边界，建立线性反馈频域设计极限与联合校核口径。',
    },
  },

  'unit-4-3-initial-scheme-practice-first-validation-v1': {
    getStepContext: (stepId: string) => getUnit43StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit43StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: 'unit-4-3-initial-scheme-practice-first-validation-v1',
      courseTitle: '4-3：控制架构选型：前馈复合控制、模型失配边界与局部反馈去敏',
      courseDescription:
        '围绕按扰动/按输入前馈复合控制、模型失配过补偿边界、鲁棒负反馈兜底与局部硬软反馈去敏，建立三层控制架构选型口径。',
    },
  },

  'unit-4-4-fixed-structure-optimization-modeling-v1': {
    getStepContext: (stepId: string) => getUnit44StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit44StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_4_4_COURSE_META.courseId,
      courseTitle: UNIT_4_4_COURSE_META.courseTitle,
      courseDescription: UNIT_4_4_COURSE_META.courseDescription,
    },
  },

  'unit-4-5-constraint-aware-parameter-optimization-v1': {
    getStepContext: (stepId: string) => getUnit45StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit45StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_4_5_COURSE_META.courseId,
      courseTitle: UNIT_4_5_COURSE_META.courseTitle,
      courseDescription: UNIT_4_5_COURSE_META.courseDescription,
    },
  },

  'unit-4-6-fixed-structure-boundary-structural-encoding-v1': {
    getStepContext: (stepId: string) => getUnit46StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit46StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_4_6_COURSE_META.courseId,
      courseTitle: UNIT_4_6_COURSE_META.courseTitle,
      courseDescription: UNIT_4_6_COURSE_META.courseDescription,
    },
  },

  'unit-4-7-destroyer-hifi-design-closure-v1': {
    getStepContext: (stepId: string) => getUnit47StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit47StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_4_7_COURSE_META.courseId,
      courseTitle: UNIT_4_7_COURSE_META.courseTitle,
      courseDescription: UNIT_4_7_COURSE_META.courseDescription,
    },
  },
  'unit-4-8-car-lab-residual-and-ai-diagnosis-v1': {
    getStepContext: (stepId: string) => getUnit48StepAIContext(stepId),
    getQuickQuestions: (stepId: string) => getUnit48StepQuickQuestions(stepId),
    courseMeta: {
      courseId: UNIT_4_8_COURSE_META.courseId,
      courseTitle: UNIT_4_8_COURSE_META.courseTitle,
      courseDescription: UNIT_4_8_COURSE_META.courseDescription,
    },
  },
  'unit-4-9-multiobjective-optimization-and-safety-v1': {
    getStepContext: (stepId: string) => getUnit49StepAIContext(stepId),
    getQuickQuestions: (stepId: string) => getUnit49StepQuickQuestions(stepId),
    courseMeta: {
      courseId: UNIT_4_9_COURSE_META.courseId,
      courseTitle: UNIT_4_9_COURSE_META.courseTitle,
      courseDescription: UNIT_4_9_COURSE_META.courseDescription,
    },
  },

  'unit-5-1-linear-backbone-boundaries-v1': {
    getStepContext: (stepId: string) => getUnit51StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit51StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_1_COURSE_META.courseId,
      courseTitle: UNIT_5_1_COURSE_META.courseTitle,
      courseDescription: UNIT_5_1_COURSE_META.courseDescription,
    },
  },

  'unit-5-2-nonlinear-analysis-entry-v1': {
    getStepContext: (stepId: string) => getUnit52StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit52StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_2_COURSE_META.courseId,
      courseTitle: UNIT_5_2_COURSE_META.courseTitle,
      courseDescription: UNIT_5_2_COURSE_META.courseDescription,
    },
  },

  'unit-5-3-mass-coordination-chain-v1': {
    getStepContext: (stepId: string) => getUnit53StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit53StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_3_COURSE_META.courseId,
      courseTitle: UNIT_5_3_COURSE_META.courseTitle,
      courseDescription: UNIT_5_3_COURSE_META.courseDescription,
    },
  },

  'unit-5-4-data-driven-mpc-transition-v1': {
    getStepContext: (stepId: string) => getUnit54StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit54StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_4_COURSE_META.courseId,
      courseTitle: UNIT_5_4_COURSE_META.courseTitle,
      courseDescription: UNIT_5_4_COURSE_META.courseDescription,
    },
  },

  'unit-5-5-policy-learning-entry-risk-v1': {
    getStepContext: (stepId: string) => getUnit55StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit55StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_5_COURSE_META.courseId,
      courseTitle: UNIT_5_5_COURSE_META.courseTitle,
      courseDescription: UNIT_5_5_COURSE_META.courseDescription,
    },
  },

  'unit-5-6-method-comparison-cold-chain-v1': {
    getStepContext: (stepId: string) => getUnit56StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit56StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_5_6_COURSE_META.courseId,
      courseTitle: UNIT_5_6_COURSE_META.courseTitle,
      courseDescription: UNIT_5_6_COURSE_META.courseDescription,
    },
  },

  'unit-6-1-course-kg-capstone-and-self-check-v1': {
    getStepContext: (stepId: string) => getUnit61StepAIContextLocal(stepId),
    getQuickQuestions: (stepId: string) => getUnit61StepQuickQuestionsLocal(stepId),
    courseMeta: {
      courseId: UNIT_6_1_COURSE_META.courseId,
      courseTitle: UNIT_6_1_COURSE_META.courseTitle,
      courseDescription: UNIT_6_1_COURSE_META.courseDescription,
    },
  },
  ...SIMULATION_COURSE_AI_CONTEXTS,
};

/** 解析互动课注册表键（含别名归一），非互动课返回 null。 */
export function resolveInteractiveLessonRegistryKey(courseId: string): string | null {
  return resolveAIContextRegistryKey(courseId);
}

function resolveAIContextRegistryKey(courseId: string): string | null {
  if (courseId in COURSE_AI_CONTEXT_REGISTRY) return courseId;
  const resolved = resolveInteractiveLessonIdentity(courseId);
  if (resolved.status !== 'resolved') return null;
  return resolved.record.lessonKeys.find((lessonKey) => lessonKey in COURSE_AI_CONTEXT_REGISTRY) ?? null;
}

/**
 * 根据课程ID和步骤ID获取AI上下文配置
 */
export function getStepAIContext(
  courseId: string,
  stepId: string
): AIContextConfig | null {
  const registryKey = resolveAIContextRegistryKey(courseId);
  const courseRegistry = registryKey ? COURSE_AI_CONTEXT_REGISTRY[registryKey] : null;
  if (!courseRegistry) return null;
  return courseRegistry.getStepContext(stepId);
}

/**
 * 获取步骤的快捷问题列表
 */
export function getStepQuickQuestions(
  courseId: string,
  stepId: string
): Array<{ label: string; question: string }> {
  const registryKey = resolveAIContextRegistryKey(courseId);
  const courseRegistry = registryKey ? COURSE_AI_CONTEXT_REGISTRY[registryKey] : null;
  if (!courseRegistry) return [];
  return courseRegistry.getQuickQuestions(stepId);
}

/**
 * 检查课程是否已注册AI上下文
 */
export function isCourseAIContextRegistered(courseId: string): boolean {
  return resolveAIContextRegistryKey(courseId) !== null;
}

/**
 * 获取所有已注册的课程ID列表
 */
export function getRegisteredCourseIds(): string[] {
  return Object.keys(COURSE_AI_CONTEXT_REGISTRY);
}
