import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_10_COURSE_META = {
  courseId: 'unit-3-10-three-domain-synthesis-and-co2-v1',
  courseTitle: '3-10 综合实验：闭环频域指标、三频段塑造与三域映射收束',
  courseDescription:
    '建立闭环谐振峰值与带宽指标、高阶经验换算桥梁、低中高三频段塑造与 S/T 水床约束，实测高频弹性模态失稳反例并完成考核 4 CO2 参数盒摄动轻量留痕。',
  keyConcepts: ['闭环谐振峰值Mr', '闭环带宽ωb', '高阶经验换算', '开环三频段塑造', '弹性模态权衡', 'CO2 参数摄动'],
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
    courseId: UNIT_3_10_COURSE_META.courseId,
    courseTitle: UNIT_3_10_COURSE_META.courseTitle,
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

export const UNIT_3_10_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：三域映射收束',
    'theory',
    ['明确本实验四个综合工程问题', '衔接统一三阶航向标杆模型'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '为什么要做三域联动', question: '相比单一视图命令，三域联动窗口能帮助建立什么工程直觉？' }],
    '只介绍综合实验背景与问题链，不提前泄露临界增益、首败阈值或测验答案。',
  ),
  'step-02': context(
    'step-02',
    '实验目标与四阶段路线',
    'theory',
    ['梳理四阶段实验目标与考核 4 边界'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '与第 4 单元的衔接', question: '本课积累的三域同源指纹如何服务第 4 单元综合设计？' }],
    '强调经验式与简化模型的复核边界。',
  ),
  'step-03': context(
    'step-03',
    '先修前测：二阶谐振与 S+T 恒等式',
    'quiz',
    ['辨析标准二阶谐振条件', '区分复数恒等式 S+T≡1 与模值求和'],
    ['provide_guidance'],
    [{ label: '复数和提示', question: '两个复数相加等于 1 时，它们的模长之和一定等于 1 吗？' }],
    '仅提供概念辨析提示，不直接给出选项字母。',
    true,
  ),
  'step-04': context(
    'step-04',
    '闭环频域指标、经验式与弹性模态公式',
    'theory',
    ['区分二阶闭式与高阶经验式', '写出五阶含弹性模态开环传函'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '经验公式能直接当等式吗', question: '为什么定参后仍需回到完整高阶模型复核？' }],
    '推导闭环指标定义、经验换算式与五阶特征方程。',
  ),
  'step-05': context(
    'step-05',
    '图 3-10-1 精读：三频段与 S/T 分离',
    'theory',
    ['读懂闭环信号频窗、开环三频段划分与 S/T 水床效应'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '水床效应一定出现吗', question: '是不是所有受控回路都会出现 |S|>1 的水床抬升？' }],
    '解释图 3-10-1 三幅子图及 CSN 通道高频放大风险，不提前揭晓五阶模态临界值。',
  ),
  'step-06': context(
    'step-06',
    '随堂预测：弹性模态失稳机理',
    'quiz',
    ['预判正实数增益 K* 推高开环幅值如何引发五阶失稳'],
    ['provide_guidance'],
    [{ label: '正增益改相角吗', question: '增大纯比例正实数增益 K* 会改变开环相角曲线吗？' }],
    '仅提醒正增益与相角的关系，不提前泄露选项或临界数值。',
    true,
  ),
  'step-07': context(
    'step-07',
    '经验式估算 vs 三阶真实指纹',
    'theory',
    ['核对经验式偏差与三域选型分工表'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '三域各擅长什么', question: '时域、根轨迹和频域三种方法各自的固有局限是什么？' }],
    '对照表 3-10-2 与表 3-10-3 说明三域同源指纹与相互校核。',
  ),
  'step-08': context(
    'step-08',
    '五阶弹性模态实时频域实验台',
    'workspace',
    ['扫动 K* 对比 K*=14.625、30 与 36 的稳定性与幅值裕度'],
    ['analyze_step_response', 'explain_concept', 'provide_guidance'],
    [
      { label: 'K*=30 为何仍稳', question: 'K*=30 时弹性模态处 |Lf(j4)|>0 dB，为何系统仍保持闭环稳定？' },
      { label: '临界频率在哪里', question: '为什么 K*=33.26 是在 2.65 rad/s 而不是 4 rad/s 发生失稳？' },
    ],
    '解释五阶模型 Lf(s)=16K*/[s(s+2)(s+6)(s²+0.8s+16)] 的穿越频率、幅值裕度与临界振荡频率 2.6476 rad/s。',
  ),
  'step-09': context(
    'step-09',
    '图 3-10-2 揭晓：弹性失稳与 CO2 首败时序',
    'theory',
    ['核对 CO2 四角点与 g=q=1+δ 四指标越界先后顺序'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '四角点够用吗', question: '为什么只检查参数盒四个角点不能替代严格全局极值证明？' }],
    '解析超调 σ% 在 δ=+9.06% 最先突破 20% 而相角裕度最后跌破 45° 的机理。',
  ),
  'step-10': context(
    'step-10',
    '考核 4 当堂轻量留痕（2+6+2 分钟）',
    'practice',
    ['完成角点指标表、首败指标判定与机制归因三要素'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '机制归因怎么写', question: 'g=q=1+δ 时根轨迹增益 K* 不变，为什么超调却恶化？' }],
    '按教师控节奏单页留痕工作流指导学生核对三要素，不代填完整结论。',
  ),
  'step-11': context(
    'step-11',
    'MATLAB / Octave 双兼容 10 行核心脚本',
    'practice',
    ['理解闭环 Mr/ωb 计算、弹性模态最右极点与首败阈值搜索'],
    ['explain_concept', 'provide_guidance'],
    [{ label: '如何搜索 ωb', question: '为什么可以用 fzero 寻找 |T(jω)|-1/√2 的过零点？' }],
    '逐段讲解 10 行双兼容核心脚本与终端输出。',
  ),
  'step-12': context(
    'step-12',
    '独立迁移后测（3 题新工况）',
    'quiz',
    ['迁移计算二阶闭式、新弹性模态 ωf=6 与新摄动模型首败指标'],
    ['provide_guidance'],
    [{ label: '二阶公式提示', question: '计算标准二阶谐振峰 Mr 时需要核对 ζ 与哪一阈值？' }],
    '仅提示公式与思路，禁止泄露后测选项或答案数值。',
    true,
  ),
  'step-13': context(
    'step-13',
    '四象限全景总结与 4-1 衔接',
    'summary',
    ['收束单元 3 全部三域分析方法', '完成课后随堂核对题并预告第 4 单元'],
    ['summarize_takeaways', 'explain_concept'],
    [{ label: '如何衔接 4-1', question: '进入 4-1 设计篇后第一步要改写哪些任务表达？' }],
    '总结四象限要点、提示完成讲义末尾的课后随堂核对题并衔接 4-1。',
  ),
};

export function getUnit310StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_10_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit310StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_10_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_10StepAIContext = getUnit310StepAIContext;
export const getUNIT_3_10StepQuickQuestions = getUnit310StepQuickQuestions;
