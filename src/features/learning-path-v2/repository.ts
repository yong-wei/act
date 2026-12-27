import type { Prisma } from '@prisma/client';

import { parseFrozenEvidenceSummary, parseFrozenStudentMeta } from '@/lib/class-enrollment-window';
import { resolveTeacherStudentPortraitAccess } from '@/lib/data-governance/portrait-reconciliation-access';
import { prisma } from '@/lib/prisma';

import {
  adoptEvolutionProposal,
  applyRemediationDetour,
  buildNextExtensionSuggestion,
  detectGentleSuffixEvolution,
  dismissEvolutionProposal,
} from './evolution';
import { loadPathAssetIndex, loadPbg } from './index-loader';
import {
  buildDeterministicPlan,
  computeSessionWindowNodeIds,
  findCurrentCursorNodeId,
  switchArchetypePreservingPrefix,
  type BuildPlanInput,
} from './planner';
import { computeSignalSnapshotFromEvidence, collectLearnerSignals } from './signal-bus';
import { describeNodeCompletionSpec, verifyNodeCompletionEvidence } from './completion-rules';
import type {
  LearnerSignalSnapshot,
  LearningPathPayloadV2,
  LlmPathNarrative,
  PathArchetype,
  SessionLensMinutes,
} from './types';

export const PLANNER_VERSION_V2 = 'act-path-v2';

export class EvidenceRequiredError extends Error {
  readonly statusCode = 422;

  constructor(message: string) {
    super(message);
    this.name = 'EvidenceRequiredError';
  }
}

export interface LearningPathRecordV2 {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  estimatedTime: number;
  goalId: string | null;
  plannerVersion: string | null;
  pathStatus: string;
  currentNodeId: string | null;
  payload: LearningPathPayloadV2;
  narrative: LlmPathNarrative | null;
  createdAt: string;
  updatedAt: string;
  progress: {
    completed: number;
    skipped: number;
    total: number;
    percent: number;
  };
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function resolveStatusScope(userRole: string): {
  isSandbox: boolean;
  allowedStatuses: string[];
  createStatus: 'active' | 'sandbox';
} {
  if (userRole === 'STUDENT') {
    return {
      isSandbox: false,
      allowedStatuses: ['active', 'completed', 'archived'],
      createStatus: 'active',
    };
  }
  return {
    isSandbox: true,
    allowedStatuses: ['sandbox', 'completed', 'archived'],
    createStatus: 'sandbox',
  };
}

function extractPayload(raw: unknown): LearningPathPayloadV2 | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<LearningPathPayloadV2>;
  if (candidate.schemaVersion !== 'act-path-v2' || !Array.isArray(candidate.nodes)) {
    return null;
  }
  return candidate as LearningPathPayloadV2;
}

function extractNarrative(raw: unknown): LlmPathNarrative | null {
  if (!raw || typeof raw !== 'object') return null;
  const holder = raw as { llmNarrative?: LlmPathNarrative | null };
  return holder.llmNarrative ?? null;
}

function summarizeRecord(row: {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  estimatedTime: number;
  goalId: string | null;
  plannerVersion: string | null;
  pathStatus: string;
  currentNodeId: string | null;
  pathPayload: unknown;
  explanationPayload: unknown;
  createdAt: Date;
  updatedAt: Date;
}): LearningPathRecordV2 | null {
  const payload = extractPayload(row.pathPayload);
  if (!payload) return null;
  const total = payload.nodes.length;
  const completed = payload.nodes.filter((n) => n.status === 'completed').length;
  const skipped = payload.nodes.filter((n) => n.status === 'skipped').length;
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    estimatedTime: row.estimatedTime,
    goalId: row.goalId,
    plannerVersion: row.plannerVersion,
    pathStatus: row.pathStatus,
    currentNodeId: row.currentNodeId,
    payload,
    narrative: extractNarrative(row.explanationPayload),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    progress: {
      completed,
      skipped,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    },
  };
}

