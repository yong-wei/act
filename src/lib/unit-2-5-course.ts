import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_2_5StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_2_5PageType =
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

export interface UNIT_2_5PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_2_5PageContract {
  layout: {
    template: string;
    regions: UNIT_2_5PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_2_5PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit25WorkspaceKind = 'bode-margin-slider' | 'none';

export interface UNIT_2_5StepDefinition {
  id: string;
  stage: UNIT_2_5StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_5PageType;
  workspaceKind?: Unit25WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_2_5StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_2_5StudentCourseState {
  kind: 'unit25_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_2_5StepResponse>;
}

export interface UNIT_2_5TeacherCourseSyncState {
  kind: 'teacher_sync_unit25';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_2_5TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_2_5TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_2_5TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_2_5_ROUTE_SEGMENT = 'unit-2-5-bode-identification-and-margin';
export const UNIT_2_5_PRESET_KEY = 'unit-2-5-bode-identification-and-margin-v1';
export const UNIT_2_5_RESOURCE_KEY = 'unit-2-5-bode-identification-and-margin';
export const UNIT_2_5_LESSON_KEY = UNIT_2_5_PRESET_KEY;
export const UNIT_2_5_STUDENT_ITEM_ID = 'student:unit25:state';
export const UNIT_2_5_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_2_5_STUDENT_STATE_KEY = 'course';
export const UNIT_2_5_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_2_5_COURSE_TITLE = '2-5：典型环节 Bode 骨架、反识别与基础裕度识读';
export const UNIT_2_5_COURSE_SUBTITLE = 'Bode Skeleton, Non-Minimum Phase Identification & Margin Entry';
export const UNIT_2_5_COURSE_DESCRIPTION =
  '从极坐标跨数量级困境走向对数分贝坐标系：掌握六类典型环节骨架与 0dB/0° 镜像律、五步渐近线叠加、同幅频非最小相位辨析与四步实测反识别，严守考核 2 与课外 2h 实测边界。';

export const UNIT_2_5_STAGE_LABEL: Record<UNIT_2_5StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_2_5_STAGE_MAP: Record<UNIT_2_5StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

const STEP_SOURCE: ReadonlyArray<{
  id: string;
  stage: UNIT_2_5StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_5PageType;
  stageLayout: string;
  widgets: string[];
}> = [
  {
    id: 'step-01',
    stage: 'B',
    title: '场景导入：用对数分贝坐标破局多环节极坐标困境',
    hint: '看清多环节极坐标跨越数量级与连乘困难，引入 lgω 与 20lg|G| 化乘为加主线。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '课程目标与第二单元收束能力边界',
    hint: '梳理四项 Bode 能力目标，清晰界定 2-5 基础读图与 3-6 完整 Nyquist 判稳分工。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '先修基线唤醒（P1 前测）',
    hint: '回顾 2-4 正弦输入响应成立条件、频域特性对称关系及常用分贝标尺换算。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: 'Bode 分贝坐标、Nichols 等轮廓与二阶谐振推导',
    hint: '三行公式贯通对数相加、Nichols 闭环等 M/N 读取带宽以及 0<ζ<√2/2 谐振条件。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '六类典型环节 Bode 骨架与互倒环节镜像律',
    hint: '对照图 2-5-1 熟记一阶 -3.01/-0.97/-0.043 dB、互倒对称及纯延迟 0dB 线性滞后。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：一阶误差、互倒镜像与二阶谐振峰判断',
    hint: '独立核对一阶误差刻度、倒数对称特征及二阶出现正频率谐振峰的阻尼条件。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '开环渐近线五步叠加画法与扫频 margin 入口',
    hint: '严守尾一标准型提取 (K, ν)、低频延长线锚点、逐段跳变与 margin 读图入口。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: 'Bode 交互实验台：调参 (K, T) 与穿越裕度实测联动',
    hint: '调节 G(s)=K/[s(Ts+1)(0.25s+1)] 的参数 (K, T)，实证幅频平移、转折偏移与 γ/Kg 联动。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['param_heatmap', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '深度辨析：最小相位分裂与 Bode 幅相积分定理边界',
    hint: '对照同幅频反例破解唯幅频直觉，明确中频 -20 dB/dec 准则的工程边界。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '实测 Bode 四步反识别与 Nichols 等轮廓读图',
    hint: '由低频延长线求 (ν, K)、扣其余贡献反算 ζ 并用相频交叉校验模型。',
    duration: '6 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '工具箱互验、考核 2 与课外 2h 实测边界',
    hint: '运行 MATLAB/Octave 兼容脚本核验裕度与带宽，明确无软件手写考核与 2h 实践规范。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：渐近线作图、最小相位与反识别',
    hint: '三道后测检验尾一标准型作图、额外持续滞后诊断及实测折线反推传递函数能力。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结、第二单元收束与 3-1 劳斯判据预告',
    hint: '收束第二单元频域定量工具箱，备战考核 2 并衔接第三单元 3-1 劳斯稳定判据。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_2_5_LESSON_STEPS: UNIT_2_5StepDefinition[] = STEP_SOURCE.map((item) => ({
  id: item.id,
  stage: item.stage,
  title: item.title,
  hint: item.hint,
  duration: item.duration,
  pageType: item.pageType,
  workspaceKind: item.pageType === 'parameter_slider' ? 'bode-margin-slider' : 'none',
}));

export const UNIT_2_5_INTERACTIVE_PAGE_TYPES = new Set<UNIT_2_5PageType>([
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

export const UNIT_2_5_PAGE_CONTRACTS: Record<string, UNIT_2_5PageContract> = Object.fromEntries(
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
          : step.id === 'step-08'
            ? ['gain', 'T', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
      previewDemoPath: `/interactive-learning/courses/${UNIT_2_5_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export function getUNIT_2_5Step(stepId: string) {
  return UNIT_2_5_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_2_5_LESSON_STEPS[0];
}

export function getUNIT_2_5PageContract(stepId: string) {
  return UNIT_2_5_PAGE_CONTRACTS[stepId] ?? UNIT_2_5_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_2_5InteractivePageType(pageType: UNIT_2_5PageType) {
  return UNIT_2_5_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_2_5AiPageType(pageType: UNIT_2_5PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_2_5StudentState(studentName: string): UNIT_2_5StudentCourseState {
  return {
    kind: 'unit25_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_2_5_PREMIUM_LESSON_CARD = {
  id: UNIT_2_5_ROUTE_SEGMENT,
  title: UNIT_2_5_COURSE_TITLE,
  description: UNIT_2_5_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_2_5_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_2_5_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/2-5/media/2-5-fig-01-typical-bode-mirror.webp',
  'step-07': '/course-runtime/lessons/2-5/media/2-5-fig-02-bode-asymptote-minphase.webp',
  'step-09': '/course-runtime/lessons/2-5/media/2-5-fig-02-bode-asymptote-minphase.webp',
  'step-10': '/course-runtime/lessons/2-5/media/2-5-fig-03-bode-id-nichols.webp',
};

export function getUNIT_2_5MediaSrc(stepId: string) {
  return UNIT_2_5_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_2_5StudentState(value: unknown): value is UNIT_2_5StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_5StudentCourseState>;
  return data.kind === 'unit25_student_state' && data.version === 1;
}

export function isUNIT_2_5TeacherSyncState(value: unknown): value is UNIT_2_5TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_5TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit25' && typeof data.activeStepId === 'string';
}

export const UNIT_2_5_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_2_5StudentCourseState,
  UNIT_2_5TeacherCourseSyncState,
  UNIT_2_5TeacherSyncInput
> = {
  lessonKey: UNIT_2_5_LESSON_KEY,
  studentItemId: UNIT_2_5_STUDENT_ITEM_ID,
  teacherItemId: UNIT_2_5_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_2_5_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_2_5_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_2_5StudentState,
  isStudentState: isUNIT_2_5StudentState,
  isTeacherSyncState: isUNIT_2_5TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit25',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_2_5TeacherSync(input: UNIT_2_5TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_2_5TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_2_5TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_2_5TeacherSession(input: UNIT_2_5TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_2_5_LESSON_STEPS,
  });
}
