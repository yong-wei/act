import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_2_1_COURSE_META = {
  courseId: 'unit-2-1-modeling-language-v1',
  courseTitle: '2-1：LTI 模型等价基础、拉氏变换与传递函数',
  courseDescription:
    '围绕 0⁻ 单边拉氏变换与终值条件、零初始条件 LTI 卷积积分等价、多物理域“力—电压”类比建模、不稳定零极点对消红线与 K/K* 零极点图开展教学。',
  keyConcepts: [
    '0⁻单边拉氏变换',
    '终值定理左半开平面条件',
    '卷积积分脉冲响应核',
    '小偏差线性化',
    '力—电压类比',
    '不稳定零极点对消红线',
    'K与K*换算',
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
    courseId: UNIT_2_1_COURSE_META.courseId,
    courseTitle: UNIT_2_1_COURSE_META.courseTitle,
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

export const UNIT_2_1_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '定量建模的双途径与三模型等价问题',
    'theory',
    ['区分机理建模与系统辨识', '建立微分方程—卷积积分—传递函数三模型等价视角'],
    [
      { label: '建模途径', question: '机理建模与系统辨识在工程里通常怎么配合使用？' },
      { label: '课程衔接', question: '本讲的物理等价主线和下一讲的结构图化简有什么区别？' },
    ],
    '仅做导引定位，不提前展开计算细枝与后续典型环节或梅森公式内容。',
  ),
  'step-02': context(
    'step-02',
    '本讲学习目标：变换语言、等价桥梁与对消红线',
    'theory',
    ['把握 0⁻ 拉氏运算、卷积核、力—电压类比与对消红线四大目标'],
    [{ label: '目标拆解', question: '这四项目标中最容易踩坑的前提条件分别是什么？' }],
    '聚焦学习目标导航。',
  ),
  'step-03': context(
    'step-03',
    '前测直觉诊断：线性叠加与小偏差工作点',
    'quiz',
    ['回顾 1-3 广义线性叠加三判据', '回顾微积分局部切线近似的小偏差前提'],
    [
      { label: '线性系统判断', question: '判断一台物理装置是否符合线性系统定义时，应当从哪些方面逐项检验？' },
      { label: '切线近似条件', question: '用一条直线的切线变化代替弯曲特性曲线时，必须限定哪些关键条件？' },
    ],
    '当前为课前诊断，严格仅依托 1-3 线性定义与工科微积分常识引导，严禁提及拉氏变换、传递函数或零极点对消等本讲新词，也不直接揭示选项答案。',
  ),
  'step-04': context(
    'step-04',
    '0⁻ 拉氏变换与初终值定理边界',
    'theory',
    ['理解 0⁻ 下限的必要性', '严格核对 sF(s) 全部极点处于左半开平面的终值定理前提'],
    [
      { label: '积分下限', question: '为什么单边拉氏变换积分下限取 0⁻ 而不是 0⁺？' },
      { label: '终值反例', question: '为什么对含虚轴极点的信号套用 s→0 会算出完全错误的极限值？' },
    ],
    '强调 0⁻ 下限与终值定理前提校验，结合反例说明虚轴/右半平面极点陷阱。',
  ),
  'step-05': context(
    'step-05',
    '随堂快检 1：初值/终值定理边界判别',
    'quiz',
    ['先写 sF(s) 再判断剩余全部极点实部是否严格小于零'],
    [{ label: '判断步骤', question: '检验一个函数能不能套终值定理时，应先看 F(s) 还是先看 sF(s) 的极点？' }],
    '只做方法提示（先乘 s 约简再看极点实部），绝不直接提示选 A/B/C/D。',
  ),
  'step-06': context(
    'step-06',
    '理论桩 1：卷积积分物理核与部分分式全解',
    'theory',
    ['解释脉冲切片加权和到卷积核的物理图景', '区分单根与重极点部分分式反变换'],
    [
      { label: '卷积意义', question: '复域乘积 G(s)U(s) 在时域为什么对应过去所有脉冲响应的叠加？' },
      { label: '高阶拓展', question: '包含直通项 D 时零状态输出表达式怎样写？' },
    ],
    '用物理直觉讲解卷积核，严谨极限证明引导学生关注线上高阶拓展微课。',
  ),
  'step-07': context(
    'step-07',
    '规范微分方程、小偏差线性化与力—电压类比',
    'theory',
    ['掌握降幂排列写法与固有模态', '统一力学、电路与热液的力—电压类比骨架'],
    [
      { label: '线性化步骤', question: '建立小偏差增量方程时为什么要先令导数为零求静态工作点？' },
      { label: '力—电压类比', question: '机械质量、粘性阻尼、弹簧与 RLC 电路元件是怎样一一对应的？' },
    ],
    '突出“力—电压”同构规律与小偏差/尺度的适用边界，避免让学生孤立死记多域公式。',
  ),
  'step-08': context(
    'step-08',
    '随堂快检 2：减速齿轮惯量折算',
    'quiz',
    ['利用等动能守恒推演负载转动惯量按 1/i² 折算到电机轴'],
    [{ label: '折算原理', question: '折算转动惯量时为什么会出现减速比的平方 i²？' }],
    '仅引导用动能与角速度关系自主推算等效折算，严禁替学生代算或给出任何数值结果与选项提示。',
  ),
  'step-09': context(
    'step-09',
    '传递函数铁律与不稳定零极点对消红线',
    'theory',
    ['掌握传递函数四条物理铁律', '识破右半平面不稳定零极点对消掩盖内部发散的致命假象'],
    [
      { label: '级联条件', question: '为什么前级后面接阻性负载时不能直接把两个传函相乘？' },
      { label: '对消陷阱', question: '既然 (s-1) 在分子分母里约掉了，为什么中间信号和扰动下还会指数发散？' },
    ],
    '重点强化内部特征模态 vs 约简传函外通道极点的根本区别。',
  ),
  'step-10': context(
    'step-10',
    '双标准型增益换算与 s 平面零极点机理',
    'theory',
    ['熟练换算尾一增益 K 与首一增益 K*', '区分极点决定固有模态与零点重塑留数及反向初动'],
    [
      { label: '两个增益', question: '开环增益 K 什么时候才等于直流增益 G(0)？它和 K* 怎么换算？' },
      { label: '右半零点', question: '为什么加一个右半零点会导致单位阶跃先往反方向走一截？' },
    ],
    '帮助学生把代数上的留数变化和时域曲线的初斜率、超调峰值直观联系起来。',
  ),
  'step-11': context(
    'step-11',
    '实时零极点动态实验台：拖拽左半零点与阻尼比',
    'workspace',
    ['通过实时曲线实证“零点只改留数权重而极点改变衰减模态”'],
    [
      { label: '近零点现象', question: '保持 ζ 不变只把左半零点 z 拉小到 1.5 时，为什么峰值突然冲高那么多？' },
      { label: '降阻尼差异', question: '减小阻尼 ζ 造成的高超调和靠近左零点造成的峰值抬升有什么波形区别？' },
    ],
    '引导学生在实验台亲手比较 z=8.0 / z=1.5 / ζ=0.25 三种波形特征。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收',
    'quiz',
    ['独立检验不稳定零极点对消红线与 K/K* 换算及零点作用机理'],
    [{ label: '对消自检', question: '遇到疑似不稳定对消的级联框图，应该写出哪几项总输出检查是否发散？' }],
    '后测阶段仅作审题思路与常见误区提示，严禁泄露题目参考答案或选项。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结、高阶微课回流与 2-2 预告',
    'summary',
    ['串联 0⁻拉氏、卷积等价、物理建模与对消红线全链', '明确线上高阶微课拓展自检与 2-2 结构图任务'],
    [{ label: '微课验证', question: '从高阶微课回来后，怎样用 §3.1 的一阶模型把微分方程解、卷积解与传函解对齐？' }],
    '鼓励完成一阶对象“三解合一”闭环自检并预习 2-2 典型环节与结构图化简。',
  ),
};

export function getUnit21StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_2_1_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit21StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_2_1_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_2_1StepAIContext = getUnit21StepAIContext;
export const getUNIT_2_1StepQuickQuestions = getUnit21StepQuickQuestions;
