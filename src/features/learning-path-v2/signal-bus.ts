import { prisma } from '@/lib/prisma';
import {
  buildWindowedLearnerPortraitReadModel,
  isLearningFactInClassWindow,
} from '@/lib/data-governance/cumulative-portrait-read-model';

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
    completedBlockIds?: string[];
    activeReadSeconds?: number;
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
  courseLessonKeys?: string[];
  toolResourceKeys?: string[];
  portraitEvidenceCount?: number;
}

const EXPERIMENT_TO_VESSEL: Record<string, VesselKey> = {
  destroyer: 'destroyer',
  'destroyer-course': 'destroyer',
  'exp-01-055-heading': 'destroyer',
  'destroyer-055': 'destroyer',
  lng: 'lng',
  'lng-course': 'lng',
  'exp-02-lng-berthing': 'lng',
  'lng-changheng': 'lng',
  container: 'container',
  'container-course': 'container',
  'exp-03-container-schedule': 'container',
  'container-msc': 'container',
  cruise: 'cruise',
  'cruise-course': 'cruise',
  'exp-04-cruise-comfort': 'cruise',
  'cruise-adora': 'cruise',
  drilling: 'drilling',
  'drilling-course': 'drilling',
  'exp-05-981-dp': 'drilling',
  'semisub-981': 'drilling',
  icebreaker: 'icebreaker',
  'icebreaker-course': 'icebreaker',
  'exp-06-xuelong2-ice': 'icebreaker',
  'icebreaker-xuelong2': 'icebreaker',
  dredger: 'dredger',
  'dredger-course': 'dredger',
  'exp-07-tianjing-dredging': 'dredger',
  'dredger-tianjing': 'dredger',
};

export function resolveVesselKeyFromExperimentKey(experimentKey: string): VesselKey | undefined {
  const trimmed = experimentKey.trim();
  if (!trimmed) return undefined;
  const direct = EXPERIMENT_TO_VESSEL[trimmed];
  if (direct) return direct;
  const prefix = trimmed.split(':')[0]?.trim();
  return prefix ? EXPERIMENT_TO_VESSEL[prefix] : undefined;
}

