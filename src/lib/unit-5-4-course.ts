import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_5_4StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_5_4TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'enabled';
export type UNIT_5_4PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'single_choice'
  | 'parameter_slider'
  | 'drag_match'
  | 'multi_select'
  | 'interactive_figure_submit'
  | 'step_reveal';

export interface UNIT_5_4PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_5_4PageContract {
  layout: {
    template: string;
    regions: UNIT_5_4PageRegionContract[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_5_4TeacherControlMode;
    openBrowse: UNIT_5_4TeacherControlMode;
    teacherStepReveal: UNIT_5_4TeacherControlMode;
    revealReferenceAnswer: UNIT_5_4TeacherControlMode;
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

export interface UNIT_5_4StepDefinition {
  id: string;
  stage: UNIT_5_4StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_5_4PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_5_4StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_5_4StudentCourseState {
  kind: 'unit54_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_5_4StepResponse>;
  viewedStepIds: string[];
  figureParameterSnapshots: Record<string, Record<string, string>>;
}

export interface UNIT_5_4TeacherCourseSyncState {
  kind: 'teacher_sync_unit54';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_5_4TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_5_4_ROUTE_SEGMENT = 'unit-5-4-data-driven-mpc-transition';
export const UNIT_5_4_PRESET_KEY = 'unit-5-4-data-driven-mpc-transition-v1';
export const UNIT_5_4_RESOURCE_KEY = UNIT_5_4_ROUTE_SEGMENT;
export const UNIT_5_4_LESSON_KEY = UNIT_5_4_PRESET_KEY;
export const UNIT_5_4_STUDENT_ITEM_ID = 'student:unit54:state';
export const UNIT_5_4_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_5_4_STUDENT_STATE_KEY = 'course';
export const UNIT_5_4_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_5_4_COURSE_TITLE = '5-4：从模型驱动到数据驱动';
export const UNIT_5_4_COURSE_SUBTITLE = 'Data Driven MPC Transition';
export const UNIT_5_4_COURSE_DESCRIPTION =
  '围绕双场景五路线同题比较、单变量消融、MPC 信息与实时成本、AI 建议核验及安全降级裁决，训练模型、数据、优化和安全保护的证据责任分配。';

export const UNIT_5_4_STAGE_LABEL: Record<UNIT_5_4StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_5_4_STAGE_MAP: Record<UNIT_5_4StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(stepId: string, interactionKind: string): UNIT_5_4PageType {
  if (interactionKind === 'none') return stepId === 'step-13' ? 'summary' : 'display';
  if (
    interactionKind === 'quiz_group' ||
    interactionKind === 'activity_card_set' ||
    interactionKind === 'single_choice' ||
    interactionKind === 'parameter_slider' ||
    interactionKind === 'drag_match' ||
    interactionKind === 'multi_select' ||
    interactionKind === 'interactive_figure_submit' ||
    interactionKind === 'step_reveal'
  ) {
    return interactionKind as UNIT_5_4PageType;
  }
  return 'display';
}

export const UNIT_5_4_LESSON_STEPS: readonly UNIT_5_4StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '双场景真实约束冲突与考核 7 导入', hint: '面对双场景真实约束，怎样建立公平且可复核的五路线比较？', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '考核 7 路线图与学习目标', hint: '双场景锁定 → 同题实算对照 → AI 建议核验 → 安全裁决签署', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：多路线比较与安全审计预备自检（3 题）', hint: '匿名作答，检验公平对比原则、消融实验设计与分布外风险意识', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '双场景物理模型、硬约束与五路线设定装配', hint: '明确 MASS 水道避碰与 Car Lab 倾角模型的约束边界及信息成本差异', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 5-4-1 精读：双场景五路线实算对比（不截断）', hint: '直击无保护反例越界现场，并对比三条带保护路线的安全余量与能耗', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：AI 精简降级逻辑建议裁决', hint: '匿名判断是否采纳“因本机零降级而删除 MPC 超时/无解备用内环逻辑”的建议', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '图 5-4-2 揭晓：考核 7 四步安全裁决与 AI 漏洞驳回', hint: '逐项量化驳回三条高危 AI 建议并固化人工接管降级阈值', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: 'MASS 航向线性基线 G_mass(s)=0.45k/[s(1.5s+1)] 扫频', hint: '在叠加航道硬墙与舵速双限幅前，观察开环增益上升对相角裕度的压缩', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '表 5-4-1 双栏对账：带保护路线 vs 无保护反例', hint: '在同一六列实算矩阵下并排比较安全余量、能耗与单拍耗时', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '四条可复算核心工程认知与边界声明', hint: '梳理抗饱和贡献拆分、MPC 实时预算、OOD 脆弱性与安全优先原则', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave MASS 单变量抗饱和消融复算', hint: '实跑严格 10 行脚本复现 AW=0 撞墙 (−2.22m) 与 AW=1 安全余量 (+2.04m)', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：约束冲突对比与安全裁决复盘（3 题）', hint: '匿名作答，独立检验信息成本差异、护航边界与硬实时看门狗作用', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 6-1 课程知识图谱全局收束衔接', hint: '完成考核 7 安全优先裁决闭环，迈向全课综合收束与闭卷自诊', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_5_4_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  UNIT_5_4_LESSON_STEPS.map((step) => [step.id, step.hint]),
) as Record<string, string>;

function normalizeUNIT_5_4InteractionKind(kind: string): InteractiveInteractionKind {
  if (
    kind === 'quiz_group' ||
    kind === 'activity_card_set' ||
    kind === 'single_choice' ||
    kind === 'parameter_slider' ||
    kind === 'drag_match' ||
    kind === 'multi_select' ||
    kind === 'interactive_figure_submit' ||
    kind === 'step_reveal'
  ) {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_5_4PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_5_4InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_5_4TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_5_4TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_5_4TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_5_4TeacherControlMode,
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

export function getUNIT_5_4ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('5-4 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_5_4PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_5_4ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_5_4Step(stepId: string) {
  return UNIT_5_4_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_5_4_LESSON_STEPS[0];
}

export function isUNIT_5_4InteractivePageType(pageType: UNIT_5_4PageType) {
  return pageType !== 'display' && pageType !== 'summary';
}

export function createEmptyUNIT_5_4StudentState(studentName: string): UNIT_5_4StudentCourseState {
  return {
    kind: 'unit54_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    figureParameterSnapshots: {},
  };
}

export const UNIT_5_4_PREMIUM_LESSON_CARD = {
  id: UNIT_5_4_RESOURCE_KEY,
  title: UNIT_5_4_COURSE_TITLE,
  description: '精品互动课：围绕双场景五路线同题比较、单变量消融、MPC 信息与实时成本、AI 建议核验及安全降级裁决。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_5_4_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_5_4StudentState(value: unknown): value is UNIT_5_4StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_4StudentCourseState>;
  return data.kind === 'unit54_student_state' && data.version === 1;
}

export function isUNIT_5_4TeacherSyncState(value: unknown): value is UNIT_5_4TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_4TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit54' && typeof data.activeStepId === 'string';
}

export const UNIT_5_4_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_5_4StudentCourseState,
  UNIT_5_4TeacherCourseSyncState,
  UNIT_5_4TeacherSyncInput
> = {
  lessonKey: UNIT_5_4_LESSON_KEY,
  studentItemId: UNIT_5_4_STUDENT_ITEM_ID,
  teacherItemId: UNIT_5_4_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_5_4_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_5_4_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_5_4StudentState,
  isStudentState: isUNIT_5_4StudentState,
  isTeacherSyncState: isUNIT_5_4TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit54',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_5_4TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_5_4TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_5_4TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_5_4TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_5_4_LESSON_STEPS,
  });
}
