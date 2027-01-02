import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_4_2_COURSE_META = {
  courseId: 'unit-4-2-controller-selection-first-start-v1',
  courseTitle: '4-2：灵敏度守恒极限、水床效应与频域回路成形设计',
  courseDescription:
    '围绕四灵敏度恒等分离、Bode 水床积分、RHP 零极点带宽夹逼、Ms 圆盘双裕度兜底与三频段频域回路成形联合校核，建立频域设计极限与联合校核口径。',
  keyConcepts: ['四灵敏度矩阵', 'Bode水床效应', '带宽夹逼', '最大灵敏度峰值Ms', '频域回路成形'],
} as const;

type Unit42AiSource = {
  stepId: string;
  topic: string;
  pageType: AIContextConfig['pageType'];
  objectives: string[];
  tools: AIContextConfig['tools'];
  quickQuestions: Array<{ label: string; question: string }>;
  systemPrompt: string;
};

function context(source: Unit42AiSource): AIContextConfig {
  return {
    enabled: true,
    courseId: UNIT_4_2_COURSE_META.courseId,
    courseTitle: UNIT_4_2_COURSE_META.courseTitle,
    pageType: source.pageType,
    stepId: source.stepId,
    topic: source.topic,
    learningObjectives: source.objectives,
    knowledgeType: 'C',
    tools: source.tools,
    quickQuestions: source.quickQuestions,
    systemPromptExtension: source.systemPrompt,
  };
}

