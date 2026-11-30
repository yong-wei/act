import { CONTROL_CORRECTION_GOAL_ID } from '@/features/personalization/plugins/control-correction/mappings';
import { personalizationPluginRegistry } from '@/features/personalization/plugins/default-registry';

export const ADAPTIVE_OPTIMIZATION_EXPERIMENTS_FEATURE_FLAG =
  'ADAPTIVE_OPTIMIZATION_EXPERIMENTS_ENABLED';
export const ADAPTIVE_BANDIT_RERANKING_FEATURE_FLAG =
  'ADAPTIVE_BANDIT_RERANKING_ENABLED';
export const KONLING_LONG_TERM_MEMORY_FEATURE_FLAG =
  'KONLING_LONG_TERM_MEMORY_ENABLED';

export type AdaptiveOptimizationVariant =
  | 'current-recommendation-cards'
  | 'rules-graph-path'
  | 'rules-graph-bandit'
  | 'rules-graph-bandit-konling';

export type AdaptiveOptimizationMetricName =
  | 'path-adoption'
  | 'path-deviation'
  | 'correction-success'
  | 'explanation-click'
  | 'intervention-acceptance'
  | 'follow-through-48h'
  | 'learner-state-freshness'
  | 'source-coverage'
  | 'low-confidence-rate';

export type AdaptiveLearningPathEvidenceType =
  | 'question'
  | 'path-execution'
  | 'simulation-run'
  | 'arena-official-evaluation'
  | 'reflection'
  | 'agent-interaction';

export type AdaptiveLearningCapabilityLevel =
  | 'remember'
  | 'understand'
  | 'apply'
  | 'analyze'
  | 'evaluate'
  | 'create';

export interface AdaptiveLearningCapabilityTarget {
  id: string;
  knowledgeNodeRef: string;
  capabilityLevel: AdaptiveLearningCapabilityLevel;
  behaviorVerb: string;
  successCriteria: string[];
  observableEvidenceType: AdaptiveLearningPathEvidenceType;
  evaluationMethod: string;
  goalSliceId: string;
  competencyDimensions: string[];
  learnerStateFeatureGroups: string[];
  prerequisiteKnowledgeRefs?: string[];
}

export type AdaptivePracticeGoalId = string;

export interface LearningGoalDefinition {
  id: string;
  title: string;
  description: string;
  completionMeaning: string;
  intentType: 'concept' | 'practice' | 'remediation' | 'design';
  recommendedPhase: string;
  knowledgeObjectiveIds: string[];
  capabilityObjectiveIds: string[];
  qualityObjectiveIds: string[];
  targetGraphNodeIds: string[];
  goalSliceId: string;
  resourceMix: Record<string, number>;
  evidencePolicy: {
    requiredEvidenceTypes: AdaptiveLearningPathEvidenceType[];
    minMasteryScore?: number;
    limitations: string[];
  };
  terminalValidationPolicy: {
    required: boolean;
    acceptedEvidenceTypes: AdaptiveLearningPathEvidenceType[];
    terminalNodeTypes: string[];
    summary: string;
    [key: string]: unknown;
  };
  pathPolicyFamily: string;
  status: 'path-ready' | 'draft' | 'retired' | 'fully-governed';
  version: string;
  limitations: string[];
}

export interface AdaptiveLearningPathRegisteredGoalDefinition {
  goalId: string;
  displayName: string;
  allowedResourceMix: string[];
  knowledgeTargetAliases?: Record<string, string[]>;
  learningGoal: LearningGoalDefinition;
  goal: {
    id: string;
    title: string;
    knowledgeTargets: string[];
    competencyTargets?: string[];
    capabilityTargets: AdaptiveLearningCapabilityTarget[];
  };
}

export type AdaptiveLearningPathPolicyFamily =
  | 'rules-plus-graph-search'
  | 'foundation-remediation'
  | 'simulation-driven'
  | 'sprint-correction';

