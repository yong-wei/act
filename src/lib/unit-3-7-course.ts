import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_7StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_7PageType =
  | 'display'
  | 'single_choice'
  | 'binary_choice'
  | 'quiz_group'
  | 'quiz_card_grid'
  | 'parameter_slider'
  | 'hotspot_labeling'
  | 'worked_example_workspace'
  | 'activity_card_set';

export interface UNIT_3_7PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_7PageContract {
  layout: {
    template: string;
    regions: UNIT_3_7PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_7PageType, 'display'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  teacherControls?: {
    releaseActivity: 'teacher_toggle' | 'not_applicable';
    openBrowse: 'teacher_only' | 'page_load_open';
    teacherStepReveal: 'teacher_only' | 'not_applicable';
    revealReferenceAnswer: 'teacher_toggle' | 'not_applicable';
    instructorDemoTools: string[];
  };
  aiDeliveryMode?: 'hidden_page_context';
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export interface UNIT_3_7StepDefinition {
  id: string;
  stage: UNIT_3_7StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_7PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_7StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_7StudentCourseState {
  kind: 'unit37_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_7StepResponse>;
}

export interface UNIT_3_7TeacherCourseSyncState {
  kind: 'teacher_sync_unit37';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_3_7TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_7TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_7TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_7_ROUTE_SEGMENT = 'unit-3-7-steady-error-low-frequency-compensation';
export const UNIT_3_7_PRESET_KEY = 'unit-3-7-steady-error-low-frequency-compensation-v1';
export const UNIT_3_7_RESOURCE_KEY = 'unit-3-7-steady-error-low-frequency-compensation';
export const UNIT_3_7_LESSON_KEY = UNIT_3_7_PRESET_KEY;
export const UNIT_3_7_STUDENT_ITEM_ID = 'student:unit37:state';
export const UNIT_3_7_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_7_STUDENT_STATE_KEY = 'course';
export const UNIT_3_7_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_7_COURSE_TITLE = '3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比';
export const UNIT_3_7_COURSE_SUBTITLE = 'High-Order Routh Regions & Pure Delay Boundary Lab';
export const UNIT_3_7_COURSE_DESCRIPTION =
  '围绕工具前置体检、四阶二维参数稳定域与 σ0=0.25 左移收缩域、纯滞后频域真界与一阶 Padé 劳斯误判反例，以及考核 3 限时手写留痕构建一体化判稳实验。';

export const UNIT_3_7_STAGE_LABEL: Record<UNIT_3_7StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_7_STAGE_MAP: Record<UNIT_3_7StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_7_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_7PageType>([
  'single_choice',
  'binary_choice',
  'quiz_group',
  'quiz_card_grid',
  'parameter_slider',
  'hotspot_labeling',
  'worked_example_workspace',
  'activity_card_set',
]);

interface Unit37InternalStepConfig extends UNIT_3_7StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_7_INTERNAL_STEPS: readonly Unit37InternalStepConfig[] = [
  { id: 'step-01', stage: 'B', title: '场景导入：两类反复出现的工程判稳失误', hint: '围绕衰减红线混淆与低阶近似误判，开启高阶稳定域与纯时延对比实验。', duration: '5 分钟', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '实验目标、考核 3 与 3-8 衔接边界', hint: '立定结构体检、四阶二维稳定域、纯滞后反例对比与考核 3 四项目标。', duration: '4 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修基线唤醒（P1 前测）', hint: '匿名作答两道先修基线选择题，提交并待教师揭晓前保持锁定。', duration: '5 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution'] },
  { id: 'step-04', stage: 'P2', title: '工具体检、四阶绝对稳定域与左移收缩域推导', hint: '覆盖一与 2.1：特征方程 D(s,a,K)、绝对稳定域与 s=z-0.25 左移收缩域三行推导。', duration: '8 分钟', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '实验任务一：a=0 剖面三类边界与五点响应分化', hint: '依托图 3-7-1 对照 K=2.0、2.953125、4.0、10.0、12.0 的最右闭环极点与阶跃波形。', duration: '8 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂快检 1：区分零根界、左移上界与等幅振荡界', hint: '检验四阶 a=0 剖面不同边界点处的闭环极点分布与真实响应属性。', duration: '5 分钟', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_distribution', 'reveal_correction_rate'] },
  { id: 'step-07', stage: 'P2', title: '绝对稳定域与左移收缩域双栏对照', hint: '固定 a=0 剖析 0<K<10（宽 10）与 0.90234375<K<2.953125 的工程判据与波形差异。', duration: '7 分钟', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: '四阶标杆实时参数拖动实验台（5 拍实测）', hint: '依托 routh_stability_lab 实测 a=0 剖面 K=2.0, 2.953125, 4.0, 10.0, 12.0 的波形与根轨迹联动。', duration: '8 分钟', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '实验任务二：纯滞后真频域界 vs 一阶 Padé 近似界', hint: '依托图 3-7-2 对照 L(s)=2e^(-τs)/[s(0.5s+1)] 的真实界 0.575307 s 与一阶 Padé 界 0.618034 s。', duration: '7 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: '关键反例 τ=0.60 s 解剖与考核 3 闭卷实施（10 分钟）', hint: '本幕共 10 分钟（前 2 分钟收口反例，随后 8 分钟执行考核 3：6 min 无工具手写 + 2 min 拍照上传）。', duration: '10 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本', hint: '10 行双兼容脚本复现四阶五点极点实部、纯滞后 τmax 与 τ=0.60 s 一阶 Padé 误判极点。', duration: '7 分钟', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '后测综合验收：左移代换、边界属性与纯滞后上界', hint: '三道全新算例后测分别检验三阶左移区间、四阶工况分类与新纯滞后通道临界上界。', duration: '11 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution', 'top_error_question'] },
  { id: 'step-13', stage: 'S', title: '本实验验收清单、课后自测与 3-8 衔接预告', hint: '四象限收束工具体检、四阶左移域、纯滞后误判证据与考核 3 留痕产出。', duration: '5 分钟', pageType: 'display', stageLayout: 'summary-infograph-hub', widgets: ['session_finalize_ready'] },
];

export const UNIT_3_7_LESSON_STEPS: UNIT_3_7StepDefinition[] = UNIT_3_7_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_7_PAGE_CONTRACTS: Record<string, UNIT_3_7PageContract> = Object.fromEntries(
  UNIT_3_7_INTERNAL_STEPS.map((step) => {
    const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
    return [
      step.id,
      {
        layout: {
          template: step.stageLayout,
          regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
        },
        interactionKind: step.pageType === 'display' ? 'none' : step.pageType,
        teacherInsightWidgets: [...step.widgets],
        telemetrySummaryFields: isQuiz
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : step.id === 'step-08'
            ? ['gain', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
        teacherControls: {
          releaseActivity: isQuiz ? 'teacher_toggle' : 'not_applicable',
          openBrowse: isQuiz ? 'teacher_only' : 'page_load_open',
          teacherStepReveal: isQuiz ? 'not_applicable' : 'teacher_only',
          revealReferenceAnswer: isQuiz ? 'teacher_toggle' : 'not_applicable',
          instructorDemoTools: [],
        },
        aiDeliveryMode: 'hidden_page_context',
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_7_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_7Step(stepId: string) {
  return UNIT_3_7_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_7_LESSON_STEPS[0];
}

export function getUNIT_3_7PageContract(stepId: string) {
  return UNIT_3_7_PAGE_CONTRACTS[stepId] ?? UNIT_3_7_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_7InteractivePageType(pageType: UNIT_3_7PageType) {
  return UNIT_3_7_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_7AiPageType(_pageType: UNIT_3_7PageType) {
  return false;
}

export function isUNIT_3_7ActivityFirstStep(_stepId: string) {
  return false;
}

export function createEmptyUNIT_3_7StudentState(studentName: string): UNIT_3_7StudentCourseState {
  return {
    kind: 'unit37_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_7_PREMIUM_LESSON_CARD = {
  id: 'unit-3-7-steady-error-low-frequency-compensation',
  title: UNIT_3_7_COURSE_TITLE,
  description: '精品互动实验课：四阶二维稳定域与虚轴左移收缩、纯滞后真界与一阶 Padé 误判反例、考核 3 留痕。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_7_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_7_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-7/media/3-7-fig-01-routh-region-shifted.webp',
  'step-07': '/course-runtime/lessons/3-7/media/3-7-fig-01-routh-region-shifted.webp',
  'step-09': '/course-runtime/lessons/3-7/media/3-7-fig-02-delay-margin-comparison.webp',
  'step-10': '/course-runtime/lessons/3-7/media/3-7-fig-02-delay-margin-comparison.webp',
};

export function getUNIT_3_7MediaSrc(stepId: string) {
  return UNIT_3_7_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_7StudentState(value: unknown): value is UNIT_3_7StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_7StudentCourseState>;
  return data.kind === 'unit37_student_state' && data.version === 1;
}

export function isUNIT_3_7TeacherSyncState(value: unknown): value is UNIT_3_7TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_7TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit37' && typeof data.activeStepId === 'string';
}

export const UNIT_3_7_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_7StudentCourseState,
  UNIT_3_7TeacherCourseSyncState,
  UNIT_3_7TeacherSyncInput
> = {
  lessonKey: UNIT_3_7_LESSON_KEY,
  studentItemId: UNIT_3_7_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_7_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_7_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_7_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_7StudentState,
  isStudentState: isUNIT_3_7StudentState,
  isTeacherSyncState: isUNIT_3_7TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit37',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_7TeacherSync(input: UNIT_3_7TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_7TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_3_7TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_3_7TeacherSession(input: UNIT_3_7TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_7_LESSON_STEPS,
  });
}
