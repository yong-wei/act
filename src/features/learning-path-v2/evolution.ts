import { collectReferenceAidsForSkills } from './index-loader';
import { describeNodeCompletionSpec } from './completion-rules';
import { computeSessionWindowNodeIds } from './planner';
import type {
  LearnerSignalSnapshot,
  LearningPathPayloadV2,
  PathAssetIndex,
  PathNodeV2,
  PathStageV2,
  PedagogicalBackboneGraph,
  PendingEvolutionProposal,
} from './types';

function clonePayload(payload: LearningPathPayloadV2): LearningPathPayloadV2 {
  return JSON.parse(JSON.stringify(payload)) as LearningPathPayloadV2;
}

/**
 * Tier 1: Local failure/misconception appends 1-2 skippable remediation detour
 * micro-nodes immediately after the target node without touching completed prefix.
 */
export function applyRemediationDetour(
  payload: LearningPathPayloadV2,
  afterNodeId: string,
  reason: string,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
): { payload: LearningPathPayloadV2; addedDetours: PathNodeV2[] } {
  const next = clonePayload(payload);
  const targetIdx = next.nodes.findIndex((n) => n.nodeId === afterNodeId);
  if (targetIdx < 0) {
    return { payload: next, addedDetours: [] };
  }

  const targetNode = next.nodes[targetIdx];
  // Do not inject duplicate adjacent detour for the same parent node
  const existingAfter = next.nodes[targetIdx + 1];
  if (existingAfter?.isDetour && existingAfter.nodeId.includes(afterNodeId)) {
    return { payload: next, addedDetours: [] };
  }

  // Follow REMEDIATES edges forward (from -> to) or backtrack PREREQUISITE edges (to -> from)
  const remediateTargets = new Set<string>();
  for (const edge of pbg.edges) {
    if (edge.type === 'REMEDIATES' && targetNode.skillUnitIds.includes(edge.from)) {
      remediateTargets.add(edge.to);
    } else if (edge.type === 'PREREQUISITE' && targetNode.skillUnitIds.includes(edge.to)) {
      remediateTargets.add(edge.from);
    }
  }
  for (const id of targetNode.skillUnitIds) {
    remediateTargets.add(id);
  }

  const existingAssetIds = new Set(next.nodes.map((n) => n.assetId));
  const candidates = index.assets.filter(
    (asset) =>
      (asset.kind === 'handout_section' || asset.kind === 'interactive_tool') &&
      !existingAssetIds.has(asset.id) &&
      asset.skillUnitIds.some((id) => remediateTargets.has(id)),
  );
  candidates.sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);

  const selected = candidates.slice(0, 2);
  if (selected.length === 0) {
    const fallbackHandout = index.assets.find(
      (asset) =>
        asset.kind === 'handout_section' &&
        asset.skillUnitIds.some((id) => targetNode.skillUnitIds.includes(id)),
    );
    if (fallbackHandout) selected.push(fallbackHandout);
  }

  const detours: PathNodeV2[] = selected.map((asset, idx) => {
    const spec = describeNodeCompletionSpec({
      kind: asset.kind,
      assetId: asset.id,
      hasLab: asset.hasLab,
      quickChecks: asset.quickChecks,
      isDetour: true,
      stepSequence: asset.stepSequence,
    });
    return {
      nodeId: `detour:${afterNodeId}:${idx + 1}:${Date.now().toString(36)}`,
      assetId: asset.id,
      kind: asset.kind,
      title: `补救微课 · ${asset.title}`,
      subtitle: reason,
      href: asset.href,
      stageId: targetNode.stageId,
      stageTitle: targetNode.stageTitle,
      skillUnitIds: asset.skillUnitIds,
      estimatedMinutes: Math.min(10, asset.estimatedMinutes),
      status: 'pending',
      completionMode: spec.completionMode,
      scopeLabel: spec.scopeLabel,
      completionRuleText: spec.completionRuleText,
      isDetour: true,
      skippable: true,
      detourReason: reason,
      hasLab: asset.hasLab,
      quickChecks: asset.quickChecks,
      referenceAids: collectReferenceAidsForSkills(index, asset.skillUnitIds, 4),
    };
  });

  if (detours.length === 0) {
    return { payload: next, addedDetours: [] };
  }

  next.nodes.splice(targetIdx + 1, 0, ...detours);
  const stage = next.stages.find((s) => s.stageId === targetNode.stageId);
  if (stage) {
    const pos = stage.nodeIds.indexOf(afterNodeId);
    if (pos >= 0) {
      stage.nodeIds.splice(pos + 1, 0, ...detours.map((d) => d.nodeId));
    } else {
      stage.nodeIds.push(...detours.map((d) => d.nodeId));
    }
  }
  next.sessionWindowNodeIds = computeSessionWindowNodeIds(next.nodes, next.sessionMinutes);
  return { payload: next, addedDetours: detours };
}

