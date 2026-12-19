import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_2_4StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_2_4PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'quiz_group'
  | 'single_choice'
  | 'triple_match'
  | 'reason_check'
  | 'parameter_slider'
  | 'card_sort'
  | 'hotspot_labeling'
  | 'workspace_builder'
  | 'path_highlight'
  | 'worked_example_workspace'
  | 'metric_overlay'
  | 'ai_compare_workspace';

export interface UNIT_2_4PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_2_4PageContract {
  layout: {
    template: string;
    regions: UNIT_2_4PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_2_4PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit24WorkspaceKind =
  | 'nyquist-slider'
  | 'pole-sort'
  | 'indicator-match'
  | 'bode-sketch'
  | 'nyquist-sketch'
  | 'worked-example'
  | 'metric-overlay'
  | 'ai-compare'
  | 'none';

export interface UNIT_2_4StepDefinition {
  id: string;
  stage: UNIT_2_4StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_4PageType;
  stageLayout: string;
  widgets: string[];
  workspaceKind?: Unit24WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_2_4StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_2_4StudentCourseState {
  kind: 'unit24_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_2_4StepResponse>;
}

export interface UNIT_2_4TeacherCourseSyncState {
  kind: 'teacher_sync_unit24';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_2_4TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_2_4TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_2_4TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_2_4_ROUTE_SEGMENT = 'unit-2-4-nyquist-margin-entry';
export const UNIT_2_4_PRESET_KEY = 'unit-2-4-nyquist-margin-entry-v1';
export const UNIT_2_4_RESOURCE_KEY = 'unit-2-4-nyquist-margin-entry';
export const UNIT_2_4_LESSON_KEY = UNIT_2_4_PRESET_KEY;
export const UNIT_2_4_STUDENT_ITEM_ID = 'student:unit24:state';
export const UNIT_2_4_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_2_4_STUDENT_STATE_KEY = 'course';
export const UNIT_2_4_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_2_4_COURSE_TITLE = '2-4：频率特性时频因果、渐近稳定前提与 1/(jω) 辨析';
export const UNIT_2_4_COURSE_SUBTITLE = 'Sinusoidal Stability Premise & Polar Plots';
export const UNIT_2_4_COURSE_DESCRIPTION =
  '围绕阶跃—脉冲—方波时频因果桥、渐近稳定前提（含重极点归零）下正弦稳态推导、积分器 1/(jω) 交流成分与直流偏置边界、实频偶虚频奇对称与极坐标典型轨迹开展教学。';

export const UNIT_2_4_STAGE_LABEL: Record<UNIT_2_4StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_2_4_STAGE_MAP: Record<UNIT_2_4StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_2_4_INTERACTIVE_PAGE_TYPES = new Set<UNIT_2_4PageType>([
  'binary_choice',
  'quiz_group',
  'single_choice',
  'triple_match',
  'reason_check',
  'parameter_slider',
  'card_sort',
  'hotspot_labeling',
  'workspace_builder',
  'path_highlight',
  'worked_example_workspace',
  'metric_overlay',
  'ai_compare_workspace',
]);

interface StepSeed {
  id: string;
  stage: UNIT_2_4StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_4PageType;
  stageLayout: string;
  widgets: readonly string[];
}

const STEP_SOURCE: readonly StepSeed[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '架起时频因果桥：从阶跃方波走进正弦频率特性',
    hint: '借由“阶跃之差→脉冲→方波→正弦分量”将线性叠加思想推向频域稳态视角。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '本讲学习目标：稳态前提、1/(jω) 边界与极坐标轨迹',
    hint: '明确四大能力目标与本讲不越界至对数坐标/裕度判稳的分工。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '前测直觉诊断：先修极点模态与典型环节回顾',
    hint: '依托 2-1 至 2-3 已学知识独立排查先修基础（不含本讲新结论）。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '正弦稳态响应严格推导与频率特性物理定义',
    hint: '依托最小实现内部渐近稳定前提（含重极点检验），由留数合成同频稳态波。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '理论桩深潜：渐近稳定前提与三类典型极点对比',
    hint: '对照图 2-4-1 看穿不稳定对象“假正弦”陷阱与积分器 1/(jω) 周期偏置真相。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：正弦激励响应性质与三类系统对比',
    hint: '围绕 u(t)=2sin(2t) 独立检验稳态存在性、周期平均值与发散机理。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '1/(jω) 边界深潜与幅相极坐标偶奇对称律',
    hint: '厘清积分器适用条件与直流工作点；确立实频偶、虚频奇实轴镜面对称几何。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '极坐标图三步绘法与四类代表性环节轨迹',
    hint: '紧扣“起点—终点—轴交点”三锚点与纯延迟单位圆例外，攻克 K/[s(Ts+1)] 渐近线。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '积分加惯性极坐标与垂直渐近线实时交互实验台',
    hint: '动态调节 G(s)=K/[s(Ts+1)] 的参数 (K, T)，实证 U=-KT 垂直渐近线漂移与闭环响应用。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '随堂快检 2：三阶有理系统的实虚频对称与极坐标轨迹',
    hint: '围绕 G(s)=8/(s+1)^3 独立推演实虚频分解与轨迹关键锚点。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '工具箱互验：正弦稳态前提、积分偏置与极坐标交点脚本',
    hint: '11 行通用脚本同时跑通时域三系统正弦定积分数值与三阶传函复频值复核。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：稳态前提、积分偏置与极坐标几何',
    hint: '三道后测综合检验正弦稳态前提、积分器虚轴特性及典型极坐标几何。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结与下一讲对数频率特性及 ext-2-4 预告',
    hint: '收敛时频物理前提与极坐标几何，带着实严纪律跨入 2-5 对数分贝坐标系。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_2_4_LESSON_STEPS: UNIT_2_4StepDefinition[] = STEP_SOURCE.map((item) => ({
  ...item,
  widgets: [...item.widgets],
  workspaceKind: item.pageType === 'parameter_slider' ? 'nyquist-slider' : 'none',
}));

export const UNIT_2_4_PAGE_CONTRACTS: Record<string, UNIT_2_4PageContract> = Object.fromEntries(
  STEP_SOURCE.map((step) => [
    step.id,
    {
      layout: {
        template: step.stageLayout,
        regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
      },
      interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
      teacherInsightWidgets: [...step.widgets],
      telemetrySummaryFields:
        step.pageType === 'quiz_group' || step.pageType === 'single_choice'
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : step.id === 'step-09'
            ? ['gain', 'T', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
      previewDemoPath: `/interactive-learning/courses/${UNIT_2_4_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export function getUNIT_2_4Step(stepId: string) {
  return UNIT_2_4_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_2_4_LESSON_STEPS[0];
}

export function getUNIT_2_4PageContract(stepId: string) {
  return UNIT_2_4_PAGE_CONTRACTS[stepId] ?? UNIT_2_4_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_2_4InteractivePageType(pageType: UNIT_2_4PageType) {
  return UNIT_2_4_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_2_4AiPageType(pageType: UNIT_2_4PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_2_4StudentState(studentName: string): UNIT_2_4StudentCourseState {
  return {
    kind: 'unit24_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_2_4_PREMIUM_LESSON_CARD = {
  id: UNIT_2_4_ROUTE_SEGMENT,
  title: UNIT_2_4_COURSE_TITLE,
  description: UNIT_2_4_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_2_4_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_2_4_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/2-4/media/2-4-fig-01-sinusoidal-stability-premise.webp',
  'step-07': '/course-runtime/lessons/2-4/media/2-4-fig-02-polar-symmetry-and-elements.webp',
  'step-08': '/course-runtime/lessons/2-4/media/2-4-fig-02-polar-symmetry-and-elements.webp',
};

export function getUNIT_2_4MediaSrc(stepId: string) {
  return UNIT_2_4_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_2_4StudentState(value: unknown): value is UNIT_2_4StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_4StudentCourseState>;
  return data.kind === 'unit24_student_state' && data.version === 1;
}

export function isUNIT_2_4TeacherSyncState(value: unknown): value is UNIT_2_4TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_4TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit24' && typeof data.activeStepId === 'string';
}

export const UNIT_2_4_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_2_4StudentCourseState,
  UNIT_2_4TeacherCourseSyncState,
  UNIT_2_4TeacherSyncInput
> = {
  lessonKey: UNIT_2_4_LESSON_KEY,
  studentItemId: UNIT_2_4_STUDENT_ITEM_ID,
  teacherItemId: UNIT_2_4_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_2_4_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_2_4_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_2_4StudentState,
  isStudentState: isUNIT_2_4StudentState,
  isTeacherSyncState: isUNIT_2_4TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit24',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_2_4TeacherSync(input: UNIT_2_4TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_2_4TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_2_4TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_2_4TeacherSession(input: UNIT_2_4TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_2_4_LESSON_STEPS,
  });
}
