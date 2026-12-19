import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_8_COURSE_META = {
  courseId: 'unit-3-8-frequency-domain-translation-judgment-v1',
  courseTitle: '3-8 实验：根轨迹读图验证与主导极点失效反例实验',
  courseDescription:
    '围绕四字段独立判断证据锁定流程、三阶航向系统双段非连通合规窗口与三大失效反例开关（附加零点、偶极子残余、第三实极点渐变）构建一体化根轨迹校验实验。',
  keyConcepts: ['四字段证据锁定', '根轨迹关键节点', '双段非连通窗口', '近邻零点前冲与逆响应', '非理想偶极子', '5倍经验门槛'],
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
    courseId: UNIT_3_8_COURSE_META.courseId,
    courseTitle: UNIT_3_8_COURSE_META.courseTitle,
    pageType,
    stepId,
    topic,
    learningObjectives,
    knowledgeType: 'X+C',
    tools,
    quickQuestions,
    systemPromptExtension,
  };
}

export const UNIT_3_8_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context('step-01', '场景导入：为何“先看曲线再凑解释”会失真', 'theory', ['识别先预测后校核纪律的意义'], [
    { label: '为何要锁定', question: '为什么要先锁定低阶预测再解锁完整高阶模型？' },
    { label: '三大隐患', question: '哪三类结构变化最容易让二阶近似预测失准？' },
  ], '仅做实验导入，不提前透露后续数值与测验答案。'),
  'step-02': context('step-02', '实验目标、四字段留痕与 3-9 衔接边界', 'theory', ['明确四项核心实验目标与 3-9 分工'], [
    { label: '实验目标', question: '完成 3-8 实验后应掌握哪些独立核验能力？' },
    { label: '衔接 3-9', question: '本实验如何服务下一讲 3-9 航向四版本控制器对比？' },
  ], '仅解释实验目标与单元衔接。'),
  'step-03': context('step-03', '先修基线唤醒（P1 前测）', 'quiz', ['独立检验先前章节掌握情况'], [
    { label: '作答流程', question: '前测提交后何时可以核对参考解析与讲义内容？' },
    { label: '检查要点', question: '完成两道基线选择题前应当优先核查哪些定义？' },
  ], '防剧透模式：严禁透露任何前测选项、角度值、公式或最终答案。'),
  'step-04': context('step-04', '四字段纪律、增益换算与三大关键节点推导', 'theory', ['掌握 K*=12K 与三大根轨迹节点求解'], [
    { label: '增益换算', question: '时间常数型 K 与根轨迹型 K* 之间为什么相差 12 倍？' },
    { label: '剔除无效根', question: '分离点二次方程的两个根为何要剔除 -4.4305？' },
  ], '分步讲解四字段纪律、增益换算与关键节点推导。'),
  'step-05': context('step-05', '实验任务一：先预测后校核与高频 Bode 分化', 'theory', ['对比 T2 预测与 T3 完整校核残差'], [
    { label: '滞后来源', question: '为什么 T3 的峰值时间比二阶预测慢约 0.17 s？' },
    { label: '高频斜率', question: '闭环 Bode 图为何低中频重合而高频斜率拉开？' },
  ], '结合图 3-8-1 解释时域微差与频域斜率分化。'),
  'step-06': context('step-06', '随堂快检 1：原开环轨迹实部比约束判别', 'quiz', ['运用根之和守恒判断实部比下限'], [
    { label: '思路提示', question: '计算三阶根轨迹第三实极点位置时应先用到哪条守恒关系？' },
    { label: '检查范围', question: '共轭分支上 α 的取值上限由哪个关键节点决定？' },
  ], '防剧透模式：严禁透露快检选项字母、比值数值或最终结论。'),
  'step-07': context('step-07', '非连通双段合规窗口 vs 超界缺口双栏对照', 'theory', ['理解误差带重入导致的窗口断开'], [
    { label: '缺口成因', question: '为什么 K*=10 和 11 的 ±5% 调节时间反而超过了 K*=8 和 14.625？' },
    { label: '工程警示', question: '确定可行参数窗口时为何不能只凭印象取单块区间？' },
  ], '解释误差带顶穿后的阶跃跳变现象。'),
  'step-08': context('step-08', '三阶航向标杆实时根轨迹实验台（5 拍实测）', 'workspace', ['实测五拍 K* 切换与窗口缺口'], [
    { label: '对比 8 与 11', question: '增益从 8.0 调到 11.0 时，ts(±5%) 为何从 2.98 s 跳至 4.12 s？' },
    { label: '临界点', question: '将增益推至 K*=96.0 时根轨迹和阶跃响应呈现什么状态？' },
  ], '引导学生在实验台中亲眼核验两段窗口与缺口切换。', ['analyze_step_response', 'explain_concept', 'provide_guidance']),
  'step-09': context('step-09', '实验任务二：开关 A（附加零点）与开关 B（偶极子残余）', 'theory', ['区分左/右半零点与非理想偶极子失真'], [
    { label: '逆响应成因', question: '右半零点为何会让初始阶跃响应先向负方向探底？' },
    { label: '偶极子隐蔽性', question: '为什么说开关 B 直流增益恒为 1 极具欺骗性？' },
  ], '围绕图 3-8-2 剖析极点与稳态终值未变时的瞬态畸变。'),
  'step-10': context('step-10', '开关 C 渐变迟滞实证与四字段证据归档', 'theory', ['理解 5× 经验门槛非突变断崖'], [
    { label: '为何另设族', question: '为什么开关 C 不能只靠调整原航向对象 K* 来检验？' },
    { label: '第四字段', question: '补交第四字段时应当记录哪些核心校核证据？' },
  ], '强调渐变迟滞与独立修正归档纪律。'),
  'step-11': context('step-11', '软件实操预览：MATLAB 与 GNU Octave 双兼容复算脚本', 'practice', ['读懂 10 行双兼容脚本并对照表 3-8-1'], [
    { label: '步长影响', question: '为什么这里把仿真时间步长设成 0.001 s？' },
    { label: '双兼容写法', question: '脚本中的 OCTAVE_VERSION 判断与 fprintf 有何作用？' },
  ], '仅讲解这 10 行双兼容脚本。'),
  'step-12': context('step-12', '后测综合验收：根之和核算、偶极子效应与零点初响应', 'quiz', ['检验独立核算与机理辨析能力'], [
    { label: '题 1 检查', question: '用根之和求第三极点时需要注意一对共轭极点的实部贡献吗？' },
    { label: '题 2 检查', question: '判断附加零极点环节是否改变阶跃终值时应代入什么 s 值？' },
  ], '防剧透模式：仅给检查提示，严禁透露任何后测答案、数值或选项字母。'),
  'step-13': context('step-13', '本实验验收清单、课后自测与 3-9 衔接预告', 'summary', ['收束四字段证据与三开关准则'], [
    { label: '核心收获', question: '请帮我总结 3-8 实验中最关键的三条降阶审查纪律。' },
    { label: '衔接 3-9', question: '带着这组校验准则如何开展 3-9 四版本航向控制器对比？' },
  ], '收束全课并引导完成末尾诊断短问。', ['summarize_takeaways', 'explain_concept']),
};

export function getUnit38StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_8_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit38StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_8_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_8StepAIContext = getUnit38StepAIContext;
export const getUNIT_3_8StepQuickQuestions = getUnit38StepQuickQuestions;
