import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '@/lib/prisma';
import {
  loadAllLessonRuntimeResourceCatalogEntries,
  type RuntimeLessonResourceCatalogEntry,
} from '@/lib/course-bundle';
import { getAllRegisteredResourceMetadata } from '@/lib/resource-registry-metadata';
import {
  loadAllTextbookStructureRuntimeCatalogEntries,
  loadAllTextbookStructureUnitProjections,
  type TextbookStructureRuntimeCatalogEntry,
  type TextbookStructureUnitProjection,
} from '@/lib/course-bundle';
import {
  buildResourceNodeRegistryFromTeachingResources,
  loadRuntimeResourceProjectionInputs,
} from '@/lib/teacher-resource-node-data';
import type { RegisteredResourceNodeInput, ResourceNodeRegistry } from '@/lib/resource-node-registry';
import {
  CONTROL_CORRECTION_GOAL_ID,
  isAdaptiveLearnerStateServiceEnabled,
  readLearnerState,
  type AdaptiveLearnerState,
  type AdaptiveLearnerStateRole,
  type MasteryEvidenceReference,
  type MasteryTraceabilityEntry,
} from '@/features/personalization/learner-state/public-api';
import { textbookStructureUnitsToLearningEvidenceCorpus } from './graph-center-evidence';
import {
  canReadGraphCenterClassOverlay,
  canReadGraphCenterLearnerOverlay,
  type GraphCenterClassOverlayInput,
  type GraphCenterLearnerOverlayInput,
  type ResourceFieldCompletionGraphSummary,
} from './graph-center';
import type { LearningEvidenceCorpusChunk } from './learning-evidence-rag-corpus';
import {
  hasClassEnrollmentWindowModel,
  listClassWindowRoster,
  parseFrozenStudentMeta,
  resolveTeacherClassStudentWindow,
  type WindowSnapshotRecord,
} from '@/lib/class-enrollment-window';
import {
  buildWindowedLearnerPortraitReadModel,
  isLearningFactInClassWindow,
  readPortraitFromFrozenWindowSnapshot,
  studentHasOutOfWindowFactsOrClosedHistory,
} from './cumulative-portrait-read-model';
import {
  teachingResourceWhereForGraphCenter,
  type GraphCenterViewerRole,
} from './graph-center-source-scope';

const RESOURCE_FIELD_COMPLETION_SUMMARY_PATH = path.join(
  process.cwd(),
  'course-content',
  'runtime',
  'resource-governance',
  'resource-field-completion-summary.json',
);

export interface GraphCenterCoverageSources {
  resourceRegistry: ResourceNodeRegistry;
  evidenceCorpus: LearningEvidenceCorpusChunk[];
  learnerOverlay?: GraphCenterLearnerOverlayInput;
  classOverlay?: GraphCenterClassOverlayInput;
  resourceFieldCompletionSummary?: ResourceFieldCompletionGraphSummary;
}

interface TeachingResourceForGraphCenter {
  id: string;
  title: string;
  displayName: string | null;
  description: string | null;
  type: string;
  registryId: string | null;
  content: string | null;
  category: string | null;
  teacherOnly: boolean | null;
  config: unknown;
  knowledgeNodes: Array<{
    id: string;
    name: string;
    resources: unknown;
    tags: string[];
  }>;
}

