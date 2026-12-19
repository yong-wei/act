import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_2_2StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_2_2PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'single_choice'
  | 'quiz_group'
  | 'short_response'
  | 'parameter_slider'
  | 'triple_match'
  | 'tab_switch'
  | 'metric_overlay'
  | 'reason_check'
  | 'formula_pair_check'
  | 'parameter_workspace'
  | 'worked_example_workspace'
  | 'ai_compare_workspace'
  | 'mapping_highlight';

export interface UNIT_2_2PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_2_2PageContract {
  layout: {
    template: string;
    regions: UNIT_2_2PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_2_2PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit22WorkspaceKind =
  | 'time-constant'
  | 'second-order-parameter-map'
  | 'response-family'
  | 'metric-overview'
  | 'settling-band'
  | 'worked-example'
  | 'pole-region'
  | 'block-reduction'
  | 'none';

export interface UNIT_2_2StepDefinition {
  id: string;
  stage: UNIT_2_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_2PageType;
  workspaceKind?: Unit22WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_2_2StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_2_2StudentCourseState {
  kind: 'unit22_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_2_2StepResponse>;
}

export interface UNIT_2_2TeacherCourseSyncState {
  kind: 'teacher_sync_unit22';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_2_2TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_2_2TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_2_2TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_2_2_ROUTE_SEGMENT = 'unit-2-2-time-domain-response';
export const UNIT_2_2_PRESET_KEY = 'unit-2-2-time-domain-response-v1';
export const UNIT_2_2_RESOURCE_KEY = 'unit-2-2-time-domain-response';
export const UNIT_2_2_LESSON_KEY = UNIT_2_2_PRESET_KEY;
export const UNIT_2_2_STUDENT_ITEM_ID = 'student:unit22:state';
export const UNIT_2_2_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_2_2_STUDENT_STATE_KEY = 'course';
export const UNIT_2_2_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_2_2_COURSE_TITLE = '2-2：典型动态环节、方框图等效与信号流图补充';
export const UNIT_2_2_COURSE_SUBTITLE = 'Typical Elements & Block Reduction';
export const UNIT_2_2_COURSE_DESCRIPTION =
  '建立六类典型动态环节与 Padé 近似特征，掌握结构图搬移信号守恒法则及双作用四类传函共享特征式，补充梅森增益公式交叉核验并安全验证海事机电多回路。';

export const UNIT_2_2_STAGE_LABEL: Record<UNIT_2_2StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_2_2_STAGE_MAP: Record<UNIT_2_2StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

const STEP_SOURCE: ReadonlyArray<{
  id: string;
  stage: UNIT_2_2StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_2PageType;
  stageLayout: string;
  widgets: string[];
  workspaceKind?: Unit22WorkspaceKind;
}> = [
  {
    id: 'step-01',
    stage: 'B',
    title: '从单器件方程到多回路系统积木',
    hint: '把 2-1 单体传递函数装进“典型积木”，用结构图为主线、流图作补充化简复杂系统。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'block-reduction',
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '本讲学习目标：典型积木、结构搬移与多回路核验',
    hint: '建立“典型环节—结构图主线—流图补充—多回路工具箱核验”四位一体能力。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'block-reduction',
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '前测直觉诊断：级联乘法条件与约简红线',
    hint: '调取 2-1 传递函数先修原则独立作答，严禁剧透本讲新概念。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '控制系统的六类典型动态环节与 Padé 近似',
    hint: '把纷繁物理装置拆进六种数学积木，看透纯微分不可实现与一阶 Padé 反向跳变假象。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '一阶惯性交互台：时间常数 T 与 63.2% 锚点',
    hint: '调节一阶惯性环节 1/(Ts+1) 的时间常数 T，直观看清极点 -1/T 与响应迟钝程度。',
    duration: '7 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'time-constant',
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：典型环节极点与 Padé 近似特性',
    hint: '分析含一阶惯性与纯延迟串联对象的 Padé 有理近似极点分布与阶跃初动特征。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '结构图等效变换主线与双作用四类闭环传函',
    hint: '牢记负反馈分母取加号、信号守恒搬移及禁止点互换红线，掌握 R(s)/N(s) 共享特征式。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '随堂快检 2：比较点与引出点搬移改错',
    hint: '对照信号守恒原则，判断解开相邻“先比较点后引出点”交叉支路的唯一正确化简方法。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '补充工具：信号流图转换与梅森增益公式',
    hint: '在多于三条交叉回路时无需反复搬移方框，直接用节点、回路与余因子直取总传递函数。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '海事与机电工程多回路建模及内外环分工',
    hint: '落地野本操纵性模型、减摇鳍闭环，并分清电力牵引与船载稳定平台的内外环物理角色。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '控制系统工具箱互转、多回路连接与 minreal 安全红线',
    hint: '对照三类模型对象转换与 feedback 拼装代码，守住 minreal 约简前先查验极点的工程规范。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：四类传函、梅森旁路与多回路安全',
    hint: '三道随堂检验题精准验收双作用特征式、梅森余因子规则以及多回路/minreal 工程规范。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲知识总结与下一讲时域响应预告',
    hint: '将典型积木、结构化简与流图校验收敛成规范闭环模型，准备观察响应曲线的定量品质。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_2_2_INTERACTIVE_PAGE_TYPES = new Set<UNIT_2_2PageType>([
  'binary_choice',
  'single_choice',
  'quiz_group',
  'short_response',
  'parameter_slider',
  'triple_match',
  'tab_switch',
  'metric_overlay',
  'reason_check',
  'formula_pair_check',
  'parameter_workspace',
  'worked_example_workspace',
  'ai_compare_workspace',
  'mapping_highlight',
]);

export const UNIT_2_2_PAGE_CONTRACTS: Record<string, UNIT_2_2PageContract> = Object.fromEntries(
  STEP_SOURCE.map((step) => [
    step.id,
    {
      layout: {
        template: step.stageLayout,
        regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
      },
      interactionKind: UNIT_2_2_INTERACTIVE_PAGE_TYPES.has(step.pageType)
        ? (step.pageType as Exclude<UNIT_2_2PageType, 'display' | 'summary'>)
        : 'none',
      teacherInsightWidgets: step.widgets,
      telemetrySummaryFields: step.pageType === 'parameter_slider'
        ? ['timeConstant', 'gain', 'timeOnStep']
        : UNIT_2_2_INTERACTIVE_PAGE_TYPES.has(step.pageType)
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : ['viewed', 'timeOnStep'],
      previewDemoPath: `/interactive-learning/courses/${UNIT_2_2_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export const UNIT_2_2_LESSON_STEPS: UNIT_2_2StepDefinition[] = STEP_SOURCE.map((step) => ({
  id: step.id,
  stage: step.stage,
  title: step.title,
  hint: step.hint,
  duration: step.duration,
  pageType: step.pageType,
  ...(step.workspaceKind ? { workspaceKind: step.workspaceKind } : {}),
}));

export function getUNIT_2_2Step(stepId: string) {
  return UNIT_2_2_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_2_2_LESSON_STEPS[0];
}

export function getUNIT_2_2PageContract(stepId: string) {
  return UNIT_2_2_PAGE_CONTRACTS[stepId] ?? UNIT_2_2_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_2_2InteractivePageType(pageType: UNIT_2_2PageType) {
  return UNIT_2_2_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_2_2AiPageType(pageType: UNIT_2_2PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_2_2StudentState(studentName: string): UNIT_2_2StudentCourseState {
  return {
    kind: 'unit22_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_2_2_PREMIUM_LESSON_CARD = {
  id: UNIT_2_2_ROUTE_SEGMENT,
  title: UNIT_2_2_COURSE_TITLE,
  description: UNIT_2_2_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_2_2_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_2_2_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-04': '/course-runtime/lessons/2-2/media/2-2-fig-01-typical-blocks-pade.webp',
  'step-07': '/course-runtime/lessons/2-2/media/2-2-fig-02-block-reduction-rules.webp',
  'step-10': '/course-runtime/lessons/2-2/media/2-2-fig-03-marine-multiloop.webp',
};

export function getUNIT_2_2MediaSrc(stepId: string) {
  return UNIT_2_2_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_2_2StudentState(value: unknown): value is UNIT_2_2StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_2StudentCourseState>;
  return data.kind === 'unit22_student_state' && data.version === 1;
}

export function isUNIT_2_2TeacherSyncState(value: unknown): value is UNIT_2_2TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_2TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit22' && typeof data.activeStepId === 'string';
}

export const UNIT_2_2_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_2_2StudentCourseState,
  UNIT_2_2TeacherCourseSyncState,
  UNIT_2_2TeacherSyncInput
> = {
  lessonKey: UNIT_2_2_LESSON_KEY,
  studentItemId: UNIT_2_2_STUDENT_ITEM_ID,
  teacherItemId: UNIT_2_2_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_2_2_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_2_2_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_2_2StudentState,
  isStudentState: isUNIT_2_2StudentState,
  isTeacherSyncState: isUNIT_2_2TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit22',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_2_2TeacherSync(input: UNIT_2_2TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_2_2TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_2_2TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_2_2TeacherSession(input: UNIT_2_2TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_2_2_LESSON_STEPS,
  });
}
