import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_6_COURSE_META = {
  courseId: 'unit-3-6-zero-design-workshop-v1',
  courseTitle: '3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度',
  courseDescription:
    '围绕概略奈氏曲线、辐角原理 R=P-Z、含虚轴极点补弧判据、对数频率判据与双稳定裕度联合规范，贯通三阶标杆求解与纯滞后允许上界分析。',
  keyConcepts: [
    '概略奈氏曲线',
    '辐角原理R=P-Z',
    '虚轴极点补弧',
    '对数频率判据',
    '频域条件稳定',
    '相角裕度与幅值裕度',
    '双裕度联合规范',
    '纯滞后临界时滞',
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
    courseId: UNIT_3_6_COURSE_META.courseId,
    courseTitle: UNIT_3_6_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'X',
    tools,
    quickQuestions,
    systemPromptExtension,
  };
}

export const UNIT_3_6_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：不求闭环根，只看开环曲线如何一眼判稳',
    'theory',
    ['理解频域判稳相较有限阶劳斯表的工程优势', '明确本讲三大核心追问'],
    [
      { label: '为何能绕开解根', question: '为什么仅凭开环频率响应曲线就能判定闭环特征方程是否含右半平面根？' },
      { label: '纯滞后有何特别', question: '为什么劳斯表难直接处理纯滞后 e^(-τs)，而频域判据却能天然包容它？' },
    ],
    '紧扣三法同源（1+GH=0）的动机作答，不提前剧透前测答案或后续校正综合方法。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与 3-6 / 3-7 / 3-10 衔接边界',
    'theory',
    ['梳理本讲四大能力目标', '明确与 3-7 高阶综合和 3-10 多例实验的分工'],
    [
      { label: '3-6 和 3-7 怎么分', question: '学完本讲的奈氏/Bode 判据与双裕度之后，3-7 会接着展开哪些综合对比？' },
      { label: '3-10 实验做什么', question: '哪些多穿越反例与三域映射核验将在 3-10 一体化课堂完成？' },
    ],
    '围绕四阶段路线图与课程边界答疑，不提前引入串联校正综合设计术语。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒（P1 前测）',
    'quiz',
    ['回溯 3-1 三阶劳斯稳定判据基础步骤', '回溯 2-3/2-4 一阶惯性环节特征频率幅相计算'],
    [
      { label: '劳斯表核查哪列', question: '列出三阶特征多项式劳斯表后，应当检查哪一列的符号条件？' },
      { label: '幅相怎么手算', question: '计算 1/(jω+1) 在指定角频率处的模值与相角应按哪两步求解？' },
    ],
    '严格防剧透：当前处于匿名先修前测环节，只提示通用列写方法与计算维度，绝不可透露题目数值范围、分贝值或答案字母。',
  ),
  'step-04': context(
    'step-04',
    '概略奈氏曲线、辐角原理与双稳定裕度定义',
    'theory',
    ['掌握低频 ν、高频 n-m 与 Re<0 负实轴穿越筛选', '理解 F=1+GH 平移与 R=P-Z', '掌握 ωc/γ 与 ωg/h/Kg 定义'],
    [
      { label: '为何要筛 Re<0', question: '令 Im[GH]=0 求出频率后，为什么还必须额外核验 Re[GH]<0？' },
      { label: 'P 包不包含虚轴', question: '在辐角原理 R=P-Z 中，开环原点积分极点要不要计入 P？' },
    ],
    '紧扣三行公式剧场与 1.1–1.3 要点，清晰说明 R 为逆时针净圈数及双裕度几何意义。',
  ),
  'step-05': context(
    'step-05',
    '常规奈氏判据、纯滞后临界时滞与虚轴极点补弧',
    'theory',
    ['掌握 Z=P-R=0 判据', '理解纯滞后 0≤τ<γ(rad)/ωc 半开区间', '掌握右半小圆顺时针 ν·90° 补弧正负穿越计数'],
    [
      { label: '补弧为何顺时针', question: 's 平面右半小圆自下而上避让原点极点，为什么在 ω≥0 奈氏图上画成顺时针 ν·90° 弧？' },
      { label: '临界等号算稳吗', question: '当纯滞后恰好取 τ=τ_crit 时，闭环系统属于渐近稳定还是临界边界？' },
    ],
    '结合图 3-6-1 清晰讲解常规判据、纯滞后旋转与 (-∞,-1) 穿越正负号。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：含虚轴极点补弧穿越计数与双裕度前提辨析',
    'quiz',
    ['按围线实际行进方向统计低频补线穿越', '识别双裕度稳定等价性的前置前提'],
    [
      { label: '补线方向怎么读', question: '判断 Bode 低频垂直补线穿越 -180° 的正负号时，应沿哪个方向读取？' },
      { label: '正双裕度够不够', question: '核查双裕度能否直接判定闭环稳定时，首要应先确认哪项开环属性？' },
    ],
    '严格防剧透：当前处于随堂单选快检阶段，只提示通用判别维度，严禁透露当前题目计数结果、不稳定结论或选项字母。',
  ),
  'step-07': context(
    'step-07',
    '三阶标杆全链路求解 vs 劳斯与根轨迹同源验算',
    'theory',
    ['手算标杆 K=4 负实轴截距、临界增益 Kmax=7 与双裕度', '验证频域、劳斯与根轨迹同源'],
    [
      { label: '截距 -K/7 怎么来', question: '三阶标杆 K/[s(0.5s+1)(0.2s+1)] 的低频渐近实部 -0.7K 和负实轴截距 -K/7 是怎样分别算出的？' },
      { label: '算 τ_crit 注意啥', question: '把相角裕度 γ=15.272° 代入 τ_crit=γ/ωc 时必须先做哪步单位换算？' },
    ],
    '紧扣标杆算例与劳斯 0<K<7 同源验算，清晰展示 K=4 的低裕度数值与 τ_crit≈0.1135 s。',
  ),
  'step-08': context(
    'step-08',
    '三阶标杆频域与时域三域实时实验台（4 拍实测）',
    'workspace',
    ['在实验台观察 K=2/4/7/9 下双裕度与阶跃超调的同步联动', '建立奈氏 (-1,j0) 逼近—命中—包围的直观图景'],
    [
      { label: 'K 翻倍有何变化', question: '对比 K=2 与 K=4，增益加倍后双裕度与阶跃超调分别怎样恶化？' },
      { label: 'K=7 时曲线在哪', question: '增益调至临界值 K=7 时，奈氏曲线、ωc 与 ωg 出现了什么重合特征？' },
    ],
    '紧扣实时增益 K 与奈氏/Bode/阶跃三域输出指标展开引导，帮助学生建立定量储备意识。',
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '对数频率稳定判据、补线分类与频域条件稳定',
    'theory',
    ['掌握 L(ω)>0 dB 频段穿越计数', '区分 ν=1/2/3 低频补线结果', '理解频域条件稳定 N=0'],
    [
      { label: 'ωg 为何不计入', question: '在标杆 K=4 的 Bode 图里，为什么 ωg=3.162 rad/s 处的 -180° 穿越不计入判稳穿越数？' },
      { label: '条件稳定咋形成', question: '开环无右半极点时，为什么调低增益反而可能导致系统由稳定变成失稳？' },
    ],
    '依托图 3-6-2 讲清蓝色阴影 L>0 dB 判定区、补线分类与条件稳定。',
  ),
  'step-10': context(
    'step-10',
    '相角与幅值双裕度联合判稳规范',
    'theory',
    ['牢记双裕度判稳的 P=0 与单穿越前提', '掌握 γ∈[30°,60°], Kg≥6 dB 经验推荐区间'],
    [
      { label: '为何不能单看 Kg', question: '如果幅值裕度很大（比如 12 dB）但相角裕度很小（如 5°），系统响应会怎样？' },
      { label: '推荐区间是充要吗', question: '工程推荐的 γ∈[30°,60°]、Kg≥6 dB 是判断稳定性的普遍充要条件吗？' },
    ],
    '强化双标齐备意识，澄清经验推荐标准与普遍稳定充要条件的界限。',
  ),
  'step-11': context(
    'step-11',
    '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本',
    'practice',
    ['理解双兼容条件加载与 margin() 输出含义', '掌握极点最大实部复核方法'],
    [
      { label: 'Gm 是分贝吗', question: '调用 [Gm,Pm,Wg,Wc]=margin(G4) 返回的 Gm 是线性倍比 h 还是分贝值 Kg？' },
      { label: '为何乘 pi/180', question: '计算 tau_crit 时为什么要先将 Pm 乘以 pi/180？' },
    ],
    '逐拍讲解条件加载、双裕度读取与 K=2,7,9 极点边界复核，对接 3-10 实操。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：裕度计算、补线计数与纯滞后上界',
    'quiz',
    ['独立求解新三阶系统的 ωg/h/Kg', '独立执行 II 型补线半次计数判稳', '独立计算纯滞后允许区间'],
    [
      { label: '幅值裕度怎么倒', question: '求出负实轴穿越截距之后，线性幅值裕度 h 与分贝值 Kg 应按什么步骤转换？' },
      { label: 'II 型端点怎么算', question: '处理 ω=0+ 恰落于 -180° 线上的补线计数时，应当检查哪两段贡献？' },
    ],
    '严格防剧透：本环节正在开展随堂后测综合评估，只能提示通用步骤与单位检查，绝不可透露当前试题得数、穿越数或答案字母。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与 3-7 / 3-10 衔接预告',
    'summary',
    ['收束 R=P-Z、补弧计数、双裕度规范与纯滞后上界四大板块', '建立向 3-7 与 3-10 跃迁的逻辑'],
    [
      { label: '本讲四条铁律', question: '学完奈氏与 Bode 判据后，平时做题和工程验收最该牢记哪四条准则？' },
      { label: '接下来 3-7 学啥', question: '经典五大分析基石就位后，3-7 与 3-10 会带我们解决哪些综合问题？' },
    ],
    '帮助学生把全课收拢为四象限行动框架，清晰预告 3-7 与 3-10。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit36StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_6_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit36StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_6_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_6StepAIContext = getUnit36StepAIContext;
export const getUNIT_3_6StepQuickQuestions = getUnit36StepQuickQuestions;