export interface AdaptiveLearningPathPolicyDefinition {
  id: AdaptiveLearningPathPolicyFamily;
  label: string;
  scoringIntent: string;
  constraints: string[];
  fallbackSemantics: string;
}

export const ADAPTIVE_LEARNING_PATH_POLICY_FAMILIES: Record<
  AdaptiveLearningPathPolicyFamily,
  AdaptiveLearningPathPolicyDefinition
> = {
  'rules-plus-graph-search': {
    id: 'rules-plus-graph-search',
    label: '规则与图搜索兼容策略',
    scoringIntent: 'preserve current rules-plus-graph-search scoring compatibility',
    constraints: ['stage-1-compatible', 'no-bandit-or-rl'],
    fallbackSemantics: 'use existing low-confidence and resource-mapping fallback reasons',
  },
  'foundation-remediation': {
    id: 'foundation-remediation',
    label: '基础补救策略',
    scoringIntent: 'prioritize prerequisite repair, concept cards, short exercises, and low cognitive-load resources before terminal validation',
    constraints: ['prerequisite-first', 'low-cognitive-load-first', 'terminal-validation-last'],
    fallbackSemantics: 'report low-resource fallback when prerequisite repair resources are insufficient',
  },
  'simulation-driven': {
    id: 'simulation-driven',
    label: '仿真驱动策略',
    scoringIntent: 'prioritize simulation, Arena, experiment, and reflection resources while preserving prerequisites and evidence confidence',
    constraints: ['simulation-first', 'preserve-prerequisites', 'evidence-confidence-required'],
    fallbackSemantics: 'fall back to available graph resources when simulation or Arena resources cannot cover the goal',
  },
  'sprint-correction': {
    id: 'sprint-correction',
    label: '冲刺纠偏策略',
    scoringIntent: 'prioritize highest-impact weak indicators within the time budget and expose the tradeoff against breadth',
    constraints: ['time-budget-first', 'highest-impact-first', 'breadth-tradeoff-visible'],
    fallbackSemantics: 'return low-confidence or low-resource fallback when a short corrective path cannot cover the goal',
  },
};

export interface AdaptiveLearningPathGraphContextInput {
  learningGoalId: string;
  learningGoalVersion: string;
  objectiveBoundary: {
    knowledgeObjectiveIds: string[];
    capabilityObjectiveIds: string[];
    qualityObjectiveIds: string[];
  };
  expandedSubgraph: unknown;
  selectedGraphNodeIds?: string[];
  resourceCoverage?: Record<string, unknown>;
  learnerOverlay?: unknown;
  classOverlay?: unknown;
  learningGoalBaseline?: {
    coverageState: 'complete' | 'limited';
    missingBaselineCategories: string[];
    reviewedBindingCount: number;
    limitationReason: string | null;
    sourceWindow: { from: string | null; to: string | null };
  } | null;
  assessmentCoverage?: {
    coverageState: 'complete' | 'limited';
    incompleteStages: string[];
    reviewedPathEligibleItemCount: number;
    limitationReason: string | null;
    matrixVersion: string;
    generatedAt: string | null;
    terminalValidationRequired: boolean;
    assessmentItemsReplaceTerminalEvidence: false;
  } | null;
  versionRefs?: Record<string, unknown>;
}

export interface AdaptiveLearningPathPlanNode {
  nodeId: string;
  title: string;
  type: string;
  pathNodeType?: string;
  displayName?: string;
  iconKey?: string;
  shapeHint?: string;
  evidenceBehavior?: string;
  evidenceStatus?: string;
  externalResource?: unknown;
  checkpoint?: unknown;
  sourceKind?: string;
  sourceRef?: string;
  target: string;
  estimatedTimeMinutes: number;
  prerequisiteNodeIds?: string[];
  knowledgeCoverage?: string[];
  capabilityTargets?: string[];
  teacherPolicy?: string;
  privacyLevel?: string;
  terminalConstraints?: string[];
  score?: number;
  reasonCodes?: string[];
  status?: string;
  [key: string]: unknown;
}

