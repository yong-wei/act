import { describe, expect, it } from 'vitest';

import {
  describeNodeCompletionSpec,
  verifyNodeCompletionEvidence,
} from '../completion-rules';
import { loadPathAssetIndex, loadPbg } from '../index-loader';
import {
  computeSignalSnapshotFromEvidence,
  normalizeVesselStepKey,
  resolveVesselKeyFromExperimentKey,
} from '../signal-bus';
import type { PathNodeV2 } from '../types';

const pbg = loadPbg();
const index = loadPathAssetIndex();

function makeHandoutNode(overrides: Partial<PathNodeV2> = {}): PathNodeV2 {
  return {
    nodeId: 'handout:1-1#h1-一条船穿起控制世界的四个追问',
    assetId: 'handout:1-1#h1-一条船穿起控制世界的四个追问',
    kind: 'handout_section',
    title: '1-1 · 一、一条船穿起控制世界的四个追问',
    href: '/interactive-learning/handouts/1-1#h1-一条船穿起控制世界的四个追问',
    stageId: 'stage-1',
    stageTitle: '阶段一',
    skillUnitIds: ['su-01'],
    estimatedMinutes: 8,
    status: 'pending',
    hasLab: false,
    quickChecks: [],
    referenceAids: [],
    ...overrides,
  };
}

function makeSimNode(overrides: Partial<PathNodeV2> = {}): PathNodeV2 {
  return {
    nodeId: 'sim:destroyer:step-01',
    assetId: 'sim:destroyer:step-01',
    kind: 'simulation_step',
    title: '055 驱逐舰 Step 1 · 认识控制通道',
    href: '/simulations/destroyer?step=1',
    stageId: 'stage-sim',
    stageTitle: '实船验证',
    skillUnitIds: ['su-01'],
    estimatedMinutes: 10,
    status: 'pending',
    vesselKey: 'destroyer',
    stepSequence: 1,
    referenceAids: [],
    ...overrides,
  };
}

