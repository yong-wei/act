import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_8_COURSE_META = {
  courseId: 'unit-4-8-car-lab-residual-and-ai-diagnosis-v1',
  courseTitle: '4-8：一体化实践：Car Lab 虚实偏差归因与 AI 协同诊断实战',
  courseDescription:
    '基于 Car Lab 80 帧实测蓝牙遥测与教学线性剥离模型，串联船舶吃水漂移与舵机寄生惯性，开展虚实残差归因、延时容限量化与 AI 反例诊断。',
  keyConcepts: ['三层证据来源', '偏置统计口径', '滞后影响评估', '参数漂移', '寄生惯性', '诊断排查次序'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '从理想标称曲线到实测抖动：虚实偏差归因导入', pageType: 'theory', tools: ['explain_concept'], purpose: '划清实测 80 帧遥测、教学线性模型与船舶域迁移三类证据来源，提出诊断问题；闭票前不泄露结论。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四阶段诊断路线与学习目标；闭票前不泄露定量结论。' },
  'step-03': { title: '随堂前测：残差口径与延时概念自检（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '自检偏置残差口径、纯延时相移与增益跌落静差概念；闭票前防剧透。' },
  'step-04': { title: '延时容限、有效裕度与静差放大三条核心公式', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍装配有效裕度、延时容限与恒载静差放大公式。' },
  'step-05': { title: '图 4-8-1 揭晓：实车遥测残差与三因素剥离', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '精读图 4-8-1 辨析采样偏置、滤波延时与船舶失配来源。' },
  'step-06': { title: '课堂快投：强滞后工况下调大 PD 增益的风险评估', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导评估强滞后下调大 PD 增益的风险；闭票前防剧透。' },
  'step-07': { title: '表 4-8-1 双栏对账：Car Lab 剥离与船舶失配', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对照表 4-8-1 汇总 Car Lab 与船舶对象退化幅度。' },
  'step-08': { title: '含舵机寄生滞后驱逐舰增益扫频实验（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导在驱逐舰含舵机滞后回路上验证加增益吞噬裕度规律。' },
  'step-09': { title: '图 4-8-2 揭晓：AI 激进方案反例与 85 ms 失稳', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '剖析图 4-8-2 中 AI 激进方案容限坍塌与 85 ms 失稳根因。' },
  'step-10': { title: '安全基线 vs AI 激进方案与工程三步铁律', pageType: 'theory', tools: ['explain_concept'], purpose: '固化总延时 → 延时容限 → 寄生极点/漂移三步诊断铁律。' },
  'step-11': { title: 'GNU Octave 延时容限与失配复算工作坊', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行 Octave 脚本实跑与终端对账。' },
  'step-12': { title: '随堂后测：虚实归因与延时容限复盘（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导独立完成三道中性复盘题；闭票前严防剧透。' },
  'step-13': { title: '单元总结与 4-9 多目标硬约束衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束虚实偏差归因并衔接 4-9 多目标硬约束寻优。' },
} as const;

function buildContext(stepId: string): AIContextConfig {
  const c = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true, courseId: UNIT_4_8_COURSE_META.courseId, courseTitle: UNIT_4_8_COURSE_META.courseTitle,
    pageType: c.pageType, stepId, topic: c.title,
    learningObjectives: [c.purpose, '回答仅回接本页已公开证据，不提前泄露未闭票测验答案。'],
    knowledgeType: 'X+C', tools: [...c.tools],
    quickQuestions: [
      { label: '本页核心', question: `本页“${c.title}”应关注哪些口径与核验要点？` },
      { label: '常见误区', question: '本页最容易混淆的概念边界或诊断误区有哪些？' },
    ],
    systemPromptExtension: `${c.purpose} 回答仅使用当前页面公开证据；测验与投票页严格防剧透。`,
  };
}

export const UNIT_4_8_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((id) => [id, buildContext(id)]),
);

export function getUnit48StepAIContext(stepId: string) {
  return UNIT_4_8_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit48StepQuickQuestions(stepId: string) {
  return UNIT_4_8_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}