export interface AdaptiveLearningPathPlan {
  id: string;
  userId: string;
  goal: { id: string; title: string; knowledgeTargets?: string[]; capabilityTargets?: AdaptiveLearningCapabilityTarget[]; [key: string]: unknown };
  stage: string;
  policyFamily: AdaptiveLearningPathPolicyFamily | string;
  policyMetadata: AdaptiveLearningPathPolicyDefinition;
  excludedPolicyFamilies?: string[];
  status: 'ready' | 'fallback' | string;
  currentNodeId: string | null;
  mainPath: AdaptiveLearningPathPlanNode[];
  alternatives: unknown[];
  score: Record<string, unknown>;
  confidence: { level: 'low' | 'medium' | 'high'; score: number; sourceCoverage: number };
  explanations: Record<string, unknown>;
  executionStatus: {
    adopted: boolean;
    completedNodeIds: string[];
    activeNodeId: string | null;
    updatedAt: string;
  };
  deviations: unknown[];
  corrections: unknown[];
  feedbackEvents: unknown[];
  visualization: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AdaptiveExperimentAssignment {
  experimentId: string;
  studentId: string;
  classId: string | null;
  cohortId: string | null;
  initialAbilityStratum: 'unknown' | 'low' | 'medium' | 'high';
  variant: AdaptiveOptimizationVariant | null;
  eligible: boolean;
  eligibilityReason: string;
  exclusionReason: string | null;
  assignedAt: string;
  assignmentKey: string;
}

export interface AdaptiveBanditRerankResult {
  policyFamily: 'rules-plus-graph-bandit';
  applied: boolean;
  reason: string;
  alternatives: unknown[];
  rejected: Array<{ nodeId: string; reason: string }>;
}

export interface AdaptiveOptimizationMetricSummary {
  metric: AdaptiveOptimizationMetricName;
  variant: AdaptiveOptimizationVariant;
  classId: string | null;
  cohortId: string | null;
  sampleCount: number;
  value: number | null;
  confidence: 'low' | 'medium' | 'high';
  completeness: 'missing' | 'partial' | 'complete';
  evidenceWindowHours: number | null;
  privacyAggregationLevel: 'variant-aggregate' | 'class-aggregate' | 'cohort-aggregate';
}

export interface LongTermMemoryGateResult {
  enabled: boolean;
  semanticMemoryEnabled: boolean;
  strategyMemoryEnabled: boolean;
  rollbackFeatureFlag: typeof KONLING_LONG_TERM_MEMORY_FEATURE_FLAG;
  reasons: string[];
}

export type PersonalizedPathDecisionImpactKind = 'added' | 'removed' | 'advanced' | 'resource-type';

export interface PersonalizedPathDecisionSnapshot {
  version: string;
  capturedAt: string;
  plannerVersion: string;
  learnerStateVersion: string | null;
  learnerStateGeneratedAt: string | null;
  weakTargets: Array<{
    targetId: string;
    kind: string;
    value: number;
    confidence: number;
    evidenceCount: number;
    reasonCode: string;
  }>;
  preferredModalities: string[];
  preferredModalityConfidence: string;
  evidenceWindow?: { from: string | null; to: string | null };
  freshness: 'current' | 'partial' | 'stale' | 'missing';
  sourceCoverage: Record<string, string>;
  missingEvidence: string[];
  limitations: string[];
  degradationReasons: string[];
}

export interface PersonalizedPathDecisionImpact {
  kind: PersonalizedPathDecisionImpactKind;
  source: 'profile' | 'rule' | 'constraint' | 'degraded';
  reasonCode: string;
  nodeId?: string;
  resourceType?: string;
}

export interface PersonalizedPathDecisionEvidence {
  snapshot: PersonalizedPathDecisionSnapshot;
  paths: Array<{
    optionId: string;
    styleId: string;
    impacts: PersonalizedPathDecisionImpact[];
    explanations: Array<{ code: string; studentText: string }>;
  }>;
}

export function isControlCorrectionPathRoundPersistenceEnabled(): boolean {
  return process.env.CONTROL_CORRECTION_PATH_ROUNDS_ENABLED !== 'false';
}

export function validateControlCorrectionPathPlanForPersistence(plan: AdaptiveLearningPathPlan): void {
  if (!plan?.id || !plan?.userId || !Array.isArray(plan?.mainPath) || plan.mainPath.length === 0) {
    throw new Error('control-correction path plan failed persistence validation');
  }
}

export class LearningPathMutationBlockedError extends Error {
  readonly code = 'LEGACY_PATH_STOPPED' as const;
  readonly reason = 'legacy-stopped-immutable' as const;
  readonly pathStatus: string;
  readonly pathId: string | null;