function syncPayloadWithSignals(
  payload: LearningPathPayloadV2,
  signals: LearnerSignalSnapshot,
): { payload: LearningPathPayloadV2; changed: boolean } {
  let changed = false;
  const nextNodes = payload.nodes.map((node) => {
    const spec = describeNodeCompletionSpec(node);
    const enriched =
      node.completionMode === spec.completionMode &&
      node.scopeLabel === spec.scopeLabel &&
      node.completionRuleText === spec.completionRuleText
        ? node
        : {
            ...node,
            completionMode: spec.completionMode,
            scopeLabel: spec.scopeLabel,
            completionRuleText: spec.completionRuleText,
          };
    if (enriched !== node) {
      changed = true;
    }

    if (enriched.status !== 'completed') {
      const verdict = verifyNodeCompletionEvidence(enriched, signals);
      if (verdict.satisfied) {
        changed = true;
        return {
          ...enriched,
          status: 'completed' as const,
          completionEvidenceSummary: verdict.evidenceSummary ?? '已完成规定学习任务',
        };
      }
    }
    return enriched;
  });

  const nextCompletedIds = nextNodes
    .filter((n) => n.status === 'completed')
    .map((n) => n.nodeId);
  const nextSkippedIds = nextNodes
    .filter((n) => n.status === 'skipped')
    .map((n) => n.nodeId);

  const pbg = loadPbg();
  const index = loadPathAssetIndex();

  let synced: LearningPathPayloadV2 = {
    ...payload,
    nodes: nextNodes,
    completedNodeIds: nextCompletedIds,
    skippedNodeIds: nextSkippedIds,
    sessionWindowNodeIds: computeSessionWindowNodeIds(nextNodes, payload.sessionMinutes),
  };

  if (!synced.pendingEvolution) {
    const proposal = detectGentleSuffixEvolution(synced, pbg, index, signals);
    if (proposal) {
      synced.pendingEvolution = proposal;
      changed = true;
    }
  }

  const nextExtension = buildNextExtensionSuggestion(synced, pbg, signals);
  if (JSON.stringify(nextExtension) !== JSON.stringify(synced.nextExtensionSuggestion)) {
    synced.nextExtensionSuggestion = nextExtension;
    changed = true;
  }

  return { payload: synced, changed };
}

export async function listUserPathsV2(userId: string, userRole: string) {
  const { isSandbox, allowedStatuses } = resolveStatusScope(userRole);
  const [rows, signals] = await Promise.all([
    prisma.learningPath.findMany({
      where: {
        userId,
        plannerVersion: PLANNER_VERSION_V2,
        pathStatus: { in: allowedStatuses },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    collectLearnerSignals(userId),
  ]);

  const paths = rows
    .map((row) => summarizeRecord(row))
    .filter((item): item is LearningPathRecordV2 => item !== null);

  return { isSandbox, paths, signals };
}

export async function createPathV2(
  userId: string,
  userRole: string,
  input: BuildPlanInput,
): Promise<LearningPathRecordV2> {
  const { createStatus } = resolveStatusScope(userRole);
  const pbg = loadPbg();
  const index = loadPathAssetIndex();
  const signals = await collectLearnerSignals(userId);
  const planned = buildDeterministicPlan(input, pbg, index, signals);
  const currentNodeId = findCurrentCursorNodeId(planned.payload);
  const allDone = planned.payload.nodes.every(
    (n) => n.status === 'completed' || n.status === 'skipped',
  );
  if (allDone) {
    planned.payload.nextExtensionSuggestion = buildNextExtensionSuggestion(
      planned.payload,
      pbg,
      signals,
    );
  }

  let activeClassId: string | null = null;
  if (userRole === 'STUDENT') {
    if (typeof (prisma as unknown as { classEnrollmentWindow?: { findFirst?: unknown } }).classEnrollmentWindow?.findFirst === 'function') {
      const activeWin = await prisma.classEnrollmentWindow.findFirst({
        where: { studentUserId: userId, status: 'ACTIVE', leftAt: null },
        orderBy: [{ joinedAt: 'desc' }],
        select: { classId: true },
      });
      activeClassId = activeWin?.classId ?? null;
    }
    if (!activeClassId && typeof prisma.studentProfile?.findUnique === 'function') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId },
        select: { classId: true },
      });
      activeClassId = profile?.classId ?? null;
    }
  }

  const created = await prisma.learningPath.create({
    data: {
      userId,
      ...(activeClassId ? { classId: activeClassId } : {}),
      title: planned.title,
      description: planned.description,
      estimatedTime: planned.estimatedTime,
      goalId: planned.goalId,
      plannerVersion: PLANNER_VERSION_V2,
      pathStatus: createStatus,
      currentNodeId,
      nodeIds: asJson(planned.payload.nodes.map((n) => n.nodeId)),
      inputSnapshot: asJson(input),
      pathPayload: asJson(planned.payload),
      explanationPayload: asJson({ llmNarrative: null }),
    },
  });

  return summarizeRecord(created)!;
}

