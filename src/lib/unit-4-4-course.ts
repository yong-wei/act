import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_4StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_4TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_direct'
  | 'teacher_only';

export type UNIT_4_4PageType =
  | 'display'
  | 'quiz_group'
  | 'activity_card_set'
  | 'single_choice'
  | 'parameter_slider'
  | 'teacher_reveal_only'
  | 'task_card_workspace';

export type UNIT_4_4InteractionKind =
  | 'none'
  | 'quiz_group'
  | 'activity_card_set'
  | 'single_choice'
  | 'parameter_slider'
  | 'teacher_reveal_only'
  | 'task_card_workspace';

export interface UNIT_4_4PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_4PageContract {
  layout: {
    template: string;
    regions: UNIT_4_4PageRegionContract[];
  };
  interactionKind: UNIT_4_4InteractionKind;
  teacherControls: {
    releaseActivity: UNIT_4_4TeacherControlMode;
    openBrowse: UNIT_4_4TeacherControlMode;
    teacherStepReveal: UNIT_4_4TeacherControlMode;
    revealReferenceAnswer: UNIT_4_4TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  previewDemoPath: string;
}

export interface UNIT_4_4StepDefinition {
  id: string;
  stage: UNIT_4_4StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_4PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_4StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_4StudentCourseState {
  kind: 'unit44_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_4StepResponse>;
}

export interface UNIT_4_4TeacherCourseSyncState {
  kind: 'teacher_sync_unit44';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_4TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_4_4TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_4_4TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_4_4_ROUTE_SEGMENT = 'unit-4-4-fixed-structure-optimization-modeling';
export const UNIT_4_4_PRESET_KEY = 'unit-4-4-fixed-structure-optimization-modeling-v1';
export const UNIT_4_4_RESOURCE_KEY = 'unit-4-4-fixed-structure-optimization-modeling';
export const UNIT_4_4_LESSON_KEY = UNIT_4_4_PRESET_KEY;
export const UNIT_4_4_STUDENT_ITEM_ID = 'student:unit44:state';
export const UNIT_4_4_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_4_STUDENT_STATE_KEY = 'course';
export const UNIT_4_4_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_4_COURSE_TITLE = '4-4：经典串联校正设计：校正网络机理、Bode 频域整形、期望特性与根轨迹配置';
export const UNIT_4_4_COURSE_SUBTITLE = 'Classical Series Compensation, Desired Log Characteristics & Root Locus';
export const UNIT_4_4_COURSE_DESCRIPTION =
  '掌握超前/滞后/滞后-超前串联网络机理、Bode 超前 ωm 对齐与滞后避相、期望对数特性（典型 I/II 型）、根轨迹角亏平分线法、近原点偶极子与陷波器抑振边界。';

export const UNIT_4_4_STAGE_LABEL: Record<UNIT_4_4StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_4_STAGE_MAP: Record<UNIT_4_4StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_4_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_4PageContract {
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions.map((region) => ({
        id: region.id,
        width: region.width,
        order: region.order,
      })),
    },
    interactionKind: step.interactionSpec.interactionKind as UNIT_4_4InteractionKind,
    teacherControls: step.teacherControls,
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    previewDemoPath: step.previewContract.demoPath || preview(step.id),
  };
}

const UNIT_4_4_VIEW_CONTROLS: UNIT_4_4PageContract['teacherControls'] = {
  releaseActivity: 'not_applicable',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'not_applicable',
};

const UNIT_4_4_QUIZ_CONTROLS: UNIT_4_4PageContract['teacherControls'] = {
  releaseActivity: 'teacher_toggle',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'teacher_toggle',
};

function viewContract44(stepId: string, template: string): UNIT_4_4PageContract {
  return {
    layout: { template, regions: [{ id: 'stage', width: 'full', order: 1 }] },
    interactionKind: 'none',
    teacherControls: UNIT_4_4_VIEW_CONTROLS,
    teacherInsightWidgets: ['view_count', 'sync_status'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    misconceptionTags: [],
    aiPageGoal: '',
    previewDemoPath: preview(stepId),
  };
}

function quizContract44(stepId: string, interactionKind: 'quiz_group' | 'single_choice'): UNIT_4_4PageContract {
  return {
    layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }] },
    interactionKind,
    teacherControls: UNIT_4_4_QUIZ_CONTROLS,
    teacherInsightWidgets: ['poll_bar_chart', 'misconception_cluster', 'sync_status'],
    telemetrySummaryFields: ['optionDistribution', 'correctRate', 'misconceptionCounts'],
    misconceptionTags: [],
    aiPageGoal: '',
    previewDemoPath: preview(stepId),
  };
}

