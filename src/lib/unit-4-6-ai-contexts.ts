import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_6_COURSE_META = {
  courseId: 'unit-4-6-fixed-structure-boundary-structural-encoding-v1',
  courseTitle: '4-6：前沿工程设计范式：多目标约束权衡、多工况热启动寻优与 AI 合规复核',
  courseDescription:
    '掌握硬约束多目标 Pareto 前沿、代表性多工况参数漂移硬约束筛选、多工况可行热启动数值寻优与 AI 辅助设计五要素提示及四道工程合规复核闸门。',
  keyConcepts: ['Pareto前沿', '多工况鲁棒筛选', '硬约束可行域', '可行热启动', 'SLSQP寻优', 'AI合规复核', 'RHP禁消律'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '两难权衡与合规防线：为什么误差小仍可能失格？', pageType: 'theory', tools: ['explain_concept'], purpose: '从误差最小化、载荷漂移越界与 AI 伪稳定风险切入，引出约束筛选与合规复核主线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四项学习目标与两大工程纪律。' },
  'step-03': { title: '随堂前测：前置直觉诊断（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '摸底光滑参考变化率、多工况延拓与内部稳定直觉；闭票前防剧透。' },
  'step-04': { title: '约束综合与优化热启动三条核心式', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解光滑参考变化率、多工况可行集合与归一化代价。' },
  'step-05': { title: '图 4-6-1 揭晓：名义/多工况 Pareto 前沿与热启动', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对照 E_viol 淘汰、P4 在 S+ 越界出局与 P2 热启动收敛至 P_rob。' },
  'step-06': { title: '课堂快投：为何名义最优 P4 在多工况筛选中出局？', pageType: 'quiz', tools: ['provide_guidance'], purpose: '结合多工况硬约束与有限抽检边界评估候选解；闭票前防剧透。' },
  'step-07': { title: '表 4-6-1 多工况核验与非凸热启动对比', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对比表 4-6-1 名义/多工况分列核验与三类寻优出发点。' },
  'step-08': { title: '三阶标杆对象增益折衷与硬约束边界探索（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比三阶标杆 k=0.5/1.0/1.5/2.5 的相角裕度、Ms 与超调越界规律。' },
  'step-09': { title: '图 4-6-2 揭晓：AI 四道合规闸门与两项反例', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '核验非正则 PD 高频放大与 RHP 极点对消 PS 发散。' },
  'step-10': { title: '五要素提示模板与闸门四项留痕核验', pageType: 'theory', tools: ['explain_concept'], purpose: '对齐结构化五要素输入模板与表 4-6-2 四道输出留痕（含采样周期条件通过）。' },
  'step-11': { title: 'GNU Octave 核心复算工作坊', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行独立复算脚本与终端指标核对。' },
  'step-12': { title: '随堂后测：多工况筛选与 AI 合规判断（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导完成变化率核验、多工况可行域收缩与禁消律判断；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-7 衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束四大支柱并衔接 4-7 先独立初设留痕再调用 AI 及 4-8/4-9 闭环。' },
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
