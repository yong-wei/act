import type { BopppsStage } from '@prisma/client';
import { finalizeInteractiveLessonSession } from '@/lib/data-governance/interactive-session-finalization';

import type { LessonSessionAdapter } from '@/features/interactive/session-framework/session-contract';
import type {
  InteractiveInteractionKind,
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import type { StepAIContext } from '@/types/ai-context';

export type UNIT_6_1StageCode = 'B' | 'O' | 'P1' | 'P2' | 'P3' | 'S';
export type UNIT_6_1TeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'enabled';
export type UNIT_6_1PageType =
  | 'display'
  | 'summary'
  | 'quiz_group'
  | 'single_choice'
  | 'parameter_slider';

export interface UNIT_6_1PageRegionContract {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface UNIT_6_1PageContract {
  layout: {
    template: string;
    regions: UNIT_6_1PageRegionContract[];
  };
  interactionKind: InteractiveInteractionKind;
  teacherControls: {
    releaseActivity: UNIT_6_1TeacherControlMode;
    openBrowse: UNIT_6_1TeacherControlMode;
    teacherStepReveal: UNIT_6_1TeacherControlMode;
    revealReferenceAnswer: UNIT_6_1TeacherControlMode;
  };
  teacherInsightWidgets: string[];
  telemetrySummaryFields: string[];
  misconceptionTags?: string[];
  aiPageGoal: string;
  aiDeliveryMode?: string;
  previewDemoPath: string;
}

export interface UNIT_6_1StepDefinition {
  id: string;
  stage: UNIT_6_1StageCode;
  title: string;
  hint: string;
  duration: string;
  pageType: UNIT_6_1PageType;
  aiContext?: StepAIContext;
}

export interface UNIT_6_1StepResponse {
  stepId: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface UNIT_6_1StudentCourseState {
  kind: 'unit61_student_state';
  version: 1;
  studentName: string;
  updatedAt: number;
  responses: Record<string, UNIT_6_1StepResponse>;
  viewedStepIds: string[];
  capstoneParameterSnapshots: Record<string, Record<string, string>>;
}

export interface UNIT_6_1TeacherCourseSyncState {
  kind: 'teacher_sync_unit61';
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt: number;
}

export interface UNIT_6_1TeacherSyncInput {
  activeStepId: string;
  revealedAnswers: Record<string, boolean>;
  releasedActivities: Record<string, boolean>;
  browseEnabled: Record<string, boolean>;
  teacherRevealProgress: Record<string, number>;
  updatedAt?: number;
  [key: string]: unknown;
}

export const UNIT_6_1_ROUTE_SEGMENT = 'unit-6-1-course-kg-capstone-and-self-check';
export const UNIT_6_1_PRESET_KEY = 'unit-6-1-course-kg-capstone-and-self-check-v1';
export const UNIT_6_1_RESOURCE_KEY = UNIT_6_1_ROUTE_SEGMENT;
export const UNIT_6_1_LESSON_KEY = UNIT_6_1_PRESET_KEY;
export const UNIT_6_1_STUDENT_ITEM_ID = 'student:unit61:state';
export const UNIT_6_1_TEACHER_SYNC_ITEM_ID = 'teacher:course-sync';
export const UNIT_6_1_STUDENT_STATE_KEY = 'course';
export const UNIT_6_1_TEACHER_STATE_KEY = 'teacher-sync';
export const UNIT_6_1_COURSE_TITLE = '6-1：课程知识图谱全局收束与闭卷综合自诊';
export const UNIT_6_1_COURSE_SUBTITLE = 'Course KG Capstone & Self-Check';
export const UNIT_6_1_COURSE_DESCRIPTION =
  '依托 289 项无环课程知识图谱与“五扇枢纽门”，打通闭卷 35/35/30 能力矩阵与十大止损自检清单，并衔接数字控制与现代状态空间拓展。';

export const UNIT_6_1_STAGE_LABEL: Record<UNIT_6_1StageCode, string> = {
  B: 'B · 导入',
  O: 'O · 目标',
  P1: '前测',
  P2: 'P2 · 参与式学习',
  P3: 'P3 · 后测',
  S: 'S · 总结',
};

export const UNIT_6_1_STAGE_MAP: Record<UNIT_6_1StageCode, BopppsStage> = {
  B: 'BRIDGE_IN',
  O: 'OBJECTIVE',
  P1: 'PRE_ASSESSMENT',
  P2: 'PARTICIPATORY',
  P3: 'POST_ASSESSMENT',
  S: 'SUMMARY',
};

export const UNIT_6_1_LESSON_STEPS: readonly UNIT_6_1StepDefinition[] = [
  { id: 'step-01', stage: 'B', title: '无工具独立场景的高频陷阱与收官导入', hint: '离开仿真工具与辅助提示后，如何把零散知识点收束为可提取的能力网络？', duration: '6 min', pageType: 'display' },
  { id: 'step-02', stage: 'O', title: '收官路线图与学习目标', hint: '五扇枢纽门 → 闭卷 35/35/30 矩阵 → 十大止损自检 → 高阶导航', duration: '4 min', pageType: 'display' },
  { id: 'step-03', stage: 'P1', title: '随堂前测：经典控制前提与口径自检（3 题）', hint: '匿名作答，检验终值定理条件、增益口径与非单位反馈误差计算', duration: '6 min', pageType: 'quiz_group' },
  { id: 'step-04', stage: 'P2', title: '门三核心：同频互补恒等与 Bode 水床守恒装配', hint: '严格区分同频代数约束 S(jω)+T(jω)=1 与跨频段对数积分守恒', duration: '7 min', pageType: 'display' },
  { id: 'step-05', stage: 'P2', title: '图 6-1-1 精读：289 知识点图谱与五扇枢纽门', hint: '总览“主线 223 + 拓展 66”拓扑分布与五门逐层锁定关系', duration: '9 min', pageType: 'display' },
  { id: 'step-06', stage: 'P2', title: '课堂快投：右半平面零极点对消稳定性裁决', hint: '匿名判断化简后的参考→输出闭环传函稳定时，系统内部是否稳定', duration: '5 min', pageType: 'single_choice' },
  { id: 'step-07', stage: 'P2', title: '图 6-1-2 揭晓：闭卷 35/35/30 矩阵与四步止损动作树', hint: '先判稳 → 核口径 → 查水床近似 → 验执行边界', duration: '7 min', pageType: 'display' },
  { id: 'step-08', stage: 'P2', title: '综合对象 G_cap(s)=4k/[s(s+1)(s+4)] 增益与裕度扫频', hint: '串联 K vs K*=4k 口径与劳斯稳定上限 k_lim=5.0（K*=20）', duration: '9 min', pageType: 'parameter_slider' },
  { id: 'step-09', stage: 'P2', title: '表 6-1-2 双栏对账：闭卷“十大止损自检”全清单', hint: '左栏前提与口径（#1–#5），右栏内部稳定、穿越与边界（#6–#10）', duration: '9 min', pageType: 'display' },
  { id: 'step-10', stage: 'P2', title: '表 6-1-1 闭卷权重矩阵与高阶拓展导航边界', hint: '明确 60% 闭卷总评分解及数字控制/现代状态空间拓展边界', duration: '7 min', pageType: 'display' },
  { id: 'step-11', stage: 'P2', title: 'GNU Octave 隐极点与 Bode 水床积分复算', hint: '实跑严格 10 行脚本复核自检 #6（+1 隐极点）与 #9（2π 水床积分）', duration: '8 min', pageType: 'display' },
  { id: 'step-12', stage: 'P3', title: '随堂后测：十大止损自检综合复盘（3 题）', hint: '匿名作答，独立检验奈氏穿越区间、Bode 水床与纯 PI 抗饱和设置', duration: '8 min', pageType: 'quiz_group' },
  { id: 'step-13', stage: 'S', title: '全课总收束与高阶拓展导航', hint: '带着五扇枢纽门与十大止损自检，迈向独立工程实践与进阶专题', duration: '5 min', pageType: 'summary' },
] as const;

export const UNIT_6_1_AI_PAGE_GOALS: Record<string, string> = Object.fromEntries(
  UNIT_6_1_LESSON_STEPS.map((step) => [step.id, step.hint]),
) as Record<string, string>;

export function getUNIT_6_1ManifestStepFromManifest(
  manifest: InteractiveRuntimeManifest | null | undefined,
  stepId: string,
): InteractiveRuntimeStepManifest {
  if (!manifest) {
    throw new Error('6-1 runtime manifest is required for page rendering.');
  }
  return manifest.steps.find((step) => step.id === stepId) ?? manifest.steps[0];
}

export function getUNIT_6_1Step(stepId: string) {
  return UNIT_6_1_LESSON_STEPS.find((step) => step.id === stepId) ?? UNIT_6_1_LESSON_STEPS[0];
}

export function isUNIT_6_1InteractivePageType(pageType: UNIT_6_1PageType) {
  return pageType !== 'display' && pageType !== 'summary';
}

export function createEmptyUNIT_6_1StudentState(studentName: string): UNIT_6_1StudentCourseState {
  return {
    kind: 'unit61_student_state',
    version: 1,
    studentName,
    updatedAt: Date.now(),
    responses: {},
    viewedStepIds: [],
    capstoneParameterSnapshots: {},
  };
}

export const UNIT_6_1_PREMIUM_LESSON_CARD = {
  id: UNIT_6_1_RESOURCE_KEY,
  title: UNIT_6_1_COURSE_TITLE,
  description: '精品互动课：289 知识点图谱全局收束、五扇枢纽门与闭卷十大止损自检综合自诊。',
  duration: '90 分钟',
  href: `/interactive-learning/courses/${UNIT_6_1_ROUTE_SEGMENT}`,
  badge: '精品课程',
} as const;

export function isUNIT_6_1StudentState(value: unknown): value is UNIT_6_1StudentCourseState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_6_1StudentCourseState>;
  return data.kind === 'unit61_student_state' && data.version === 1;
}

export function isUNIT_6_1TeacherSyncState(value: unknown): value is UNIT_6_1TeacherCourseSyncState {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<UNIT_6_1TeacherCourseSyncState>;
  return data.kind === 'teacher_sync_unit61' && typeof data.activeStepId === 'string';
}

export const UNIT_6_1_SESSION_ADAPTER: LessonSessionAdapter<
  UNIT_6_1StudentCourseState,
  UNIT_6_1TeacherCourseSyncState,
  UNIT_6_1TeacherSyncInput
> = {
  lessonKey: UNIT_6_1_LESSON_KEY,
  studentItemId: UNIT_6_1_STUDENT_ITEM_ID,
  teacherItemId: UNIT_6_1_TEACHER_SYNC_ITEM_ID,
  studentStateKey: UNIT_6_1_STUDENT_STATE_KEY,
  teacherStateKey: UNIT_6_1_TEACHER_STATE_KEY,
  createEmptyStudentState: createEmptyUNIT_6_1StudentState,
  isStudentState: isUNIT_6_1StudentState,
  isTeacherSyncState: isUNIT_6_1TeacherSyncState,
  buildTeacherSyncPayload(input) {
    return {
      kind: 'teacher_sync_unit61',
      activeStepId: input.activeStepId,
      revealedAnswers: input.revealedAnswers,
      releasedActivities: input.releasedActivities,
      browseEnabled: input.browseEnabled,
      teacherRevealProgress: input.teacherRevealProgress,
      updatedAt: input.updatedAt ?? Date.now(),
    };
  },
};

export async function finalizeUNIT_6_1TeacherSession(input: {
  finishSession: () => Promise<void>;
  trackSessionFinalize: (data: { currentStepId: string }) => void;
  currentStepId: string;
}) {
  await finalizeInteractiveLessonSession({
    finishSession: input.finishSession,
    trackSessionFinalize: input.trackSessionFinalize,
    currentStepId: input.currentStepId,
    steps: UNIT_6_1_LESSON_STEPS,
  });
}
