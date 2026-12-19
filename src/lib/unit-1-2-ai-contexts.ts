import type { AIContextConfig } from '@/types/ai-context';
import {
  UNIT_1_2_AI_PAGE_GOALS,
  UNIT_1_2_COURSE_DESCRIPTION,
  UNIT_1_2_COURSE_TITLE,
  UNIT_1_2_LESSON_KEY,
  UNIT_1_2_LESSON_STEPS,
} from './unit-1-2-course';

export const UNIT_1_2_COURSE_META = {
  courseId: UNIT_1_2_LESSON_KEY,
  courseTitle: UNIT_1_2_COURSE_TITLE,
  courseDescription: UNIT_1_2_COURSE_DESCRIPTION,
  keyConcepts: ['稳快准要求', '过渡过程', '工程迭代流程', '本课程三域联动', '极点', '滞后安全余量', '建模-三域分析-综合'],
} as const;

const UNIT_1_2_PREREQ_GUARD =
  '本讲（1-2，2026版）仅使用稳、快、准评价口径（上升时间、冲过头、±5%落稳时间、长期残余偏差）与三域联动直觉（时间历程、复平面极点左稳右散、反馈回路正弦扫频在放大倍数=1处距滞后180°的安全余量）。严禁引入传递函数、拉氏变换、s平面、微分方程、特征方程、劳斯判据、根轨迹、频率响应、伯德/Bode图、奈奎斯特/Nyquist、相角裕度/相位裕度、阻尼比、超调量、时间常数、稳态误差、主导极点、饱和、死区、极限环、执行器/执行机构、传感器、平衡点、小偏差、滞回、G(s)、H(s)及MATLAB绘图命令名（如rlocus）等超前术语；且需明确“三域联动”是本课程提出的教学概念与专用平台窗口，区别于通用单视角计算工具。';

const ANTI_SPOILER_QUIZ_GUARD =
  '【防剧透锁定】本页为随堂测试，在教师尚未点击公布答案前，严禁泄露正确选项字母、直接代答具体数值或给出完整解析结论，只可提示审题思路。';

function pageTypeFor(stepId: string) {
  const pageType = UNIT_1_2_LESSON_STEPS.find((step) => step.id === stepId)?.pageType ?? 'display';
  if (pageType === 'quiz_group' || pageType === 'single_choice') return 'quiz';
  if (pageType === 'summary') return 'summary';
  if (pageType === 'step_reveal' || pageType === 'interactive_figure_submit') return 'practice';
  return 'theory';
}

function knowledgeTypeFor(stepId: string): AIContextConfig['knowledgeType'] {
  if (stepId === 'step-06' || stepId === 'step-09' || stepId === 'step-10') return 'X';
  if (stepId === 'step-03' || stepId === 'step-11') return 'D';
  return 'C';
}

function buildContext(stepId: string): AIContextConfig {
  const step = UNIT_1_2_LESSON_STEPS.find((item) => item.id === stepId) ?? UNIT_1_2_LESSON_STEPS[0];
  const goal = UNIT_1_2_AI_PAGE_GOALS[stepId] ?? step.hint;
  const pageType = pageTypeFor(stepId);
  const isQuiz = pageType === 'quiz';

  return {
    enabled: true,
    courseId: UNIT_1_2_COURSE_META.courseId,
    courseTitle: UNIT_1_2_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic: step.title,
    learningObjectives: [
      goal,
      isQuiz
        ? '只做读题与概念方向启发，不直接代答测验选项或揭晓最终答案。'
        : '回答时优先解释本页的曲线趋势、极点左右半区与扫频安全余量证据，不提前使用后续单元术语。',
    ],
    knowledgeType: knowledgeTypeFor(stepId),
    tools: isQuiz ? ['explain_concept', 'provide_guidance'] : ['explain_concept', 'provide_guidance', 'check_answer'],
    quickQuestions: [
      { label: '本页目标', question: goal },
      { label: '判断线索', question: `这一页怎样帮助我理解“${step.title}”？` },
    ],
    systemPromptExtension: `${isQuiz ? `${ANTI_SPOILER_QUIZ_GUARD} ` : ''}${UNIT_1_2_PREREQ_GUARD} 本页目标：${goal}`,
  };
}

export const UNIT_1_2_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  UNIT_1_2_LESSON_STEPS.map((step) => [step.id, buildContext(step.id)]),
);

export function getUnit12StepAIContextLocal(stepId: string) {
  return UNIT_1_2_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit12StepQuickQuestionsLocal(stepId: string) {
  return UNIT_1_2_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit12StepAIContext(stepId: string) {
  return getUnit12StepAIContextLocal(stepId);
}

export function getUnit12StepQuickQuestions(stepId: string) {
  return getUnit12StepQuickQuestionsLocal(stepId);
}

export const getUNIT_1_2StepAIContext = getUnit12StepAIContext;
export const getUNIT_1_2StepQuickQuestions = getUnit12StepQuickQuestions;
