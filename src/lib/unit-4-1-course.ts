import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_1PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'single_choice'
  | 'quiz_group'
  | 'parameter_slider'
  | 'triple_match'
  | 'card_sort'
  | 'structured_compare'
  | 'task_card_workspace';
export type UNIT_4_1TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'manual_release'
  | 'locked_until_release'
  | 'after_poll_close';

export interface UNIT_4_1PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_1PageContract {
  layout: {
    template: string;
    regions: UNIT_4_1PageRegionContract[];
    readingOrder: string[];
  };
  interactionKind: Exclude<UNIT_4_1PageType, 'display'> | 'none';
  interactionArchetype: string;
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiDeliveryMode: 'hidden_page_context';
  teacherControls?: {
    releaseActivity: UNIT_4_1TeacherControlMode;
    openBrowse: UNIT_4_1TeacherControlMode;
    teacherStepReveal: UNIT_4_1TeacherControlMode;
    revealReferenceAnswer: UNIT_4_1TeacherControlMode;
  };
  figureLayoutMirror?: string;
  controlsPlacement?: 'below_figure';
  controlsCollapsedByDefault?: boolean;
  previewDemoPath: string;
}

export interface UNIT_4_1StepDefinition {
  id: string;
  stage: UNIT_4_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_1PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_1StudentCourseState {
  kind: 'unit41_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_1StepResponse>;
  viewedStepIds?: string[];
  controlParameterSnapshots?: Record<string, Record<string, string>>;
}

export interface UNIT_4_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit41';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_4_1TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_4_1TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_4_1_ROUTE_SEGMENT = 'unit-4-1-design-task-expression';
export const UNIT_4_1_PRESET_KEY = 'unit-4-1-design-task-expression-v1';
export const UNIT_4_1_RESOURCE_KEY = 'unit-4-1-design-task-expression';
export const UNIT_4_1_LESSON_KEY = UNIT_4_1_PRESET_KEY;
export const UNIT_4_1_STUDENT_ITEM_ID = 'student:unit41:state';
export const UNIT_4_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_1_STUDENT_STATE_KEY = 'course';
export const UNIT_4_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_1_COURSE_TITLE = '4-1 工程设计任务与约束表达：积分准则、物理限幅与二自由度架构';
export const UNIT_4_1_COURSE_SUBTITLE = 'Design Task Expression & Constraints';
export const UNIT_4_1_COURSE_DESCRIPTION =
  '建立硬约束/软目标/观察指标契约，掌握 ISE/IAE/ITSE/ITAE 与阶跃/斜坡原型边界、双积分带宽平方封顶与二自由度前置预滤波/无差拍同口径裁决。';

export const UNIT_4_1_STAGE_LABEL: Record<UNIT_4_1StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_1_STAGE_MAP: Record<UNIT_4_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_4_1_PAGE_CONTRACTS: Record<string, UNIT_4_1PageContract> = {
  'step-01': {
    layout: { template: 'hero-media-bridge', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s01-hero", "s01-bridge"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-01',
  },
  'step-02': {
    layout: { template: 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s02-map", "s02-goals"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-02',
  },
  'step-03': {
    layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s03-quiz"] },
    interactionKind: 'quiz_group',
    interactionArchetype: 'quiz_group',
    teacherInsightWidgets: ["option_histogram", "correct_rate", "sync_status"],
    telemetrySummaryFields: ["answers", "correctCount", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'manual_release', openBrowse: 'locked_until_release', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'after_poll_close' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-03',
  },
  'step-04': {
    layout: { template: 'formula-assembly-theater', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s04-eq", "s04-note"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-04',
  },
  'step-05': {
    layout: { template: 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s05-fig", "s05-list"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-05',
  },
  'step-06': {
    layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s06-quiz"] },
    interactionKind: 'single_choice',
    interactionArchetype: 'single_choice',
    teacherInsightWidgets: ["option_histogram", "correct_rate", "sync_status"],
    telemetrySummaryFields: ["answers", "correctCount", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'manual_release', openBrowse: 'locked_until_release', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'after_poll_close' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-06',
  },
  'step-07': {
    layout: { template: 'dual-compare-stage', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s07-cmp"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-07',
  },
  'step-08': {
    layout: { template: 'compute-lab-stage', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s08-lab", "s08-guide"] },
    interactionKind: 'parameter_slider',
    interactionArchetype: 'parameter_slider',
    teacherInsightWidgets: ["param_heatmap", "sync_status"],
    telemetrySummaryFields: ["zeta", "wn", "feasible_satisfied", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-08',
  },
  'step-09': {
    layout: { template: 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s09-fig", "s09-list"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-09',
  },
  'step-10': {
    layout: { template: 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s10-fig", "s10-list"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-10',
  },
  'step-11': {
    layout: { template: 'code-walkthrough-stage', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s11-code", "s11-out"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-11',
  },
  'step-12': {
    layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s12-quiz"] },
    interactionKind: 'quiz_group',
    interactionArchetype: 'quiz_group',
    teacherInsightWidgets: ["option_histogram", "correct_rate", "sync_status"],
    telemetrySummaryFields: ["answers", "correctCount", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'manual_release', openBrowse: 'locked_until_release', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'after_poll_close' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-12',
  },
  'step-13': {
    layout: { template: 'summary-infograph-hub', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ["s13-info", "s13-take"] },
    interactionKind: 'none',
    interactionArchetype: 'none',
    teacherInsightWidgets: ["view_count", "sync_status"],
    telemetrySummaryFields: ["viewed", "timeOnStep"],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: { releaseActivity: 'not_applicable', openBrowse: 'page_load_open', teacherStepReveal: 'teacher_only', revealReferenceAnswer: 'not_applicable' },
    previewDemoPath: '/interactive-learning/courses/unit-4-1-design-task-expression/student/demo?step=step-13',
  },
};

export const UNIT_4_1_INTERACTIVE_PAGE_TYPES = new Set<UNIT_4_1PageType>([
  'binary_choice',
  'single_choice',
  'quiz_group',
  'parameter_slider',
  'triple_match',
  'card_sort',
  'structured_compare',
  'task_card_workspace',
]);

export const UNIT_4_1_LESSON_STEPS: UNIT_4_1StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '任务表达入口：从模糊需求到工程约束契约', hint: '围绕硬约束/软目标/观察指标进入第四单元综合设计起点。', duration: '3 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '本次课程目标与四阶段路线图', hint: '明确积分准则、带宽平方封顶与二自由度裁决目标及 4-2 衔接。', duration: '3 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '先修前测：ITAE 原型与任务角色辨析', hint: '独立完成 2 道先修诊断选择题并提交。', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '核心公式剧场：积分泛函、带宽平方约束与预滤波', hint: '逐拍建立积分准则、双积分限幅公式与二自由度跟踪关系。', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-1-1 精读：积分倾向、三大拓扑与带宽封顶', hint: '精读阻尼倾向、三大拓扑框图与 u_max=75 封顶（不含第 4 节答案）。', duration: '8 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '随堂预测：二自由度前置预滤波对超调的影响', hint: '在揭晓温控双方案仿真与图 4-1-2 前独立投票预测。', duration: '6 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '双栏对比：串联校正 vs 局部反馈校正', hint: '对照位置、抗扰特征与真有理/严格真预滤波控制峰值差异。', duration: '8 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '二阶可行域实时探索（5 拍实测）', hint: '调节阻尼比 ζ 与自然频率 ωn，对照 ISE、ITAE 与无差拍二阶原型落点。', duration: '11 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-1-2 揭晓：二自由度预滤波与控制峰值', hint: '核对消零点超调剧降、全时程控制峰值与反制动谷值。', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '连续无差拍系数表与双层反转裁决', hint: '对照表 4-1-3 同口径硬约束、软目标与观察指标执行一票否决。', duration: '8 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本', hint: '逐段阅读温控双候选硬软观察指标复算脚本。', duration: '6 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：全新参数独立迁移验收（3 题）', hint: '独立完成 R0=2 限幅、三阶斜坡原型与新温控对象裁决。', duration: '9 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '总结回顾：四象限全景图与 4-2 衔接', hint: '完成讲义末尾课后随堂核对题并衔接 4-2 回路整形。', duration: '6 min', pageType: 'summary' },
] as const;

function pageTypeFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_1PageType {
  const kind = step.interactionSpec.interactionKind;
  if (kind === 'none' || kind === 'display' || kind === 'summary') {
    return step.id === 'step-13' ? 'summary' : 'display';
  }
  if (
    kind === 'binary_choice' ||
    kind === 'single_choice' ||
    kind === 'quiz_group' ||
    kind === 'parameter_slider' ||
    kind === 'triple_match' ||
    kind === 'card_sort' ||
    kind === 'structured_compare' ||
    kind === 'task_card_workspace'
  ) {
    return kind;
  }
  return 'display';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_1PageContract {
  const pageType = pageTypeFromManifestStep(step);
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions,
      readingOrder: step.modules.map((mod) => mod.id),
    },
    interactionKind: pageType === 'display' || pageType === 'summary' ? 'none' : pageType,
    interactionArchetype: step.interactionSpec.interactionKind,
    teacherControls: step.teacherControls,
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiDeliveryMode: 'hidden_page_context',
    figureLayoutMirror: step.interactiveFigureSpec.layoutMirror,
    controlsPlacement: step.interactiveFigureSpec.controlsPlacement === 'below_figure' ? 'below_figure' : undefined,
    controlsCollapsedByDefault: step.interactiveFigureSpec.controlsCollapsedByDefault,
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function getUNIT_4_1ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('4-1 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_4_1PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_1ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_4_1Step(stepId: string) {
  return UNIT_4_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_1_LESSON_STEPS[0];
}

export function getUNIT_4_1PageContract(stepId: string) {
  return UNIT_4_1_PAGE_CONTRACTS[stepId] ?? UNIT_4_1_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_4_1InteractivePageType(pageType: UNIT_4_1PageType) {
  return pageType !== 'display' && pageType !== 'summary' && UNIT_4_1_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_4_1AiPageType(_pageType: UNIT_4_1PageType) {
  return false;
}

export function createEmptyUNIT_4_1StudentState(studentName: string): UNIT_4_1StudentCourseState {
  return {
    kind: 'unit41_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    controlParameterSnapshots: {},
  };
}

export const UNIT_4_1_PREMIUM_LESSON_CARD = {
  id: 'unit-4-1-design-task-expression',
  title: UNIT_4_1_COURSE_TITLE,
  description: '精品互动课：建立硬约束/软目标契约、积分准则、带宽平方封顶与二自由度预滤波裁决。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_4_1_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/4-1/media/4-1-fig-01-integral-criteria-and-bandwidth-cap.webp',
  'step-09': '/course-runtime/lessons/4-1/media/4-1-fig-02-topology-and-deadbeat-comparison.webp',
  'step-10': '/course-runtime/lessons/4-1/media/4-1-fig-02-topology-and-deadbeat-comparison.webp',
};

export function getUNIT_4_1MediaSrc(stepId: string) {
  return UNIT_4_1_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_4_1StudentState(value: unknown): value is UNIT_4_1StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_4_1StudentCourseState>;
  return data.kind === 'unit41_student_state' && data.version === 1;
}

export function isUNIT_4_1TeacherSyncState(value: unknown): value is UNIT_4_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_4_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit41' && typeof data.activeStepId === 'string';
}

export const UNIT_4_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_1StudentCourseState,
  UNIT_4_1TeacherCourseSyncState,
  UNIT_4_1TeacherSyncInput
> = {
  lessonKey: UNIT_4_1_LESSON_KEY,
  studentItemId: UNIT_4_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_1StudentState,
  isStudentState: isUNIT_4_1StudentState,
  isTeacherSyncState: isUNIT_4_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit41',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_1TeacherSync(input: UNIT_4_1TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_1TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled?: Record<string, boolean> | null;
  localTeacherRevealProgress?: Record<string, number> | null;
  teacherSyncState: UNIT_4_1TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_1TeacherSession(input: UNIT_4_1TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_1_LESSON_STEPS,
  });
}