export const UNIT_4_4_PAGE_CONTRACTS: Record<string, UNIT_4_4PageContract> = {
  'step-01': viewContract44('step-01', 'hero-media-bridge'),
  'step-02': viewContract44('step-02', 'split-visual-explain'),
  'step-03': quizContract44('step-03', 'quiz_group'),
  'step-04': viewContract44('step-04', 'formula-assembly-theater'),
  'step-05': viewContract44('step-05', 'split-visual-explain'),
  'step-06': quizContract44('step-06', 'single_choice'),
  'step-07': viewContract44('step-07', 'dual-compare-stage'),
  'step-08': {
    layout: { template: 'compute-lab-stage', regions: [{ id: 'stage', width: 'full', order: 1 }] },
    interactionKind: 'parameter_slider',
    teacherControls: UNIT_4_4_VIEW_CONTROLS,
    teacherInsightWidgets: ['param_heatmap', 'sync_status'],
    telemetrySummaryFields: ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
    misconceptionTags: [],
    aiPageGoal: '',
    previewDemoPath: preview('step-08'),
  },
  'step-09': viewContract44('step-09', 'split-visual-explain'),
  'step-10': viewContract44('step-10', 'dual-compare-stage'),
  'step-11': viewContract44('step-11', 'code-walkthrough-stage'),
  'step-12': quizContract44('step-12', 'quiz_group'),
  'step-13': viewContract44('step-13', 'summary-infograph-hub'),
};

const UNIT_4_4_INTERACTIVE_PAGE_TYPES = new Set<UNIT_4_4PageType>([
  'quiz_group',
  'activity_card_set',
  'single_choice',
  'parameter_slider',
  'teacher_reveal_only',
  'task_card_workspace',
]);

const UNIT_4_4_PER_CARD_QUIZ_STEPS = new Set(['step-03', 'step-06', 'step-12']);
const UNIT_4_4_PER_CARD_TEXT_STEPS = new Set<string>();

export const UNIT_4_4_PARETO_FRONT_READING_BULLETS = [
  '越往左走，控制能量更小，但 ITAE 会明显变差。',
  '越往上走，拖尾改善有限，但动作代价更容易被压低。',
  'Pareto front 不是绝对最优点，而是一族可继续保留的候选。',
] as const;

export const UNIT_4_4_PARETO_POINT_READING_BULLETS = [
  '从 P_3 走向 P_1，可以显著压低 ITAE，但必须接受更高控制能量。',
  '从 P_1 回到 P_3，可以大幅节省动作代价，但必须接受更长拖尾。',
  'P_2 夹在中间，没有把另一边彻底碾压掉。',
] as const;

export const UNIT_4_4_LESSON_STEPS: readonly UNIT_4_4StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '串联校正破局：没有精确逆模型怎么修补系统？', hint: '承接 4-3 架构选型，建立串联网络、Bode 整形、期望特性与根轨迹配置主线。', duration: '5 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四条核心目标与 Bode 超前唯一完整手算示范分工。', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：频域与根轨迹直觉诊断（3 题）', hint: '检测无源超前增益补偿、滞后救裕度机理与根轨迹相角亏量。', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '三大经典串联校正网络频段机理', hint: '逐行装配超前、滞后与滞后-超前标准化传函及物理代价。', duration: '10 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-4-1 揭晓：三大网络、根轨迹与陷波器预览', hint: '三拍导览归一化 Bode、角亏平分线/偶极子与陷波频率漂移。', duration: '6 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：滞后网络全频负相角为何反而能救裕度？', hint: '辨析高频衰减左移截止频率与相角补偿的物理区别。', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: 'Bode 图串联校正主线：超前手算与滞后/复合选型', hint: '对照唯一完整超前 ωm 对齐手算、滞后三步法与滞后-超前选型判据。', duration: '16 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '纯比例增益推高至目标穿越点的裕度崩塌（4 拍）', hint: '拖动 k∈[0.20, 2.50] 亲历扩带宽不加超前的代价。', duration: '8 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-4-2 揭晓：期望对数特性（典型 I/II 型）与 Bode 综合', hint: '由 Ld(ω)-L0(ω) 反推正则校正器并辨析典型 I/II 型稳态与超调折中。', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '根轨迹角亏平分线、近原点偶极子与陷波器边界', hint: '双栏对照复平面几何配置与轻阻尼机械谐振峰频率漂移警示。', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 独立复算工作坊（10 行脚本）', hint: '复算 Bode 超前/滞后、典型 I/II 型、角亏偶极子与陷波失稳。', duration: '4 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：新工况独立迁移验收（3 题）', hint: '检验超前/滞后机理、典型 I/II 型稳态误差与偶极子/陷波边界。', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 4-5 实用 PID 及工程失配衔接', hint: '四大支柱收束经典串联校正，并衔接 4-5 实用 PID 与选型矩阵。', duration: '4 min', pageType: 'display' },
] as const;

