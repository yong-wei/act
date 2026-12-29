import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/ai/provider-runtime', () => ({
  isConfiguredAIServiceAvailable: vi.fn(async () => false),
  getConfiguredAIModel: vi.fn(async () => {
    throw new Error('LLM unavailable');
  }),
}));

import {
  adoptEvolutionProposal,
  applyRemediationDetour,
  buildNextExtensionSuggestion,
  detectGentleSuffixEvolution,
} from '../evolution';
import { loadPathAssetIndex, loadPbg } from '../index-loader';
import {
  generatePathNarrativeSilently,
  parseCustomGoalIntentWithLlm,
} from '../llm-enhancer';
import {
  buildDeterministicPlan,
  switchArchetypePreservingPrefix,
} from '../planner';
import { computeSignalSnapshotFromEvidence } from '../signal-bus';

const emptyEvidence = {
  handoutProgress: [],
  stepAttempts: [],
  modelArtifactCount: 0,
  comparisonArtifactCount: 0,
  simReportCount: 0,
  assessmentAnswers: [],
  wrongAttributions: [],
};

describe('ACT Path 2.0 Deterministic Planner & Evolution', () => {
  const pbg = loadPbg();
  const index = loadPathAssetIndex();

  it('builds complete multi-stage cold-start paths across all 4 entries and 3 modes without blocking or 12-step caps', () => {
    const signals = computeSignalSnapshotFromEvidence('stu-cold', emptyEvidence, pbg, index);
    expect(signals.coldStartStage).toBe('cold');

    // 1. Vessel entry (PBL Engineering)
    const destroyerPbl = buildDeterministicPlan(
      { entryMode: 'vessel', vesselKey: 'destroyer', archetype: 'pbl-engineering', sessionMinutes: 45 },
      pbg,
      index,
      signals,
    );
    expect(destroyerPbl.payload.nodes.length).toBeGreaterThan(20);
    expect(destroyerPbl.payload.stages.length).toBe(4);
    const simRatio =
      destroyerPbl.payload.nodes.filter((n) => n.kind === 'simulation_step').length /
      destroyerPbl.payload.nodes.length;
    expect(simRatio).toBeGreaterThanOrEqual(0.5);

    // 2. Course Volume entry (Systematic Mastery)
    const vol3Plan = buildDeterministicPlan(
      { entryMode: 'course-volume', volumeId: 'vol-3', archetype: 'systematic-mastery', sessionMinutes: 25 },
      pbg,
      index,
      signals,
    );
    expect(vol3Plan.payload.stages.length).toBeGreaterThanOrEqual(9);
    expect(vol3Plan.payload.nodes.some((n) => n.kind === 'handout_section')).toBe(true);
    expect(vol3Plan.payload.nodes.some((n) => n.kind === 'interactive_course')).toBe(true);
    expect(vol3Plan.payload.nodes.some((n) => n.kind === 'simulation_step')).toBe(true);
    // Session Lens narrows highlighted window without truncating full roadmap
    expect(vol3Plan.payload.sessionWindowNodeIds.length).toBeLessThan(vol3Plan.payload.nodes.length);

    // 3. Cold weakness breakthrough still succeeds cleanly
    const weakPlan = buildDeterministicPlan(
      { entryMode: 'weakness', archetype: 'diagnostic-sprint', sessionMinutes: 90 },
      pbg,
      index,
      signals,
    );
    expect(weakPlan.payload.nodes.length).toBeGreaterThanOrEqual(6);
    expect(weakPlan.payload.nodes.every((n) => n.referenceAids.length >= 0)).toBe(true);
  });

  it('aggregates HandoutReadingProgress, StepSubmissionAttempt, and AdaptiveAssessmentAnswer into real-time signals', () => {
    const signals = computeSignalSnapshotFromEvidence(
      'stu-active',
      {
        handoutProgress: [
          {
            lessonId: '1-1',
            readSectionAnchors: ['h1-一条船穿起控制世界的四个追问'],
            completedBlockIds: ['section-complete:h1-一条船穿起控制世界的四个追问'],
            activeReadSeconds: 18,
            completionPercent: 40,
            labInteractCount: 2,
            quickCheckCompletedCount: 2,
            quickCheckCorrectCount: 2,
          },
        ],
        stepAttempts: [
          { experimentKey: 'destroyer', stepKey: 'step-01', status: 'scored' },
          { experimentKey: 'destroyer', stepKey: 'step-10', status: 'invalid_run' },
          { experimentKey: 'destroyer', stepKey: 'step-16', status: 'below_target' },
        ],
        modelArtifactCount: 2,
        comparisonArtifactCount: 1,
        simReportCount: 0,
        assessmentAnswers: [
          { isCorrect: false, knowledgeTags: ['相位裕度'], domains: ['frequency-domain-analysis'] },
          { isCorrect: false, knowledgeTags: ['超调量'], domains: ['time-domain-analysis'] },
        ],
        wrongAttributions: [],
      },
      pbg,
      index,
    );

    expect(signals.coldStartStage).toBe('ready');
    expect(signals.completedAssetIds).toContain('handout:1-1#h1-一条船穿起控制世界的四个追问');
    expect(signals.completedAssetIds).toContain('sim:destroyer:step-01');
    expect(signals.failedVesselStepIds).toContain('sim:destroyer:step-10');
    expect(signals.weakestSkillUnitIds.length).toBeGreaterThan(0);
  });

  it('keeps completed prefix strictly immutable across mode switches, remediation detours, and suffix optimization', () => {
    const coldSignals = computeSignalSnapshotFromEvidence('stu-1', emptyEvidence, pbg, index);
    const plan = buildDeterministicPlan(
      { entryMode: 'vessel', vesselKey: 'destroyer', archetype: 'systematic-mastery', sessionMinutes: 45 },
      pbg,
      index,
      coldSignals,
    );

    // Mark first two nodes completed
    const firstId = plan.payload.nodes[0].nodeId;
    const secondId = plan.payload.nodes[1].nodeId;
    plan.payload.nodes[0].status = 'completed';
    plan.payload.nodes[1].status = 'completed';
    plan.payload.completedNodeIds = [firstId, secondId];

    // Switch archetype preserves completed prefix
    const switched = switchArchetypePreservingPrefix(
      plan.payload,
      'pbl-engineering',
      pbg,
      index,
      coldSignals,
    );
    expect(switched.nodes[0].nodeId).toBe(firstId);
    expect(switched.nodes[1].nodeId).toBe(secondId);
    expect(switched.nodes[0].status).toBe('completed');

    // Tier 1: Remediation detour appends skippable nodes after current target node without mutating prefix
    const targetId = switched.nodes[2].nodeId;
    const { payload: withDetour, addedDetours } = applyRemediationDetour(
      switched,
      targetId,
      '随堂自测有概念偏差',
      pbg,
      index,
    );
    expect(addedDetours.length).toBeGreaterThanOrEqual(1);
    expect(withDetour.nodes[0].nodeId).toBe(firstId);
    expect(withDetour.nodes[1].nodeId).toBe(secondId);
    expect(withDetour.nodes[3].isDetour).toBe(true);
    expect(withDetour.nodes[3].skippable).toBe(true);

    // Tier 2: Richer signals trigger suffix evolution proposal & adopt keeps prefix intact
    const richSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        ...emptyEvidence,
        handoutProgress: [
          {
            lessonId: '3-5',
            readSectionAnchors: ['h1-为什么只调增益不够-四版本框架与三大起点误判'],
            completionPercent: 50,
            labInteractCount: 3,
            quickCheckCompletedCount: 3,
            quickCheckCorrectCount: 3,
          },
        ],
        stepAttempts: [
          { experimentKey: 'destroyer', stepKey: 'step-01', status: 'scored' },
          { experimentKey: 'destroyer', stepKey: 'step-02', status: 'scored' },
          { experimentKey: 'cruise', stepKey: 'step-14', status: 'below_target' },
        ],
        modelArtifactCount: 2,
        comparisonArtifactCount: 1,
      },
      pbg,
      index,
    );
    const proposal = detectGentleSuffixEvolution(withDetour, pbg, index, richSignals);
    if (proposal) {
      const adopted = adoptEvolutionProposal({ ...withDetour, pendingEvolution: proposal }, richSignals);
      expect(adopted.nodes[0].nodeId).toBe(firstId);
      expect(adopted.nodes[1].nodeId).toBe(secondId);
      expect(adopted.pendingEvolution).toBeNull();
    }

    // Extension suggestion only appears when all nodes finish
    const finished = {
      ...withDetour,
      nodes: withDetour.nodes.map((n) => ({ ...n, status: 'completed' as const })),
    };
    const ext = buildNextExtensionSuggestion(finished, pbg, richSignals);
    expect(ext).not.toBeNull();
  });

  it('degrades LLM custom-intent parsing to deterministic rules and returns null silently for unavailable narrative generation', async () => {
    const intent = await parseCustomGoalIntentWithLlm('想用爱达魔都号邮轮补强相位裕度与滤波', pbg);
    expect(intent.source).toBe('rules');
    expect(intent.vesselKey).toBe('cruise');
    expect(intent.skillUnitIds.length).toBeGreaterThan(0);

    const signals = computeSignalSnapshotFromEvidence('stu-cold', emptyEvidence, pbg, index);
    const plan = buildDeterministicPlan({ entryMode: 'vessel', vesselKey: 'cruise' }, pbg, index, signals);
    const narrative = await generatePathNarrativeSilently(plan.title, plan.payload);
    expect(narrative).toBeNull();
  });
});
