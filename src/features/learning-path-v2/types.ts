export type PbgEdgeType = 'PREREQUISITE' | 'DEEPENS' | 'APPLIES_IN' | 'REMEDIATES';

export type VesselTier = 'core' | 'extended';

export type VesselKey =
  | 'destroyer'
  | 'cruise'
  | 'container'
  | 'lng'
  | 'drilling'
  | 'icebreaker'
  | 'dredger';

export type EntryMode = 'vessel' | 'course-volume' | 'weakness' | 'custom-intent';

export type PathArchetype =
  | 'pbl-engineering'
  | 'systematic-mastery'
  | 'diagnostic-sprint';

export type SessionLensMinutes = 25 | 45 | 90;

export type ColdStartStage = 'cold' | 'warming' | 'ready';

export interface PbgVolumeMeta {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  lessonIds: string[];
  recommendedVessels: VesselKey[];
}

export interface PbgSkillUnit {
  id: string;
  title: string;
  summary: string;
  volumeId: string;
  lessonIds: string[];
  sectionAnchors: string[];
  coreTier: 'core' | 'extended';
  estimatedMinutes: number;
  tags: string[];
  domainIds: string[];
}

export interface PbgVesselStageMeta {
  stageId: string;
  title: string;
  description: string;
  stepRange: [number, number];
  recommendedVolumes: string[];
}

export interface PbgVesselTrack {
  vesselKey: VesselKey;
  experimentId: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  tier: VesselTier;
  semesterScope: 'one-semester-core' | 'advanced-extension';
  routeHref: string;
  highlights: string[];
  stages: PbgVesselStageMeta[];
}

export interface PbgVesselStepNode {
  id: string; // sim:<vesselKey>:step-<01..20>
  vesselKey: VesselKey;
  experimentId: string;
  sequence: number;
  stepKey: string; // step-01 .. step-20
  title: string;
  stageId: string;
  stageTitle: string;
  condition: string;
  interaction: string;
  evidence: string;
  skillUnitIds: string[];
  prerequisiteStepIds: string[];
  recommendedVolumes: string[];
  estimatedMinutes: number;
}

export interface PbgEdge {
  from: string;
  to: string;
  type: PbgEdgeType;
  reason: string;
}

export interface PbgFoldingSummary {
  totalMappedCanonicalIds: number;
  coreProjectedCoveredCount: number;
  coreProjectedTotalCount: number;
  uniqueTargetSkillUnits: number;
}

export interface PedagogicalBackboneGraph {
  schemaVersion: 'pbg.v1';
  generatedAt: string;
  volumes: PbgVolumeMeta[];
  skillUnits: PbgSkillUnit[];
  vesselTracks: PbgVesselTrack[];
  vesselSteps: PbgVesselStepNode[];
  edges: PbgEdge[];
  actkgFolding: Record<string, string>;
  foldingSummary: PbgFoldingSummary;
}

export type PathAssetKind =
  | 'handout_section'
  | 'interactive_course'
  | 'simulation_step'
  | 'interactive_tool'
  | 'adaptive_quiz';

export interface InlineQuickCheckOption {
  id: string;
  label: string;
  text: string;
}

export interface InlineQuickCheckItem {
  id: string;
  prompt: string;
  options: InlineQuickCheckOption[];
  correctOptionId: string;
  explanation?: string;
}

export interface PathAssetEntry {
  id: string;
  kind: PathAssetKind;
  title: string;
  subtitle?: string;
  href: string;
  estimatedMinutes: number;
  skillUnitIds: string[];
  volumeId?: string;
  lessonId?: string;
  sectionAnchor?: string;
  vesselKey?: VesselKey;
  experimentId?: string;
  stepSequence?: number;
  stepKey?: string;
  vesselTier?: VesselTier;
  stageId?: string;
  stageTitle?: string;
  hasLab?: boolean;
  hasDerivation?: boolean;
  quickChecks?: InlineQuickCheckItem[];
  interactionHint?: string;
  evidenceHint?: string;
}

export interface ReferenceAidItem {
  id: string;
  kind: 'knowledge_card' | 'infographic' | 'textbook_section';
  title: string;
  href: string;
  canonicalId?: string;
  summary?: string;
}

