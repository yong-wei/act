import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_2_5_COURSE_META = {
  courseId: 'unit-2-5-bode-identification-and-margin-v1',
  courseTitle: '2-5：典型环节 Bode 骨架、反识别与基础裕度识读',
  courseDescription:
    '围绕 Bode 对数坐标与 Nichols 等轮廓、六类典型环节骨架与 0dB/0° 镜像律、五步复合渐近画法与扫频 margin 读图、同幅频非最小相位辨析与四步实测反识别开展教学。',
  keyConcepts: [
    'Bode 分贝坐标',
    'Nichols 等 M/N 轮廓',
    '互倒镜像对称',
    '二阶谐振峰值',
    '五步渐近线画法',
    '最小相位与纯延迟',
    'Bode 幅相积分定理',
    '四步实测反识别',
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
    courseId: UNIT_2_5_COURSE_META.courseId,
    courseTitle: UNIT_2_5_COURSE_META.courseTitle,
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

export const UNIT_2_5_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '用对数分贝坐标破局多环节极坐标连乘困境',
    'theory',
    ['理解极坐标跨数量级局限与对数坐标化乘为加的核心作用'],
    [
      { label: '为何换对数坐标', question: '当串联四五个环节时，对数幅频坐标系具体通过什么数学操作简化手绘？' },
      { label: '同幅频一定同相吗', question: '为什么两条拥有完全相同对数幅频曲线的系统在相频曲线上却可能分道扬镳？' },
    ],
    '紧扣极坐标跨数量级与矢量连乘难点自然引出 Bode 坐标系，不提前展开第三单元 Nyquist 证明。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与第二单元收束能力边界',
    'theory',
    ['把握 2-5 四项核心能力目标及与 3-6、考核 2 的能力边界'],
    [
      { label: '2-5 与 3-6 分工', question: '本讲的 margin 裕度读图和第三单元 3-6 奈奎斯特判稳分别重点解决什么问题？' },
    ],
    '明确 2-5 负责图谱绘制、最小相位与反识别，完整判稳留待 3-6；同步提醒考核 2 无软件要求。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒（P1 前测）',
    'quiz',
    ['唤醒 2-4 频率特性成立条件、复平面几何特征及常见分贝换算'],
    [
      { label: '复习分贝公式', question: '回顾 20lg(|G|) 定义时，倍数扩大 10 倍或缩小到 0.1 倍分别对应怎样的分贝增减？' },
    ],
    '只针对 2-4 先修前提与常用对数公式做中性回顾提示，严禁泄露选项字母或题解结论。',
  ),
  'step-04': context(
    'step-04',
    'Bode 分贝坐标、Nichols 等轮廓与二阶谐振推导',
    'theory',
    ['掌握串联对数叠加、Nichols 等 M/N 读取 Mr/带宽及 0<ζ<√2/2 谐振条件'],
    [
      { label: '带宽定义细节', question: '为什么闭环带宽不能简单死记为“下降到 -3.01 dB 绝对线”，而要先看 |T(j0)|？' },
      { label: '为何 0.707 分界', question: '同样都是欠阻尼 (0<ζ<1)，为什么 ζ 在 0.707~1 之间没有正频率谐振峰？' },
    ],
    '紧扣三行推导与数学条件给出严谨推导直觉，不脱离公式做经验猜测。',
  ),
  'step-05': context(
    'step-05',
    '六类典型环节 Bode 骨架与互倒环节镜像律',
    'theory',
    ['掌握表 2-5-1 六类环节骨架与一阶精确误差及互倒镜像规律'],
    [
      { label: '纯延迟只动相角', question: '为什么串联纯延迟环节 e^{-τs} 完全不改变对数幅频曲线，却对高频相角破坏巨大？' },
      { label: '记住误差刻度', question: '一阶惯性在转折频率、一倍频程和十倍频程处的精确对数误差大约各是多少？' },
    ],
    '结合图 2-5-1 与表 2-5-1 精讲六类基础环节指纹与互倒镜像关系。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：一阶误差、互倒镜像与二阶谐振峰判断',
    'quiz',
    ['独立检验典型环节精确修正、镜像符号规律与阻尼条件'],
    [
      { label: '核查抓手', question: '比对转折点误差和二阶谐振条件时，建议先验证极值存在条件中的哪一项不等式？' },
    ],
    '仅提供一般核查方法提示，严禁透漏任何选项字母、具体分贝值或阻尼比较结论。',
  ),
  'step-07': context(
    'step-07',
    '开环渐近线五步叠加画法与扫频 margin 入口',
    'theory',
    ['掌握尾一标准型提取与五步叠加程序，理解正弦扫频稳定条件与 margin 入口'],
    [
      { label: '为何先化尾一型', question: '绘制开环折线前如果不把 (s+a) 因子常数项归一为 +1，哪两项定位结果会直接算错？' },
      { label: '延长线与实测差', question: '为什么在 ω=1 读取 K 时要找低频延长线高度，而不能直接读弯曲后的实际曲线？' },
    ],
    '强调五步规范顺序以及含积分器/不稳定开环不能直接开环正弦扫频的条件。',
  ),
  'step-08': context(
    'step-08',
    'Bode 交互实验台：调参 (K, T) 与穿越裕度实测联动',
    'workspace',
    ['实时观察增益平移、转折左移与 0 dB / -180° 穿越裕度及闭环超调联动'],
    [
      { label: 'K 和 T 怎么改图', question: '增大增益 K 与延长惯性常数 T 在对数幅频和相频图上的移动规律分别有什么不同？' },
    ],
    '结合当前 K、T 及实测相角裕度 γ、幅值裕度 Kg 与超调变化做物理直觉解释，严密承接 2-5 裕度读图目标。',
    ['analyze_curve', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '深度辨析：最小相位分裂与 Bode 幅相积分定理边界',
    'theory',
    ['辨明同幅频下非最小相位相角分裂以及中频斜率经验准则非充要条件边界'],
    [
      { label: '中频原则界限', question: '为什么书上常在穿越区画 -20 dB/dec，却又强调它既不是闭环稳定的充分条件也不是必要条件？' },
    ],
    '对照图 2-5-2(b) 说明唯幅频建模的陷阱，点清经验准则适用范围。',
  ),
  'step-10': context(
    'step-10',
    '实测 Bode 四步反识别与 Nichols 等轮廓读图',
    'theory',
    ['掌握四步反演法中“先扣除其余贡献再算 ζ”与相频交叉检验规范'],
    [
      { label: '如何算阻尼比 ζ', question: '在含积分与比例增益的实测 Bode 图上，为什么不能拿谐振点纵坐标直接代入 -20lg(2ζ)？' },
    ],
    '突出扣项计算 ΔL(ωn) 与相频交叉检验不可省略。',
  ),
  'step-11': context(
    'step-11',
    '工具箱互验、考核 2 与课外 2h 实测边界',
    'practice',
    ['掌握 margin/bode 双兼容互验写法，区分手写考核与 2h 实测实践要求'],
    [
      { label: 'Gm 为何换分贝', question: '在 MATLAB/Octave 中 [Gm, Pm] = margin(G) 返回的 Gm 与图上显示的 dB 裕度是什么换算关系？' },
    ],
    '结合代码语义说明裕度与 -3.01 dB 带宽计算细节，重申考核 2 禁软件要求。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：渐近线作图、最小相位与反识别',
    'quiz',
    ['综合验收尾一化作图、额外相角滞后诊断及实测反演候选传函能力'],
    [
      { label: '反演总次序', question: '面对分段对数斜率并辅以高频实测相频数据时，确定模型阶次与修正因子的稳妥顺序是什么？' },
    ],
    '仅提供常规解题顺序提醒，严禁提示任何试题选项字母、增益数值或传函公式结论。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结、第二单元收束与 3-1 劳斯判据预告',
    'summary',
    ['收束第二单元频域方法，明确考核 2 与第三单元 3-1 结构稳定性判据衔接'],
    [
      { label: '下单元学什么', question: '第二单元讲清了时域响应与频域图谱，第三单元 3-1 为何先切入劳斯代数判稳表？' },
    ],
    '收束本讲四象限要点，激发对 3-1 无需解根直接判别特征根分布的好奇心。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit25StepAIContext(stepId: string): AIContextConfig {
  return UNIT_2_5_STEP_AI_CONTEXTS[stepId] ?? UNIT_2_5_STEP_AI_CONTEXTS['step-01'];
}

export function getUnit25StepQuickQuestions(stepId: string) {
  return getUnit25StepAIContext(stepId).quickQuestions ?? [];
}

export const getUNIT_2_5StepAIContext = getUnit25StepAIContext;
export const getUNIT_2_5StepQuickQuestions = getUnit25StepQuickQuestions;
