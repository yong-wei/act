import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_2_2_COURSE_META = {
  courseId: 'unit-2-2-time-domain-response-v1',
  courseTitle: '2-2：典型动态环节、方框图等效与信号流图补充',
  courseDescription:
    '围绕六类典型动态环节与 Padé 近似、结构图搬移信号守恒及双作用四类传函共享特征式、梅森增益公式补充与海事机电多回路工具箱安全验证开展教学。',
  keyConcepts: [
    '六类典型动态环节',
    '时间常数T',
    'Padé有理近似',
    '比较点与引出点搬移',
    '双作用四类传递函数',
    '梅森增益公式',
    '野本与双闭环模型',
  ],
} as const;

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  learningObjectives: string[],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
  tools: AIContextConfig['tools'] = ['explain_concept', 'provide_guidance'],
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_2_2_COURSE_META.courseId,
    courseTitle: UNIT_2_2_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'C',
    tools,
    quickQuestions,
    systemPromptExtension,
  };
}

export const UNIT_2_2_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '从单器件方程到多回路系统积木',
    'theory',
    ['理解部件传函升级为系统结构图的思路', '分清结构图主线与梅森公式补充角色'],
    [
      { label: '积木抽象', question: '为什么要先把五花八门的工业设备归并成几类典型环节？' },
      { label: '双工具配合', question: '工程中什么时候直接化简结构图，什么时候补用梅森公式？' },
    ],
    '仅做导引定位，不提前剧透详细搬移规则或后续 2-3 时域性能指标。',
  ),
  'step-02': context(
    'step-02',
    '本讲学习目标：典型积木、结构搬移与多回路核验',
    'theory',
    ['明确本讲四大核心能力目标与 2-3 边界'],
    [{ label: '学习边界', question: '这节课的二阶振荡环节和下一讲的时域指标分析是如何分工的？' }],
    '聚焦学习目标澄清。',
  ),
  'step-03': context(
    'step-03',
    '前测直觉诊断：级联乘法条件与约简红线',
    'quiz',
    ['检验 2-1 传函级联接口条件与对消红线认知'],
    [
      { label: '级联条件', question: '两个物理部件前后串联时，通常需要核查哪类前提才能直接把各自传函相乘？' },
      { label: '约简思考', question: '在把系统传递函数化简为最简分数之前，工程上应当先核查哪些潜在风险？' },
    ],
    '严格仅基于 2-1 已学概念作中性启发，绝不提前出现本讲新名词，也不暗示任何选项字母或答案。',
  ),
  'step-04': context(
    'step-04',
    '六类典型动态环节与 Padé 近似',
    'theory',
    ['辨识六类典型环节标准型与零极点', '理解一阶 Padé 反向初跳假象原因'],
    [
      { label: '纯微分风险', question: '为什么物理控制器里纯微分环节通常要串一个小惯性滤波极点？' },
      { label: 'Padé 初跳', question: '一阶 Padé 近似在 t=0+ 为什么会向下跳到 -1，真实延迟装置会这样吗？' },
    ],
    '紧扣物理可实现性与右半平面零点直通分量解释。',
  ),
  'step-05': context(
    'step-05',
    '一阶惯性交互台：时间常数 T 与 63.2% 锚点',
    'workspace',
    ['关联负实极点 -1/T 与 63.2%、3T（±5%）及 4T（±2%）锚点对照关系'],
    [
      { label: '时间尺度', question: 'K 不变只把 T 从 0.5s 调到 3.0s，最终稳态高度和上升速度各怎么变？' },
      { label: '锚点含义', question: '为什么不同时间常数的曲线总在 t=T 时刻走完 63.2%？' },
    ],
    '引导学生在实验台对比三档参数，不提前展开二阶 ζ 分区计算。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：典型环节极点与 Padé 近似特性',
    'quiz',
    ['核对一阶 Padé 近似分母极点与分子零点分布'],
    [{ label: '自检方向', question: '判断有理近似稳定性时，应当看分子根还是分母根的正负号？' }],
    '仅作一般检查方法提示，严禁透露任何具体数值答案或选项字母。',
  ),
  'step-07': context(
    'step-07',
    '结构图等效变换主线与双作用四类闭环传函',
    'theory',
    ['掌握信号守恒搬移及严禁互换红线', '认识 R(s) 与 N(s) 四传函共享特征式'],
    [
      { label: '禁止互换', question: '为什么比较点和引出点不能像同类点那样直接互换位置？' },
      { label: '扰动通路', question: '令 R(s)=0 求扰动 N(s) 到输出时，前向通路与反馈通路分别包含哪些框？' },
    ],
    '核心围绕信号守恒与未约简前共有同一闭环特征式 D(s) 进行解释。',
  ),
  'step-08': context(
    'step-08',
    '随堂快检 2：比较点与引出点搬移改错',
    'quiz',
    ['依据节点信号代数式恒等独立判别搬移正确性'],
    [{ label: '验算方法', question: '设移动前干线信号为 X，怎样验证某条搬移方案保持了所有下游信号不变？' }],
    '只引导列写移动前后各分支表达式自查，严禁给出任何选项或乘除答案。',
  ),
  'step-09': context(
    'step-09',
    '信号流图转换与梅森增益公式',
    'theory',
    ['准确转换流图节点与运用梅森公式交叉验证'],
    [
      { label: '虚支路', question: '结构图里比较点紧挨着引出点时，为什么建议添一条增益为 1 的支路？' },
      { label: '余因子计算', question: '求 Δ_k 时究竟是删掉不接触回路还是删掉与当前通路接触的回路？' },
    ],
    '强调前向通路与回路公共节点的精确交集检查。',
  ),
  'step-10': context(
    'step-10',
    '海事与机电多回路建模及内外环分工',
    'theory',
    ['分辨野本模型与牵引/稳定平台双闭环职能分工'],
    [
      { label: '野本积分', question: '船舶航向野本模型里为什么分母自带一个 s=0 积分极点？' },
      { label: '内外环区别', question: '电力牵引的电流内环和稳定平台的角速度内环各自最先阻挡什么扰动？' },
    ],
    '突出内环快抑扰、外环慢跟准与“先内后外”逐层化简心法。',
  ),
  'step-11': context(
    'step-11',
    '控制系统工具箱互转与 minreal 安全红线',
    'practice',
    ['掌握 tf/zpkdata/ss 互转及 minreal 前必查 pole'],
    [
      { label: '工具箱红线', question: '为什么调用 minreal 约简之前一定要先运行 pole(sys_fb) 并对比时域曲线？' },
      { label: '正反馈参数', question: '在控制工具箱里连接正反馈回路时 feedback 函数需要增加什么参数？' },
    ],
    '呼应 2-1 不稳定对消警示，强调工具箱自动化简不能取代物理极点核查。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收',
    'quiz',
    ['综合验收四传函、梅森旁路余因子与多回路安全规范'],
    [{ label: '审题提示', question: '用梅森增益公式汇总各条前向通路时，特征式 Δ 和通路余因子 Δ_k 分别按什么通用步骤检验？' }],
    '后测期间仅作通用推演提示，严禁泄露任何题目答案或选项内容。',
  ),
  'step-13': context(
    'step-13',
    '本讲知识总结与 2-3 预告',
    'summary',
    ['收束积木、搬移、梅森与多回路核验全链'],
    [{ label: '下讲展望', question: '拿到化简好的标准一阶或二阶闭环传函后，下一讲要解决什么核心问题？' }],
    '平稳过渡到 2-3 时域响应指标分析。',
  ),
};

export function getUnit22StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_2_2_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit22StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_2_2_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_2_2StepAIContext = getUnit22StepAIContext;
export const getUNIT_2_2StepQuickQuestions = getUnit22StepQuickQuestions;
