import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_5_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_5_1TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only';
export type UNIT_5_1PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'curve_compare_panel'
  | 'single_choice'
  | 'parameter_slider';

export interface UNIT_5_1PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_5_1PageContract {
  layout: {
    template: string;
    regions: UNIT_5_1PageRegionContract[];
  };
  interactionKind: 'none' | 'quiz_group' | 'activity_card_set' | 'curve_compare_panel' | 'single_choice' | 'parameter_slider';
  teacherControls: {
    releaseActivity: UNIT_5_1TeacherControlMode;
    openBrowse: UNIT_5_1TeacherControlMode;
    teacherStepReveal: UNIT_5_1TeacherControlMode;
    revealReferenceAnswer: UNIT_5_1TeacherControlMode;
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

export interface UNIT_5_1StepDefinition {
  id: string;
  stage: UNIT_5_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_5_1PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_5_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_5_1StudentCourseState {
  kind: 'unit51_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_5_1StepResponse>;
  viewedStepIds: string[];
  boundaryParameterSnapshots: Record<string, Record<string, string>>;
}

export interface UNIT_5_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit51';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_5_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_5_1_ROUTE_SEGMENT = 'unit-5-1-linear-backbone-boundaries';
export const UNIT_5_1_PRESET_KEY = 'unit-5-1-linear-backbone-boundaries-v1';
export const UNIT_5_1_RESOURCE_KEY = UNIT_5_1_ROUTE_SEGMENT;
export const UNIT_5_1_LESSON_KEY = UNIT_5_1_PRESET_KEY;
export const UNIT_5_1_STUDENT_ITEM_ID = 'student:unit51:state';
export const UNIT_5_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_5_1_STUDENT_STATE_KEY = 'course';
export const UNIT_5_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_5_1_COURSE_TITLE = '5-1：线性主干的边界：饱和、死区、滞回、切换与模型失配';
export const UNIT_5_1_COURSE_SUBTITLE = 'Linear Backbone Boundaries';
export const UNIT_5_1_COURSE_DESCRIPTION =
  '围绕线性主干的默认条件、典型非线性环节、局部线性化边界和预测失真证据，建立进入非线性方法前的边界识别能力。';

export const UNIT_5_1_STAGE_LABEL: Record<UNIT_5_1StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_5_1_STAGE_MAP: Record<UNIT_5_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_5_1_LESSON_STEPS: readonly UNIT_5_1StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '舵机大角度与 Car Lab 物理硬边界导入', hint: '从理想线性定常假设迈向真实的饱和、死区、滞后与失配边界', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与四阶段课堂路线图', hint: '本质特征 → 五类非线性 → 积分饱和 → 双防线抗饱和', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：非线性本质与静态特性自检（3 题）', hint: '匿名作答，检验叠加失效、饱和幅值比与死区小信号影响', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '饱和、死区与双防线抗饱和公式装配', hint: '建立分段映射与积分器保护的精确数学表达', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 5-1-1 精读：四类典型硬非线性全景', hint: '对照饱和、死区、齿隙迟滞与三类继电开关的静态/动态特征', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：Clamping 误差反向时的积分决策', hint: '匿名判断已触正饱和但误差刚转负值时，积分器是否应继续停积', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '图 5-1-2 精读：条件稳定饱和失稳与低速爬行', hint: '验证小阶跃收敛 vs 大阶跃发散（−55.37）与静摩擦“停顿—蹿动”', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '积分对象 G(s)=k/[s(2s+1)] 线性增益扫频实验', hint: '在进入饱和算例前，先摸清线性基线随增益增大发生的裕度收窄与超调飙升', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 5-1-3 揭晓：积分饱和与双防线对比', hint: '解剖无保护 Imax=3.10 / 超调 85.29% 与 Clamping / 回算泄放效果', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '表 5-1-1 双栏对账：Clamping vs 差值回算选型防线', hint: '在统一算例 G(s)=1/[s(2s+1)], |u|≤1.0, r=3.0 下固化工程选型口径', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 积分饱和与抗饱和复算工作坊', hint: '实跑 10 行脚本一键复现表 5-1-1 全部 5 组定量指标', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：线性边界与抗饱和复盘（3 题）', hint: '匿名作答，独立检验条件稳定失稳、齿隙滞后与纯 PI 回算边界', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 5-2 非线性定量分析衔接', hint: '收束定性边界与抗饱和双防线，迈向相平面、描述函数与绝对稳定性', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_5_1_AI_PAGE_GOALS: Record<string, string> = {
  'step-01': '中性引入 Car Lab ±50°/±12V/PWM 死区与实船 ±35° 满舵物理边界；闭票前不泄露定量算例。',
  'step-02': '明确非线性边界与抗饱和四阶段路线及学习目标；闭票前保持中性。',
  'step-03': '自检叠加失效与极限环、饱和降增益及死区静差概念；闭票前严防剧透。',
  'step-04': '逐拍装配对称饱和、PWM 死区与差值回算公式；不泄露快投答案。',
  'step-05': '精读图 5-1-1 辨析无记忆单值与双值记忆型硬非线性。',
  'step-06': '引导思考已触正饱和但误差转负时的停积/放行判据；闭票前严防剧透。',
  'step-07': '剖析图 5-1-2 条件稳定大信号失稳与低速静摩擦爬行机理。',
  'step-08': '引导在 G(s)=k/[s(2s+1)] 上实测增益放大压缩相角裕度规律。',
  'step-09': '精读图 5-1-3 对比无抗饱和、Clamping 与差值回算 Tt 敏感性。',
  'step-10': '对照表 5-1-1 固化纯 PI 独立选 Tt>0 等工程防线。',
  'step-11': '讲解 10 行 Octave 脚本实跑与 100s 全时窗输出对账。',
  'step-12': '引导独立完成三道复盘单选题；闭票前严防剧透。',
  'step-13': '收束 5-1 物理边界与双防线，衔接 5-2 定量分析方法。',
};

function normalizeUNIT_5_1InteractionKind(kind: string): UNIT_5_1PageContract['interactionKind'] {
  if (kind === 'quiz_group' || kind === 'activity_card_set' || kind === 'curve_compare_panel' || kind === 'single_choice' || kind === 'parameter_slider') {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_5_1PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_5_1InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_5_1TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_5_1TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_5_1TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_5_1TeacherControlMode,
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

export function getUNIT_5_1ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  if (!manifest) {
    throw new Error('5-1 runtime manifest is required for page rendering.');
  }
  const activeManifest = manifest;
  return activeManifest.steps.find((step) => step.id === stepId) ?? activeManifest.steps[0];
}

export function getUNIT_5_1PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_5_1ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_5_1Step(stepId: string) {
  return UNIT_5_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_5_1_LESSON_STEPS[0];
}

export function isUNIT_5_1InteractivePageType(pageType: UNIT_5_1PageType) {
  return (
    pageType === 'activity_card_set'
    || pageType === 'curve_compare_panel'
    || pageType === 'quiz_group'
    || pageType === 'single_choice'
    || pageType === 'parameter_slider'
  );
}

export function createEmptyUNIT_5_1StudentState(studentName: string): UNIT_5_1StudentCourseState {
  return {
    kind: 'unit51_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    boundaryParameterSnapshots: {},
  };
}

export const UNIT_5_1_PREMIUM_LESSON_CARD = {
  id: UNIT_5_1_RESOURCE_KEY,
  title: UNIT_5_1_COURSE_TITLE,
  description: '精品互动课：识别线性主干在饱和、死区、滞回、切换、速率限制和模型失配中的边界。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_5_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_5_1StudentState(value: unknown): value is UNIT_5_1StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_1StudentCourseState>;
  return data.kind === 'unit51_student_state' && data.version === 1;
}

export function isUNIT_5_1TeacherSyncState(value: unknown): value is UNIT_5_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_5_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit51' && typeof data.activeStepId === 'string';
}

export const UNIT_5_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_5_1StudentCourseState,
  UNIT_5_1TeacherCourseSyncState,
  UNIT_5_1TeacherSyncInput
> = {
  lessonKey: UNIT_5_1_LESSON_KEY,
  studentItemId: UNIT_5_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_5_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_5_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_5_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_5_1StudentState,
  isStudentState: isUNIT_5_1StudentState,
  isTeacherSyncState: isUNIT_5_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit51',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_5_1TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_5_1TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_5_1TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_5_1TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_5_1_LESSON_STEPS,
  });
}