/**
 * Computes the last index of completed/skipped prefix so everything [0..prefixEnd]
 * stays permanently immutable.
 */
function findLockedPrefixCount(nodes: PathNodeV2[]): number {
  let lastCompletedIdx = -1;
  nodes.forEach((node, idx) => {
    if (node.status === 'completed' || node.status === 'skipped') {
      lastCompletedIdx = idx;
    }
  });
  return lastCompletedIdx + 1;
}

/**
 * Tier 2: Gentle suffix evolution proposal once enough fresh learner evidence accumulates.
 * Completed prefix [0..lockedPrefixCount) is strictly preserved.
 */
export function detectGentleSuffixEvolution(
  payload: LearningPathPayloadV2,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): PendingEvolutionProposal | null {
  const newEvidenceDelta = signals.totalEvidenceCount - payload.signalBaselineEvidenceCount;
  if (signals.coldStartStage === 'cold' || newEvidenceDelta < 3) {
    return null;
  }

  const lockedCount = findLockedPrefixCount(payload.nodes);
  const lockedPrefix = payload.nodes.slice(0, lockedCount);
  const currentSuffix = payload.nodes.slice(lockedCount);
  if (currentSuffix.length < 3) {
    return null;
  }

  const lockedAssetIds = new Set(lockedPrefix.map((n) => n.assetId));
  const weakSet = new Set(signals.weakestSkillUnitIds);
  const strongSet = new Set(signals.strongSkillUnitIds);

  // Build refined suffix: skip redundant mastered non-sim sections if sprint, and inject up to 2 targeted weakness nodes
  const keptSuffix = currentSuffix.filter((node) => {
    if (node.isDetour || node.kind === 'simulation_step') return true;
    const allStrong = node.skillUnitIds.every((id) => strongSet.has(id));
    return !allStrong;
  });

  const existingSuffixAssets = new Set([
    ...lockedAssetIds,
    ...keptSuffix.map((n) => n.assetId),
  ]);

  const weakAssets = index.assets
    .filter(
      (asset) =>
        !existingSuffixAssets.has(asset.id) &&
        (asset.kind === 'handout_section' || asset.kind === 'simulation_step') &&
        asset.skillUnitIds.some((id) => weakSet.has(id)),
    )
    .slice(0, 2);

  const lastStage = payload.stages[payload.stages.length - 1];
  const addedSuffixNodes: PathNodeV2[] = weakAssets.map((asset) => {
    const spec = describeNodeCompletionSpec({
      kind: asset.kind,
      assetId: asset.id,
      hasLab: asset.hasLab,
      quickChecks: asset.quickChecks,
      isDetour: false,
      stepSequence: asset.stepSequence,
    });
    return {
      nodeId: `${asset.id}::evo-${signals.totalEvidenceCount}`,
      assetId: asset.id,
      kind: asset.kind,
      title: asset.title,
      subtitle: '基于近期表现为你补充强化',
      href: asset.href,
      stageId: lastStage?.stageId ?? keptSuffix[0].stageId,
      stageTitle: lastStage?.title ?? keptSuffix[0].stageTitle,
      skillUnitIds: asset.skillUnitIds,
      estimatedMinutes: asset.estimatedMinutes,
      status: 'pending',
      completionMode: spec.completionMode,
      scopeLabel: spec.scopeLabel,
      completionRuleText: spec.completionRuleText,
      vesselKey: asset.vesselKey,
      stepSequence: asset.stepSequence,
      hasLab: asset.hasLab,
      quickChecks: asset.quickChecks,
      interactionHint: asset.interactionHint,
      evidenceHint: asset.evidenceHint,
      referenceAids: collectReferenceAidsForSkills(index, asset.skillUnitIds, 5),
    };
  });

  const replacedSuffixNodes = [...keptSuffix, ...addedSuffixNodes];
  const currentIds = new Set(currentSuffix.map((n) => n.nodeId));
  const nextIds = new Set(replacedSuffixNodes.map((n) => n.nodeId));
  const removedNodeIds = currentSuffix
    .filter((n) => !nextIds.has(n.nodeId))
    .map((n) => n.nodeId);
  const addedNodes = replacedSuffixNodes
    .filter((n) => !currentIds.has(n.nodeId))
    .map((n) => ({ nodeId: n.nodeId, title: n.title, kind: n.kind }));

  if (addedNodes.length === 0 && removedNodeIds.length === 0) {
    return null;
  }

  const fullNodes = [...lockedPrefix, ...replacedSuffixNodes];
  const stageMap = new Map<string, PathStageV2>();
  for (const s of payload.stages) {
    stageMap.set(s.stageId, { ...s, nodeIds: [] });
  }
  for (const n of fullNodes) {
    const bucket = stageMap.get(n.stageId);
    if (bucket) bucket.nodeIds.push(n.nodeId);
  }
  const updatedStages = [...stageMap.values()].filter((s) => s.nodeIds.length > 0);

  return {
    proposalId: `evo-${signals.totalEvidenceCount}`,
    createdAt: new Date().toISOString(),
    reason: '根据你在讲义自测、刷题与实船仿真中的最新表现，引擎识别到可精简的已掌握步骤与可强化的薄弱环节。',
    summary: `精简 ${removedNodeIds.length} 步已掌握内容，增补 ${addedNodes.length} 步薄弱环节强化（已完成部分保持锁定不变）`,
    addedNodes,
    removedNodeIds,
    replacedSuffixNodes,
    updatedStages,
  };
}

