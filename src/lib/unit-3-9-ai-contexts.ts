import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_9_COURSE_META = {
  courseId: 'unit-3-9-cross-domain-mapping-lab-v1',
  courseTitle: '3-9 实验：零点改善、局部负反馈与 Car Lab 平衡内环挑战',
  courseDescription:
    '围绕四版本分离工况对照、RHP 非最小相位零点双向分析与归一化 Car Lab 平衡内环镇定挑战（P=1, R_CCW=1, γ>30°），打通零极点结构、控制代价与频域包围判稳。',
  keyConcepts: ['四版本分离工况', '误差 PD', '测速局部负反馈', '串联超前', 'RHP 非最小相位零点', 'Car Lab 平衡内环'],
} as const;

function context(
  stepId: string,
  topic: string,
  pageType: AIContextConfig['pageType'],
  learningObjectives: string[],
  tools: AIContextConfig['tools'],
  quickQuestions: Array<{ label: string; question: string }>,
  systemPromptExtension: string,
  antiSpoiler = false,
): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_3_9_COURSE_META.courseId,
    courseTitle: UNIT_3_9_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'X',
    tools,
    quickQuestions,
    systemPromptExtension: antiSpoiler
      ? `[防剧透模式] ${systemPromptExtension} 严禁直接给出正确选项、具体答案数值或后续幕次揭晓结论。`
      : systemPromptExtension,
  };
}

