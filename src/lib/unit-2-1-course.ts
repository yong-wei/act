import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_2_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export interface UNIT_2_1CoverageTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface UNIT_2_1StepCoverage {
  requiredFormulas?: string[];
  requiredTables?: UNIT_2_1CoverageTable[];
  requiredTableTitles?: string[];
  requiredConclusions?: string[];
}

export type UNIT_2_1PageType =
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'single_choice'
  | 'quiz_group'
  | 'parameter_slider'
  | 'short_response'
  | 'multi_check'
  | 'reflection_form'
  | 'drag_match'
  | 'rule_judge'
  | 'hotspot_labeling'
  | 'bucket_sort'
  | 'choice_check'
  | 'path_highlight';

export interface UNIT_2_1PageRegionContract {
  id: string;
  width: 'full' | '1/2';
  order: number;
}

export interface UNIT_2_1PageContract {
  layout: {
    template: string;
    regions: UNIT_2_1PageRegionContract[];
  };
  interactionKind: UNIT_2_1PageType | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  previewDemoPath: string;
}

export type Unit21WorkspaceKind =
  | 'object-chain'
  | 'initial-state'
  | 'typical-elements'
  | 'connection-rules'
  | 'signal-flow-terms'
  | 'mason-highlight'
  | 'pole-zero-lab'
  | 'none';

export interface UNIT_2_1StepDefinition {
  id: string;
  stage: UNIT_2_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_1PageType;
  coverage: UNIT_2_1StepCoverage;
  workspaceKind?: Unit21WorkspaceKind;
  aiContext?: StepAIContext;
}

export interface UNIT_2_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, unknown>;
  summary?: Record<string, unknown>;
}

export interface UNIT_2_1StudentCourseState {
  kind: 'unit21_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_2_1StepResponse>;
}

export interface UNIT_2_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit21';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt: number;
}

export interface UNIT_2_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_2_1TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_2_1TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_2_1_ROUTE_SEGMENT = 'unit-2-1-modeling-language';
export const UNIT_2_1_PRESET_KEY = 'unit-2-1-modeling-language-v1';
export const UNIT_2_1_RESOURCE_KEY = 'unit-2-1-modeling-language';
export const UNIT_2_1_LESSON_KEY = UNIT_2_1_PRESET_KEY;
export const UNIT_2_1_STUDENT_ITEM_ID = 'student:unit21:state';
export const UNIT_2_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_2_1_STUDENT_STATE_KEY = 'course';
export const UNIT_2_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_2_1_COURSE_TITLE = '2-1：LTI 模型等价基础、拉氏变换与传递函数';
export const UNIT_2_1_COURSE_SUBTITLE = 'LTI Equivalence & Transfer Functions';
export const UNIT_2_1_COURSE_DESCRIPTION =
  '建立 0⁻ 单边拉氏变换与左半开平面终值条件、零初始条件 LTI 卷积核等价基础、多域“力—电压”机理建模、右半平面不稳定零极点对消红线与 K/K* 零极点图。';

export const UNIT_2_1_STAGE_LABEL: Record<UNIT_2_1StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_2_1_STAGE_MAP: Record<UNIT_2_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

const STEP_SOURCE: ReadonlyArray<{
  id: string;
  stage: UNIT_2_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_2_1PageType;
  stageLayout: string;
  widgets: string[];
  workspaceKind?: Unit21WorkspaceKind;
}> = [
  {
    id: 'step-01',
    stage: 'B',
    title: '定量建模的双途径与三模型等价问题',
    hint: '从第一单元信号方框骨架走向可计算的微分方程、脉冲卷积与传递函数。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'object-chain',
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '本讲学习目标：变换语言、等价桥梁与对消红线',
    hint: '建立从 0⁻ 拉氏运算、多域类比建模到复平面零极点定性分析的完整底座。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'object-chain',
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '前测直觉诊断：线性叠加与小偏差工作点',
    hint: '调取第一单元先修认知独立作答，不考察本讲未学新术语。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '复域数学引擎：0⁻ 拉氏变换与初终值定理边界',
    hint: '把时域微积分改写为复频域代数方程，并严核终值定理的左半开平面红线。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '随堂快检 1：初值/终值定理边界判别',
    hint: '比较 sF_a(s) 与 sF_b(s) 的极点位置，判断哪一个真正允许套用终值定理。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '理论桩 1：卷积积分物理核与部分分式全解',
    hint: '理解为何 s 域乘法等价于时域加权叠加，并用留数反变换一次解出零输入与零状态响应。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '规范微分方程、小偏差线性化与跨物理域类比',
    hint: '建立“力—电压”统一机理骨架，告别死记多领域零散公式。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '随堂快检 2：减速齿轮惯量折算与线性化',
    hint: '把船用雷达负载惯量按动能等效原理正确折算到高速驱动电机轴。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '传递函数铁律与不稳定零极点对消红线',
    hint: '辨清外端口比值与内部特征模态的区别，揭穿“代数约掉右半极点”的致命假象。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '两种标准型增益换算与 s 平面零极点图机理',
    hint: '厘清尾一 K 与首一 K* 换算因子，看懂极点定模态与零点重塑留数、引发反向初动的机制。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '实时零极点动态实验台：零点偏移与极点阻尼对比',
    hint: '前两拍固定二阶极点拖动左半零点 z，第三拍降低阻尼比 ζ，对比零点与极点对响应形态的独立作用。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['view_count', 'sync_status'],
    workspaceKind: 'pole-zero-lab',
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：不稳定对消红线与双标准型换算',
    hint: '两道核心检验题精准核查传函对消隐患与 K/K* 及有限零点作用机理。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲知识总结、高阶微课回流与下讲预告',
    hint: '把拉氏运算、卷积核、物理建模与对消红线收束为统一对象语言，衔接入典型环节与结构图。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_2_1_INTERACTIVE_PAGE_TYPES = new Set<UNIT_2_1PageType>([
  'binary_choice',
  'single_choice',
  'quiz_group',
  'parameter_slider',
  'short_response',
  'multi_check',
  'reflection_form',
  'drag_match',
  'rule_judge',
  'hotspot_labeling',
  'bucket_sort',
  'choice_check',
  'path_highlight',
]);

