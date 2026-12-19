import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_5StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_5PageType =
  | 'display'
  | 'binary_choice'
  | 'single_choice'
  | 'parameter_slider'
  | 'quiz_group'
  | 'annotation_choice'
  | 'compare_note'
  | 'risk_prediction_submit'
  | 'worked_example_workspace'
  | 'structured_compare'
  | 'frequency_band_labeling'
  | 'phase_peak_locator'
  | 'scenario_sort_matrix'
  | 'term_explainer'
  | 'rule_check';

export interface UNIT_3_5PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_5PageContract {
  layout: {
    template: string;
    regions: UNIT_3_5PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_5PageType, 'display'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  teacherControls?: {
    releaseActivity: 'teacher_toggle' | 'not_applicable';
    openBrowse: 'page_load_open' | 'teacher_only';
    teacherStepReveal: 'teacher_only' | 'not_applicable';
    revealReferenceAnswer: 'teacher_toggle' | 'not_applicable';
    instructorDemoTools: string[];
  };
  aiDeliveryMode?: 'hidden_page_context';
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export interface UNIT_3_5StepDefinition {
  id: string;
  stage: UNIT_3_5StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_5PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_5StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_5StudentCourseState {
  kind: 'unit35_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_5StepResponse>;
}

export interface UNIT_3_5TeacherCourseSyncState {
  kind: 'teacher_sync_unit35';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_3_5TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_5TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_5TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_5_ROUTE_SEGMENT = 'unit-3-5-zero-dynamic-improvement';
export const UNIT_3_5_PRESET_KEY = 'unit-3-5-zero-dynamic-improvement-v1';
export const UNIT_3_5_RESOURCE_KEY = 'unit-3-5-zero-dynamic-improvement';
export const UNIT_3_5_LESSON_KEY = UNIT_3_5_PRESET_KEY;
export const UNIT_3_5_STUDENT_ITEM_ID = 'student:unit35:state';
export const UNIT_3_5_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_5_STUDENT_STATE_KEY = 'course';
export const UNIT_3_5_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_5_COURSE_TITLE = '3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析';
export const UNIT_3_5_COURSE_SUBTITLE = 'Sensitivity, System Type & Steady-State Precision';
export const UNIT_3_5_COURSE_DESCRIPTION =
  '围绕 S/T 复恒等式、参数摄动与抗扰抑噪冲突、系统型别与两步误差计算、动态误差级数、扰动积分位置效应、串级快速副环及稳准折中工具箱展开。';

export const UNIT_3_5_STAGE_LABEL: Record<UNIT_3_5StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_5_STAGE_MAP: Record<UNIT_3_5StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_5_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_5PageType>([
  'binary_choice',
  'single_choice',
  'parameter_slider',
  'quiz_group',
  'annotation_choice',
  'compare_note',
  'risk_prediction_submit',
  'worked_example_workspace',
  'structured_compare',
  'frequency_band_labeling',
  'phase_peak_locator',
  'scenario_sort_matrix',
  'term_explainer',
  'rule_check',
]);

interface Unit35InternalStepConfig extends UNIT_3_5StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_5_INTERNAL_STEPS: readonly Unit35InternalStepConfig[] = [
  { id: 'step-01', stage: 'B', title: '场景导入：为什么不能把前向增益拧到无穷大', hint: '建立“S/T 冲突—型别与误差—积分位置与串级—稳准折中”的整体脉络。', duration: '5 分钟', pageType: 'display', stageLayout: 'hero-media-bridge', widgets: ['view_count', 'sync_status'] },
  { id: 'step-02', stage: 'O', title: '课程目标与 3-5 / 3-6 / 3-10 衔接边界', hint: '明确本讲四项核心目标与 3-6 / 3-10 衔接边界。', duration: '4 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-03', stage: 'P1', title: '先修基线唤醒（P1 前测）', hint: '匿名作答两道先修热身题，激活劳斯判稳与近原点偶极子认知。', duration: '5 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution'] },
  { id: 'step-04', stage: 'P2', title: 'Bode 灵敏度函数、复恒等式、有限摄动与型别划分', hint: '掌握对数灵敏度区分、复恒等式边界、有限摄动重算公式以及 E=HE\' 误差坐标与系统型别 ν。', duration: '8 分钟', pageType: 'display', stageLayout: 'formula-assembly-theater', widgets: ['view_count', 'sync_status'] },
  { id: 'step-05', stage: 'P2', title: '抗扰—抑噪根本冲突与巡航/调速开闭环对比', hint: '结合图 3-5-1 理解频段妥协、执行器高频激励与巡航负载压缩。', duration: '9 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-06', stage: 'P2', title: '随堂快检 1：系统型别与静态误差系数辨析', hint: '独立判定开环系统型别并计算相应静态误差系数后提交。', duration: '5 分钟', pageType: 'single_choice', stageLayout: 'live-poll-arena', widgets: ['option_distribution', 'reveal_correction_rate'] },
  { id: 'step-07', stage: 'P2', title: '两步误差计算法、动态级数与 PI / 滞后补偿对照', hint: '对比两步稳态误差法则与 PI/滞后补偿差异。', duration: '8 分钟', pageType: 'display', stageLayout: 'dual-compare-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-08', stage: 'P2', title: '远洋船舶定速巡航工程权衡实验台（4 拍实测）', hint: '切换四种模式与增益 K，实测单增益冲突并提交工程改进方案。', duration: '8 分钟', pageType: 'parameter_slider', stageLayout: 'compute-lab-stage', widgets: ['param_heatmap', 'sync_status'] },
  { id: 'step-09', stage: 'P2', title: '扰动稳态误差与积分环节位置效应', hint: '依托图 3-5-2(a) 掌握扰动点积分位置铁律与反馈串积分风险。', duration: '8 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-10', stage: 'P2', title: '主副回路串级抗扰与稳准折中工程权衡', hint: '掌握串级快速副环三大前提与五大稳准工具箱。', duration: '6 分钟', pageType: 'display', stageLayout: 'split-visual-explain', widgets: ['view_count', 'sync_status'] },
  { id: 'step-11', stage: 'P2', title: '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本', hint: '逐拍理解 10 行双兼容脚本逻辑并在本地复现四类核心核验。', duration: '8 分钟', pageType: 'display', stageLayout: 'code-walkthrough-stage', widgets: ['view_count', 'sync_status'] },
  { id: 'step-12', stage: 'P3', title: '后测综合验收：有限摄动、扰动积分位置与低频补偿', hint: '依次独立完成 3 道后测验收题并等待教师揭晓讲评。', duration: '11 分钟', pageType: 'quiz_group', stageLayout: 'live-poll-arena', widgets: ['question_distribution', 'top_error_question'] },
  { id: 'step-13', stage: 'S', title: '本讲总结与 3-6 频域判稳 / 3-10 读图实验衔接预告', hint: '整合掌握 S/T 约束、型别与两步误差、积分位置串级与稳准工具箱。', duration: '5 分钟', pageType: 'display', stageLayout: 'summary-infograph-hub', widgets: ['session_finalize_ready'] },
];

export const UNIT_3_5_LESSON_STEPS: UNIT_3_5StepDefinition[] = UNIT_3_5_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_5_PAGE_CONTRACTS: Record<string, UNIT_3_5PageContract> = Object.fromEntries(
  UNIT_3_5_INTERNAL_STEPS.map((step) => {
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
            ? ['controlMode', 'K', 'windDisturbanceD', 'noiseStepDn', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
        teacherControls: {
          releaseActivity: isQuiz ? 'teacher_toggle' : 'not_applicable',
          openBrowse: isQuiz ? 'teacher_only' : 'page_load_open',
          teacherStepReveal: isQuiz ? 'not_applicable' : 'teacher_only',
          revealReferenceAnswer: isQuiz ? 'teacher_toggle' : 'not_applicable',
          instructorDemoTools: [],
        },
        aiDeliveryMode: 'hidden_page_context',
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_5_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_5Step(stepId: string) {
  return UNIT_3_5_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_5_LESSON_STEPS[0];
}

export function getUNIT_3_5PageContract(stepId: string) {
  return UNIT_3_5_PAGE_CONTRACTS[stepId] ?? UNIT_3_5_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_5InteractivePageType(pageType: UNIT_3_5PageType) {
  return UNIT_3_5_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_5AiPageType(_pageType: UNIT_3_5PageType) {
  return false;
}

export function createEmptyUNIT_3_5StudentState(studentName: string): UNIT_3_5StudentCourseState {
  return {
    kind: 'unit35_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_5_PREMIUM_LESSON_CARD = {
  id: UNIT_3_5_ROUTE_SEGMENT,
  title: UNIT_3_5_COURSE_TITLE,
  description: UNIT_3_5_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_5_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_5_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-5/media/3-5-fig-01-sensitivity-noise-cruise.webp',
  'step-07': '/course-runtime/lessons/3-5/media/3-5-fig-01-sensitivity-noise-cruise.webp',
  'step-09': '/course-runtime/lessons/3-5/media/3-5-fig-02-disturbance-integrator-cascade.webp',
  'step-10': '/course-runtime/lessons/3-5/media/3-5-fig-02-disturbance-integrator-cascade.webp',
};

export function getUNIT_3_5MediaSrc(stepId: string) {
  return UNIT_3_5_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_5StudentState(value: unknown): value is UNIT_3_5StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_5StudentCourseState>;
  return data.kind === 'unit35_student_state' && data.version === 1;
}

export function isUNIT_3_5TeacherSyncState(value: unknown): value is UNIT_3_5TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_5TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit35' && typeof data.activeStepId === 'string';
}

export const UNIT_3_5_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_5StudentCourseState,
  UNIT_3_5TeacherCourseSyncState,
  UNIT_3_5TeacherSyncInput
> = {
  lessonKey: UNIT_3_5_LESSON_KEY,
  studentItemId: UNIT_3_5_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_5_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_5_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_5_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_5StudentState,
  isStudentState: isUNIT_3_5StudentState,
  isTeacherSyncState: isUNIT_3_5TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit35',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_5TeacherSync(input: UNIT_3_5TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_5TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_3_5TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_3_5TeacherSession(input: UNIT_3_5TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_5_LESSON_STEPS,
  });
}
