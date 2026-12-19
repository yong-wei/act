import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';
import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_8StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_8TeacherControlMode = 'not_applicable' | 'page_load_open' | 'teacher_toggle' | 'teacher_only';
export type UNIT_4_8PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'teacher_reveal_only'
  | 'single_choice'
  | 'parameter_slider';

export interface UNIT_4_8PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_8PageContract {
  layout: { template: string; regions: UNIT_4_8PageRegionContract[] };
  interactionKind: 'none' | 'quiz_group' | 'activity_card_set' | 'teacher_reveal_only' | 'single_choice' | 'parameter_slider';
  teacherControls: {
    releaseActivity: UNIT_4_8TeacherControlMode;
    openBrowse: UNIT_4_8TeacherControlMode;
    teacherStepReveal: UNIT_4_8TeacherControlMode;
    revealReferenceAnswer: UNIT_4_8TeacherControlMode;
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

export interface UNIT_4_8StepDefinition {
  id: string;
  stage: UNIT_4_8StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_8PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_8StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_8StudentCourseState {
  kind: 'unit48_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_8StepResponse>;
}

export interface UNIT_4_8TeacherCourseSyncState {
  kind: 'teacher_sync_unit48';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_8TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_4_8_ROUTE_SEGMENT = 'unit-4-8-car-lab-residual-and-ai-diagnosis';
export const UNIT_4_8_PRESET_KEY = 'unit-4-8-car-lab-residual-and-ai-diagnosis-v1';
export const UNIT_4_8_RESOURCE_KEY = UNIT_4_8_ROUTE_SEGMENT;
export const UNIT_4_8_LESSON_KEY = UNIT_4_8_PRESET_KEY;
export const UNIT_4_8_STUDENT_ITEM_ID = 'student:unit48:state';
export const UNIT_4_8_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_8_STUDENT_STATE_KEY = 'course';
export const UNIT_4_8_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_8_COURSE_TITLE = '4-8：一体化实践：Car Lab 虚实偏差归因与 AI 协同诊断实战';
export const UNIT_4_8_COURSE_SUBTITLE = 'Car Lab Sim-to-Real Residuals & Delay Margin';
export const UNIT_4_8_COURSE_DESCRIPTION =
  '基于 Car Lab 80 帧实测蓝牙遥测与教学线性剥离模型，串联船舶吃水漂移与舵机寄生惯性，开展虚实残差归因、延时容限量化与 AI 激进方案反例诊断。';

export const UNIT_4_8_STAGE_LABEL: Record<UNIT_4_8StageCode, string> = {
  B: 'B · 导入', O: 'O · 目标', P1: '前测', P2: 'P2 · 参与式学习', P3: 'P3 · 后测', S: 'S · 总结',
};

export const UNIT_4_8_STAGE_MAP: Record<UNIT_4_8StageCode, BopppsStage> = {
  B: 'BRIDGE_IN', O: 'OBJECTIVE', P1: 'PRE_ASSESSMENT', P2: 'PARTICIPATORY', P3: 'POST_ASSESSMENT', S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_8_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

export const UNIT_4_8_LESSON_STEPS: readonly UNIT_4_8StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '从理想标称曲线到实测抖动：虚实偏差归因导入', hint: '实车 80 帧遥测数据 → 线性机理剥离 → 船舶漂移与反例诊断', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四步完成三层界定、残差剥离、反例诊断与三步铁律', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：残差口径与延时概念自检（3 题）', hint: '匿名作答，核查偏置残差含义、纯滞后相频效应与增益变化影响', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '延时容限、有效裕度与静差放大三条核心公式', hint: '量化总延时、剪切频率与增益跌落对稳定性和静差的耦合作用', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-8-1 揭晓：实车遥测残差与三因素剥离', hint: '对照 80 帧蓝牙采样、线性剥离响应与船舶模型间相频退化', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：强滞后工况下调大 PD 增益的风险评估', hint: '匿名投票判断为压缩静态残差而大幅提升 PD 增益的闭环后果', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '表 4-8-1 双栏对账：Car Lab 剥离与船舶失配', hint: '同口径汇总 Car Lab 线性剥离与邮轮/驱逐舰域迁移定量退化', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '含舵机寄生滞后驱逐舰增益扫频实验（4 拍）', hint: '在 L_d(s)=2.16k/[s(0.25s+1)(0.2s+1)(0.15s+1)] 上实测加增益吞噬裕度', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-8-2 揭晓：AI 激进方案反例与 85 ms 失稳', hint: '拆解 C_AI(s)=(45, 12) 如何将延时容限压缩 2.59 倍并在恶劣滞后下发散', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '安全基线 vs AI 激进方案与工程三步铁律', hint: '双栏对比两套同口径 N=10 控制方案，固化实测异常排查顺序', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 延时容限与失配复算工作坊', hint: '实际运行 10 行脚本一键复现 Car Lab 基线、AI 反例与驱逐舰退化', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：虚实归因与延时容限复盘（3 题）', hint: '匿名作答，独立检验残差口径、延时边界与异常排查流程', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 4-9 多目标硬约束衔接', hint: '固化虚实归因与延时安全底线，迈向真实 Pareto 前沿与考核 6', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_4_8_AI_PAGE_GOALS: Record<string, string> = {
  'step-01': '划清实测 80 帧遥测、教学线性模型与船舶域迁移三类证据来源，提出诊断问题；闭票前不泄露结论。',
  'step-02': '明确四阶段诊断路线与学习目标；闭票前不泄露定量结论。',
  'step-03': '自检偏置残差口径、纯延时相移与增益跌落静差概念；闭票前防剧透。',
  'step-04': '逐拍装配有效裕度、延时容限与恒载静差放大公式。',
  'step-05': '精读图 4-8-1 辨析采样偏置、滤波延时与船舶失配来源。',
  'step-06': '引导评估强滞后下调大 PD 增益的风险；闭票前防剧透。',
  'step-07': '对照表 4-8-1 汇总 Car Lab 与船舶对象退化幅度。',
  'step-08': '引导在驱逐舰含舵机滞后回路上验证加增益吞噬裕度规律。',
  'step-09': '剖析图 4-8-2 中 AI 激进方案容限坍塌与 85 ms 失稳根因。',
  'step-10': '固化“总延时 → 延时容限 → 寄生极点/漂移”三步诊断铁律。',
  'step-11': '讲解 10 行 Octave 脚本实跑与终端对账。',
  'step-12': '引导独立完成三道中性复盘题；闭票前严防剧透。',
  'step-13': '收束虚实偏差归因并衔接 4-9 多目标硬约束寻优。',
};

const UNIT_4_8_LAYOUT_MAP: Record<string, string> = {
  'step-01': 'hero-media-bridge', 'step-02': 'split-visual-explain', 'step-03': 'live-poll-arena',
  'step-04': 'formula-assembly-theater', 'step-05': 'split-visual-explain', 'step-06': 'live-poll-arena',
  'step-07': 'dual-compare-stage', 'step-08': 'compute-lab-stage', 'step-09': 'split-visual-explain',
  'step-10': 'dual-compare-stage', 'step-11': 'code-walkthrough-stage', 'step-12': 'live-poll-arena',
  'step-13': 'summary-infograph-hub',
};

const UNIT_4_8_WIDGETS_MAP: Record<string, string[]> = {
  'step-03': ['accuracy_bar', 'option_distribution', 'sync_status'],
  'step-06': ['option_distribution', 'sync_status'],
  'step-08': ['param_heatmap', 'sync_status'],
  'step-12': ['accuracy_bar', 'option_distribution', 'sync_status'],
};

const UNIT_4_8_TELEMETRY_MAP: Record<string, string[]> = {
  'step-03': ['answerDistribution', 'accuracy', 'timeOnStep'],
  'step-06': ['optionDistribution', 'accuracy', 'timeOnStep'],
  'step-08': ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
  'step-12': ['answerDistribution', 'accuracy', 'timeOnStep'],
};

const UNIT_4_8_MISCONCEPTION_MAP: Record<string, string[]> = {
  'step-03': ['misread_bias_rmse', 'delay_mag_vs_phase', 'gain_drop_steady_bias'],
  'step-06': ['high_gain_delay_blindspot'],
  'step-12': ['delay_margin_inverse_wc', 'extrapolate_light_delay', 'wrong_diag_order'],
};

function normalizeUNIT_4_8InteractionKind(kind: string): UNIT_4_8PageContract['interactionKind'] {
  if (kind === 'quiz_group' || kind === 'activity_card_set' || kind === 'teacher_reveal_only' || kind === 'single_choice' || kind === 'parameter_slider') {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_8PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_4_8InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_4_8TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_4_8TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_4_8TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_4_8TeacherControlMode,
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

function fallbackManifestStep(step: UNIT_4_8StepDefinition): InteractiveRuntimeStepManifest {
  return {
    id: step.id, title: step.title,
    layout: { template: UNIT_4_8_LAYOUT_MAP[step.id] ?? 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }] },
    modules: [], contentBlocks: {}, evidenceSequence: [],
    interactionSpec: { interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType },
    teacherControls: {
      releaseActivity: step.pageType === 'quiz_group' || step.pageType === 'single_choice' ? 'teacher_toggle' : 'not_applicable',
      openBrowse: 'teacher_toggle',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: step.pageType === 'quiz_group' || step.pageType === 'single_choice' ? 'teacher_toggle' : 'not_applicable',
    },
    studentAccess: {},
    teacherInsightSpec: { widgets: UNIT_4_8_WIDGETS_MAP[step.id] ?? ['sync_status'] },
    telemetrySpec: { summaryFields: UNIT_4_8_TELEMETRY_MAP[step.id] ?? ['timeOnStep'], misconceptionTags: UNIT_4_8_MISCONCEPTION_MAP[step.id] ?? [] },
    aiContextSpec: { pageGoal: UNIT_4_8_AI_PAGE_GOALS[step.id] ?? step.hint, deliveryMode: 'hidden_page_context' },
    interactiveFigureSpec: {}, previewContract: { demoPath: preview(step.id) }, acceptanceChecks: [],
  };
}

export const UNIT_4_8_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-8', courseTitle: UNIT_4_8_COURSE_TITLE, courseRouteSegment: UNIT_4_8_ROUTE_SEGMENT,
  previewMode: {}, mediaPolicy: {}, telemetryStrategy: 'runtime_externalized', teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [], stepOrder: UNIT_4_8_LESSON_STEPS.map((s) => s.id), steps: UNIT_4_8_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_8ManifestStepFromManifest(manifest: InteractiveRuntimeManifest | null | undefined, stepId: string) {
  const active = manifest ?? UNIT_4_8_RUNTIME_MANIFEST;
  return active.steps.find((s) => s.id === stepId) ?? active.steps[0];
}

export function getUNIT_4_8PageContractFromManifest(manifest: InteractiveRuntimeManifest | null | undefined, stepId: string) {
  return pageContractFromManifestStep(getUNIT_4_8ManifestStepFromManifest(manifest, stepId));
}

export const UNIT_4_8_PAGE_CONTRACTS: Record<string, UNIT_4_8PageContract> = Object.fromEntries(
  UNIT_4_8_RUNTIME_MANIFEST.steps.map((s) => [s.id, pageContractFromManifestStep(s)]),
) as Record<string, UNIT_4_8PageContract>;

export const UNIT_4_8_PREMIUM_LESSON_CARD = {
  id: UNIT_4_8_RESOURCE_KEY,
  title: UNIT_4_8_COURSE_TITLE,
  description: '精品互动课：基于 Car Lab 80 帧实测遥测与教学剥离模型，开展虚实残差归因、延时容限量化与 AI 反例诊断。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_8_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function createEmptyUNIT_4_8StudentState(studentName: string): UNIT_4_8StudentCourseState {
  return { kind: 'unit48_student_state', version: 1, studentName, updatedAt: Date.now(), responses: {} };
}

export function isUNIT_4_8StudentState(value: unknown): value is UNIT_4_8StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<UNIT_4_8StudentCourseState>;
  return d.kind === 'unit48_student_state' && d.version === 1;
}

export function isUNIT_4_8TeacherSyncState(value: unknown): value is UNIT_4_8TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<UNIT_4_8TeacherCourseSyncState>;
  return d.kind === 'teacher_sync_unit48' && typeof d.activeStepId === 'string';
}

export const UNIT_4_8_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_8StudentCourseState,
  UNIT_4_8TeacherCourseSyncState,
  UNIT_4_8TeacherSyncInput
> = {
  lessonKey: UNIT_4_8_LESSON_KEY,
  studentItemId: UNIT_4_8_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_8_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_8_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_8_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_8StudentState,
  isStudentState: isUNIT_4_8StudentState,
  isTeacherSyncState: isUNIT_4_8TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit48',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export async function finalizeUNIT_4_8TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({ ...input, steps: UNIT_4_8_LESSON_STEPS });
}
