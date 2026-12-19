import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_7_COURSE_META = {
  courseId: 'unit-3-7-steady-error-low-frequency-compensation-v1',
  courseTitle: '3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比',
  courseDescription:
    '围绕工具前置体检、四阶二维参数稳定域与 σ0=0.25 左移收缩域、纯滞后频域真界与一阶 Padé 劳斯误判反例，以及考核 3 限时手写留痕构建一体化判稳实验。',
  keyConcepts: ['工具前置体检', '四阶二维稳定域', '虚轴左移收缩域', '三类边界辨析', '纯滞后临界时滞', '一阶 Padé 误判反例', '考核 3'],
} as const;

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  learningObjectives: string[],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_3_7_COURSE_META.courseId,
    courseTitle: UNIT_3_7_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'X+C',
    tools: ['explain_concept', 'provide_guidance'],
    quickQuestions,
    systemPromptExtension,
  };
}

export const UNIT_3_7_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：两类反复出现的工程判稳失误',
    'theory',
    ['识别四阶边界混淆的危害', '理解为何不能盲套一阶 Padé 处理纯滞后'],
    [
      { label: '两类常见失误', question: '本实验导入阶段聚焦哪两类工程判稳典型失误？' },
      { label: '为何需前置体检', question: '动手求解参数稳定域前为什么必须先判断系统是否含纯滞后？' },
    ],
    '当前页面仅做实验导入，不提前给出后续具体数值结论。',
  ),
  'step-02': context(
    'step-02',
    '实验目标、考核 3 与 3-8 衔接边界',
    'theory',
    ['明确四项实验能力目标', '了解考核 3 规程与 3-8 分工边界'],
    [
      { label: '四项实验目标', question: '完成 3-7 实验后应当掌握哪些核心技能？' },
      { label: '3-7 与 3-8 分工', question: '本课与后续 3-8 主导极点降阶失效实验如何衔接？' },
    ],
    '仅解释实验目标、考核规程与单元衔接。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒（P1 前测）',
    'quiz',
    ['独立检验先前章节掌握情况'],
    [
      { label: '作答流程', question: '前测提交后何时可以核对参考解析与讲义内容？' },
      { label: '推导检查', question: '完成两道选择题前应当优先核查哪些基本概念？' },
    ],
    '防剧透模式：只做概念提示与思路引导，严禁直接报出前测选项、变量代换公式、判稳工具名称或最终答案。',
  ),
  'step-04': context(
    'step-04',
    '工具体检、四阶绝对稳定域与左移收缩域推导',
    'theory',
    ['掌握四阶二维绝对稳定开区间', '掌握 s=z-0.25 左移收缩域求解'],
    [
      { label: '零根 vs 等幅界', question: '四阶系统中 K=0 下界和 K=Kmax 上界的特征根分别有何区别？' },
      { label: '左移为何收缩', question: '为什么加入 σ0=0.25 左移要求后，a=0 时允许增益会大幅收紧？' },
    ],
    '允许分步解释特征方程、劳斯表首列与左移代换过程。',
  ),
  'step-05': context(
    'step-05',
    '实验任务一：a=0 剖面三类边界与五点响应分化',
    'theory',
    ['读取 K=2/2.953/4/10/12 五点最右极点', '关联极点位置与阶跃波形演化'],
    [
      { label: 'K=2.953 稳不稳', question: '主导极点位于 -0.25±j0.5590 时系统是失稳还是衰减收敛？' },
      { label: 'K=4 的状态', question: 'K=4.0 越过了左移红线但小于 10，响应呈现什么特征？' },
    ],
    '围绕图 3-7-1 指导学生从极点实部读取相对稳定度与收敛性。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：区分零根界、左移上界与等幅振荡界',
    'quiz',
    ['独立区分三类边界的极点位置与响应属性'],
    [
      { label: '区分依据', question: '判定某边界点是否为等幅振荡临界点，应当检查哪一类特征根？' },
      { label: '检查衰减', question: '如何判断某个左移上边界点处的阶跃响应是收敛还是发散？' },
    ],
    '防剧透模式：严禁透露快检选项字母、答案或直接报出对应边界判定结果。',
  ),
  'step-07': context(
    'step-07',
    '绝对稳定域与左移收缩域双栏对照',
    'theory',
    ['对比两类判据下界与上界变化', '理解非零下界 231/256 的物理来源'],
    [
      { label: '为何出现非零下界', question: '为什么左移变换不仅压低上界 10→2.9531，还会抬高下界 0→0.9023？' },
      { label: '工程取舍', question: '绝对稳定域和左移收缩域在工程指标表达上有何差别？' },
    ],
    '解释两类稳定域对低增益实根和高增益共轭极点的约束差异。',
  ),
  'step-08': context(
    'step-08',
    '四阶标杆实时参数拖动实验台（5 拍实测）',
    'workspace',
    ['在实验台中实测 K=2..12 五组工况', '观测超调量、调节时间与稳定徽标切换'],
    [
      { label: '比较 K=2 与 K=4', question: '把增益从 2.0 调到 4.0 时，超调量与尾部衰减时间如何变化？' },
      { label: '观察临界转换', question: '拖动增益穿越 K=10.0 前后，阶跃响应和极点位置发生什么质变？' },
    ],
    '结合实时实验台引导观察，突出相对稳定红线与绝对失稳界的本质区别。',
  ),
  'step-09': context(
    'step-09',
    '实验任务二：纯滞后真频域界 vs 一阶 Padé 近似界',
    'theory',
    ['掌握弧度制 τmax=γ0(rad)/ωc 计算', '理解一阶 Padé 高估 7.43% 的假稳定区'],
    [
      { label: '为何转弧度', question: '计算临界允许时滞 τmax 时，为什么相角裕度 γ0 必须先换算为弧度？' },
      { label: '为何会高估', question: '一阶 Padé 近似在截止频率 ωc 附近提供的相位滞后为何偏小？' },
    ],
    '聚焦真频域判稳边界与低阶有理近似误差机理，提醒严守半开区间 0≤τ<τmax。',
  ),
  'step-10': context(
    'step-10',
    '关键反例 τ=0.60 s 解剖与考核 3 闭卷规范',
    'theory',
    ['解读 τ=0.60 s 真曲线与 Padé 交点反转', '知悉考核 3 两阶段闭卷规范'],
    [
      { label: '反例如何证明误判', question: 'τ=0.60 s 时真实曲线和一阶 Padé 曲线的负实轴交点分别落在 (-1,j0) 哪一侧？' },
      { label: '考核 3 流程', question: '考核 3 的手写时长、题型结构与拍照提交要求是什么？' },
    ],
    '围绕反例数值与考核纪律解答，强调严禁工具与拍照留痕规定。',
  ),
  'step-11': context(
    'step-11',
    '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本',
    'practice',
    ['读懂 10 行双兼容脚本结构', '对照脚本输出核验手算与实验台读数'],
    [
      { label: '条件加载含义', question: '脚本首行判断 OCTAVE_VERSION 的作用是什么？' },
      { label: '理解第 9–10 行', question: '代码中的 tf([-0.3,1],[0.3,1]) 代表 τ=0.60 s 时的什么环节？' },
    ],
    '仅讲解这 10 行双兼容脚本的语法与物理含义。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：左移代换、边界属性与纯滞后上界',
    'quiz',
    ['检验参数区间推导与工况稳定性辨析'],
    [
      { label: '题 1 思路', question: '做三阶虚轴左移代换时，展开多项式后劳斯表需要满足哪几项条件？' },
      { label: '题 3 单位检查', question: '计算允许延迟上界时，除了转换弧度外还要注意临界边界如何处理？' },
    ],
    '防剧透模式：仅提供推导步骤检查提示，严禁透露任何后测题答案、区间开闭形式、数值结果或正确选项。',
  ),
  'step-13': context(
    'step-13',
    '本实验验收清单、课后自测与 3-8 衔接预告',
    'summary',
    ['梳理两类判稳工具与误判反例证据', '完成课后自测并预习 3-8'],
    [
      { label: '本课核心收获', question: '请帮我总结 3-7 判稳实验中三条最关键的工程纪律。' },
      { label: '衔接 3-8', question: '学完高阶劳斯和纯滞后边界后，3-8 将继续验证哪类模型近似失效反例？' },
    ],
    '围绕四象限验收清单收束全课并引导完成课后诊断短问。',
  ),
};

export function getUnit37StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_7_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit37StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_7_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_7StepAIContext = getUnit37StepAIContext;
export const getUNIT_3_7StepQuickQuestions = getUnit37StepQuickQuestions;
