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

export type UNIT_3_10StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_10PageType = InteractiveInteractionKind;
export type UNIT_3_10TeacherControlMode = string;

export interface UNIT_3_10PageContract {
  layout: {
    template: string;
    regions: Array<{ id: string; width: string; order: number }>;
  };
  interactionKind: UNIT_3_10PageType;
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags: string[];
  aiDeliveryMode: 'hidden_page_context';
  teacherControls: {
    releaseActivity: UNIT_3_10TeacherControlMode;
    openBrowse: UNIT_3_10TeacherControlMode;
    teacherStepReveal: UNIT_3_10TeacherControlMode;
    revealReferenceAnswer: UNIT_3_10TeacherControlMode;
    instructorDemoTools: string[];
  };
  previewDemoPath: string;
}

export interface UNIT_3_10StepDefinition {
  id: string;
  stage: UNIT_3_10StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_10PageType;
}

export interface UNIT_3_10StepRuntimeMeta {
  stage: UNIT_3_10StageCode;
  duration: string;
}

export interface UNIT_3_10StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_10SubmissionTelemetry extends Record<string, unknown> {
  stepId: string;
  submittedAt: number;
  assessmentKind: 'pretest' | 'activity' | 'posttest';
  responseKind: 'draft' | 'submitted';
  answerKeys: Record<string, string>;
  answerCount: number;
  outcome: 'partial' | 'success';
}

export interface UNIT_3_10StudentCourseState {
  kind: 'unit310_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_10StepResponse>;
}