const STEP_AI_SOURCE: Unit42AiSource[] = [
  {
    stepId: 'step-01',
    topic: '守恒极限入口：拿掉限幅后性能自由吗？',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['区分物理幅值限幅与纯线性反馈守恒律', '明确本节三大核心主线'],
    quickQuestions: [
      { label: '为何还不自由', question: '去掉执行器幅值限制后，为何线性反馈仍无法在全频段压低误差？' },
      { label: '与 4-1 关系', question: '本节灵敏度守恒与 4-1 的物理限幅封顶有什么分工？' },
    ],
    systemPrompt: '只围绕导入主线引导思考，不提前透露后续投票答案。',
  },
  {
    stepId: 'step-02',
    topic: '学习目标与四阶段路线',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['明确四项递进学习目标', '了解本节频域极限与后续校正设计的衔接'],
    quickQuestions: [
      { label: '本节重点', question: '四灵敏度矩阵与三频段回路成形如何为后续串联校正定边界？' },
    ],
    systemPrompt: '只解释学习目标和课次衔接边界。',
  },
  {
    stepId: 'step-03',
    topic: '先修基线测试（3 题）',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['复核高频噪声冲突', '复核纯滞后与双裕度基线'],
    quickQuestions: [
      { label: '纯滞后特征', question: '纯滞后环节的幅频和相频特性分别怎样随频率变化？' },
    ],
    systemPrompt: '作答期严禁剧透答案，仅提示回看先修定义。',
  },
  {
    stepId: 'step-04',
    topic: '四灵敏度恒等式与三大守恒律预览',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['掌握 S+T≡1 与四灵敏度含义', '牢记 Bode 积分前提与坐标约定'],
    quickQuestions: [
      { label: '为何分频段', question: '为什么不能在同一频率同时让 |S| 和 |T| 都很小？' },
      { label: '积分横轴', question: 'Bode 水床积分必须采用什么纵轴与横轴？' },
    ],
    systemPrompt: '仅解释三条结构公式及其适用前提，严禁剧透第 6 幕投票结论。',
  },
  {
    stepId: 'step-05',
    topic: '图 4-2-1 精读：水床积分、夹逼与圆盘',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['读懂模型 A/B 净积分差异', '解读倒立摆带宽夹逼与 1/Ms 圆盘'],
    quickQuestions: [
      { label: 'p=1 的代价', question: '模型 B 增加一个不稳定极点 p=1 后，正负面积怎样变化？' },
      { label: '倒立摆下界', question: '倒立摆车位反馈为何必须修改测量架构？' },
    ],
    systemPrompt: '围绕图 4-2-1 解释物理含义，不提前透露第 6 幕投票结论。',
  },
  {
    stepId: 'step-06',
    topic: '随堂预测：对数横轴目测面积为何错判水床？',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['区分线性角频率轴积分与对数频率坐标面积'],
    quickQuestions: [
      { label: '横轴尺度', question: '十倍频程在对数横轴上宽度相同，但对应的线性角频率区间宽度有什么差别？' },
    ],
    systemPrompt: '投票期间严禁透露选项答案，仅引导辨析 dω 与 d(lg ω) 权重关系。',
  },
  {
    stepId: 'step-07',
    topic: '双栏对比：经验带宽夹逼 vs 最大灵敏度兜底界',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['区分经验估算尺度与内插下界', '会用 Ms 换算 γ 与 h_up 保底值'],
    quickQuestions: [
      { label: 'Ms 小好不好', question: '如果实测最大灵敏度峰值小于 1.4，说明裕度合格还是不合格？' },
    ],
    systemPrompt: '清晰区分经验界与内插下界，结合表 4-2-2 解释双裕度底线。',
  },
  {
    stepId: 'step-08',
    topic: '三阶航向标杆增益折衷实时探索（5 拍）',
    pageType: 'practice',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['观测三阶标杆增益倍率 k 变化时的截止频率、Ms 峰值与阶跃超调权衡'],
    quickQuestions: [
      { label: '增益抬峰', question: '将增益从 1.0C 拉高到 2.0C 后，Ms 与超调为什么同时陡增？' },
      { label: '保守降益', question: '降到 0.5C 后超调很低，系统付出了什么响应代价？' },
    ],
    systemPrompt: '引导学生在 Bode/Nyquist 与阶跃图中对比 0.5C/1.0C/2.0C 的带宽与 Ms 权衡。',
  },
  {
    stepId: 'step-09',
    topic: '图 4-2-2 揭晓：回路成形与四灵敏度',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['完成三频段包络与四灵敏度矩阵联合校核'],
    quickQuestions: [
      { label: '局部斜率', question: '穿越处局部斜率为 −24.99 dB/dec 而非正好 −20 dB/dec，为什么依然合格？' },
    ],
    systemPrompt: '围绕三阶航向标杆、四灵敏度特征频点与三档增益权衡进行定量解释。',
  },
  {
    stepId: 'step-10',
    topic: '四灵敏度全谱特征点对账（表 4-2-3）',
    pageType: 'theory',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['逐频点核验低频抗扰边、截止频率、Ms 峰点与高频抑噪边'],
    quickQuestions: [
      { label: '高频 CS', question: '为什么低频看 |S|、高频不仅要看 |T| 还要校核控制灵敏度 |CS|？' },
    ],
    systemPrompt: '对照表 4-2-3 与图 4-2-2(b)(c) 解释四灵敏度联合校核与增益折中。',
  },
  {
    stepId: 'step-11',
    topic: '软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本',
    pageType: 'practice',
    tools: ['explain_concept', 'provide_guidance'],
    objectives: ['读懂分段自适应积分与 margin/freqresp 核验语法'],
    quickQuestions: [
      { label: '变量代换', question: '为什么脚本要把 [1, ∞) 区间代换为 u=1/ω 再积分？' },
    ],
    systemPrompt: '只解释 MATLAB/GNU Octave 双兼容脚本与输出数值含义。',
  },
  {
    stepId: 'step-12',
    topic: '随堂后测：新工况独立迁移验收（3 题）',
    pageType: 'quiz',
    tools: ['provide_guidance'],
    objectives: ['独立完成水床前提判断、新工况内插下界与 Ms=1.50 双裕度计算'],
    quickQuestions: [
      { label: '双裕度公式', question: '已知最大灵敏度峰值 Ms，如何换算相角裕度与上幅值裕度的保底下界？' },
    ],
    systemPrompt: '后测锁定期间严禁直接给出答案或数值结果，仅提供公式方向提示。',
  },
  {
    stepId: 'step-13',
    topic: '总结回顾：四象限全景图与 4-3 衔接',
    pageType: 'theory',
    tools: ['summarize_takeaways', 'explain_concept'],
    objectives: ['整合四象限核心规律并衔接 4-3 与讲义附录核对题'],
    quickQuestions: [
      { label: '核心主线', question: '请用三句话总结本讲“守恒极限与回路成形”的核心纪律。' },
    ],
    systemPrompt: '简洁收束四象限知识并提示完成讲义末尾课后随堂核对题。',
  },
];

export const UNIT_4_2_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = Object.fromEntries(
  STEP_AI_SOURCE.map((source) => [source.stepId, context(source)]),
);

export function getUnit42StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_4_2_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit42StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_4_2_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_4_2StepAIContext = getUnit42StepAIContext;
export const getUNIT_4_2StepQuickQuestions = getUnit42StepQuickQuestions;
