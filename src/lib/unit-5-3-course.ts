import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_5_3StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_5_3TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct'
  | 'enabled';
export type UNIT_5_3PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'single_choice'
  | 'parameter_slider'
  | 'drag_match';

export interface UNIT_5_3PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_5_3PageContract {
  layout: {
    template: string;
    regions: UNIT_5_3PageRegionContract[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_5_3TeacherControlMode;
    openBrowse: UNIT_5_3TeacherControlMode;
    teacherStepReveal: UNIT_5_3TeacherControlMode;
    revealReferenceAnswer: UNIT_5_3TeacherControlMode;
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

export interface UNIT_5_3StepDefinition {
  id: string;
  stage: UNIT_5_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_5_3PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_5_3StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_5_3StudentCourseState {
  kind: 'unit53_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_5_3StepResponse>;
  viewedStepIds: string[];
  turningParameterSnapshots: Record<string, Record<string, string>>;
}

export interface UNIT_5_3TeacherCourseSyncState {
  kind: 'teacher_sync_unit53';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_5_3TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_5_3_ROUTE_SEGMENT = 'unit-5-3-mass-coordination-chain';
export const UNIT_5_3_PRESET_KEY = 'unit-5-3-mass-coordination-chain-v1';
export const UNIT_5_3_RESOURCE_KEY = UNIT_5_3_ROUTE_SEGMENT;
export const UNIT_5_3_LESSON_KEY = UNIT_5_3_PRESET_KEY;
export const UNIT_5_3_STUDENT_ITEM_ID = 'student:unit53:state';
export const UNIT_5_3_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_5_3_STUDENT_STATE_KEY = 'course';
export const UNIT_5_3_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_5_3_COURSE_TITLE = '5-3：从单回路控制到复杂自主系统链路';
export const UNIT_5_3_COURSE_SUBTITLE = 'MASS Coordination Chain';
export const UNIT_5_3_COURSE_DESCRIPTION =
  '围绕 MASS 的感知、估计、规划、控制、执行和监督链路，训练从单回路控制证据推进到复杂自主系统责任诊断。';

export const UNIT_5_3_STAGE_LABEL: Record<UNIT_5_3StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_5_3_STAGE_MAP: Record<UNIT_5_3StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function pageTypeFromInteraction(stepId: string, interactionKind: string): UNIT_5_3PageType {
  if (interactionKind === 'none') return stepId === 'step-13' ? 'summary' : 'display';
  if (
    interactionKind === 'quiz_group' ||
    interactionKind === 'activity_card_set' ||
    interactionKind === 'single_choice' ||
    interactionKind === 'parameter_slider' ||
    interactionKind === 'drag_match'
  ) {
    return interactionKind;
  }
  return 'display';
}

export const UNIT_5_3_LESSON_STEPS: readonly UNIT_5_3StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '深远海装备复合挑战与路线迁移导入', hint: '多变量强耦合、硬边界频繁激活与建模高昂并存时，如何理性选型控制路线？', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与四阶段课堂路线图', hint: '进入条件 → 船舶双限幅抗饱和 → MASS 分层链路 → 五维安全选型', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：控制路线迁移预备自检（3 题）', hint: '匿名作答，检验 MPC 适用前提、RL 误区与自主系统分层职责', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '半潜 DP 平台耦合状态模型与硬走廊约束', hint: '比较独立双通道 PI 基线超限与多变量硬约束 MPC 滚动协调', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 5-3-1 精读：DP 避限对比与控制路线进入条件地图', hint: '划分经典鲁棒、硬约束 MPC 与弱模型数据驱动/RL 的合法分区', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：船舶大角转向双限幅后果预判', hint: '匿名预测 ±35° / ±5°/s 舵机双限幅下无抗饱和 PID 的响应特征', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '图 5-3-2 揭晓：船舶自动舵双限幅抗饱和对照', hint: 'Nomoto 模型线性裕度核算（59.87°）与双限幅泄放（116.59% → 29.08%）', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '船舶 Nomoto 航向 G_ship(s)=0.18k/[s(8s+1)] 增益扫频', hint: '在引入双限幅之前，观察线性开环增益上升如何逐步压缩相角裕度', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 5-3-3 精读：MASS 四层协同架构与安全兜底闸门', hint: '明确 USV/AUV 通用框架与 IMO 水面自主船舶（MASS）边界', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '表 5-3-2 双栏对账：经典鲁棒/MPC 与数据驱动/RL 五维选型', hint: '按进入条件、信息需求、算力确定性、验证代价与主要风险综合裁决', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 船舶双限幅抗饱和复算工作坊', hint: '实跑严格 10 行脚本复核线性 PID 裕度与 116.59% → 29.08% 量化对照', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：进入条件、双限幅与安全分层复盘（3 题）', hint: '匿名作答，独立检验 MPC 代价、回算抗饱和机理与 OOD 安全兜底', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 5-4 约束冲突同题竞技衔接', hint: '收束进入条件、双限幅抗饱和与 MASS 分层架构，迈向考核 7 实践', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_5_3_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  UNIT_5_3_LESSON_STEPS.map((step) => [step.id, step.hint]),
) as Record<string, string>;

function normalizeUNIT_5_3InteractionKind(kind: string): InteractiveInteractionKind {
  if (
    kind === 'quiz_group' ||
    kind === 'activity_card_set' ||
    kind === 'single_choice' ||
    kind === 'parameter_slider' ||
    kind === 'drag_match'
  ) {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_5_3PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_5_3InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_5_3TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_5_3TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_5_3TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_5_3TeacherControlMode,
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

export function getUNIT_5_3ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('5-3 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_5_3PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_5_3ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_5_3Step(stepId: string) {
  return UNIT_5_3_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_5_3_LESSON_STEPS[0];
}

export function isUNIT_5_3InteractivePageType(pageType: UNIT_5_3PageType) {
  return pageType !== 'display' && pageType !== 'summary';
}

export function createEmptyUNIT_5_3StudentState(studentName: string): UNIT_5_3StudentCourseState {
  return {
    kind: 'unit53_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    turningParameterSnapshots: {},
  };
}

export const UNIT_5_3_PREMIUM_LESSON_CARD = {
  id: UNIT_5_3_RESOURCE_KEY,
  title: UNIT_5_3_COURSE_TITLE,
  description: '精品互动课：从单回路控制出发，进入 MASS 链路中的感知、规划、控制、执行和责任诊断。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_5_3_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_5_3StudentState(value: unknown): value is UNIT_5_3StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_3StudentCourseState>;
  return data.kind === 'unit53_student_state' && data.version === 1;
}

export function isUNIT_5_3TeacherSyncState(value: unknown): value is UNIT_5_3TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_3TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit53' && typeof data.activeStepId === 'string';
}

export const UNIT_5_3_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_5_3StudentCourseState,
  UNIT_5_3TeacherCourseSyncState,
  UNIT_5_3TeacherSyncInput
> = {
  lessonKey: UNIT_5_3_LESSON_KEY,
  studentItemId: UNIT_5_3_STUDENT_ITEM_ID,
  teacherItemId: UNIT_5_3_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_5_3_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_5_3_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_5_3StudentState,
  isStudentState: isUNIT_5_3StudentState,
  isTeacherSyncState: isUNIT_5_3TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit53',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_5_3TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_5_3TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_5_3TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_5_3TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_5_3_LESSON_STEPS,
  });
}