export async function buildGraphCenterCoverageSources(input: {
  viewerRole: GraphCenterViewerRole;
  viewerUserId?: string | null;
  requestedLearnerId?: string | null;
  requestedClassId?: string | null;
  windowRange?: { start: Date; end: Date; accessMode?: 'ACTIVE' | 'HISTORICAL' };
}): Promise<GraphCenterCoverageSources> {
  const [teachingResources, runtimeLessons, runtimeTextbooks, runtimeResourceProjections, textbookUnits, overlays] = await Promise.all([
    loadTeachingResourcesForGraphCenter(input.viewerRole, input.viewerUserId),
    loadAllLessonRuntimeResourceCatalogEntries().catch((): RuntimeLessonResourceCatalogEntry[] => []),
    loadAllTextbookStructureRuntimeCatalogEntries().catch((): TextbookStructureRuntimeCatalogEntry[] => []),
    loadRuntimeResourceProjectionInputs(),
    loadAllTextbookStructureUnitProjections().catch((): TextbookStructureUnitProjection[] => []),
    buildGraphCenterOverlaySources(input),
  ]);
  const registeredResources = getAllRegisteredResourceMetadata();

  return {
    resourceRegistry: buildResourceNodeRegistryFromTeachingResources(
      teachingResources,
      registeredResources as RegisteredResourceNodeInput[],
      runtimeLessons,
      runtimeTextbooks,
      runtimeResourceProjections,
    ),
    evidenceCorpus: textbookStructureUnitsToLearningEvidenceCorpus(textbookUnits),
    resourceFieldCompletionSummary: loadResourceFieldCompletionSummary(),
    ...overlays,
  };
}

function loadResourceFieldCompletionSummary(): ResourceFieldCompletionGraphSummary | undefined {
  try {
    if (!fs.existsSync(RESOURCE_FIELD_COMPLETION_SUMMARY_PATH)) return undefined;
    return JSON.parse(fs.readFileSync(RESOURCE_FIELD_COMPLETION_SUMMARY_PATH, 'utf8')) as ResourceFieldCompletionGraphSummary;
  } catch {
    return undefined;
  }
}

async function buildGraphCenterOverlaySources(input: {
  viewerRole: GraphCenterViewerRole;
  viewerUserId?: string | null;
  requestedLearnerId?: string | null;
  requestedClassId?: string | null;
  windowRange?: { start: Date; end: Date; accessMode?: 'ACTIVE' | 'HISTORICAL' };
}): Promise<Pick<GraphCenterCoverageSources, 'learnerOverlay' | 'classOverlay'>> {
  const viewerRole = normalizeLearnerStateRole(input.viewerRole);
  if (!viewerRole || !input.viewerUserId || !isAdaptiveLearnerStateServiceEnabled()) {
    return {};
  }

  const requestedLearnerId = normalizeRequestId(input.requestedLearnerId);
  const [learnerOverlay, classOverlay] = await Promise.all([
    buildLearnerOverlayInput({
      viewerRole,
      viewerUserId: input.viewerUserId,
      requestedLearnerId,
      requestedClassId: input.requestedClassId,
      windowRange: input.windowRange,
    }),
    requestedLearnerId
      ? Promise.resolve(undefined)
      : buildClassOverlayInput({
          viewerRole,
          viewerUserId: input.viewerUserId,
          requestedClassId: input.requestedClassId,
        }),
  ]);

  return {
    ...(learnerOverlay ? { learnerOverlay } : {}),
    ...(classOverlay ? { classOverlay } : {}),
  };
}