export async function getPathV2WithSync(
  pathId: string,
  userId: string,
): Promise<{ record: LearningPathRecordV2; signals: LearnerSignalSnapshot } | null> {
  const row = await prisma.learningPath.findFirst({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
  });
  if (!row) return null;
  const parsed = summarizeRecord(row);
  if (!parsed) return null;

  const signals = await collectLearnerSignals(userId);
  const { payload, changed } = syncPayloadWithSignals(parsed.payload, signals);
  const nextCursor = findCurrentCursorNodeId(payload);

  if (!changed && nextCursor === row.currentNodeId) {
    return { record: parsed, signals };
  }

  const isCompletedNow = payload.nodes.every(
    (n) => n.status === 'completed' || n.status === 'skipped',
  );
  const nextStatus =
    row.pathStatus === 'sandbox'
      ? 'sandbox'
      : isCompletedNow
        ? 'completed'
        : row.pathStatus;

  const updated = await prisma.learningPath.update({
    where: { id: row.id },
    data: {
      currentNodeId: nextCursor,
      pathStatus: nextStatus,
      nodeIds: asJson(payload.nodes.map((n) => n.nodeId)),
      pathPayload: asJson(payload),
    },
  });
  return { record: summarizeRecord(updated)!, signals };
}

export async function updatePathV2Settings(
  pathId: string,
  userId: string,
  userRole: string,
  patch: {
    archetype?: PathArchetype;
    sessionMinutes?: SessionLensMinutes;
    pathStatus?: 'active' | 'archived' | 'sandbox';
  },
): Promise<LearningPathRecordV2 | null> {
  const row = await prisma.learningPath.findFirst({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
  });
  if (!row) return null;
  const current = summarizeRecord(row);
  if (!current) return null;

  let nextPayload = current.payload;
  const signals = await collectLearnerSignals(userId);
  if (patch.archetype && patch.archetype !== current.payload.archetype) {
    nextPayload = switchArchetypePreservingPrefix(
      current.payload,
      patch.archetype,
      loadPbg(),
      loadPathAssetIndex(),
      signals,
    );
  }
  if (patch.sessionMinutes) {
    nextPayload = {
      ...nextPayload,
      sessionMinutes: patch.sessionMinutes,
      sessionWindowNodeIds: computeSessionWindowNodeIds(
        nextPayload.nodes,
        patch.sessionMinutes,
      ),
    };
  }

  const nextStatus =
    userRole === 'STUDENT'
      ? patch.pathStatus === 'archived'
        ? 'archived'
        : patch.pathStatus === 'active'
          ? 'active'
          : row.pathStatus
      : row.pathStatus === 'archived' && patch.pathStatus === 'sandbox'
        ? 'sandbox'
        : patch.pathStatus === 'archived'
          ? 'archived'
          : row.pathStatus;

  const nextCursor = findCurrentCursorNodeId(nextPayload);
  const updated = await prisma.learningPath.update({
    where: { id: row.id },
    data: {
      pathStatus: nextStatus,
      currentNodeId: nextCursor,
      estimatedTime: nextPayload.nodes.reduce((sum, n) => sum + n.estimatedMinutes, 0),
      nodeIds: asJson(nextPayload.nodes.map((n) => n.nodeId)),
      pathPayload: asJson(nextPayload),
      // Reset cached LLM narrative if archetype changed so background refreshes cleanly
      ...(patch.archetype ? { explanationPayload: asJson({ llmNarrative: null }) } : {}),
    },
  });
  return summarizeRecord(updated);
}