describe('Learning Path v2 per-node completion rules & signal verification', () => {
  it('describes clear human-readable scopeLabel and completion rules without leaking internal identifiers', () => {
    const handoutSpec = describeNodeCompletionSpec(makeHandoutNode({ hasLab: true }));
    expect(handoutSpec.scopeLabel).toBe('单节精读');
    expect(handoutSpec.completionMode).toBe('evidence_required');
    expect(handoutSpec.completionRuleText).toContain('12 秒');
    expect(handoutSpec.completionRuleText).not.toMatch(/HandoutReadingProgress|StepSubmissionAttempt|assetId|WASM/);

    const detourSpec = describeNodeCompletionSpec(makeHandoutNode({ isDetour: true }));
    expect(detourSpec.completionMode).toBe('guided_self_check');

    const simSpec = describeNodeCompletionSpec(makeSimNode());
    expect(simSpec.scopeLabel).toBe('第 1 步实船仿真');
    expect(simSpec.completionMode).toBe('evidence_required');
    expect(simSpec.completionRuleText).toContain('提交本步');
  });

  it('does NOT mark handout_section completed when only IntersectionObserver browse anchor is recorded without dwell completion', () => {
    const node = makeHandoutNode();
    const browseOnlySignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [
          {
            lessonId: '1-1',
            readSectionAnchors: ['h1-一条船穿起控制世界的四个追问'],
            completedBlockIds: [],
            activeReadSeconds: 3,
            completionPercent: 15,
            labInteractCount: 0,
            quickCheckCompletedCount: 0,
            quickCheckCorrectCount: 0,
          },
        ],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );

    const verdict = verifyNodeCompletionEvidence(node, browseOnlySignals);
    expect(verdict.satisfied).toBe(false);
    expect(browseOnlySignals.completedAssetIds).not.toContain(node.assetId);
  });

  it('marks handout_section without lab/quickcheck completed once section-complete marker is present', () => {
    const node = makeHandoutNode({ hasLab: false, quickChecks: [] });
    const dwellSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [
          {
            lessonId: '1-1',
            readSectionAnchors: ['h1-一条船穿起控制世界的四个追问'],
            completedBlockIds: ['section-complete:h1-一条船穿起控制世界的四个追问'],
            activeReadSeconds: 12,
            completionPercent: 25,
            labInteractCount: 0,
            quickCheckCompletedCount: 0,
            quickCheckCorrectCount: 0,
          },
        ],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );

    const verdict = verifyNodeCompletionEvidence(node, dwellSignals);
    expect(verdict.satisfied).toBe(true);
  });

  it('requires section-interact marker when handout_section includes interactive lab or quickchecks', () => {
    const anchor = 'h2-建模与响应-先看懂对象自己的脾气';
    const node = makeHandoutNode({
      nodeId: `handout:1-1#${anchor}`,
      assetId: `handout:1-1#${anchor}`,
      hasLab: true,
    });

    const missingInteract = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [
          {
            lessonId: '1-1',
            readSectionAnchors: [anchor],
            completedBlockIds: [`section-complete:${anchor}`],
            activeReadSeconds: 15,
            completionPercent: 30,
            labInteractCount: 0,
            quickCheckCompletedCount: 0,
            quickCheckCorrectCount: 0,
          },
        ],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(node, missingInteract).satisfied).toBe(false);

    const interactedSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [
          {
            lessonId: '1-1',
            readSectionAnchors: [anchor],
            completedBlockIds: [`section-complete:${anchor}`, `section-interact:${anchor}`],
            activeReadSeconds: 15,
            completionPercent: 30,
            labInteractCount: 1,
            quickCheckCompletedCount: 0,
            quickCheckCorrectCount: 0,
          },
        ],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(node, interactedSignals).satisfied).toBe(true);
  });

  it('requires valid StepSubmissionAttempt (scored/submitted/below_target) for simulation_step and rejects hard failed statuses', () => {
    const simNode = makeSimNode();

    const failedSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [],
        stepAttempts: [{ experimentKey: 'destroyer', stepKey: 'step-01', status: 'invalid_run' }],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    const failedVerdict = verifyNodeCompletionEvidence(simNode, failedSignals);
    expect(failedVerdict.satisfied).toBe(false);
    expect(failedVerdict.missingReason).toContain('尚未达标');

    const belowTargetSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [],
        stepAttempts: [{ experimentKey: 'destroyer', stepKey: 'step-01', status: 'below_target' }],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(simNode, belowTargetSignals).satisfied).toBe(true);
    expect(belowTargetSignals.failedVesselStepIds).not.toContain('sim:destroyer:step-01');

    const passedSignals = computeSignalSnapshotFromEvidence(
      'stu-1',
      {
        handoutProgress: [],
        stepAttempts: [{ experimentKey: 'destroyer', stepKey: 'step-01', status: 'scored' }],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(simNode, passedSignals).satisfied).toBe(true);
  });

  it('verifies interactive_course, adaptive_quiz, and interactive_tool against real platform evidence', () => {
    const courseNode: PathNodeV2 = {
      ...makeHandoutNode(),
      nodeId: 'course:unit-1-1-see-the-full-picture',
      assetId: 'course:unit-1-1-see-the-full-picture',
      kind: 'interactive_course',
      hasLab: false,
      quickChecks: [],
    };
    const quizNode: PathNodeV2 = {
      ...makeHandoutNode(),
      nodeId: 'tool:adaptive-practice',
      assetId: 'tool:adaptive-practice',
      kind: 'adaptive_quiz',
      skillUnitIds: ['su-time-domain'],
      hasLab: false,
      quickChecks: [],
    };
    const toolNode: PathNodeV2 = {
      ...makeHandoutNode(),
      nodeId: 'tool:pid-simulator',
      assetId: 'tool:pid-simulator',
      kind: 'interactive_tool',
      hasLab: false,
      quickChecks: [],
    };

    const emptySignals = computeSignalSnapshotFromEvidence(
      'stu-empty',
      {
        handoutProgress: [],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(courseNode, emptySignals).satisfied).toBe(false);
    expect(verifyNodeCompletionEvidence(quizNode, emptySignals).satisfied).toBe(false);
    expect(verifyNodeCompletionEvidence(toolNode, emptySignals).satisfied).toBe(false);

    const activeSignals = computeSignalSnapshotFromEvidence(
      'stu-active',
      {
        handoutProgress: [],
        stepAttempts: [],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [
          { isCorrect: true, knowledgeTags: ['超调量'], domains: ['time-domain-analysis'] },
          { isCorrect: false, knowledgeTags: ['超调量'], domains: ['time-domain-analysis'] },
          { isCorrect: true, knowledgeTags: ['相位裕度'], domains: ['frequency-domain-analysis'] },
        ],
        wrongAttributions: [],
        courseLessonKeys: ['unit-1-1-see-the-full-picture'],
        toolResourceKeys: ['pid-simulator'],
      },
      pbg,
      index,
    );
    expect(verifyNodeCompletionEvidence(courseNode, activeSignals).satisfied).toBe(true);
    expect(verifyNodeCompletionEvidence(quizNode, activeSignals).satisfied).toBe(true);
    expect(verifyNodeCompletionEvidence(toolNode, activeSignals).satisfied).toBe(true);
  });

  it('normalizes real DB StepSubmissionAttempt keys across all 7 vessels (<courseKey>:<ref> + <courseKey>-step-<seq>)', () => {
    expect(resolveVesselKeyFromExperimentKey('destroyer:23c34070-5747-40c9-8522-eef7b100dbba')).toBe('destroyer');
    expect(resolveVesselKeyFromExperimentKey('destroyer-course')).toBe('destroyer');
    expect(resolveVesselKeyFromExperimentKey('lng:320302dc-1111-2222-3333-444455556666')).toBe('lng');
    expect(resolveVesselKeyFromExperimentKey('dredger:c10c9e4c-1111-2222-3333-444455556666')).toBe('dredger');
    expect(resolveVesselKeyFromExperimentKey('unknown-key')).toBeUndefined();

    expect(normalizeVesselStepKey('destroyer-step-1')).toBe('step-01');
    expect(normalizeVesselStepKey('lng-step-20')).toBe('step-20');
    expect(normalizeVesselStepKey('dredger-step-14')).toBe('step-14');
    expect(normalizeVesselStepKey('step-03')).toBe('step-03');
    expect(normalizeVesselStepKey('5')).toBe('step-05');
    expect(normalizeVesselStepKey('bad-step-99')).toBeNull();

    const simNode = makeSimNode();
    const realDbSignals = computeSignalSnapshotFromEvidence(
      'stu-db',
      {
        handoutProgress: [],
        stepAttempts: [
          {
            experimentKey: 'destroyer:23c34070-5747-40c9-8522-eef7b100dbba',
            stepKey: 'destroyer-step-1',
            status: 'submitted',
          },
          {
            experimentKey: 'lng:320302dc-1111-2222-3333-444455556666',
            stepKey: 'lng-step-02',
            status: 'model_mismatch',
          },
          {
            experimentKey: 'dredger:c10c9e4c-1111-2222-3333-444455556666',
            stepKey: 'dredger-step-16',
            status: 'below_target',
          },
        ],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );

    expect(realDbSignals.completedAssetIds).toContain('sim:destroyer:step-01');
    expect(realDbSignals.completedAssetIds).toContain('sim:dredger:step-16');
    expect(realDbSignals.failedVesselStepIds).toContain('sim:lng:step-02');
    expect(verifyNodeCompletionEvidence(simNode, realDbSignals).satisfied).toBe(true);
  });
});