async function buildLearnerOverlayInput(input: {
  viewerRole: AdaptiveLearnerStateRole;
  viewerUserId: string;
  requestedLearnerId?: string | null;
  requestedClassId?: string | null;
  windowRange?: { start: Date; end: Date; accessMode?: 'ACTIVE' | 'HISTORICAL' };
}): Promise<GraphCenterLearnerOverlayInput | undefined> {
  const requestedLearnerId = input.viewerRole === 'student'
    ? normalizeRequestId(input.requestedLearnerId) ?? input.viewerUserId
    : normalizeRequestId(input.requestedLearnerId);
  if (!requestedLearnerId) return undefined;

  if (input.viewerRole === 'student' && requestedLearnerId !== input.viewerUserId) {
    return {
      state: null,
      requestedLearnerId,
      viewerRole: input.viewerRole,
      authorized: false,
    };
  }

  const requestedClassId = normalizeRequestId(input.requestedClassId);
  const scope = await resolveLearnerOverlayScope({
    viewerRole: input.viewerRole,
    viewerUserId: input.viewerUserId,
    requestedLearnerId,
    requestedClassId,
  });
  const authorized = canReadGraphCenterLearnerOverlay({
    viewerRole: input.viewerRole,
    viewerUserId: input.viewerUserId,
    requestedLearnerId,
    teacherLearnerIds: scope.teacherLearnerIds,
  });

  if (!authorized) {
    return {
      state: null,
      requestedLearnerId,
      viewerRole: input.viewerRole,
      authorized: false,
    };
  }

  const state = await readLearnerState({
    userId: requestedLearnerId,
    role: input.viewerRole,
    classId: scope.classId,
    goal: CONTROL_CORRECTION_GOAL_ID,
  });

  // 跨班级时间窗保护：若教师查看历史时间窗或存在窗外/历史跨班事实，必须把画像、掌握度、溯源与路径上下文一起裁剪到班级时间窗
  if (input.viewerRole === 'teacher' && scope.classId && scope.windowStart && scope.windowEnd) {
    const effectiveStart = input.windowRange?.start && input.windowRange.start > scope.windowStart
      ? input.windowRange.start
      : scope.windowStart;
    const effectiveEnd = input.windowRange?.end && input.windowRange.end < scope.windowEnd
      ? input.windowRange.end
      : scope.windowEnd;
    const accessMode = input.windowRange?.accessMode === 'HISTORICAL' || scope.accessMode === 'HISTORICAL'
      ? 'HISTORICAL'
      : 'ACTIVE';
    const clampedState = await resolveWindowedOverlayLearnerState({
      state,
      studentUserId: requestedLearnerId,
      classId: scope.classId,
      accessMode,
      windowStart: effectiveStart,
      windowEnd: effectiveEnd,
      snapshot: scope.snapshot ?? null,
    });
    return {
      state: clampedState,
      requestedLearnerId,
      classId: scope.classId,
      viewerRole: input.viewerRole,
      authorized: true,
    };
  }

  return {
    state,
    requestedLearnerId,
    classId: scope.classId,
    viewerRole: input.viewerRole,
    authorized: true,
  };
}

function isEvidenceRefWithinWindow(
  ref: MasteryEvidenceReference,
  windowStartMs: number,
  windowEndMs: number,
  allowedFactIds: ReadonlySet<string>,
  factScopeVerified: boolean,
): boolean {
  const ts = ref.evidenceAt ? Date.parse(ref.evidenceAt) : NaN;
  if (!Number.isFinite(ts) || ts < windowStartMs || ts > windowEndMs) {
    return false;
  }
  const sourceType = String(ref.sourceType);
  if (sourceType === 'LearningFact' || sourceType === 'learning-fact') {
    if (factScopeVerified && !allowedFactIds.has(ref.sourceId)) {
      return false;
    }
  }
  return true;
}

function normalizeFactScoreToUnit(fact: { score?: number | null; outcome?: string | null }): number | null {
  if (typeof fact.score === 'number' && Number.isFinite(fact.score)) {
    const scaled = fact.score > 1 ? fact.score / 100 : fact.score;
    return Math.min(1, Math.max(0, Math.round(scaled * 100) / 100));
  }
  if (fact.outcome === 'success') return 1;
  if (fact.outcome === 'partial') return 0.5;
  if (fact.outcome === 'failure' || fact.outcome === 'abandoned') return 0;
  return null;
}

function recomputeWindowMasteryFromEvidence(
  keptRefs: readonly MasteryEvidenceReference[],
  factScoresById: ReadonlyMap<string, number>,
  frozenProgressByNodeId: ReadonlyMap<string, number>,
  targetId: string,
): { masteryLevel: number | null; confidence: number; recomputed: boolean } {
  const scores: number[] = [];
  for (const ref of keptRefs) {
    const score = factScoresById.get(ref.sourceId);
    if (score !== undefined) {
      scores.push(score);
    }
  }
  if (scores.length > 0) {
    const avg = scores.reduce((sum, v) => sum + v, 0) / scores.length;
    const masteryLevel = Math.min(1, Math.max(0, Math.round(avg * 100) / 100));
    const confidence = Math.min(0.85, Math.round((0.35 + 0.12 * scores.length) * 100) / 100);
    return { masteryLevel, confidence, recomputed: true };
  }
  const frozenProgress = frozenProgressByNodeId.get(targetId);
  if (frozenProgress !== undefined) {
    return {
      masteryLevel: Math.min(1, Math.max(0, Math.round((frozenProgress / 100) * 100) / 100)),
      confidence: 0.6,
      recomputed: true,
    };
  }
  return { masteryLevel: null, confidence: 0, recomputed: false };
}

