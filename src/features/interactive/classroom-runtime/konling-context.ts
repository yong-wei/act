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
      { label: '定速巡航难在哪？', question: '为什么远洋货轮只把油门固定在某一个刻度，遇到逆风和满载时还是守不住 10 节？' },
      { label: '本讲学什么？', question: '今天这节课围绕远洋船舶巡航，要讲清哪几种控制思路？' },
    ],
    'step-02': [
      { label: '四条目标怎么看？', question: '本讲的四条学习目标之间是如何从“认结构”一步步走到“做权衡”的？' },
      { label: '课前只需什么基础？', question: '听懂今天这节课需要提前学高数或专业基础课吗，还是会算简单比例就够了？' },
    ],
    'step-03': [
      { label: '算术题提示', question: '请别直接告诉我答案选项，只提示我怎么根据 y = 2u 判断输入从 5 变成 4 时输出怎么变。' },
      { label: '为何先测比例？', question: '这道简单的乘除法比例题，和后面船舶推力与航速的关系有什么联系？' },
    ],
    'step-04': [
      { label: '区分 y 和 yₘ', question: '实际航速 y(t) 和测量到的航速 yₘ(t) 为什么不能直接画等号？' },
      { label: '人类操作怎么对应？', question: '船长的眼睛、大脑和双手推拉杆，分别对应自动控制系统里的哪三个部分？' },
    ],
    'step-05': [
      { label: '开环为何不知掉速？', question: '固定指令 u=5 时，遇到逆风船已经掉速到 8.0 节了，为什么推进指令还是纹丝不动？' },
      { label: '开环还有优点吗？', question: '既然开环遇到风浪会掉速，现实中为什么还有不少设备愿意用开环控制？' },
    ],
    'step-06': [
      { label: '比较点做减法有何用？', question: '把测速回传 yₘ 接回输入端做 e = r − yₘ 的减法，为什么就能让控制器“看见风浪”？' },
      { label: '双向纠偏怎么理解？', question: '当航速偏慢和航速偏快时，负反馈控制器分别是怎么增推或减推的？' },
    ],
    'step-07': [
      { label: '区分两种“掉速”', question: '逆风时 K=4.5 的稳态航速是 8.8 节，为什么说“逆风额外掉速是 0.2 节”而不是 1.2 节？' },
      { label: '为何还留残余差值？', question: '为什么只要比例增益 K 是有限的正数，纯比例负反馈静水下也达不到整整 10.0 节？' },
    ],
    'step-08': [
      { label: '先思考不猜答案', question: '请先别揭晓选项，如果我把测速回传的极性接反了，航速稍微偏低一点时会发生什么连锁反应？' },
      { label: '正反馈一定发散吗？', question: '正反馈总是把微小的偏离越推越大，那它的极性本身是不是就单独决定了系统会不会失稳？' },
    ],
    'step-09': [
      { label: '两种前馈差在哪？', question: '按可测扰动前馈 u=5−d̂ 和目标前馈 u=5+Ke 各自解决什么问题，又各有什么盲区？' },
      { label: '复合为何能接力？', question: '把“按可测扰动前馈”和“温和负反馈”叠在一起，它们是怎么分工配合的？' },
    ],
    'step-10': [
      { label: '单 K 矛盾怎么启发？', question: '别直接告诉我改选哪个方案，帮我算清逆风约束对 K 的下限和测速跳变对 K 的上限为什么打架？' },
      { label: '9.31 节和 |Δu| 有何不同？', question: '测速传感器长期偏高 0.2 节时航速稳在 9.31 节，和瞬间假跳变引起推力跳变 |Δu|=0.2K 是一回事吗？' },
    ],
    'step-11': [
      { label: '对照表怎么读最快？', question: '同一艘船在静水、逆风、满载和测速跳变四种考题下，四类策略各自的短板在哪里？' },
      { label: '实际工程怎么选型？', question: '如果船上既能测风速、又担心风速表偶尔不准，选哪种控制结构最稳妥？' },
    ],
    'step-12': [
      { label: '做题思路点拨', question: '请给我一个检验控制策略和约束上限的判断思路，先不要说出正确选项字母。' },
      { label: '热水槽和船舶有何相通？', question: '判断热水槽甲/乙/丙属于哪种控制方式时，最关键要盯住哪两件事？' },
    ],
    'step-13': [
      { label: '一分钟复盘全讲', question: '帮我用 1 分钟串联今天从“固定开环”到“前馈-反馈复合”以及“三类代价”的核心结论。' },
      { label: '衔接下一讲 1-2', question: '今天一直用静态关系看问题，下一讲《1-2：多域联动直觉与第 2 轮全景速通》会多出什么新视角？' },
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
  activeCardId?: string,
): string {
  const parts: string[] = [
    `【当前互动课程页面上下文】`,
    `课程：《${manifest.courseTitle}》（课次 ${manifest.lessonId}，共 ${manifest.steps.length} 幕）`,
    `当前幕：第 ${manifest.steps.findIndex((s) => s.id === step.id) + 1} 幕 / ${manifest.steps.length} 幕 —「${step.title}」`,
    `教学环节：${step.bopppsStage ?? '核心探究'}；舞台版式：${step.stageLayout ?? 'stage'}；访问角色：${role}`,
  ];

  const allBeats = step.beats ?? [];
  const isLearnerRole = role === 'student' || role === 'guest';
  const revealedBeats = isLearnerRole ? allBeats.slice(0, beatIndex + 1) : allBeats;
  const futureBeats = isLearnerRole ? allBeats.slice(beatIndex + 1) : [];
  const beat = allBeats[beatIndex];
  if (beat) {
    parts.push(`当前节拍（第 ${beatIndex + 1}/${allBeats.length || 1} 拍）：${beat.label}${beat.cue ? ` —— ${beat.cue}` : ''}`);
  }
  if (revealedBeats.length > 1) {
    parts.push(
      `当前已展示节拍线索：\n- ${revealedBeats.map((b, i) => `拍 ${i + 1} ${b.label}${b.cue ? `：${b.cue}` : ''}`).join('\n- ')}`,
    );
  }

  if (step.aiContextSpec?.pageGoal) {
    parts.push(`本幕教学目标：${step.aiContextSpec.pageGoal}`);
  }

  if (step.aiContextSpec?.forbiddenScope?.length) {
    parts.push(
      `【本幕严禁提前引入的术语与范围】${step.aiContextSpec.forbiddenScope.join('、')}。严禁主动提及、推导或使用上述超前概念！`,
    );
  }

  const revealedModuleSet = new Set(revealedBeats.flatMap((b) => b.visibleModuleIds ?? []));
  const futureOnlyModuleSet = new Set(
    futureBeats.flatMap((b) => b.visibleModuleIds ?? []).filter((id) => !revealedModuleSet.has(id)),
  );
  const visibleModules = step.modules.filter((mod) => !futureOnlyModuleSet.has(mod.id));

  // Extract screen formulas, code, and key takeaways from currently revealed modules only
  const formulas: string[] = [];
  const keyBullets: string[] = [];
  let codeSnippet = '';

  for (const mod of visibleModules) {
    const p = mod.payload ?? {};
    if (typeof p.formula === 'string' && p.formula.trim()) {
      formulas.push(p.formula.trim());
    }
    if (Array.isArray(p.formulaLines)) {
      for (const fl of p.formulaLines as Array<{ id?: string; label?: string; tokens?: Array<{ latex?: string }> }>) {
        if (
          isLearnerRole
          && beat?.formulaLineIds?.length
          && fl.id
          && !revealedBeats.some((b) => b.formulaLineIds?.includes(fl.id!))
        ) {
          continue;
        }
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
      const items = p.items as Array<{ title?: string; text?: string }>;
      const cappedItems = isLearnerRole && allBeats.length > 1 ? items.slice(0, beatIndex + 1) : items;
      for (const item of cappedItems) {
        if (item?.text) keyBullets.push(`${item.title ? `${item.title}：` : ''}${item.text}`);
      }
    }
    const rawSnippet =
      typeof p.code === 'string' && p.code.trim()
        ? p.code
        : typeof p.source === 'string' && p.source.trim()
          ? p.source
          : null;
    if (rawSnippet) {
      codeSnippet = rawSnippet.trim();
    }
  }

  if (formulas.length > 0) {
    parts.push(`本幕核心公式：\n- ${formulas.join('\n- ')}`);
  }
  if (keyBullets.length > 0) {
    parts.push(`本幕核心要点：\n- ${keyBullets.slice(0, 6).join('\n- ')}`);
  }
  if (codeSnippet) {
    parts.push(`本幕展示代码：\n\`\`\`\n${codeSnippet}\n\`\`\``);
  }

  const cards = step.interactionSpec.activityCards ?? [];
  const needsAntiSpoilerGuard =
    isLearnerRole
    && !isAnswerRevealed
    && (cards.length > 0
      || step.stageLayout === 'compute-lab-stage'
      || step.stageLayout === 'live-poll-arena'
      || step.aiContextSpec?.antiSpoiler === true);

  if (step.handoutDrawer?.sections?.length && !needsAntiSpoilerGuard) {
    const safeSections = step.handoutDrawer.sections
      .filter((sec) => !isLearnerRole || isAnswerRevealed || !/解答|答案|参考/.test(sec.title))
      .slice(0, 3);
    const handoutLines = safeSections
      .map((sec) => `${sec.title}：${sec.body ?? (sec.bullets ?? []).join('；')}`)
      .filter(Boolean);
    if (handoutLines.length > 0) {
      parts.push(`配套深读讲义背景：\n- ${handoutLines.join('\n- ')}`);
    }
  }

  if (liveLabSummary?.staticShipCruise) {
    const sc = liveLabSummary.staticShipCruise;
    parts.push(
      `学生当前静态巡航实验状态：控制模式=${sc.mode}，反馈增益 K=${sc.K.toFixed(1)}，逆风 d=${sc.windDisturbanceD.toFixed(1)}，推进系数 a=${sc.coeffA.toFixed(1)}，单步测速噪声 Δn=${sc.noiseStepDn.toFixed(2)}；稳态航速=${sc.actualSteadySpeed.toFixed(2)} 节，逆风额外掉速=${sc.windExtraDrop.toFixed(2)} 节（约束 ≤0.10：${sc.windConstraintMet ? '达标' : '未达标'}），瞬时推力跳变 |Δu|=${sc.noiseAbsDeltaU.toFixed(2)}（约束 ≤1.20：${sc.noiseConstraintMet ? '达标' : '未达标'}）。`,
    );
  } else if (liveLabSummary) {
    const paramStr = Object.entries(liveLabSummary.params)
      .map(([k, v]) => `${k}=${v.toFixed(2)}`)
      .join(', ');
    const m = liveLabSummary.metrics;
    parts.push(
      `学生当前实时仿真状态（场景 ${liveLabSummary.scene}）：参数(${paramStr})；实时指标 tr=${m.riseTimeSec?.toFixed(2) ?? '—'}s, tp=${m.peakTimeSec?.toFixed(2) ?? '—'}s, Mp=${m.overshootPct?.toFixed(1) ?? '—'}%, ts=${m.settlingTimeSec?.toFixed(2) ?? '—'}s${
        m.phaseMarginDeg != null ? `, 相角裕度 γ=${m.phaseMarginDeg.toFixed(1)}°` : ''
      }${m.gainMarginDb != null ? `, 幅值裕度 Kg=${m.gainMarginDb.toFixed(2)} dB` : ''}${
        m.feasibleSatisfied != null ? `, 可行域达标=${m.feasibleSatisfied ? '是' : '否'}` : ''
      }。`,
    );
  }

  const visibleCards =
    cards.length > 1 && isLearnerRole && !isAnswerRevealed
      ? (() => {
          if (activeCardId) {
            const matched = cards.find((c) => c.id === activeCardId);
            if (matched) return [matched];
          }
          return cards.slice(0, Math.min(cards.length, beatIndex + 1));
        })()
      : cards;
  if (visibleCards.length > 0) {
    parts.push(`本幕课堂互动题面：${visibleCards.map((c) => c.prompt).join('；')}`);
  }
  if (needsAntiSpoilerGuard) {
    parts.push('【防剧透教学铁律】当前处于作答或未揭晓阶段，严禁直接说出标准答案选项字母、最终参数或完整改写方案！请只通过物理直觉、图像规律和数学关系做苏格拉底式启发引导。');
  } else if (visibleCards.length > 0) {
    parts.push('当前处于答案已揭晓/复盘或教师视角，可结合参考解析完整剖析思路与常见误区。');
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
  activeCardId?: string;
}): ClassroomKonlingContextUpdate {
  const { manifest, step, beatIndex, role, isAnswerRevealed, liveLabSummary, activeCardId } = input;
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

  const isLearnerRole = role === 'student' || role === 'guest';
  const visibleBeats = isLearnerRole ? (step.beats?.slice(0, beatIndex + 1) ?? []) : (step.beats ?? []);
  const objectives = [
    step.aiContextSpec?.pageGoal,
    ...visibleBeats.map((b) => `${b.label}${b.cue ? `：${b.cue}` : ''}`),
  ].filter((item): item is string => Boolean(item && item.trim()));

  const resolvedTools = step.aiContextSpec?.tools?.length
    ? Array.from(new Set(['get_interactive_status', ...step.aiContextSpec.tools]))
    : ['get_interactive_status', 'analyze_concept', 'provide_guidance'];

  return {
    courseId,
    courseTitle: manifest.courseTitle,
    pageType: mapLayoutToPageType(step),
    stepId: step.id,
    topic: step.title,
    learningObjectives: objectives.slice(0, 5),
    knowledgeType: mapBopppsToKnowledgeType(step),
    stage: mapBopppsToStage(step.bopppsStage),
    tools: resolvedTools,
    quickQuestions,
    systemPromptExtension: summarizeStepContentForPrompt(
      manifest,
      step,
      beatIndex,
      role,
      isAnswerRevealed,
      liveLabSummary,
      activeCardId,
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
