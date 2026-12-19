import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_2_3StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_2_3PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'quiz_group'
  | 'short_response'
  | 'parameter_slider'
  | 'reason_check'
  | 'tab_switch'
  | 'triple_match'
  | 'single_choice'
  | 'highlight_toggle'
  | 'card_sort'
  | 'workspace_builder'
  | 'worked_example_workspace'
  | 'ai_compare_workspace';

export interface UNIT_2_3PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_2_3PageContract {
  layout: {
    template: string;
    regions: UNIT_2_3PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_2_3PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit23WorkspaceKind =
  | 'reconstruction-lab'
  | 'wave-inspector'
  | 'bode-card-sort'
  | 'skeleton-builder'
  | 'worked-example'
  | 'multi-tone-compare'
  | 'second-order-spectrum'
  | 'none';

export interface UNIT_2_3StepDefinition {
  id: string;
  stage: UNIT_2_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_3PageType;
  workspaceKind?: Unit23WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_2_3StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_2_3StudentCourseState {
  kind: 'unit23_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_2_3StepResponse>;
}

export interface UNIT_2_3TeacherCourseSyncState {
  kind: 'teacher_sync_unit23';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_2_3TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_2_3TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_2_3TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_2_3_ROUTE_SEGMENT = 'unit-2-3-frequency-response-bode-intro';
export const UNIT_2_3_PRESET_KEY = 'unit-2-3-frequency-response-bode-intro-v1';
export const UNIT_2_3_RESOURCE_KEY = 'unit-2-3-frequency-response-bode-intro';
export const UNIT_2_3_LESSON_KEY = UNIT_2_3_PRESET_KEY;
export const UNIT_2_3_STUDENT_ITEM_ID = 'student:unit23:state';
export const UNIT_2_3_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_2_3_STUDENT_STATE_KEY = 'course';
export const UNIT_2_3_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_2_3_COURSE_TITLE = '2-3：典型输入、一阶 3T 与二阶欠阻尼阶跃响应';
export const UNIT_2_3_COURSE_SUBTITLE = 'Time-Domain Benchmark & Second-Order Response';
export const UNIT_2_3_COURSE_DESCRIPTION =
  '围绕四类典型测试输入与五大阶跃动态指标、一阶 3T/4T 及微积分同构律、二阶极点几何（cosβ=ζ）与欠阻尼定量计算、黑箱 FOPDT/二阶反推与 PD/测速负反馈结构对照开展教学。';

export const UNIT_2_3_STAGE_LABEL: Record<UNIT_2_3StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_2_3_STAGE_MAP: Record<UNIT_2_3StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

const STEP_SOURCE: ReadonlyArray<{
  id: string;
  stage: UNIT_2_3StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_3PageType;
  stageLayout: string;
  widgets: string[];
  workspaceKind?: Unit23WorkspaceKind;
}> = [
  {
    id: 'step-01',
    stage: 'B',
    title: '回到时间轴——从传递函数走向动态标尺',
    hint: '将 2-1/2-2 所得传递函数参数翻译为时间轴上的快慢、平稳与稳态精度。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'second-order-spectrum',
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '本讲学习目标：时域标尺、一二阶规律与结构取舍',
    hint: '明确四大核心能力目标与后续单元边界分工。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '前测直觉诊断：一二阶环节特征参数回顾',
    hint: '调取 2-2 已学一阶惯性与二阶振荡环节概念独立自检。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '典型测试信号与一阶 3T/4T 及微积分同构律',
    hint: '选定单位阶跃基准，揭开一阶系统切线 1/T、63.2% 与斜坡偏差 T 的对称美。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '随堂快检 1：一阶系统时间尺度与斜坡跟踪偏差',
    hint: '针对船用温控水槽 Φ(s)=1/(4s+1) 定量核对两类误差带与斜坡稳态精度。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '五大动态指标定义、二阶四类阻尼区与设计基准地位',
    hint: '打通复平面极点几何位置（cosβ=ζ）与阶跃曲线五大首次到达标尺。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '二阶极点与动态指标实时交互实验台',
    hint: '直接拖拽 s 平面极点或滑块调节 (ζ, ω_n)，亲历曲线从振荡过冲跨向单调迟缓。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'second-order-spectrum',
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '欠阻尼定量指标公式推导、斜坡偏差与非零初值',
    hint: '揭秘 ω_n 相消使 σ% 唯受 ζ 支配，统一 ±5% / ±2% 近似与斜坡矛盾。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '随堂快检 2：无零点欠阻尼二阶系统定量计算',
    hint: '对闭环 Φ(s)=16/(s²+4s+16) 手算 (ζ, ω_n)、峰值时间、超调量与 ±5% 调节时间。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '黑箱阶跃辨识与 PD / 测速负反馈结构对照',
    hint: '对照 FOPDT 拐点切线、二阶振荡反推，以及相同特征根下的闭环零点与斜坡博弈。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '工具箱验证：PD 闭环零点效应与测速反馈对比脚本',
    hint: '一行行跑通串联 PD 与测速内环拼装、阶跃超调实测及单位斜坡稳态偏差核验。',
    duration: '7 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：同构规律、二阶非零初态与阻尼取舍',
    hint: '三道后测检验一阶/二阶动态基准、非零初值/过阻尼境界及黑箱辨识与 PD/测速结构。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲知识总结与下一讲频率特性预告',
    hint: '收敛时域基准度量衡，跨越时频因果桥进入 2-4 频率响应与渐近稳定前提。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_2_3_INTERACTIVE_PAGE_TYPES = new Set<UNIT_2_3PageType>([
  'binary_choice',
  'quiz_group',
  'short_response',
  'parameter_slider',
  'reason_check',
  'tab_switch',
  'triple_match',
  'single_choice',
  'highlight_toggle',
  'card_sort',
  'workspace_builder',
  'worked_example_workspace',
  'ai_compare_workspace',
]);

export const UNIT_2_3_PAGE_CONTRACTS: Record<string, UNIT_2_3PageContract> = Object.fromEntries(
  STEP_SOURCE.map((step) => [
    step.id,
    {
      layout: {
        template: step.stageLayout,
        regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
      },
      interactionKind: UNIT_2_3_INTERACTIVE_PAGE_TYPES.has(step.pageType)
        ? (step.pageType as Exclude<UNIT_2_3PageType, 'display' | 'summary'>)
        : 'none',
      teacherInsightWidgets: step.widgets,
      telemetrySummaryFields: step.pageType === 'parameter_slider'
        ? ['dampingRatio', 'naturalFreq', 'timeOnStep']
        : UNIT_2_3_INTERACTIVE_PAGE_TYPES.has(step.pageType)
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : ['viewed', 'timeOnStep'],
      previewDemoPath: `/interactive-learning/courses/${UNIT_2_3_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export const UNIT_2_3_LESSON_STEPS: UNIT_2_3StepDefinition[] = STEP_SOURCE.map((step) => ({
  id: step.id,
  stage: step.stage,
  title: step.title,
  hint: step.hint,
  duration: step.duration,
  pageType: step.pageType,
  ...(step.workspaceKind ? { workspaceKind: step.workspaceKind } : {}),
}));

export function getUNIT_2_3Step(stepId: string) {
  return UNIT_2_3_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_2_3_LESSON_STEPS[0];
}

export function getUNIT_2_3PageContract(stepId: string) {
  return UNIT_2_3_PAGE_CONTRACTS[stepId] ?? UNIT_2_3_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_2_3InteractivePageType(pageType: UNIT_2_3PageType) {
  return UNIT_2_3_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_2_3AiPageType(pageType: UNIT_2_3PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_2_3StudentState(studentName: string): UNIT_2_3StudentCourseState {
  return {
    kind: 'unit23_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_2_3_PREMIUM_LESSON_CARD = {
  id: UNIT_2_3_ROUTE_SEGMENT,
  title: UNIT_2_3_COURSE_TITLE,
  description: UNIT_2_3_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_2_3_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_2_3_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-04': '/course-runtime/lessons/2-3/media/2-3-fig-01-first-order-isomorphism.webp',
  'step-06': '/course-runtime/lessons/2-3/media/2-3-fig-02-second-order-zeta.webp',
  'step-10': '/course-runtime/lessons/2-3/media/2-3-fig-03-fopdt-and-damping.webp',
};

export function getUNIT_2_3MediaSrc(stepId: string) {
  return UNIT_2_3_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_2_3StudentState(value: unknown): value is UNIT_2_3StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_3StudentCourseState>;
  return data.kind === 'unit23_student_state' && data.version === 1;
}

export function isUNIT_2_3TeacherSyncState(value: unknown): value is UNIT_2_3TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_3TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit23' && typeof data.activeStepId === 'string';
}

export const UNIT_2_3_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_2_3StudentCourseState,
  UNIT_2_3TeacherCourseSyncState,
  UNIT_2_3TeacherSyncInput
> = {
  lessonKey: UNIT_2_3_LESSON_KEY,
  studentItemId: UNIT_2_3_STUDENT_ITEM_ID,
  teacherItemId: UNIT_2_3_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_2_3_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_2_3_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_2_3StudentState,
  isStudentState: isUNIT_2_3StudentState,
  isTeacherSyncState: isUNIT_2_3TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit23',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_2_3TeacherSync(input: UNIT_2_3TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_2_3TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_2_3TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_2_3TeacherSession(input: UNIT_2_3TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_2_3_LESSON_STEPS,
  });
}
