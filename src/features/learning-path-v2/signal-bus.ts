import { prisma } from '@/lib/prisma';

import { loadPathAssetIndex, loadPbg } from './index-loader';
import type {
  ColdStartStage,
  LearnerSignalSnapshot,
  PathAssetIndex,
  PedagogicalBackboneGraph,
  SkillUnitSignal,
  VesselKey,
} from './types';

export interface RawLearnerEvidenceInput {
  handoutProgress: Array<{
    lessonId: string;
    readSectionAnchors: string[];
    completionPercent: number;
    labInteractCount: number;
    quickCheckCompletedCount: number;
    quickCheckCorrectCount: number;
  }>;
  stepAttempts: Array<{
    experimentKey: string;
    stepKey: string;
    status: string;
  }>;
  modelArtifactCount: number;
  comparisonArtifactCount: number;
  simReportCount: number;
  assessmentAnswers: Array<{
    isCorrect: boolean;
    knowledgeTags: string[];
    domains: string[];
  }>;
  wrongAttributions: Array<{
    knowledgeNodeIds: string[];
  }>;
  portraitEvidenceCount?: number;
}

const EXPERIMENT_TO_VESSEL: Record<string, VesselKey> = {
  destroyer: 'destroyer',
  'exp-01-055-heading': 'destroyer',
  'destroyer-055': 'destroyer',
  lng: 'lng',
  'exp-02-lng-berthing': 'lng',
  'lng-changheng': 'lng',
  container: 'container',
  'exp-03-container-schedule': 'container',
  'container-msc': 'container',
  cruise: 'cruise',
  'exp-04-cruise-comfort': 'cruise',
  'cruise-adora': 'cruise',
  drilling: 'drilling',
  'exp-05-981-dp': 'drilling',
  'semisub-981': 'drilling',
  icebreaker: 'icebreaker',
  'exp-06-xuelong2-ice': 'icebreaker',
  'icebreaker-xuelong2': 'icebreaker',
  dredger: 'dredger',
  'exp-07-tianjing-dredging': 'dredger',
  'dredger-tianjing': 'dredger',
};

function resolveSkillUnitsByTagOrDomain(
  tagOrDomain: string,
  pbg: PedagogicalBackboneGraph,
): string[] {
  if (pbg.actkgFolding[tagOrDomain]) {
    return [pbg.actkgFolding[tagOrDomain]];
  }
  const direct = pbg.skillUnits.find((unit) => unit.id === tagOrDomain);
  if (direct) return [direct.id];
  const lowered = tagOrDomain.toLowerCase();
  const matched = pbg.skillUnits.filter(
    (unit) =>
      unit.domainIds.some((d) => d.toLowerCase() === lowered) ||
      unit.tags.some((t) => lowered.includes(t.toLowerCase()) || t.toLowerCase().includes(lowered)) ||
      unit.title.toLowerCase().includes(lowered),
  );
  return matched.slice(0, 2).map((u) => u.id);
}