export function normalizeVesselStepKey(stepKey: string): string | null {
  const trimmed = stepKey.trim();
  if (!trimmed) return null;
  const match = /(?:^|step-?)(\d+)$/i.exec(trimmed);
  if (!match) return null;
  const seq = Number(match[1]);
  if (!Number.isInteger(seq) || seq < 1 || seq > 20) return null;
  return `step-${String(seq).padStart(2, '0')}`;
}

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
  const verifiedHandoutSectionKeys = new Set<string>();
  const interactedHandoutSectionKeys = new Set<string>();
  const completedCourseLessonIds = new Set<string>();
  const completedToolSlugs = new Set<string>();
  const answeredSkillCounts: Record<string, number> = {};

  const assetById = new Map(index.assets.map((asset) => [asset.id, asset]));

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
    const blocks = prog.completedBlockIds ?? [];
    const lessonVerifiedAnchors = new Set<string>();
    const lessonInteractedAnchors = new Set<string>();

    for (const blockId of blocks) {
      if (blockId.startsWith('section-complete:')) {
        const anchor = blockId.slice('section-complete:'.length);
        if (anchor) {
          const sectionKey = `${prog.lessonId}#${anchor}`;
          verifiedHandoutSectionKeys.add(sectionKey);
          lessonVerifiedAnchors.add(anchor);
        }
      } else if (blockId.startsWith('section-interact:')) {
        const anchor = blockId.slice('section-interact:'.length);
        if (anchor) {
          const sectionKey = `${prog.lessonId}#${anchor}`;
          interactedHandoutSectionKeys.add(sectionKey);
          lessonInteractedAnchors.add(anchor);
        }
      }
    }

    // 兼容历史数据：无 section-complete 标记但累计有效驻留 >=12s 且讲义进度 >=35% 时，认作历史精读完成
    if (
      lessonVerifiedAnchors.size === 0 &&
      (prog.activeReadSeconds ?? 0) >= 12 &&
      prog.completionPercent >= 35
    ) {
      for (const anchor of prog.readSectionAnchors) {
        const sectionKey = `${prog.lessonId}#${anchor}`;
        verifiedHandoutSectionKeys.add(sectionKey);
        lessonVerifiedAnchors.add(anchor);
      }
    }

    const lessonHasInteraction = prog.labInteractCount > 0 || prog.quickCheckCompletedCount > 0;
    for (const anchor of prog.readSectionAnchors) {
      const sectionKey = `${prog.lessonId}#${anchor}`;
      const assetId = `handout:${sectionKey}`;
      const asset = assetById.get(assetId);
      const needsInteraction = Boolean(
        asset?.hasLab || (asset?.quickChecks && asset.quickChecks.length > 0),
      );
      if (lessonHasInteraction && lessonVerifiedAnchors.has(anchor)) {
        interactedHandoutSectionKeys.add(sectionKey);
        lessonInteractedAnchors.add(anchor);
      }
      const isSectionVerified =
        lessonVerifiedAnchors.has(anchor) &&
        (!needsInteraction || lessonInteractedAnchors.has(anchor) || lessonHasInteraction);
      if (isSectionVerified) {
        completedAssetIds.add(assetId);
      }
      for (const skillId of anchorToSkill.get(sectionKey) ?? []) {
        const b = buckets.get(skillId);
        if (!b) continue;
        b.readSectionKeys.add(sectionKey);
        const weight = isSectionVerified ? 1.0 : 0.35;
        b.posWeight += weight;
        b.totalWeight += weight;
        b.evidenceCount += 1;
      }
      totalEvidenceCount += isSectionVerified ? 1 : 0;
    }

    for (const anchor of lessonVerifiedAnchors) {
      const sectionKey = `${prog.lessonId}#${anchor}`;
      const assetId = `handout:${sectionKey}`;
      const asset = assetById.get(assetId);
      const needsInteraction = Boolean(
        asset?.hasLab || (asset?.quickChecks && asset.quickChecks.length > 0),
      );
      if (!needsInteraction || lessonInteractedAnchors.has(anchor) || lessonHasInteraction) {
        completedAssetIds.add(assetId);
        if (lessonHasInteraction) interactedHandoutSectionKeys.add(sectionKey);
      }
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
    const vesselKey = resolveVesselKeyFromExperimentKey(attempt.experimentKey);
    if (!vesselKey) continue;
    const normalizedStepKey = normalizeVesselStepKey(attempt.stepKey);
    if (!normalizedStepKey) continue;
    const nodeId = `sim:${vesselKey}:${normalizedStepKey}`;
    const stepMeta = stepMap.get(nodeId);
    if (!stepMeta) continue;
    const passed = attempt.status === 'scored' || attempt.status === 'submitted';
    const belowTarget = attempt.status === 'below_target';
    const failed = ['model_mismatch', 'invalid_run'].includes(attempt.status);
    if (passed || belowTarget) completedAssetIds.add(nodeId);
    if (failed) failedVesselStepIds.add(nodeId);

    for (const skillId of stepMeta.skillUnitIds) {
      const b = buckets.get(skillId);
      if (!b) continue;
      b.evidenceCount += 1;
      b.totalWeight += 1.5;
      if (passed) {
        b.posWeight += 1.5;
        b.completedStepIds.add(nodeId);
      } else if (belowTarget) {
        b.posWeight += 1.5 * 0.75;
        b.completedStepIds.add(nodeId);
        b.weakReasons.add(`实船步骤「${stepMeta.title}」性能或约束指标仍有优化空间`);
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
      answeredSkillCounts[skillId] = (answeredSkillCounts[skillId] ?? 0) + 1;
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

  for (const rawKey of raw.courseLessonKeys ?? []) {
    const trimmed = rawKey.trim();
    if (!trimmed) continue;
    completedCourseLessonIds.add(trimmed);
  }
  for (const rawTool of raw.toolResourceKeys ?? []) {
    const trimmed = rawTool.trim();
    if (!trimmed) continue;
    completedToolSlugs.add(trimmed);
  }
  for (const asset of index.assets) {
    if (asset.kind === 'interactive_course') {
      const slug = asset.id.startsWith('course:') ? asset.id.slice('course:'.length) : asset.id;
      const shortId = slug.match(/^unit-(\d+-\d+)/)?.[1] ?? '';
      if (completedCourseLessonIds.has(slug) || (shortId && completedCourseLessonIds.has(shortId))) {
        completedAssetIds.add(asset.id);
      }
    } else if (asset.kind === 'interactive_tool') {
      const slug = asset.id.startsWith('tool:') ? asset.id.slice('tool:'.length) : asset.id;
      if (completedToolSlugs.has(slug) || completedToolSlugs.has(asset.id)) {
        completedAssetIds.add(asset.id);
      }
    }
  }
  if (raw.assessmentAnswers.length >= 3) {
    completedAssetIds.add('tool:adaptive-practice');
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
    verifiedHandoutSectionKeys: [...verifiedHandoutSectionKeys],
    interactedHandoutSectionKeys: [...interactedHandoutSectionKeys],
    completedCourseLessonIds: [...completedCourseLessonIds],
    completedToolSlugs: [...completedToolSlugs],
    answeredSkillCounts,
    totalAdaptiveAnswers: raw.assessmentAnswers.length,
    failedVesselStepIds: [...failedVesselStepIds],
    failedSkillUnitIds: [...failedSkillUnitIds],
    skillSignals,
    computedAt: new Date().toISOString(),
  };
}

export interface CollectLearnerSignalsWindow {
  start: Date;
  end: Date;
  classId?: string;
  classSessionIds?: string[];
}

export async function collectLearnerSignals(
  userId: string,
  options?: { window?: CollectLearnerSignalsWindow },
): Promise<LearnerSignalSnapshot> {
  const window = options?.window;
  let resolvedClassSessionIds = window?.classSessionIds;
  if (window?.classId && !resolvedClassSessionIds) {
    const sessionRows = typeof prisma.classSession?.findMany === 'function'
      ? await prisma.classSession.findMany({
          where: { classId: window.classId },
          select: { id: true },
        })
      : [];
    resolvedClassSessionIds = Array.isArray(sessionRows)
      ? sessionRows.map((row) => row.id)
      : [];
  }
  const classSessionIdSet = new Set(resolvedClassSessionIds ?? []);
  const dateRange = window ? { gte: window.start, lte: window.end } : undefined;

  const [
    handoutProgress,
    stepAttempts,
    modelArtifactCount,
    comparisonArtifactCount,
    simReportCount,
    rawAnswers,
    wrongAttributions,
    portraitCurrent,
    windowedPortrait,
    courseStepResponses,
    interactionLogs,
    rawLearningFacts,
  ] = await Promise.all([
    prisma.handoutReadingProgress.findMany({
      where: {
        userId,
        ...(dateRange ? { lastReadAt: dateRange } : {}),
      },
      select: {
        lessonId: true,
        readSectionAnchors: true,
        completedBlockIds: true,
        activeReadSeconds: true,
        completionPercent: true,
        labInteractCount: true,
        quickCheckCompletedCount: true,
        quickCheckCorrectCount: true,
      },
    }),
    prisma.stepSubmissionAttempt.findMany({
      where: {
        userId,
        ...(dateRange ? { createdAt: dateRange } : {}),
      },
      select: { experimentKey: true, stepKey: true, status: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.studentModelArtifact.count({
      where: {
        userId,
        ...(dateRange ? { createdAt: dateRange } : {}),
      },
    }),
    prisma.comparisonArtifact.count({
      where: {
        userId,
        ...(dateRange ? { createdAt: dateRange } : {}),
      },
    }),
    prisma.virtualSimulationReport.count({
      where: {
        userId,
        ...(dateRange ? { createdAt: dateRange } : {}),
        ...(window?.classId
          ? { OR: [{ classId: window.classId }, { classId: null }] }
          : {}),
      },
    }),
    prisma.adaptiveAssessmentAnswer.findMany({
      where: {
        userId,
        ...(dateRange ? { answeredAt: dateRange } : {}),
      },
      orderBy: { answeredAt: 'desc' },
      take: 60,
      select: {
        isCorrect: true,
        questionRef: { select: { knowledgeTags: true, domains: true } },
      },
    }),
    prisma.wrongAnswerAttribution.findMany({
      where: {
        userId,
        ...(dateRange ? { createdAt: dateRange } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: { knowledgeNodeIds: true },
    }),
    window
      ? Promise.resolve(null)
      : prisma.learnerPortraitCurrentState.findUnique({
          where: { userId },
          include: { stateVersion: { select: { stateKind: true, confidence: true } } },
        }),
    window?.classId
      ? buildWindowedLearnerPortraitReadModel(prisma, {
          studentUserId: userId,
          classId: window.classId,
          windowStart: window.start,
          windowEnd: window.end,
          consumer: 'reviewer',
        })
      : Promise.resolve(null),
    prisma.studentStepResponse?.findMany({
      where: {
        userId,
        ...(dateRange ? { submittedAt: dateRange } : {}),
        ...(window?.classId ? { session: { classId: window.classId } } : {}),
      },
      select: { lessonKey: true },
      distinct: ['lessonKey'],
    }) ?? Promise.resolve([]),
    prisma.interactionLog?.findMany({
      where: {
        userId,
        eventType: { in: ['submit', 'complete', 'interact', 'param_change'] },
        ...(dateRange ? { createdAt: dateRange } : {}),
        ...(window?.classId
          ? resolvedClassSessionIds && resolvedClassSessionIds.length > 0
            ? { OR: [{ sessionId: null }, { sessionId: { in: resolvedClassSessionIds } }] }
            : { sessionId: null }
          : {}),
      },
      select: { lessonKey: true, resourceKey: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }) ?? Promise.resolve([]),
    prisma.learningFact?.findMany({
      where: {
        userId,
        outcome: { not: 'abandoned' },
        ...(dateRange ? { startedAt: dateRange } : {}),
        ...(window?.classId
          ? resolvedClassSessionIds && resolvedClassSessionIds.length > 0
            ? { OR: [{ sessionId: null }, { sessionId: { in: resolvedClassSessionIds } }] }
            : { sessionId: null }
          : {}),
      },
      select: {
        lessonId: true,
        factType: true,
        startedAt: true,
        sessionId: true,
        contextJson: true,
      },
      orderBy: { startedAt: 'desc' },
      take: 100,
    }) ?? Promise.resolve([]),
  ]);

  const learningFacts = window?.classId
    ? rawLearningFacts.filter((fact) =>
        fact.startedAt instanceof Date
          ? isLearningFactInClassWindow(fact, {
              classId: window.classId!,
              windowStart: window.start,
              windowEnd: window.end,
              classSessionIds: classSessionIdSet,
            })
          : true,
      )
    : rawLearningFacts;

  const portraitEvidenceCount = window
    ? (windowedPortrait?.stateKind === 'SNAPSHOT' ? 2 : 0)
    : (portraitCurrent?.stateVersion?.stateKind === 'SNAPSHOT' ? 2 : 0);

  const courseLessonKeys = Array.from(
    new Set([
      ...courseStepResponses.map((r) => r.lessonKey).filter((v): v is string => Boolean(v)),
      ...interactionLogs.map((l) => l.lessonKey).filter((v): v is string => Boolean(v)),
      ...learningFacts.map((f) => f.lessonId).filter((v): v is string => Boolean(v)),
    ]),
  );

  const toolResourceKeys = Array.from(
    new Set(
      interactionLogs.map((l) => l.resourceKey).filter((v): v is string => Boolean(v)),
    ),
  );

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
    courseLessonKeys,
    toolResourceKeys,
    portraitEvidenceCount,
  });
}
