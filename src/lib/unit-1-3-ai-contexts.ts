import type { AIContextConfig } from '@/types/ai-context';
import {
  UNIT_1_3_AI_PAGE_GOALS,
  UNIT_1_3_COURSE_DESCRIPTION,
  UNIT_1_3_COURSE_TITLE,
  UNIT_1_3_LESSON_KEY,
  UNIT_1_3_LESSON_STEPS,
} from './unit-1-3-course';

export const UNIT_1_3_COURSE_META = {
  courseId: UNIT_1_3_LESSON_KEY,
  courseTitle: UNIT_1_3_COURSE_TITLE,
  courseDescription: UNIT_1_3_COURSE_DESCRIPTION,
  keyConcepts: ['五大职能元件', '功能方框图抽象', '非共位制约', '多维分类坐标', '故障安全伦理'],
} as const;

function pageTypeFor(stepId: string) {
  const pageType = UNIT_1_3_LESSON_STEPS.find((step) => step.id === stepId)?.pageType ?? 'display';
  if (pageType === 'quiz_group' || pageType === 'single_choice') return 'quiz';
  if (pageType === 'summary') return 'summary';
  if (pageType === 'step_reveal' || pageType === 'interactive_figure_submit') return 'practice';
  return 'theory';
}

function knowledgeTypeFor(stepId: string): AIContextConfig['knowledgeType'] {
  if (['step-04', 'step-05', 'step-06', 'step-08', 'step-10'].includes(stepId)) return 'C';
  if (['step-07', 'step-09', 'step-11', 'step-12'].includes(stepId)) return 'D';
  return 'C';
}

function buildContext(stepId: string): AIContextConfig {
  const step = UNIT_1_3_LESSON_STEPS.find((item) => item.id === stepId) ?? UNIT_1_3_LESSON_STEPS[0];
  const goal = UNIT_1_3_AI_PAGE_GOALS[stepId] ?? step.hint;
  const isQuiz = pageTypeFor(stepId) === 'quiz';
  const isPreTest = stepId === 'step-03';

  return {
    enabled: true,
    courseId: UNIT_1_3_COURSE_META.courseId,
    courseTitle: UNIT_1_3_COURSE_META.courseTitle,
    pageType: pageTypeFor(stepId),
    stepId,
    topic: step.title,
    learningObjectives: isPreTest
      ? [
          goal,
          '仅使用 1-1（开闭环与负反馈抗未知扰动）和 1-2（先稳后快再看准评价优先顺序）先修语言梳理直觉，不剧透 1-3 新概念。',
        ]
      : [
          goal,
          '回答时紧扣信号因果分工、传感精度边界、多维分类坐标与故障安全原则，不替学生直接给出随堂答案或代写结论。',
        ],
    knowledgeType: knowledgeTypeFor(stepId),
    tools: isQuiz ? ['explain_concept', 'provide_guidance'] : ['explain_concept', 'provide_guidance', 'check_answer'],
    quickQuestions: [
      { label: '本页目标', question: goal },
      { label: '分析线索', question: isPreTest ? '前两讲哪条基本原理能帮我理解这两道前测题？' : `如何结合工程物理因果理解“${step.title}”？` },
    ],
    systemPromptExtension: isPreTest
      ? `${goal} 当前是前测先修诊断环节，仅限使用 1-1 的负反馈抗未知扰动和 1-2 的先稳后快底线启发思考；严禁提及五大职能元件、四步抽图法、非共位安装、广义叠加原理、多维分类、气开/气关阀或任何本讲新术语，更绝对不得透露选项字母与答案，也不得在教师揭晓前判断学生所选字母是否正确。`
      : `${goal} 本页 AI 须严守 2026 大纲第一单元边界，围绕五大职能、四步抽图法、非共位传感约束、多维分类与故障安全伦理作答，严禁超前展开拉氏变换、劳斯判据、根轨迹法则或频域公式；${isQuiz ? '当前处于随堂自测/后测环节，禁止在教师揭晓前透露选项字母、标准答案，也禁止判别或确认学生“选某项是否正确”，仅提示审题物理线索。' : '引导学习者独立核验物理因果。'}`,
  };
}

export const UNIT_1_3_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  UNIT_1_3_LESSON_STEPS.map((step) => [step.id, buildContext(step.id)]),
);

export function getUnit13StepAIContextLocal(stepId: string) {
  return UNIT_1_3_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit13StepQuickQuestionsLocal(stepId: string) {
  return UNIT_1_3_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit13StepAIContext(stepId: string) {
  return getUnit13StepAIContextLocal(stepId);
}

export function getUnit13StepQuickQuestions(stepId: string) {
  return getUnit13StepQuickQuestionsLocal(stepId);
}

export const getUNIT_1_3StepAIContext = getUnit13StepAIContext;
export const getUNIT_1_3StepQuickQuestions = getUnit13StepQuickQuestions;