export function computeSignalSnapshotFromEvidence(
  userId: string,
  raw: RawLearnerEvidenceInput,
  pbg: PedagogicalBackboneGraph = loadPbg(),
  index: PathAssetIndex = loadPathAssetIndex(),
): LearnerSignalSnapshot {
  const buckets = new Map<
    string,
    {
      posWeight: number;
      totalWeight: number;
      evidenceCount: number;
      weakReasons: Set<string>;
      completedStepIds: Set<string>;
      failedStepIds: Set<string>;
      readSectionKeys: Set<string>;
    }
  >();

  for (const unit of pbg.skillUnits) {
    buckets.set(unit.id, {
      posWeight: 0,
      totalWeight: 0,
      evidenceCount: 0,
      weakReasons: new Set(),
      completedStepIds: new Set(),
      failedStepIds: new Set(),
      readSectionKeys: new Set(),
    });
  }

  const completedAssetIds = new Set<string>();
  const failedVesselStepIds = new Set<string>();

  const anchorToSkill = new Map<string, string[]>();
  for (const unit of pbg.skillUnits) {
    for (const anchorKey of unit.sectionAnchors) {
      const existing = anchorToSkill.get(anchorKey) ?? [];
      existing.push(unit.id);
      anchorToSkill.set(anchorKey, existing);
    }
  }

  let totalEvidenceCount =
    raw.modelArtifactCount +
    raw.comparisonArtifactCount +
    raw.simReportCount +
    (raw.portraitEvidenceCount ?? 0);

  // 1. Handout reading, quickchecks & micro-labs
  for (const prog of raw.handoutProgress) {
    for (const anchor of prog.readSectionAnchors) {
      const sectionKey = `${prog.lessonId}#${anchor}`;
      completedAssetIds.add(`handout:${sectionKey}`);
      for (const skillId of anchorToSkill.get(sectionKey) ?? []) {
        const b = buckets.get(skillId);
        if (!b) continue;
        b.readSectionKeys.add(sectionKey);
        b.posWeight += 1.0;
        b.totalWeight += 1.0;
        b.evidenceCount += 1;
      }
      totalEvidenceCount += 1;
    }

    if (prog.quickCheckCompletedCount > 0) {
      const lessonUnits = pbg.skillUnits.filter((u) => u.lessonIds.includes(prog.lessonId));
      const accuracy = prog.quickCheckCorrectCount / Math.max(1, prog.quickCheckCompletedCount);
      for (const u of lessonUnits.slice(0, 2)) {
        const b = buckets.get(u.id);
        if (!b) continue;
        b.posWeight += accuracy * prog.quickCheckCompletedCount;
        b.totalWeight += prog.quickCheckCompletedCount;
        b.evidenceCount += prog.quickCheckCompletedCount;
        if (accuracy < 0.65) {
          b.weakReasons.add(`讲义 ${prog.lessonId} 随堂测验掌握不牢`);
        }
      }
      totalEvidenceCount += prog.quickCheckCompletedCount;
    }

    if (prog.labInteractCount > 0) {
      totalEvidenceCount += Math.min(3, prog.labInteractCount);
    }
  }

  // 2. Vessel simulation 20-step attempts
  const stepMap = new Map(pbg.vesselSteps.map((s) => [s.id, s]));
  for (const attempt of raw.stepAttempts) {
    const vesselKey = EXPERIMENT_TO_VESSEL[attempt.experimentKey];
    if (!vesselKey) continue;
    const normalizedStepKey = attempt.stepKey.startsWith('step-')
      ? attempt.stepKey
      : `step-${String(Number(attempt.stepKey) || 1).padStart(2, '0')}`;
    const nodeId = `sim:${vesselKey}:${normalizedStepKey}`;
    const stepMeta = stepMap.get(nodeId);
    if (!stepMeta) continue;
    const passed = attempt.status === 'scored' || attempt.status === 'submitted';
    const failed = ['below_target', 'model_mismatch', 'invalid_run'].includes(attempt.status);
    if (passed) completedAssetIds.add(nodeId);
    if (failed) failedVesselStepIds.add(nodeId);

    for (const skillId of stepMeta.skillUnitIds) {
      const b = buckets.get(skillId);
      if (!b) continue;
      b.evidenceCount += 1;
      b.totalWeight += 1.5;
      if (passed) {
        b.posWeight += 1.5;
        b.completedStepIds.add(nodeId);
      } else if (failed) {
        b.failedStepIds.add(nodeId);
        b.weakReasons.add(`实船步骤「${stepMeta.title}」未达标`);
      }
    }
    totalEvidenceCount += 1;
  }

  // 3. Adaptive assessment answers & wrong attributions folded via actkgFolding
  for (const ans of raw.assessmentAnswers) {
    const matchedSkills = new Set<string>();
    for (const tag of [...ans.knowledgeTags, ...ans.domains]) {
      for (const sid of resolveSkillUnitsByTagOrDomain(tag, pbg)) {
        matchedSkills.add(sid);
      }
    }
    for (const skillId of matchedSkills) {
      const b = buckets.get(skillId);
      if (!b) continue;
      b.evidenceCount += 1;
      b.totalWeight += 1.2;
      if (ans.isCorrect) {
        b.posWeight += 1.2;
      } else {
        b.weakReasons.add('自适应练习题出现概念或计算失误');
      }
    }
    totalEvidenceCount += 1;
  }

  for (const attr of raw.wrongAttributions) {
    for (const nodeId of attr.knowledgeNodeIds) {
      const folded = pbg.actkgFolding[nodeId];
      if (!folded) continue;
      const b = buckets.get(folded);
      if (!b) continue;
      b.totalWeight += 1.0;
      b.evidenceCount += 1;
      b.weakReasons.add('错因归因提示需回头夯实前置模型');
    }
  }

  // Build final signals
  const skillSignals: Record<string, SkillUnitSignal> = {};
  const weaknessRanked: Array<{ id: string; score: number }> = [];
  const strongSkillUnitIds: string[] = [];
  const failedSkillUnitIds = new Set<string>();

  for (const unit of pbg.skillUnits) {
    const b = buckets.get(unit.id)!;
    const mastery =
      b.totalWeight > 0 ? Number((b.posWeight / b.totalWeight).toFixed(3)) : 0.45;
    const confidence = Math.min(1, Number((b.evidenceCount / 4).toFixed(3)));
    const hasFailure = b.failedStepIds.size > 0 || b.weakReasons.size > 0;
    const weaknessScore =
      b.evidenceCount === 0
        ? unit.coreTier === 'core'
          ? 0.35
          : 0.15
        : Number(
            ((1 - mastery) * 0.75 + (hasFailure ? 0.25 : 0)).toFixed(3),
          );

    if (b.failedStepIds.size > 0) {
      failedSkillUnitIds.add(unit.id);
    }
    if (b.evidenceCount >= 2 && mastery >= 0.8) {
      strongSkillUnitIds.push(unit.id);
    }
    if (b.evidenceCount > 0 && (mastery < 0.68 || hasFailure)) {
      weaknessRanked.push({ id: unit.id, score: weaknessScore });
    }

    skillSignals[unit.id] = {
      skillUnitId: unit.id,
      mastery,
      confidence,
      evidenceCount: b.evidenceCount,
      weaknessScore,
      weakReasons: [...b.weakReasons].slice(0, 3),
      completedStepIds: [...b.completedStepIds],
      failedStepIds: [...b.failedStepIds],
      readSectionKeys: [...b.readSectionKeys],
    };
  }

  weaknessRanked.sort((a, b) => b.score - a.score);
  const weakestSkillUnitIds =
    weaknessRanked.length > 0
      ? weaknessRanked.slice(0, 8).map((item) => item.id)
      : index.skillUnits
          .filter((unit) => unit.coreTier === 'core')
          .slice(0, 6)
          .map((unit) => unit.id);

  const coldStartStage: ColdStartStage =
    totalEvidenceCount < 3 ? 'cold' : totalEvidenceCount < 8 ? 'warming' : 'ready';

  return {
    userId,
    coldStartStage,
    totalEvidenceCount,
    weakestSkillUnitIds,
    strongSkillUnitIds,
    completedAssetIds: [...completedAssetIds],
    failedVesselStepIds: [...failedVesselStepIds],
    failedSkillUnitIds: [...failedSkillUnitIds],
    skillSignals,
    computedAt: new Date().toISOString(),
  };
}

