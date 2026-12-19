import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  getInteractiveRuntimeStep,
  isInteractiveRuntimePageType,
  type InteractiveInteractionKind,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';

export type UNIT_4_3StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_3PageType = InteractiveInteractionKind;
export type UNIT_4_3TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'manual_release'
  | 'locked_until_release'
  | 'after_poll_close';

export interface UNIT_4_3PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_3PageContract {
  layout: {
    template: string;
    regions: UNIT_4_3PageRegionContract[];
    readingOrder: string[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_4_3TeacherControlMode;
    openBrowse: UNIT_4_3TeacherControlMode;
    teacherStepReveal: UNIT_4_3TeacherControlMode;
    revealReferenceAnswer: UNIT_4_3TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiDeliveryMode: 'hidden_page_context';
  previewDemoPath: string;
}

export interface UNIT_4_3RuntimeStepDefinition {
  id: string;
  stage: UNIT_4_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_3PageType;
}

export interface UNIT_4_3StepRuntimeMeta {
  stage: UNIT_4_3StageCode;
  duration: string;
}

export interface UNIT_4_3StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_3StudentCourseState {
  kind: 'unit43_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_3StepResponse>;
}

export interface UNIT_4_3TeacherCourseSyncState {
  kind: 'teacher_sync_unit43';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_3TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_4_3TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_4_3TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_4_3_ROUTE_SEGMENT = 'unit-4-3-initial-scheme-practice-first-validation';
export const UNIT_4_3_PRESET_KEY = 'unit-4-3-initial-scheme-practice-first-validation-v1';
export const UNIT_4_3_RESOURCE_KEY = 'unit-4-3-initial-scheme-practice-first-validation';
export const UNIT_4_3_LESSON_KEY = UNIT_4_3_PRESET_KEY;
export const UNIT_4_3_STUDENT_ITEM_ID = 'student:unit43:state';
export const UNIT_4_3_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_3_STUDENT_STATE_KEY = 'course';
export const UNIT_4_3_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_3_COURSE_TITLE = '4-3：控制架构选型：前馈复合控制、模型失配边界与局部反馈去敏';
export const UNIT_4_3_COURSE_SUBTITLE = 'Compound Control, Mismatch Limits & Local Feedback';
export const UNIT_4_3_COURSE_DESCRIPTION =
  '掌握按扰动与按输入前馈复合控制、模型失配恶化阈值（g>2；首周期 60°<θ<300°）及积分外置硬/软局部反馈去敏权衡。';

export const UNIT_4_3_STAGE_LABEL: Record<UNIT_4_3StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_3_STAGE_MAP: Record<UNIT_4_3StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_4_3_STEP_RUNTIME_META: Record<string, UNIT_4_3StepRuntimeMeta> = {
  'step-01': { stage: 'B', duration: '3 min' },
  'step-02': { stage: 'O', duration: '3 min' },
  'step-03': { stage: 'P1', duration: '5 min' },
  'step-04': { stage: 'P2', duration: '7 min' },
  'step-05': { stage: 'P2', duration: '10 min' },
  'step-06': { stage: 'P2', duration: '5 min' },
  'step-07': { stage: 'P2', duration: '8 min' },
  'step-08': { stage: 'P2', duration: '11 min' },
  'step-09': { stage: 'P2', duration: '9 min' },
  'step-10': { stage: 'P2', duration: '9 min' },
  'step-11': { stage: 'P2', duration: '6 min' },
  'step-12': { stage: 'P3', duration: '8 min' },
  'step-13': { stage: 'S', duration: '6 min' },
};

const VIEW_CONTROLS: UNIT_4_3PageContract['teacherControls'] = {
  releaseActivity: 'not_applicable',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'not_applicable',
};

const QUIZ_CONTROLS: UNIT_4_3PageContract['teacherControls'] = {
  releaseActivity: 'manual_release',
  openBrowse: 'locked_until_release',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'after_poll_close',
};

const DEMO_BASE = `/interactive-learning/courses/${UNIT_4_3_ROUTE_SEGMENT}/student/demo?step=`;

function viewContract(stepId: string, template: string, readingOrder: string[]): UNIT_4_3PageContract {
  return {
    layout: { template, regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder },
    interactionKind: 'none',
    teacherControls: VIEW_CONTROLS,
    teacherInsightWidgets: ['view_count', 'sync_status'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    aiDeliveryMode: 'hidden_page_context',
    previewDemoPath: `${DEMO_BASE}${stepId}`,
  };
}

function quizContract(stepId: string, interactionKind: 'quiz_group' | 'single_choice', readingOrder: string[]): UNIT_4_3PageContract {
  return {
    layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder },
    interactionKind,
    teacherControls: QUIZ_CONTROLS,
    teacherInsightWidgets: ['option_histogram', 'correct_rate', 'sync_status'],
    telemetrySummaryFields: ['answers', 'correctCount', 'timeOnStep'],
    aiDeliveryMode: 'hidden_page_context',
    previewDemoPath: `${DEMO_BASE}${stepId}`,
  };
}

export const UNIT_4_3_PAGE_CONTRACTS: Record<string, UNIT_4_3PageContract> = {
  'step-01': viewContract('step-01', 'hero-media-bridge', ['s01-hero', 's01-bridge']),
  'step-02': viewContract('step-02', 'split-visual-explain', ['s02-map', 's02-goals']),
  'step-03': quizContract('step-03', 'quiz_group', ['s03-quiz']),
  'step-04': viewContract('step-04', 'formula-assembly-theater', ['s04-formula', 's04-hint']),
  'step-05': viewContract('step-05', 'split-visual-explain', ['s05-fig', 's05-list']),
  'step-06': quizContract('step-06', 'single_choice', ['s06-vote']),
  'step-07': viewContract('step-07', 'dual-compare-stage', ['s07-cmp']),
  'step-08': {
    layout: { template: 'compute-lab-stage', regions: [{ id: 'stage', width: 'full', order: 1 }], readingOrder: ['s08-lab', 's08-guide'] },
    interactionKind: 'parameter_slider',
    teacherControls: VIEW_CONTROLS,
    teacherInsightWidgets: ['param_heatmap', 'sync_status'],
    telemetrySummaryFields: ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
    aiDeliveryMode: 'hidden_page_context',
    previewDemoPath: `${DEMO_BASE}step-08`,
  },
  'step-09': viewContract('step-09', 'split-visual-explain', ['s09-fig', 's09-list']),
  'step-10': viewContract('step-10', 'split-visual-explain', ['s10-fig', 's10-list']),
  'step-11': viewContract('step-11', 'code-walkthrough-stage', ['s11-code', 's11-out']),
  'step-12': quizContract('step-12', 'quiz_group', ['s12-quiz']),
  'step-13': viewContract('step-13', 'summary-infograph-hub', ['s13-info', 's13-take']),
};

export const UNIT_4_3_PRESET_STEPS: Array<
  UNIT_4_3RuntimeStepDefinition & { interactive: boolean }
> = [
  { id: 'step-01', stage: 'B', title: '架构破局入口：单回路天花板之后怎么办？', hint: '从扰动/输入前馈复合控制、模型失配阈值到局部去敏。', duration: '3 min', pageType: 'display', interactive: false },
  { id: 'step-02', stage: 'O', title: '学习目标与四阶段路线', hint: '明确扰动前馈、输入顺馈、失配边界与局部去敏四项目标。', duration: '3 min', pageType: 'display', interactive: false },
  { id: 'step-03', stage: 'P1', title: '先修基线测试（3 题）', hint: '复核前馈—反馈协同、积分环节位置效应与局部反馈。', duration: '5 min', pageType: 'quiz_group', interactive: true },
  { id: 'step-04', stage: 'P2', title: '按扰动补偿与三条核心公式预览', hint: '建立扰动全补偿、输入顺馈误差式与局部等效传函。', duration: '7 min', pageType: 'display', interactive: false },
  { id: 'step-05', stage: 'P2', title: '图 4-3-1 精读：前馈拓扑、斜坡消差与失配', hint: '核验双前馈注入点、可实现速度前馈与过补偿阈值。', duration: '10 min', pageType: 'display', interactive: false },
  { id: 'step-06', stage: 'P2', title: '随堂预测：硬反馈误包积分环节会怎样？', hint: '独立预测比例局部负反馈直接包围积分电机的型别变化。', duration: '5 min', pageType: 'single_choice', interactive: true },
  { id: 'step-07', stage: 'P2', title: '双栏对比：增益失配 vs 寄生滞后失配边界', hint: '对照两类失配恶化阈值与负反馈兜底边界。', duration: '8 min', pageType: 'display', interactive: false },
  { id: 'step-08', stage: 'P2', title: 'I 型单回路增益折衷实时探索（4 拍）', hint: '调节增益 k 亲历硬拉单回路增益压静差的裕度坍塌。', duration: '11 min', pageType: 'parameter_slider', interactive: true },
  { id: 'step-09', stage: 'P2', title: '图 4-3-2 揭晓：硬/软局部反馈去敏', hint: '量化 Km±40% 漂移下硬比例与软测速的频段分工。', duration: '9 min', pageType: 'display', interactive: false },
  { id: 'step-10', stage: 'P2', title: '三层选型收束卡与投票揭晓', hint: '揭晓投票并按三层框架框定工程初案。', duration: '9 min', pageType: 'display', interactive: false },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本', hint: '复算扰动前馈、斜坡误差与硬/软局部反馈直流增益。', duration: '6 min', pageType: 'display', interactive: false },
  { id: 'step-12', stage: 'P3', title: '随堂后测：新工况独立迁移验收（3 题）', hint: '检验低通滚降、失配阈值与新局部反馈参数。', duration: '8 min', pageType: 'quiz_group', interactive: true },
  { id: 'step-13', stage: 'S', title: '总结回顾：四象限全景图与 4-4 衔接', hint: '完成讲义末尾课后随堂核对题并衔接 4-4 优化设计。', duration: '6 min', pageType: 'display', interactive: false },
];

export function buildUNIT_4_3RuntimeSteps(
  manifest: InteractiveRuntimeManifest | null,
): UNIT_4_3RuntimeStepDefinition[] {
  if (!manifest) {
    return UNIT_4_3_PRESET_STEPS.map(({ interactive: _interactive, ...step }) => step);
  }

  return manifest.steps.map((step) => {
    const meta = UNIT_4_3_STEP_RUNTIME_META[step.id] ?? { stage: 'P2' as const, duration: '5 min' };
    const pageType =
      step.interactionSpec.interactionKind === 'none'
        ? 'display'
        : step.interactionSpec.interactionKind;

    return {
      id: step.id,
      stage: meta.stage,
      title: step.title,
      hint: step.aiContextSpec.pageGoal || step.interactionSpec.studentTask || step.title,
      duration: meta.duration,
      pageType,
    };
  });
}

export function getUNIT_4_3StepManifest(
  manifest: InteractiveRuntimeManifest,
  stepId: string,
): InteractiveRuntimeStepManifest {
  return getInteractiveRuntimeStep(manifest, stepId) ?? manifest.steps[0];
}

export function getUNIT_4_3PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
): UNIT_4_3PageContract {
  if (!manifest) {
    throw new Error('4-3 runtime manifest is required for page rendering.');
  }
  const step = getUNIT_4_3StepManifest(manifest, stepId);
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions,
      readingOrder: step.modules.map((mod) => mod.id),
    },
    interactionKind: step.interactionSpec.interactionKind,
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_4_3TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_4_3TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_4_3TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_4_3TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiDeliveryMode: 'hidden_page_context',
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function isUNIT_4_3InteractivePageType(pageType: string) {
  return isInteractiveRuntimePageType(pageType);
}

export function isUNIT_4_3AiPageType(_pageType: string) {
  return false;
}

export function createEmptyUNIT_4_3StudentState(studentName: string): UNIT_4_3StudentCourseState {
  return {
    kind: 'unit43_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_3_PREMIUM_LESSON_CARD = {
  id: 'unit-4-3-initial-scheme-practice-first-validation',
  title: UNIT_4_3_COURSE_TITLE,
  description: UNIT_4_3_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_3_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_4_3StudentState(value: unknown): value is UNIT_4_3StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_3StudentCourseState>;
  return data.kind === 'unit43_student_state' && data.version === 1;
}

export function isUNIT_4_3TeacherSyncState(value: unknown): value is UNIT_4_3TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_3TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit43' && typeof data.activeStepId === 'string';
}

export const UNIT_4_3_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_3StudentCourseState,
  UNIT_4_3TeacherCourseSyncState,
  UNIT_4_3TeacherSyncInput
> = {
  lessonKey: UNIT_4_3_LESSON_KEY,
  studentItemId: UNIT_4_3_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_3_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_3_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_3_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_3StudentState,
  isStudentState: isUNIT_4_3StudentState,
  isTeacherSyncState: isUNIT_4_3TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit43',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_3TeacherSync(input: UNIT_4_3TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_3TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_3TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_3TeacherSession(input: UNIT_4_3TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_3_PRESET_STEPS,
  });
}
