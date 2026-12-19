import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_3_4StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_3_4TeacherControlMode =
  | 'not_applicable'
  | 'separate_toggle'
  | 'teacher_toggle'
  | 'page_load_open'
  | 'teacher_only'
  | 'always_on';

export type UNIT_3_4PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'sequence_sort'
  | 'hotspot_labeling'
  | 'activity_cards'
  | 'worked_example_workspace'
  | 'parameter_slider'
  | 'single_choice'
  | 'triple_match'
  | 'binary_choice';

export interface UNIT_3_4PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_3_4PageContract {
  layout: {
    template: string;
    regions: UNIT_3_4PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_3_4PageType, 'display' | 'summary'> | 'none';
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  teacherControls: {
    releaseActivity: UNIT_3_4TeacherControlMode;
    openBrowse: UNIT_3_4TeacherControlMode;
    teacherStepReveal: UNIT_3_4TeacherControlMode;
    revealReferenceAnswer: UNIT_3_4TeacherControlMode;
    instructorDemoTools: string[];
  };
  aiDeliveryMode: 'hidden_page_context';
  previewDemoPath: string;
}

export interface UNIT_3_4StepDefinition {
  id: string;
  stage: UNIT_3_4StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_3_4PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_3_4StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_3_4StudentCourseState {
  kind: 'unit34_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_3_4StepResponse>;
}

export interface UNIT_3_4TeacherCourseSyncState {
  kind: 'teacher_sync_unit34';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_3_4TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_3_4TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_3_4TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_3_4_ROUTE_SEGMENT = 'unit-3-4-root-locus-reading-validation';
export const UNIT_3_4_PRESET_KEY = 'unit-3-4-root-locus-reading-validation-v1';
export const UNIT_3_4_RESOURCE_KEY = 'unit-3-4-root-locus-reading-validation';
export const UNIT_3_4_LESSON_KEY = UNIT_3_4_PRESET_KEY;
export const UNIT_3_4_STUDENT_ITEM_ID = 'student:unit34:state';
export const UNIT_3_4_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_3_4_STUDENT_STATE_KEY = 'course';
export const UNIT_3_4_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_3_4_COURSE_TITLE = '3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界';
export const UNIT_3_4_COURSE_SUBTITLE = 'Root Locus Pole-Zero Shaping & Equal-Damping';
export const UNIT_3_4_COURSE_DESCRIPTION =
  '围绕闭环根灵敏度与重根脆弱性、附加零极点拉推规律、误差 PD 与测速负反馈分化、Car Lab 镇定机理、等阻尼定参、条件稳定及近原点偶极子与海洋阻尼实战，构建完整的根轨迹工程整形决策链。';

export const UNIT_3_4_STAGE_LABEL: Record<UNIT_3_4StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_3_4_STAGE_MAP: Record<UNIT_3_4StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_3_4_INTERACTIVE_PAGE_TYPES = new Set<UNIT_3_4PageType>([
  'quiz_group',
  'sequence_sort',
  'hotspot_labeling',
  'activity_cards',
  'worked_example_workspace',
  'parameter_slider',
  'single_choice',
  'triple_match',
  'binary_choice',
]);

interface Unit34InternalStepConfig extends UNIT_3_4StepDefinition {
  stageLayout: string;
  widgets: string[];
}

const UNIT_3_4_INTERNAL_STEPS: readonly Unit34InternalStepConfig[] = [
  {
    id: 'step-01',
    stage: 'B',
    title: '场景导入：同极点为何分化出不同波形与右半极点镇定之问',
    hint: '建立“敏感度预警—轨迹整形—拓扑对照—边界定参”的整体思考脉络。',
    duration: '5 分钟',
    pageType: 'display',
    stageLayout: 'hero-media-bridge',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-02',
    stage: 'O',
    title: '课程目标与 3-4 / 3-5 / 3-8–3-9 衔接边界',
    hint: '明确本讲四项核心目标与 3-5 / 3-8 / 3-9 课程衔接边界。',
    duration: '4 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-03',
    stage: 'P1',
    title: '先修基线唤醒（P1 前测）',
    hint: '匿名作答两道先修热身题，激活根轨迹渐近线计算与闭环零点特性认知。',
    duration: '5 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution'],
  },
  {
    id: 'step-04',
    stage: 'P2',
    title: '闭环特征根灵敏度与重根分离点分数幂脆弱性',
    hint: '掌握单重根灵敏度定义、重根分数幂分裂定律及远离分离点选点原则。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'formula-assembly-theater',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-05',
    stage: 'P2',
    title: '附加开环零点左拉与极点右推规律及物理极限',
    hint: '结合图 3-4-1(b) 掌握附加零极点拉推规律与两项工程适用前提。',
    duration: '9 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-06',
    stage: 'P2',
    title: '随堂快检 1：特征根灵敏度与零极点整形边界',
    hint: '独立求解二重分离点微扰位移并判断轨迹整形物理边界后提交。',
    duration: '5 分钟',
    pageType: 'single_choice',
    stageLayout: 'live-poll-arena',
    widgets: ['option_distribution', 'reveal_correction_rate'],
  },
  {
    id: 'step-07',
    stage: 'P2',
    title: '深度对照：误差 PD vs 测速局部负反馈 & Car Lab 内环镇定',
    hint: '对比掌握 PD 与测速负反馈结构差异及负反馈镇定不稳定对象的物理实质。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'dual-compare-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-08',
    stage: 'P2',
    title: '开环零点与增益联动实时实验台：左拉轨迹与阶跃权衡',
    hint: '联动调节开环零点 z 与增益 K，观察轨迹左拉弯折与阶跃超调/整定时间权衡。',
    duration: '8 分钟',
    pageType: 'parameter_slider',
    stageLayout: 'compute-lab-stage',
    widgets: ['param_heatmap', 'sync_status'],
  },
  {
    id: 'step-09',
    stage: 'P2',
    title: '等阻尼射线定参与多次穿虚轴条件稳定风险',
    hint: '掌握等阻尼线交点定参步骤，识别条件稳定开区间与限幅降增益失稳风险。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-10',
    stage: 'P2',
    title: '近原点偶极子慢尾机理与船舶/稳定平台阻尼实战',
    hint: '识别近原点偶极子慢尾特征，掌握船舶/平台加超前零点的定量增稳方法。',
    duration: '6 分钟',
    pageType: 'display',
    stageLayout: 'split-visual-explain',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-11',
    stage: 'P2',
    title: '软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本',
    hint: '逐拍理解 10 行双兼容脚本逻辑并在本地复现三类核心核验。',
    duration: '8 分钟',
    pageType: 'display',
    stageLayout: 'code-walkthrough-stage',
    widgets: ['view_count', 'sync_status'],
  },
  {
    id: 'step-12',
    stage: 'P3',
    title: '后测综合验收：拓扑差异、等阻尼定参与双侧工程边界',
    hint: '依次独立完成 3 道后测验收题并等待教师揭晓讲评。',
    duration: '11 分钟',
    pageType: 'quiz_group',
    stageLayout: 'live-poll-arena',
    widgets: ['question_distribution', 'top_error_question'],
  },
  {
    id: 'step-13',
    stage: 'S',
    title: '本讲总结与 3-5 抗扰权衡 / 3-8–3-9 实战衔接预告',
    hint: '整合掌握灵敏度、零极点整形、等阻尼定参与双侧边界，衔接 3-5 与 3-8/3-9。',
    duration: '5 分钟',
    pageType: 'summary',
    stageLayout: 'summary-infograph-hub',
    widgets: ['session_finalize_ready'],
  },
];

export const UNIT_3_4_LESSON_STEPS: UNIT_3_4StepDefinition[] = UNIT_3_4_INTERNAL_STEPS.map(
  ({ stageLayout: _stageLayout, widgets: _widgets, ...step }) => step,
);

export const UNIT_3_4_PAGE_CONTRACTS: Record<string, UNIT_3_4PageContract> = Object.fromEntries(
  UNIT_3_4_INTERNAL_STEPS.map((step) => {
    const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
    return [
      step.id,
      {
        layout: {
          template: step.stageLayout,
          regions: [{ id: 'stage', width: 'full' as const, order: 1 }],
        },
        interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
        teacherInsightWidgets: [...step.widgets],
        telemetrySummaryFields: isQuiz
          ? ['selectedOption', 'resultState', 'timeOnStep']
          : step.id === 'step-08'
            ? ['gain', 'z', 'timeOnStep']
            : ['viewed', 'timeOnStep'],
        teacherControls: {
          releaseActivity: isQuiz ? 'teacher_toggle' : 'not_applicable',
          openBrowse: isQuiz ? 'teacher_only' : 'page_load_open',
          teacherStepReveal: isQuiz ? 'not_applicable' : 'teacher_only',
          revealReferenceAnswer: isQuiz ? 'teacher_toggle' : 'not_applicable',
          instructorDemoTools: [],
        },
        aiDeliveryMode: 'hidden_page_context',
        previewDemoPath: `/interactive-learning/courses/${UNIT_3_4_ROUTE_SEGMENT}/student/demo?step=${step.id}`,
      },
    ];
  }),
);

export function getUNIT_3_4Step(stepId: string) {
  return UNIT_3_4_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_3_4_LESSON_STEPS[0];
}

export function getUNIT_3_4PageContract(stepId: string) {
  return UNIT_3_4_PAGE_CONTRACTS[stepId] ?? UNIT_3_4_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_3_4InteractivePageType(pageType: UNIT_3_4PageType) {
  return UNIT_3_4_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_3_4AiPageType(_pageType: UNIT_3_4PageType) {
  return false;
}

export function createEmptyUNIT_3_4StudentState(studentName: string): UNIT_3_4StudentCourseState {
  return {
    kind: 'unit34_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_3_4_PREMIUM_LESSON_CARD = {
  id: UNIT_3_4_ROUTE_SEGMENT,
  title: UNIT_3_4_COURSE_TITLE,
  description: UNIT_3_4_COURSE_DESCRIPTION,
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_3_4_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_3_4_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/3-4/media/3-4-fig-01-pd-tach-carl-sensitivity.webp',
  'step-07': '/course-runtime/lessons/3-4/media/3-4-fig-01-pd-tach-carl-sensitivity.webp',
  'step-09': '/course-runtime/lessons/3-4/media/3-4-fig-02-conditional-dipole-marine.webp',
  'step-10': '/course-runtime/lessons/3-4/media/3-4-fig-02-conditional-dipole-marine.webp',
};

export function getUNIT_3_4MediaSrc(stepId: string) {
  return UNIT_3_4_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_3_4StudentState(value: unknown): value is UNIT_3_4StudentCourseState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_4StudentCourseState>;
  return data.kind === 'unit34_student_state' && data.version === 1;
}

export function isUNIT_3_4TeacherSyncState(value: unknown): value is UNIT_3_4TeacherCourseSyncState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<UNIT_3_4TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit34' && typeof data.activeStepId === 'string';
}

export const UNIT_3_4_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_3_4StudentCourseState,
  UNIT_3_4TeacherCourseSyncState,
  UNIT_3_4TeacherSyncInput
> = {
  lessonKey: UNIT_3_4_LESSON_KEY,
  studentItemId: UNIT_3_4_STUDENT_ITEM_ID,
  teacherItemId: UNIT_3_4_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_3_4_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_3_4_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_3_4StudentState,
  isStudentState: isUNIT_3_4StudentState,
  isTeacherSyncState: isUNIT_3_4TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit34',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_3_4TeacherSync(input: UNIT_3_4TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_3_4TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_3_4TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_3_4TeacherSession(input: UNIT_3_4TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_3_4_LESSON_STEPS,
  });
}
