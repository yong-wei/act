import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';
import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_9StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_9TeacherControlMode = 'not_applicable' | 'page_load_open' | 'teacher_toggle' | 'teacher_only';
export type UNIT_4_9PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'activity_card_set'
  | 'teacher_reveal_only'
  | 'single_choice'
  | 'parameter_slider';

export interface UNIT_4_9PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_9PageContract {
  layout: { template: string; regions: UNIT_4_9PageRegionContract[] };
  interactionKind: 'none' | 'quiz_group' | 'activity_card_set' | 'teacher_reveal_only' | 'single_choice' | 'parameter_slider';
  teacherControls: {
    releaseActivity: UNIT_4_9TeacherControlMode;
    openBrowse: UNIT_4_9TeacherControlMode;
    teacherStepReveal: UNIT_4_9TeacherControlMode;
    revealReferenceAnswer: UNIT_4_9TeacherControlMode;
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

export interface UNIT_4_9StepDefinition {
  id: string;
  stage: UNIT_4_9StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_9PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_9StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_9StudentCourseState {
  kind: 'unit49_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_9StepResponse>;
}

export interface UNIT_4_9TeacherCourseSyncState {
  kind: 'teacher_sync_unit49';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_9TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_4_9_ROUTE_SEGMENT = 'unit-4-9-multiobjective-optimization-and-safety';
export const UNIT_4_9_PRESET_KEY = 'unit-4-9-multiobjective-optimization-and-safety-v1';
export const UNIT_4_9_RESOURCE_KEY = UNIT_4_9_ROUTE_SEGMENT;
export const UNIT_4_9_LESSON_KEY = UNIT_4_9_PRESET_KEY;
export const UNIT_4_9_STUDENT_ITEM_ID = 'student:unit49:state';
export const UNIT_4_9_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_9_STUDENT_STATE_KEY = 'course';
export const UNIT_4_9_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_9_COURSE_TITLE = '4-9：一体化实践：约束多目标寻优、AI 交叉验证与工程安全裁决（考核 6）';
export const UNIT_4_9_COURSE_SUBTITLE = 'Constrained Multi-Objective Optimization & Safety Sign-off';
export const UNIT_4_9_COURSE_DESCRIPTION =
  '围绕大型邮轮与驱逐舰设计闭环，在固定超前结构下建立五项工程硬约束与解析初始变化率双口径验收，完成 Pareto 前沿权衡、AI 三步反例排雷与考核 6 安全裁决签署。';

export const UNIT_4_9_STAGE_LABEL: Record<UNIT_4_9StageCode, string> = {
  B: 'B · 导入', O: 'O · 目标', P1: '前测', P2: 'P2 · 参与式学习', P3: 'P3 · 后测', S: 'S · 总结',
};

export const UNIT_4_9_STAGE_MAP: Record<UNIT_4_9StageCode, BopppsStage> = {
  B: 'BRIDGE_IN', O: 'OBJECTIVE', P1: 'PRE_ASSESSMENT', P2: 'PARTICIPATORY', P3: 'POST_ASSESSMENT', S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_9_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

export const UNIT_4_9_LESSON_STEPS: readonly UNIT_4_9StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '第四单元终局收官与考核 6 导入', hint: '六步全动作链闭环：约束寻优 → 反例排雷 → 安全裁决签署', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四步完成约束定义、前沿权衡、反例排雷与安全签署', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：多目标寻优与灵敏度自检（3 题）', hint: '匿名作答，核查非支配解含义、光滑参考目的与灵敏度峰值概念', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '固定结构锚点、解析初始舵速与五项硬约束装配', hint: '锁定 Tz=4.0s 超前结构，建立双口径变化率验收与五道安全红线', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-9-1 揭晓：可行域、88 组 Pareto 前沿与漂移舵速', hint: '从 703 组候选中筛出 576 组可行解与 88 组严格非支配前沿', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：离散差分与解析初值边界判定', hint: '匿名评估当离散差分峰值略低于限幅、而解析初值超限时该如何裁决', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '表 4-9-1 双栏对账：Pareto 前沿解 vs 越界淘汰解', hint: '比较 S1/S2/S3 权衡取舍与 (2.20, 0.45) 越界淘汰定量证据', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: 'S2 标称回路增益扫频实验（4 拍）', hint: '在 L(s)=0.48k/[s(0.8s+1)] 上实测增益倍数突破 γ≥48° 硬约束', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-9-2 揭晓：AI 候选“三步反例排雷”', hint: '拦截高频噪放爆表的反例 A 与联合摄动穿透禁忌圆的反例 B', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '表 4-9-2 考核 6 安全裁决签署单对照', hint: '双栏固化 CO3 采纳方案与 CO4 反例驳回证据及线性理论边界', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 代表方案与 AI 反例复算工作坊', hint: '实际运行 10 行脚本复核 S1/S2/S3、越界解与 AI 反例 A 指标', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：硬约束寻优与反例排雷复盘（3 题）', hint: '匿名作答，独立检验前沿取舍、高频灵敏度与联合摄动判断', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '第四单元收官与 5-1 非线性边界衔接', hint: '完成线性约束寻优与安全裁决闭环，迈向饱和、死区与齿隙边界', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_4_9_AI_PAGE_GOALS: Record<string, string> = {
  'step-01': '交代第四单元六步动作链与考核 6 双维评分结构；闭票前不透露代表方案或反例结果。',
  'step-02': '明确四阶段收官路线与四项学习目标；闭票前保持中性表述。',
  'step-03': '自检非支配解含义、光滑参考目的与灵敏度峰值概念；闭票前严防剧透。',
  'step-04': '逐拍装配固定结构网格、解析初始变化率与五项工程硬约束；不提前泄露快投反例。',
  'step-05': '精读图 4-9-1 辨析硬约束主导边界、非支配前沿与吃水漂移舵速。',
  'step-06': '引导评估离散差分与解析初值边界判定原则；闭票前严防剧透。',
  'step-07': '对照表 4-9-1 权衡 S1/S2/S3 取舍与越界淘汰证据。',
  'step-08': '引导在 S2 标称对消回路上实测增益倍乘突破 48° 裕度红线。',
  'step-09': '精读图 4-9-2 逐项执行 AI 反例 A/B 三步排雷复核。',
  'step-10': '固化考核 6 安全裁决签署单与线性适用边界声明。',
  'step-11': '讲解 10 行 Octave 脚本实跑与终端对账。',
  'step-12': '引导独立完成三道中性复盘单选题；闭票前严防剧透。',
  'step-13': '收束第四单元考核 6 闭环并衔接第五单元 5-1 非线性边界。',
};

const UNIT_4_9_LAYOUT_MAP: Record<string, string> = {
  'step-01': 'hero-media-bridge', 'step-02': 'split-visual-explain', 'step-03': 'live-poll-arena',
  'step-04': 'formula-assembly-theater', 'step-05': 'split-visual-explain', 'step-06': 'live-poll-arena',
  'step-07': 'dual-compare-stage', 'step-08': 'compute-lab-stage', 'step-09': 'split-visual-explain',
  'step-10': 'dual-compare-stage', 'step-11': 'code-walkthrough-stage', 'step-12': 'live-poll-arena',
  'step-13': 'summary-infograph-hub',
};

const UNIT_4_9_WIDGETS_MAP: Record<string, string[]> = {
  'step-03': ['accuracy_bar', 'option_distribution', 'sync_status'],
  'step-06': ['option_distribution', 'sync_status'],
  'step-08': ['param_heatmap', 'sync_status'],
  'step-12': ['accuracy_bar', 'option_distribution', 'sync_status'],
};

const UNIT_4_9_TELEMETRY_MAP: Record<string, string[]> = {
  'step-03': ['answerDistribution', 'accuracy', 'timeOnStep'],
  'step-06': ['optionDistribution', 'accuracy', 'timeOnStep'],
  'step-08': ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
  'step-12': ['answerDistribution', 'accuracy', 'timeOnStep'],
};

const UNIT_4_9_MISCONCEPTION_MAP: Record<string, string[]> = {
  'step-03': ['misread_pareto', 'why_smooth_ref', 'ms_nyquist_distance'],
  'step-06': ['trust_coarse_diff_only'],
  'step-12': ['pick_boundary_edge_blindly', 'ignore_cs_hf', 'skip_joint_perturbation'],
};

function normalizeUNIT_4_9InteractionKind(kind: string): UNIT_4_9PageContract['interactionKind'] {
  if (kind === 'quiz_group' || kind === 'activity_card_set' || kind === 'teacher_reveal_only' || kind === 'single_choice' || kind === 'parameter_slider') {
    return kind;
  }
  return 'none';
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_9PageContract {
  return {
    layout: step.layout,
    interactionKind: normalizeUNIT_4_9InteractionKind(step.interactionSpec.interactionKind),
    teacherControls: {
      releaseActivity: step.teacherControls.releaseActivity as UNIT_4_9TeacherControlMode,
      openBrowse: step.teacherControls.openBrowse as UNIT_4_9TeacherControlMode,
      teacherStepReveal: step.teacherControls.teacherStepReveal as UNIT_4_9TeacherControlMode,
      revealReferenceAnswer: step.teacherControls.revealReferenceAnswer as UNIT_4_9TeacherControlMode,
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

function fallbackManifestStep(step: UNIT_4_9StepDefinition): InteractiveRuntimeStepManifest {
  return {
    id: step.id, title: step.title,
    layout: { template: UNIT_4_9_LAYOUT_MAP[step.id] ?? 'split-visual-explain', regions: [{ id: 'stage', width: 'full', order: 1 }] },
    modules: [], contentBlocks: {}, evidenceSequence: [],
    interactionSpec: { interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType },
    teacherControls: {
      releaseActivity: step.pageType === 'quiz_group' || step.pageType === 'single_choice' || step.pageType === 'parameter_slider' ? 'teacher_toggle' : 'not_applicable',
      openBrowse: 'teacher_toggle',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: step.pageType === 'quiz_group' || step.pageType === 'single_choice' ? 'teacher_toggle' : 'not_applicable',
    },
    studentAccess: {},
    teacherInsightSpec: { widgets: UNIT_4_9_WIDGETS_MAP[step.id] ?? ['sync_status'] },
    telemetrySpec: { summaryFields: UNIT_4_9_TELEMETRY_MAP[step.id] ?? ['timeOnStep'], misconceptionTags: UNIT_4_9_MISCONCEPTION_MAP[step.id] ?? [] },
    aiContextSpec: { pageGoal: UNIT_4_9_AI_PAGE_GOALS[step.id] ?? step.hint, deliveryMode: 'hidden_page_context' },
    interactiveFigureSpec: {}, previewContract: { demoPath: preview(step.id) }, acceptanceChecks: [],
  };
}

export const UNIT_4_9_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-9', courseTitle: UNIT_4_9_COURSE_TITLE, courseRouteSegment: UNIT_4_9_ROUTE_SEGMENT,
  previewMode: {}, mediaPolicy: {}, telemetryStrategy: 'runtime_externalized', teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [], stepOrder: UNIT_4_9_LESSON_STEPS.map((s) => s.id), steps: UNIT_4_9_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_9ManifestStepFromManifest(manifest: InteractiveRuntimeManifest | null | undefined, stepId: string) {
  const active = manifest ?? UNIT_4_9_RUNTIME_MANIFEST;
  return active.steps.find((s) => s.id === stepId) ?? active.steps[0];
}

export function getUNIT_4_9PageContractFromManifest(manifest: InteractiveRuntimeManifest | null | undefined, stepId: string) {
  return pageContractFromManifestStep(getUNIT_4_9ManifestStepFromManifest(manifest, stepId));
}

export const UNIT_4_9_PAGE_CONTRACTS: Record<string, UNIT_4_9PageContract> = Object.fromEntries(
  UNIT_4_9_RUNTIME_MANIFEST.steps.map((s) => [s.id, pageContractFromManifestStep(s)]),
) as Record<string, UNIT_4_9PageContract>;

export const UNIT_4_9_PREMIUM_LESSON_CARD = {
  id: UNIT_4_9_RESOURCE_KEY,
  title: UNIT_4_9_COURSE_TITLE,
  description: '精品互动课：在固定超前结构下完成五项硬约束寻优、Pareto 前沿权衡、AI 三步反例排雷与考核 6 安全裁决签署。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_9_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function createEmptyUNIT_4_9StudentState(studentName: string): UNIT_4_9StudentCourseState {
  return { kind: 'unit49_student_state', version: 1, studentName, updatedAt: Date.now(), responses: {} };
}

export function isUNIT_4_9StudentState(value: unknown): value is UNIT_4_9StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<UNIT_4_9StudentCourseState>;
  return d.kind === 'unit49_student_state' && d.version === 1;
}

export function isUNIT_4_9TeacherSyncState(value: unknown): value is UNIT_4_9TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<UNIT_4_9TeacherCourseSyncState>;
  return d.kind === 'teacher_sync_unit49' && typeof d.activeStepId === 'string';
}

export const UNIT_4_9_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_9StudentCourseState,
  UNIT_4_9TeacherCourseSyncState,
  UNIT_4_9TeacherSyncInput
> = {
  lessonKey: UNIT_4_9_LESSON_KEY,
  studentItemId: UNIT_4_9_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_9_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_9_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_9_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_9StudentState,
  isStudentState: isUNIT_4_9StudentState,
  isTeacherSyncState: isUNIT_4_9TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit49',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export async function finalizeUNIT_4_9TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({ ...input, steps: UNIT_4_9_LESSON_STEPS });
}
