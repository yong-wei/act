import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_1_COURSE_META = {
  courseId: 'unit-3-1-pure-pole-stability-and-dynamics-v1',
  courseTitle: '3-1：有限阶劳斯—赫尔维茨稳定判据与参数稳定域',
  courseDescription:
    '围绕 LTI 系统渐近稳定充要条件与系数同号必要筛选、有限阶劳斯表建表与正数约简、两类特殊行（首列独零 ε→0⁺ 与全零行辅助方程 A(s)=0）、双参数 (K, T) 分段稳定域及虚轴左移 s=z-σ 相对稳定度储备开展教学。',
  keyConcepts: [
    'LTI 渐近稳定充要条件',
    '系数同号无缺项必要条件',
    '有限阶劳斯表正数约简',
    '首列独零 ε→0⁺ 极限法',
    '全零行辅助方程 A(s)=0',
    '双参数分段稳定域',
    '虚轴左移 s=z-σ 检验',
    '纯延迟有限阶边界',
  ],
} as const;

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  learningObjectives: string[],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
  tools: string[] = ['explain_concept', 'provide_guidance'],
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_3_1_COURSE_META.courseId,
    courseTitle: UNIT_3_1_COURSE_META.courseTitle,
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

export const UNIT_3_1_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：高阶方程求根困局与有限阶代数判稳',
    'theory',
    ['理解高阶含参特征方程无法手工求根时需用代数系数直接判定全极点左半分布'],
    [
      { label: '为何用劳斯判稳', question: '当高阶特征方程含有未知参数 K 和 T 时，劳斯表如何绕开直接求根来划定稳定范围？' },
      { label: '系数全正就够吗', question: '三阶及以上系统只要特征多项式每一项系数都大于零，为什么还可能出现右半平面极点？' },
    ],
    '围绕有限阶特征方程求根困境自然引出劳斯—赫尔维茨代数判稳主线，不提前剧透后面模块概念。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与 3-1 / 3-6 / 3-7 衔接边界',
    'theory',
    ['明确 3-1 四级学习阶梯，厘清与 3-6 纯延迟闭环判稳及 3-7 物理实验的职责分工'],
    [
      { label: '3-1 和 3-6 怎么分', question: '本讲的有限阶劳斯表和第 3-6 讲专门处理的含纯延迟闭环判稳，在适用对象上有什么严格区别？' },
    ],
    '重点强调 3-1 专注有限阶有理多项式稳定性与参数域，含纯延迟系统须交由第 3-6 讲。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒（P1 前测）',
    'quiz',
    ['回顾 2-1、2-3、2-4 特征根位置与自由运动响应关系以及因式展开代数基础'],
    [
      { label: '先修范围说明', question: '前测主要回顾第二单元关于极点实部与多项式因式乘积的哪些先修常识？' },
    ],
    '只针对 2-1、2-3、2-4 先修基础作中性引导与作答纪律提醒，严禁提示虚轴重根、多项式符号结论或任何选项字母。',
  ),
  'step-04': context(
    'step-04',
    'LTI 稳定充要条件、三阶口诀与劳斯递推式',
    'theory',
    ['掌握所有极点 Re(pᵢ)<0 充要准则、系数同号无缺项必要门槛及劳斯奇偶递推同构关系'],
    [
      { label: '虚轴重极点算稳吗', question: '如果特征根恰好落在虚轴上（例如一对简单共轭虚根或重根），从内部渐近稳定角度为什么不属于严格稳定？' },
      { label: '三阶判稳口诀出处', question: '三阶首一特征方程的中项乘积不等式为什么能和劳斯表第一列的符号完全对应？' },
    ],
    '紧扣三行公式拆解充要条件、一二三阶特例与劳斯交叉乘除法递推来源。',
  ),
  'step-05': context(
    'step-05',
    '劳斯表建表法则、正数约简与纯延迟有限阶禁区',
    'theory',
    ['规范执行奇偶行排布、正数行约简、变号次数统计及有限阶纯延迟边界审查'],
    [
      { label: '整行能除以正数吗', question: '建表过程中如果把某一行的每个元素同时除以同一个正实数，会不会改变第一列变号次数？若除以负数呢？' },
      { label: '延迟多项式截断误区', question: '把纯延迟环节做低阶有理多项式展开后再填进劳斯表，主要存在什么截断假稳或假失稳风险？' },
    ],
    '严守“只可乘除正常数”规则，并明确含纯延迟环节应等待 3-6 闭环频域工具处理。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：识别有限阶前提与系数必要条件',
    'quiz',
    ['独立检验对有限阶前提、缺项特征及纯延迟边界的理解'],
    [
      { label: '作答审题提醒', question: '作答随堂快检时应重点阅读题目给出的哪些多项式与方程形式信息？' },
    ],
    '仅提供作答纪律与中性审题提醒，严禁透露任何选项字母、判别步骤、必要性结论、反例结论或延迟界限答案。',
  ),
  'step-07': context(
    'step-07',
    '深度对比：首列独零 (ε→0⁺) 与全零行辅助方程 A(s)=0',
    'theory',
    ['精准区分首列独零极限法与全零行偶次辅助方程求导法，识别关于原点对称的共轭实根'],
    [
      { label: '全零行必定代表虚根吗', question: '出现全零行并解出辅助方程后，除了落在虚轴上的纯虚共轭根，还可能对应哪类原点对称根？' },
      { label: '两种特殊行是否互斥', question: '若高阶系统既含一般不稳定因子又含偶对称因子（例如 (s³-3s+2)(s²+1)），建表过程中为什么不能单凭前几行就假定只遇一种退化？' },
    ],
    '重点辨析首列独零表征不满足渐近稳定（如 s⁴+s³+s²+s+1 系数全正亦可触发）与全零行必含对称根因子这一核心区别。',
  ),
  'step-08': context(
    'step-08',
    '劳斯参数交互实验台：双参数 (K, T) 相变实证',
    'workspace',
    ['调节增益 K 与惯性常数 T 观察开/闭环参数区间变化对极点穿越与等幅临界振荡的影响'],
    [
      { label: '为何 T=2 是分界', question: '在当前实验系统中，为什么惯性常数 T 跨越某阈值之后，参数允许的稳定开环增益上界与下界形态会明显改变？' },
    ],
    '结合当前调节参数 K、T 及实测极点位置与稳定域边界变化做机理解释，不渲染或讨论频域裕度指标。',
    ['analyze_stability', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '双参数 (K, T) 分段稳定域推导与临界边界剖析',
    'theory',
    ['掌握参数不等式联立与分母乘子正负分段法，由全零行辅助方程求取临界穿越频率'],
    [
      { label: '参数不等式乘子正负', question: '求解含待定参数不等式的分子时，为什么必须按系数分母或乘子的正负分情况讨论稳定域？' },
    ],
    '围绕 3.1 节参数稳定域标杆算例与图 3-1-1(a) 讲清双参数边界线相交逻辑及临界自振频点求法。',
  ),
  'step-10': context(
    'step-10',
    '虚轴左移变换 s=z-σ 检验相对稳定度储备',
    'theory',
    ['通过代数替换 s=z-σ 检验全部极点实部严格小于 -σ，明确严格小于号边界要求'],
    [
      { label: '移轴改变了真实极点吗', question: '做完 s=z-σ 坐标代换后，物理闭环系统原本的极点位置移动了吗？劳斯表实际上在检验什么？' },
    ],
    '澄清虚轴左移仅平移检验参考线而未改变原系统极点，同时解释严格不等号边界意义。',
  ),
  'step-11': context(
    'step-11',
    '工具箱互验：临界根、移轴实部与 Padé 陷阱验证',
    'practice',
    ['掌握无控制工具箱依赖的核心函数 roots/polyval/fzero/conv 互校临界频率、移轴实部与 Padé [1/1] 误差'],
    [
      { label: 'polyval 在脚本中的作用', question: '脚本先用 roots(D_crit) 和 roots(D_p1) 求得特征根，再调用 polyval(..., r) 并计算残差最大值，在数值互校中起到什么作用？' },
    ],
    '逐行剖析 roots、polyval 残差验算、conv 对齐补零与 fzero 逻辑，明确一阶 Padé [1/1] 仅用于边界对比警示。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：特殊行、参数边界与虚轴左移',
    'quiz',
    ['独立检验对劳斯特殊行诊断、双参数稳定域及虚轴左移变换的综合掌握'],
    [
      { label: '后测提交注意事项', question: '完成三道随堂后测选择题后，提交并等待教师揭晓期间应当如何核对题干条件？' },
    ],
    '仅提供作答纪律与审题一般性提醒，严禁提示任何选项字母、解题流程分支、辅助方程解法、临界频率、增益范围或移轴结论。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与 3-2 极点轨迹 / 3-7 实操预告',
    'summary',
    ['梳理 3-1 充要底线、建表门、特殊行修复、双参稳定域与移轴线四象限，衔接 3-2 极点迁移轨迹'],
    [
      { label: '下一步怎么画轨迹', question: '劳斯判稳能直接给出允许的稳定参数区间，下一讲 3-2 将怎样直观展示所有极点随增益增大的移动路径？' },
    ],
    '收束本讲四象限方法论，激发对 3-2 随参数连续变化的闭环极点轨迹几何法则与 3-7 物理实操的兴趣。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit31StepAIContext(stepId: string): AIContextConfig {
  return UNIT_3_1_STEP_AI_CONTEXTS[stepId] ?? UNIT_3_1_STEP_AI_CONTEXTS['step-01'];
}

export function getUnit31StepQuickQuestions(stepId: string) {
  return getUnit31StepAIContext(stepId).quickQuestions ?? [];
}

export const getUNIT_3_1StepAIContext = getUnit31StepAIContext;
export const getUNIT_3_1StepQuickQuestions = getUnit31StepQuickQuestions;
