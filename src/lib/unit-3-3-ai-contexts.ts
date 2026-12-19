import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_3_COURSE_META = {
  courseId: 'unit-3-3-root-locus-rules-v1',
  courseTitle: '3-3：闭环零极点效应、主导极点近似与失效反例三步闭环',
  courseDescription:
    '解析附加实极点低通平滑、s 平面可行靶区映射、左右半闭环零点正反导数分解与偶极子红线，贯通尾一保静增益降阶三步闭环与三大失效反例。',
  keyConcepts: [
    '附加负实极点',
    '左半闭环零点',
    '右半零点逆响应',
    '偶极子留数相消',
    '闭环主导极点三步闭环',
    '尾一保静增益降阶',
    's 平面可行靶区',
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
    courseId: UNIT_3_3_COURSE_META.courseId,
    courseTitle: UNIT_3_3_COURSE_META.courseTitle,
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

export const UNIT_3_3_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：高阶闭合零极点共存下二阶降阶何时可行与何时失效',
    'theory',
    ['理解高阶系统直接套用 2-3 二阶公式可能面临的零点与留数失效风险', '建立低阶预测—完整校核—反例警觉三步闭环总体框架'],
    [
      { label: '为何不能直接套二阶', question: '已经在 3-2 画出全部闭环极点之后，直接找最慢极点套用二阶公式会遗漏什么因素？' },
      { label: '三步闭环干什么', question: '本讲提出的“预测—校核—反例”三步闭环各自解决什么工程问题？' },
    ],
    '围绕从 3-2 全部闭环零极点走向 3-3 安全等效降阶的教学动机作解释，不提前泄露 3-4 开环加校正零极点结论。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与 3-3 / 3-4 / 3-8 衔接边界',
    'theory',
    ['明确本讲四大核心能力目标', '区分 3-3（给定闭环零极点降阶分析）与 3-4（开环加零极点重塑根轨迹）的边界'],
    [
      { label: '3-3 与 3-4 区别', question: '3-3 研究闭环零极点效应，与下一讲 3-4 研究附加开环零极点之间是如何分工的？' },
      { label: '如何学好三大反例', question: '为什么学完主判据之后还要专门研究三大失效反例？' },
    ],
    '仅做课程目标导览与单元分工界定，不剧透后续具体题解。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒：标准二阶指标与闭环零点构成',
    'quiz',
    ['激活 2-3 标准欠阻尼二阶峰值与调节时间关系', '回溯 3-2 闭环传递函数参考通道中闭环零点的分子来源'],
    [
      { label: 'ωd 与峰值时间', question: '如何区分无阻尼自然频率 ωn 与阻尼振荡频率 ωd 在峰值时间计算里的角色？' },
      { label: '闭环零点找哪项', question: '通分写 Φ(s)=G/(1+GH) 时，前向通路与反馈通路的零极点谁留在闭环分子里？' },
    ],
    '严格防剧透：只讲标准公式含义与通分方法，严禁输出当前两道前测题的选项字母或计算得数。',
  ),
  'step-04': context(
    'step-04',
    '时域指标约束向复 s 平面极点可行靶区几何映射',
    'theory',
    ['将超调上限、调节时间与峰值时间翻译为锥角、实部垂线与水平双带', '识别二阶近似标尺的适用前提'],
    [
      { label: '峰值时间不等号', question: '为什么要求峰值时间 tp<=t_pmax 时，极点虚部必须满足 |Im(s)|>=π/t_pmax 而不是小于等于？' },
      { label: '2% 与 5% 怎么选', question: '如果工程指标给出 2% 误差带调节时间而非 5%，实部垂线分子应调整为多少？' },
    ],
    '逐行剖析三条可行域边界方程及其物理直觉，帮助学生理解为何三条约束交集成左侧开放楔形靶区。',
  ),
  'step-05': context(
    'step-05',
    '附加闭环负实极点低通迟滞与 s 平面可行靶区实图',
    'theory',
    ['理解 p/(s+p) 等效指数滤波核削减超调与拖慢响应的物理机制', '严格区分“快衰减”与“小留数”这两个概念'],
    [
      { label: '为何减超调变慢', question: '保持直流增益为 1 串入负实极点 -p 之后，为什么既降低超调又拖延了峰值时间？' },
      { label: '快衰减不等小留数', question: '满足 p>=5ζωn 时实极点自身衰减很快，为什么仍可能造成明显的二阶近似误差？' },
    ],
    '结合图 3-3-1(a)(b) 解释负实极点滤波作用与 p=2/5 曲线趋势，点明留数与高频衰减检查的必要性。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：s 平面极点可行靶区与附加实极点效应判定',
    'quiz',
    ['独立换算可行靶区三不等式', '独立判断附加左半实极点对阶跃超调及响应快慢的影响'],
    [
      { label: '实部与虚部怎么换算', question: '知道调节时间与峰值时间上限后，该套用哪两个核心参数估算式去写不等式？' },
      { label: '滤波环节效应方向', question: '低通平滑因子 p/(s+p) 会让原始阶跃波形的前沿变得更陡峭还是更平缓？' },
    ],
    '本环节属于匿名快检阶段，只提示可行域三边界的换算公式结构与一阶低通平滑概念，严禁输出任何具体边界算例数值或正确选项提示。',
  ),
  'step-07': context(
    'step-07',
    '左右半闭环零点机理与偶极子留数相消红线',
    'theory',
    ['推导 c0 ± (1/z)c0\' 分解式，辨清左半超调放大与右半非最小相位逆响应', '牢记候选偶极子留数校验条件与两条工程硬红线'],
    [
      { label: '右半零点为何先下冲', question: '为什么叠加右半零点时，阶跃响应在 t=0+ 会先朝着目标终值的反方向跌下去？' },
      { label: '偶极子两条红线', question: '为什么工程中严禁对右半零极点做偶极子对消，也不随意删除极近原点的偶极子？' },
    ],
    '结合虚假水位与飞机舵面事例解释非最小相位逆响应，并讲透偶极子留数双因子结构与硬红线。',
  ),
  'step-08': context(
    'step-08',
    '闭环零点与阻尼实时实验台：前冲放大与阻尼抑振实测',
    'workspace',
    ['在闭环零极点实时实验台观测左半零点 z 逼近虚轴时超调的剧烈爬升', '体会配合提高阻尼比 ζ 在维持快速起跳的同时压回超调'],
    [
      { label: '零点靠虚轴怎么变', question: '极点阻尼比不变却把左半零点 z 从 10 挪近到 1.4 时，为何超调会从 16.7% 跃升到约 45%？' },
      { label: '怎兼顾速度与超调', question: '存在近虚轴左半闭环零点 z=1.4 时，通过把极点阻尼比调到 ζ=0.85 如何兼顾快与稳？' },
    ],
    '结合实验台实时 (z, zeta) 参数与上升/峰值/超调数据解释导数前冲与极点阻尼协同作用；严禁引入未学习的频域裕度术语。',
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '深度对比：高阶尾一保静增益降阶闭环 vs 首一直接硬删陷阱',
    'theory',
    ['掌握将远端因子及偶极子转为尾一时间常数型以严格保持 Φr(0)=Φ(0) 的操作步骤', '完成四阶标杆预测与完整仿真校核对比'],
    [
      { label: '如何算稳态补偿', question: '删去远端快极点 (s+p) 与快零点 (s+z) 时，为什么必须分别补乘 1/p 与 z？' },
      { label: '首一误删错在哪', question: '如果在首一零极点型直接划去 (s+9.6)(s+30) 与 (s+9)(s+16) 而照抄前向系数，稳态值会发生什么严重错误？' },
    ],
    '对照图 3-3-2(a) 讲透尾一保静增益法则与先校验 Φ(0) 的自检技巧。',
  ),
  'step-10': context(
    'step-10',
    '三大典型失效反例边界剖析（近主导零点、5×强留数、弱分离）',
    'theory',
    ['认识 <0.1 间距贴近主极点、5 倍实部比下高振荡大留数、时间尺度未充分分离三类失效机制', '确立完整模型仿真校核的工程必要性'],
    [
      { label: '为何 0.097 间距不能删', question: '反例 1 中共轭零极点相对间距只有 0.097<0.1，为何仍既不能一阶略去又不能忽略零点？' },
      { label: '反例 2 降约 52.54 百分点', question: '反例 2 满足 5 倍实部距离，究竟是哪两项定量指标让真实超调远远低于二阶预测的 73.04%？' },
    ],
    '用全平面欧氏距离与部分分式留数本质剖析三大反例，破除死背 5 倍和 0.1 经验数字的误区。',
  ),
  'step-11': context(
    'step-11',
    '软件实操预览：MATLAB 与 GNU Octave 双兼容三步校核脚本',
    'practice',
    ['掌握条件加载 control 包及 fprintf 双平台输出规范', '用脚本同时完成四阶标杆校验与反例 2 数值复现'],
    [
      { label: '为何用 OCTAVE_VERSION', question: '脚本首行加入 exist(\'OCTAVE_VERSION\', \'builtin\') 判断与改写 fprintf 是为了解决什么兼容性问题？' },
      { label: '如何看脚本输出对比', question: '脚本打印的标杆峰值与反例 2 超调两组数字，分别印证了本讲哪两条关键结论？' },
    ],
    '逐段讲清 11 行双兼容脚本功能及在本地复现完整校核的习惯，综合实操对比留待 3-8。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：零点红线、保增益降阶与失效反例识别',
    'quiz',
    ['综合检验闭环零点作用规律及偶极子工程禁区辨识能力', '综合检验高阶系统保静态增益简化及边界反例结构归因能力'],
    [
      { label: '保直流增益通则', question: '从高阶首一传函化简出等效低阶模型时，保证稳态终值不变的核心代数动作是什么？' },
      { label: '简化失效怎么查', question: '面对满足表面几何距离比却依然显著失真的高阶算例，该从哪几个角度复核有效性？' },
    ],
    '严格防剧透：当前处于随堂后测评估环节，只能讲解思考通则与代数流程，绝不可给出答案选项字母或最终系数得数。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与 3-4 开环零极点重构 / 3-8 实战衔接预告',
    'summary',
    ['系统收束“效应机理—靶区映射—尾一降阶—反例警觉”四象限知识结构', '承接下一讲 3-4 开环加校正零极点如何重塑根轨迹'],
    [
      { label: '本讲四条带走清单', question: '离开课堂时最必须记牢的四条零极点与简化核查法则是什么？' },
      { label: '下一讲 3-4 展望', question: '明确闭环零极点作用之后，下一讲 3-4 将重点解决控制器如何主动调节轨迹与结构的什么问题？' },
    ],
    '帮助学生把本讲内容串联成完整三步闭环思维，同时清晰引出 3-4 与 3-8 的衔接方向。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit33StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_3_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit33StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_3_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_3StepAIContext = getUnit33StepAIContext;
export const getUNIT_3_3StepQuickQuestions = getUnit33StepQuickQuestions;
