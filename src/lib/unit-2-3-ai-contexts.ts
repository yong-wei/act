import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_2_3_COURSE_META = {
  courseId: 'unit-2-3-frequency-response-bode-intro-v1',
  courseTitle: '2-3：典型输入、一阶 3T 与二阶欠阻尼阶跃响应',
  courseDescription:
    '围绕四类典型测试输入与五大阶跃动态指标、一阶 3T/4T 及微积分同构律、二阶极点几何（cosβ=ζ）与欠阻尼定量计算、黑箱 FOPDT/二阶反推与 PD/测速负反馈结构对照开展教学。',
  keyConcepts: [
    '典型测试信号',
    '阶跃动态性能指标',
    '一阶 3T/4T 与微积分同构律',
    '二阶阻尼分区与极点几何',
    '欠阻尼定量公式',
    'FOPDT 拐点切线辨识',
    '串联 PD vs 测速负反馈',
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
    courseId: UNIT_2_3_COURSE_META.courseId,
    courseTitle: UNIT_2_3_COURSE_META.courseTitle,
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

export const UNIT_2_3_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '回到时间轴——从传递函数走向动态标尺',
    'theory',
    ['理解将 s 域传递函数系数翻译为时间轴指标的工程必要性'],
    [
      { label: '为何回看时域', question: '拿到闭环传递函数之后，工程师为什么还必须看阶跃响应曲线？' },
      { label: '本讲主线', question: '这节课从典型输入信号到阻尼改善对照是怎么一步步串联起来的？' },
    ],
    '仅作定位导引，不剧透具体计算细节或下单元高阶近似内容。',
  ),
  'step-02': context(
    'step-02',
    '本讲学习目标：时域标尺、一二阶规律与结构取舍',
    'theory',
    ['明确本讲四大能力目标与知识边界'],
    [{ label: '知识边界', question: '本讲学完标准一二阶基准后，哪些内容会留到后续单元展开？' }],
    '聚焦学习目标边界澄清。',
  ),
  'step-03': context(
    'step-03',
    '前测直觉诊断：一二阶环节特征参数回顾',
    'quiz',
    ['巩固 2-2 一阶时间常数与二阶参数标准读数'],
    [
      { label: '一阶传函结构', question: '在 2-2 已学的标准一阶惯性环节 1/(Ts+1) 中，时间常数 T 与静态增益各自对应传递函数的哪个特征项？' },
      { label: '二阶标准形式', question: '把一般二阶传递函数整理为标准形式时，分母各项应如何与自然频率和阻尼比概念建立对照？' },
    ],
    '仅依托 2-2 先修作中性提示，严禁泄露选项字母或具体题解数值。',
  ),
  'step-04': context(
    'step-04',
    '典型测试信号与一阶 3T/4T 及微积分同构律',
    'theory',
    ['区分典型输入及瞬态/稳态分解', '掌握一阶 3T/4T 刻度与斜坡偏差 e_ss=T'],
    [
      { label: '为何选阶跃', question: '四种典型测试外作用里，工程上为什么最常用单位阶跃 1(t) 作基准？' },
      { label: '斜坡偏差原因', question: '一阶系统跟随斜坡输入时为什么总是慢整整 T 秒，能靠改时间常数清零吗？' },
    ],
    '强调零初值与因果输入是微积分同构律的前提。',
  ),
  'step-05': context(
    'step-05',
    '随堂快检 1：一阶系统时间尺度与斜坡跟踪偏差',
    'quiz',
    ['检验标准一阶环节在典型输入下的时域定量分析思路'],
    [{ label: '特征量对照', question: '分析一阶系统分别面对阶跃输入和斜坡输入时，通常需要核对哪些关键时域特征量或定义式？' }],
    '仅作一般公式回顾启发，严禁说出本题答案数值或选项字母。',
  ),
  'step-06': context(
    'step-06',
    '五大动态指标定义、二阶四类阻尼区与设计基准地位',
    'theory',
    ['区分五大指标首次到达原则', '掌握二阶极点几何（cosβ=ζ）与基准地位'],
    [
      { label: 'tr 定义差异', question: '为什么欠阻尼系统和一阶/过阻尼系统的上升时间 t_r 起点终点定义不一样？' },
      { label: '二阶为何作基准', question: '工业设备大多有三阶甚至更高阶动态，为什么教材和工程总把二阶作为基准？' },
    ],
    '重点澄清复平面射线角 β 与阻尼比 ζ 的三角关系及 0.707 折中物理含义。',
  ),
  'step-07': context(
    'step-07',
    '二阶极点与动态指标实时交互实验台',
    'workspace',
    ['直观建立 s 平面极点几何迁移与阶跃波形演化对应直觉'],
    [
      { label: '沿射线拖拽', question: '把复极点沿过原点的固定斜率射线向外拖动时，超调量和峰值时间各怎么变？' },
      { label: '过阻尼变慢原因', question: '把阻尼比推高到 ζ>1 之后完全没超调了，为什么调节时间反而可能拉长？' },
    ],
    '指导学生在左图直接拖拽极点与调 ζ 滑块对比四档响应，解释实验台 ±2% 实时刻度与讲义 ±5% 近似差异。',
  ),
  'step-08': context(
    'step-08',
    '欠阻尼定量指标公式推导、斜坡偏差与非零初值',
    'theory',
    ['理解 σ% 中 ω_n 相消机理与 ±5%/±2% 调节时间公式', '理解斜坡与超调矛盾及非零初值响应'],
    [
      { label: '超调与 ωn 无关', question: '在公式推演里，为什么自然频率 ω_n 没有出现在最大超调量 σ% 的表达式中？' },
      { label: '经验 vs 实测', question: '为什么 3.5/(ζω_n)、包络保证时间与实际曲线入带时间会有轻微差距？' },
    ],
    '点清无零点二阶假设的适用条件，不要误套用到含闭环零点系统。',
  ),
  'step-09': context(
    'step-09',
    '随堂快检 2：无零点欠阻尼二阶系统定量计算',
    'quiz',
    ['检验规范参数拆解与欠阻尼公式代入精度'],
    [{ label: '手算步骤提示', question: '面对一个具体二阶闭环传函求指标时，拆解 ω_n、ζ 和 ω_d 的标准先后顺序是什么？' }],
    '只提供通用三步拆解引导，严禁输出本题任何数值或正确选项字母。',
  ),
  'step-10': context(
    'step-10',
    '黑箱阶跃辨识与 PD / 测速负反馈结构对照',
    'theory',
    ['掌握 FOPDT 拐点切线法与二阶反推', '透彻分辨串联 PD 与测速反馈同特征式下的性能差异'],
    [
      { label: '为何必须拐点', question: 'FOPDT 切线法为什么要特意寻找升温速率最大的拐点，而不是随便连接两测量点？' },
      { label: '同极点不同超调', question: '串联 PD 与测速反馈极点完全相同，为什么超调和斜坡跟踪精度却拉开差距？' },
    ],
    '围绕“闭环零点”与“等效开环速度增益 K_v”双主线解释结构决定性能的规律。',
  ),
  'step-11': context(
    'step-11',
    '工具箱验证：PD 闭环零点效应与测速反馈对比脚本',
    'practice',
    ['掌握 feedback 构建内环与借助 1/s 积分求斜坡响应方法'],
    [
      { label: '构造斜坡输入', question: '脚本里为什么用 ramp=tf([1],[1,0]) 串联闭环后调 step() 就能得到斜坡响应？' },
      { label: '内外环拼装逻辑', question: '第 4–5 行里 feedback 嵌套调用先后是怎么对应测速局部内环结构的？' },
    ],
    '紧扣脚本实测数据与手算表 2-3-1 的对应校验关系进行答疑。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：同构规律、二阶非零初态与阻尼取舍',
    'quiz',
    ['综合验收时域动态与稳态全部核心机理'],
    [{ label: '复习方向', question: '区分串联 PD 与测速负反馈时，最关键要核查哪三项结构特征？' }],
    '后测作答阶段仅提供一般性方法核对提示，严禁透露选项或计算结论。',
  ),
  'step-13': context(
    'step-13',
    '本讲知识总结与下一讲频率特性预告',
    'summary',
    ['收束时域度量衡并衔接 2-4 正弦稳态与频率特性'],
    [{ label: '衔接 2-4 频域', question: '研究完阶跃和斜坡之后，为什么下一讲要改用正弦波来探测控制系统的频率特性？' }],
    '自然衔接 2-4 时频因果与渐近稳定前提。',
  ),
};

export function getUnit23StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_2_3_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit23StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_2_3_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_2_3StepAIContext = getUnit23StepAIContext;
export const getUNIT_2_3StepQuickQuestions = getUnit23StepQuickQuestions;