export async function recordNodeProgressV2(
  pathId: string,
  userId: string,
  userRole: string,
  nodeId: string,
  action: {
    action: 'start' | 'complete' | 'skip' | 'reopen' | 'quickcheck_wrong' | 'quickcheck_pass';
    reason?: string;
  },
): Promise<{
  record: LearningPathRecordV2;
  addedDetours: Array<{ nodeId: string; title: string }>;
} | null> {
  const row = await prisma.learningPath.findFirst({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
  });
  if (!row) return null;
  const current = summarizeRecord(row);
  if (!current) return null;

  let signals = await collectLearnerSignals(userId);
  const existingNode = current.payload.nodes.find((node) => node.nodeId === nodeId);
  if (!existingNode) return null;

  const spec = describeNodeCompletionSpec(existingNode);
  let evidenceSummary = existingNode.completionEvidenceSummary;

  if (action.action === 'complete') {
    const verdict = verifyNodeCompletionEvidence(existingNode, signals);
    if (spec.completionMode === 'evidence_required' && !verdict.satisfied) {
      throw new EvidenceRequiredError(verdict.missingReason);
    }
    evidenceSummary = verdict.satisfied
      ? verdict.evidenceSummary ?? '已完成规定学习任务'
      : '已按引导确认完成本补救微步';
  } else if (action.action === 'quickcheck_pass') {
    if (existingNode.kind === 'handout_section') {
      const rawKey = existingNode.assetId.startsWith('handout:')
        ? existingNode.assetId.slice('handout:'.length)
        : existingNode.assetId;
      const hashIdx = rawKey.indexOf('#');
      if (hashIdx > 0) {
        const lessonId = rawKey.slice(0, hashIdx);
        const anchor = rawKey.slice(hashIdx + 1);
        const existingHandout = await prisma.handoutReadingProgress.findUnique({
          where: { userId_lessonId: { userId, lessonId } },
          select: { readSectionAnchors: true, completedBlockIds: true },
        });
        const mergedBlocks = Array.from(
          new Set([
            ...(existingHandout?.completedBlockIds ?? []),
            `section-complete:${anchor}`,
            `section-interact:${anchor}`,
          ]),
        );
        const mergedAnchors = Array.from(
          new Set([...(existingHandout?.readSectionAnchors ?? []), anchor]),
        );
        await prisma.handoutReadingProgress.upsert({
          where: { userId_lessonId: { userId, lessonId } },
          create: {
            userId,
            lessonId,
            readSectionAnchors: mergedAnchors,
            completedBlockIds: mergedBlocks,
            quickCheckCompletedCount: 1,
            quickCheckCorrectCount: 1,
            lastSectionAnchor: anchor,
            lastPathId: pathId,
            lastNodeId: nodeId,
          },
          update: {
            readSectionAnchors: mergedAnchors,
            completedBlockIds: mergedBlocks,
            quickCheckCompletedCount: { increment: 1 },
            quickCheckCorrectCount: { increment: 1 },
            lastSectionAnchor: anchor,
            lastPathId: pathId,
            lastNodeId: nodeId,
            lastReadAt: new Date(),
          },
        });
        signals = await collectLearnerSignals(userId);
      }
    }
    evidenceSummary = '已通过随堂微自测并同步精读证据';
  }

  let nextPayload = {
    ...current.payload,
    nodes: current.payload.nodes.map((node) => {
      const nodeSpec = describeNodeCompletionSpec(node);
      const base =
        node.completionMode === nodeSpec.completionMode &&
        node.scopeLabel === nodeSpec.scopeLabel &&
        node.completionRuleText === nodeSpec.completionRuleText
          ? node
          : {
              ...node,
              completionMode: nodeSpec.completionMode,
              scopeLabel: nodeSpec.scopeLabel,
              completionRuleText: nodeSpec.completionRuleText,
            };
      if (base.nodeId !== nodeId) return base;
      if (action.action === 'complete' || action.action === 'quickcheck_pass') {
        return {
          ...base,
          status: 'completed' as const,
          completionEvidenceSummary: evidenceSummary,
        };
      }
      if (action.action === 'skip' && base.status !== 'completed') {
        return { ...base, status: 'skipped' as const };
      }
      if (action.action === 'reopen' && base.status === 'skipped') {
        return { ...base, status: 'pending' as const };
      }
      if (action.action === 'start' && base.status === 'pending') {
        return { ...base, status: 'in_progress' as const };
      }
      return base;
    }),
  };

  let addedDetours: Array<{ nodeId: string; title: string }> = [];
  if (action.action === 'quickcheck_wrong') {
    const detourResult = applyRemediationDetour(
      nextPayload,
      nodeId,
      action.reason ?? '自测提示存在概念误区，建议先花几分钟回看前置要点',
      loadPbg(),
      loadPathAssetIndex(),
    );
    nextPayload = detourResult.payload;
    addedDetours = detourResult.addedDetours.map((d) => ({
      nodeId: d.nodeId,
      title: d.title,
    }));
  }

  nextPayload.completedNodeIds = nextPayload.nodes
    .filter((n) => n.status === 'completed')
    .map((n) => n.nodeId);
  nextPayload.skippedNodeIds = nextPayload.nodes
    .filter((n) => n.status === 'skipped')
    .map((n) => n.nodeId);
  nextPayload.sessionWindowNodeIds = computeSessionWindowNodeIds(
    nextPayload.nodes,
    nextPayload.sessionMinutes,
  );

  const pbg = loadPbg();
  const index = loadPathAssetIndex();

  if (!nextPayload.pendingEvolution && action.action !== 'quickcheck_wrong') {
    const evo = detectGentleSuffixEvolution(nextPayload, pbg, index, signals);
    if (evo) nextPayload.pendingEvolution = evo;
  }
  nextPayload.nextExtensionSuggestion = buildNextExtensionSuggestion(nextPayload, pbg, signals);

  const targetNode = nextPayload.nodes.find((n) => n.nodeId === nodeId);
  const nextCursor = findCurrentCursorNodeId(nextPayload);
  const allFinished = nextPayload.nodes.every(
    (n) => n.status === 'completed' || n.status === 'skipped',
  );
  const nextStatus =
    userRole !== 'STUDENT'
      ? row.pathStatus
      : allFinished
        ? 'completed'
        : 'active';

  const updated = await prisma.learningPath.update({
    where: { id: row.id },
    data: {
      currentNodeId: nextCursor,
      pathStatus: nextStatus,
      nodeIds: asJson(nextPayload.nodes.map((n) => n.nodeId)),
      pathPayload: asJson(nextPayload),
    },
  });

  if (targetNode) {
    const idempotencyKey = `v2:${pathId}:${nodeId}:${action.action}`;
    await prisma.learningPathExecution.upsert({
      where: {
        pathId_idempotencyKey: { pathId: row.id, idempotencyKey },
      },
      create: {
        pathId: row.id,
        userId,
        nodeId,
        resourceType: targetNode.kind,
        status: action.action,
        startedAt: action.action === 'start' ? new Date() : undefined,
        completedAt:
          action.action === 'complete' || action.action === 'quickcheck_pass'
            ? new Date()
            : undefined,
        idempotencyKey,
      },
      update: {
        status: action.action,
        completedAt:
          action.action === 'complete' || action.action === 'quickcheck_pass'
            ? new Date()
            : undefined,
      },
    });
  }

  return {
    record: summarizeRecord(updated)!,
    addedDetours,
  };
}

