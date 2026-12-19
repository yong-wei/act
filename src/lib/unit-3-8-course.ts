import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  getInteractiveRuntimeStep,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_8StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_8TeacherControlMode =
  | 'not_applicable'
  | 'separate_toggle'
  | 'teacher_toggle'
  | 'page_load_open'
  | 'teacher_only'
  | 'always_on';

export type UNIT_3_8PageType =
  | 'none'
  | 'display'
  | 'single_choice'
  | 'parameter_slider'
  | 'quiz_group'
  | 'row_focus_toggle'
  | 'curve_compare_panel'
  | 'activity_cards'
  | 'step_reveal'
  | 'reason_chain'
  | 'matrix_choice_cards'
  | 'card_sort'
  | 'hotspot_labeling'
  | 'band_focus_panel'
  | 'goal_cards'
  | 'evidence_mark_cards'
  | 'structured_compare'
  | 'scheme_vote_cards'
  | 'reflection_card'
  | 'teacher_reveal_only';

export interface UNIT_3_8PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_8PageContract {
  layout: {
    template: string;
    regions: UNIT_3_8PageRegionContract[];
  };
  interactionKind: UNIT_3_8PageType;
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiDeliveryMode?: 'hidden_page_context';
  teacherControls: {
    releaseActivity: UNIT_3_8TeacherControlMode;
    openBrowse: UNIT_3_8TeacherControlMode;
    teacherStepReveal: UNIT_3_8TeacherControlMode;
    revealReferenceAnswer: UNIT_3_8TeacherControlMode;
    instructorDemoTools: string[];
  };
  previewDemoPath: string;
}