export async function collectLearnerSignals(userId: string): Promise<LearnerSignalSnapshot> {
  const [
    handoutProgress,
    stepAttempts,
    modelArtifactCount,
    comparisonArtifactCount,
    simReportCount,
    rawAnswers,
    wrongAttributions,
    portraitCurrent,
  ] = await Promise.all([
    prisma.handoutReadingProgress.findMany({
      where: { userId },
      select: {
        lessonId: true,
        readSectionAnchors: true,
        completionPercent: true,
        labInteractCount: true,
        quickCheckCompletedCount: true,
        quickCheckCorrectCount: true,
      },
    }),
    prisma.stepSubmissionAttempt.findMany({
      where: { userId },
      select: { experimentKey: true, stepKey: true, status: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.studentModelArtifact.count({ where: { userId } }),
    prisma.comparisonArtifact.count({ where: { userId } }),
    prisma.virtualSimulationReport.count({ where: { userId } }),
    prisma.adaptiveAssessmentAnswer.findMany({
      where: { userId },
      orderBy: { answeredAt: 'desc' },
      take: 60,
      select: {
        isCorrect: true,
        questionRef: { select: { knowledgeTags: true, domains: true } },
      },
    }),
    prisma.wrongAnswerAttribution.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: { knowledgeNodeIds: true },
    }),
    prisma.learnerPortraitCurrentState.findUnique({
      where: { userId },
      include: { stateVersion: { select: { stateKind: true, confidence: true } } },
    }),
  ]);

  const portraitEvidenceCount =
    portraitCurrent?.stateVersion?.stateKind === 'SNAPSHOT' ? 2 : 0;

  return computeSignalSnapshotFromEvidence(userId, {
    handoutProgress,
    stepAttempts,
    modelArtifactCount,
    comparisonArtifactCount,
    simReportCount,
    assessmentAnswers: rawAnswers.map((row) => ({
      isCorrect: row.isCorrect,
      knowledgeTags: row.questionRef.knowledgeTags,
      domains: row.questionRef.domains,
    })),
    wrongAttributions,
    portraitEvidenceCount,
  });
}