function clampTraceabilityTargetMap(
  targets: Record<string, MasteryTraceabilityEntry> | undefined,
  windowStartMs: number,
  windowEndMs: number,
  allowedFactIds: ReadonlySet<string>,
  factScopeVerified: boolean,
  hasWindowSnapshotEvidence: boolean,
  factScoresById: ReadonlyMap<string, number>,
  frozenProgressByNodeId: ReadonlyMap<string, number>,
  hasOutOfWindowActivity: boolean,
): Record<string, MasteryTraceabilityEntry> {
  if (!targets) return {};
  const result: Record<string, MasteryTraceabilityEntry> = {};
  for (const [key, entry] of Object.entries(targets)) {
    const rawRefs = Array.isArray(entry.supportingEvidenceRefs) ? entry.supportingEvidenceRefs : [];
    const keptRefs = rawRefs.filter((ref) =>
      isEvidenceRefWithinWindow(ref, windowStartMs, windowEndMs, allowedFactIds, factScopeVerified),
    );
    if (rawRefs.length > 0 && keptRefs.length === 0) {
      continue;
    }
    if (rawRefs.length === 0 && !hasWindowSnapshotEvidence) {
      continue;
    }
    const refsTrimmed = keptRefs.length < rawRefs.length;
    if (refsTrimmed || hasOutOfWindowActivity) {
      const recomputed = recomputeWindowMasteryFromEvidence(
        keptRefs,
        factScoresById,
        frozenProgressByNodeId,
        entry.targetId || key,
      );
      const nextLimitations = [...(entry.limitations ?? [])];
      const marker = recomputed.recomputed ? 'window-clamped-recomputed' : 'window-mastery-unavailable';
      if (!nextLimitations.includes(marker)) {
        nextLimitations.push(marker);
      }
      result[key] = {
        ...entry,
        masteryLevel: recomputed.masteryLevel,
        confidence: recomputed.confidence,
        freshness: recomputed.recomputed ? 'partial' : 'missing',
        supportingEvidenceRefs: keptRefs,
        limitations: nextLimitations,
      };
      continue;
    }
    result[key] = {
      ...entry,
      supportingEvidenceRefs: keptRefs,
    };
  }
  return result;
}

