import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_1_COURSE_META = {
  courseId: 'unit-4-1-design-task-expression-v1',
  courseTitle: '4-1 工程设计任务与约束表达：积分准则、物理限幅与二自由度架构',
  courseDescription:
    '建立硬约束/软目标/观察指标契约，掌握 ISE/IAE/ITSE/ITAE 与阶跃/斜坡原型边界、双积分带宽平方封顶与二自由度前置预滤波/无差拍同口径裁决。',
  keyConcepts: ['任务分类契约', '误差积分准则', 'ITAE 标准原型', '带宽平方封顶', '二自由度预滤波', '连续无差拍'],
} as const;

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  learningObjectives: string[],
  tools: AIContextConfig['tools'],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
  antiSpoiler = false,
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_4_1_COURSE_META.courseId,
    courseTitle: UNIT_4_1_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'D',
    tools,
    quickQuestions,
    systemPromptExtension: antiSpoiler
      ? `[防剧透模式] ${systemPromptExtension} 严禁直接给出正确选项、具体答案数值或后续幕次揭晓结论。`
      : systemPromptExtension,
  };
}

export const UNIT_4_1_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '任务表达入口：从模糊需求到工程约束契约',
    'theory',
    ['明确硬约束/软目标/观察指标三分法', '引出温控标杆过程'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '为何先立契约', question: '为什么开始控制器设计前必须先拆分硬约束、软目标与观察指标？' }],
    '只介绍任务表达背景与两个追问，不提前泄露方案淘汰数值或测验答案。',
  ),
  'step-02': context(
    'step-02',
    '本次课程目标与四阶段路线图',
    'theory',
    ['梳理积分准则、物理限幅与预滤波路线及 4-2 接口'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '衔接 4-2', question: '本讲建立的约束契约怎样输入到下一讲期望开环回路整形？' }],
    '强调本讲只负责任务表达与同口径候选裁决，不提前展开参数寻优。',
  ),
  'step-03': context(
    'step-03',
    '先修前测：ITAE 原型与任务角色辨析',
    'quiz',
    ['区分阶跃与斜坡标准原型', '辨析硬约束与软目标分工'],
    ['provide_guidance'],
    [{ label: '原型差异提示', question: '阶跃无静差与斜坡无静差闭环原型在零点结构上有何区别？' }],
    '仅提供概念辨析提示，不给出答案字母。',
    true,
  ),
  'step-04': context(
    'step-04',
    '核心公式剧场：积分泛函、带宽平方约束与预滤波',
    'theory',
    ['区分四类积分泛函与双积分带宽平方封顶公式'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '为何用真有理', question: '为什么检验执行器峰值上限必须采用真有理控制器？' }],
    '讲解误差积分泛函、双积分标杆峰值平方公式与环外预滤波解耦关系。',
  ),
  'step-05': context(
    'step-05',
    '图 4-1-1 精读：积分倾向、三大拓扑与带宽封顶',
    'theory',
    ['读懂阻尼倾向、串联/局部负反馈/预滤波拓扑与平方率封顶'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '拓扑接法区别', question: '前置预滤波放在反馈环之外和放在环内有什么本质差异？' }],
    '解读图 4-1-1 三幅子图，不提前揭晓第 4 节温控双方案对决数值。',
  ),
  'step-06': context(
    'step-06',
    '随堂预测：二自由度前置预滤波对超调的影响',
    'quiz',
    ['预判环外对消左半闭环零点对超调与特征方程的作用'],
    ['provide_guidance'],
    [{ label: '环外乘积提示', question: '环外低通环节与反馈闭环串联时是否会改变反馈回路的特征多项式？' }],
    '仅提示环内环外关系，不提前泄露具体超调数值或选项。',
    true,
  ),
  'step-07': context(
    'step-07',
    '双栏对比：串联校正 vs 局部反馈校正',
    'theory',
    ['对比两类拓扑优劣与严格真预滤波峰值特征'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '峰值时刻区别', question: '加上严格真前置预滤波后控制量峰值为什么仍会随带宽增大？' }],
    '对照串联与局部负反馈适用条件及 Dorf Table 12.3 峰值陡增规律。',
  ),
  'step-08': context(
    'step-08',
    '二阶可行域实时探索（5 拍实测）',
    'workspace',
    ['对照轻阻尼、ITAE、无差拍与临界阻尼的时域落点'],
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
    [{ label: '阻尼越大越快吗', question: '为什么 ζ=0.91 的调节时间比临界阻尼 ζ=1.00 更短？' }],
    '指导学生观察 ζ 与 ωn 变化对超调量、调节时间及可行域判定的影响，并提醒复核硬件峰值。',
  ),
  'step-09': context(
    'step-09',
    '图 4-1-2 揭晓：二自由度预滤波与控制峰值',
    'theory',
    ['核对消零点超调剧降、反制动谷值与双指标权衡'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '误差带反转', question: '为什么 ITAE+预滤波在 ±5% 下很快，收紧到 ±2% 后反而变慢？' }],
    '解析图 4-1-2 三幅子图与全时程控制量峰值核查的重要性。',
  ),
  'step-10': context(
    'step-10',
    '连续无差拍系数表与双层反转裁决',
    'theory',
    ['理解表 4-1-3 双层反转与硬约束一票否决纪律'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '为何淘汰 ITAE', question: '为什么软目标 ITAE 略优的方案最终仍必须被硬约束淘汰？' }],
    '总结连续无差拍二至四阶原型与软目标服从硬约束的工程原则。',
  ),
  'step-11': context(
    'step-11',
    'MATLAB/GNU Octave 双兼容 10 行核心脚本',
    'practice',
    ['理解双通道仿真与硬软观察指标提取脚本'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '控制通道构造', question: '为什么 U(s) 的分子要乘上对象分母 (s+1)²？' }],
    '逐段解释 10 行双兼容脚本与实测指标输出。',
  ),
  'step-12': context(
    'step-12',
    '随堂后测：全新参数独立迁移验收（3 题）',
    'quiz',
    ['迁移计算限幅上界、识别斜坡原型并执行硬约束裁决'],
    ['provide_guidance'],
    [{ label: '平方根关系提示', question: '阶跃幅值变化时，应如何利用峰值公式反解允许的截止频率？' }],
    '仅提供公式与思路提示，不直接给出选项或数值答案。',
    true,
  ),
  'step-13': context(
    'step-13',
    '总结回顾：四象限全景图与 4-2 衔接',
    'summary',
    ['收束本讲核心结论并衔接 4-2 期望开环回路整形'],
    ['summarize_takeaways', 'explain_concept'],
    [{ label: '衔接 4-2', question: '完成 4-1 任务表达后，4-2 第一步要画哪条期望曲线？' }],
    '总结四象限要点并提示完成讲义末尾的课后随堂核对题。',
  ),
};

export function getUnit41StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_4_1_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit41StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_4_1_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_4_1StepAIContext = getUnit41StepAIContext;
export const getUNIT_4_1StepQuickQuestions = getUnit41StepQuickQuestions;