  constructor(block: { pathStatus?: string; pathId?: string | null }) {
    super('Learning path mutation blocked: legacy-stopped-immutable');
    this.name = 'LearningPathMutationBlockedError';
    this.pathStatus = block.pathStatus ?? 'stopped';
    this.pathId = block.pathId ?? null;
  }
}

export const REGISTERED_ADAPTIVE_LEARNING_PATH_GOAL_IDS = [
  CONTROL_CORRECTION_GOAL_ID,
  'frequency-response-foundations',
  'feedback-loop-concept-foundations',
  'transfer-function-modeling-foundations',
  'time-domain-response-analysis',
  'root-locus-analysis-foundations',
  'stability-margin-frequency-analysis',
  'simulation-validation-practice',
  'ship-ocean-transfer-application',
  'discrete-control-foundations',
  'state-space-analysis-foundations',
  'steady-state-control-foundations',
  'system-modeling-process-foundations',
  'physical-modeling-interconnection-foundations',
  'state-space-controllability-foundations',
  'local-linearization-foundations',
  'signal-flow-foundations',
  'block-diagram-modeling-foundations',
  'mason-gain-formula-foundations',
  'feedback-structure-foundations',
  'transfer-poles-zeros-foundations',
  'input-response-foundations',
  'first-second-order-dynamics-foundations',
  'response-metrics-foundations',
  'time-domain-design-foundations',
  'dominant-pole-analysis-foundations',
  'stability-concepts-foundations',
  'routh-relative-stability-foundations',
  'optimal-control-foundations',
  'robust-control-foundations',
  'nonlinear-control-foundations',
] as const;

const GOAL_TITLES: Record<string, string> = {
  [CONTROL_CORRECTION_GOAL_ID]: '控制校正与结构选型综合设计',
  'frequency-response-foundations': '频域响应与 Bode/Nyquist 基础',
  'feedback-loop-concept-foundations': '反馈闭环思想与系统全景',
  'transfer-function-modeling-foundations': '传递函数与系统建模语言',
  'time-domain-response-analysis': '时域响应与二阶性能指标',
  'root-locus-analysis-foundations': '根轨迹机理与参数迁移',
  'stability-margin-frequency-analysis': '频域稳定判据与裕度分析',
  'simulation-validation-practice': '实船仿真实操与闭环验证',
  'ship-ocean-transfer-application': '多场景船舶航向航速迁移',
  'discrete-control-foundations': '离散控制与数字实现基础',
  'state-space-analysis-foundations': '状态空间分析与协同控制',
  'steady-state-control-foundations': '系统型别与稳态误差改善',
  'system-modeling-process-foundations': '物理建模过程方法',
  'physical-modeling-interconnection-foundations': '物理环节互联拓扑',
  'state-space-controllability-foundations': '能控性与能观性分析',
  'local-linearization-foundations': '非线性局部线性化',
  'signal-flow-foundations': '信号流图与增益公式',
  'block-diagram-modeling-foundations': '方框图等价化简',
  'mason-gain-formula-foundations': '梅森公式求闭环传函',
  'feedback-structure-foundations': '典型反馈控制架构',
  'transfer-poles-zeros-foundations': '零极点分布与系统响应',
  'input-response-foundations': '典型测试信号响应',
  'first-second-order-dynamics-foundations': '一二阶系统典型动态',
  'response-metrics-foundations': '动态性能指标定量分析',
  'time-domain-design-foundations': '时域指标反推设计',
  'dominant-pole-analysis-foundations': '主导极点高阶低阶近似',
  'stability-concepts-foundations': '线性系统稳定性概念',
  'routh-relative-stability-foundations': '劳斯判据与相对稳定域',
  'optimal-control-foundations': '多目标优化与约束整定',
  'robust-control-foundations': '不确定性与鲁棒抗扰',
  'nonlinear-control-foundations': '非线性边界与先进控制',
};

export function isAdaptivePracticeGoalId(value: string): boolean {
  return value in GOAL_TITLES;
}

export function isRegisteredAdaptiveLearningPathGoal(goalId: string): boolean {
  if (!(REGISTERED_ADAPTIVE_LEARNING_PATH_GOAL_IDS as readonly string[]).includes(goalId)) {
    return false;
  }
  if (goalId !== CONTROL_CORRECTION_GOAL_ID) return true;
  const plugin = personalizationPluginRegistry.get(goalId);
  return Boolean(plugin && plugin.status === 'active');
}

export function getRegisteredAdaptiveLearningPathGoal(
  goalId: string,
): AdaptiveLearningPathRegisteredGoalDefinition | null {
  if (!isAdaptivePracticeGoalId(goalId)) return null;
  const title = GOAL_TITLES[goalId] ?? goalId;
  const learningGoal: LearningGoalDefinition = {
    id: goalId,
    title,
    description: title,
    completionMeaning: `完成「${title}」相关学习与验证`,
    intentType: 'design',
    recommendedPhase: 'core',
    knowledgeObjectiveIds: [],
    capabilityObjectiveIds: [],
    qualityObjectiveIds: [],
    targetGraphNodeIds: [],
    goalSliceId: goalId,
    resourceMix: {},
    evidencePolicy: { requiredEvidenceTypes: ['question', 'simulation-run'], limitations: [] },
    terminalValidationPolicy: {
      required: true,
      acceptedEvidenceTypes: ['simulation-run', 'arena-official-evaluation'],
      terminalNodeTypes: ['simulation', 'arena_task'],
      summary: `完成「${title}」相关学习与验证`,
    },
    pathPolicyFamily: 'act-path-v2',
    status: 'path-ready',
    version: '2.0',
    limitations: [],
  };
  return {
    goalId,
    displayName: title,
    allowedResourceMix: ['knowledge_card', 'textbook_section', 'handout', 'adaptive_quiz', 'simulation', 'arena_task'],
    knowledgeTargetAliases: {},
    learningGoal,
    goal: {
      id: goalId,
      title,
      knowledgeTargets: [],
      competencyTargets: [],
      capabilityTargets: [],
    },
  };
}

export const ADAPTIVE_LEARNING_GOAL_DEFINITIONS: Record<
  string,
  AdaptiveLearningPathRegisteredGoalDefinition
> = Object.fromEntries(
  REGISTERED_ADAPTIVE_LEARNING_PATH_GOAL_IDS.map((goalId) => [
    goalId,
    getRegisteredAdaptiveLearningPathGoal(goalId)!,
  ]),
);

export function getLearningGoal(goalId: string): LearningGoalDefinition | null {
  return getRegisteredAdaptiveLearningPathGoal(goalId)?.learningGoal ?? null;
}

export function listLearningGoals(): LearningGoalDefinition[] {
  return REGISTERED_ADAPTIVE_LEARNING_PATH_GOAL_IDS.map((id) => getLearningGoal(id)!);
}
