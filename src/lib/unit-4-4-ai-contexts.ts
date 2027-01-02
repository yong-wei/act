import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_4_COURSE_META = {
  courseId: 'unit-4-4-fixed-structure-optimization-modeling-v1',
  courseTitle: '4-4：经典串联校正设计：校正网络机理、Bode 频域整形、期望特性与根轨迹配置',
  courseDescription:
    '掌握超前/滞后/滞后-超前串联网络机理、Bode 超前 ωm 对齐与滞后避相、期望对数特性（典型 I/II 型）、根轨迹角亏平分线法、近原点偶极子与陷波器抑振边界。',
  keyConcepts: ['超前校正', '滞后校正', '滞后-超前', 'Bode频域整形', '期望对数特性', '典型I与II型', '角亏平分线', '滞后偶极子', '陷波器'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '串联校正破局：没有精确逆模型怎么修补系统？', pageType: 'theory', tools: ['explain_concept'], purpose: '承接 4-3 架构选型，建立三大串联网络、Bode 整形、期望特性与根轨迹配置的四段主线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四条学习目标与唯一完整 Bode 超前手算示范分工。' },
  'step-03': { title: '随堂前测：频域与根轨迹直觉诊断（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '诊断无源超前增益补偿、滞后降频机理与根轨迹相角亏量；闭票前仅给中性提示。' },
  'step-04': { title: '三大经典串联校正网络频段机理', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解超前、滞后与滞后-超前标准化传函、ωm 抬升 +10lg a 与高频渐近 +20lg a 代价。' },
  'step-05': { title: '图 4-4-1 揭晓：三大网络、根轨迹与陷波器预览', pageType: 'theory', tools: ['explain_concept'], purpose: '三拍导览归一化 Bode、角亏平分线/近原点偶极子与陷波频率漂移。' },
  'step-06': { title: '课堂快投：滞后网络全频负相角为何反而能救裕度？', pageType: 'quiz', tools: ['hint_only'], purpose: '辨析高频衰减左移截止频率的救裕度机理；闭票前不揭示答案。' },
  'step-07': { title: 'Bode 图串联校正主线：超前手算与滞后/复合选型', pageType: 'theory', tools: ['explain_concept'], purpose: '对照 Bode 超前例 4-4-1 完整手算、滞后三步法与滞后-超前选型判据。' },
  'step-08': { title: '纯比例增益推高至目标穿越点的裕度崩塌（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比 k=0.35/0.55/1.00/1.80 下截止频率、相角裕度与超调量。' },
  'step-09': { title: '图 4-4-2 揭晓：期望对数特性（典型 I/II 型）与 Bode 综合', pageType: 'theory', tools: ['explain_concept'], purpose: '核验 Ld(ω)-L0(ω) 反向综合正则条件、典型 I/II 型稳态精度与超调折中及例 6-6。' },
  'step-10': { title: '根轨迹角亏平分线、近原点偶极子与陷波器边界', pageType: 'theory', tools: ['explain_concept'], purpose: '双栏对比复平面几何配置与固定陷波器模态频率漂移判稳边界。' },
  'step-11': { title: 'GNU Octave 独立复算工作坊（10 行脚本）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行核心复算脚本与终端指标对账。' },
  'step-12': { title: '随堂后测：新工况独立迁移验收（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '引导独立完成超前/滞后机理、典型 I/II 型稳态精度与偶极子/陷波边界判断；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-5 实用 PID 及工程失配衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束经典串联校正四大支柱，自然衔接 4-5 实用 PID、经典整定与工程失配边界。' },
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
