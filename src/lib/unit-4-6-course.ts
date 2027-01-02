import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_6StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_6TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_direct'
  | 'teacher_only';
export type UNIT_4_6PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'single_choice'
  | 'activity_card_set'
  | 'teacher_reveal_only'
  | 'parameter_slider';

export interface UNIT_4_6PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_6PageContract {
  layout: {
    template: string;
    regions: UNIT_4_6PageRegionContract[];
  };
  interactionKind:
    | 'none'
    | 'quiz_group'
    | 'single_choice'
    | 'activity_card_set'
    | 'teacher_reveal_only'
    | 'parameter_slider';
  teacherControls: {
    releaseActivity: UNIT_4_6TeacherControlMode;
    openBrowse: UNIT_4_6TeacherControlMode;
    teacherStepReveal: UNIT_4_6TeacherControlMode;
    revealReferenceAnswer: UNIT_4_6TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  previewDemoPath: string;
}

export interface UNIT_4_6StepDefinition {
  id: string;
  stage: UNIT_4_6StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_6PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_6StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_6StudentCourseState {
  kind: 'unit46_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_6StepResponse>;
}

export interface UNIT_4_6TeacherCourseSyncState {
  kind: 'teacher_sync_unit46';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_6TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_4_6_ROUTE_SEGMENT = 'unit-4-6-fixed-structure-boundary-structural-encoding';
export const UNIT_4_6_PRESET_KEY = 'unit-4-6-fixed-structure-boundary-structural-encoding-v1';
export const UNIT_4_6_RESOURCE_KEY = UNIT_4_6_ROUTE_SEGMENT;
export const UNIT_4_6_LESSON_KEY = UNIT_4_6_PRESET_KEY;
export const UNIT_4_6_STUDENT_ITEM_ID = 'student:unit46:state';
export const UNIT_4_6_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_6_STUDENT_STATE_KEY = 'course';
export const UNIT_4_6_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_6_COURSE_TITLE = '4-6：前沿工程设计范式：多目标约束权衡、多工况热启动寻优与 AI 合规复核';
export const UNIT_4_6_COURSE_SUBTITLE = 'Multi-Objective Pareto, Multi-Scenario Warm Start & AI Compliance';
export const UNIT_4_6_COURSE_DESCRIPTION =
  '掌握硬约束多目标 Pareto 前沿、代表性多工况参数漂移硬约束筛选、多工况可行热启动数值寻优与 AI 辅助设计五要素提示及四道工程合规复核闸门。';

export const UNIT_4_6_STAGE_LABEL: Record<UNIT_4_6StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测前证据',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_6_STAGE_MAP: Record<UNIT_4_6StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_6_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

export const UNIT_4_6_LESSON_STEPS: readonly UNIT_4_6StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '两难权衡与合规防线：为什么误差小仍可能失格？', hint: '从硬约束 Pareto 权衡、多工况鲁棒筛选、可行热启动到智能工具合规复核。', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四步贯通多目标约束权衡、多工况筛选、热启动寻优与合规四闸门。', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：前置直觉诊断（3 题）', hint: '诊断光滑参考变化率、名义可行延拓与内部稳定直觉。', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '约束综合与优化热启动三条核心式', hint: '光滑参考变化率、多工况可行集合与归一化双目标代价。', duration: '8 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-6-1 揭晓：名义/多工况 Pareto 前沿与热启动', hint: '对照越界解 E_viol、S+ 淘汰解 P4 与可行热启动示范解 P_rob。', duration: '10 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：为何名义最优 P4 在多工况筛选中出局？', hint: '结合 {S0, S+, S-} 硬约束与有限抽检边界做出判断。', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '表 4-6-1 多工况核验与非凸热启动对比', hint: '双栏对照候选集分列核验与坏初值/Z-N/P2 热启动结果。', duration: '10 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '三阶标杆对象增益折衷与硬约束边界探索（4 拍）', hint: '在 P0(s)=k/[s(s+1)(0.2s+1)] 上对比 k=0.5/1.0/1.5/2.5 裕度与超调。', duration: '7 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-6-2 揭晓：AI 四道合规闸门与两项反例', hint: '拦截非正则 PD 高频放大与 RHP 极点对消陷阱。', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '五要素提示模板与闸门四项留痕核验', hint: '对齐结构化五要素契约与表 4-6-2 逐项核验及采样敏感度边界。', duration: '8 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 核心复算工作坊', hint: '10 行脚本复算多工况 P_rob/P4/E_viol 与 RHP 对消留数。', duration: '5 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：多工况筛选与 AI 合规判断（3 题）', hint: '检验变化率核验、多工况可行域收缩与内部稳定判别。', duration: '7 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 4-7 衔接', hint: '四大工程支柱收束全课并衔接 4-7/4-8/4-9 验证闭环。', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_4_6_AI_PAGE_GOALS: Record<string, string> = {
  'step-01': '从误差最小化、载荷漂移越界与 AI 伪稳定风险切入，引出约束筛选与合规复核主线。',
  'step-02': '明确四项学习目标与两大工程纪律。',
  'step-03': '摸底光滑参考变化率、多工况延拓与内部稳定直觉；闭票前防剧透。',
  'step-04': '逐拍讲解光滑参考变化率、多工况约束集合与归一化代价。',
  'step-05': '对照 E_viol 淘汰、P4 在 S+ 越界出局与 P2 热启动收敛至 P_rob。',
  'step-06': '结合多工况硬约束与有限抽检边界评估候选解；闭票前防剧透。',
  'step-07': '对比表 4-6-1 名义/多工况核验与三类寻优出发点。',
  'step-08': '引导对比三阶标杆 k=0.5/1.0/1.5/2.5 的相角裕度、Ms 与超调越界规律。',
  'step-09': '核验非正则 PD 高频放大与 RHP 极点对消 PS 发散。',
  'step-10': '对齐结构化五要素输入模板与表 4-6-2 四道输出留痕（含采样周期条件通过）。',
  'step-11': '讲解 10 行独立复算脚本与终端指标核对。',
  'step-12': '引导完成变化率核验、多工况可行域收缩与禁消律判断；闭票前防剧透。',
  'step-13': '收束四大支柱并衔接 4-7 先独立初设留痕再调用 AI 及 4-8/4-9 闭环。',
};

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_6PageContract {
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions.map((region) => ({
        id: region.id,
        width: region.width,
        order: region.order,
      })),
    },
    interactionKind: step.interactionSpec.interactionKind as UNIT_4_6PageContract['interactionKind'],
    teacherControls: step.teacherControls,
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    previewDemoPath: step.previewContract.demoPath || preview(step.id),
  };
}

