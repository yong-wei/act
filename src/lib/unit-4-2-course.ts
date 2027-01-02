import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_2StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_2TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'manual_release'
  | 'locked_until_release'
  | 'after_poll_close';

export type UNIT_4_2PageType =
  | 'display'
  | 'summary'
  | 'single_choice'
  | 'parameter_slider'
  | 'step_reveal'
  | 'drag_match'
  | 'quiz_group'
  | 'activity_card_set'
  | 'interactive_figure_submit'
  | 'multi_select_matrix'
  | 'worked_example_reveal'
  | 'task_card_workspace'
  | 'quiz_card_grid';

export interface UNIT_4_2PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_2PageContract {
  layout: {
    template: string;
    regions: UNIT_4_2PageRegionContract[];
    readingOrder: string[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_4_2TeacherControlMode;
    openBrowse: UNIT_4_2TeacherControlMode;
    teacherStepReveal: UNIT_4_2TeacherControlMode;
    revealReferenceAnswer: UNIT_4_2TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiDeliveryMode: 'hidden_page_context';
  figureLayoutMirror?: string;
  controlsPlacement?: string;
  controlsCollapsedByDefault?: boolean;
  aiPageGoal?: string;
  previewDemoPath: string;
}

export interface UNIT_4_2StepDefinition {
  id: string;
  stage: UNIT_4_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_2PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_2StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_2StudentCourseState {
  kind: 'unit42_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_2StepResponse>;
}

export interface UNIT_4_2TeacherCourseSyncState {
  kind: 'teacher_sync_unit42';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_2TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_4_2TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_4_2TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_4_2_ROUTE_SEGMENT = 'unit-4-2-controller-selection-first-start';
export const UNIT_4_2_PRESET_KEY = 'unit-4-2-controller-selection-first-start-v1';
export const UNIT_4_2_RESOURCE_KEY = 'unit-4-2-controller-selection-first-start';
export const UNIT_4_2_LESSON_KEY = UNIT_4_2_PRESET_KEY;
export const UNIT_4_2_STUDENT_ITEM_ID = 'student:unit42:state';
export const UNIT_4_2_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_2_STUDENT_STATE_KEY = 'course';
export const UNIT_4_2_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_2_COURSE_TITLE = '4-2：灵敏度守恒极限、水床效应与频域回路成形设计';
export const UNIT_4_2_COURSE_SUBTITLE = 'Sensitivity Limits, Waterbed Effect & Loop Shaping';
export const UNIT_4_2_COURSE_DESCRIPTION =
  '掌握四灵敏度恒等分离、Bode 水床积分守恒、RHP 零极点带宽夹逼、Ms 圆盘双裕度兜底与三频段频域回路成形联合校核。';

export const UNIT_4_2_STAGE_LABEL: Record<UNIT_4_2StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_2_STAGE_MAP: Record<UNIT_4_2StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(interactionKind: string, stepId?: string): UNIT_4_2PageType {
  if (interactionKind === 'none' || interactionKind === 'display' || interactionKind === 'summary') {
    return stepId === 'step-13' ? 'summary' : 'display';
  }
  if (
    interactionKind === 'single_choice' ||
    interactionKind === 'parameter_slider' ||
    interactionKind === 'quiz_group' ||
    interactionKind === 'activity_card_set' ||
    interactionKind === 'multi_select_matrix' ||
    interactionKind === 'drag_match' ||
    interactionKind === 'step_reveal' ||
    interactionKind === 'worked_example_reveal' ||
    interactionKind === 'interactive_figure_submit' ||
    interactionKind === 'task_card_workspace' ||
    interactionKind === 'quiz_card_grid'
  ) {
    return interactionKind;
  }
  return 'display';
}

const STEP_SOURCE = [
  { id: 'step-01', stage: 'B', title: '守恒极限入口：拿掉限幅后性能自由吗？', hint: '从灵敏度恒等式、水床积分到三频段回路成形建立频域物理边界。', duration: '4 min', interactionKind: 'none' },
  { id: 'step-02', stage: 'O', title: '学习目标与四阶段路线', hint: '明确恒等分离、水床积分、Ms 兜底与回路成形四项产出。', duration: '4 min', interactionKind: 'none' },
  { id: 'step-03', stage: 'P1', title: '先修基线测试（3 题）', hint: '复核扰动与噪声冲突、纯滞后判稳及双裕度基线。', duration: '6 min', interactionKind: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '四灵敏度恒等式与三大守恒律预览', hint: '建立 Gang of Four 映射并预览三条结构守恒公式。', duration: '8 min', interactionKind: 'none' },
  { id: 'step-05', stage: 'P2', title: '图 4-2-1 精读：水床积分、夹逼与圆盘', hint: '定量检验 A/B 标杆水床面积、倒立摆冲突区与 1/Ms 禁区圆。', duration: '11 min', interactionKind: 'none' },
  { id: 'step-06', stage: 'P2', title: '随堂预测：对数横轴目测面积为何错判水床？', hint: '在揭晓实测前独立判断 Bode 对数坐标与水床积分横轴的差异。', duration: '5 min', interactionKind: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '双栏对比：经验带宽夹逼 vs 最大灵敏度兜底界', hint: '区分经验估算尺度与内插下界及 Ms 双裕度门槛。', duration: '9 min', interactionKind: 'none' },
  { id: 'step-08', stage: 'P2', title: '三阶航向标杆增益折衷实时探索（5 拍）', hint: '拖动增益倍率 k 实测截止频率外扩与 Ms/超调权衡。', duration: '11 min', interactionKind: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-2-2 揭晓：回路成形与四灵敏度', hint: '检验三阶标杆包络约束、Gang of Four 与 0.5C/1.0C/2.0C 权衡。', duration: '10 min', interactionKind: 'none' },
  { id: 'step-10', stage: 'P2', title: '四灵敏度全谱特征点对账（表 4-2-3）', hint: '逐频点复核低频抗扰边、截止频率、Ms 峰点与高频抑噪边。', duration: '6 min', interactionKind: 'none' },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本', hint: '复算水床积分、Loop Shaping 裕度与三档增益灵敏度峰值。', duration: '5 min', interactionKind: 'none' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：新工况独立迁移验收（3 题）', hint: '检验水床坐标与前提、内插下界与 Ms=1.50 双裕度底线。', duration: '6 min', interactionKind: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '总结回顾：四象限全景图与 4-3 衔接', hint: '完成讲义末尾课后随堂核对题并衔接 4-3 结构选型。', duration: '5 min', interactionKind: 'none' },
] as const;

const VIEW_CONTROLS: UNIT_4_2PageContract['teacherControls'] = {
  releaseActivity: 'not_applicable',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'not_applicable',
};

const QUIZ_CONTROLS: UNIT_4_2PageContract['teacherControls'] = {
  releaseActivity: 'manual_release',
  openBrowse: 'locked_until_release',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'after_poll_close',
};

const DEMO_BASE = `/interactive-learning/courses/${UNIT_4_2_ROUTE_SEGMENT}/student/demo?step=`;

function viewContract(stepId: string, template: string, readingOrder: string[]): UNIT_4_2PageContract {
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

function quizContract(stepId: string, interactionKind: 'quiz_group' | 'single_choice', readingOrder: string[]): UNIT_4_2PageContract {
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

export const UNIT_4_2_PAGE_CONTRACTS: Record<string, UNIT_4_2PageContract> = {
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
    telemetrySummaryFields: ['gain', 'phaseMarginDeg', 'closedLoopStable', 'timeOnStep'],
    aiDeliveryMode: 'hidden_page_context',
    previewDemoPath: `${DEMO_BASE}step-08`,
  },
  'step-09': viewContract('step-09', 'split-visual-explain', ['s09-fig', 's09-list']),
  'step-10': viewContract('step-10', 'split-visual-explain', ['s10-fig', 's10-list']),
  'step-11': viewContract('step-11', 'code-walkthrough-stage', ['s11-code', 's11-out']),
  'step-12': quizContract('step-12', 'quiz_group', ['s12-quiz']),
  'step-13': viewContract('step-13', 'summary-infograph-hub', ['s13-info', 's13-take']),
};

export const UNIT_4_2_LESSON_STEPS: UNIT_4_2StepDefinition[] = STEP_SOURCE.map((step) => ({
  id: step.id,
  stage: step.stage as UNIT_4_2StageCode,
  title: step.title,
  hint: step.hint,
  duration: step.duration,
  pageType: pageTypeFromInteraction(step.interactionKind, step.id),
}));

export const UNIT_4_2_INTERACTIVE_PAGE_TYPES = new Set<UNIT_4_2PageType>(
  UNIT_4_2_LESSON_STEPS
    .map((step) => step.pageType)
    .filter((pageType): pageType is Exclude<UNIT_4_2PageType, 'display' | 'summary'> => pageType !== 'display' && pageType !== 'summary'),
);

export function getUNIT_4_2Step(stepId: string) {
  return UNIT_4_2_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_2_LESSON_STEPS[0];
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_2PageContract {
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions,
      readingOrder: step.modules.map((mod) => mod.id),
    },
    interactionKind: step.interactionSpec.interactionKind,
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_4_2TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_4_2TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_4_2TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_4_2TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiDeliveryMode: 'hidden_page_context',
    figureLayoutMirror: step.interactiveFigureSpec.layoutMirror,
    controlsPlacement: step.interactiveFigureSpec.controlsPlacement,
    controlsCollapsedByDefault: step.interactiveFigureSpec.controlsCollapsedByDefault,
    aiPageGoal: step.aiContextSpec.pageGoal,
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function getUNIT_4_2ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('4-2 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_4_2PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_2ManifestStepFromManifest(manifest, stepId));
}

export function isUNIT_4_2InteractivePageType(pageType: UNIT_4_2PageType) {
  return UNIT_4_2_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_4_2AiPageType(_pageType: UNIT_4_2PageType) {
  return false;
}

export function createEmptyUNIT_4_2StudentState(studentName: string): UNIT_4_2StudentCourseState {
  return {
    kind: 'unit42_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_2_PREMIUM_LESSON_CARD = {
  id: 'unit-4-2-controller-selection-first-start',
  title: UNIT_4_2_COURSE_TITLE,
  description: UNIT_4_2_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_2_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_4_2_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/4-2/media/4-2-fig-01-waterbed-and-bandwidth-squeeze.webp',
  'step-09': '/course-runtime/lessons/4-2/media/4-2-fig-02-loop-shaping-and-gang-of-four.webp',
  'step-10': '/course-runtime/lessons/4-2/media/4-2-fig-02-loop-shaping-and-gang-of-four.webp',
};

export function getUNIT_4_2MediaSrc(stepId: string) {
  return UNIT_4_2_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_4_2StudentState(value: unknown): value is UNIT_4_2StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_4_2StudentCourseState>;
  return data.kind === 'unit42_student_state' && data.version === 1;
}

export function isUNIT_4_2TeacherSyncState(value: unknown): value is UNIT_4_2TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_4_2TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit42' && typeof data.activeStepId === 'string';
}

export const UNIT_4_2_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_2StudentCourseState,
  UNIT_4_2TeacherCourseSyncState,
  UNIT_4_2TeacherSyncInput
> = {
  lessonKey: UNIT_4_2_LESSON_KEY,
  studentItemId: UNIT_4_2_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_2_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_2_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_2_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_2StudentState,
  isStudentState: isUNIT_4_2StudentState,
  isTeacherSyncState: isUNIT_4_2TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit42',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_2TeacherSync(input: UNIT_4_2TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_2TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_2TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_2TeacherSession(input: UNIT_4_2TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_2_LESSON_STEPS,
  });
}
