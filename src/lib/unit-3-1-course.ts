import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_1PageType =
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
  | 'activity_cards'
  | 'workspace_builder'
  | 'worked_example_workspace'
  | 'curve_compare_panel'
  | 'ai_compare_workspace';

export interface UNIT_3_1PageRegionContract {
  id: string;
  width: 'full' | 'half' | '1/2';
  order: number;
}

export interface UNIT_3_1PageContract {
  layout: {
    template: string;
    regions: UNIT_3_1PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_1PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit31WorkspaceKind =
  | 'pole-family'
  | 'worked-example-reveal'
  | 'curve-compare'
  | 'routh-param-t-lead'
  | 'none';

export interface UNIT_3_1StepDefinition {
  id: string;
  stage: UNIT_3_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_1PageType;
  workspaceKind?: Unit31WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_3_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_1StudentCourseState {
  kind: 'unit31_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_1StepResponse>;
}

export interface UNIT_3_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit31';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_3_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_1TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_1TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_1_ROUTE_SEGMENT = 'unit-3-1-pure-pole-stability-and-dynamics';
export const UNIT_3_1_PRESET_KEY = 'unit-3-1-pure-pole-stability-and-dynamics-v1';
export const UNIT_3_1_RESOURCE_KEY = 'unit-3-1-pure-pole-stability-and-dynamics';
export const UNIT_3_1_LESSON_KEY = UNIT_3_1_PRESET_KEY;
export const UNIT_3_1_STUDENT_ITEM_ID = 'student:unit31:state';
export const UNIT_3_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_1_STUDENT_STATE_KEY = 'course';
export const UNIT_3_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_1_COURSE_TITLE = '3-1：有限阶劳斯—赫尔维茨稳定判据与参数稳定域';
export const UNIT_3_1_COURSE_SUBTITLE = 'Routh-Hurwitz & Stability Domain';
export const UNIT_3_1_COURSE_DESCRIPTION =
  '围绕 LTI 稳定充要条件与系数同号筛查、有限阶劳斯表正数约简与两类特殊行（首列独零 ε→0⁺ 与全零行辅助方程 A(s)=0）、双参数 (K, T) 分段稳定域及虚轴左移 s=z-σ 相对稳定储备开展教学，并明确含纯延迟环节的有限阶边界。';

export const UNIT_3_1_STAGE_LABEL: Record<UNIT_3_1StageCode, string> = {
  B: 'B 导入',
  O: 'O 目标',
  P1: 'P1 前测',
  P2: 'P2 参与式学习',
  P3: 'P3 后测',
  S: 'S 总结',
};

export const UNIT_3_1_STAGE_MAP: Record<UNIT_3_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

interface StepSourceRow {
  id: string;
  stage: UNIT_3_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_1PageType;
  stageLayout: string;
  widgets: string[];
}

const STEP_SOURCE: StepSourceRow[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '场景导入：高阶方程求根困局与有限阶代数判稳',
    hint: '把握有限阶劳斯判稳解决高阶含参系统稳定性与可行域划定的工程动机。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '课程目标与 3-1 / 3-6 / 3-7 衔接边界',
    hint: '明确有限阶劳斯判稳学习阶梯及与 3-6 / 3-7 的分工。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '先修基线唤醒（P1 前测）',
    hint: '匿名作答两道先修热身题，唤醒部分分式模态与多项式系数概念。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: 'LTI 稳定充要条件、三阶口诀与劳斯递推式',
    hint: '跟随三拍推演建立充要条件、系数同号与劳斯递推同构关系。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '劳斯表建表法则、正数约简与纯延迟有限阶禁区',
    hint: '结合图 3-1-1(b) 掌握劳斯建表规则并立牢有限阶与纯延迟合法性分界。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：识别有限阶前提与系数必要条件',
    hint: '独立判断后提交选项，等待教师揭晓讲评。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '深度对比：首列独零 (ε→0⁺) 与全零行辅助方程 A(s)=0',
    hint: '清晰分辨 ε→0⁺ 代换与偶次辅助方程 A(s)=0 的适用场景及对称实根陷阱。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '劳斯参数交互实验台：双参数 (K, T) 相变实证',
    hint: '调节 K 与 T 验证 T≤2 与 T>2 两区间下极点穿越虚轴及临界等幅振荡规律。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['param_heatmap', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '双参数 (K, T) 分段稳定域推导与临界边界剖析',
    hint: '掌握按参数乘子正负分类求解多参数稳定域的方法并能写出临界辅助方程。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '虚轴左移变换 s=z-σ 检验相对稳定度储备',
    hint: '结合图 3-1-2 辨清移轴检验物理实质及严式边界条件。',
    duration: '6 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '工具箱互验：临界根、移轴实部与 Padé 陷阱验证',
    hint: '逐拍运行并读懂 11 行无工具箱依赖的数值互校脚本。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：特殊行、参数边界与虚轴左移',
    hint: '依次完成 3 题后测并等待教师揭晓讲评。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结与 3-2 极点轨迹 / 3-7 实操预告',
    hint: '整合有限阶代数判稳全部工具，预习下一讲闭环极点迁移轨迹。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_3_1_LESSON_STEPS: UNIT_3_1StepDefinition[] = STEP_SOURCE.map((item) => ({
  id: item.id,
  stage: item.stage,
  title: item.title,
  hint: item.hint,
  duration: item.duration,
  pageType: item.pageType,
  workspaceKind: item.pageType === 'parameter_slider' ? 'routh-param-t-lead' : 'none',
}));

export const UNIT_3_1_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_1PageType>([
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
  'activity_cards',
  'workspace_builder',
  'worked_example_workspace',
  'curve_compare_panel',
  'ai_compare_workspace',
]);

export const UNIT_3_1_PAGE_CONTRACTS: Record<string, UNIT_3_1PageContract> = Object.fromEntries(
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
      previewDemoPath: `/interactive-learning/courses/${UNIT_3_1_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export function getUNIT_3_1Step(stepId: string) {
  return UNIT_3_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_1_LESSON_STEPS[0];
}

export function getUNIT_3_1PageContract(stepId: string) {
  return UNIT_3_1_PAGE_CONTRACTS[stepId] ?? UNIT_3_1_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_1InteractivePageType(pageType: UNIT_3_1PageType) {
  return UNIT_3_1_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_1AiPageType(pageType: UNIT_3_1PageType) {
  return pageType === 'ai_compare_workspace';
}

export function createEmptyUNIT_3_1StudentState(studentName: string): UNIT_3_1StudentCourseState {
  return {
    kind: 'unit31_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_1_PREMIUM_LESSON_CARD = {
  id: UNIT_3_1_ROUTE_SEGMENT,
  title: UNIT_3_1_COURSE_TITLE,
  description: UNIT_3_1_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_1_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-1/media/3-1-fig-01-routh-region-and-boundary.webp',
  'step-07': '/course-runtime/lessons/3-1/media/3-1-fig-01-routh-region-and-boundary.webp',
  'step-09': '/course-runtime/lessons/3-1/media/3-1-fig-01-routh-region-and-boundary.webp',
  'step-10': '/course-runtime/lessons/3-1/media/3-1-fig-02-shifted-axis-relative-stability.webp',
};

export function getUNIT_3_1MediaSrc(stepId: string) {
  return UNIT_3_1_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_1StudentState(value: unknown): value is UNIT_3_1StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_1StudentCourseState>;
  return data.kind === 'unit31_student_state' && data.version === 1;
}

export function isUNIT_3_1TeacherSyncState(value: unknown): value is UNIT_3_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit31' && typeof data.activeStepId === 'string';
}

export const UNIT_3_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_1StudentCourseState,
  UNIT_3_1TeacherCourseSyncState,
  UNIT_3_1TeacherSyncInput
> = {
  lessonKey: UNIT_3_1_LESSON_KEY,
  studentItemId: UNIT_3_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_1StudentState,
  isStudentState: isUNIT_3_1StudentState,
  isTeacherSyncState: isUNIT_3_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit31',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_1TeacherSync(input: UNIT_3_1TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_1TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_3_1TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_3_1TeacherSession(input: UNIT_3_1TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_1_LESSON_STEPS,
  });
}
