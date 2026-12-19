/**
 * 1-1：自动控制的基本概念与调节机制（2026 版）
 *
 * AI 上下文配置 —— 13 个教学幕次的零先修、无超前术语上下文
 */

import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_1_1_COURSE_META = {
  courseId: 'unit-1-1-see-the-full-picture-v1',
  courseTitle: '1-1：自动控制的基本概念与调节机制',
  courseDescription:
    '以远洋船舶定速巡航为主线，从开环、负反馈、正反馈到前馈-反馈复合控制，90 分钟掌握自动控制基本概念与工程权衡。',
  keyConcepts: [
    '自动控制',
    '核心过程量信号',
    '人工操作与闭环同构',
    '开环控制与扰动敏感性',
    '负反馈按偏差调节',
    '正反馈与负反馈极性',
    '前馈-反馈复合控制',
    '增益权衡与反馈代价',
  ],
} as const;

const ZERO_PREREQ_GUARD =
  '本讲为零先修入门课（2026版），严禁引入传递函数、拉氏变换、s平面、极点零点、根轨迹、频率响应、Bode图、相角裕度、微分方程、超前校正与MATLAB命令等超前术语；只结合船舶定速巡航静态关系 y = a(u+d) 与代数推演做引导。';

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  knowledgeType: AIContextConfig['knowledgeType'],
  learningObjectives: string[],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
  customTools?: string[],
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_1_1_COURSE_META.courseId,
    courseTitle: UNIT_1_1_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType,
    tools: customTools ?? ['analyze_concept', 'provide_guidance'],
    quickQuestions,
    systemPromptExtension: `${ZERO_PREREQ_GUARD} ${systemPromptExtension}`,
  };
}