export const UNIT_3_9_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：速度、代价与开环失稳',
    'theory',
    ['明确三项递进综合实验主线', '理解采用两套分离工况的动机'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '为什么要做两套工况', question: '为什么比较误差 PD 与测速反馈时，要将单位阶跃和平滑给定分开测试？' },
      { label: '本课衔接位置', question: '3-9 在单元 3 中扮演什么角色？' },
    ],
    '只解释实验动机与问题主线，不提前泄露 35.5%、2.072 s、Kp>1 或 R_CCW=1 等实验答案。',
  ),
  'step-02': context(
    'step-02',
    '实验目标与归一化模型边界',
    'theory',
    ['建立四阶段实验路线图', '区分归一化教学模型与实车约束'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '教学模型边界', question: '归一化 Car Lab 模型与实际平衡小车平台有哪些关键差异？' },
    ],
    '强调线性教学模型的适用边界，不提前给出后续测验与实验结果数值。',
  ),
  'step-03': context(
    'step-03',
    '先修前测：极点实部与开环极点计数',
    'quiz',
    ['核对二阶欠阻尼共轭极点实部决定因素', '准确分解分母数出开环右半极点'],
    ['provide_guidance'],
    [
      { label: '求根公式提示', question: '二阶特征方程 s²+2s+K=0 在 K>1 时，实部由哪一项决定？' },
    ],
    '仅提示解题思路，不直接透露选项字母或答案数值。',
    true,
  ),
  'step-04': context(
    'step-04',
    '四版本传函与一般镇定边界推导',
    'theory',
    ['区分两级对齐基准', '推导 P(s)=b/(s²-a²) 的镇定充要条件'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '为何纯比例无法移出 -0.5', question: '为什么纯比例控制下 P(s)=1/[s(s+1)] 的极点实部被锁在 -0.5？' },
      { label: 'Car Lab 镇定条件', question: 'bKp>a² 与 bKd>0 各自对应什么物理作用？' },
    ],
    '讲解闭环传递函数分子零点差异与劳斯稳定充要条件。',
  ),
  'step-05': context(
    'step-05',
    '图 3-9-1 精读：两套分离工况',
    'theory',
    ['读出图 3-9-1 三幅子图的观察线索', '不提前剧透误差带调节时间反转结论'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '平滑给定导数', question: '为什么 r(t)=1-e^-t 可以避免理想微分冲激伪影？' },
    ],
    '引导观察子图 (a)(b)(c) 的曲线与 ±5% 误差带位置，不要提前揭晓 2.983 s vs 2.072 s。',
  ),
  'step-06': context(
    'step-06',
    '随堂预测：同极点误差带收稳顺序',
    'quiz',
    ['结合误差带定义预测 PD 与测速反馈的调节时间关系'],
    ['provide_guidance'],
    [
      { label: '误差带定义', question: '±5% 调节时间看的是首次穿越 0.95 还是最后一次进入带内？' },
    ],
    '只解释误差带调节时间定义，禁止提前给出选项或数值答案。',
    true,
  ),
  'step-07': context(
    'step-07',
    '四版本全指标揭晓与峰值降幅',
    'theory',
    ['核对表 3-9-1 全指标', '解释左半零点对超调与控制量峰值的双重影响'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '为何 PD 调节更慢', question: '为什么 PD 峰值时间更短，但在 ±5% 误差带下却比测速反馈慢了约 0.91 s？' },
      { label: '串联超前的代价', question: '超前控制器自身极点 -11 与闭环附加极点 -10 分别起什么作用？' },
    ],
    '结合表 3-9-1 数值剖析参考通道零点与控制量代价（直降 35.5%）。',
  ),
  'step-08': context(
    'step-08',
    'Car Lab 实时频域实验台',
    'workspace',
    ['观察比例因子 k 扫描下 R_CCW=0→1 跳变', '识别 γ=30° 边界'],
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
    [
      { label: 'k=0.50 为何不达标', question: 'k=0.50 时闭环极点已在左半平面，为什么仍未通过合格线？' },
      { label: '与测速反馈及扰动恢复的区别', question: '实验台里的单位反馈等效阶跃 T_lab(s) 与实际测速参考通道及步骤 3 扰动恢复有何区别？' },
    ],
    '解释 proportion-scaling k（Kp=3k, Kd=2k）、Nyquist 逆时针包围与 γ=30° 门槛；说明台内为单位反馈等效回路 T_lab(s)=k(2s+3)/(s²+2ks+3k-1)（k=1 超调约 9.75%），与测速参考通道 3k/(s²+2ks+3k-1)（4.32%）阶跃不同但共享特征方程、L_car、ωc 与 PM，亦区别于步骤 3 扰动恢复 θ(t)。',
  ),
  'step-09': context(
    'step-09',
    'RHP 非最小相位零点双向对照',
    'theory',
    ['对比固定极点逆响应恶化', '推导开环 0<K<z 与截止频率上限收缩'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '为什么不能靠加增益', question: '开环含右半零点时，为什么提高增益反而导致失稳？' },
    ],
    '结合图 3-9-2(c) 讲解固定闭环极点与开环通道两条分析脉络。',
  ),
  'step-10': context(
    'step-10',
    'Car Lab 三步可核验提交工作流',
    'practice',
    ['完成同参三步提交清单', '守住归一化线性模型边界'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '同参要求', question: '为什么步骤 3 必须沿用步骤 2 提交的同一组 (Kp, Kd)？' },
    ],
    '按教师控节奏三步记录工作流协助学生核对自查项，不代做完整参数提交。',
  ),
  'step-11': context(
    'step-11',
    'MATLAB / Octave 双兼容核心脚本',
    'practice',
    ['理解真有理 impulse() 复算平滑给定控制量', '核对六项终端输出'],
    ['explain_concept', 'provide_guidance'],
    [
      { label: '为何用 impulse()', question: '为什么脚本里用 impulse() 而不是 lsim() 计算平滑给定控制量？' },
    ],
    '逐行讲解 10 行双兼容核心脚本与 OCTAVE_VERSION 环境判断。',
  ),
  'step-12': context(
    'step-12',
    '独立迁移后测（3 题新工况）',
    'quiz',
    ['迁移验证 P=1/[s(s+2)]、RHP z=6/3/1.5 与 P=2/(s²-4)'],
    ['provide_guidance'],
    [
      { label: '如何检查 Routh 上界', question: '推导 L_R(s)=K(1-s/z)/[s(s+2)] 稳定上界时，特征方程一次项是什么？' },
    ],
    '仅提供列式与检验方法提示，禁止泄露后测答案选项或最终数值。',
    true,
  ),
  'step-13': context(
    'step-13',
    '四象限全景总结与 3-10 衔接',
    'summary',
    ['收束三项综合实验判据', '完成课后快测并衔接 3-10'],
    ['summarize_takeaways', 'explain_concept'],
    [
      { label: '如何衔接 3-10', question: '本课积累的零极点与频域判稳经验怎样带入 3-10？' },
    ],
    '帮助学生梳理四象限要点、提示完成讲义末尾的课后随堂核对题并预告 3-10。',
  ),
};

export function getUnit39StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_9_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit39StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_9_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_9StepAIContext = getUnit39StepAIContext;
export const getUNIT_3_9StepQuickQuestions = getUnit39StepQuickQuestions;