export const UNIT_2_1_STEP_CONTENT_CONTRACTS: Record<string, UNIT_2_1StepCoverage> = {
  'step-04': {
    requiredFormulas: ['F(s)=\\int_{0^-}^\\infty f(t)e^{-st}\\,\\mathrm{d}t', 'f(\\infty)=\\lim_{s\\to 0}sF(s)'],
  },
  'step-06': {
    requiredConclusions: ['在零初始条件下，微分方程、单位脉冲响应核卷积与传递函数三者严格等价'],
  },
  'step-09': {
    requiredConclusions: ['严禁采用右半平面不稳定零极点对消来掩盖内部不稳定发散模态'],
  },
  'step-10': {
    requiredFormulas: ['K^*=K\\cdot\\frac{\\prod \\tau_j}{\\prod T_i}'],
  },
  'step-13': {
    requiredConclusions: ['0⁻拉氏引擎 -> 零初态卷积核等价 -> 力—电压物理建模 -> 禁对消与零极点作用'],
  },
};

export const UNIT_2_1_PAGE_CONTRACTS: Record<string, UNIT_2_1PageContract> = Object.fromEntries(
  STEP_SOURCE.map((step) => [
    step.id,
    {
      layout: {
        template: step.stageLayout,
        regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
      },
      interactionKind: UNIT_2_1_INTERACTIVE_PAGE_TYPES.has(step.pageType) ? step.pageType : 'none',
      teacherInsightWidgets: step.widgets,
      telemetrySummaryFields: UNIT_2_1_INTERACTIVE_PAGE_TYPES.has(step.pageType)
        ? ['selectedOption', 'resultState', 'timeOnStep']
        : ['viewed', 'timeOnStep'],
      previewDemoPath: `/interactive-learning/courses/${UNIT_2_1_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
    },
  ]),
);

export const UNIT_2_1_LESSON_STEPS: UNIT_2_1StepDefinition[] = STEP_SOURCE.map((step) => ({
  id: step.id,
  stage: step.stage,
  title: step.title,
  hint: step.hint,
  duration: step.duration,
  pageType: step.pageType,
  coverage: UNIT_2_1_STEP_CONTENT_CONTRACTS[step.id] ?? {},
  ...(step.workspaceKind ? { workspaceKind: step.workspaceKind } : {}),
}));

export function getUNIT_2_1Step(stepId: string) {
  return UNIT_2_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_2_1_LESSON_STEPS[0];
}

export function getUNIT_2_1PageContract(stepId: string) {
  return UNIT_2_1_PAGE_CONTRACTS[stepId] ?? UNIT_2_1_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_2_1InteractivePageType(pageType: UNIT_2_1PageType) {
  return UNIT_2_1_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function createEmptyUNIT_2_1StudentState(studentName: string): UNIT_2_1StudentCourseState {
  return {
    kind: 'unit21_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_2_1_PREMIUM_LESSON_CARD = {
  id: UNIT_2_1_ROUTE_SEGMENT,
  title: UNIT_2_1_COURSE_TITLE,
  description: UNIT_2_1_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_2_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_2_1_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-06': '/course-runtime/lessons/2-1/media/2-1-fig-01-convolution-intuition.webp',
  'step-07': '/course-runtime/lessons/2-1/media/2-1-fig-02-domain-analogy.webp',
  'step-09': '/course-runtime/lessons/2-1/media/2-1-fig-03-unstable-cancellation.webp',
  'step-10': '/course-runtime/lessons/2-1/media/2-1-fig-04-pole-zero-effects.webp',
};

export function getUNIT_2_1MediaSrc(stepId: string) {
  return UNIT_2_1_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_2_1StudentState(value: unknown): value is UNIT_2_1StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_1StudentCourseState>;
  return data.kind === 'unit21_student_state' && data.version === 1;
}

export function isUNIT_2_1TeacherSyncState(value: unknown): value is UNIT_2_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_2_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit21' && typeof data.activeStepId === 'string';
}

export const UNIT_2_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_2_1StudentCourseState,
  UNIT_2_1TeacherCourseSyncState,
  UNIT_2_1TeacherSyncInput
> = {
  lessonKey: UNIT_2_1_LESSON_KEY,
  studentItemId: UNIT_2_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_2_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_2_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_2_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_2_1StudentState,
  isStudentState: isUNIT_2_1StudentState,
  isTeacherSyncState: isUNIT_2_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit21',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_2_1TeacherSync(input: UNIT_2_1TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_2_1TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  teacherSyncState: UNIT_2_1TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
  };
}

export async function finalizeUNIT_2_1TeacherSession(input: UNIT_2_1TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_2_1_LESSON_STEPS,
  });
}
