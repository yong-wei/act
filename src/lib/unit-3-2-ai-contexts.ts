import type { AIContextConfig } from '@/types/ai-context';

export const UNIT_3_2_COURSE_META = {
  courseId: 'unit-3-2-routh-stability-boundary-v1',
  courseTitle: '3-2：根轨迹相角条件、八大绘制法则与广义拓展',
  courseDescription:
    '建立闭环零极点分工与 180° 相角/模值充要条件，贯通八大常规绘制法则、极点之和守恒与根模之积关系、四阶标杆实测及广义参数、0° 正反馈、纯滞后与双回路拓展边界。',
  keyConcepts: [
    '根轨迹增益 K*',
    '180° 相角充要条件',
    '模值条件',
    '八大绘制法则',
    '极点之和守恒',
    '广义参数根轨迹',
    '零度（0°）根轨迹',
    '纯滞后周期水平条带',
    '双回路分步分析',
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
    courseId: UNIT_3_2_COURSE_META.courseId,
    courseTitle: UNIT_3_2_COURSE_META.courseTitle,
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

export const UNIT_3_2_STEP_AI_CONTEXTS: Record<string, AIContextConfig> = {
  'step-01': context(
    'step-01',
    '场景导入：从 3-1 静态判稳门禁到闭环极点迁移轨迹',
    'theory',
    ['理解 3-1 静态判稳边界与 3-2 连续极点迁移轨迹的升级动机', '明确本讲核心结构：矢量条件、八大法则与四类广义拓展'],
    [
      { label: '为何引入根轨迹', question: '3-1 的劳斯判据已经能求稳定参数范围了，为什么 3-2 还要研究根轨迹？' },
      { label: '谁随增益移动', question: '调大前向增益 K* 时，闭环极点与闭环零点各自会发生怎样的变化？' },
    ],
    '当前页面处于课程导入阶段，请重点对比 3-1 静态边界判定与 3-2 全局极点演化地图的教学动机，不提前剧透 3-3 等效降阶结论。',
  ),
  'step-02': context(
    'step-02',
    '课程目标与 3-2 / 3-3 / 3-8 衔接边界',
    'theory',
    ['明确本讲四大核心目标', '分清 3-2 法则标杆、3-3 等效简化与 3-8 综合实操的单元分工'],
    [
      { label: '单元边界如何划分', question: '本讲 3-2 重点解决哪些核心问题，哪些内容故意留给 3-3 与 3-8？' },
      { label: '180° 与 0°', question: '常规 180° 根轨迹和后面广义拓展中的 0° 根轨迹在研究视角上有什么联系？' },
    ],
    '只做目标路线导航与单元边界说明，避免提前深入 3-3 高阶等效简化条件。',
  ),
  'step-03': context(
    'step-03',
    '先修基线唤醒：尾一转首一与最小实现稳定基准',
    'quiz',
    ['激活尾一时间常数型与首一零极点型之间的增益换算关系', '复现最小实现下虚轴重极点与单极点的稳定判据'],
    [
      { label: '标准型如何改写', question: '将尾一时间常数型传递函数改写成首一零极点型时，常数增益应如何变换？' },
      { label: '虚轴极点判稳', question: '闭环极点恰好落在虚轴上时，如何依据重数与其余极点位置判断响应形态？' },
    ],
    '本环节严格防剧透：只能提示标准型提取方法与 3-1 稳定定义，严禁泄露当前两道前测选择题的数值答案、选项字母或计算结果。',
  ),
  'step-04': context(
    'step-04',
    '闭环零极点分工、180° 相角条件与模值条件',
    'theory',
    ['掌握参考通道闭环零点来自 N_G 与 D_H', '区分相角充要条件定轨与模值条件定参的分工'],
    [
      { label: '反馈极点去哪了', question: '为什么反馈通路分母 D_H(s) 的根会出现在闭环传递函数的分子中？' },
      { label: '相角与模值分工', question: '为什么说先验 180° 相角条件再算模值条件，而不能直接反过来套模值公式？' },
    ],
    '围绕参考传递函数通分结果、相角矢量叠加与模值长度乘积比展开讲解，重点澄清相角充要性与闭环零点不变性。',
  ),
  'step-05': context(
    'step-05',
    '常规八大法则（1–5）：拓扑、对称、实轴、出射角与渐近线',
    'theory',
    ['掌握分支数/起止点/实轴奇偶律推导原理', '会计算渐近线重心/倾角与复极点出射角'],
    [
      { label: '实轴区间怎么判', question: '判断实轴某一段是否属于 180° 根轨迹时，复共轭零极点为什么不改变奇偶计数？' },
      { label: '出射角如何列式', question: '计算共轭复极点出射角时，向量差指向角与增减符号怎样保持不出错？' },
    ],
    '结合图 3-2-1(a) 讲解法则 1–5 的矢量角度来源，帮助学生用几何角度建立公式记忆。',
  ),
  'step-06': context(
    'step-06',
    '随堂快检 1：实轴区段奇偶律与复极点出射角计算',
    'quiz',
    ['独立应用实轴奇偶律判定区段', '独立应用相角条件计算指定复极点的起始出射角'],
    [
      { label: '复极点计数规则', question: '面对同时含实极点、实零点与一对共轭复极点的开环系统，实轴判断只需统计哪些点？' },
      { label: '向量角方向', question: '列写某个零点或极点到目标复极点的向量相角时，向量起点和终点分别是谁？' },
    ],
    '本环节为匿名随堂快检，严格禁止透露题目对应的实轴区间、具体角度数值或正确选项，只讲常规判定方法通则。',
  ),
  'step-07': context(
    'step-07',
    '高阶法则 6–8（虚轴/守恒/分离点）与四阶标杆剖析',
    'theory',
    ['建立虚轴交点候选校验与分离点回验意识', '掌握极点之和守恒与根模之积通式及四阶标杆全局逻辑'],
    [
      { label: '根模积为何变 3K*', question: '为什么四阶标杆中闭环极点模之积是 3K* 而不是许多简化口诀写的 K*？' },
      { label: '分离点为何舍根', question: '解出 dK*/ds = 0 得到多个实数解后，为什么要代回检验才敢标在图上？' },
    ],
    '清晰梳理法则 6–8 的数学实质、圆弧公式存在前提以及四阶标杆在 ζ=0.5 处算得负增益的反例警示。',
  ),
  'step-08': context(
    'step-08',
    '根轨迹交互实验台：四阶标杆极点迁移与动态演化',
    'workspace',
    ['实时观察增益从 0.5 到 18.0 时四条轨迹与闭环极点的同步迁移', '实证左跑实极点与右摆复极点之间的极点之和守恒制衡'],
    [
      { label: '复极点为何右拐', question: '增益调大时两条实极点都在变小或左移，为什么那对共轭复极点反而拐向虚轴？' },
      { label: '临界前夕动态', question: '当增益逼近临界值 Kc*≈13.836 时，阶跃响应与 s 平面极点实部呈现什么对应关系？' },
    ],
    '结合四阶标杆 root_locus_lab 实时参数与极点数据解释迁移趋势与稳定跃变；本课处于模块 3 阶段，禁止出现任何频域裕度术语。',
    ['analyze_root_locus', 'explain_concept', 'provide_guidance'],
  ),
  'step-09': context(
    'step-09',
    '深度对比：广义参数等效开环 vs 零度（0°）根轨迹法则',
    'theory',
    ['会从含参数特征方程提取等效开环并区分真实闭环零点', '掌握 0° 法则实轴偶段、渐近线及出射角保留夹角规则'],
    [
      { label: '等效零点能直接用吗', question: '构造参数等效开环 1 + α N*(s)/D*(s) = 0 后，为什么不能把 N*(s) 的根当成闭环零点？' },
      { label: '0° 出射角容易漏什么', question: '正反馈下相角条件改为 2qπ，计算复极点出射角时其余开环零极点夹角还会起作用吗？' },
    ],
    '双栏对照讲透等效变形适用范围与零度法则的三条改动和一条不变（其余矢量角完全保留）。',
  ),
  'step-10': context(
    'step-10',
    '含纯滞后系统的超越水平条带与内外双回路分步分析',
    'theory',
    ['理解 -ωτ 引发周期性 2π/τ 无穷水平条带的几何机理', '掌握内外双回路由内向外将完整 Φ_in(s) 接入外环的分步规则'],
    [
      { label: '为何出现无穷水平支', question: '纯滞后项 e^(-τs) 为什么会让根轨迹长出间距趋近 2π/τ 的无穷多条水平分支？' },
      { label: '双回路怎么接外环', question: '确定内环增益 K_in 之后，外环开环传递函数为什么要保留内环完整闭环传函 Φ_in(s)？' },
    ],
    '说明 Padé 有理逼近仅局限于低频主支片段而无法给出无穷多水平分支，同时强调双回路内环完整 Φ_in 传函接口纪律。',
  ),
  'step-11': context(
    'step-11',
    '软件实操预览：MATLAB / GNU Octave 双兼容互校',
    'practice',
    ['理解 OCTAVE_VERSION 条件包加载与 conv 多项式构造', '掌握用 roots 验算极点守恒及用 fzero 精算纯滞后穿越的脚本思路'],
    [
      { label: 'Octave 为何不用 rlocfind', question: 'GNU Octave 缺少 rlocfind 交互命令时，这段脚本是如何完成特定增益点校验的？' },
      { label: 'fzero 怎么解滞后', question: '脚本中的 fzero(@(w) w*cos(w)+sin(w), ...) 是从哪个实部虚部方程推出来的？' },
    ],
    '逐行解释双兼容脚本逻辑，帮助学生在本地 Octave 或 MATLAB 环境下复现数值校验，综合读图练习留待 3-8。',
  ),
  'step-12': context(
    'step-12',
    '后测综合验收：相角守恒、广义零度与超越双回路',
    'quiz',
    ['检验常规相角与模值条件及根性质综合判断能力', '检验广义拓展、滞后分支特征与双回路建模辨析能力'],
    [
      { label: '根模积通式怎么查', question: '当开环分子有有限零点且 K* 变动时，如何从闭环常数项查出全极点模之积表达式？' },
      { label: '广义题如何定正负号', question: '面对 s(s+3) - β(s+1) = 0 这样的含参方程，应先判断哪种相角准则？' },
    ],
    '本环节处于随堂后测阶段，严格防剧透：仅提供通用思维框架与概念辨析，绝不输出任何选项字母、计算最终数值或正确判断结果。',
  ),
  'step-13': context(
    'step-13',
    '本讲总结与 3-3 高阶简化 / 3-8 实操衔接预告',
    'summary',
    ['建构“闭环分工/条件—八法则与守恒—标杆验证—广义/滞后/双环拓展”四象限知识网', '承接下一讲 3-3 高阶等效简化条件与 3-8 综合实操'],
    [
      { label: '本讲最易错的三条', question: '回顾整节课，在相角检验、零点归属与 0° 出射角中最容易踩错的陷阱有哪些？' },
      { label: '下一讲 3-3 学什么', question: '拿到本讲完整的闭环极点轨迹与真实零点后，下一讲 3-3 准备解决什么新问题？' },
    ],
    '帮助学生把本讲内容收束成清晰四象限知识图谱并自然引出 3-3 与 3-8 衔接去向，不提前剧透未学模块细节。',
    ['summarize_takeaways', 'explain_concept'],
  ),
};

export function getUnit32StepAIContext(stepId: string): AIContextConfig | null {
  return UNIT_3_2_STEP_AI_CONTEXTS[stepId] ?? null;
}

export function getUnit32StepQuickQuestions(stepId: string): Array<{ label: string; question: string }> {
  return UNIT_3_2_STEP_AI_CONTEXTS[stepId]?.quickQuestions ?? [];
}

export const getUNIT_3_2StepAIContext = getUnit32StepAIContext;
export const getUNIT_3_2StepQuickQuestions = getUnit32StepQuickQuestions;
