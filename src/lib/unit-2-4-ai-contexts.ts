import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_2_4_COURSE_META = {
  courseId: 'unit-2-4-nyquist-margin-entry-v1',
  courseTitle: '2-4：频率特性时频因果、渐近稳定前提与 1/(jω) 辨析',
  courseDescription:
    '围绕阶跃—脉冲—方波时频因果桥、渐近稳定前提（含重极点归零）下正弦稳态推导、积分器 1/(jω) 交流成分与直流偏置边界、实频偶虚频奇对称与极坐标典型轨迹开展教学。',
  keyConcepts: [
    '时频因果桥',
    '正弦稳态响应',
    '频率特性',
    '渐近稳定前提',
    '积分器 1/(jω) 直流偏置',
    '极坐标偶奇对称',
    '垂直渐近线 U=-KT',
    '纯延迟单位圆',
  ],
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
    courseId: UNIT_2_4_COURSE_META.courseId,
    courseTitle: UNIT_2_4_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'C',
    tools: ['explain_concept', 'provide_guidance'],
    quickQuestions,
    systemPromptExtension,
  };
}

export const UNIT_2_4_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '架起时频因果桥：从阶跃方波走进正弦频率特性',
    'theory',
    ['理解阶跃作差生成脉冲与方波以及正弦谐波叠加物理思路'],
    [
      { label: '阶跃到方波', question: '为什么说单位阶跃与周期方波之间存在直接的线性分解桥梁？' },
      { label: '为何测正弦', question: '掌握单频正弦稳态响应为什么就能反过来理解复杂周期波形？' },
    ],
    '严守 2-4 边界，不提前引入对数分贝坐标系、裕度指标或完整奈氏判稳。',
  ),
  'step-02': context(
    'step-02',
    '本讲学习目标：稳态前提、1/(jω) 边界与极坐标轨迹',
    'theory',
    ['明确本讲四大能力目标与和 2-5/3-6 的分工边界'],
    [
      { label: '物理底线', question: '为什么“在算式里代出 G(jω)”与“物理上真有正弦稳态”必须区分？' },
    ],
    '简洁锚定 2-4 边界：对数绘图留待 2-5，稳定裕度与完整奈氏判稳留待第三单元。',
  ),
  'step-03': context(
    'step-03',
    '前测直觉诊断：先修极点模态与典型环节回顾',
    'quiz',
    ['巩固 2-1/2-3 极点与固有模态长期趋零概念及复分式模角基础'],
    [
      { label: '模态与极点', question: '2-3 对动态过程 c_ts(t) 的定义里，固有响应模态一般取决于传递函数的哪一部分？' },
      { label: '复分式运算', question: '复数倒数 1/(a+jb) 在转为极坐标表达时，模长与主辐角分别遵循什么代数规则？' },
    ],
    '仅依托 2-1/2-3 先修做中性概念提示，严禁泄露题解选项字母或最终方向结论。',
  ),
  'step-04': context(
    'step-04',
    '正弦稳态响应严格推导与频率特性物理定义',
    'theory',
    ['掌握内部渐近稳定下重极点 t^k e^{-αt}→0 与共轭留数正弦稳态合成'],
    [
      { label: '重极点检验', question: '为何含重极点时瞬态项里的时间幂次因子 t^k 仍压不过指数衰减？' },
      { label: '透射零点', question: '如果某个角频率处 G(jω)=0，系统的正弦稳态输出和相角应怎么理解？' },
    ],
    '紧扣部分分式与洛必达归零推导，点明最小实现极点严格左移的必要前提。',
  ),
  'step-05': context(
    'step-05',
    '理论桩深潜：渐近稳定前提与三类典型极点对比',
    'theory',
    ['通过图 2-4-1 辨析 1/(0.5s+1)、1/s 与 1/(s-0.5) 的真实正弦激励响应'],
    [
      { label: '积分器回零', question: '为什么零初态积分器对 sin(2t) 的输出每周期都会回到零，却一直保有 +0.5 均值？' },
      { label: '发散陷阱', question: '对 1/(s-0.5) 代 s=j2 照样有复数结果，这个复数为何不能代表物理稳态？' },
    ],
    '围绕图 2-4-1(a)(b)(c) 清晰区分交流幅相项与自由指数/阶跃偏置项。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：正弦激励响应性质与三类系统对比',
    'quiz',
    ['检验极点所在平面区分与积分定积分分析方法'],
    [
      { label: '分析次序', question: '比较含负实极点、原点积分极点和右半极点的系统时，一般建议按哪几个步骤检验输出形态？' },
    ],
    '仅作一般步骤方法提醒，严禁提示正确选项字母或具体均值/稳态结论。',
  ),
  'step-07': context(
    'step-07',
    '1/(jω) 边界深潜与幅相极坐标偶奇对称律',
    'theory',
    ['掌握积分器偏置消除条件与 G(-jω)=Ḡ(jω) 镜面对称定律'],
    [
      { label: '何时无偏置', question: '在什么初态或输入形式下，积分器面对正弦频率激励才恰好不带常值直流偏置？' },
      { label: 'ext-2-4 衔接', question: '已知完整实频特性 U(ω) 反演阶跃响应与有限扫频拟合为何安排在高阶微课 ext-2-4？' },
    ],
    '兼顾左栏 1/(jω) 适用边界与右栏实频偶虚频奇对称规律，不越界到 2-5 对数图形。',
  ),
  'step-08': context(
    'step-08',
    '极坐标图三步绘法与四类代表性环节轨迹',
    'theory',
    ['掌握起点、终点与轴交点三步绘法及 K/[s(Ts+1)] 与纯延迟例外特征'],
    [
      { label: 'U=-KT 渐近线', question: '为什么 K/[s(Ts+1)] 在第三象限被垂直线 U=-KT 挡住，而不是随着 ω→0+ 飞向负无穷？' },
      { label: '纯延迟例外', question: '纯延迟环节 e^{-τs} 的极坐标轨迹为何不像普通有理分式那样切入原点？' },
    ],
    '聚焦复平面极坐标几何、三步法及典型轨迹，严禁提前展开稳定裕度或环绕判稳。',
  ),
  'step-09': context(
    'step-09',
    '积分加惯性极坐标与垂直渐近线实时交互实验台',
    'workspace',
    ['在线调参观测 G(s)=K/[s(Ts+1)] 中渐近线 U=-KT 与闭环阶跃的耦合趋势'],
    [
      { label: '同时调 K 和 T', question: '增大增益 K 与延长惯性 T 都会使垂直渐近线 U=-KT 左移，但两者对闭环响应速度的影响一样吗？' },
    ],
    '基于当前 K、T 与垂直渐近线 U=-KT 位置做物理直觉解释，绝不提及相角裕度或分贝图。',
  ),
  'step-10': context(
    'step-10',
    '随堂快检 2：三阶有理系统的实虚频对称与极坐标轨迹',
    'quiz',
    ['检验有理分式实虚分离分解及正频率交点判定通法'],
    [
      { label: '求交点口径', question: '把复分式做分母实数化分离出实频 U(ω) 和虚频 V(ω) 后，求曲线穿实轴的点应令哪个分量等于零？' },
    ],
    '仅提供一般复数实数化检验提示，严禁透漏任何频率数值或坐标答案。',
  ),
  'step-11': context(
    'step-11',
    '工具箱互验：正弦稳态前提、积分偏置与极坐标交点脚本',
    'practice',
    ['通过 lsim 与 evalfr 数值复现 2-4 核心物理边界与负实轴交点'],
    [
      { label: '为何用 lsim', question: '验证积分器正弦输出直流偏置时，为什么用 lsim(G, sin(2t), t) 而不是直接看 G(j2)？' },
    ],
    '只针对 MATLAB/Octave 兼容脚本语义与实测数值作解读，不提底层仿真实现。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：渐近前提、积分偏置与极坐标几何',
    'quiz',
    ['全面检验重极点归零、1/(jω) 边界及极坐标渐近线与纯延迟特性'],
    [
      { label: '综合查漏', question: '判断系统极坐标在低频和高频端的极限走势时，应分别盯住传递函数的哪些特征项？' },
    ],
    '仅做通用分析方法提示，严禁暗示选项字母或具体判断结论。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与下一讲对数频率特性及 ext-2-4 预告',
    'summary',
    ['收束时频物理前提与极坐标对称律，衔接 2-5 对数坐标系'],
    [
      { label: '下讲为何换对数', question: '极坐标轨迹已经能看出放大与滞后规律，为什么下一讲 2-5 还要再引入对数坐标？' },
    ],
    '只点明 2-5 对数坐标与典型环节叠加的动机，点到为止并推荐 ext-2-4 深入学习。',
  ),
};

export function getUnit24StepAIContext(stepId: string): AIContextConfig {
  return UNIT_2_4_STEP_AI_CONTEXTS[stepId] ?? UNIT_2_4_STEP_AI_CONTEXTS['step-01'];
}

export function getUnit24StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return getUnit24StepAIContext(stepId).quickQuestions ?? [];
}

export const getUNIT_2_4StepAIContext = getUnit24StepAIContext;
export const getUNIT_2_4StepQuickQuestions = getUnit24StepQuickQuestions;
