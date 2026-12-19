import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_4_COURSE_META = {
  courseId: 'unit-4-4-fixed-structure-optimization-modeling-v1',
  courseTitle: '4-4：经典控制器设计与整定：串联网络、根轨迹配置、实用 PID 与选型矩阵',
  courseDescription:
    '掌握超前/滞后/滞后-超前串联网络机理、角亏平分线法与近原点偶极子、不完全微分/微分先行与四大整定法、Bode 综合与陷波失配边界及选型决策矩阵。',
  keyConcepts: ['超前校正', '滞后校正', '滞后-超前', '角亏平分线', '滞后偶极子', '微分先行', 'Z-N 整定', '陷波器', '选型决策矩阵'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '经典控制器破局：没有完美逆模型怎么设计？', pageType: 'theory', tools: ['explain_concept'], purpose: '承接 4-3 架构选型，建立串联校正与实用 PID 的四段学习主线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四条学习目标与三项完整手算示范分工。' },
  'step-03': { title: '随堂前测：直觉基线诊断（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '诊断无源超前补偿、滞后降频机理与理想微分隐患；闭票前仅给中性提示。' },
  'step-04': { title: '三大经典串联校正网络频段机理', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解超前、滞后与滞后-超前标准化传函、转折排序与噪声/拖尾代价。' },
  'step-05': { title: '图 4-4-1 揭晓：根轨迹配置与实用 PID 结构', pageType: 'theory', tools: ['explain_concept'], purpose: '讲解角亏平分线法、近原点滞后偶极子、PI/PD/PID 协同与微分先行防护。' },
  'step-06': { title: '课堂快投：偶极子提精 vs 纯拉高 10 倍增益', pageType: 'quiz', tools: ['hint_only'], purpose: '辨析近原点偶极子与纯放大增益对阻尼比的影响；闭票前不揭示答案。' },
  'step-07': { title: '实用 PID 四大经典整定方法对照', pageType: 'theory', tools: ['explain_concept'], purpose: '对照 Z-N1/Z-N2 经验初值与频域解析/根轨迹 PID 设计条件。' },
  'step-08': { title: '纯比例增益推高至目标穿越点的裕度崩塌（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比 k=0.35/0.55/1.00/1.80 下截止频率、相角裕度与超调量。' },
  'step-09': { title: '图 4-4-2 揭晓：Bode 串联校正与陷波失配边界', pageType: 'theory', tools: ['explain_concept'], purpose: '核验超前 ωm 对齐、滞后避相、胡寿松例 6-6 及固定陷波漂移失稳界。' },
  'step-10': { title: '经典控制器选型决策矩阵（表 4-4-3）', pageType: 'theory', tools: ['explain_concept'], purpose: '按五项工程约束在四类场景间选型并诚实声明副作用代价。' },
  'step-11': { title: 'GNU Octave 独立复算工作坊（10 行脚本）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行独立复算脚本与 terminal 指标对账。' },
  'step-12': { title: '随堂后测：新工况独立迁移验收（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '引导独立完成超前角、不完全微分初值与滞后残余相移新工况计算；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-5 硬约束参数优化衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束四大核心支柱并衔接 4-5 显式硬约束参数优化。' },
} as const;

function context(stepId: string): AIContextConfig {
  const config = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true,
    courseId: UNIT_4_4_COURSE_META.courseId,
    courseTitle: UNIT_4_4_COURSE_META.courseTitle,
    pageType: config.pageType,
    stepId,
    topic: config.title,
    learningObjectives: [config.purpose, '回答仅回接本页已公开证据，不提前泄露未闭票测验答案。'],
    knowledgeType: 'X+C',
    tools: [...config.tools],
    quickQuestions: [
      { label: '本页核心', question: `本页“${config.title}”的核心作用与物理代价是什么？` },
      { label: '常见误区', question: '本页最容易混淆的公式或概念边界有哪些？' },
    ],
    systemPromptExtension: `${config.purpose} 回答仅使用当前页面公开证据；测验与投票页严格防剧透。`,
  };
}

export const UNIT_4_4_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((stepId) => [stepId, context(stepId)]),
);

export function getUnit44StepAIContextLocal(stepId: string) {
  return UNIT_4_4_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit44StepQuickQuestionsLocal(stepId: string) {
  return UNIT_4_4_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export function getUnit44StepAIContext(stepId: string) {
  return getUnit44StepAIContextLocal(stepId);
}

export function getUnit44StepQuickQuestions(stepId: string) {
  return getUnit44StepQuickQuestionsLocal(stepId);
}