const UNIT_4_6_LAYOUT_TEMPLATE_BY_STEP: Record<string, string> = {
  'step-01': 'hero-media-bridge',
  'step-02': 'split-visual-explain',
  'step-03': 'live-poll-arena',
  'step-04': 'formula-assembly-theater',
  'step-05': 'split-visual-explain',
  'step-06': 'live-poll-arena',
  'step-07': 'dual-compare-stage',
  'step-08': 'compute-lab-stage',
  'step-09': 'split-visual-explain',
  'step-10': 'dual-compare-stage',
  'step-11': 'code-walkthrough-stage',
  'step-12': 'live-poll-arena',
  'step-13': 'summary-infograph-hub',
};

const UNIT_4_6_WIDGETS_BY_STEP: Record<string, string[]> = {
  'step-03': ['accuracy_bar', 'option_distribution', 'sync_status'],
  'step-06': ['option_distribution', 'sync_status'],
  'step-08': ['param_heatmap', 'sync_status'],
  'step-12': ['accuracy_bar', 'option_distribution', 'sync_status'],
};

const UNIT_4_6_TELEMETRY_BY_STEP: Record<string, string[]> = {
  'step-03': ['answerDistribution', 'accuracy', 'timeOnStep'],
  'step-06': ['optionDistribution', 'accuracy', 'timeOnStep'],
  'step-08': ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'],
  'step-12': ['answerDistribution', 'accuracy', 'timeOnStep'],
};

const UNIT_4_6_MISCONCEPTIONS_BY_STEP: Record<string, string[]> = {
  'step-03': ['ideal_deriv_jump', 'nominal_implies_multiscenario', 'reduced_tf_illusion'],
  'step-06': ['nominal_best_always_survives'],
  'step-12': ['rate_limit_check_error', 'finite_sampling_proof_fallacy', 'rhp_cancel_accept'],
};