export interface UNIT_3_8StepDefinition {
  id: string;
  stage: UNIT_3_8StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_8PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_8StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_8StudentCourseState {
  kind: 'unit38_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_8StepResponse>;
}

export interface UNIT_3_8TeacherCourseSyncState {
  kind: 'teacher_sync_unit38';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_8TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_8TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_8TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_8_ROUTE_SEGMENT = 'unit-3-8-frequency-domain-translation-judgment';
export const UNIT_3_8_PRESET_KEY = 'unit-3-8-frequency-domain-translation-judgment-v1';
export const UNIT_3_8_RESOURCE_KEY = 'unit-3-8-frequency-domain-translation-judgment';
export const UNIT_3_8_LESSON_KEY = UNIT_3_8_PRESET_KEY;
export const UNIT_3_8_STUDENT_ITEM_ID = 'student:unit38:state';
export const UNIT_3_8_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_8_STUDENT_STATE_KEY = 'course';
export const UNIT_3_8_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_8_COURSE_TITLE = '3-8 实验：根轨迹读图验证与主导极点失效反例实验';
export const UNIT_3_8_COURSE_SUBTITLE = 'Root Locus Reading & Dominant-Pole Counterexample Lab';
export const UNIT_3_8_COURSE_DESCRIPTION =
  '围绕四字段独立判断证据锁定流程、三阶航向系统双段非连通合规窗口与三大失效反例开关（附加零点、偶极子残余、第三实极点渐变）构建一体化根轨迹校验实验。';

export const UNIT_3_8_STAGE_LABEL: Record<UNIT_3_8StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_8_STAGE_MAP: Record<UNIT_3_8StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_3_8PageContract {
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions.map((region) => ({
        id: region.id,
        width: region.width,
        order: region.order,
      })),
    },
    interactionKind: step.interactionSpec.interactionKind as UNIT_3_8PageType,
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_3_8TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_3_8TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_3_8TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_3_8TeacherControlMode,
      instructorDemoTools: [],
    },
    previewDemoPath:
      step.previewContract.demoPath ||
      `/interactive-learning/courses/${UNIT_3_8_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
  };
}

export const UNIT_3_8_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_8PageType>([
  'single_choice',
  'parameter_slider',
  'quiz_group',
  'row_focus_toggle',
  'curve_compare_panel',
  'activity_cards',
  'step_reveal',
  'reason_chain',
  'matrix_choice_cards',
  'card_sort',
  'hotspot_labeling',
  'band_focus_panel',
  'goal_cards',
  'evidence_mark_cards',
  'structured_compare',
  'scheme_vote_cards',
  'reflection_card',
  'teacher_reveal_only',
]);

interface Unit38InternalStepConfig extends UNIT_3_8StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_8_INTERNAL_STEPS: readonly Unit38InternalStepConfig[] = [
  { id: 'step-01', stage: 'B', title: '场景导入：为何“先看曲线再凑解释”会失真', hint: '从主导极点降阶常见隐患切入，建立独立预测与失效验证纪律。', duration: '5 分钟', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '实验目标、四字段留痕与 3-9 衔接边界', hint: '明确四项核心实验目标、分步锁定纪律与 3-9 航向四版本控制器衔接。', duration: '4 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修基线唤醒（P1 前测）', hint: '匿名作答两道先修基线题，提交并待教师揭晓前保持锁定。', duration: '5 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution'] },
  { id: 'step-04', stage: 'P2', title: '四字段纪律、增益换算与三大关键节点推导', hint: '覆盖一与二前半：四字段锁定规程、K*=12K、分离点、虚轴临界点与 ζ=0.5 标杆点。', duration: '8 分钟', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '实验任务一：先预测后校核与高频 Bode 分化', hint: '依托图 3-8-1 对照 K*=14.625 处二阶预测 T2 与完整三阶 T3 的时频域偏差。', duration: '8 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂快检 1：原开环轨迹实部比约束判别', hint: '围绕原开环三阶对象共轭分支根之和与第三极点实部比下限开展匿名单选快检。', duration: '5 分钟', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_distribution', 'reveal_correction_rate'] },
  { id: 'step-07', stage: 'P2', title: '非连通双段合规窗口 vs 超界缺口双栏对照', hint: '对照 [6.312, 9.423] ∪ [12.100, 16.858] 与中间缺口 (9.423, 12.100) 的误差带重入行为。', duration: '7 分钟', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: '三阶航向标杆实时根轨迹实验台（5 拍实测）', hint: '依托 root_locus_lab 实测 G(s)=K*/[s(s+2)(s+6)] 在双段窗口、缺口与临界点的切换。', duration: '8 分钟', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '实验任务二：开关 A（附加零点）与开关 B（偶极子残余）', hint: '锁定主导极点 -0.75±j1.2990 与直流增益 1，实测零点前冲、逆响应与偶极子畸变。', duration: '7 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: '开关 C 渐变迟滞实证与四字段证据归档', hint: '剖析第三实极点比 r=6→5→2.2 渐变压低超调与推迟峰值，收束四字段修正规程。', duration: '7 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB 与 GNU Octave 双兼容复算脚本', hint: '10 行双兼容脚本复现 T3 与三大失效反例开关的关键阶跃指标。', duration: '10 分钟', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '后测综合验收：根之和核算、偶极子效应与零点初响应', hint: '三道全新算例检验根之和推算、非理想偶极子扰动与左右半零点初响应特征。', duration: '11 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution', 'top_error_question'] },
  { id: 'step-13', stage: 'S', title: '本实验验收清单、课后自测与 3-9 衔接预告', hint: '四象限收束四字段证据、双段合规窗、三开关反例与 3-9 航向四版本预告。', duration: '5 分钟', pageType: 'display', stageLayout: 'summary-infograph-hub', widgets: ['session_finalize_ready'] },
];

function inferUNIT_3_8Stage(stepId: string): UNIT_3_8StageCode {
  if (stepId === 'step-01') return 'B';
  if (stepId === 'step-02') return 'O';
  if (stepId === 'step-03') return 'P1';
  if (stepId === 'step-12') return 'P3';
  if (stepId === 'step-13') return 'S';
  return 'P2';
}

function inferUNIT_3_8Duration(stepId: string): string {
  return UNIT_3_8_INTERNAL_STEPS.find((s) => s.id === stepId)?.duration ?? '5 分钟';
}

export const UNIT_3_8_LESSON_STEPS: UNIT_3_8StepDefinition[] = UNIT_3_8_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export function buildUNIT_3_8RuntimeSteps(
  manifest: InteractiveRuntimeManifest | null | undefined,
): UNIT_3_8StepDefinition[] {
  if (!manifest) {
    return UNIT_3_8_LESSON_STEPS;
  }

  return manifest.steps.map((step) => ({
    id: step.id,
    stage: inferUNIT_3_8Stage(step.id),
    title: step.title,
    hint: step.aiContextSpec.pageGoal || step.interactionSpec.studentTask || step.title,
    duration: inferUNIT_3_8Duration(step.id),
    pageType: step.interactionSpec.interactionKind as UNIT_3_8PageType,
  }));
}

export function getUNIT_3_8Step(stepId: string) {
  return UNIT_3_8_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_8_LESSON_STEPS[0];
}

function fallbackPageContract(stepId: string): UNIT_3_8PageContract {
  const step =
    UNIT_3_8_INTERNAL_STEPS.find((s) => s.id === stepId) ?? UNIT_3_8_INTERNAL_STEPS[0];
  const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
  return {
    layout: {
      template: step.stageLayout,
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: step.pageType === 'display' ? 'none' : step.pageType,
    teacherInsightWidgets: [...step.widgets],
    telemetrySummaryFields: isQuiz
      ? ['selectedOption', 'resultState', 'timeOnStep']
      : step.id === 'step-08'
        ? ['gain', 'timeOnStep']
        : ['viewed', 'timeOnStep'],
    misconceptionTags: [],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: {
      releaseActivity: isQuiz ? 'teacher_toggle' : 'not_applicable',
      openBrowse: isQuiz ? 'teacher_only' : 'page_load_open',
      teacherStepReveal: isQuiz ? 'not_applicable' : 'teacher_only',
      revealReferenceAnswer: isQuiz ? 'teacher_toggle' : 'not_applicable',
      instructorDemoTools: [],
    },
    previewDemoPath: `/interactive-learning/courses/${UNIT_3_8_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
  };
}

