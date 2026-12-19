import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_1_3StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_1_3TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_button'
  | 'teacher_only'
  | 'teacher_direct'
  | 'enabled';
export type UNIT_1_3PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'step_reveal'
  | 'teacher_reveal_only'
  | 'structured_compare'
  | 'single_choice'
  | 'interactive_figure_submit';

export interface UNIT_1_3PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_1_3PageContract {
  layout: {
    template: string;
    regions: UNIT_1_3PageRegionContract[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_1_3TeacherControlMode;
    openBrowse: UNIT_1_3TeacherControlMode;
    teacherStepReveal: UNIT_1_3TeacherControlMode;
    revealReferenceAnswer: UNIT_1_3TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  aiDeliveryMode?: string;
  previewDemoPath: string;
}

export interface UNIT_1_3StepDefinition {
  id: string;
  stage: UNIT_1_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_1_3PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_1_3StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_1_3StudentCourseState {
  kind: 'unit13_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_1_3StepResponse>;
  viewedStepIds: string[];
}

export interface UNIT_1_3TeacherCourseSyncState {
  kind: 'teacher_sync_unit13';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_1_3TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_1_3_ROUTE_SEGMENT = 'unit-1-3-parameter-pole-migration';
export const UNIT_1_3_PRESET_KEY = 'unit-1-3-parameter-pole-migration-v1';
export const UNIT_1_3_RESOURCE_KEY = UNIT_1_3_ROUTE_SEGMENT;
export const UNIT_1_3_LESSON_KEY = UNIT_1_3_PRESET_KEY;
export const UNIT_1_3_STUDENT_ITEM_ID = 'student:unit13:state';
export const UNIT_1_3_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_1_3_STUDENT_STATE_KEY = 'course';
export const UNIT_1_3_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_1_3_COURSE_TITLE = '1-3：系统的典型组成、多维分类、学科演进与工程伦理';
export const UNIT_1_3_COURSE_SUBTITLE = 'System Architecture, Taxonomy, Evolution & Engineering Ethics';
export const UNIT_1_3_COURSE_DESCRIPTION =
  '围绕反馈控制系统五大职能元件、功能方框图四步抽图法、传感器精度与非共位安装制约、多维分类坐标、学科演进及绿色故障安全伦理，完成第一单元全景收官。';

export const UNIT_1_3_STAGE_LABEL: Record<UNIT_1_3StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_1_3_STAGE_MAP: Record<UNIT_1_3StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(stepId: string, interactionKind: string): UNIT_1_3PageType {
  if (interactionKind === 'none') return stepId === 'step-13' ? 'summary' : 'display';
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
  ['step-01', 'B', '从黑箱走向内部：工程装置的信号结构与安全底线', '把电机、传感器、阀门与控制器代码统一为可分析的工程语言。', 'none', '5 分钟'],
  ['step-02', 'O', '本讲学习目标：结构抽象、系统分类与安全伦理', '建立反馈组成、抽图法则、多维分类与故障安全工程准则。', 'none', '4 分钟'],
  ['step-03', 'P1', '前测直觉诊断：反馈回路与先修基础检验', '依托 1-1 与 1-2 先修直觉独立作答，不考察本讲新名词。', 'quiz_group', '5 分钟'],
  ['step-04', 'P2', '反馈控制系统五大职能元件与机电信号通路', '按信号因果职能分解系统，厘清前向通路与主反馈通路。', 'none', '9 分钟'],
  ['step-05', 'P2', '物理系统功能方框图四步抽图法与多对象同构', '剥离机械安装与能源细节，提炼单向信号因果方框图。', 'none', '9 分钟'],
  ['step-06', 'P2', '传感器精度封顶效应、非共位制约与机电协同', '认清主反馈通路精度瓶颈、非共位安装三类机理与机电四元集成。', 'none', '9 分钟'],
  ['step-07', 'P2', '随堂快检：传感器偏差与前向增益边界', '检验主反馈支路测量偏差能否通过增大前向放大倍数消除。', 'quiz_group', '5 分钟'],
  ['step-08', 'P2', '控制系统多维分类坐标体系', '从参考输入规律、广义叠加线性、时变、采样、维数与空间分布定型系统。', 'none', '9 分钟'],
  ['step-09', 'P2', '随堂快检：大型液货无人船多维分类判别', '将四组分类坐标联合应用到真实海洋工程巡航任务。', 'quiz_group', '5 分钟'],
  ['step-10', 'P2', '从古代机械智慧到《工程控制论》的演进脉络', '理解控制理论为何由工程痛点催生，感悟华夏自控启明星精神。', 'none', '7 分钟'],
  ['step-11', 'P2', '绿色可持续控制、故障安全伦理与考核规范', '把安全余量与硬件红线放在最高优先级，严守考核 1 与 AI 协同边界。', 'none', '7 分钟'],
  ['step-12', 'P3', '后测与考核 1 样题演练：故障安全、伦理与方框图综合检验', '三道客观选择题精准验收本讲学习目标与安全伦理底线。', 'quiz_group', '11 分钟'],
  ['step-13', 'S', '本讲知识总结、考核提醒与第二单元预告', '收束第一单元导论全景，开启第二单元系统动力学建模。', 'none', '5 分钟'],
] as const;

export const UNIT_1_3_LESSON_STEPS: readonly UNIT_1_3StepDefinition[] = STEP_SOURCE.map(
  ([id, stage, title, hint, interactionKind, duration]) => ({
    id,
    stage,
    title,
    hint,
    duration,
    pageType: pageTypeFromInteraction(id, interactionKind),
  }),
) as readonly UNIT_1_3StepDefinition[];

export const UNIT_1_3_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  STEP_SOURCE.map(([id, , , hint]) => [id, hint]),
) as Record<string, string>;

function normalizeUNIT_1_3InteractionKind(kind: string): InteractiveInteractionKind {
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

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_1_3PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_1_3InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_1_3TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_1_3TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_1_3TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_1_3TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    aiDeliveryMode: step.aiContextSpec.deliveryMode,
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function getUNIT_1_3ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('1-3 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_1_3PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_1_3ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_1_3Step(stepId: string) {
  return UNIT_1_3_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_1_3_LESSON_STEPS[0];
}

export function isUNIT_1_3InteractivePageType(pageType: UNIT_1_3PageType) {
  return pageType !== 'display' && pageType !== 'summary';
}

export function createEmptyUNIT_1_3StudentState(studentName: string): UNIT_1_3StudentCourseState {
  return {
    kind: 'unit13_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
  };
}

function parseUNIT_1_3StructuredAnswer(value: string | undefined): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function extractUNIT_1_3ParameterSource(parsed: unknown): Record<string, unknown> | null {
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

export function buildUNIT_1_3ParameterSnapshots({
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
    const parsed = parseUNIT_1_3StructuredAnswer(value);
    const source = extractUNIT_1_3ParameterSource(parsed);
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

export const UNIT_1_3_PREMIUM_LESSON_CARD = {
  id: UNIT_1_3_RESOURCE_KEY,
  title: UNIT_1_3_COURSE_TITLE,
  description: '精品互动课：掌握反馈控制系统五大职能与抽图法则、传感非共位制约、多维分类坐标及故障安全与考核规范。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_1_3_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_1_3StudentState(value: unknown): value is UNIT_1_3StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_1_3StudentCourseState>;
  return data.kind === 'unit13_student_state' && data.version === 1;
}

export function isUNIT_1_3TeacherSyncState(value: unknown): value is UNIT_1_3TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_1_3TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit13' && typeof data.activeStepId === 'string';
}

export const UNIT_1_3_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_1_3StudentCourseState,
  UNIT_1_3TeacherCourseSyncState,
  UNIT_1_3TeacherSyncInput
> = {
  lessonKey: UNIT_1_3_LESSON_KEY,
  studentItemId: UNIT_1_3_STUDENT_ITEM_ID,
  teacherItemId: UNIT_1_3_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_1_3_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_1_3_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_1_3StudentState,
  isStudentState: isUNIT_1_3StudentState,
  isTeacherSyncState: isUNIT_1_3TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit13',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_1_3TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_1_3TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_1_3TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_1_3TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_1_3_LESSON_STEPS,
  });
}