function fallbackManifestStep(step: UNIT_4_6StepDefinition): InteractiveRuntimeStepManifest {
  const isQuiz = step.pageType === 'quiz_group' || step.pageType === 'single_choice';
  return {
    id: step.id,
    title: step.title,
    layout: {
      template: UNIT_4_6_LAYOUT_TEMPLATE_BY_STEP[step.id] ?? 'split-visual-explain',
      regions: [{ id: 'stage', width: 'full', order: 1 }],
    },
    modules: [],
    contentBlocks: {},
    evidenceSequence: [],
    interactionSpec: {
      interactionKind: step.pageType === 'display' || step.pageType === 'summary' ? 'none' : step.pageType,
    },
    teacherControls: {
      releaseActivity: isQuiz ? 'teacher_toggle' : 'not_applicable',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: isQuiz ? 'teacher_toggle' : 'not_applicable',
    },
    studentAccess: {},
    teacherInsightSpec: { widgets: UNIT_4_6_WIDGETS_BY_STEP[step.id] ?? ['sync_status'] },
    telemetrySpec: {
      summaryFields: UNIT_4_6_TELEMETRY_BY_STEP[step.id] ?? ['timeOnStep'],
      misconceptionTags: UNIT_4_6_MISCONCEPTIONS_BY_STEP[step.id] ?? [],
    },
    aiContextSpec: {
      pageGoal: UNIT_4_6_AI_PAGE_GOALS[step.id] ?? step.hint,
      deliveryMode: 'hidden_page_context',
    },
    interactiveFigureSpec: {},
    previewContract: { demoPath: preview(step.id) },
    acceptanceChecks: [],
  };
}

export const UNIT_4_6_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-6',
  courseTitle: UNIT_4_6_COURSE_TITLE,
  courseRouteSegment: UNIT_4_6_ROUTE_SEGMENT,
  previewMode: {},
  mediaPolicy: {},
  telemetryStrategy: 'runtime_externalized',
  teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [],
  stepOrder: UNIT_4_6_LESSON_STEPS.map((step) => step.id),
  steps: UNIT_4_6_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_6ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  const activeManifest = manifest ?? UNIT_4_6_RUNTIME_MANIFEST;
  return activeManifest.steps.find((step) => step.id === stepId) ?? activeManifest.steps[0];
}

export function getUNIT_4_6PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_6ManifestStepFromManifest(manifest, stepId));
}

export const UNIT_4_6_PAGE_CONTRACTS = Object.fromEntries(
  UNIT_4_6_RUNTIME_MANIFEST.steps.map((step) => [step.id, pageContractFromManifestStep(step)]),
) as Record<string, UNIT_4_6PageContract>;

export const UNIT_4_6_PAGE_CONTRACTS_REVIEW = UNIT_4_6_PAGE_CONTRACTS;

export function getUNIT_4_6Step(stepId: string) {
  return UNIT_4_6_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_6_LESSON_STEPS[0];
}

export function getUNIT_4_6ManifestStep(stepId: string) {
  return getUNIT_4_6ManifestStepFromManifest(UNIT_4_6_RUNTIME_MANIFEST, stepId);
}

export function getUNIT_4_6PageContract(stepId: string) {
  return UNIT_4_6_PAGE_CONTRACTS[stepId] ?? UNIT_4_6_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_4_6InteractivePageType(pageType: UNIT_4_6PageType) {
  return (
    pageType === 'activity_card_set' ||
    pageType === 'teacher_reveal_only' ||
    pageType === 'quiz_group' ||
    pageType === 'single_choice' ||
    pageType === 'parameter_slider'
  );
}

export function isUNIT_4_6StepReleasedByDefault(stepId: string) {
  const contract = getUNIT_4_6PageContract(stepId);
  return (
    contract.teacherControls.releaseActivity === 'page_load_open' ||
    contract.teacherControls.releaseActivity === 'not_applicable'
  );
}

export function createEmptyUNIT_4_6StudentState(studentName: string): UNIT_4_6StudentCourseState {
  return {
    kind: 'unit46_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_6_PREMIUM_LESSON_CARD = {
  id: UNIT_4_6_RESOURCE_KEY,
  title: UNIT_4_6_COURSE_TITLE,
  description:
    '精品互动课：掌握硬约束多目标 Pareto 前沿、多工况参数漂移鲁棒筛选、SLSQP 可行热启动与 AI 四道合规复核闸门。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_6_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_4_6StudentState(value: unknown): value is UNIT_4_6StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_6StudentCourseState>;
  return data.kind === 'unit46_student_state' && data.version === 1;
}

export function isUNIT_4_6TeacherSyncState(value: unknown): value is UNIT_4_6TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_6TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit46' && typeof data.activeStepId === 'string';
}

export const UNIT_4_6_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_6StudentCourseState,
  UNIT_4_6TeacherCourseSyncState,
  UNIT_4_6TeacherSyncInput
> = {
  lessonKey: UNIT_4_6_LESSON_KEY,
  studentItemId: UNIT_4_6_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_6_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_6_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_6_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_6StudentState,
  isStudentState: isUNIT_4_6StudentState,
  isTeacherSyncState: isUNIT_4_6TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit46',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_6TeacherSync(input: {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_6TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_6TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_6TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_6_LESSON_STEPS,
  });
}