export async function applyEvolutionActionV2(
  pathId: string,
  userId: string,
  decision: 'adopt' | 'dismiss',
): Promise<LearningPathRecordV2 | null> {
  const row = await prisma.learningPath.findFirst({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
  });
  if (!row) return null;
  const current = summarizeRecord(row);
  if (!current) return null;

  const signals = await collectLearnerSignals(userId);
  const nextPayload =
    decision === 'adopt'
      ? adoptEvolutionProposal(current.payload, signals)
      : dismissEvolutionProposal(current.payload, signals);

  const nextCursor = findCurrentCursorNodeId(nextPayload);
  const updated = await prisma.learningPath.update({
    where: { id: row.id },
    data: {
      currentNodeId: nextCursor,
      estimatedTime: nextPayload.nodes.reduce((sum, n) => sum + n.estimatedMinutes, 0),
      nodeIds: asJson(nextPayload.nodes.map((n) => n.nodeId)),
      pathPayload: asJson(nextPayload),
    },
  });
  return summarizeRecord(updated);
}

export async function deletePathV2(pathId: string, userId: string): Promise<boolean> {
  const existing = await prisma.learningPath.findFirst({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
    select: { id: true },
  });
  if (!existing) return false;
  await prisma.learningPath.delete({ where: { id: existing.id } });
  return true;
}

export async function cachePathNarrativeV2(
  pathId: string,
  userId: string,
  narrative: LlmPathNarrative,
): Promise<void> {
  await prisma.learningPath.updateMany({
    where: { id: pathId, userId, plannerVersion: PLANNER_VERSION_V2 },
    data: { explanationPayload: asJson({ llmNarrative: narrative }) },
  });
}