async function resolveWindowedOverlayLearnerState(input: {
  state: AdaptiveLearnerState;
  studentUserId: string;
  classId: string;
  accessMode: 'ACTIVE' | 'HISTORICAL';
  windowStart: Date;
  windowEnd: Date;
  snapshot: WindowSnapshotRecord | null;
}): Promise<AdaptiveLearnerState> {
  const windowStartMs = input.windowStart.getTime();
  const windowEndMs = input.windowEnd.getTime();

  const snapshotEvidence = input.snapshot?.evidenceSummary && typeof input.snapshot.evidenceSummary === 'object'
    ? (input.snapshot.evidenceSummary as Record<string, unknown>)
    : null;
  const snapshotDim = input.snapshot?.dimensionScores && typeof input.snapshot.dimensionScores === 'object'
    ? (input.snapshot.dimensionScores as Record<string, unknown>)
    : null;
  const isIncompleteBackfillPlaceholder = Boolean(
    snapshotEvidence?.backfilledFromHistoricalSessions === true
    && !snapshotDim?.portraitPayload
    && snapshotEvidence?.factCount === undefined,
  );

  const [windowedPortrait, rawClassSessions, rawFacts, rawPaths, hasOutOfWindowActivity] = await Promise.all([
    input.accessMode === 'HISTORICAL' && input.snapshot && !isIncompleteBackfillPlaceholder
      ? Promise.resolve(readPortraitFromFrozenWindowSnapshot(input.snapshot, 'reviewer'))
      : buildWindowedLearnerPortraitReadModel(prisma, {
          studentUserId: input.studentUserId,
          classId: input.classId,
          windowStart: input.windowStart,
          windowEnd: input.windowEnd,
          consumer: 'reviewer',
        }),
    typeof prisma.classSession?.findMany === 'function'
      ? prisma.classSession.findMany({
          where: { classId: input.classId },
          select: { id: true },
        })
      : Promise.resolve([]),
    typeof prisma.learningFact?.findMany === 'function'
      ? prisma.learningFact.findMany({
          where: {
            userId: input.studentUserId,
            startedAt: { gte: input.windowStart, lte: input.windowEnd },
          },
          select: {
            id: true,
            startedAt: true,
            sessionId: true,
            contextJson: true,
            score: true,
            outcome: true,
          },
        })
      : Promise.resolve(undefined),
    typeof prisma.learningPath?.findMany === 'function'
      ? prisma.learningPath.findMany({
          where: {
            userId: input.studentUserId,
            OR: [{ classId: input.classId }, { classId: null }],
            createdAt: { gte: input.windowStart, lte: input.windowEnd },
          },
          select: {
            id: true,
            pathStatus: true,
            isBookmarked: true,
            goalId: true,
            currentNodeId: true,
            terminalValidation: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: 'desc' },
        })
      : Promise.resolve(undefined),
    input.accessMode === 'HISTORICAL'
      ? Promise.resolve(true)
      : studentHasOutOfWindowFactsOrClosedHistory(prisma, {
          studentUserId: input.studentUserId,
          classId: input.classId,
          windowStart: input.windowStart,
        }).catch(() => true),
  ]);

  const classSessionIdSet = new Set(
    (Array.isArray(rawClassSessions) ? rawClassSessions : []).map((session) => session.id),
  );
  const factScopeVerified = Array.isArray(rawFacts);
  const inWindowFacts = (Array.isArray(rawFacts) ? rawFacts : []).filter((fact) =>
    isLearningFactInClassWindow(fact, {
      classId: input.classId,
      windowStart: input.windowStart,
      windowEnd: input.windowEnd,
      classSessionIds: classSessionIdSet,
    }),
  );
  const allowedFactIds = new Set(inWindowFacts.map((fact) => fact.id));
  const factScoresById = new Map<string, number>();
  for (const fact of inWindowFacts) {
    const normalized = normalizeFactScoreToUnit(fact);
    if (normalized !== null) {
      factScoresById.set(fact.id, normalized);
    }
  }

  const frozenMeta = input.accessMode === 'HISTORICAL' && input.snapshot
    ? parseFrozenStudentMeta(input.snapshot.studentSnapshotMeta)
    : null;
  const frozenProgressByNodeId = new Map<string, number>();
  if (frozenMeta) {
    for (const kp of frozenMeta.knowledgeProgressSnapshot) {
      const kpTs = Date.parse(kp.lastVisited);
      if (Number.isFinite(kpTs) && kpTs >= windowStartMs && kpTs <= windowEndMs && kp.progress > 0) {
        frozenProgressByNodeId.set(kp.nodeId, kp.progress);
      }
    }
  }

  const hasWindowSnapshotEvidence =
    windowedPortrait.stateKind === 'SNAPSHOT' && windowedPortrait.payload !== null;

  const clampedTags: AdaptiveLearnerState['knowledgeMastery']['tags'] = {};
  for (const [tag, entry] of Object.entries(input.state.knowledgeMastery?.tags ?? {})) {
    const rawRefs = Array.isArray(entry.supportingEvidenceRefs) ? entry.supportingEvidenceRefs : null;
    if (rawRefs && rawRefs.length > 0) {
      const keptRefs = rawRefs.filter((ref) =>
        isEvidenceRefWithinWindow(ref, windowStartMs, windowEndMs, allowedFactIds, factScopeVerified),
      );
      if (keptRefs.length === 0) continue;
      const latestTs = keptRefs
        .map((r) => (r.evidenceAt ? Date.parse(r.evidenceAt) : NaN))
        .filter((ts) => Number.isFinite(ts))
        .sort((a, b) => b - a)[0];
      const refsTrimmed = keptRefs.length < rawRefs.length;
      if (refsTrimmed || hasOutOfWindowActivity) {
        const recomputed = recomputeWindowMasteryFromEvidence(
          keptRefs,
          factScoresById,
          frozenProgressByNodeId,
          tag,
        );
        if (recomputed.masteryLevel === null) {
          // 无法仅凭授权窗口证据重算掌握度时，不得沿用全周期 posteriorMastery
          continue;
        }
        clampedTags[tag] = {
          ...entry,
          posteriorMastery: recomputed.masteryLevel,
          confidence: recomputed.confidence,
          evidenceCount: keptRefs.length,
          lastUpdatedAt: Number.isFinite(latestTs) ? new Date(latestTs).toISOString() : entry.lastUpdatedAt,
          supportingEvidenceRefs: keptRefs,
          limitations: [...new Set([...(entry.limitations ?? []), 'window-clamped-recomputed'])],
        };
        continue;
      }
      clampedTags[tag] = {
        ...entry,
        evidenceCount: keptRefs.length,
        lastUpdatedAt: Number.isFinite(latestTs) ? new Date(latestTs).toISOString() : entry.lastUpdatedAt,
        supportingEvidenceRefs: keptRefs,
      };
    } else if (!hasOutOfWindowActivity) {
      const ts = entry.lastUpdatedAt ? Date.parse(entry.lastUpdatedAt) : NaN;
      if (hasWindowSnapshotEvidence && Number.isFinite(ts) && ts >= windowStartMs && ts <= windowEndMs) {
        clampedTags[tag] = entry;
      }
    }
  }

  if (frozenMeta) {
    for (const kp of frozenMeta.knowledgeProgressSnapshot) {
      const kpTs = Date.parse(kp.lastVisited);
      if (
        Number.isFinite(kpTs)
        && kpTs >= windowStartMs
        && kpTs <= windowEndMs
        && kp.progress > 0
        && !clampedTags[kp.nodeId]
      ) {
        clampedTags[kp.nodeId] = {
          posteriorMastery: Math.min(1, Math.max(0, Math.round((kp.progress / 100) * 100) / 100)),
          confidence: 0.6,
          evidenceCount: 1,
          source: 'adaptive-assessment',
          algorithmVersion: 'window-snapshot.v1',
          lastUpdatedAt: kp.lastVisited,
          freshness: 'current',
          limitations: ['frozen-window-snapshot'],
        };
      }
    }
  }

  const clampedKnowledgeTargets = clampTraceabilityTargetMap(
    input.state.masteryTraceability?.knowledgeTargets,
    windowStartMs,
    windowEndMs,
    allowedFactIds,
    factScopeVerified,
    hasWindowSnapshotEvidence,
    factScoresById,
    frozenProgressByNodeId,
    hasOutOfWindowActivity,
  );
  const clampedCapabilityTargets = clampTraceabilityTargetMap(
    input.state.masteryTraceability?.capabilityTargets,
    windowStartMs,
    windowEndMs,
    allowedFactIds,
    factScopeVerified,
    hasWindowSnapshotEvidence,
    factScoresById,
    frozenProgressByNodeId,
    hasOutOfWindowActivity,
  );

  const clampedRisks = frozenMeta
    ? frozenMeta.riskFlagsSnapshot
        .filter((flag) => !flag.isResolved)
        .map((flag) => ({
          type: flag.flagType,
          severity: flag.severity,
          description: flag.description,
          triggeredAt: flag.triggeredAt,
        }))
    : (input.state.risks?.activeFlags ?? []).filter((flag) => {
        const ts = Date.parse(flag.triggeredAt);
        return Number.isFinite(ts) && ts >= windowStartMs && ts <= windowEndMs;
      });

  const windowPaths = (Array.isArray(rawPaths) ? rawPaths : []).filter(
    (p) => input.accessMode !== 'HISTORICAL' || (p.updatedAt instanceof Date && p.updatedAt.getTime() <= windowEndMs),
  );
  const windowPathIds = new Set(windowPaths.map((p) => p.id));
  const currentActivePath = input.state.pathContext?.activeControlCorrectionPath;
  const keepActivePath = Boolean(
    currentActivePath?.pathId
    && windowPathIds.has(currentActivePath.pathId),
  );
  const matchedActiveControlPath = keepActivePath
    ? currentActivePath
    : (() => {
        const candidate = windowPaths.find(
          (p) => p.goalId === CONTROL_CORRECTION_GOAL_ID && p.pathStatus === 'active',
        );
        if (!candidate) {
          return {
            state: 'none' as const,
            pathId: null,
            status: null,
            currentNodeId: null,
            terminalValidationState: null,
            lowConfidenceMarkers: [],
          };
        }
        return {
          state: 'active' as const,
          pathId: candidate.id,
          status: candidate.pathStatus,
          currentNodeId: candidate.currentNodeId ?? null,
          terminalValidationState: null,
          lowConfidenceMarkers: [],
        };
      })();

  return {
    ...input.state,
    roleScope: {
      ...input.state.roleScope,
      classId: input.classId,
    },
    primaryPortrait: windowedPortrait.stateKind === 'SNAPSHOT' ? windowedPortrait.payload : null,
    primaryPortraitState: windowedPortrait.stateKind,
    primaryPortraitAvailability: windowedPortrait.availabilityReason,
    knowledgeMastery: {
      coverage: Object.keys(clampedTags).length > 0 ? 'available' : 'missing',
      tags: clampedTags,
    },
    masteryTraceability: {
      knowledgeTargets: clampedKnowledgeTargets,
      capabilityTargets: clampedCapabilityTargets,
    },
    pathContext: {
      activePathCount: windowPaths.filter((p) => p.pathStatus === 'active').length,
      bookmarkedPathCount: windowPaths.filter((p) => Boolean(p.isBookmarked)).length,
      recentPathIds: windowPaths.map((p) => p.id).slice(0, 10),
      activeControlCorrectionPath: matchedActiveControlPath,
      statusMarkers: windowPaths.length > 0 ? ['available'] : ['missing'],
    },
    risks: {
      ...input.state.risks,
      activeFlags: clampedRisks,
    },
  };
}

