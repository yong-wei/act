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

export type UNIT_3_9StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_9PageType = InteractiveInteractionKind;
export type UNIT_3_9TeacherControlMode = string;

export interface UNIT_3_9PageContract {
  layout: {
    template: string;
    regions: Array<{ id: string; width: string; order: number }>;
  };
  interactionKind: UNIT_3_9PageType;
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags: string[];
  aiDeliveryMode: 'hidden_page_context';
  teacherControls: {
    releaseActivity: UNIT_3_9TeacherControlMode;
    openBrowse: UNIT_3_9TeacherControlMode;
    teacherStepReveal: UNIT_3_9TeacherControlMode;
    revealReferenceAnswer: UNIT_3_9TeacherControlMode;
    instructorDemoTools: string[];
  };
  previewDemoPath: string;
}

export interface UNIT_3_9StepDefinition {
  id: string;
  stage: UNIT_3_9StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_9PageType;
}

export interface UNIT_3_9StepRuntimeMeta {
  stage: UNIT_3_9StageCode;
  duration: string;
}

export interface UNIT_3_9StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_9SubmissionTelemetry extends Record<string, unknown> {
  stepId: string;
  submittedAt: number;
  assessmentKind: 'pretest' | 'activity' | 'posttest';
  responseKind: 'draft' | 'submitted';
  answerKeys: Record<string, string>;
  answerCount: number;
  outcome: 'partial' | 'success';
}

export interface UNIT_3_9StudentCourseState {
  kind: 'unit39_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_9StepResponse>;
}