export async function getTeacherStudentPathsV2(input: {
  actorId: string;
  actorRole: string;
  classId: string;
  studentId: string;
}) {
  const access = await resolveTeacherStudentPortraitAccess(prisma, input);
  if (!access.ok) {
    return { ok: false as const, status: access.status, error: access.error };
  }

  if (access.accessMode === 'HISTORICAL') {
    const frozenMeta = parseFrozenStudentMeta(access.snapshot?.studentSnapshotMeta);
    const frozenPathMap = new Map(
      (frozenMeta?.learningPathsSnapshot ?? []).map((item) => [item.id, item]),
    );
    const rows = await prisma.learningPath.findMany({
      where: {
        userId: input.studentId,
        plannerVersion: PLANNER_VERSION_V2,
        pathStatus: { in: ['active', 'completed', 'archived'] },
        OR: [{ classId: input.classId }, { classId: null }],
        createdAt: {
          gte: access.windowStart,
          lte: access.windowEnd,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    const windowEndMs = access.windowEnd.getTime();
    const seenPathIds = new Set<string>();
    const paths = rows
      .map((row) => {
        seenPathIds.add(row.id);
        const frozenSlice = frozenPathMap.get(row.id);
        if (row.updatedAt.getTime() > windowEndMs && frozenSlice) {
          return summarizeRecord({
            ...row,
            title: frozenSlice.title,
            description: frozenSlice.description,
            estimatedTime: frozenSlice.estimatedTime,
            goalId: frozenSlice.goalId,
            pathStatus: frozenSlice.pathStatus,
            currentNodeId: frozenSlice.currentNodeId,
            pathPayload: frozenSlice.pathPayload as typeof row.pathPayload,
            explanationPayload: (frozenSlice.explanationPayload ?? null) as typeof row.explanationPayload,
            updatedAt: new Date(frozenSlice.updatedAt),
          });
        }
        const parsed = summarizeRecord(row);
        if (!parsed) return null;
        if (row.updatedAt.getTime() <= windowEndMs) {
          return parsed;
        }
        // Snapshot-safe redaction: build from safe whitelist only — never leak post-windowEnd completions,
        // completion status, or regenerated AI narrative.
        const total = parsed.payload.nodes.length;
        const safeNodes = parsed.payload.nodes.map((node) => ({
          ...node,
          status: 'pending' as const,
          completionEvidenceSummary: undefined,
        }));
        const redactedRecord: LearningPathRecordV2 = {
          id: parsed.id,
          userId: parsed.userId,
          title: parsed.title,
          description: parsed.description,
          estimatedTime: parsed.estimatedTime,
          goalId: parsed.goalId,
          plannerVersion: parsed.plannerVersion,
          pathStatus: 'active',
          currentNodeId: safeNodes[0]?.nodeId ?? null,
          payload: {
            ...parsed.payload,
            nodes: safeNodes,
            completedNodeIds: [],
            skippedNodeIds: [],
          },
          narrative: null,
          createdAt: parsed.createdAt,
          updatedAt: access.windowEnd.toISOString(),
          progress: {
            completed: 0,
            skipped: 0,
            total,
            percent: 0,
          },
        };
        return redactedRecord;
      })
      .filter((item): item is LearningPathRecordV2 => item !== null);
    for (const frozenSlice of frozenPathMap.values()) {
      if (seenPathIds.has(frozenSlice.id)) continue;
      const synthetic = summarizeRecord({
        id: frozenSlice.id,
        userId: input.studentId,
        classId: frozenSlice.classId,
        title: frozenSlice.title,
        description: frozenSlice.description,
        estimatedTime: frozenSlice.estimatedTime,
        goalId: frozenSlice.goalId,
        plannerVersion: PLANNER_VERSION_V2,
        pathStatus: frozenSlice.pathStatus,
        currentNodeId: frozenSlice.currentNodeId,
        pathPayload: frozenSlice.pathPayload as never,
        explanationPayload: null,
        inputSnapshot: null,
        nodeIds: [] as never,
        progress: 0,
        isBookmarked: false,
        terminalValidation: null,
        createdAt: new Date(frozenSlice.createdAt),
        updatedAt: new Date(frozenSlice.updatedAt),
      } as Parameters<typeof summarizeRecord>[0]);
      if (synthetic) paths.push(synthetic);
    }
    const frozenSummary = parseFrozenEvidenceSummary(access.snapshot?.evidenceSummary);
    return {
      ok: true as const,
      scopeMode: 'historical-window' as const,
      windowStart: access.windowStart.toISOString(),
      windowEnd: access.windowEnd.toISOString(),
      student: {
        id: access.studentProfile.user.id,
        name: access.studentProfile.user.name,
        email: access.studentProfile.user.email,
        studentNumber: access.studentProfile.studentNumber,
        classId: access.classData.id,
        className: access.classData.name,
      },
      paths,
      signals: {
        coldStartStage: frozenSummary.factCount > 0 ? 'warm' : 'cold',
        totalEvidenceCount: frozenSummary.factCount + frozenSummary.stepResponseCount,
        weakestSkillUnitIds: [],
        strongSkillUnitIds: [],
      },
    };
  }

  if (access.windowStart && access.windowEnd && access.window) {
    const { allowedStatuses } = resolveStatusScope('STUDENT');
    const classSessionRows = typeof prisma.classSession?.findMany === 'function'
      ? await prisma.classSession.findMany({
          where: { classId: input.classId },
          select: { id: true },
        })
      : [];
    const classSessionIds = Array.isArray(classSessionRows)
      ? classSessionRows.map((row) => row.id)
      : [];
    const [rows, signals] = await Promise.all([
      prisma.learningPath.findMany({
        where: {
          userId: input.studentId,
          plannerVersion: PLANNER_VERSION_V2,
          pathStatus: { in: allowedStatuses },
          OR: [{ classId: input.classId }, { classId: null }],
          createdAt: {
            gte: access.windowStart,
            lte: access.windowEnd,
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      collectLearnerSignals(input.studentId, {
        window: {
          start: access.windowStart,
          end: access.windowEnd,
          classId: input.classId,
          classSessionIds,
        },
      }),
    ]);
    const paths = rows
      .map((row) => summarizeRecord(row))
      .filter((item): item is LearningPathRecordV2 => item !== null);
    return {
      ok: true as const,
      scopeMode: 'active-window' as const,
      windowStart: access.windowStart.toISOString(),
      windowEnd: access.windowEnd.toISOString(),
      student: {
        id: access.studentProfile.user.id,
        name: access.studentProfile.user.name,
        email: access.studentProfile.user.email,
        studentNumber: access.studentProfile.studentNumber,
        classId: access.classData.id,
        className: access.classData.name,
      },
      paths,
      signals: {
        coldStartStage: signals.coldStartStage,
        totalEvidenceCount: signals.totalEvidenceCount,
        weakestSkillUnitIds: signals.weakestSkillUnitIds,
        strongSkillUnitIds: signals.strongSkillUnitIds,
      },
    };
  }

  const { paths, signals } = await listUserPathsV2(input.studentId, 'STUDENT');
  return {
    ok: true as const,
    student: {
      id: access.studentProfile.user.id,
      name: access.studentProfile.user.name,
      email: access.studentProfile.user.email,
      studentNumber: access.studentProfile.studentNumber,
      classId: access.classData.id,
      className: access.classData.name,
    },
    paths,
    signals: {
      coldStartStage: signals.coldStartStage,
      totalEvidenceCount: signals.totalEvidenceCount,
      weakestSkillUnitIds: signals.weakestSkillUnitIds,
      strongSkillUnitIds: signals.strongSkillUnitIds,
    },
  };
}

export async function getAdminPathsOverviewV2(studentId?: string) {
  const rows = await prisma.learningPath.findMany({
    where: {
      plannerVersion: PLANNER_VERSION_V2,
      pathStatus: { in: ['active', 'completed'] },
      ...(studentId ? { userId: studentId } : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 150,
  });

  const summaries = rows
    .filter((r) => r.user.role === 'STUDENT')
    .map((r) => {
      const parsed = summarizeRecord(r);
      if (!parsed) return null;
      return {
        pathId: parsed.id,
        title: parsed.title,
        entryMode: parsed.payload.entryMode,
        archetype: parsed.payload.archetype,
        pathStatus: parsed.pathStatus,
        progress: parsed.progress,
        updatedAt: parsed.updatedAt,
        student: {
          id: r.user.id,
          name: r.user.name ?? '未命名学生',
          email: r.user.email,
        },
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const uniqueStudents = new Set(summaries.map((s) => s.student.id)).size;
  const activeCount = summaries.filter((s) => s.pathStatus === 'active').length;
  const completedCount = summaries.filter((s) => s.pathStatus === 'completed').length;

  return {
    stats: {
      totalPaths: summaries.length,
      uniqueStudents,
      activeCount,
      completedCount,
    },
    items: summaries,
  };
}