async function resolveLearnerOverlayScope(input: {
  viewerRole: AdaptiveLearnerStateRole;
  viewerUserId: string;
  requestedLearnerId: string;
  requestedClassId: string | null;
}): Promise<{
  classId: string | null;
  teacherLearnerIds?: string[];
  accessMode?: 'ACTIVE' | 'HISTORICAL';
  windowStart?: Date;
  windowEnd?: Date;
  snapshot?: any;
}> {
  if (input.viewerRole === 'student') {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: input.viewerUserId },
      select: { classId: true },
    });
    return { classId: profile?.classId ?? null };
  }

  if (input.viewerRole === 'teacher') {
    if (!input.requestedClassId) return { classId: null, teacherLearnerIds: [] };
    if (hasClassEnrollmentWindowModel(prisma)) {
      const access = await resolveTeacherClassStudentWindow(prisma, {
        actorId: input.viewerUserId,
        actorRole: 'TEACHER',
        classId: input.requestedClassId,
        studentId: input.requestedLearnerId,
      });
      if (!access.ok) {
        return { classId: null, teacherLearnerIds: [] };
      }
      return {
        classId: input.requestedClassId,
        teacherLearnerIds: [input.requestedLearnerId],
        accessMode: access.accessMode,
        windowStart: access.windowStart,
        windowEnd: access.windowEnd,
        snapshot: access.snapshot,
      };
    }
    const classData = await prisma.class.findUnique({
      where: { id: input.requestedClassId },
      select: { id: true, teacherId: true },
    });
    if (classData?.teacherId !== input.viewerUserId) {
      return { classId: null, teacherLearnerIds: [] };
    }

    const studentProfile = await prisma.studentProfile.findFirst({
      where: {
        userId: input.requestedLearnerId,
        classId: input.requestedClassId,
      },
      select: { userId: true, classId: true },
    });
    const authorized = Boolean(studentProfile);
    return {
      classId: authorized ? input.requestedClassId : null,
      teacherLearnerIds: authorized ? [input.requestedLearnerId] : [],
    };
  }

  const profile = input.requestedClassId
    ? await prisma.studentProfile.findFirst({
        where: {
          userId: input.requestedLearnerId,
          classId: input.requestedClassId,
        },
        select: { classId: true },
      })
    : await prisma.studentProfile.findUnique({
        where: { userId: input.requestedLearnerId },
        select: { classId: true },
      });
  return { classId: profile?.classId ?? input.requestedClassId };
}