export function adoptEvolutionProposal(
  payload: LearningPathPayloadV2,
  signals: LearnerSignalSnapshot,
): LearningPathPayloadV2 {
  const proposal = payload.pendingEvolution;
  if (!proposal) return payload;
  const lockedCount = findLockedPrefixCount(payload.nodes);
  const lockedPrefix = payload.nodes.slice(0, lockedCount);
  const nextNodes = [...lockedPrefix, ...proposal.replacedSuffixNodes];
  return {
    ...payload,
    stages: proposal.updatedStages,
    nodes: nextNodes,
    sessionWindowNodeIds: computeSessionWindowNodeIds(nextNodes, payload.sessionMinutes),
    signalBaselineEvidenceCount: signals.totalEvidenceCount,
    pendingEvolution: null,
  };
}

export function dismissEvolutionProposal(
  payload: LearningPathPayloadV2,
  signals: LearnerSignalSnapshot,
): LearningPathPayloadV2 {
  return {
    ...payload,
    signalBaselineEvidenceCount: signals.totalEvidenceCount,
    pendingEvolution: null,
  };
}

export function buildNextExtensionSuggestion(
  payload: LearningPathPayloadV2,
  pbg: PedagogicalBackboneGraph,
  signals: LearnerSignalSnapshot,
): LearningPathPayloadV2['nextExtensionSuggestion'] {
  const remaining = payload.nodes.some(
    (n) => n.status !== 'completed' && n.status !== 'skipped',
  );
  if (remaining) return null;

  if (payload.entryMode === 'vessel' && payload.vesselKey) {
    const order: Array<LearningPathPayloadV2['vesselKey']> = [
      'destroyer',
      'cruise',
      'container',
      'lng',
      'drilling',
      'icebreaker',
      'dredger',
    ];
    const curIdx = order.indexOf(payload.vesselKey);
    const nextKey = order[(curIdx + 1) % order.length]!;
    const track = pbg.vesselTracks.find((t) => t.vesselKey === nextKey);
    if (track) {
      return {
        title: `进阶延伸：${track.shortTitle}`,
        description:
          track.tier === 'extended'
            ? `已完成本船闭环！可继续挑战高阶拓展船舶「${track.title}」。`
            : `已完成本船闭环！推荐开启下一艘核心主线船「${track.title}」。`,
        entryMode: 'vessel',
        vesselKey: nextKey,
      };
    }
  }

  if (payload.entryMode === 'course-volume' && payload.volumeId) {
    const volNum = Number(payload.volumeId.replace('vol-', '')) || 1;
    const nextVolId = `vol-${Math.min(5, volNum + 1)}`;
    const nextVol = pbg.volumes.find((v) => v.id === nextVolId);
    if (nextVol && nextVolId !== payload.volumeId) {
      return {
        title: `无缝进入：${nextVol.title}`,
        description: nextVol.subtitle,
        entryMode: 'course-volume',
        volumeId: nextVol.id,
      };
    }
  }

  return {
    title: '薄弱项巩固或开启高阶挑战',
    description:
      signals.weakestSkillUnitIds.length > 0
        ? '已解锁本路线全部步骤！可基于最新学习画像开启靶向强化路线。'
        : '已完成本路线全部步骤！可选择 981 平台 / 雪龙 2 号等拓展工程路线继续探索。',
    entryMode: 'weakness',
  };
}
