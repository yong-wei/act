import type {
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import { getStepQuickQuestions } from '@/lib/course-ai-contexts';
import type { BopppsStage, KnowledgeType, PageContext, PageType } from '@/types/ai-context';

import type { ControlStageLabLiveSummary } from './control-stage-lab';
import type { ClassroomViewerRole } from './types';

export interface ClassroomKonlingContextUpdate extends Partial<PageContext> {
  tools?: string[];
  quickQuestions?: Array<{ label: string; question: string }>;
  systemPromptExtension?: string;
}

const STEP_QUICK_QUESTIONS: Record<string, Record<string, Array<{ label: string; question: string }>>> = {
  '1-1': {
    'step-01': [
      { label: '为何用一条船贯穿？', question: '为什么这门课用船舶航向控制贯穿建模、时域、根轨迹和频域全部章节？' },
      { label: '本讲学习重点', question: '这一讲我最需要抓住哪三个核心问题？' },
    ],
    'step-02': [
      { label: '区分开环与闭环', question: '不直接告诉我答案，请帮我判断“定时预设”与“实时测偏差纠偏”本质区别是什么？' },
      { label: '抗扰动原理', question: '为什么遇到未知侧风时只有负反馈能持续把船拉回航线？' },
    ],
    'step-03': [
      { label: '为什么分母有 1/s？', question: '船舶 Nomoto 传递函数 1/[s(1.2s+1)] 里单独的 1/s 积分环节代表什么物理过程？' },
      { label: '时间常数含义', question: '传递函数中的 1.2s 时间常数变大时，对船的转向手感意味着什么？' },
    ],
    'step-04': [
      { label: '负反馈为什么不能接正？', question: '如果把比较点的负反馈误接成正反馈，船头偏航后会发生什么？' },
      { label: '闭环四要素', question: '闭环结构图中比较点、控制器、被控对象和电罗经各自负责什么？' },
    ],
    'step-05': [
      { label: '特征方程意义', question: '为什么说分母 1+G(s)=0 这个特征方程决定了整个闭环系统的稳定性？' },
      { label: '闭环传函推导', question: '能再通俗解释一遍从 E=R-C 推导到 Φ(s)=G/(1+G) 的关键一步吗？' },
    ],
    'step-06': [
      { label: '调大 K 的利弊', question: '结合当前屏幕三域联动画布，为什么增益 K 调大后上升变快但超调增大、相角裕度减小？' },
      { label: '三域如何对应？', question: '极点向虚轴靠近、阶跃曲线振荡加剧、相角裕度变小，这三者为什么总是同步发生？' },
    ],
    'step-07': [
      { label: '思路提示', question: '请给我一个思考角度，从阻尼比与极点位置推断增益 K 翻倍后的三域变化，不要直接说选项。' },
      { label: '相角裕度直觉', question: '相角裕度 γ 变小意味着系统离失稳边界更近还是更远？' },
    ],
    'step-08': [
      { label: '超前校正像什么？', question: '为什么说加入超前/微分校正就像老舵手在快对准航向时提前回舵刹车？' },
      { label: '高频噪声代价', question: '超前校正提升阻尼和速度的同时，为什么会放大罗经的高频测量噪声？' },
    ],
    'step-09': [
      { label: 'feedback 函数作用', question: 'MATLAB 里 feedback(Kp2*Gp, 1) 这一行在数学上帮我们完成了什么运算？' },
      { label: 'stepinfo 读哪些指标', question: 'stepinfo(T_cl) 返回的最关键三个时域性能指标分别怎么看？' },
    ],
    'step-10': [
      { label: 'rlocus 与 margin 区别', question: '同样是看稳定性，rlocus 根轨迹图和 margin 频域裕度图各自擅长回答什么问题？' },
      { label: '何时该看 Bode 图', question: '在工程调试中，为什么需要同时检查相角裕度 Pm 和幅值裕度 Gm？' },
    ],
    'step-11': [
      { label: '全学期知识主线', question: '建模、时域、根轨迹、频域与校正这五个模块之间是如何层层递进的？' },
      { label: '怎么高效学习', question: '学这门自动控制原理时，怎样把公式和物理图像结合起来记忆？' },
    ],
    'step-12': [
      { label: '复盘反馈本质', question: '请帮我梳理判断经典反馈控制核心思想时最容易踩的坑（不要直接泄露答案）。' },
      { label: '快与稳的关系', question: '为什么单靠无限放大比例增益无法同时做到又快又零超调？' },
    ],
    'step-13': [
      { label: '总结四条核心骨架', question: '帮我用 1 分钟复盘本讲“一条船、八个问题”的最核心四条结论。' },
      { label: '预习下一讲 1-2', question: '下一讲《从物理对象到系统模型》会用到今天哪部分知识？' },
    ],
  },
  '2-2': {
    'step-01': [
      { label: '为何稳定还分好坏？', question: '三艘船最终都能稳定在 30°，为什么工程上还要区分“快、冲、稳”？' },
      { label: '本讲核心目标', question: '学习 2-2 时域响应基础后，我应该具备哪三项分析或设计能力？' },
    ],
    'step-02': [
      { label: '零超调一定最好吗？', question: '在船舶改向或伺服定位中，为什么有时反而允许一点点超调而不一味追求零超调？' },
      { label: '辨析四类响应', question: '请帮我分析过阻尼、适度欠阻尼与剧烈震荡在速度和稳定性上的区别（别直接说选项）。' },
    ],
    'step-03': [
      { label: '为何偏爱阶跃输入？', question: '典型输入有脉冲、阶跃、斜坡和正弦，为什么时域体检最常用单位阶跃 1(t)？' },
      { label: '斜坡输入考什么？', question: '什么工程任务更需要用斜坡信号 t·1(t) 来考核控制系统？' },
    ],
    'step-04': [
      { label: '为何恒达 63.2%？', question: '为什么一阶惯性系统无论时间常数 T 取多大，在 t=T 时刻输出都精确达到终值的 63.2%？' },
      { label: '现场如何测 T？', question: '如果给我一个黑箱温控系统，怎么利用 63.2% 或 4T 锚点反推出时间常数 T？' },
    ],
    'step-05': [
      { label: '拖拽极点的规律', question: '在当前 s 平面直拖实验中，分别水平左移、垂直上移和沿固定夹角射线外移极点，波形怎么变？' },
      { label: '四种阻尼态分界', question: 'ζ=0、0<ζ<1、ζ=1 和 ζ>1 在 s 平面上各自对应怎样的极点分布？' },
    ],
    'step-06': [
      { label: '区分 tr 与 tp', question: '在欠阻尼阶跃曲线上，上升时间 tr 和峰值时间 tp 分别落在什么几何位置？' },
      { label: 'ts 为什么看最后一次？', question: '为什么调节时间 ts 必须定义成“最后一次进入并永不离开 ±2% 误差带”的时刻？' },
    ],
    'step-07': [
      { label: '为何 Mp 只看 ζ？', question: '在公式推导剧场第 3 拍里，为什么 ωn 会分子分母消去，导致超调量 Mp 只与阻尼比 ζ 有关？' },
      { label: '极点与指标口诀', question: '如何用 s 平面直角三角形一眼记住 Mp、tp 和 ts 分别由哪条边/角控制？' },
    ],
    'step-08': [
      { label: '例题一三步法', question: '遇到 Φ(s)=16/(s²+4s+16) 这类标准二阶题，为什么要先求 ωn、ζ 和 ωd 再套指标公式？' },
      { label: '16.3% 怎么记住？', question: '为什么 ζ=0.5 对应的超调量 16.3% 在自控考试和工程设计中如此高频？' },
    ],
    'step-09': [
      { label: '可行域边界怎么画？', question: '请一步步解释 Mp≤16.3% 与 ts≤2s 是如何翻译成 s 平面上两条边界围成的绿色楔形区的？' },
      { label: '极点越靠左越好吗？', question: '绿色可行域里有无穷多组解，把极点拖到很靠左的位置在真实工程中有什么代价？' },
    ],
    'step-10': [
      { label: '为何 0.707 最佳？', question: '为什么说 ζ=0.707 是经典二阶系统的“工程最佳阻尼比”？' },
      { label: '何时必须选 ζ≥1？', question: '举两个现实工程案例说明什么场合严禁出现任何超调？' },
    ],
    'step-11': [
      { label: '循环扫描代码解析', question: '左侧 MATLAB 脚本里 tf(wn^2, [1, 2*z*wn, wn^2]) 如何与标准二阶传函逐项对应？' },
      { label: '如何拓展脚本？', question: '如果我想在 MATLAB 里同时比较不同 ωn 对同一阻尼比的影响，只需改哪两行？' },
    ],
    'step-12': [
      { label: '等阻尼缩放思路', question: '请从极点沿固定夹角射线向外拉伸的几何图像启发我分析 Mp 和 ts 的变化（不要直接说答案）。' },
      { label: '避免常见误区', question: '为什么很多同学会误以为自然频率 ωn 变大就会让超调量变大？' },
    ],
    'step-13': [
      { label: '一分钟总复盘', question: '请帮我把 2-2 从一阶 63.2% 到二阶可行域的全部核心公式串成一张速记表。' },
      { label: '衔接下一讲 2-3', question: '今天的阻尼比 ζ 和自然频率 ωn，在下一讲 Bode 图里会怎样表现出来？' },
    ],
  },
};

function mapLayoutToPageType(step: InteractiveRuntimeStepManifest): PageType {
  if (step.stageLayout === 'live-poll-arena') return 'quiz';
  if (step.stageLayout === 'compute-lab-stage') return 'workspace';
  if (step.stageLayout === 'code-walkthrough-stage') return 'practice';
  if (step.stageLayout === 'summary-infograph-hub') return 'summary';
  return 'theory';
}

function mapBopppsToStage(stage?: string): BopppsStage | undefined {
  const s = (stage ?? '').toLowerCase();
  if (s.includes('bridge')) return 'BRIDGE_IN';
  if (s.includes('objective')) return 'OBJECTIVE';
  if (s.includes('pre')) return 'PRE_ASSESSMENT';
  if (s.includes('post')) return 'POST_ASSESSMENT';
  if (s.includes('summary')) return 'SUMMARY';
  if (s.includes('participatory')) return 'PARTICIPATORY';
  return undefined;
}

function mapBopppsToKnowledgeType(step: InteractiveRuntimeStepManifest): KnowledgeType {
  const s = (step.bopppsStage ?? '').toLowerCase();
  if (s.includes('summary')) return 'D';
  if (step.stageLayout === 'compute-lab-stage' || step.stageLayout === 'code-walkthrough-stage') return 'X+C';
  if (s.includes('pre') || s.includes('post')) return 'X';
  return 'C';
}

function summarizeStepContentForPrompt(
  manifest: InteractiveRuntimeManifest,
  step: InteractiveRuntimeStepManifest,
  beatIndex: number,
  role: ClassroomViewerRole,
  isAnswerRevealed: boolean,
  liveLabSummary?: ControlStageLabLiveSummary | null,
): string {
  const parts: string[] = [
    `【当前互动课程页面上下文】`,
    `课程：《${manifest.courseTitle}》（课次 ${manifest.lessonId}，共 ${manifest.steps.length} 幕）`,
    `当前幕：第 ${manifest.steps.findIndex((s) => s.id === step.id) + 1} 幕 / ${manifest.steps.length} 幕 —「${step.title}」`,
    `教学环节：${step.bopppsStage ?? '核心探究'}；舞台版式：${step.stageLayout ?? 'stage'}；访问角色：${role}`,
  ];

  const beat = step.beats?.[beatIndex];
  if (beat) {
    parts.push(`当前节拍（第 ${beatIndex + 1}/${step.beats?.length ?? 1} 拍）：${beat.label}${beat.cue ? ` —— ${beat.cue}` : ''}`);
  }

  if (step.aiContextSpec?.pageGoal) {
    parts.push(`本幕教学目标：${step.aiContextSpec.pageGoal}`);
  }

  // Extract screen formulas, code, and key takeaways so Konling knows EXACTLY what the learner sees
  const formulas: string[] = [];
  const keyBullets: string[] = [];
  let codeSnippet = '';

  for (const mod of step.modules) {
    const p = mod.payload ?? {};
    if (typeof p.formula === 'string' && p.formula.trim()) {
      formulas.push(p.formula.trim());
    }
    if (Array.isArray(p.formulaLines)) {
      for (const fl of p.formulaLines as Array<{ label?: string; tokens?: Array<{ latex?: string }> }>) {
        const expr = (fl.tokens ?? []).map((t) => t.latex ?? '').join(' ').trim();
        if (expr) formulas.push(`${fl.label ? `${fl.label}: ` : ''}${expr}`);
      }
    }
    if (typeof p.summary === 'string' && p.summary.trim()) {
      keyBullets.push(p.summary.trim());
    }
    if (typeof p.mission === 'string' && p.mission.trim()) {
      keyBullets.push(`实验任务：${p.mission.trim()}`);
    }
    if (Array.isArray(p.items)) {
      for (const item of p.items as Array<{ title?: string; text?: string }>) {
        if (item?.text) keyBullets.push(`${item.title ? `${item.title}：` : ''}${item.text}`);
      }
    }
    if (typeof p.code === 'string' && p.code.trim()) {
      codeSnippet = p.code.trim();
    }
  }

  if (formulas.length > 0) {
    parts.push(`本幕核心公式：\n- ${formulas.join('\n- ')}`);
  }
  if (keyBullets.length > 0) {
    parts.push(`本幕核心要点：\n- ${keyBullets.slice(0, 6).join('\n- ')}`);
  }
  if (codeSnippet) {
    parts.push(`本幕展示代码（MATLAB）：\n\`\`\`matlab\n${codeSnippet}\n\`\`\``);
  }

  if (step.handoutDrawer?.sections?.length) {
    const handoutLines = step.handoutDrawer.sections
      .slice(0, 3)
      .map((sec) => `${sec.title}：${sec.body ?? (sec.bullets ?? []).join('；')}`)
      .filter(Boolean);
    if (handoutLines.length > 0) {
      parts.push(`配套深读讲义背景：\n- ${handoutLines.join('\n- ')}`);
    }
  }

  if (liveLabSummary) {
    const paramStr = Object.entries(liveLabSummary.params)
      .map(([k, v]) => `${k}=${v.toFixed(2)}`)
      .join(', ');
    const m = liveLabSummary.metrics;
    parts.push(
      `学生当前实时仿真状态（场景 ${liveLabSummary.scene}）：参数(${paramStr})；实时指标 tr=${m.riseTimeSec?.toFixed(2) ?? '—'}s, tp=${m.peakTimeSec?.toFixed(2) ?? '—'}s, Mp=${m.overshootPct?.toFixed(1) ?? '—'}%, ts=${m.settlingTimeSec?.toFixed(2) ?? '—'}s${
        m.phaseMarginDeg != null ? `, 相角裕度 γ=${m.phaseMarginDeg.toFixed(1)}°` : ''
      }${m.feasibleSatisfied != null ? `, 可行域达标=${m.feasibleSatisfied ? '是' : '否'}` : ''}。`,
    );
  }

  const cards = step.interactionSpec.activityCards ?? [];
  if (cards.length > 0) {
    parts.push(`本幕课堂互动题面：${cards.map((c) => c.prompt).join('；')}`);
    if ((role === 'student' || role === 'guest') && !isAnswerRevealed) {
      parts.push('【防剧透教学铁律】当前处于作答或未揭晓阶段，严禁直接说出标准答案选项字母或最终参数答案！请只通过物理直觉、图像规律和公式推导思路做苏格拉底式启发引导。');
    } else {
      parts.push('当前处于答案已揭晓/复盘或教师视角，可结合参考解析完整剖析思路与常见误区。');
    }
  }

  return parts.join('\n');
}

export function buildClassroomStepKonlingContext(input: {
  manifest: InteractiveRuntimeManifest;
  step: InteractiveRuntimeStepManifest;
  beatIndex: number;
  role: ClassroomViewerRole;
  isAnswerRevealed: boolean;
  liveLabSummary?: ControlStageLabLiveSummary | null;
}): ClassroomKonlingContextUpdate {
  const { manifest, step, beatIndex, role, isAnswerRevealed, liveLabSummary } = input;
  const courseId = manifest.courseRouteSegment.endsWith('-v1')
    ? manifest.courseRouteSegment
    : `${manifest.courseRouteSegment}-v1`;

  const registryQuickQuestions = getStepQuickQuestions(courseId, step.id);
  const customStepQuestions = STEP_QUICK_QUESTIONS[manifest.lessonId]?.[step.id];
  const quickQuestions =
    customStepQuestions && customStepQuestions.length > 0
      ? customStepQuestions
      : registryQuickQuestions && registryQuickQuestions.length > 0
        ? registryQuickQuestions.slice(0, 3)
        : [
            { label: '讲解本幕核心', question: `请结合当前幕「${step.title}」的公式与图示，用清晰的物理直觉讲解最核心的原理。` },
            { label: '易错点与关联', question: `学习《${manifest.courseTitle}》的「${step.title}」时最容易混淆的概念是什么？如何与前后幕衔接？` },
          ];

  const objectives = [
    step.aiContextSpec?.pageGoal,
    ...(step.beats?.map((b) => `${b.label}${b.cue ? `：${b.cue}` : ''}`) ?? []),
  ].filter((item): item is string => Boolean(item && item.trim()));

  return {
    courseId,
    courseTitle: manifest.courseTitle,
    pageType: mapLayoutToPageType(step),
    stepId: step.id,
    topic: step.title,
    learningObjectives: objectives.slice(0, 5),
    knowledgeType: mapBopppsToKnowledgeType(step),
    stage: mapBopppsToStage(step.bopppsStage),
    tools: ['get_interactive_status', 'analyze_concept', 'provide_guidance'],
    quickQuestions,
    systemPromptExtension: summarizeStepContentForPrompt(
      manifest,
      step,
      beatIndex,
      role,
      isAnswerRevealed,
      liveLabSummary,
    ),
  };
}

export function buildClassroomEntryKonlingContext(
  manifest: InteractiveRuntimeManifest,
  subtitle?: string,
): ClassroomKonlingContextUpdate {
  const courseId = manifest.courseRouteSegment.endsWith('-v1')
    ? manifest.courseRouteSegment
    : `${manifest.courseRouteSegment}-v1`;

  const outline = manifest.steps
    .map((s, idx) => `第 ${idx + 1} 幕：${s.title}`)
    .join('\n');

  return {
    courseId,
    courseTitle: manifest.courseTitle,
    pageType: 'theory',
    stepId: 'course-entry',
    topic: `${manifest.courseTitle}（课前导学与入口）`,
    learningObjectives: manifest.steps.slice(0, 4).map((s) => s.title),
    knowledgeType: 'C',
    stage: 'BRIDGE_IN',
    tools: ['get_lesson_content', 'provide_guidance'],
    quickQuestions: [
      { label: '课前预习怎么看？', question: `进入《${manifest.courseTitle}》课堂前，3 分钟预习最该先搞懂什么？` },
      { label: '全课逻辑主线', question: `请用一句话串起《${manifest.courseTitle}》全部 ${manifest.steps.length} 幕的逻辑主线。` },
    ],
    systemPromptExtension: [
      `【当前页面：互动课程入口与课前微预习页】`,
      `课程：《${manifest.courseTitle}》`,
      subtitle ? `课程简介：${subtitle}` : '',
      `全课 ${manifest.steps.length} 幕演进大纲：\n${outline}`,
      `请针对课前预习、课程结构、先修知识衔接或课堂加入方式提供清晰解答。`,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}
