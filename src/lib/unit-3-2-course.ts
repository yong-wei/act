import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_2StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_2PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'quiz_group'
  | 'short_response'
  | 'parameter_slider'
  | 'reason_check'
  | 'tab_switch'
  | 'triple_match'
  | 'single_choice'
  | 'highlight_toggle'
  | 'card_sort'
  | 'activity_cards'
  | 'workspace_builder'
  | 'worked_example_workspace'
  | 'curve_compare_panel'
  | 'ai_compare_workspace';

export type UNIT_3_2TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'separate_toggle'
  | 'teacher_only'
  | 'always_on';

export interface UNIT_3_2PageRegionContract {
  id: string;
  width: 'full' | 'half' | '1/2';
  order: number;
}

export interface UNIT_3_2PageContract {
  layout: {
    template: string;
    regions: UNIT_3_2PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_2PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  teacherControls: {
    releaseActivity: UNIT_3_2TeacherControlMode;
    openBrowse: UNIT_3_2TeacherControlMode;
    teacherStepReveal: UNIT_3_2TeacherControlMode;
    revealReferenceAnswer: UNIT_3_2TeacherControlMode;
  };
  previewDemoPath: string;
}

export interface UNIT_3_2StepDefinition {
  id: string;
  stage: UNIT_3_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_2PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_2StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_2StudentCourseState {
  kind: 'unit32_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_2StepResponse>;
}

export interface UNIT_3_2TeacherCourseSyncState {
  kind: 'teacher_sync_unit32';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_2TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_2TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_2TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_2_ROUTE_SEGMENT = 'unit-3-2-routh-stability-boundary';
export const UNIT_3_2_PRESET_KEY = 'unit-3-2-routh-stability-boundary-v1';
export const UNIT_3_2_RESOURCE_KEY = 'unit-3-2-routh-stability-boundary';
export const UNIT_3_2_LESSON_KEY = UNIT_3_2_PRESET_KEY;
export const UNIT_3_2_STUDENT_ITEM_ID = 'student:unit32:state';
export const UNIT_3_2_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_2_STUDENT_STATE_KEY = 'course';
export const UNIT_3_2_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_2_COURSE_TITLE = '3-2：根轨迹相角条件、八大绘制法则与广义拓展';
export const UNIT_3_2_COURSE_SUBTITLE = 'Root Locus Rules & Generalized Extensions';
export const UNIT_3_2_COURSE_DESCRIPTION =
  '建立闭环零极点分工与 180° 相角/模值充要条件，贯通八大常规绘制法则、极点之和守恒与根模之积关系、四阶综合标杆以及广义参数、0° 正反馈、纯滞后与双回路分步拓展。';

export const UNIT_3_2_STAGE_LABEL: Record<UNIT_3_2StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_2_STAGE_MAP: Record<UNIT_3_2StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_2_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_2PageType>([
  'binary_choice',
  'quiz_group',
  'short_response',
  'parameter_slider',
  'reason_check',
  'tab_switch',
  'triple_match',
  'single_choice',
  'highlight_toggle',
  'card_sort',
  'activity_cards',
  'workspace_builder',
  'worked_example_workspace',
  'curve_compare_panel',
  'ai_compare_workspace',
]);

interface Unit32InternalStepConfig extends UNIT_3_2StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_2_INTERNAL_STEPS: readonly Unit32InternalStepConfig[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '场景导入：从静态判稳门禁到闭环极点迁移轨迹',
    hint: '把握根轨迹将 3-1 静态判稳升级为全参数极点迁移几何视图的核心动机。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '课程目标与 3-2 / 3-3 / 3-8 衔接边界',
    hint: '明确矢量条件、八大法则、四阶标杆与广义拓展边界，并与 3-3/3-8 合理分工。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '先修基线唤醒（P1 前测）',
    hint: '匿名作答两道先修热身题，唤醒 K/K* 换算与 3-1 闭环稳定准则。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '闭环零极点分工、180° 相角条件与模值条件',
    hint: '理解参考通道闭环零点不变性、180° 相角充要条件与模值反算增益公式。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '常规 180° 基本法则 1–5：起止、实轴、出射角与渐近线',
    hint: '结合图 3-2-1(a) 掌握法则 1–5 的矢量推导来源与计算步骤。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：实轴区段奇偶律与复极点出射角计算',
    hint: '独立演算实轴区段与复极点出射角后提交选项，等待教师揭晓讲评。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '高阶法则 6–8（虚轴/守恒/分离点）与四阶标杆剖析',
    hint: '掌握法则 6–8 并完整解读四阶标杆轨迹与不可达等阻尼反例。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '根轨迹交互实验台：四阶标杆极点迁移与动态演化',
    hint: '拖动 K* 验证四阶标杆闭环极点沿轨迹穿虚轴演化及极点之和守恒与根模之积关系。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['param_heatmap', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '深度对比：广义参数等效开环 vs 零度（0°）根轨迹法则',
    hint: '对照等效开环零点归属纪律与正反馈 0° 规则实轴偶段/出射角保留项。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '含纯滞后超越条带与内外双回路分步分析',
    hint: '结合图 3-2-2(b)(c) 理解纯滞后渐近 2π/τ 周期条带及双回路“先内后外”完整 Φ_in 接入。',
    duration: '6 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '软件实操预览：MATLAB / GNU Octave 双兼容互校',
    hint: '逐拍理解 11 行 MATLAB/Octave 双兼容互校脚本的每行物理与数值含义。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：相角守恒、广义零度与超越双回路',
    hint: '依次完成 3 题后测并等待教师揭晓讲评。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结与 3-3 高阶简化 / 3-8 实操衔接预告',
    hint: '汇总常规与广义根轨迹全部法则及边界，预习下一讲高阶等效简化与 3-8 实操。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_3_2_LESSON_STEPS: UNIT_3_2StepDefinition[] = UNIT_3_2_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_2_PAGE_CONTRACTS: Record<string, UNIT_3_2PageContract> = Object.fromEntries(
  UNIT_3_2_INTERNAL_STEPS.map((step) => {
    const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
    return [
      step.id,
      {
        layout: {
          template: step.stageLayout,
          regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
        },
        interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
        teacherInsightWidgets: [...step.widgets],
        telemetrySummaryFields: isQuiz
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : step.id === 'step-08'
            ? ['gain', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
        teacherControls: isQuiz
          ? {
              releaseActivity: 'separate_toggle',
              openBrowse: 'teacher_only',
              teacherStepReveal: 'not_applicable',
              revealReferenceAnswer: 'separate_toggle',
            }
          : {
              releaseActivity: 'not_applicable',
              openBrowse: 'page_load_open',
              teacherStepReveal: 'not_applicable',
              revealReferenceAnswer: 'not_applicable',
            },
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_2_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_2Step(stepId: string) {
  return UNIT_3_2_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_2_LESSON_STEPS[0];
}

export function getUNIT_3_2PageContract(stepId: string) {
  return UNIT_3_2_PAGE_CONTRACTS[stepId] ?? UNIT_3_2_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_2InteractivePageType(pageType: UNIT_3_2PageType) {
  return UNIT_3_2_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_2AiPageType(pageType: UNIT_3_2PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_3_2StudentState(studentName: string): UNIT_3_2StudentCourseState {
  return {
    kind: 'unit32_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_2_PREMIUM_LESSON_CARD = {
  id: UNIT_3_2_ROUTE_SEGMENT,
  title: UNIT_3_2_COURSE_TITLE,
  description: UNIT_3_2_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_2_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

// Legacy runtime helper preserves null on step-02/08/09/10/11 while Classroom 2.0 reads payload.imageSrc from manifest.
const UNIT_3_2_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-2/media/3-2-fig-01-angle-rules-benchmark.webp',
  'step-07': '/course-runtime/lessons/3-2/media/3-2-fig-01-angle-rules-benchmark.webp',
  'step-13': '/course-runtime/lessons/3-2/media/3-2-info.png',
};

export function getUNIT_3_2MediaSrc(stepId: string) {
  return UNIT_3_2_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_2StudentState(value: unknown): value is UNIT_3_2StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_2StudentCourseState>;
  return data.kind === 'unit32_student_state' && data.version === 1;
}

export function isUNIT_3_2TeacherSyncState(value: unknown): value is UNIT_3_2TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_2TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit32' && typeof data.activeStepId === 'string';
}

export const UNIT_3_2_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_2StudentCourseState,
  UNIT_3_2TeacherCourseSyncState,
  UNIT_3_2TeacherSyncInput
> = {
  lessonKey: UNIT_3_2_LESSON_KEY,
  studentItemId: UNIT_3_2_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_2_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_2_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_2_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_2StudentState,
  isStudentState: isUNIT_3_2StudentState,
  isTeacherSyncState: isUNIT_3_2TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit32',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_2TeacherSync(input: UNIT_3_2TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_2TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled?: Record<string, boolean> | null;
  localTeacherRevealProgress?: Record<string, number> | null;
  teacherSyncState: UNIT_3_2TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_3_2TeacherSession(input: UNIT_3_2TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_2_LESSON_STEPS,
  });
}
