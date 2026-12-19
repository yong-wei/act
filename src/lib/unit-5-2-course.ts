import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_5_2StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_5_2TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'enabled';
export type UNIT_5_2PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'single_choice'
  | 'parameter_slider'
  | 'teacher_reveal_only';

export interface UNIT_5_2PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_5_2PageContract {
  layout: {
    template: string;
    regions: UNIT_5_2PageRegionContract[];
  };
  interactionKind: 'none' | 'quiz_group' | 'activity_card_set' | 'single_choice' | 'parameter_slider' | 'teacher_reveal_only';
  teacherControls: {
    releaseActivity: UNIT_5_2TeacherControlMode;
    openBrowse: UNIT_5_2TeacherControlMode;
    teacherStepReveal: UNIT_5_2TeacherControlMode;
    revealReferenceAnswer: UNIT_5_2TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  aiDeliveryMode?: string;
  figureLayoutMirror?: string;
  controlsPlacement?: string;
  controlsCollapsedByDefault?: boolean;
  previewDemoPath: string;
}

export interface UNIT_5_2StepDefinition {
  id: string;
  stage: UNIT_5_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_5_2PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_5_2StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_5_2StudentCourseState {
  kind: 'unit52_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_5_2StepResponse>;
  viewedStepIds: string[];
  nonlinearParameterSnapshots: Record<string, Record<string, string>>;
}

export interface UNIT_5_2TeacherCourseSyncState {
  kind: 'teacher_sync_unit52';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_5_2TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_5_2_ROUTE_SEGMENT = 'unit-5-2-nonlinear-analysis-entry';
export const UNIT_5_2_PRESET_KEY = 'unit-5-2-nonlinear-analysis-entry-v1';
export const UNIT_5_2_RESOURCE_KEY = UNIT_5_2_ROUTE_SEGMENT;
export const UNIT_5_2_LESSON_KEY = UNIT_5_2_PRESET_KEY;
export const UNIT_5_2_STUDENT_ITEM_ID = 'student:unit52:state';
export const UNIT_5_2_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_5_2_STUDENT_STATE_KEY = 'course';
export const UNIT_5_2_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_5_2_COURSE_TITLE = '5-2：非线性系统的最小分析入口';
export const UNIT_5_2_COURSE_SUBTITLE = 'Nonlinear Analysis Entry';
export const UNIT_5_2_COURSE_DESCRIPTION =
  '围绕局部线性化、相平面、描述函数、负倒曲线、微小扰动法和舵机执行器自振风险，建立非线性系统分析的最小入口。';

export const UNIT_5_2_STAGE_LABEL: Record<UNIT_5_2StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_5_2_STAGE_MAP: Record<UNIT_5_2StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(stepId: string, interactionKind: string): UNIT_5_2PageType {
  if (interactionKind === 'none') return stepId === 'step-13' ? 'summary' : 'display';
  if (
    interactionKind === 'quiz_group' ||
    interactionKind === 'activity_card_set' ||
    interactionKind === 'single_choice' ||
    interactionKind === 'parameter_slider' ||
    interactionKind === 'teacher_reveal_only'
  ) {
    return interactionKind;
  }
  return 'display';
}

export const UNIT_5_2_LESSON_STEPS: readonly UNIT_5_2StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '局部线性化的边界与非线性分析入口导入', hint: '死区拐点不可微、大信号跨切换面时，我们用哪三条工具链分析非线性？', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与四阶段课堂路线图', hint: '相平面几何 → 描述函数交点 → 圆/波波夫判据 → 切换仿真核验', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：相平面与描述函数预备自检（3 题）', hint: '匿名作答，检验相平面基础、描述函数条件与二阶奇点特征', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '描述函数定义与滞环负倒轨迹公式装配', hint: '建立一次谐波复增益与第三象限动态临界射线 −1/N(A)', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 5-2-1 精读：六类孤立奇点与开关倾转消振', hint: '相平面几何全景与引入误差微分 e+0.35ė 压缩极限环近 9 倍', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：描述函数交点稳定性判定', hint: '匿名判断振幅增大时 −1/N(A) 穿出 G(jω) 包围区的物理含义', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '图 5-2-2 揭晓：交点预测与亚步过零核验', hint: '对照交点 (0.54213, 4.04332) 与精细过零仿真 (0.53512, 4.07355)', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '三阶对象 G4(s)=28k/[(s+1)(s+2)(s+3)] 稳定边界扫频', hint: '直击扇区线性上限 k_Hurwitz=60/28=2.1429，体会波波夫覆盖 84% 的含金量', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 5-2-3 精读：圆判据、波波夫与切换控制', hint: '严格区分复平面与修正坐标轴，对比时间最优抛物线与误差门控变阻尼', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '表 5-2-1 双栏对账：近似预测 vs 严格判据与核验', hint: '在统一算例上并排比对描述函数精度、步长收敛与严格充分条件', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 交点与波波夫余量复算工作坊', hint: '实跑严格 10 行脚本复现 DF 交点、波波夫最小净余量与圆盘边界', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：描述函数与严格判据复盘（3 题）', hint: '匿名作答，独立检验 −1/N(A) 象限、波波夫坐标轴与误差门控变阻尼', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 5-3 深远海自主控制迁移衔接', hint: '收束最小非线性分析工具箱，迈向 MASS 分层链路与 MPC/RL 进入条件', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_5_2_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  UNIT_5_2_LESSON_STEPS.map((step) => [step.id, step.hint]),
) as Record<string, string>;

function normalizeUNIT_5_2InteractionKind(kind: string): UNIT_5_2PageContract['interactionKind'] {
  if (
    kind === 'quiz_group' ||
    kind === 'activity_card_set' ||
    kind === 'single_choice' ||
    kind === 'parameter_slider' ||
    kind === 'teacher_reveal_only'
  ) {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_5_2PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_5_2InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_5_2TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_5_2TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_5_2TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_5_2TeacherControlMode,
    },
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    aiDeliveryMode: step.aiContextSpec.deliveryMode,
    figureLayoutMirror: step.interactiveFigureSpec.layoutMirror,
    controlsPlacement: step.interactiveFigureSpec.controlsPlacement,
    controlsCollapsedByDefault: step.interactiveFigureSpec.controlsCollapsedByDefault,
    previewDemoPath: step.previewContract.demoPath,
  };
}

export function getUNIT_5_2ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('5-2 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_5_2PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_5_2ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_5_2Step(stepId: string) {
  return UNIT_5_2_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_5_2_LESSON_STEPS[0];
}

export function isUNIT_5_2InteractivePageType(pageType: UNIT_5_2PageType) {
  return pageType !== 'display' && pageType !== 'summary' && pageType !== 'teacher_reveal_only';
}

export function createEmptyUNIT_5_2StudentState(studentName: string): UNIT_5_2StudentCourseState {
  return {
    kind: 'unit52_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    nonlinearParameterSnapshots: {},
  };
}

export const UNIT_5_2_PREMIUM_LESSON_CARD = {
  id: UNIT_5_2_RESOURCE_KEY,
  title: UNIT_5_2_COURSE_TITLE,
  description: '精品互动课：用局部线性化、相平面、描述函数、负倒曲线和微小扰动法进入非线性分析。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_5_2_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_5_2StudentState(value: unknown): value is UNIT_5_2StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_2StudentCourseState>;
  return data.kind === 'unit52_student_state' && data.version === 1;
}

export function isUNIT_5_2TeacherSyncState(value: unknown): value is UNIT_5_2TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_2TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit52' && typeof data.activeStepId === 'string';
}

export const UNIT_5_2_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_5_2StudentCourseState,
  UNIT_5_2TeacherCourseSyncState,
  UNIT_5_2TeacherSyncInput
> = {
  lessonKey: UNIT_5_2_LESSON_KEY,
  studentItemId: UNIT_5_2_STUDENT_ITEM_ID,
  teacherItemId: UNIT_5_2_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_5_2_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_5_2_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_5_2StudentState,
  isStudentState: isUNIT_5_2StudentState,
  isTeacherSyncState: isUNIT_5_2TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit52',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_5_2TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_5_2TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_5_2TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_5_2TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_5_2_LESSON_STEPS,
  });
}
