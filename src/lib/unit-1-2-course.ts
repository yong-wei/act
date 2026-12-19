import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_1_2StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_1_2TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'enabled';
export type UNIT_1_2PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'step_reveal'
  | 'teacher_reveal_only'
  | 'structured_compare'
  | 'single_choice'
  | 'interactive_figure_submit';

export interface UNIT_1_2PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_1_2PageContract {
  layout: {
    template: string;
    regions: UNIT_1_2PageRegionContract[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_1_2TeacherControlMode;
    openBrowse: UNIT_1_2TeacherControlMode;
    teacherStepReveal: UNIT_1_2TeacherControlMode;
    revealReferenceAnswer: UNIT_1_2TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  aiDeliveryMode?: string;
  previewDemoPath: string;
}

export interface UNIT_1_2StepDefinition {
  id: string;
  stage: UNIT_1_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_1_2PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_1_2StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_1_2StudentCourseState {
  kind: 'unit12_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_1_2StepResponse>;
  viewedStepIds: string[];
}

export interface UNIT_1_2TeacherCourseSyncState {
  kind: 'teacher_sync_unit12';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_1_2TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_1_2_ROUTE_SEGMENT = 'unit-1-2-modeling-from-object-to-system';
export const UNIT_1_2_PRESET_KEY = 'unit-1-2-modeling-from-object-to-system-v1';
export const UNIT_1_2_RESOURCE_KEY = UNIT_1_2_ROUTE_SEGMENT;
export const UNIT_1_2_LESSON_KEY = UNIT_1_2_PRESET_KEY;
export const UNIT_1_2_STUDENT_ITEM_ID = 'student:unit12:state';
export const UNIT_1_2_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_1_2_STUDENT_STATE_KEY = 'course';
export const UNIT_1_2_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_1_2_COURSE_TITLE = '1-2：稳快准要求、多域联动直觉与控制工程主线';
export const UNIT_1_2_COURSE_SUBTITLE = 'Stability, Speed, Accuracy & Three-Domain Intuition';
export const UNIT_1_2_COURSE_DESCRIPTION =
  '从船舶惯性与动态过渡出发，建立稳快准性能标尺、工程迭代流程与本课程三域联动直觉，贯通“建模—三域分析—综合”全课主线。';

export const UNIT_1_2_STAGE_LABEL: Record<UNIT_1_2StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_1_2_STAGE_MAP: Record<UNIT_1_2StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(stepId: string, interactionKind: string): UNIT_1_2PageType {
  if (interactionKind === 'none') return stepId === 'step-12' ? 'summary' : 'display';
  if (
    interactionKind === 'quiz_group' ||
    interactionKind === 'step_reveal' ||
    interactionKind === 'teacher_reveal_only' ||
    interactionKind === 'structured_compare' ||
    interactionKind === 'single_choice' ||
    interactionKind === 'interactive_figure_submit'
  ) {
    return interactionKind;
  }
  return 'display';
}

const STEP_SOURCE = [
  ['step-01', 'B', '货轮改向为何打舵越猛反而越摆', '从静水定速转向考虑船体惯性与舵机滞后的动态调节过程。', 'none', '3 分钟'],
  ['step-02', 'O', '本讲学习目标：三把尺子与三域联动', '90 分钟确立性能评价标尺、工程迭代规范与全课学习主线。', 'none', '3 分钟'],
  ['step-03', 'P1', '前测直觉诊断：起步越快就越好吗', '先按日常直觉完成单选投票，带着真实前概念进入探究。', 'quiz_group', '4 分钟'],
  ['step-04', 'P2', '稳、快、准：衡量控制过程的三把尺子', '过渡过程为什么不能瞬间完成？如何定量刻度“好不好用”？', 'none', '7 分钟'],
  ['step-05', 'P2', '试探信号与稳快准之间的内在牵制', '为什么用阶跃和正弦两种输入试探系统？为何拧大旋钮彼此掣肘？', 'none', '6 分钟'],
  ['step-06', 'P2', '建模-分析-设计工程迭代闭环流程', '告别“实船盲拧试错”：先数字推演验证，再逐级回退迭代落地。', 'none', '6 分钟'],
  ['step-07', 'P2', '通用单视角工具与本课程三域联动窗口', '厘清行业常用工具标准视图与本课程专门教学平台的核心区别。', 'none', '5 分钟'],
  ['step-08', 'P2', '导读：三张联动窗口各自看什么', '进实验台前先学读图口令，零先修看懂时间、极点与扫频三域信号。', 'none', '7 分钟'],
  ['step-09', 'P2', '实验探究：同一旋钮下的三域同步联动', '实时拨动船舶航向调节增益 K，亲眼见证三张窗口同屏同步变化。', 'interactive_figure_submit', '14 分钟'],
  ['step-10', 'P2', '六档定量对照与三套船舵同步体检', '以实算图表梳理“三步读图体检序”，用数字夯实跨窗口交叉印证。', 'none', '8 分钟'],
  ['step-11', 'P3', '后测：三域交叉诊断与旋钮局限检验', '两道情景诊断题实时检验本讲学习目标达成情况。', 'quiz_group', '6 分钟'],
  ['step-12', 'S', '全课主线地图与本讲核心速查', '合拢“稳快准—工程流程—三域联动”，开启“建模—三域分析—综合”全课征程。', 'none', '5 分钟'],
] as const;

export const UNIT_1_2_LESSON_STEPS: readonly UNIT_1_2StepDefinition[] = STEP_SOURCE.map(
  ([id, stage, title, hint, interactionKind, duration]) => ({
    id,
    stage,
    title,
    hint,
    duration,
    pageType: pageTypeFromInteraction(id, interactionKind),
  }),
) as readonly UNIT_1_2StepDefinition[];

export const UNIT_1_2_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  STEP_SOURCE.map(([id, , , hint]) => [id, hint]),
) as Record<string, string>;

function normalizeUNIT_1_2InteractionKind(kind: string): InteractiveInteractionKind {
  if (
    kind === 'quiz_group' ||
    kind === 'step_reveal' ||
    kind === 'teacher_reveal_only' ||
    kind === 'structured_compare' ||
    kind === 'single_choice' ||
    kind === 'interactive_figure_submit'
  ) {
    return kind as InteractiveInteractionKind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_1_2PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_1_2InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_1_2TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_1_2TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_1_2TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_1_2TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    aiDeliveryMode: step.aiContextSpec.deliveryMode,
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function getUNIT_1_2ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('1-2 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_1_2PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_1_2ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_1_2Step(stepId: string) {
  return UNIT_1_2_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_1_2_LESSON_STEPS[0];
}

export function isUNIT_1_2InteractivePageType(pageType: UNIT_1_2PageType) {
  return pageType !== 'display' && pageType !== 'summary';
}

export function createEmptyUNIT_1_2StudentState(studentName: string): UNIT_1_2StudentCourseState {
  return {
    kind: 'unit12_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
  };
}

function parseUNIT_1_2StructuredAnswer(value: string | undefined): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function extractUNIT_1_2ParameterSource(parsed: unknown): Record<string, unknown> | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const payload = record.payload;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const parameterSnapshot = (payload as Record<string, unknown>).parameterSnapshot;
    if (parameterSnapshot && typeof parameterSnapshot === 'object' && !Array.isArray(parameterSnapshot)) {
      return parameterSnapshot as Record<string, unknown>;
    }
  }
  return record;
}

export function buildUNIT_1_2ParameterSnapshots({
  answers,
  submitFields,
}: {
  answers: Record<string, string>;
  submitFields: readonly string[];
}) {
  const snapshots: Record<string, unknown> = {};
  for (const field of submitFields) {
    if (answers[field] !== undefined) snapshots[field] = answers[field];
  }
  for (const value of Object.values(answers)) {
    const parsed = parseUNIT_1_2StructuredAnswer(value);
    const source = extractUNIT_1_2ParameterSource(parsed);
    if (!source) continue;
    for (const field of submitFields) {
      const fieldValue = source[field];
      if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
        snapshots[field] = fieldValue;
      }
    }
  }
  return Object.keys(snapshots).length ? snapshots : null;
}

export const UNIT_1_2_PREMIUM_LESSON_CARD = {
  id: UNIT_1_2_RESOURCE_KEY,
  title: UNIT_1_2_COURSE_TITLE,
  description: '精品互动课：从船舶惯性与动态过渡出发，打通稳快准性能尺子、六步工程闭环与本课程三域联动直觉。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_1_2_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_1_2StudentState(value: unknown): value is UNIT_1_2StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_1_2StudentCourseState>;
  return data.kind === 'unit12_student_state' && data.version === 1;
}

export function isUNIT_1_2TeacherSyncState(value: unknown): value is UNIT_1_2TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_1_2TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit12' && typeof data.activeStepId === 'string';
}

export const UNIT_1_2_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_1_2StudentCourseState,
  UNIT_1_2TeacherCourseSyncState,
  UNIT_1_2TeacherSyncInput
> = {
  lessonKey: UNIT_1_2_LESSON_KEY,
  studentItemId: UNIT_1_2_STUDENT_ITEM_ID,
  teacherItemId: UNIT_1_2_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_1_2_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_1_2_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_1_2StudentState,
  isStudentState: isUNIT_1_2StudentState,
  isTeacherSyncState: isUNIT_1_2TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit12',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_1_2TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_1_2TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_1_2TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_1_2TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_1_2_LESSON_STEPS,
  });
}
