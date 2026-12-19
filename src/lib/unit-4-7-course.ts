import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_7StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_7TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only';
export type UNIT_4_7PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'teacher_reveal_only'
  | 'single_choice'
  | 'parameter_slider';

export interface UNIT_4_7PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_7PageContract {
  layout: {
    template: string;
    regions: UNIT_4_7PageRegionContract[];
  };
  interactionKind:
    | 'none'
    | 'quiz_group'
    | 'activity_card_set'
    | 'teacher_reveal_only'
    | 'single_choice'
    | 'parameter_slider';
  teacherControls: {
    releaseActivity: UNIT_4_7TeacherControlMode;
    openBrowse: UNIT_4_7TeacherControlMode;
    teacherStepReveal: UNIT_4_7TeacherControlMode;
    revealReferenceAnswer: UNIT_4_7TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  aiDeliveryMode?: string;
  figureLayoutMirror?: string;
  controlsPlacement?: string;
  controlsCollapsedByDefault?: boolean;
  previewDemoPath: string;
}

export interface UNIT_4_7StepDefinition {
  id: string;
  stage: UNIT_4_7StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_7PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_7StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_7StudentCourseState {
  kind: 'unit47_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_7StepResponse>;
}

export interface UNIT_4_7TeacherCourseSyncState {
  kind: 'teacher_sync_unit47';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_7TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_4_7_ROUTE_SEGMENT = 'unit-4-7-destroyer-hifi-design-closure';
export const UNIT_4_7_PRESET_KEY = 'unit-4-7-destroyer-hifi-design-closure-v1';
export const UNIT_4_7_RESOURCE_KEY = UNIT_4_7_ROUTE_SEGMENT;
export const UNIT_4_7_LESSON_KEY = UNIT_4_7_PRESET_KEY;
export const UNIT_4_7_STUDENT_ITEM_ID = 'student:unit47:state';
export const UNIT_4_7_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_7_STUDENT_STATE_KEY = 'course';
export const UNIT_4_7_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_7_COURSE_TITLE = '4-7：一体化实践：邮轮航向与 Car Lab 平衡内环无工具手写初设与考核 5';
export const UNIT_4_7_COURSE_SUBTITLE = 'Assessment 5: Hand-Calc Closure & AI Audit';
export const UNIT_4_7_COURSE_DESCRIPTION =
  '考核 5 一体化综合实践：完成大型邮轮航向与 Car Lab 平衡内环无工具手写初设、超星提交锁定与教师步进放行、解析基准复核及 CO3/CO4 独立评价。';

export const UNIT_4_7_STAGE_LABEL: Record<UNIT_4_7StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_7_STAGE_MAP: Record<UNIT_4_7StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_7_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

export const UNIT_4_7_LESSON_STEPS: readonly UNIT_4_7StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '考核 5 双阶段闭环：无工具手写初设与解锁协同', hint: '独立纸笔初设 → 超星拍照锁定/纸质核验 → 教师步进放行后协同裁决', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四步走完考场纪律、手写初设、解析核对与 AI 反例裁决', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：考前规则与概念自检（3 题）', hint: '匿名作答，确认锁定纪律、动力学差异与开/闭环极点概念', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '图 4-7-1 揭晓：时钟闸门、三对象模型与空白拆解卡', hint: '锁前对齐双平台时钟规则、三对象固有维度与待填写任务卡（零答案）', duration: '6 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '阶段一独立手写初设：分支 A 与 B 锁前题设对照', hint: '8 min 无工具纸笔初设 + 3 min 超星拍照锁定/纸质核验（零剧透）', duration: '12 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：邮轮固定交越频率下的校正方向评估', hint: '匿名投票判断在 ωc\'=0.50 rad/s、γ≥50° 约束下的串联校正选项', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '解锁后三条核心手算结构式装配与自核对账', hint: '教师放行后对照本人手写稿：邮轮纯比例验算、可行超前 C_A 与 Car Lab 极点配置', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '邮轮纯比例增益折衷实时探索（4 拍）', hint: '在 G_cruise(s)=0.4k/[s(4s+1)] 上实测拉高交越频率付出的裕度与超调代价', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-7-2 揭晓：手算基准与 AI 协同微调对照', hint: '直观对照分支 A 超前方案、分支 B 稳定域及 (14, 5.8) 候选微调轨迹', duration: '8 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: 'CO3 与 CO4 双维度独立计分对照', hint: '双栏对齐表 4-7-2：独立设计与权衡 vs 人机分工与反例裁决', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 独立复算工作坊', hint: '10 行脚本一键复算邮轮基准、Car Lab 极零点与低带宽反例', duration: '7 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：双对象核心边界复盘（3 题）', hint: '匿名作答，独立检验邮轮比例验算、小车参数判稳与双激励通道对比', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 5-1 非线性边界衔接', hint: '第四单元线性综合收官，迈向饱和、死区、齿隙与抗积分饱和', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_4_7_AI_PAGE_GOALS: Record<string, string> = {
  'step-01': '说明无工具手写初设、超星拍照锁定与教师步进放行三段流程。',
  'step-02': '明确四阶段路径与 CO3/CO4 双维度独立计分目标。',
  'step-03': '自检提交解锁规则、动力学差异与开闭环极点概念；闭票前防剧透。',
  'step-04': '对齐双平台时钟规则、三对象固有特征与锁前空白拆解卡；锁前零剧透。',
  'step-05': '对照双对象锁前题设与硬约束，完成 8 min 纸笔初设与超星拍照锁定；锁前零剧透。',
  'step-06': '引导结合固定交越频率约束独立评估校正方向；闭票前防剧透。',
  'step-07': '教师放行后逐拍讲解邮轮纯比例验算、可行超前与 Car Lab 极点配置公式并对照手写稿。',
  'step-08': '引导验证拉高比例增益无法同时满足 ωc=0.50 与 γ≥50°。',
  'step-09': '对比手算基准与 AI 微调候选 (14, 5.8) 的待复核风险。',
  'step-10': '对齐表 4-7-2 的双维度计分标准与四项留痕核查。',
  'step-11': '讲解 10 行核心复算脚本与双对象终端对账。',
  'step-12': '引导独立完成三道双对象边界复盘题；闭票前严防剧透。',
  'step-13': '收束第四单元线性综合闭环并衔接 5-1 非线性边界。',
};

const UNIT_4_7_LAYOUT_MAP: Record<string, string> = {
  'step-01': 'hero-media-bridge',
  'step-02': 'split-visual-explain',
  'step-03': 'live-poll-arena',
  'step-04': 'split-visual-explain',
  'step-05': 'dual-compare-stage',
  'step-06': 'live-poll-arena',
  'step-07': 'formula-assembly-theater',
  'step-08': 'compute-lab-stage',
  'step-09': 'split-visual-explain',
  'step-10': 'dual-compare-stage',
  'step-11': 'code-walkthrough-stage',
  'step-12': 'live-poll-arena',
  'step-13': 'summary-infograph-hub',
};

const UNIT_4_7_WIDGETS_MAP: Record<string, string[]> = {
  'step-03': ['accuracy_bar', 'option_distribution', 'sync_status'],
  'step-06': ['option_distribution', 'sync_status'],
  'step-08': ['param_heatmap', 'sync_status'],
  'step-12': ['accuracy_bar', 'option_distribution', 'sync_status'],
};

const UNIT_4_7_TELEMETRY_MAP: Record<string, string[]> = {
  'step-03': ['answerDistribution', 'accuracy', 'timeOnStep'],
  'step-06': ['optionDistribution', 'accuracy', 'timeOnStep'],
  'step-08': ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
  'step-12': ['answerDistribution', 'accuracy', 'timeOnStep'],
};

const UNIT_4_7_MISCONCEPTION_MAP: Record<string, string[]> = {
  'step-03': ['bypass_lock_gate', 'misread_open_loop_poles', 'open_vs_closed_poles'],
  'step-06': ['lag_at_fixed_wc'],
  'step-12': ['prop_gain_fixes_pm', 'confuse_2p_stability', 'mix_tr_and_ic_zeros'],
};

function normalizeUNIT_4_7InteractionKind(kind: string): UNIT_4_7PageContract['interactionKind'] {
  if (
    kind === 'quiz_group' ||
    kind === 'activity_card_set' ||
    kind === 'teacher_reveal_only' ||
    kind === 'single_choice' ||
    kind === 'parameter_slider'
  ) {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_7PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_4_7InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_4_7TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_4_7TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_4_7TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_4_7TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    aiDeliveryMode: step.aiContextSpec.deliveryMode,
    figureLayoutMirror: step.interactiveFigureSpec.layoutMirror,
    controlsPlacement: step.interactiveFigureSpec.controlsPlacement,
    controlsCollapsedByDefault: step.interactiveFigureSpec.controlsCollapsedByDefault,
    previewDemoPath: step.previewContract.demoPath,
  };
}

function fallbackManifestStep(step: UNIT_4_7StepDefinition): InteractiveRuntimeStepManifest {
  return {
    id: step.id,
    title: step.title,
    layout: {
      template: UNIT_4_7_LAYOUT_MAP[step.id] ?? 'split-visual-explain',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    modules: [],
    contentBlocks: {},
    evidenceSequence: [],
    interactionSpec: {
      interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
    },
    teacherControls: {
      releaseActivity: step.pageType === 'activity_card_set' || step.pageType === 'quiz_group' || step.pageType === 'single_choice'
        ? 'teacher_toggle'
        : 'not_applicable',
      openBrowse: 'teacher_toggle',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: step.pageType === 'quiz_group' || step.pageType === 'single_choice' ? 'teacher_toggle' : 'not_applicable',
    },
    studentAccess: {},
    teacherInsightSpec: { widgets: UNIT_4_7_WIDGETS_MAP[step.id] ?? ['sync_status'] },
    telemetrySpec: {
      summaryFields: UNIT_4_7_TELEMETRY_MAP[step.id] ?? ['timeOnStep'],
      misconceptionTags: UNIT_4_7_MISCONCEPTION_MAP[step.id] ?? [],
    },
    aiContextSpec: {
      pageGoal: UNIT_4_7_AI_PAGE_GOALS[step.id] ?? step.hint,
      deliveryMode: 'hidden_page_context',
    },
    interactiveFigureSpec: {},
    previewContract: { demoPath: preview(step.id) },
    acceptanceChecks: [],
  };
}

export const UNIT_4_7_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-7',
  courseTitle: UNIT_4_7_COURSE_TITLE,
  courseRouteSegment: UNIT_4_7_ROUTE_SEGMENT,
  previewMode: {},
  mediaPolicy: {},
  telemetryStrategy: 'runtime_externalized',
  teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [],
  stepOrder: UNIT_4_7_LESSON_STEPS.map((step) => step.id),
  steps: UNIT_4_7_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_7ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  const activeManifest = manifest ?? UNIT_4_7_RUNTIME_MANIFEST;
  return activeManifest.steps.find((step) => step.id === stepId) ?? activeManifest.steps[0];
}

export function getUNIT_4_7PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_7ManifestStepFromManifest(manifest, stepId));
}

export const UNIT_4_7_PAGE_CONTRACTS: Record<string, UNIT_4_7PageContract> = Object.fromEntries(
  UNIT_4_7_RUNTIME_MANIFEST.steps.map((step) => [step.id, pageContractFromManifestStep(step)]),
) as Record<string, UNIT_4_7PageContract>;

export const UNIT_4_7_PAGE_CONTRACTS_REVIEW = UNIT_4_7_PAGE_CONTRACTS;

export function getUNIT_4_7Step(stepId: string) {
  return UNIT_4_7_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_7_LESSON_STEPS[0];
}

export function getUNIT_4_7ManifestStep(stepId: string) {
  return getUNIT_4_7ManifestStepFromManifest(UNIT_4_7_RUNTIME_MANIFEST, stepId);
}

export function getUNIT_4_7PageContract(stepId: string) {
  return UNIT_4_7_PAGE_CONTRACTS[stepId] ?? UNIT_4_7_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_4_7InteractivePageType(pageType: UNIT_4_7PageType) {
  return (
    pageType === 'activity_card_set' ||
    pageType === 'teacher_reveal_only' ||
    pageType === 'quiz_group' ||
    pageType === 'single_choice' ||
    pageType === 'parameter_slider'
  );
}

export function isUNIT_4_7StepReleasedByDefault(stepId: string) {
  const contract = getUNIT_4_7PageContract(stepId);
  return (
    contract.teacherControls.releaseActivity === 'page_load_open' ||
    contract.teacherControls.releaseActivity === 'not_applicable'
  );
}

export function createEmptyUNIT_4_7StudentState(studentName: string): UNIT_4_7StudentCourseState {
  return {
    kind: 'unit47_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_7_PREMIUM_LESSON_CARD = {
  id: UNIT_4_7_RESOURCE_KEY,
  title: UNIT_4_7_COURSE_TITLE,
  description: '精品互动课：围绕考核 5 完成邮轮航向与 Car Lab 平衡内环无工具手写初设、超星锁定与教师步进放行及 CO3/CO4 独立评价。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_7_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_4_7StudentState(value: unknown): value is UNIT_4_7StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_7StudentCourseState>;
  return data.kind === 'unit47_student_state' && data.version === 1;
}

export function isUNIT_4_7TeacherSyncState(value: unknown): value is UNIT_4_7TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_7TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit47' && typeof data.activeStepId === 'string';
}

export const UNIT_4_7_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_7StudentCourseState,
  UNIT_4_7TeacherCourseSyncState,
  UNIT_4_7TeacherSyncInput
> = {
  lessonKey: UNIT_4_7_LESSON_KEY,
  studentItemId: UNIT_4_7_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_7_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_7_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_7_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_7StudentState,
  isStudentState: isUNIT_4_7StudentState,
  isTeacherSyncState: isUNIT_4_7TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit47',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_7TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_7TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_7TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_7TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_7_LESSON_STEPS,
  });
}
