import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_5_COURSE_META = {
  courseId: 'unit-3-5-zero-dynamic-improvement-v1',
  courseTitle: '3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析',
  courseDescription:
    '围绕 S/T 复恒等式、参数摄动与抗扰抑噪冲突、系统型别与两步误差计算、动态误差级数、扰动积分位置效应、串级快速副环及五大稳准折中工具构建工程分析链。',
  keyConcepts: [
    'Bode灵敏度函数',
    'S+T复恒等式',
    '有限摄动重算',
    '系统型别与误差系数',
    '动态误差级数',
    '扰动积分位置',
    '串级快速副环',
    'PI提型与滞后保型',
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
    courseId: UNIT_3_5_COURSE_META.courseId,
    courseTitle: UNIT_3_5_COURSE_META.courseTitle,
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

export const UNIT_3_5_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：为什么不能把前向增益拧到无穷大',
    'theory',
    ['认识提高增益无法同时解决参数摄动、负载扰动与传感噪声', '明确本讲三段式问题脉络'],
    [
      { label: '高增益有何代价', question: '当系统已经压低稳态偏差时，继续把前向增益大幅拉高会带来哪两类工程副作用？' },
      { label: '为何看扰动注入点', question: '同样是 I 型系统且闭环极点相同，为什么不同位置进来的负载扰动会有不同的稳态结果？' },
    ],
    '紧扣从 3-4 稳态跟踪偏差改善过渡到 3-5 多约束稳态精度分析的动机作答，不提前剧透前测题结论、答案或 3-6 频域判稳方法。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与 3-5 / 3-6 / 3-10 衔接边界',
    'theory',
    ['梳理本讲四大能力目标', '明确与 3-6 频域稳定判据和 3-10 读图实验的分工边界'],
    [
      { label: '3-5 与 3-6 怎么分工', question: '学完本讲的 S/T 约束与稳态误差之后，3-6 会接着解决哪类中频稳定性判定问题？' },
      { label: '3-10 实验做什么', question: '哪些全频段 S/T 读图与高阶串级交互验证将在 3-10 一体化课堂展开？' },
    ],
    '围绕四阶段路线图与课程边界答疑，严禁提前引入 3-6 频域稳定判据或非线性术语。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒（P1 前测）',
    'quiz',
    ['回溯 3-1 劳斯稳定判据基础步骤', '回溯 3-4 近原点偶极子对系统性质的基础影响'],
    [
      { label: '劳斯表检查步骤', question: '拿到三阶特征多项式时，列写劳斯表后应当核查哪一列的符号条件？' },
      { label: '偶极子检查维度', question: '判断串联补偿环节是否改变系统型别与直流增益时，应分别看分母与 s→0 处的哪两项特征？' },
    ],
    '严格防剧透：当前处于匿名先修前测环节，只提示通用列写方法与审题维度，绝不可透露当前前测题具体区间、倍数或答案字母。',
  ),
  'step-04': context(
    'step-04',
    'Bode 灵敏度函数、复恒等式、有限摄动与型别划分',
    'theory',
    ['掌握 S_G^F=S(s) 与 S_H^F=-T(s) 物理含义', '区分复恒等式 S+T≡1 与幅值相加、微元与有限大摄动', '辨明 E=R-HY、E\'=R/H-Y、E=HE\' 及尾一标准型系统型别 ν'],
    [
      { label: '为何传感漂移难自愈', question: '为什么说高环路增益能压低前向对象参数漂移，却无法靠自身修复反馈测量通道 H 的偏差？' },
      { label: '有限摄动为何不同', question: '标杆 C=9 下对象降 20% 时，为什么精确相对变化是 -2.439% 而不是小摄动线性值 -2.00%？' },
    ],
    '紧扣三行公式剧场推导，强调 |S|+|T| ≢ 1（过渡带可超 1）、大幅度摄动须用精确代数式重算，并明晰 E=HE\' 与原点重数型别 ν；不提前引入 3-6 频域稳定判据。',
  ),
  'step-05': context(
    'step-05',
    '抗扰—抑噪根本冲突与巡航/调速开闭环对比',
    'theory',
    ['理解低频高增益抗扰与高频滚降抑噪的分频段妥协', '识别高频 |CS| 噪声激励执行器及负载跌落 1/(1+K) 压缩'],
    [
      { label: '高频为何还磨损执行器', question: '高频段 |T| 已经滚降到很小保护了输出，为什么控制量噪声通道 |CS| 仍可能激振执行机构？' },
      { label: 'S(0)=0 为何仍有残差', question: '当对象自身含原点积分（如 P=1/s, C=1）时，为何输出端扰动归零而输入端常值扰动却仍留残差？' },
    ],
    '结合图 3-5-1(a)(b) 清晰解析频域冲突与巡航/调速负载跌落对比。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：系统型别与静态误差系数辨析',
    'quiz',
    ['独立化写开环尾一标准型并判定原点极点重数', '独立计算给定典型输入对应的有限静态误差系数'],
    [
      { label: '尾一化检查步骤', question: '把开环传递函数整理成时间常数尾一标准型时，分母非零因子的常数项应怎么处理？' },
      { label: '型别与阶次区分', question: '确定系统型别时，应当数开环传函的哪类极点重数，而不是分母总阶次？' },
    ],
    '严格防剧透：当前处于随堂单选快检阶段，只提示通用化简步骤，严禁透露当前题目数值、型别结果或选项字母。',
  ),
  'step-07': context(
    'step-07',
    '两步误差计算法、动态级数与 PI / 滞后补偿对照',
    'theory',
    ['牢记先劳斯判稳、再验 sE(s) 解析性的两步稳态误差法则', '对比动态误差级数收敛域以及 PI 提型与滞后保型补偿'],
    [
      { label: '为何必须先劳斯判稳', question: '若不先确认 II 型控制器的闭环特征根都在左半平面，直接查稳态误差表有什么根本风险？' },
      { label: '滞后和 PI 怎么选', question: '滞后补偿 9(s+1)/(s+0.1) 与 PI 补偿 9(s+1)/s 在型别改变与稳态误差上各自有什么取舍？' },
    ],
    '结合双栏对照与标杆算例阐明两步判稳、泰勒收敛半径 |s|<10 及任何低频补偿实施后均须重验稳定性。',
  ),
  'step-08': context(
    'step-08',
    '远洋船舶定速巡航工程权衡实验台（4 拍实测）',
    'workspace',
    ['在船舶实验台实测纯比例 K 在抗风（K≥9.5）与限噪（K≤6.0）之间的互斥冲突', '验证可测扰动前馈配合温和反馈 K=4.5 可同时达标'],
    [
      { label: '单 K 为何无法双达标', question: '从实验台的逆风掉速和噪声指令突变两条线看，为什么单纯靠增大或减小比例增益 K 找不到交集？' },
      { label: '前馈如何协助反馈破局', question: '切换到可测扰动前馈加温和反馈 K=4.5 后，抗风掉速与噪声 Δu 是各自怎样同时压到限值内的？' },
    ],
    '紧扣实时模式 (shipMode) 与反馈增益 K 的实际输出指标展开引导，提醒本实验台为独立船舶定速教学模型（有别于讲义归一化 1/(s+1) 标杆）。',
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '扰动稳态误差与积分环节位置效应',
    'theory',
    ['理解同极点同型别下上游 G1 与下游 G2 积分的稳态残差分化', '识别反馈通道 H 串积分引起的参考跟踪畸变风险'],
    [
      { label: '上游下游为何不同', question: '系统甲 G1=9/s 与系统乙 G2=1/[s(s+1)] 的特征方程相同，为什么对中间注入的负载扰动表现完全不同？' },
      { label: '反馈串积分有何后果', question: '如果把积分环节放到反馈测量通道 H(s) 里，虽然扰动输出归零，参考跟踪坐标会发生什么问题？' },
    ],
    '依托图 3-5-2(a) 与 E\'/D=-G2/(1+G1G2) 解析清楚上下游积分本质差别。',
  ),
  'step-10': context(
    'step-10',
    '主副回路串级抗扰与稳准折中工程权衡',
    'theory',
    ['掌握快速比例副环抑制二次扰动的三大前提与 0.361→0.033 实测', '理解外环稳定增益窗口拓宽与五大稳准折中工具'],
    [
      { label: '串级为何拓宽稳定窗', question: '为什么加入 Ki=9 的快速比例副环后，外环积分增益的稳定范围能从 0<k<11 拓宽到 0<k<101？' },
      { label: '串级需满足哪些前提', question: '工程里并不是随便套个内环就有效，串级副环设计必须满足哪三项先决条件？' },
    ],
    '依托图 3-5-2(b) 讲清时间常数压缩 10 倍、二次扰动峰值骤降逾 10 倍及外环稳定窗口拓宽（避免使用未学频域稳定裕度词）。',
  ),
  'step-11': context(
    'step-11',
    '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本',
    'practice',
    ['理解双兼容条件加载及先赋变量再取末值的写法', '掌握 10 行脚本对四组核心理论结论的数值互校'],
    [
      { label: '为何先赋变量 eu/ed', question: '为什么脚本不直接写 step(...)(end)，而要先保存到变量 eu、ed 再读取末尾元素？' },
      { label: '脚本如何核验串级峰值', question: '第 6–9 行中含 1/(0.01s+1) 的表达式体现了串级内环的哪项预标定处理？' },
    ],
    '按三段高亮节奏讲解双兼容实现与四组实测输出，衔接 3-10 一体化实验。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：有限摄动、扰动积分位置与低频补偿',
    'quiz',
    ['独立计算新对象的闭环负载跌落与大幅度有限摄动变化', '独立分辨不同通道结构下的稳态误差与低频补偿复核步骤'],
    [
      { label: '有限摄动求解步骤', question: '遇到较大幅度对象增益漂移时，应先写出名义与摄动后的哪两个闭环代数表达式再作对比？' },
      { label: '补偿方案核查维度', question: '对比两类低频补偿模块时，应当依次检查哪几项结构性质与必做验证步骤？' },
    ],
    '严格防剧透：本环节正在开展随堂后测综合评估，只能提示通用代数步骤与检查维度，绝不可透露当前试题得数、残差、型别或正确选项字母。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与 3-6 频域判稳 / 3-10 读图实验衔接预告',
    'summary',
    ['收束 S/T 约束、型别与两步误差、积分位置与串级、稳准折中四大板块', '建立向 3-6 频域判稳与 3-10 一体化实验跃迁的逻辑'],
    [
      { label: '本讲四条工程铁律', question: '离开本课时面对稳态精度与抗扰抑噪设计应当带走哪四条最核心的准则？' },
      { label: '下一讲 3-6 解决什么', question: '既然低频要高、高频要低，下一讲 3-6 将如何在中频交越区利用开环频率响应判定闭环稳定性？' },
    ],
    '帮助学生把全课收拢为四象限行动框架，同时清晰预告 3-6 与 3-10。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit35StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_5_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit35StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_5_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_5StepAIContext = getUnit35StepAIContext;
export const getUNIT_3_5StepQuickQuestions = getUnit35StepQuickQuestions;
