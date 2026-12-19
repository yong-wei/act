import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_1_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_1_1PageType =
  | 'display'
  | 'binary_choice'
  | 'quiz_group'
  | 'matching_pairs'
  | 'parameter_slider';

export interface UNIT_1_1PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_1_1PageContract {
  layout: {
    template: string;
    regions: UNIT_1_1PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_1_1PageType, 'display'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}
export type Unit11WorkspaceKind = 'none';

export interface UNIT_1_1StepDefinition {
  id: string;
  stage: UNIT_1_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_1_1PageType;
  workspaceKind?: Unit11WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_1_1MediaItem {
  src: string;
  caption: string;
  alt?: string;
}

export interface UNIT_1_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_1_1StudentCourseState {
  kind: 'unit11_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_1_1StepResponse>;
}

export interface UNIT_1_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit11';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_1_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedWaitingList?: Record<string, boolean>;
  clearReleasedActivities?: boolean;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_1_1TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_1_1TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_1_1_ROUTE_SEGMENT = 'unit-1-1-see-the-full-picture';
export const UNIT_1_1_RESOURCE_KEY = 'unit-1-1-see-the-full-picture';
export const UNIT_1_1_LESSON_KEY = 'unit-1-1';
export const UNIT_1_1_PRESET_KEY = 'unit-1-1-see-the-full-picture-v1';
export const UNIT_1_1_STUDENT_ITEM_ID = 'student:unit11:state';
export const UNIT_1_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_1_1_STUDENT_STATE_KEY = 'course';
export const UNIT_1_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_1_1_COURSE_TITLE = '1-1：自动控制的基本概念与调节机制';
export const UNIT_1_1_COURSE_SUBTITLE = 'Basic Concepts and Regulation Mechanisms of Automatic Control';
export const UNIT_1_1_COURSE_DESCRIPTION =
  '以远洋船舶定速巡航为主线，从开环固定指令、负反馈按偏差调节、正负反馈极性对比到前馈-反馈复合控制与三类工程代价，90 分钟零门槛建立自动控制的核心直觉与定量分析思路。';

export const UNIT_1_1_STAGE_LABEL: Record<UNIT_1_1StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_1_1_STAGE_MAP: Record<UNIT_1_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function makeDisplayContract(
  stepId: string,
  template: string,
  widgets: string[] = ['view_count'],
  summaryFields: string[] = ['viewed', 'timeOnStep'],
  misconceptionTags?: string[],
): UNIT_1_1PageContract {
  return {
    layout: {
      template,
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: 'none',
    teacherInsightWidgets: widgets,
    telemetrySummaryFields: summaryFields,
    ...(misconceptionTags ? { misconceptionTags } : {}),
    previewDemoPath: `/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo?step=${stepId}`,
  };
}

export const UNIT_1_1_PAGE_CONTRACTS: Record<string, UNIT_1_1PageContract> = {
  'step-01': makeDisplayContract('step-01', 'hero-media-bridge', ['view_count', 'confusion_pulse']),
  'step-02': makeDisplayContract('step-02', 'split-visual-explain'),
  'step-03': {
    layout: {
      template: 'live-poll-arena',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: 'quiz_group',
    teacherInsightWidgets: ['question_distribution', 'top_misconceptions'],
    telemetrySummaryFields: ['submittedCount', 'optionBuckets', 'topMisconceptions'],
    misconceptionTags: ['proportion_sign_reversal', 'missing_gain_multiplier', 'ignores_input_output_link'],
    previewDemoPath: '/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo?step=step-03',
  },
  'step-04': makeDisplayContract('step-04', 'split-visual-explain', ['view_count', 'confusion_pulse']),
  'step-05': makeDisplayContract('step-05', 'diagram-topology-stage'),
  'step-06': makeDisplayContract('step-06', 'diagram-topology-stage', ['view_count', 'confusion_pulse']),
  'step-07': makeDisplayContract('step-07', 'formula-assembly-theater', ['view_count', 'confusion_pulse'], ['viewed', 'timeOnStep'], ['static_drop_vs_total_error_confusion']),
  'step-08': {
    layout: {
      template: 'live-poll-arena',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: 'quiz_group',
    teacherInsightWidgets: ['question_distribution', 'top_misconceptions'],
    telemetrySummaryFields: ['submittedCount', 'optionBuckets', 'topMisconceptions'],
    misconceptionTags: ['polarity_reversal_confusion', 'open_loop_as_feedback', 'polarity_equated_with_stability'],
    previewDemoPath: '/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo?step=step-08',
  },
  'step-09': makeDisplayContract('step-09', 'dual-compare-stage', ['view_count', 'confusion_pulse'], ['viewed', 'timeOnStep'], ['feedforward_handles_model_change']),
  'step-10': {
    layout: {
      template: 'compute-lab-stage',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: 'parameter_slider',
    teacherInsightWidgets: ['ship_cruise_summary', 'top_misconceptions'],
    telemetrySummaryFields: ['submittedCount', 'shipCruiseSummary', 'explorationMilestones'],
    misconceptionTags: ['infinite_gain_myth', 'target_ff_solves_noise_myth', 'missing_disturbance_ff_condition'],
    previewDemoPath: '/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo?step=step-10',
  },
  'step-11': makeDisplayContract('step-11', 'split-visual-explain'),
  'step-12': {
    layout: {
      template: 'live-poll-arena',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    interactionKind: 'quiz_group',
    teacherInsightWidgets: ['question_distribution', 'top_misconceptions'],
    telemetrySummaryFields: ['submittedCount', 'submittedCountByCard', 'optionBucketsByCard', 'topMisconceptions'],
    misconceptionTags: [
      'open_loop_as_feedback',
      'infinite_gain_myth',
      'feedforward_handles_model_change',
      'target_ff_solves_noise_myth',
      'static_drop_vs_total_error_confusion',
      'missing_disturbance_ff_condition',
    ],
    previewDemoPath: '/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo?step=step-12',
  },
  'step-13': makeDisplayContract('step-13', 'summary-infograph-hub'),
};

export const UNIT_1_1_INTERACTIVE_PAGE_TYPES = new Set<UNIT_1_1PageType>([
  'binary_choice',
  'quiz_group',
  'matching_pairs',
  'parameter_slider',
]);

export const UNIT_1_1_LESSON_STEPS: UNIT_1_1StepDefinition[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '远洋船舶定速巡航情景导入',
    hint: '以远洋货轮 10 节稳速巡航面临逆风、满载与测速抖动三大考验引入核心问题。',
    duration: '3 min',
    pageType: 'display',
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '本讲学习目标',
    hint: '四条可观测中文能力目标：辨结构、算掉速、分复合职责、权衡工程代价。',
    duration: '2 min',
    pageType: 'display',
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '课前基础能力前测',
    hint: '单一零新知比例算术小题，诊断乘除与增减直觉，不与后测作增值对比。',
    duration: '4 min',
    pageType: 'quiz_group',
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '控制系统核心过程量与基本组成',
    hint: '分拍建立自动控制定义、七个基本物理量与船长感官动作同构映射。',
    duration: '8 min',
    pageType: 'display',
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '开环控制结构与固定指令稳速局限',
    hint: '在静态模型 y=a(u+d) 下分析固定指令 u=5 面对逆风与满载掉速盲区。',
    duration: '6 min',
    pageType: 'display',
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '负反馈闭环结构与按偏差调节原理',
    hint: '闭合测速回传回路并点亮减法比较点，演示偏差驱动的双向纠偏动作。',
    duration: '7 min',
    pageType: 'display',
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '静态船舶比例负反馈的建模分析与校正',
    hint: '在 yₘ=y 前提下联立计算 K=4.5 与 K=9.5，区分逆风额外掉速与总偏差。',
    duration: '10 min',
    pageType: 'display',
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '正反馈与负反馈极性辨析',
    hint: '完整 POE 预测—推演—解释极性接反助长偏离效应，厘清极性与稳定性关系。',
    duration: '5 min',
    pageType: 'quiz_group',
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '前馈补偿与前馈反馈复合控制',
    hint: '对比按可测扰动前馈、目标前馈加负反馈与完全复合控制的分工边界。',
    duration: '8 min',
    pageType: 'display',
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '负反馈三类工程代价与增益权衡实验',
    hint: '亲手调节模式与增益验证 K≥9.5 与 K≤6.0 冲突，并定性理解延迟诱发振荡。',
    duration: '14 min',
    pageType: 'parameter_slider',
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '同一任务下的四类控制策略定量对照',
    hint: '借助两行三联图与策略要点横评开环、比例负反馈、扰动前馈与复合控制边界。',
    duration: '5 min',
    pageType: 'display',
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '单元目标达成当堂检测',
    hint: '双题逐卡发放与揭晓：热水槽跨场景辨识与船舶定量权衡工程改进决策。',
    duration: '8 min',
    pageType: 'quiz_group',
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '核心概念全景总结与课堂表现复盘',
    hint: '无超前术语总结图、四条带走清单与下一讲《1-2：多域联动直觉与第 2 轮全景速通》预告。',
    duration: '5 min',
    pageType: 'display',
  },
] as const;

export function getUNIT_1_1Step(stepId: string) {
  return UNIT_1_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_1_1_LESSON_STEPS[0];
}

export function getUNIT_1_1PageContract(stepId: string) {
  return UNIT_1_1_PAGE_CONTRACTS[stepId] ?? UNIT_1_1_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_1_1InteractivePageType(pageType: UNIT_1_1PageType) {
  return UNIT_1_1_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_1_1AiPageType(_pageType: UNIT_1_1PageType) {
  return false;
}

export function createEmptyUNIT_1_1StudentState(studentName: string): UNIT_1_1StudentCourseState {
  return {
    kind: 'unit11_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_1_1_PREMIUM_LESSON_CARD = {
  id: 'unit-1-1-see-the-full-picture',
  lessonId: '1-1',
  title: '自动控制的基本概念与调节机制',
  description:
    '围绕远洋船舶定速巡航，90 分钟零门槛厘清开环控制、负反馈按偏差调节、正反馈反例、前馈-反馈复合与三类工程代价，掌握静水/逆风/噪声静态权衡判断。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_1_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_1_1_MEDIA_BY_STEP_ID: Record<string, UNIT_1_1MediaItem[]> = {
  'step-05': [
    {
      src: '/course-runtime/lessons/1-1/media/1-1-ship-open-loop-2026.webp',
      caption: '开环控制方框图：推进指令单向作用于船体与推进装置，无测速输出回传。',
    },
  ],
  'step-06': [
    {
      src: '/course-runtime/lessons/1-1/media/1-1-ship-closed-loop-2026.webp',
      caption: '负反馈闭环控制方框图：测速仪输出回传比较点形成偏差并驱动双向纠偏。',
    },
  ],
  'step-09': [
    {
      src: '/course-runtime/lessons/1-1/media/1-1-ship-composite-2026.webp',
      caption: '前馈-反馈复合控制方框图：目标与可测扰动前馈配合负反馈闭环兜底。',
    },
  ],
  'step-11': [
    {
      src: '/course-runtime/lessons/1-1/media/1-1-static-comparison-2026.webp',
      caption: '四类控制方案在静水/逆风、满载系数变化与测速单步跳变下的定量对比三联图。',
    },
  ],
};

export function getUNIT_1_1MediaItems(stepId: string): UNIT_1_1MediaItem[] {
  return UNIT_1_1_MEDIA_BY_STEP_ID[stepId] ?? [];
}

export function getUNIT_1_1MediaSrc(stepId: string) {
  return UNIT_1_1_MEDIA_BY_STEP_ID[stepId]?.[0]?.src ?? null;
}

export function isUNIT_1_1StudentState(value: unknown): value is UNIT_1_1StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_1_1StudentCourseState>;
  return data.kind === 'unit11_student_state' && data.version === 1;
}

export function isUNIT_1_1TeacherSyncState(value: unknown): value is UNIT_1_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_1_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit11' && typeof data.activeStepId === 'string';
}

export const UNIT_1_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_1_1StudentCourseState,
  UNIT_1_1TeacherCourseSyncState,
  UNIT_1_1TeacherSyncInput
> = {
  lessonKey: UNIT_1_1_LESSON_KEY,
  studentItemId: UNIT_1_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_1_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_1_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_1_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_1_1StudentState,
  isStudentState: isUNIT_1_1StudentState,
  isTeacherSyncState: isUNIT_1_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit11',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_1_1TeacherSync(input: UNIT_1_1TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_1_1TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_1_1TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_1_1TeacherSession(input: UNIT_1_1TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_1_1_LESSON_STEPS,
  });
}
