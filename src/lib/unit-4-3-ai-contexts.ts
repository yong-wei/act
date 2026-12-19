import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_3_COURSE_META = {
  courseId: 'unit-4-3-initial-scheme-practice-first-validation-v1',
  courseTitle: '4-3：控制架构选型：前馈复合控制、模型失配边界与局部反馈去敏',
  courseDescription:
    '围绕按扰动/按输入前馈复合控制、模型失配恶化阈值（g>2；首周期 60°<θ<300°）及积分外置硬/软局部反馈去敏，建立三层控制架构选型口径。',
  keyConcepts: ['按扰动前馈', '按输入顺馈', '低通滚降', '模型失配边界', '局部硬软反馈', '三层选型卡'],
} as const;

type Unit43AiSource = {
  stepId: string;
  topic: string;
  pageType: AIContextConfig['pageType'];
  objectives: string[];
  tools: AIContextConfig['tools'];
  quickQuestions: Array<{ label: string; question: string }>;
  systemPrompt: string;
};

function context(source: Unit43AiSource): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_4_3_COURSE_META.courseId,
    courseTitle: UNIT_4_3_COURSE_META.courseTitle,
    pageType: source.pageType,
    stepId: source.stepId,
    topic: source.topic,
    learningObjectives: source.objectives,
    knowledgeType: 'C',
    tools: source.tools,
    quickQuestions: source.quickQuestions,
    systemPromptExtension: source.systemPrompt,
  };
}

const STEP_AI_SOURCE: Unit43AiSource[] = [
  {
    stepId: 'step-01',
    topic: '架构破局入口：单回路天花板之后怎么办？',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['区分单回路调参局限与架构级破局', '把握本讲三段主线'],
    quickQuestions: [
      { label: '为何要换结构', question: '为什么只拉高单回路增益难以同时满足精度、裕度和去敏？' },
    ],
    systemPrompt: '只围绕导入主线引导思考，不提前剧透后续投票答案。',
  },
  {
    stepId: 'step-02',
    topic: '学习目标与四阶段路线',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['明确四项递进学习目标与 4-4 边界'],
    quickQuestions: [
      { label: '与 4-4 衔接', question: '4-3 完成架构选型后，4-4 还要解决什么问题？' },
    ],
    systemPrompt: '只解释学习目标与课次衔接边界。',
  },
  {
    stepId: 'step-03',
    topic: '先修基线测试（3 题）',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['复核前馈协同、积分位置效应与局部反馈概念'],
    quickQuestions: [
      { label: '积分位置', question: '判断扰动稳态误差时应关注积分环节位于扰动的哪一侧？' },
    ],
    systemPrompt: '作答期严禁剧透答案，仅提示回看先修定义。',
  },
  {
    stepId: 'step-04',
    topic: '按扰动补偿与三条核心公式预览',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['掌握 Gn=-1/G1 与低通滚降实现', '理解前馈自身稳定性红线'],
    quickQuestions: [
      { label: '为何禁用高通', question: '为什么不能用高通滤波来近似理想前馈逆模型？' },
    ],
    systemPrompt: '仅解释三条结构公式及滤波红线，严禁剧透第 6 幕投票答案。',
  },
  {
    stepId: 'step-05',
    topic: '图 4-3-1 精读：前馈拓扑、斜坡消差与失配',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['读懂双前馈注入点、等效 II 型消差与失配阈值'],
    quickQuestions: [
      { label: '等效升型', question: '可实现速度前馈在不改主闭环极点下如何消除斜坡静差？' },
    ],
    systemPrompt: '围绕图 4-3-1 讲解，不提前剧透第 6 幕与局部反馈结果。',
  },
  {
    stepId: 'step-06',
    topic: '随堂预测：硬反馈误包积分环节会怎样？',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['自主分析分母多项式常数项对原点极点的影响'],
    quickQuestions: [
      { label: '分析提示', question: '判断等效传函是否降型时应重点检查分母中的哪一项？' },
    ],
    systemPrompt: '投票期间严禁透露降型答案或具体数值。',
  },
  {
    stepId: 'step-07',
    topic: '双栏对比：增益失配 vs 寄生滞后失配边界',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['定量分辨欠补偿、反向过补偿与误差恶化阈值'],
    quickQuestions: [
      { label: 'g=1.3 算恶化吗', question: '增益上浮到 1.3 倍时，前馈误差比无前馈更大吗？' },
    ],
    systemPrompt: '清晰区分反向过补偿与恶化阈值，不提前剧透第 9 幕局部反馈答案。',
  },
  {
    stepId: 'step-08',
    topic: 'I 型单回路增益折衷实时探索（4 拍）',
    pageType: 'practice',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['对比不同增益 k 下的相角裕度、超调与斜坡静差'],
    quickQuestions: [
      { label: '为何裕度骤降', question: '把单回路增益从 0.5 拉到 2.25 时为什么相角裕度和超调同时变差？' },
    ],
    systemPrompt: '引导学生在 Bode/Step 图中对比单回路增益折衷困境。',
  },
  {
    stepId: 'step-09',
    topic: '图 4-3-2 揭晓：硬/软局部反馈去敏',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['比较硬比例与软测速反馈的静态增益、阻尼与灵敏度频段'],
    quickQuestions: [
      { label: '硬软分工', question: '为什么硬反馈能把直流灵敏度压到 0.111，却让斜坡静差恶化到 18？' },
    ],
    systemPrompt: '结合表 4-3-2 解释硬比例与软测速的工程分工与谐振峰放大现象。',
  },
  {
    stepId: 'step-10',
    topic: '三层选型收束卡与投票揭晓',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['掌握控制结构×控制器形式×整定方向与副作用声明'],
    quickQuestions: [
      { label: '副作用声明', question: '填写第三层选型卡时必须交代哪些副作用与失配风险？' },
    ],
    systemPrompt: '收束积分外置结论与表 4-3-3 三层选型卡。',
  },
  {
    stepId: 'step-11',
    topic: '软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本',
    pageType: 'practice',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['读懂扰动、斜坡与局部反馈核验语法'],
    quickQuestions: [
      { label: 'minreal 作用', question: '脚本中为什么要在传函相乘和反馈后调用 minreal？' },
    ],
    systemPrompt: '仅解释 MATLAB/GNU Octave 双兼容脚本与实测数值含义。',
  },
  {
    stepId: 'step-12',
    topic: '随堂后测：新工况独立迁移验收（3 题）',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['独立完成新工况低通滚降、失配阈值与局部反馈参数计算'],
    quickQuestions: [
      { label: '阻尼换算', question: '二阶分母 s²+(2+0.5Km)s+4 的阻尼比应怎样代入计算？' },
    ],
    systemPrompt: '后测锁定期间严禁透露答案或数值结果，仅提供公式方向提示。',
  },
  {
    stepId: 'step-13',
    topic: '总结回顾：四象限全景图与 4-4 衔接',
    pageType: 'theory',
    tools: ['summarize_takeaways', 'explain_concept'],
    objectives: ['整合四象限架构选型规律并衔接 4-4'],
    quickQuestions: [
      { label: '核心总结', question: '请用三句话总结本讲前馈复合控制与局部反馈去敏的核心原则。' },
    ],
    systemPrompt: '简洁收束四象限知识并提示完成讲义末尾课后随堂核对题。',
  },
];

export const UNIT_4_3_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  STEP_AI_SOURCE.map((source) => [source.stepId, context(source)]),
);

export function getUnit43StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_4_3_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit43StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_4_3_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_4_3StepAIContext = getUnit43StepAIContext;
export const getUNIT_4_3StepQuickQuestions = getUnit43StepQuickQuestions;