export interface UNIT_3_9TeacherCourseSyncState {
  kind: 'teacher_sync_unit39';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_9TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_9TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_9TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_9_ROUTE_SEGMENT = 'unit-3-9-cross-domain-mapping-lab';
export const UNIT_3_9_PRESET_KEY = 'unit-3-9-cross-domain-mapping-lab-v1';
export const UNIT_3_9_RESOURCE_KEY = 'unit-3-9-cross-domain-mapping-lab';
export const UNIT_3_9_LESSON_KEY = UNIT_3_9_PRESET_KEY;
export const UNIT_3_9_STUDENT_ITEM_ID = 'student:unit39:state';
export const UNIT_3_9_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_9_STUDENT_STATE_KEY = 'course';
export const UNIT_3_9_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_9_COURSE_TITLE = '3-9 实验：零点改善、局部负反馈与 Car Lab 平衡内环挑战';
export const UNIT_3_9_COURSE_SUBTITLE = 'Zero Improvement, Tach Feedback & Car Lab Stabilization';
export const UNIT_3_9_COURSE_DESCRIPTION =
  '围绕四版本分离工况对照、RHP 非最小相位零点双向分析与归一化 Car Lab 平衡内环镇定挑战（P=1, R_CCW=1, γ>30°），打通零极点结构、控制代价与频域包围判稳。';

export const UNIT_3_9_STAGE_LABEL: Record<UNIT_3_9StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_9_STAGE_MAP: Record<UNIT_3_9StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_9_STEP_RUNTIME_META: Record<string, UNIT_3_9StepRuntimeMeta> = {
  'step-01': { stage: 'B', duration: '3 min' },
  'step-02': { stage: 'O', duration: '3 min' },
  'step-03': { stage: 'P1', duration: '6 min' },
  'step-04': { stage: 'P2', duration: '6 min' },
  'step-05': { stage: 'P2', duration: '7 min' },
  'step-06': { stage: 'P2', duration: '6 min' },
  'step-07': { stage: 'P2', duration: '8 min' },
  'step-08': { stage: 'P2', duration: '12 min' },
  'step-09': { stage: 'P2', duration: '9 min' },
  'step-10': { stage: 'P2', duration: '10 min' },
  'step-11': { stage: 'P2', duration: '6 min' },
  'step-12': { stage: 'P3', duration: '9 min' },
  'step-13': { stage: 'S', duration: '5 min' },
};

const UNIT_3_9_INTERNAL_STEPS: Array<{
  id: string;
  stage: UNIT_3_9StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_9PageType;
  stageLayout: string;
  widgets: string[];
}> = [
  { id: 'step-01', stage: 'B', title: '场景导入：同一对象下的速度、代价与开环失稳', hint: '明确本实验三项递进任务及分离工况设计动机。', duration: '3 min', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '实验目标、路线图与教学模型边界', hint: '通读实验四阶段目标与归一化模型边界说明。', duration: '3 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修前测：极点实部与开环极点诊断', hint: '独立完成 2 道先修诊断题并提交。', duration: '6 min', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-04', stage: 'P2', title: '核心公式推导：四版本传函与一般镇定边界', hint: '跟随三拍高亮确认四版本闭环传函与不稳定二阶对象镇定边界。', duration: '6 min', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '图 3-9-1 精读：四版本同场阶跃与平滑给定控制量', hint: '结合图 3-9-1 观察三幅子图的分离工况对比特征。', duration: '7 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂预测：同极点结构下的误差带收稳顺序', hint: '预测误差 PD 与测速局部反馈在 ±5% 误差带下的调节时间关系。', duration: '6 min', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-07', stage: 'P2', title: '数据揭晓：表 3-9-1 四版本全指标与峰值降幅', hint: '核对表 3-9-1 全指标并总结零点对动态与控制量代价的双重作用。', duration: '8 min', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: 'Car Lab 实时频域实验台：包围数跳变与裕度边界', hint: '拖动 k 观察 Nyquist 逆时针包围 (-1,j0) 圈数跳变与 γ=30° 边界。', duration: '12 min', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '实验二：RHP 非最小相位零点双向对照', hint: '结合图 3-9-2(c) 核对逆响应最小值与开环截止频率上限。', duration: '9 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: 'Car Lab 三步可核验提交工作流', hint: '按三步清单逐项完成并提交本人 Car Lab 记录。', duration: '10 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB / Octave 双兼容 10 行核心脚本', hint: '逐段阅读双兼容 10 行核心脚本并核对终端输出。', duration: '6 min', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '随堂后测：全新参数独立迁移验收', hint: '独立完成 3 道全新参数工况验收题。', duration: '9 min', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-13', stage: 'S', title: '总结回顾：四象限全景图与 3-10 衔接', hint: '复核四象限总结图与验收清单，准备衔接 3-10。', duration: '5 min', pageType: 'summary', stageLayout: 'summary-infograph-hub', widgets: ['view_count', 'sync_status'] },
];

export const UNIT_3_9_LESSON_STEPS: UNIT_3_9StepDefinition[] = UNIT_3_9_INTERNAL_STEPS.map(
  ({ id, stage, title, hint, duration, pageType }) => ({
    id,
    stage,
    title,
    hint,
    duration,
    pageType,
  }),
);

function fallbackPageContract(stepId: string): UNIT_3_9PageContract {
  const step =
    UNIT_3_9_INTERNAL_STEPS.find((s) => s.id === stepId) ?? UNIT_3_9_INTERNAL_STEPS[0];
  const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
  return {
    layout: {
      template: step.stageLayout,
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: step.pageType === 'display' ? 'none' : step.pageType,
    teacherInsightWidgets: [...step.widgets],
    telemetrySummaryFields: isQuiz
      ? ['answers', 'correctCount', 'timeOnStep']
      : step.id === 'step-08'
        ? ['gain', 'timeOnStep']
        : ['viewed', 'timeOnStep'],
    misconceptionTags: [],
    aiDeliveryMode: 'hidden_page_context',
    teacherControls: {
      releaseActivity: isQuiz ? 'manual_release' : 'not_applicable',
      openBrowse: isQuiz ? 'locked_until_release' : 'page_load_open',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: isQuiz ? 'after_poll_close' : 'not_applicable',
      instructorDemoTools: [],
    },
    previewDemoPath: `/interactive-learning/courses/${UNIT_3_9_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
  };
}

export const UNIT_3_9_PAGE_CONTRACTS: Record<string, UNIT_3_9PageContract> = Object.fromEntries(
  UNIT_3_9_LESSON_STEPS.map((step) => [step.id, fallbackPageContract(step.id)]),
);

export function buildUNIT_3_9RuntimeSteps(
  manifest: InteractiveRuntimeManifest | null,
): UNIT_3_9StepDefinition[] {
  if (!manifest) {
    return UNIT_3_9_LESSON_STEPS;
  }

  return manifest.steps.map((step) => {
    const meta = UNIT_3_9_STEP_RUNTIME_META[step.id] ?? { stage: 'P2' as const, duration: '6 min' };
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

export function getUNIT_3_9StepManifest(
  manifest: InteractiveRuntimeManifest,
  stepId: string,
): InteractiveRuntimeStepManifest {
  return getInteractiveRuntimeStep(manifest, stepId) ?? manifest.steps[0];
}

export function getUNIT_3_9Step(stepId: string) {
  return UNIT_3_9_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_9_LESSON_STEPS[0];
}

export function isUNIT_3_9InteractivePageType(pageType: string) {
  return isInteractiveRuntimePageType(pageType);
}

export function isUNIT_3_9AiPageType(_pageType: string) {
  return false;
}

export function createEmptyUNIT_3_9StudentState(studentName: string): UNIT_3_9StudentCourseState {
  return {
    kind: 'unit39_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

function getUNIT_3_9AssessmentKind(stepId: string): UNIT_3_9SubmissionTelemetry['assessmentKind'] {
  if (stepId === 'step-03') return 'pretest';
  if (stepId === 'step-12') return 'posttest';
  return 'activity';
}

function summarizeUNIT_3_9AnswerKeys(answers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(answers).filter(([key, value]) => !key.startsWith('__') && value.trim().length > 0),
  );
}

export function buildUNIT_3_9SubmissionTelemetry(
  response: UNIT_3_9StepResponse,
): UNIT_3_9SubmissionTelemetry {
  const answerKeys = summarizeUNIT_3_9AnswerKeys(response.answers);
  const responseKind = response.answers.__draft === 'true' ? 'draft' : 'submitted';

  return {
    stepId: response.stepId,
    submittedAt: response.submittedAt,
    assessmentKind: getUNIT_3_9AssessmentKind(response.stepId),
    responseKind,
    answerKeys,
    answerCount: Object.keys(answerKeys).length,
    outcome: responseKind === 'draft' || Object.keys(answerKeys).length === 0 ? 'partial' : 'success',
  };
}

export const UNIT_3_9_PREMIUM_LESSON_CARD = {
  id: 'unit-3-9-cross-domain-mapping-lab',
  title: UNIT_3_9_COURSE_TITLE,
  description: '精品互动课：四版本分离工况对比、RHP 零点双向对照与归一化 Car Lab 平衡内环挑战。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_9_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_3_9StudentState(value: unknown): value is UNIT_3_9StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_3_9StudentCourseState>;
  return data.kind === 'unit39_student_state' && data.version === 1;
}

export function isUNIT_3_9TeacherSyncState(value: unknown): value is UNIT_3_9TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_3_9TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit39' && typeof data.activeStepId === 'string';
}

export const UNIT_3_9_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_9StudentCourseState,
  UNIT_3_9TeacherCourseSyncState,
  UNIT_3_9TeacherSyncInput
> = {
  lessonKey: UNIT_3_9_LESSON_KEY,
  studentItemId: UNIT_3_9_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_9_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_9_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_9_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_9StudentState,
  isStudentState: isUNIT_3_9StudentState,
  isTeacherSyncState: isUNIT_3_9TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit39',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_9TeacherSync(input: UNIT_3_9TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_9TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_3_9TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_3_9TeacherSession(input: UNIT_3_9TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_9_LESSON_STEPS,
  });
}