export interface PathAssetIndex {
  schemaVersion: 'path-asset-index.v2';
  generatedAt: string;
  pbgHash: string;
  stats: {
    handoutSections: number;
    interactiveCourses: number;
    simulationSteps: number;
    interactiveTools: number;
    referenceAidLinks: number;
  };
  volumes: PbgVolumeMeta[];
  vesselTracks: PbgVesselTrack[];
  skillUnits: PbgSkillUnit[];
  assets: PathAssetEntry[];
  referenceAidsBySkillUnit: Record<string, ReferenceAidItem[]>;
}

export interface SkillUnitSignal {
  skillUnitId: string;
  mastery: number;
  confidence: number;
  evidenceCount: number;
  weaknessScore: number;
  weakReasons: string[];
  completedStepIds: string[];
  failedStepIds: string[];
  readSectionKeys: string[];
}

export type NodeCompletionMode = 'evidence_required' | 'guided_self_check';

export interface LearnerSignalSnapshot {
  userId: string;
  coldStartStage: ColdStartStage;
  totalEvidenceCount: number;
  weakestSkillUnitIds: string[];
  strongSkillUnitIds: string[];
  completedAssetIds: string[];
  verifiedHandoutSectionKeys: string[];
  interactedHandoutSectionKeys: string[];
  completedCourseLessonIds: string[];
  completedToolSlugs: string[];
  answeredSkillCounts: Record<string, number>;
  totalAdaptiveAnswers: number;
  failedVesselStepIds: string[];
  failedSkillUnitIds: string[];
  skillSignals: Record<string, SkillUnitSignal>;
  computedAt: string;
}

export interface PathNodeV2 {
  nodeId: string;
  assetId: string;
  kind: PathAssetKind;
  title: string;
  subtitle?: string;
  href: string;
  stageId: string;
  stageTitle: string;
  skillUnitIds: string[];
  estimatedMinutes: number;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  completionMode?: NodeCompletionMode;
  scopeLabel?: string;
  completionRuleText?: string;
  completionEvidenceSummary?: string;
  groupId?: string;
  groupTitle?: string;
  vesselKey?: VesselKey;
  stepSequence?: number;
  isDetour?: boolean;
  skippable?: boolean;
  detourReason?: string;
  skipAheadFolded?: boolean;
  hasLab?: boolean;
  quickChecks?: InlineQuickCheckItem[];
  interactionHint?: string;
  evidenceHint?: string;
  referenceAids: ReferenceAidItem[];
}

export interface PathStageV2 {
  stageId: string;
  title: string;
  subtitle: string;
  order: number;
  nodeIds: string[];
}

export interface LlmPathNarrative {
  generatedAt: string;
  model?: string;
  routeIntro: string;
  stageIntros: Record<string, string>;
  nodeHints: Record<string, string>;
}

export interface PendingEvolutionProposal {
  proposalId: string;
  createdAt: string;
  reason: string;
  summary: string;
  addedNodes: Array<{ nodeId: string; title: string; kind: PathAssetKind }>;
  removedNodeIds: string[];
  replacedSuffixNodes: PathNodeV2[];
  updatedStages: PathStageV2[];
}

export interface LearningPathPayloadV2 {
  schemaVersion: 'act-path-v2';
  entryMode: EntryMode;
  archetype: PathArchetype;
  sessionMinutes: SessionLensMinutes;
  vesselKey?: VesselKey;
  volumeId?: string;
  customGoalText?: string;
  targetSkillUnitIds: string[];
  stages: PathStageV2[];
  nodes: PathNodeV2[];
  completedNodeIds: string[];
  skippedNodeIds: string[];
  sessionWindowNodeIds: string[];
  signalBaselineEvidenceCount: number;
  pendingEvolution: PendingEvolutionProposal | null;
  nextExtensionSuggestion: {
    title: string;
    description: string;
    entryMode: EntryMode;
    vesselKey?: VesselKey;
    volumeId?: string;
  } | null;
}

export interface ParsedCustomIntent {
  entryMode: EntryMode;
  vesselKey?: VesselKey;
  volumeId?: string;
  skillUnitIds: string[];
  suggestedArchetype: PathArchetype;
  focusLabel: string;
  source: 'llm' | 'rules';
}
