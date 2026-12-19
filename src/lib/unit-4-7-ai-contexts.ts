import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_7_COURSE_META = {
  courseId: 'unit-4-7-destroyer-hifi-design-closure-v1',
  courseTitle: '4-7：一体化实践：邮轮航向与 Car Lab 平衡内环无工具手写初设与考核 5',
  courseDescription:
    '考核 5 一体化综合实践：完成大型邮轮航向与 Car Lab 平衡内环无工具手写初设、超星提交锁定与教师步进放行及 CO3/CO4 独立评价。',
  keyConcepts: ['考核5', '双平台锁定', '邮轮航向校正方向', 'Car Lab平衡内环', 'CO3与CO4', '反例核验'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '考核 5 双阶段闭环：无工具手写初设与解锁协同', pageType: 'theory', tools: ['explain_concept'], purpose: '说明无工具手写初设、超星拍照锁定与教师步进放行三段流程。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四阶段路径与 CO3/CO4 双维度独立计分目标。' },
  'step-03': { title: '随堂前测：考前规则与概念自检（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '自检提交解锁规则、动力学差异与开闭环极点概念；闭票前防剧透。' },
  'step-04': { title: '图 4-7-1 揭晓：时钟闸门、三对象模型与空白拆解卡', pageType: 'theory', tools: ['explain_concept'], purpose: '对齐双平台时钟规则、三对象固有特征与锁前空白拆解卡；锁前零剧透。' },
  'step-05': { title: '阶段一独立手写初设：分支 A 与 B 锁前题设对照', pageType: 'theory', tools: ['explain_concept'], purpose: '对照双对象锁前题设与硬约束，完成 8 min 纸笔初设与超星拍照锁定；锁前零剧透。' },
  'step-06': { title: '课堂快投：邮轮固定交越频率下的校正方向评估', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导结合固定交越频率约束独立评估校正方向；闭票前防剧透。' },
  'step-07': { title: '解锁后三条核心手算结构式装配与自核对账', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '教师放行后逐拍讲解邮轮纯比例验算、可行超前与 Car Lab 极点配置公式并对照手写稿。' },
  'step-08': { title: '邮轮纯比例增益折衷实时探索（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导验证拉高比例增益无法同时满足 ωc=0.50 与 γ≥50°。' },
  'step-09': { title: '图 4-7-2 揭晓：手算基准与 AI 协同微调对照', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对比手算基准与 AI 微调候选 (14, 5.8) 的待复核风险。' },
  'step-10': { title: 'CO3 与 CO4 双维度独立计分对照', pageType: 'theory', tools: ['explain_concept'], purpose: '对齐表 4-7-2 的双维度计分标准与四项留痕核查。' },
  'step-11': { title: 'GNU Octave 独立复算工作坊', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行核心复算脚本与双对象终端对账。' },
  'step-12': { title: '随堂后测：双对象核心边界复盘（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导独立完成三道双对象边界复盘题；闭票前严防剧透。' },
  'step-13': { title: '单元总结与 5-1 非线性边界衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束第四单元线性综合闭环并衔接 5-1 非线性边界。' },
} as const;

function buildContext(stepId: string): AIContextConfig {
  const config = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true,
    courseId: UNIT_4_7_COURSE_META.courseId,
    courseTitle: UNIT_4_7_COURSE_META.courseTitle,
    pageType: config.pageType,
    stepId,
    topic: config.title,
    learningObjectives: [config.purpose, '回答仅回接本页已公开证据，不提前泄露未闭票测验答案或解锁前解析。'],
    knowledgeType: 'X+C',
    tools: [...config.tools],
    quickQuestions: [
      { label: '本页核心', question: `本页“${config.title}”应关注哪些约束与核验要点？` },
      { label: '常见误区', question: '本页最容易混淆的概念边界或评分红线有哪些？' },
    ],
    systemPromptExtension: `${config.purpose} 回答仅使用当前页面公开证据；测验与投票页严格防剧透。`,
  };
}

export const UNIT_4_7_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((stepId) => [stepId, buildContext(stepId)]),
);

export function getUnit47StepAIContextLocal(stepId: string) {
  return UNIT_4_7_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit47StepQuickQuestionsLocal(stepId: string) {
  return UNIT_4_7_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit47StepAIContext(stepId: string) {
  return getUnit47StepAIContextLocal(stepId);
}

export function getUnit47StepQuickQuestions(stepId: string) {
  return getUnit47StepQuickQuestionsLocal(stepId);
}
