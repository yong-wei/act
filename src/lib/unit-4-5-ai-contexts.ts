import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_5_COURSE_META = {
  courseId: 'unit-4-5-constraint-aware-parameter-optimization-v1',
  courseTitle: '4-5：实用 PID 控制、经典整定、工程失配边界与选型决策',
  courseDescription:
    '掌握 PI/PD/PID 零极点直觉与三道工业防护（不完全微分、微分先行、遇限停积前导）、Z-N 与频域/根轨迹经典整定、参数漂移与寄生滞后失配边界及五维经典控制器选型决策矩阵。',
  keyConcepts: ['PI/PD/PID规律', '不完全微分', '微分先行', '遇限停积前导', 'Z-N整定', '频域PID', '参数漂移与寄生滞后', '经典选型矩阵'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '理想公式碰壁：为何 PID 上真机抖动、换工况就振荡？', pageType: 'theory', tools: ['explain_concept'], purpose: '从理想 PID 上真机抖动与名义达标换工况失稳的落差引出实用防护与失配主线。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四项学习目标与两大工程复核纪律。' },
  'step-03': { title: '随堂前测：PID 防护与失配直觉诊断（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '摸底理想微分跳变、无模型经验整定与寄生延时侵蚀；闭票前防剧透。' },
  'step-04': { title: 'PID 零极点机理与三道工业防护核心式', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍讲解 PI/PD/PID 零极点、不完全微分、微分先行及寄生惯性/纯延时相角扣减。' },
  'step-05': { title: '图 4-5-1 揭晓：三道工程防护与经典 PID 整定对比', pageType: 'theory', tools: ['explain_concept'], purpose: '核验 N=10 滤波、微分先行压低初值、遇限停积前导与 Z-N/频域 PID 阶跃对比。' },
  'step-06': { title: '课堂快投：微分先行改接输出端为何不改变闭环极点？', pageType: 'quiz', tools: ['hint_only'], purpose: '辨析前向零点消除与闭环特征方程不变的物理机理；闭票前防剧透。' },
  'step-07': { title: '经典 PID 整定主线：经验热启动 vs 模型解析与滤波复核', pageType: 'theory', tools: ['explain_concept'], purpose: '对照 Z-N1 完整手算、Z-N2 适用边界、频域解析 PID 及 N=10 滤波后裕度落差。' },
  'step-08': { title: '积分惯性对象增益漂移与裕度退化实时探索（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导对比 k=0.50/1.00/1.50/2.00 下相角裕度压缩与超调攀升。' },
  'step-09': { title: '图 4-5-2 揭晓：工程失配三阶段退化与虚实残差边界', pageType: 'theory', tools: ['explain_concept'], purpose: '追踪同一滤波 PID 叠加 +30% 漂移、一阶寄生惯性与纯延时后的失稳演化及表 4-5-3 证据分级。' },
  'step-10': { title: '经典控制器五维选型决策矩阵（表 4-5-4）', pageType: 'theory', tools: ['explain_concept'], purpose: '汇合 4-4 串联网络与实用 PID 在五类场景完成首轮匹配并诚实声明代价。' },
  'step-11': { title: 'GNU Octave 独立复算工作坊（10 行脚本）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行独立复算脚本与终端指标对账。' },
  'step-12': { title: '随堂后测：实用 PID 与失配边界迁移验收（3 题）', pageType: 'quiz', tools: ['hint_only'], purpose: '引导独立完成滤波复核、微分先行特征根判断与纯延时相角扣减；闭票前防剧透。' },
  'step-13': { title: '单元总结与 4-6 多目标约束优化衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束实用 PID 与失配边界四大支柱，建设性引出 4-6 优化视角与 AI 合规复核。' },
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
