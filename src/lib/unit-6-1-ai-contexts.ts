import type { AIContextConfig } from '@/types/ai-context';
import {
  UNIT_6_1_AI_PAGE_GOALS,
  UNIT_6_1_COURSE_DESCRIPTION,
  UNIT_6_1_COURSE_TITLE,
  UNIT_6_1_LESSON_KEY,
  UNIT_6_1_LESSON_STEPS,
} from './unit-6-1-course';

export const UNIT_6_1_COURSE_META = {
  courseId: UNIT_6_1_LESSON_KEY,
  courseTitle: UNIT_6_1_COURSE_TITLE,
  courseDescription: UNIT_6_1_COURSE_DESCRIPTION,
  keyConcepts: ['五扇枢纽门', '同频互补与水床', '闭卷权重分工', '十大止损自检', '拓展导航边界'],
} as const;

function pageTypeFor(stepId: string) {
  if (stepId === 'step-11') return 'practice';
  const pageType = UNIT_6_1_LESSON_STEPS.find((step) => step.id === stepId)?.pageType ?? 'display';
  if (pageType === 'quiz_group' || pageType === 'single_choice') return 'quiz';
  if (pageType === 'summary') return 'summary';
  if (pageType === 'parameter_slider') return 'practice';
  return 'theory';
}

const TOOLS_BY_STEP: Record<string, string[]> = {
  'step-01': ['explain_concept'],
  'step-02': ['explain_concept'],
  'step-03': ['provide_guidance'],
  'step-04': ['explain_concept'],
  'step-05': ['explain_concept', 'provide_guidance'],
  'step-06': ['provide_guidance'],
  'step-07': ['explain_concept', 'provide_guidance'],
  'step-08': ['explain_concept', 'provide_guidance'],
  'step-09': ['explain_concept'],
  'step-10': ['explain_concept'],
  'step-11': ['explain_concept', 'provide_guidance'],
  'step-12': ['provide_guidance'],
  'step-13': ['explain_concept'],
};

function buildContext(stepId: string): AIContextConfig {
  const step = UNIT_6_1_LESSON_STEPS.find((item) => item.id === stepId) ?? UNIT_6_1_LESSON_STEPS[0];
  const goal = UNIT_6_1_AI_PAGE_GOALS[stepId] ?? step.hint;

  return {
    enabled: true,
    courseId: UNIT_6_1_COURSE_META.courseId,
    courseTitle: UNIT_6_1_COURSE_META.courseTitle,
    pageType: pageTypeFor(stepId),
    stepId,
    topic: step.title,
    learningObjectives: [goal, '回答时只回接本页证据，不替学生直接生成整页作答。'],
    knowledgeType: 'C',
    tools: TOOLS_BY_STEP[stepId] ?? ['explain_concept'],
    quickQuestions: [
      { label: '本页目标', question: goal },
      { label: '自检核查', question: `围绕“${step.title}”，应当先核查哪些适用前提或口径边界？` },
    ],
    systemPromptExtension: `${goal} 本页 AI 以隐藏式页面上下文工作，不在页面正文中显示独立 AI 入口。`,
  };
}

export const UNIT_6_1_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  UNIT_6_1_LESSON_STEPS.map((step) => [step.id, buildContext(step.id)]),
);

export function getUnit61StepAIContextLocal(stepId: string) {
  return UNIT_6_1_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit61StepQuickQuestionsLocal(stepId: string) {
  return UNIT_6_1_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit61StepAIContext(stepId: string) {
  return getUnit61StepAIContextLocal(stepId);
}

export function getUnit61StepQuickQuestions(stepId: string) {
  return getUnit61StepQuickQuestionsLocal(stepId);
}
