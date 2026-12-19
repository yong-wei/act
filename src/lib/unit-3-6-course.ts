import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_6StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_6PageType =
  | 'display'
  | 'single_choice'
  | 'quiz_group'
  | 'parameter_slider'
  | 'categorize_and_confirm'
  | 'workspace_builder'
  | 'parameter_workspace'
  | 'sequenced_reveal'
  | 'structured_response'
  | 'structured_compare'
  | 'decision_submit'
  | 'quiz_group+exit_reflection';

export interface UNIT_3_6PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_6PageContract {
  layout: {
    template: string;
    regions: UNIT_3_6PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_6PageType, 'display'> | 'none';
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

export interface UNIT_3_6StepDefinition {
  id: string;
  stage: UNIT_3_6StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_6PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_6StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_6StudentCourseState {
  kind: 'unit36_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_6StepResponse>;
}

export interface UNIT_3_6TeacherCourseSyncState {
  kind: 'teacher_sync_unit36';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_3_6TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_6TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_6TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_6_ROUTE_SEGMENT = 'unit-3-6-zero-design-workshop';
export const UNIT_3_6_PRESET_KEY = 'unit-3-6-zero-design-workshop-v1';
export const UNIT_3_6_RESOURCE_KEY = 'unit-3-6-zero-design-workshop';
export const UNIT_3_6_LESSON_KEY = UNIT_3_6_PRESET_KEY;
export const UNIT_3_6_STUDENT_ITEM_ID = 'student:unit36:state';
export const UNIT_3_6_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_6_STUDENT_STATE_KEY = 'course';
export const UNIT_3_6_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_6_COURSE_TITLE = '3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度';
export const UNIT_3_6_COURSE_SUBTITLE = 'Nyquist & Bode Stability Criteria';
export const UNIT_3_6_COURSE_DESCRIPTION =
  '围绕概略奈氏曲线、辐角原理 R=P-Z、含虚轴极点补弧判据、对数频率判据与双稳定裕度联合规范，贯通三阶标杆求解与纯滞后允许上界分析。';

export const UNIT_3_6_STAGE_LABEL: Record<UNIT_3_6StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_6_STAGE_MAP: Record<UNIT_3_6StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_6_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_6PageType>([
  'single_choice',
  'quiz_group',
  'parameter_slider',
  'categorize_and_confirm',
  'workspace_builder',
  'parameter_workspace',
  'sequenced_reveal',
  'structured_response',
  'structured_compare',
  'decision_submit',
  'quiz_group+exit_reflection',
]);

interface Unit36InternalStepConfig extends UNIT_3_6StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_6_INTERNAL_STEPS: readonly Unit36InternalStepConfig[] = [
  { id: 'step-01', stage: 'B', title: '场景导入：不求闭环根，只看开环曲线如何一眼判稳', hint: '建立“曲线映射—补弧判稳—双裕度与纯滞后”的整体学习脉络。', duration: '5 分钟', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '课程目标与 3-6 / 3-7 / 3-10 衔接边界', hint: '明确本讲四项核心目标与 3-7 / 3-10 衔接边界。', duration: '4 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修基线唤醒（P1 前测）', hint: '匿名作答两道先修热身题，激活劳斯判稳与一阶频响认知。', duration: '5 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution'] },
  { id: 'step-04', stage: 'P2', title: '概略奈氏曲线、辐角原理与双稳定裕度定义', hint: '掌握概略奈氏曲线起止规则、R=P-Z 围线映射与 γ/h/Kg 双稳定裕度定义。', duration: '8 分钟', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '常规奈氏判据、纯滞后临界时滞与虚轴极点补弧', hint: '结合图 3-6-1 理解常规判据、纯滞后半开区间与虚轴补弧正负穿越计数。', duration: '9 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂快检 1：含虚轴极点补弧穿越计数与双裕度前提辨析', hint: '独立判定 ν=3 补弧穿越计数与 P=2 双裕度适用前提后提交。', duration: '5 分钟', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_distribution', 'reveal_correction_rate'] },
  { id: 'step-07', stage: 'P2', title: '三阶标杆全链路求解 vs 劳斯与根轨迹同源验算', hint: '掌握三阶标杆从截距、临界增益到双裕度与临界纯滞后的完整求解链。', duration: '8 分钟', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: '三阶标杆频域与时域三域实时实验台（4 拍实测）', hint: '切换 K=2/4/7/9 实测双裕度变化与三域联动，提交观察结论。', duration: '8 分钟', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '对数频率稳定判据、补线分类与频域条件稳定', hint: '依托图 3-6-2 掌握 Bode 判据补线分类与频域条件稳定机制。', duration: '8 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: '相角与幅值双裕度联合判稳规范', hint: '掌握双裕度前置前提、联合判稳规范及推荐工程区间边界。', duration: '6 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本', hint: '逐拍理解双兼容脚本并在本地复现裕度、纯滞后与临界增益校验。', duration: '8 分钟', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '后测综合验收：裕度计算、补线计数与纯滞后上界', hint: '依次独立完成 3 道后测验收题并等待教师揭晓讲评。', duration: '11 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution', 'top_error_question'] },
  { id: 'step-13', stage: 'S', title: '本讲总结与 3-7 / 3-10 衔接预告', hint: '整合掌握奈氏/Bode 判据、双裕度联合规范与纯滞后临界上界。', duration: '5 分钟', pageType: 'display', stageLayout: 'summary-infograph-hub', widgets: ['session_finalize_ready'] },
];

export const UNIT_3_6_LESSON_STEPS: UNIT_3_6StepDefinition[] = UNIT_3_6_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_6_PAGE_CONTRACTS: Record<string, UNIT_3_6PageContract> = Object.fromEntries(
  UNIT_3_6_INTERNAL_STEPS.map((step) => {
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
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_6_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_6Step(stepId: string) {
  return UNIT_3_6_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_6_LESSON_STEPS[0];
}

export function getUNIT_3_6PageContract(stepId: string) {
  return UNIT_3_6_PAGE_CONTRACTS[stepId] ?? UNIT_3_6_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_6InteractivePageType(pageType: UNIT_3_6PageType) {
  return UNIT_3_6_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_6AiPageType(_pageType: UNIT_3_6PageType) {
  return false;
}

export function createEmptyUNIT_3_6StudentState(studentName: string): UNIT_3_6StudentCourseState {
  return {
    kind: 'unit36_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_6_PREMIUM_LESSON_CARD = {
  id: UNIT_3_6_ROUTE_SEGMENT,
  title: UNIT_3_6_COURSE_TITLE,
  description: UNIT_3_6_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_6_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_6_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-6/media/3-6-fig-01-nyquist-contour-and-margins.webp',
  'step-07': '/course-runtime/lessons/3-6/media/3-6-fig-01-nyquist-contour-and-margins.webp',
  'step-09': '/course-runtime/lessons/3-6/media/3-6-fig-02-bode-criterion-and-dual-margins.webp',
  'step-10': '/course-runtime/lessons/3-6/media/3-6-fig-02-bode-criterion-and-dual-margins.webp',
};

export function getUNIT_3_6MediaSrc(stepId: string) {
  return UNIT_3_6_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_6StudentState(value: unknown): value is UNIT_3_6StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_6StudentCourseState>;
  return data.kind === 'unit36_student_state' && data.version === 1;
}

export function isUNIT_3_6TeacherSyncState(value: unknown): value is UNIT_3_6TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_6TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit36' && typeof data.activeStepId === 'string';
}

export const UNIT_3_6_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_6StudentCourseState,
  UNIT_3_6TeacherCourseSyncState,
  UNIT_3_6TeacherSyncInput
> = {
  lessonKey: UNIT_3_6_LESSON_KEY,
  studentItemId: UNIT_3_6_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_6_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_6_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_6_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_6StudentState,
  isStudentState: isUNIT_3_6StudentState,
  isTeacherSyncState: isUNIT_3_6TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit36',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_6TeacherSync(input: UNIT_3_6TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_6TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_3_6TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_3_6TeacherSession(input: UNIT_3_6TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_6_LESSON_STEPS,
  });
}