export interface UNIT_3_10TeacherCourseSyncState {
  kind: 'teacher_sync_unit310';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_10TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_3_10_ROUTE_SEGMENT = 'unit-3-10-three-domain-synthesis-and-co2';
export const UNIT_3_10_PRESET_KEY = 'unit-3-10-three-domain-synthesis-and-co2-v1';
export const UNIT_3_10_RESOURCE_KEY = 'unit-3-10-three-domain-synthesis-and-co2';
export const UNIT_3_10_LESSON_KEY = UNIT_3_10_PRESET_KEY;
export const UNIT_3_10_STUDENT_ITEM_ID = 'student:unit310:state';
export const UNIT_3_10_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_10_STUDENT_STATE_KEY = 'course';
export const UNIT_3_10_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_10_COURSE_TITLE = '3-10 综合实验：闭环频域指标、三频段塑造与三域映射收束';
export const UNIT_3_10_COURSE_SUBTITLE = 'Closed-Loop Frequency Specs, Three-Band Shaping & CO2 Perturbation';
export const UNIT_3_10_COURSE_DESCRIPTION =
  '建立闭环谐振峰值与带宽指标、高阶经验换算桥梁、低中高三频段塑造与 S/T 水床约束，实测高频弹性模态失稳反例并完成考核 4 CO2 参数盒摄动轻量留痕。';

export const UNIT_3_10_STAGE_LABEL: Record<UNIT_3_10StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_10_STAGE_MAP: Record<UNIT_3_10StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_10_STEP_RUNTIME_META: Record<string, UNIT_3_10StepRuntimeMeta> = {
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

const UNIT_3_10_INTERNAL_STEPS: Array<{
  id: string;
  stage: UNIT_3_10StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_10PageType;
  stageLayout: string;
  widgets: string[];
}> = [
  { id: 'step-01', stage: 'B', title: '场景导入：把时域、复域与频域拧成一股绳', hint: '围绕四个工程问题进入单元 3 综合收束实验。', duration: '3 min', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '实验目标、四阶段路线图与 4-1 衔接', hint: '明确三域互译、弹性模态界限与 CO2 轻量留痕目标。', duration: '3 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修前测：二阶谐振与复数恒等式辨析', hint: '独立完成 2 道先修诊断题并提交。', duration: '6 min', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-04', stage: 'P2', title: '核心公式推导：闭环指标、经验桥与 S/T 约束', hint: '跟随三拍高亮确认谐振峰值、高阶换算式与五阶弹性模态。', duration: '6 min', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '图 3-10-1 精读：闭环指标、三频段与水床效应', hint: '观察信号频窗、开环三频段划分与 S/T 分离曲线。', duration: '7 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂预测：弹性模态失稳机理', hint: '在揭晓图 3-10-2 前独立投票预测。', duration: '6 min', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-07', stage: 'P2', title: '数据对比：经验公式估算 vs 三阶真实指纹', hint: '对照高阶经验式与完整模型实测值及三域选型表。', duration: '8 min', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: '五阶含弹性模态实时频域实验台（5 拍实测）', hint: '扫动 K* 观察理想三阶安全区与五阶失稳边界差异。', duration: '12 min', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '图 3-10-2 揭晓：弹性模态失稳与 CO2 四角点时序', hint: '核对 ω=2.6476 rad/s 越界机理与 δ=+9.06% 首败顺序。', duration: '9 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: '考核 4 当堂轻量留痕（2+6+2 分钟三要素工作流）', hint: '按教师控节奏单页完成角点表、首败判定与机制归因。', duration: '10 min', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB / Octave 双兼容 10 行核心脚本', hint: '逐段阅读三域指标、弹性模态与首败阈值复算脚本。', duration: '6 min', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '随堂后测：全新参数独立迁移验收（3 题）', hint: '独立完成二阶闭式、新弹性模态与新摄动模型检验。', duration: '9 min', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['option_histogram', 'correct_rate', 'sync_status'] },
  { id: 'step-13', stage: 'S', title: '总结回顾：四象限全景图与 4-1 设计篇衔接', hint: '完成课后随堂核对题并收束单元 3 三域映射主线。', duration: '5 min', pageType: 'summary', stageLayout: 'summary-infograph-hub', widgets: ['view_count', 'sync_status'] },
];

export const UNIT_3_10_LESSON_STEPS: UNIT_3_10StepDefinition[] = UNIT_3_10_INTERNAL_STEPS.map(
  ({ id, stage, title, hint, duration, pageType }) => ({
    id,
    stage,
    title,
    hint,
    duration,
    pageType,
  }),
);

function fallbackPageContract(stepId: string): UNIT_3_10PageContract {
  const step =
    UNIT_3_10_INTERNAL_STEPS.find((s) => s.id === stepId) ?? UNIT_3_10_INTERNAL_STEPS[0];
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
    previewDemoPath: `/interactive-learning/courses/${UNIT_3_10_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
  };
}

export const UNIT_3_10_PAGE_CONTRACTS: Record<string, UNIT_3_10PageContract> = Object.fromEntries(
  UNIT_3_10_LESSON_STEPS.map((step) => [step.id, fallbackPageContract(step.id)]),
);

export function buildUNIT_3_10RuntimeSteps(
  manifest: InteractiveRuntimeManifest | null,
): UNIT_3_10StepDefinition[] {
  if (!manifest) {
    return UNIT_3_10_LESSON_STEPS;
  }
  return manifest.steps.map((step) => {
    const meta = UNIT_3_10_STEP_RUNTIME_META[step.id] ?? { stage: 'P2' as const, duration: '6 min' };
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

export function getUNIT_3_10StepManifest(
  manifest: InteractiveRuntimeManifest,
  stepId: string,
): InteractiveRuntimeStepManifest {
  return getInteractiveRuntimeStep(manifest, stepId) ?? manifest.steps[0];
}

export function getUNIT_3_10Step(stepId: string) {
  return UNIT_3_10_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_10_LESSON_STEPS[0];
}

export function isUNIT_3_10InteractivePageType(pageType: string) {
  return isInteractiveRuntimePageType(pageType);
}

export function isUNIT_3_10AiPageType(_pageType: string) {
  return false;
}

export function createEmptyUNIT_3_10StudentState(studentName: string): UNIT_3_10StudentCourseState {
  return {
    kind: 'unit310_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

function getUNIT_3_10AssessmentKind(stepId: string): UNIT_3_10SubmissionTelemetry['assessmentKind'] {
  if (stepId === 'step-03') return 'pretest';
  if (stepId === 'step-12') return 'posttest';
  return 'activity';
}

function summarizeUNIT_3_10AnswerKeys(answers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(answers).filter(([key, value]) => !key.startsWith('__') && value.trim().length > 0),
  );
}

export function buildUNIT_3_10SubmissionTelemetry(
  response: UNIT_3_10StepResponse,
): UNIT_3_10SubmissionTelemetry {
  const answerKeys = summarizeUNIT_3_10AnswerKeys(response.answers);
  const responseKind = response.answers.__draft === 'true' ? 'draft' : 'submitted';
  return {
    stepId: response.stepId,
    submittedAt: response.submittedAt,
    assessmentKind: getUNIT_3_10AssessmentKind(response.stepId),
    responseKind,
    answerKeys,
    answerCount: Object.keys(answerKeys).length,
    outcome: responseKind === 'draft' || Object.keys(answerKeys).length === 0 ? 'partial' : 'success',
  };
}

export const UNIT_3_10_PREMIUM_LESSON_CARD = {
  id: 'unit-3-10-three-domain-synthesis-and-co2',
  title: UNIT_3_10_COURSE_TITLE,
  description: '综合实验课：闭环频域指标、低中高三频段塑造、弹性模态失稳反例与考核 4 CO2 参数盒扰动复算。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_10_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_3_10StudentState(value: unknown): value is UNIT_3_10StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_3_10StudentCourseState>;
  return data.kind === 'unit310_student_state' && data.version === 1;
}

export function isUNIT_3_10TeacherSyncState(value: unknown): value is UNIT_3_10TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_3_10TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit310' && typeof data.activeStepId === 'string';
}

export const UNIT_3_10_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_10StudentCourseState,
  UNIT_3_10TeacherCourseSyncState,
  UNIT_3_10TeacherSyncInput
> = {
  lessonKey: UNIT_3_10_LESSON_KEY,
  studentItemId: UNIT_3_10_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_10_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_10_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_10_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_10StudentState,
  isStudentState: isUNIT_3_10StudentState,
  isTeacherSyncState: isUNIT_3_10TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit310',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export async function finalizeUNIT_3_10TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_10_LESSON_STEPS,
  });
}
