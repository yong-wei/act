import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_9_COURSE_META = {
  courseId: 'unit-4-9-multiobjective-optimization-and-safety-v1',
  courseTitle: '4-9：一体化实践：约束多目标寻优、AI 交叉验证与工程安全裁决（考核 6）',
  courseDescription:
    '围绕大型邮轮与驱逐舰设计闭环，在固定超前结构下建立五项工程硬约束与解析初始变化率双口径验收，完成 Pareto 前沿权衡、AI 三步反例排雷与考核 6 安全裁决签署。',
  keyConcepts: ['多目标权衡', '工程硬约束', '初始变化率口径', '高频灵敏度核验', '联合摄动排查', '安全裁决签署'],
} as const;

const STEP_CONFIG = {
  'step-01': { title: '第四单元终局收官与考核 6 导入', pageType: 'theory', tools: ['explain_concept'], purpose: '交代第四单元六步动作链与考核 6 双维评分结构；闭票前不透露代表方案或反例结果。' },
  'step-02': { title: '学习目标与课堂路线图', pageType: 'theory', tools: ['explain_concept'], purpose: '明确四阶段收官路线与四项学习目标；闭票前保持中性表述。' },
  'step-03': { title: '随堂前测：多目标寻优与灵敏度自检（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '自检非支配解含义、光滑参考目的与灵敏度峰值概念；闭票前严防剧透。' },
  'step-04': { title: '固定结构锚点、解析初始舵速与五项硬约束装配', pageType: 'theory', tools: ['explain_concept'], purpose: '逐拍装配固定结构网格、解析初始变化率与五项工程硬约束；不提前泄露快投反例。' },
  'step-05': { title: '图 4-9-1 揭晓：可行域、88 组 Pareto 前沿与漂移舵速', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '精读图 4-9-1 辨析硬约束主导边界、非支配前沿与吃水漂移舵速。' },
  'step-06': { title: '课堂快投：离散差分与解析初值边界判定', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导评估离散差分与解析初值边界判定原则；闭票前严防剧透。' },
  'step-07': { title: '表 4-9-1 双栏对账：Pareto 前沿解 vs 越界淘汰解', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '对照表 4-9-1 权衡 S1/S2/S3 取舍与越界淘汰证据。' },
  'step-08': { title: 'S2 标称回路增益扫频实验（4 拍）', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '引导在 S2 标称对消回路上实测增益倍乘突破 48° 裕度红线。' },
  'step-09': { title: '图 4-9-2 揭晓：AI 候选“三步反例排雷”', pageType: 'theory', tools: ['explain_concept', 'provide_guidance'], purpose: '精读图 4-9-2 逐项执行 AI 反例 A/B 三步排雷复核。' },
  'step-10': { title: '表 4-9-2 考核 6 安全裁决签署单对照', pageType: 'theory', tools: ['explain_concept'], purpose: '固化考核 6 安全裁决签署单与线性适用边界声明。' },
  'step-11': { title: 'GNU Octave 代表方案与 AI 反例复算工作坊', pageType: 'practice', tools: ['explain_concept', 'provide_guidance'], purpose: '讲解 10 行 Octave 脚本实跑与终端对账。' },
  'step-12': { title: '随堂后测：硬约束寻优与反例排雷复盘（3 题）', pageType: 'quiz', tools: ['provide_guidance'], purpose: '引导独立完成三道中性复盘单选题；闭票前严防剧透。' },
  'step-13': { title: '第四单元收官与 5-1 非线性边界衔接', pageType: 'theory', tools: ['explain_concept'], purpose: '收束第四单元考核 6 闭环并衔接第五单元 5-1 非线性边界。' },
} as const;

function buildContext(stepId: string): AIContextConfig {
  const c = STEP_CONFIG[stepId as keyof typeof STEP_CONFIG];
  return {
    enabled: true, courseId: UNIT_4_9_COURSE_META.courseId, courseTitle: UNIT_4_9_COURSE_META.courseTitle,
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

export const UNIT_4_9_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  Object.keys(STEP_CONFIG).map((id) => [id, buildContext(id)]),
);

export function getUnit49StepAIContext(stepId: string) {
  return UNIT_4_9_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit49StepQuickQuestions(stepId: string) {
  return UNIT_4_9_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}
