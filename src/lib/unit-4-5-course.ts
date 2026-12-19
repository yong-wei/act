import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import {
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_4_5StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_4_5TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_direct'
  | 'teacher_only';

export type UNIT_4_5PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'single_choice'
  | 'parameter_slider'
  | 'activity_card_set'
  | 'teacher_reveal_only';

export interface UNIT_4_5PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_4_5PageContract {
  layout: {
    template: string;
    regions: UNIT_4_5PageRegionContract[];
  };
  interactionKind: Exclude<UNIT_4_5PageType, 'display' | 'summary'> | 'none';
  teacherControls: {
    releaseActivity: UNIT_4_5TeacherControlMode;
    openBrowse: UNIT_4_5TeacherControlMode;
    teacherStepReveal: UNIT_4_5TeacherControlMode;
    revealReferenceAnswer: UNIT_4_5TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  previewDemoPath: string;
}

export interface UNIT_4_5StepDefinition {
  id: string;
  stage: UNIT_4_5StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_4_5PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_4_5StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_4_5StudentCourseState {
  kind: 'unit45_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_4_5StepResponse>;
}

export interface UNIT_4_5TeacherCourseSyncState {
  kind: 'teacher_sync_unit45';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_4_5TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export interface UNIT_4_5TeacherSyncPostGateInput {
  loadingSession: boolean;
  teacherViewHydrated: boolean;
}

export interface UNIT_4_5TeacherFinalizeInput {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}

export const UNIT_4_5_ROUTE_SEGMENT = 'unit-4-5-constraint-aware-parameter-optimization';
export const UNIT_4_5_PRESET_KEY = 'unit-4-5-constraint-aware-parameter-optimization-v1';
export const UNIT_4_5_RESOURCE_KEY = 'unit-4-5-constraint-aware-parameter-optimization';
export const UNIT_4_5_LESSON_KEY = UNIT_4_5_PRESET_KEY;
export const UNIT_4_5_STUDENT_ITEM_ID = 'student:unit45:state';
export const UNIT_4_5_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_4_5_STUDENT_STATE_KEY = 'course';
export const UNIT_4_5_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_4_5_COURSE_TITLE = '4-5：鲁棒控制基石与工程虚实校核：不确定性建模、卡里托诺夫定理、内模整定与 QFT 模板';
export const UNIT_4_5_COURSE_SUBTITLE = 'Robust Control Foundations, Kharitonov, IMC PID & QFT Templates';
export const UNIT_4_5_COURSE_DESCRIPTION =
  '掌握乘性不确定性权函数包络、卡里托诺夫四顶点判据、IMC 单参数 λ 鲁棒 PID、小增益圆盘与 QFT 不确定模板及双实体虚实残差归因。';

export const UNIT_4_5_STAGE_LABEL: Record<UNIT_4_5StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: 'P1 · 前测前证据',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_4_5_STAGE_MAP: Record<UNIT_4_5StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

function preview(stepId: string) {
  return `/interactive-learning/courses/${UNIT_4_5_ROUTE_SEGMENT}/student/demo?step=${stepId}`;
}

function pageContractFromManifestStep(step: InteractiveRuntimeStepManifest): UNIT_4_5PageContract {
  return {
    layout: {
      template: step.layout.template,
      regions: step.layout.regions.map((region) => ({
        id: region.id,
        width: region.width,
        order: region.order,
      })),
    },
    interactionKind: step.interactionSpec.interactionKind as UNIT_4_5PageContract['interactionKind'],
    teacherControls: step.teacherControls,
    teacherInsightWidgets: step.teacherInsightSpec.widgets,
    telemetrySummaryFields: step.telemetrySpec.summaryFields,
    misconceptionTags: step.telemetrySpec.misconceptionTags,
    aiPageGoal: step.aiContextSpec.pageGoal,
    previewDemoPath: step.previewContract.demoPath || preview(step.id),
  };
}

function contract(
  template: string,
  regions: UNIT_4_5PageRegionContract[],
  interactionKind: UNIT_4_5PageContract['interactionKind'],
  aiPageGoal: string,
  previewDemoPath: string,
  extra?: Partial<UNIT_4_5PageContract>,
): UNIT_4_5PageContract {
  return {
    layout: { template, regions },
    interactionKind,
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    aiPageGoal,
    previewDemoPath,
    ...extra,
  };
}

export const UNIT_4_5_PAGE_CONTRACTS_REVIEW: Record<string, UNIT_4_5PageContract> = {
  'step-01': {
    layout: {
      template: 'failure_evidence_hero_board',
      regions: [
        { id: 'evidence', width: 'half', order: 1 },
        { id: 'figure', width: 'half', order: 2 },
      ],
    },
    interactionKind: 'none',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count', 'sync_status'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    aiPageGoal: '固定“更优不等于可交付”的入口。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-01',
  },
  'step-02': {
    layout: {
      template: 'objective_chain_board',
      regions: [
        { id: 'header', width: 'full', order: 1 },
        { id: 'goals', width: 'full', order: 2 },
        { id: 'bridge', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'none',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    aiPageGoal: '独立呈现本课布鲁姆能力目标。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-02',
  },
  'step-03': {
    layout: {
      template: 'dual_table_evidence_board',
      regions: [
        { id: 'intro', width: 'full', order: 1 },
        { id: 'gain', width: 'half', order: 2 },
        { id: 'boundary', width: 'half', order: 3 },
        { id: 'summary', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'none',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count', 'sync_status'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    misconceptionTags: ['free_gain_equals_delivery'],
    aiPageGoal: '把收益列与工程复核重新对齐到讲义第三章。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-03',
  },
  'step-04': {
    layout: {
      template: 'constraint_statement_board',
      regions: [
        { id: 'formula', width: 'full', order: 1 },
        { id: 'table', width: 'full', order: 2 },
        { id: 'summary', width: 'full', order: 3 },
        { id: 'interaction', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'activity_card_set',
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'teacher_toggle',
    },
    teacherInsightWidgets: ['card_completion_rate', 'error_bucket_distribution'],
    telemetrySummaryFields: ['cardSubmitted', 'timeOnStep'],
    misconceptionTags: ['range_as_constraint', 'phase_margin_as_sufficient'],
    aiPageGoal: '把三条硬边界升格为交付裁决语言。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-04',
  },
  'step-05': {
    layout: {
      template: 'constraint_role_split_board',
      regions: [
        { id: 'top', width: 'full', order: 1 },
        { id: 'table', width: 'full', order: 2 },
        { id: 'interaction', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'activity_card_set',
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'teacher_toggle',
    },
    teacherInsightWidgets: ['card_completion_rate', 'response_bucket_distribution'],
    telemetrySummaryFields: ['cardSubmitted', 'timeOnStep'],
    misconceptionTags: ['range_equals_delivery', 'constraint_role_confusion'],
    aiPageGoal: '清楚区分结构可解释与结果可交付。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-05',
  },
  'step-06': {
    layout: {
      template: 'formula_reveal_board',
      regions: [
        { id: 'formula', width: 'full', order: 1 },
        { id: 'explain', width: 'full', order: 2 },
        { id: 'summary', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['step_reveal_progress'],
    telemetrySummaryFields: ['stepRevealCount', 'timeOnStep'],
    misconceptionTags: ['penalty_as_new_preference'],
    aiPageGoal: '固定三条公式与“偏好没变，规则变了”。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-06',
  },
  'step-07': {
    layout: {
      template: 'solver_chain_board',
      regions: [
        { id: 'table', width: 'full', order: 1 },
        { id: 'chain', width: 'full', order: 2 },
        { id: 'summary', width: 'full', order: 3 },
        { id: 'interaction', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'teacher_toggle',
    },
    teacherInsightWidgets: ['step_reveal_progress', 'card_completion_rate'],
    telemetrySummaryFields: ['stepRevealCount', 'cardSubmitted', 'timeOnStep'],
    misconceptionTags: ['solver_as_magic'],
    aiPageGoal: '把表 5 和六步求解链补足到可独立理解。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-07',
  },
  'step-08': {
    layout: {
      template: 'same_weight_compare_board',
      regions: [
        { id: 'controllers', width: 'full', order: 1 },
        { id: 'evidence', width: 'full', order: 2 },
        { id: 'summary', width: 'full', order: 3 },
        { id: 'interaction', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'teacher_toggle',
    },
    teacherInsightWidgets: ['step_reveal_progress', 'card_completion_rate'],
    telemetrySummaryFields: ['stepRevealCount', 'cardSubmitted', 'timeOnStep'],
    misconceptionTags: ['weight_changed', 'best_point_static'],
    aiPageGoal: '承载讲义6.3，解释可行域迁移。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-08',
  },
  'step-09': {
    layout: {
      template: 'weight_tradeoff_board',
      regions: [
        { id: 'weights', width: 'full', order: 1 },
        { id: 'table', width: 'full', order: 2 },
        { id: 'figure', width: 'full', order: 3 },
        { id: 'summary', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'not_applicable',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['step_reveal_progress'],
    telemetrySummaryFields: ['stepRevealCount', 'timeOnStep'],
    misconceptionTags: ['weight_means_anything_goes'],
    aiPageGoal: '承载讲义6.4的权重重排证据。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-09',
  },
  'step-10': {
    layout: {
      template: 'structure_compare_board',
      regions: [
        { id: 'controllers', width: 'full', order: 1 },
        { id: 'table', width: 'full', order: 2 },
        { id: 'figure', width: 'full', order: 3 },
        { id: 'summary', width: 'full', order: 4 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count', 'time_distribution'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    misconceptionTags: ['pid_is_always_better'],
    aiPageGoal: '承载讲义6.5的结构差异，不提前展开4-6。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-10',
  },
  'step-11': {
    layout: {
      template: 'closure_acceptance_board',
      regions: [
        { id: 'table', width: 'full', order: 1 },
        { id: 'criteria', width: 'full', order: 2 },
        { id: 'summary', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'teacher_reveal_only',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'teacher_only',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count', 'time_distribution'],
    telemetrySummaryFields: ['stepRevealCount', 'timeOnStep'],
    misconceptionTags: ['acceptable_equals_final'],
    aiPageGoal: '合并讲义6.6、6.7与第七章收束。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-11',
  },
  'step-12': {
    layout: {
      template: 'posttest_board',
      regions: [
        { id: 'intro', width: 'full', order: 1 },
        { id: 'quiz', width: 'full', order: 2 },
        { id: 'review', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'quiz_group',
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'teacher_toggle',
    },
    teacherInsightWidgets: ['completion_rate', 'top_misconceptions'],
    telemetrySummaryFields: ['cardSubmitted', 'timeOnStep', 'errorBucket'],
    misconceptionTags: ['penalty_as_answer', 'range_equals_constraint', 'acceptable_equals_final'],
    aiPageGoal: '独立后测，不再混入总结。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-12',
  },
  'step-13': {
    layout: {
      template: 'summary_exit_board',
      regions: [
        { id: 'summary', width: 'full', order: 1 },
        { id: 'infographic', width: 'full', order: 2 },
        { id: 'next-step', width: 'full', order: 3 },
      ],
    },
    interactionKind: 'none',
    teacherControls: {
      releaseActivity: 'not_applicable',
      openBrowse: 'page_load_open',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'not_applicable',
    },
    teacherInsightWidgets: ['view_count'],
    telemetrySummaryFields: ['viewed', 'timeOnStep'],
    misconceptionTags: [],
    aiPageGoal: '用总结页与信息图收束本课。',
    previewDemoPath: '/interactive-learning/courses/unit-4-5-constraint-aware-parameter-optimization/student/demo?step=step-13',
  },
};

const UNIT_4_5_VIEW_CONTROLS: UNIT_4_5PageContract['teacherControls'] = {
  releaseActivity: 'not_applicable',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'not_applicable',
};

const UNIT_4_5_QUIZ_CONTROLS: UNIT_4_5PageContract['teacherControls'] = {
  releaseActivity: 'teacher_toggle',
  openBrowse: 'page_load_open',
  teacherStepReveal: 'teacher_only',
  revealReferenceAnswer: 'teacher_toggle',
};

export const UNIT_4_5_PAGE_CONTRACTS: Record<string, UNIT_4_5PageContract> = {
  'step-01': contract('hero-media-bridge', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-01'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-02': contract('split-visual-explain', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-02'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-03': contract('live-poll-arena', [{ id: 'stage', width: 'full', order: 1 }], 'quiz_group', '', preview('step-03'), { teacherControls: UNIT_4_5_QUIZ_CONTROLS, teacherInsightWidgets: ['poll_bar_chart', 'misconception_cluster', 'sync_status'], telemetrySummaryFields: ['optionDistribution', 'correctRate', 'misconceptionCounts'] }),
  'step-04': contract('formula-assembly-theater', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-04'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-05': contract('split-visual-explain', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-05'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-06': contract('live-poll-arena', [{ id: 'stage', width: 'full', order: 1 }], 'single_choice', '', preview('step-06'), { teacherControls: UNIT_4_5_QUIZ_CONTROLS, teacherInsightWidgets: ['poll_bar_chart', 'misconception_cluster', 'sync_status'], telemetrySummaryFields: ['optionDistribution', 'correctRate', 'misconceptionCounts'] }),
  'step-07': contract('dual-compare-stage', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-07'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-08': contract('compute-lab-stage', [{ id: 'stage', width: 'full', order: 1 }], 'parameter_slider', '', preview('step-08'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['param_heatmap', 'sync_status'], telemetrySummaryFields: ['gain', 'phaseMarginDeg', 'overshootPct', 'timeOnStep'] }),
  'step-09': contract('split-visual-explain', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-09'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-10': contract('dual-compare-stage', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-10'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-11': contract('code-walkthrough-stage', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-11'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
  'step-12': contract('live-poll-arena', [{ id: 'stage', width: 'full', order: 1 }], 'quiz_group', '', preview('step-12'), { teacherControls: UNIT_4_5_QUIZ_CONTROLS, teacherInsightWidgets: ['poll_bar_chart', 'misconception_cluster', 'sync_status'], telemetrySummaryFields: ['optionDistribution', 'correctRate', 'misconceptionCounts'] }),
  'step-13': contract('summary-infograph-hub', [{ id: 'stage', width: 'full', order: 1 }], 'none', '', preview('step-13'), { teacherControls: UNIT_4_5_VIEW_CONTROLS, teacherInsightWidgets: ['view_count', 'sync_status'], telemetrySummaryFields: ['viewed', 'timeOnStep'] }),
};

const UNIT_4_5_INTERACTIVE_PAGE_TYPES = new Set<UNIT_4_5PageType>([
  'quiz_group',
  'single_choice',
  'parameter_slider',
  'activity_card_set',
  'teacher_reveal_only',
]);
const UNIT_4_5_PER_CARD_QUIZ_STEPS = new Set(['step-03', 'step-06', 'step-12']);
const UNIT_4_5_PER_CARD_TEXT_STEPS = new Set<string>();

export const UNIT_4_5_LESSON_STEPS: readonly UNIT_4_5StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '名义模型失灵：为什么桌面满分却上船/上车振荡？', hint: '从乘性不确定性、区间族稳定性检验、IMC 整定到 QFT 模板与虚实残差归因。', duration: '5 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '学习目标与课堂路线图', hint: '四阶段递进路径与两大科学纪律。', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：直觉基线诊断（3 题）', hint: '开放式摸底不确定性包络、区间稳定与内模结构。', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '三条鲁棒基石方程逐行装配', hint: '乘性权函数包络、卡里托诺夫四顶点与小增益鲁棒稳定判据。', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 4-5-1 揭晓：乘性包络与卡里托诺夫四顶点', hint: '核验 Wm(s) 上确界 0.9091 与 K3 右半平面极点。', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：为什么仅查中心点会漏判失稳？', hint: '在区间族中识别 K3 失稳的代数机理。', duration: '6 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '内模原理与单参数 λ 鲁棒 PID 整定', hint: '对照 λ=0.25/0.50/1.00 三组参数与小增益范数。', duration: '9 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: 'QFT 标称对象增益折衷实时探索（4 拍）', hint: '对比 CB=0.5 与 CA=1.0 及更高增益的裕度变化。', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '图 4-5-2 揭晓：小增益圆盘与 QFT 模板', hint: '对照圆盘避开临界点、离散漏判与两步解耦达标。', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '双实体（船舶/Car Lab）虚实残差归因', hint: '区分模型间验证偏差与仿真—实测虚实残差。', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 独立复算工作坊（10 行脚本）', hint: '复算 Wm 上确界、K3 极点、小增益范数与 QFT 全局 Ms。', duration: '6 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：新工况独立迁移验收（3 题）', hint: '检验新区间族、IMC λ 参数与前置预滤波器职责。', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '单元总结与 4-6 结构编码衔接', hint: '四大鲁棒支柱收束全课并衔接后续课程。', duration: '5 min', pageType: 'summary' },
] as const;

function fallbackManifestStep(step: UNIT_4_5StepDefinition): InteractiveRuntimeStepManifest {
  const contract = UNIT_4_5_PAGE_CONTRACTS[step.id];
  return {
    id: step.id,
    title: step.title,
    layout: contract.layout,
    modules: [],
    contentBlocks: {},
    evidenceSequence: [],
    interactionSpec: {
      interactionKind: contract.interactionKind,
    },
    teacherControls: contract.teacherControls,
    studentAccess: {},
    teacherInsightSpec: { widgets: contract.teacherInsightWidgets },
    telemetrySpec: {
      summaryFields: contract.telemetrySummaryFields,
      misconceptionTags: contract.misconceptionTags ?? [],
    },
    aiContextSpec: {
      pageGoal: contract.aiPageGoal,
      deliveryMode: 'hidden_page_context',
    },
    interactiveFigureSpec: {},
    previewContract: { demoPath: contract.previewDemoPath },
    acceptanceChecks: [],
  };
}

export const UNIT_4_5_RUNTIME_MANIFEST: InteractiveRuntimeManifest = {
  lessonId: '4-5',
  courseTitle: UNIT_4_5_COURSE_TITLE,
  courseRouteSegment: UNIT_4_5_ROUTE_SEGMENT,
  previewMode: {},
  mediaPolicy: {},
  telemetryStrategy: 'runtime_externalized',
  teacherInsightStrategy: 'runtime_externalized',
  requiredStepFields: [],
  stepOrder: UNIT_4_5_LESSON_STEPS.map((step) => step.id),
  steps: UNIT_4_5_LESSON_STEPS.map(fallbackManifestStep),
};

export function getUNIT_4_5ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  const activeManifest = manifest ?? UNIT_4_5_RUNTIME_MANIFEST;
  return activeManifest.steps.find((step) => step.id === stepId) ?? activeManifest.steps[0];
}

export function getUNIT_4_5PageContractFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
) {
  return pageContractFromManifestStep(getUNIT_4_5ManifestStepFromManifest(manifest, stepId));
}

export function getUNIT_4_5Step(stepId: string) {
  return UNIT_4_5_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_4_5_LESSON_STEPS[0];
}

export function getUNIT_4_5PageContract(stepId: string) {
  return UNIT_4_5_PAGE_CONTRACTS[stepId] ?? UNIT_4_5_PAGE_CONTRACTS['step-01'];
}

export function isUNIT_4_5InteractivePageType(pageType: UNIT_4_5PageType) {
  return UNIT_4_5_INTERACTIVE_PAGE_TYPES.has(pageType);
}

export function isUNIT_4_5AiPageType(_pageType: UNIT_4_5PageType) {
  return false;
}

export function isUNIT_4_5StepReleasedByDefault(
  stepId: string,
  manifest?: InteractiveRuntimeManifest | null,
) {
  const contract = manifest
    ? getUNIT_4_5PageContractFromManifest(manifest, stepId)
    : getUNIT_4_5PageContract(stepId);
  return (
    contract.teacherControls.releaseActivity === 'page_load_open' ||
    contract.teacherControls.releaseActivity === 'not_applicable'
  );
}

export function isUNIT_4_5PerCardQuizStep(stepId: string) {
  return UNIT_4_5_PER_CARD_QUIZ_STEPS.has(stepId);
}

export function isUNIT_4_5PerCardTextStep(stepId: string) {
  return UNIT_4_5_PER_CARD_TEXT_STEPS.has(stepId);
}

export function createEmptyUNIT_4_5StudentState(studentName: string): UNIT_4_5StudentCourseState {
  return {
    kind: 'unit45_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
  };
}

export const UNIT_4_5_PREMIUM_LESSON_CARD = {
  id: 'unit-4-5-constraint-aware-parameter-optimization',
  title: UNIT_4_5_COURSE_TITLE,
  description: '精品互动课：掌握乘性包络、卡里托诺夫四顶点、IMC 单参数 PID、小增益/QFT 模板与双实体虚实残差归因。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_4_5_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

const UNIT_4_5_MEDIA_BY_STEP_ID: Record<string, string> = {
  'step-05': '/course-runtime/lessons/4-5/media/4-5-fig-01-uncertainty-and-kharitonov.webp',
  'step-09': '/course-runtime/lessons/4-5/media/4-5-fig-02-small-gain-and-qft-templates.webp',
};

export function getUNIT_4_5MediaSrc(stepId: string) {
  return UNIT_4_5_MEDIA_BY_STEP_ID[stepId] ?? null;
}

export function isUNIT_4_5StudentState(value: unknown): value is UNIT_4_5StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_5StudentCourseState>;
  return data.kind === 'unit45_student_state' && data.version === 1;
}

export function isUNIT_4_5TeacherSyncState(value: unknown): value is UNIT_4_5TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_4_5TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit45' && typeof data.activeStepId === 'string';
}

export const UNIT_4_5_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_4_5StudentCourseState,
  UNIT_4_5TeacherCourseSyncState,
  UNIT_4_5TeacherSyncInput
> = {
  lessonKey: UNIT_4_5_LESSON_KEY,
  studentItemId: UNIT_4_5_STUDENT_ITEM_ID,
  teacherItemId: UNIT_4_5_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_4_5_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_4_5_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_4_5StudentState,
  isStudentState: isUNIT_4_5StudentState,
  isTeacherSyncState: isUNIT_4_5TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit45',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export function shouldPostUNIT_4_5TeacherSync(input: UNIT_4_5TeacherSyncPostGateInput) {
  return !input.loadingSession && input.teacherViewHydrated;
}

export function resolveUNIT_4_5TeacherSyncDraft(input: {
  localRevealedAnswers: Record<string, boolean> | null;
  localReleasedActivities: Record<string, boolean> | null;
  localBrowseEnabled: Record<string, boolean> | null;
  localTeacherRevealProgress: Record<string, number> | null;
  teacherSyncState: UNIT_4_5TeacherCourseSyncState | null;
}) {
  return {
    revealedAnswers: input.localRevealedAnswers ?? input.teacherSyncState?.revealedAnswers ?? {},
    releasedActivities: input.localReleasedActivities ?? input.teacherSyncState?.releasedActivities ?? {},
    browseEnabled: input.localBrowseEnabled ?? input.teacherSyncState?.browseEnabled ?? {},
    teacherRevealProgress: input.localTeacherRevealProgress ?? input.teacherSyncState?.teacherRevealProgress ?? {},
  };
}

export async function finalizeUNIT_4_5TeacherSession(input: UNIT_4_5TeacherFinalizeInput) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_4_5_LESSON_STEPS,
  });
}