async function buildClassOverlayInput(input: {
  viewerRole: AdaptiveLearnerStateRole;
  viewerUserId: string;
  requestedClassId?: string | null;
}): Promise<GraphCenterClassOverlayInput | undefined> {
  const requestedClassId = normalizeRequestId(input.requestedClassId);
  if (!requestedClassId || input.viewerRole === 'student') return undefined;

  const classData = await prisma.class.findUnique({
    where: { id: requestedClassId },
    select: { id: true, teacherId: true, isActive: true },
  });
  const teacherClassIds = classData?.teacherId === input.viewerUserId ? [requestedClassId] : [];
  const authorized = Boolean(classData) && canReadGraphCenterClassOverlay({
    viewerRole: input.viewerRole,
    requestedClassId,
    teacherClassIds,
  });

  if (!classData || !authorized) {
    return {
      classId: requestedClassId,
      viewerRole: input.viewerRole,
      authorized: false,
      learnerStates: [],
    };
  }

  const roster = await listClassWindowRoster(prisma, requestedClassId, {
    includeHistorical: classData.isActive === false,
  });
  const now = new Date();
  const learnerStates = await Promise.all(
    roster.map(async (student) => {
      const rawState = await readLearnerState({
        userId: student.userId,
        role: input.viewerRole,
        classId: requestedClassId,
        goal: CONTROL_CORRECTION_GOAL_ID,
      });
      return resolveWindowedOverlayLearnerState({
        state: rawState,
        studentUserId: student.userId,
        classId: requestedClassId,
        accessMode: student.accessMode,
        windowStart: student.joinedAt,
        windowEnd: student.leftAt ?? now,
        snapshot: student.snapshot,
      });
    }),
  );

  return {
    classId: requestedClassId,
    viewerRole: input.viewerRole,
    authorized: true,
    learnerStates,
  };
}

function normalizeLearnerStateRole(role: GraphCenterViewerRole): AdaptiveLearnerStateRole | null {
  if (role === 'ADMIN') return 'admin';
  if (role === 'TEACHER') return 'teacher';
  if (role === 'STUDENT') return 'student';
  return null;
}

function normalizeRequestId(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function loadTeachingResourcesForGraphCenter(
  viewerRole: GraphCenterViewerRole,
  viewerUserId?: string | null,
): Promise<TeachingResourceForGraphCenter[]> {
  const where = teachingResourceWhereForGraphCenter(viewerRole, viewerUserId);
  if (where === null) return [];
  return prisma.teachingResource.findMany({
    where,
    include: {
      knowledgeNodes: {
        select: {
          id: true,
          name: true,
          resources: true,
          tags: true,
        },
      },
    },
    orderBy: [{ category: 'asc' }, { displayOrder: 'asc' }, { title: 'asc' }],
  }) as Promise<TeachingResourceForGraphCenter[]>;
}
