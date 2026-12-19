import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_3StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_3PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'activity_cards'
  | 'sequence_sort'
  | 'classification_cards'
  | 'worked_example_workspace'
  | 'parameter_workspace'
  | 'parameter_slider'
  | 'single_choice'
  | 'comparison_workspace'
  | 'quiz_group';

export interface UNIT_3_3PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_3PageContract {
  layout: {
    template: string;
    regions: UNIT_3_3PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_3PageType, 'display' | 'summary'> | 'none';
  teacherControls?: {
    teacherStepReveal: 'teacher_only' | 'not_applicable';
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit33WorkspaceKind =
  | 'condition-drag'
  | 'rule-progression'
  | 'worked-example'
  | 'none';

export interface UNIT_3_3StepDefinition {
  id: string;
  stage: UNIT_3_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_3PageType;
  workspaceKind?: Unit33WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_3_3StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_3StudentCourseState {
  kind: 'unit33_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_3StepResponse>;
}

export interface UNIT_3_3TeacherCourseSyncState {
  kind: 'teacher_sync_unit33';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_3TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_3TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_3TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_3_ROUTE_SEGMENT = 'unit-3-3-root-locus-rules';
export const UNIT_3_3_PRESET_KEY = 'unit-3-3-root-locus-rules-v1';
export const UNIT_3_3_RESOURCE_KEY = 'unit-3-3-root-locus-rules';
export const UNIT_3_3_LESSON_KEY = UNIT_3_3_PRESET_KEY;
export const UNIT_3_3_STUDENT_ITEM_ID = 'student:unit33:state';
export const UNIT_3_3_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_3_STUDENT_STATE_KEY = 'course';
export const UNIT_3_3_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_3_COURSE_TITLE = '3-3：闭环零极点效应、主导极点近似与失效反例三步闭环';
export const UNIT_3_3_COURSE_SUBTITLE = 'Closed-Loop Pole-Zero Effects & Dominant Pole Closure';
export const UNIT_3_3_COURSE_DESCRIPTION =
  '解析附加实极点低通平滑、s 平面可行靶区映射、左右半闭环零点正反导数分解与偶极子红线，贯通尾一保静增益降阶三步闭环与三大失效反例。';

export const UNIT_3_3_STAGE_LABEL: Record<UNIT_3_3StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_3_STAGE_MAP: Record<UNIT_3_3StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_3_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_3PageType>([
  'binary_choice',
  'activity_cards',
  'sequence_sort',
  'classification_cards',
  'worked_example_workspace',
  'parameter_workspace',
  'parameter_slider',
  'single_choice',
  'comparison_workspace',
  'quiz_group',
]);

interface Unit33InternalStepConfig extends UNIT_3_3StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_3_INTERNAL_STEPS: readonly Unit33InternalStepConfig[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '场景导入：高阶闭合零极点共存下二阶降阶何时可行与何时失效',
    hint: '明确高阶系统二阶等效近似必须同时审视零点、偶极子留数与模态衰减。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '课程目标与 3-3 / 3-4 / 3-8 衔接边界',
    hint: '明确本讲四项能力目标及与 3-4 / 3-8 单元边界。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '先修基线唤醒（P1 前测）',
    hint: '匿名作答两道先修热身题，激活二阶时域公式与闭环零点结构。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '时域指标约束向复 s 平面极点可行靶区几何映射',
    hint: '掌握三项二阶近似时域指标向 s 平面可行域的几何不等式翻译。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '附加闭环负实极点低通迟滞与 s 平面可行靶区实图',
    hint: '结合图 3-3-1 掌握附加实极点低通平滑机理并识别 5 倍距离边界。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：s 平面极点可行靶区与附加实极点效应判定',
    hint: '独立推算可行靶区三边界及附加负实极点影响方向后提交。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '左右半闭环零点机理与偶极子留数相消红线',
    hint: '掌握左右半闭环零点微分分解式及偶极子可略校验红线。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '闭环零点与阻尼实时实验台：前冲放大与阻尼抑振实测',
    hint: '拖动左半零点 z 与阻尼比 ζ，定量验证闭环零点前冲及大阻尼极点协同效果。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['param_heatmap', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '深度对比：高阶尾一保静增益降阶闭环 vs 首一直接硬删陷阱',
    hint: '对比掌握尾一保静增益降阶法并识别首一误删 50% 稳态谬误。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '三大典型失效反例边界剖析（近主导零点、5×强留数、弱分离）',
    hint: '辨识三大失效反例的结构成因与数值特征。',
    duration: '6 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '软件实操预览：MATLAB 与 GNU Octave 双兼容三步校核脚本',
    hint: '逐拍理解 11 行 MATLAB/Octave 校核脚本结构，确认近似预测需经完整校核。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：零点红线、保增益降阶与失效反例识别',
    hint: '依次独立完成 3 道后测验收题并等待教师揭晓讲评。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结与 3-4 开环零极点重构 / 3-8 实战衔接预告',
    hint: '汇总闭环零极点作用、s 平面靶区及三步降阶闭环核心知识，衔接 3-4 与 3-8。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_3_3_LESSON_STEPS: UNIT_3_3StepDefinition[] = UNIT_3_3_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_3_PAGE_CONTRACTS: Record<string, UNIT_3_3PageContract> = Object.fromEntries(
  UNIT_3_3_INTERNAL_STEPS.map((step) => {
    const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
    return [
      step.id,
      {
        layout: {
          template: step.stageLayout,
          regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
        },
        interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
        teacherControls: { teacherStepReveal: isQuiz ? 'not_applicable' : 'teacher_only' },
        teacherInsightWidgets: [...step.widgets],
        telemetrySummaryFields: isQuiz
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : step.id === 'step-08'
            ? ['z', 'zeta', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_3_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_3Step(stepId: string) {
  return UNIT_3_3_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_3_LESSON_STEPS[0];
}

export function getUNIT_3_3PageContract(stepId: string) {
  return UNIT_3_3_PAGE_CONTRACTS[stepId] ?? UNIT_3_3_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_3InteractivePageType(pageType: UNIT_3_3PageType) {
  return UNIT_3_3_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_3AiPageType(pageType: UNIT_3_3PageType) {
  return false;
}

export function createEmptyUNIT_3_3StudentState(studentName: string): UNIT_3_3StudentCourseState {
  return {
    kind: 'unit33_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_3_PREMIUM_LESSON_CARD = {
  id: UNIT_3_3_ROUTE_SEGMENT,
  title: UNIT_3_3_COURSE_TITLE,
  description: UNIT_3_3_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_3_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_3_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-3/media/3-3-fig-01-zero-pole-effects-and-region.webp',
  'step-07': '/course-runtime/lessons/3-3/media/3-3-fig-01-zero-pole-effects-and-region.webp',
  'step-09': '/course-runtime/lessons/3-3/media/3-3-fig-02-dominant-three-step-counterexamples.webp',
  'step-10': '/course-runtime/lessons/3-3/media/3-3-fig-02-dominant-three-step-counterexamples.webp',
};

export function getUNIT_3_3MediaSrc(stepId: string) {
  return UNIT_3_3_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_3StudentState(value: unknown): value is UNIT_3_3StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_3StudentCourseState>;
  return data.kind === 'unit33_student_state' && data.version === 1;
}

export function isUNIT_3_3TeacherSyncState(value: unknown): value is UNIT_3_3TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_3TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit33' && typeof data.activeStepId === 'string';
}

export const UNIT_3_3_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_3StudentCourseState,
  UNIT_3_3TeacherCourseSyncState,
  UNIT_3_3TeacherSyncInput
> = {
  lessonKey: UNIT_3_3_LESSON_KEY,
  studentItemId: UNIT_3_3_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_3_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_3_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_3_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_3StudentState,
  isStudentState: isUNIT_3_3StudentState,
  isTeacherSyncState: isUNIT_3_3TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit33',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_3TeacherSync(input: UNIT_3_3TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_3TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_3_3TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_3_3TeacherSession(input: UNIT_3_3TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_3_LESSON_STEPS,
  });
}