export const UNIT_1_1_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '远洋船舶定速巡航情景导入',
    'theory',
    'C',
    ['理解远洋船舶定速巡航为什么在逆风和满载时难以靠人工固定油门守住目标航速'],
    [
      { label: '定速巡航难在哪？', question: '为什么远洋货轮固定推力遇到逆风和满载时还是会掉速？' },
      { label: '本讲核心线索', question: '今天围绕这条船要学清哪几种调节策略？' },
    ],
    '当前为情景导入幕，引导学生感知“目标 10 节但面临逆风 d=-1 与满载 a=1.8”的问题场景。',
  ),
  'step-02': context(
    'step-02',
    '本讲学习目标',
    'summary',
    'C',
    ['了解本讲四条可观察能力目标：区分策略、计算稳态航速与额外掉速、说明复合协同、权衡工程代价'],
    [
      { label: '四条目标关联', question: '这四条学习目标如何从概念识别一步步过渡到工程权衡？' },
      { label: '零先修基础', question: '学懂本讲需要提前学过额外的高等数学或专业先修课吗？' },
    ],
    '当前展示学习目标，仅做目标解读，不剧透后续推导结果。',
  ),
  'step-03': context(
    'step-03',
    '课前基础能力前测',
    'quiz',
    'X',
    ['完成零新知算术比例热身题（y=2u，u 从 5 变为 4 时 y 如何变化）'],
    [
      { label: '算术比例提示', question: '不直接告诉我答案选项，请启发我怎么根据 y=2u 判断输出变化量？' },
      { label: '为何先测比例', question: '这道比例计算和后面船舶稳态航速计算有什么关系？' },
    ],
    '处于前测阶段，严禁直接说出答案选项或数值答案，只通过 y=2u 线性比例直觉提示。',
  ),
  'step-04': context(
    'step-04',
    '控制系统核心过程量与基本组成',
    'theory',
    'C',
    ['掌握自动控制定义、7个核心过程量信号及人工驾驶与自动闭环同构映射'],
    [
      { label: '区分 y 与 yₘ', question: '实际航速 y(t) 和测得航速 yₘ(t) 之间为什么会差出噪声 n(t)？' },
      { label: '人工操作映射', question: '船长的眼睛、大脑和双手推拉杆分别对应控制系统中的哪些环节？' },
    ],
    '重点帮助学生分清 r、y、yₘ、e、u、d、n 的物理含义与人工驾驶同构。',
  ),
  'step-05': context(
    'step-05',
    '开环控制结构与固定指令稳速局限',
    'theory',
    'C',
    ['能画/读懂无回传单向开环框图并用 y=a(u+d) 计算逆风/满载掉速'],
    [
      { label: '开环为何不知掉速', question: '固定 u=5 遇到逆风降到 8.0 节时，为什么控制器不会主动加大推力？' },
      { label: '开环适用场合', question: '开环结构简单且不引回传噪声，适合用在哪些场景？' },
    ],
    '强调单向通路、无测速回传、不出现多余反馈减号；若涉及随堂自测严禁剧透选项。',
  ),
  'step-06': context(
    'step-06',
    '负反馈闭环结构与按偏差调节原理',
    'theory',
    'C',
    ['理解闭合测速回传与比较点减法 e=r-yₘ 构成“偏低增推、偏高减推”负反馈机制'],
    [
      { label: '比较点减法的作用', question: '为什么加上一条回传线做减法后，船就能自动对抗未知风浪？' },
      { label: '双向纠偏过程', question: '航速突然偏快或偏慢时，负反馈控制器怎么改变推进指令？' },
    ],
    '讲清扰动 d(t) 在前向入口、噪声 n(t) 在测量回传入口的区分。',
  ),
  'step-07': context(
    'step-07',
    '静态船舶比例负反馈的建模分析与校正',
    'theory',
    'C',
    ['在 yₘ=y 前提下联立算出 K=4.5 与 K=9.5 的静水/逆风稳态航速并区分额外掉速与总差值'],
    [
      { label: '额外掉速 vs 总差值', question: 'K=4.5 逆风稳在 8.8 节，为何说“额外掉速是 0.2 节”而不是 1.2 节？' },
      { label: '静水为何也差一点', question: '为什么有限比例增益 K 在没有风浪时仍达不到 10.0 节？' },
    ],
    '提醒本幕前提 yₘ=y，引导用 (1+2K)y = 2Kr + 2d 自行验算。',
  ),
  'step-08': context(
    'step-08',
    '正反馈与负反馈极性辨析',
    'quiz',
    'X',
    ['通过 POE 预测、数值推演与一句解释辨析正反馈助长偏离机制，并明确极性不单独决定最终稳定性'],
    [
      { label: '极性反接后果', question: '不直接说出选项，帮我顺一遍“航速偏低反而减推力”会怎样滚雪球？' },
      { label: '极性与稳定性关系', question: '正反馈一定发散、负反馈就一定稳吗？' },
    ],
    '未揭晓前严格遵守 POE 防剧透规则，只引导分析因果极性，不提前报答案。',
  ),
  'step-09': context(
    'step-09',
    '前馈补偿与前馈反馈复合控制',
    'theory',
    'C',
    ['分清按可测扰动前馈、目标前馈＋负反馈与两者全复合的分工边界'],
    [
      { label: '两种前馈的区别', question: '为什么按可测扰动前馈遇上满载 a=1.8 时仍会跌到 9.0 节？' },
      { label: '复合控制如何接力', question: '测风前馈和温和负反馈是怎么分工把逆风与满载影响都降到极低的？' },
    ],
    '注意区分标称静水零残差与真实风浪/满载仍留微弱残差，不可夸大成绝对零误差。',
  ),
  'step-10': context(
    'step-10',
    '负反馈三类工程代价与增益权衡实验',
    'workspace',
    'X+C',
    ['量化验证单一固定 K 的抗风下限与噪声上限冲突，定性认识延迟诱发振荡代价并给出合理改进方案'],
    [
      { label: '单 K 冲突怎么找', question: '帮我理清抗逆风下限 K≥9.5 与抑噪声上限 K≤6.0 为什么不能同时满足？' },
      { label: '偏置与瞬间跳变区分', question: '9.31 节的偏置稳态和 |Δu|=0.2K 的瞬间推力冲击有什么不同？' },
    ],
    '严禁直接说出最佳组合或参数提交答案，引导学生观察实验指标是否双达标并反思延迟过程。',
  ),
  'step-11': context(
    'step-11',
    '同一任务下的四类控制策略定量对照',
    'theory',
    'C',
    ['利用三联定量对照图与汇总表辨析固定开环、纯比例、前馈及复合策略优劣'],
    [
      { label: '读图抓关键', question: '三联图里哪条线和哪组指标最能体现“用小增益换低噪声”？' },
      { label: '策略适用边界', question: '实际系统在什么时候值得加装测风传感器做前馈？' },
    ],
    '强调定性定量对照，不引入 s 域校正词汇。',
  ),
  'step-12': context(
    'step-12',
    '单元目标达成当堂检测',
    'quiz',
    'X',
    ['完成热水槽控制策略识别与船舶增益权衡两道当堂检测题'],
    [
      { label: '策略判别思路', question: '判断热水槽甲/乙/丙属于哪种调节机制时，先抓什么核心特征（别说选项）？' },
      { label: '权衡计算线索', question: '已知噪声允许 |Δu|≤1.2，怎么自己反推出单一比例增益的最大上限？' },
    ],
    '处于后测阶段，未揭晓前严格禁止透露选项字母、数值结果或最终方案。',
  ),
  'step-13': context(
    'step-13',
    '核心概念全景总结与课堂表现复盘',
    'summary',
    'D',
    ['带走本讲四条核心结论与 2 列符号速查，衔接下一讲 1-2 多域联动直觉'],
    [
      { label: '一分钟总复盘', question: '请帮我用最精炼的话串起“开环-负反馈-复合-三类代价”主线。' },
      { label: '预习下一讲 1-2', question: '下一讲《1-2：多域联动直觉与第 2 轮全景速通》会从今天哪一步接着走？' },
    ],
    '做总结收束并统一预告《1-2：多域联动直觉与第 2 轮全景速通》，不计算前后测增值。',
  ),
};

export function getUnit11StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_1_1_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit11StepQuickQuestions(
  stepId: string,
): Array<{ label: string; question: string }> {
  return UNIT_1_1_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_1_1StepAIContext = getUnit11StepAIContext;
export const getUNIT_1_1StepQuickQuestions = getUnit11StepQuickQuestions;