function fallbackManifestStep(step: UNIT_4_4StepDefinition): InteractiveRuntimeStepManifest {
  const contract = UNIT_4_4_PAGE_CONTRACTS[step.id];
  return {
    id: step.id,
    title: step.title,
    layout: contract.layout,
    modules: [],
    contentBlocks: {},
    evidenceSequence: [],
    interactionSpec: {
      interactionKind: contract.interactionKind,
    },
    teacherControls: contract.teacherControls,
    studentAccess: {},
    teacherInsightSpec: { widgets: contract.teacherInsightWidgets },
    telemetrySpec: {
      summaryFields: contract.telemetrySummaryFields,
      misconceptionTags: contract.misconceptionTags ?? [],
    },
    aiContextSpec: {
      pageGoal: contract.aiPageGoal,
      deliveryMode: 'hidden_page_context',
    },
    interactiveFigureSpec: {},
    previewContract: { demoPath: contract.previewDemoPath },
    acceptanceChecks: [],
  };
}

export const UNIT_4_4_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-4',
  courseTitle: UNIT_4_4_COURSE_TITLE,
  courseRouteSegment: UNIT_4_4_ROUTE_SEGMENT,
  previewMode: {},
  mediaPolicy: {},
  telemetryStrategy: 'runtime_externalized',
  teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [],
  stepOrder: UNIT_4_4_LESSON_STEPS.map((step) => step.id),
  steps: UNIT_4_4_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_4ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  const activeManifest = manifest ?? UNIT_4_4_RUNTIME_MANIFEST;
  return activeManifest.steps.find((step) => step.id === stepId) ?? activeManifest.steps[0];
}

export function getUNIT_4_4PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_4ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_4_4Step(stepId: string) {
  return UNIT_4_4_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_4_LESSON_STEPS[0];
}

export function getUNIT_4_4PageContract(stepId: string) {
  return UNIT_4_4_PAGE_CONTRACTS[stepId] ?? UNIT_4_4_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_4_4InteractivePageType(pageType: UNIT_4_4PageType) {
  return UNIT_4_4_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_4_4AiPageType(_pageType: UNIT_4_4PageType) {
  return false;
}

export function isUNIT_4_4StepReleasedByDefault(
  stepId: string,
  manifest?: InteractiveRuntimeManifest | null,
) {
  const contract = manifest
    ? getUNIT_4_4PageContractFromManifest(manifest, stepId)
    : getUNIT_4_4PageContract(stepId);
  return (
    contract.teacherControls.releaseActivity === 'page_load_open' ||
    contract.teacherControls.releaseActivity === 'not_applicable'
  );
}

export function isUNIT_4_4PerCardQuizStep(stepId: string) {
  return UNIT_4_4_PER_CARD_QUIZ_STEPS.has(stepId);
}

export function isUNIT_4_4PerCardTextStep(stepId: string) {
  return UNIT_4_4_PER_CARD_TEXT_STEPS.has(stepId);
}

export function createEmptyUNIT_4_4StudentState(studentName: string): UNIT_4_4StudentCourseState {
  return {
    kind: 'unit44_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_4_PREMIUM_LESSON_CARD = {
  id: 'unit-4-4-fixed-structure-optimization-modeling',
  title: UNIT_4_4_COURSE_TITLE,
  description: '精品互动课：系统掌握三大串联校正网络、Bode 超前/滞后/滞后-超前、典型 I/II 型期望特性与根轨迹配置。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_4_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_4_4_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/4-4/media/4-4-fig-01-series-networks-and-root-locus.webp',
  'step-09': '/course-runtime/lessons/4-4/media/4-4-fig-02-bode-desired-and-notch.webp',
};

export function getUNIT_4_4MediaSrc(stepId: string) {
  return UNIT_4_4_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_4_4StudentState(value: unknown): value is UNIT_4_4StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_4StudentCourseState>;
  return data.kind === 'unit44_student_state' && data.version === 1;
}

export function isUNIT_4_4TeacherSyncState(value: unknown): value is UNIT_4_4TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_4TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit44' && typeof data.activeStepId === 'string';
}

export const UNIT_4_4_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_4StudentCourseState,
  UNIT_4_4TeacherCourseSyncState,
  UNIT_4_4TeacherSyncInput
> = {
  lessonKey: UNIT_4_4_LESSON_KEY,
  studentItemId: UNIT_4_4_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_4_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_4_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_4_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_4StudentState,
  isStudentState: isUNIT_4_4StudentState,
  isTeacherSyncState: isUNIT_4_4TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit44',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_4TeacherSync(input: UNIT_4_4TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_4TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_4TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_4TeacherSession(input: UNIT_4_4TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_4_LESSON_STEPS,
  });
}