export const UNIT_3_8_PAGE_CONTRACTS: Record<string, UNIT_3_8PageContract> = Object.fromEntries(
  UNIT_3_8_LESSON_STEPS.map((step) => [step.id, fallbackPageContract(step.id)]),
);

export function getUNIT_3_8ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) return null;
  return getInteractiveRuntimeStep(manifest, stepId) ?? manifest.steps[0] ?? null;
}

export function getUNIT_3_8PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  const step = getUNIT_3_8ManifestStepFromManifest(manifest, stepId);
  return step ? pageContractFromManifestStep(step) : fallbackPageContract(stepId);
}

export function getUNIT_3_8PageContract(stepId: string) {
  return UNIT_3_8_PAGE_CONTRACTS[stepId] ?? UNIT_3_8_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_8InteractivePageType(pageType: UNIT_3_8PageType) {
  return UNIT_3_8_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_8AiPageType(_pageType: UNIT_3_8PageType) {
  return false;
}

export function createEmptyUNIT_3_8StudentState(studentName: string): UNIT_3_8StudentCourseState {
  return {
    kind: 'unit38_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_8_PREMIUM_LESSON_CARD = {
  id: 'unit-3-8-frequency-domain-translation-judgment',
  title: UNIT_3_8_COURSE_TITLE,
  description: '精品互动实验课：四字段独立预测锁定、三阶航向双段窗口校验与三大失效反例开关实证。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_8_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_8_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-8/media/3-8-fig-01-rlocus-window-validation.webp',
  'step-07': '/course-runtime/lessons/3-8/media/3-8-fig-01-rlocus-window-validation.webp',
  'step-09': '/course-runtime/lessons/3-8/media/3-8-fig-02-three-counterexample-switches.webp',
  'step-10': '/course-runtime/lessons/3-8/media/3-8-fig-02-three-counterexample-switches.webp',
};

export function getUNIT_3_8MediaSrc(stepId: string) {
  return UNIT_3_8_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_8StudentState(value: unknown): value is UNIT_3_8StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_8StudentCourseState>;
  return data.kind === 'unit38_student_state' && data.version === 1;
}

export function isUNIT_3_8TeacherSyncState(value: unknown): value is UNIT_3_8TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_8TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit38' && typeof data.activeStepId === 'string';
}

export const UNIT_3_8_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_8StudentCourseState,
  UNIT_3_8TeacherCourseSyncState,
  UNIT_3_8TeacherSyncInput
> = {
  lessonKey: UNIT_3_8_LESSON_KEY,
  studentItemId: UNIT_3_8_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_8_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_8_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_8_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_8StudentState,
  isStudentState: isUNIT_3_8StudentState,
  isTeacherSyncState: isUNIT_3_8TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit38',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_8TeacherSync(input: UNIT_3_8TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_8TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_3_8TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_3_8TeacherSession(input: UNIT_3_8TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_8_LESSON_STEPS,
  });
}
