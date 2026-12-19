import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_5_COURSE_META = {
  courseId: 'unit-4-5-constraint-aware-parameter-optimization-v1',
  courseTitle: '4-5：鲁棒控制基石与工程虚实校核：不确定性建模、卡里托诺夫定理、内模整定与 QFT 模板',
  courseDescription:
    '掌握乘性不确定性权函数包络、卡里托诺夫四顶点判据、IMC 单参数 λ 鲁棒 PID、小增益圆盘与 QFT 不确定模板及双实体虚实残差归因。',
  keyConcepts: ['乘性不确定性', '卡里托诺夫定理', '内模控制', '单参数λ整定', '小增益判据', 'QFT模板', '虚实残差'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '名义模型失灵：为什么桌面满分却上船/上车振荡？', pageType: 'theory', tools: ['explain_concept'], purpose: '从桌面名义模型与真船真车残差的落差引出鲁棒防线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四项学习目标与两大科学纪律。' },
  'step-03': { title: '随堂前测：直觉基线诊断（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '摸底不确定性包络、区间多项式与内模结构直觉；闭票前防剧透。' },
  'step-04': { title: '三条鲁棒基石方程逐行装配', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解乘性包络、卡里托诺夫四顶点与小增益判据前提。' },
  'step-05': { title: '图 4-5-1 揭晓：乘性包络与卡里托诺夫四顶点', pageType: 'theory', tools: ['explain_concept'], purpose: '核验 Wm 上确界 0.9091 与 K3 右半平面极点 +0.0372±j2.0560。' },
  'step-06': { title: '课堂快投：为什么仅查中心点会漏判失稳？', pageType: 'quiz', tools: ['hint_only'], purpose: '辨析区间多项式交错极端组合导致失稳；闭票前防剧透。' },
  'step-07': { title: '内模原理与单参数 λ 鲁棒 PID 整定', pageType: 'theory', tools: ['explain_concept'], purpose: '对照表 4-5-2 三组 λ 参数与输入负载扰动慢极点留存。' },
  'step-08': { title: 'QFT 标称对象增益折衷实时探索（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比 k=0.50/1.00/1.50/2.00 的相角裕度与超调量。' },
  'step-09': { title: '图 4-5-2 揭晓：小增益圆盘与 QFT 模板', pageType: 'theory', tools: ['explain_concept'], purpose: '核验圆盘避开临界点、离散漏判 ω=1.4839 与 CB+F 达标。' },
  'step-10': { title: '双实体（船舶/Car Lab）虚实残差归因', pageType: 'theory', tools: ['explain_concept'], purpose: '严格区分模型间验证偏差与真实蓝牙遥测虚实残差。' },
  'step-11': { title: 'GNU Octave 独立复算工作坊（10 行脚本）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行独立复算脚本与终端指标对账。' },
  'step-12': { title: '随堂后测：新工况独立迁移验收（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '引导独立完成新区间族、IMC λ 与前置预滤波器计算；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-6 结构编码衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束四大鲁棒支柱并衔接后续课程。' },
} as const;

function buildContext(stepId: string): AIContextConfig {
  const config = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true,
    courseId: UNIT_4_5_COURSE_META.courseId,
    courseTitle: UNIT_4_5_COURSE_META.courseTitle,
    pageType: config.pageType,
    stepId,
    topic: config.title,
    learningObjectives: [config.purpose, '回答仅回接本页已公开证据，不提前泄露未闭票测验答案。'],
    knowledgeType: 'X+C',
    tools: [...config.tools],
    quickQuestions: [
      { label: '本页核心', question: `本页“${config.title}”的核心判据与适用前提是什么？` },
      { label: '常见误区', question: '本页最容易忽视的定理前提或工程边界有哪些？' },
    ],
    systemPromptExtension: `${config.purpose} 回答仅使用当前页面公开证据；测验与投票页严格防剧透。`,
  };
}

export const UNIT_4_5_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((stepId) => [stepId, buildContext(stepId)]),
);

export function getUnit45StepAIContextLocal(stepId: string) {
  return UNIT_4_5_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit45StepQuickQuestionsLocal(stepId: string) {
  return UNIT_4_5_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit45StepAIContext(stepId: string) {
  return getUnit45StepAIContextLocal(stepId);
}

export function getUnit45StepQuickQuestions(stepId: string) {
  return getUnit45StepQuickQuestionsLocal(stepId);
}
