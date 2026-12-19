import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_6_COURSE_META = {
  courseId: 'unit-4-6-fixed-structure-boundary-structural-encoding-v1',
  courseTitle: '4-6：约束多目标权衡、期望特性综合、数值寻优热启动与 AI 合规复核',
  courseDescription:
    '掌握硬约束多目标 Pareto 前沿、典型 I/II 型期望特性综合、可行热启动数值寻优与 AI 辅助设计四道工程合规复核闸门。',
  keyConcepts: ['Pareto前沿', '硬约束筛选', '期望对数特性', '典型I与II型', '可行热启动', 'AI合规复核', 'RHP禁消律'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '两难权衡与合规防线：为什么误差小仍可能失格？', pageType: 'theory', tools: ['explain_concept'], purpose: '从误差最小化与物理代价冲突切入，引出约束筛选与合规复核主线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四项学习目标与两大工程纪律。' },
  'step-03': { title: '随堂前测：前置直觉诊断（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '摸底理想微分、执行器变化率与内部稳定直觉；闭票前防剧透。' },
  'step-04': { title: '三条核心结构式逐行装配', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解光滑参考变化率、典型 II 型公式与归一化代价。' },
  'step-05': { title: '图 4-6-1 揭晓：Pareto 前沿、期望 Bode 与热启动', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对照 E_viol 淘汰、典型 I/II 型 Bode 与 SLSQP 热启动收敛。' },
  'step-06': { title: '课堂快投：Z-N 经典初值的热启动评估', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导结合六项硬约束独立评估经典初值；闭票前防剧透。' },
  'step-07': { title: 'Pareto 候选集与典型 I/II 型选型边界', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对比表 4-6-1 候选集与典型 I/II 型工程门槛及预滤波斜坡代价。' },
  'step-08': { title: '典型 I 型开环增益折衷实时探索（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比 KT=0.20/0.50/1.00/1.60 的相角裕度与超调量。' },
  'step-09': { title: '图 4-6-2 揭晓：AI 四道合规闸门与两项反例', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '核验非正则 PD 高频放大与 RHP 极点对消 PS 发散。' },
  'step-10': { title: '五要素提示模板与闸门处分标准', pageType: 'theory', tools: ['explain_concept'], purpose: '对齐结构化五要素输入模板与表 4-6-2 四道输出处分标准。' },
  'step-11': { title: 'GNU Octave 核心复算工作坊', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行独立复算脚本与终端指标核对。' },
  'step-12': { title: '随堂后测：新工况迁移与合规判断（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导完成典型 II 型 h 边界、非正则抑噪与禁消律判断；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-7 衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束四大支柱并衔接驱逐舰高保真验证与扰动边界闭环。' },
} as const;

function buildContext(stepId: string): AIContextConfig {
  const config = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true,
    courseId: UNIT_4_6_COURSE_META.courseId,
    courseTitle: UNIT_4_6_COURSE_META.courseTitle,
    pageType: config.pageType,
    stepId,
    topic: config.title,
    learningObjectives: [config.purpose, '回答仅回接本页已公开证据，不提前泄露未闭票测验答案。'],
    knowledgeType: 'X+C',
    tools: [...config.tools],
    quickQuestions: [
      { label: '本页核心', question: `本页“${config.title}”应关注哪些判据与适用条件？` },
      { label: '常见误区', question: '本页最容易忽视的约束边界或合规风险有哪些？' },
    ],
    systemPromptExtension: `${config.purpose} 回答仅使用当前页面公开证据；测验与投票页严格防剧透。`,
  };
}

export const UNIT_4_6_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((stepId) => [stepId, buildContext(stepId)]),
);

export function getUnit46StepAIContextLocal(stepId: string) {
  return UNIT_4_6_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit46StepQuickQuestionsLocal(stepId: string) {
  return UNIT_4_6_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit46StepAIContext(stepId: string) {
  return getUnit46StepAIContextLocal(stepId);
}

export function getUnit46StepQuickQuestions(stepId: string) {
  return getUnit46StepQuickQuestionsLocal(stepId);
}
