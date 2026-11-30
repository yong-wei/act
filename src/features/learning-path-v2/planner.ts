import { collectReferenceAidsForSkills } from './index-loader';
import { describeNodeCompletionSpec, verifyNodeCompletionEvidence } from './completion-rules';
import type {
  EntryMode,
  LearnerSignalSnapshot,
  LearningPathPayloadV2,
  PathArchetype,
  PathAssetEntry,
  PathAssetIndex,
  PathNodeV2,
  PathStageV2,
  PedagogicalBackboneGraph,
  SessionLensMinutes,
  VesselKey,
} from './types';

export interface BuildPlanInput {
  entryMode: EntryMode;
  archetype?: PathArchetype;
  sessionMinutes?: SessionLensMinutes;
  vesselKey?: VesselKey;
  volumeId?: string;
  customGoalText?: string;
  targetSkillUnitIds?: string[];
  preferredTitle?: string;
}

export interface PlannedRouteResult {
  title: string;
  description: string;
  estimatedTime: number;
  goalId: string;
  payload: LearningPathPayloadV2;
}

function defaultArchetypeForEntry(entryMode: EntryMode): PathArchetype {
  if (entryMode === 'vessel') return 'pbl-engineering';
  if (entryMode === 'weakness') return 'diagnostic-sprint';
  return 'systematic-mastery';
}

function makeNode(
  asset: PathAssetEntry,
  stageId: string,
  stageTitle: string,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
  options?: {
    suffix?: string;
    groupId?: string;
    groupTitle?: string;
    skipAheadFolded?: boolean;
    completedOverride?: Set<string>;
  },
): PathNodeV2 {
  const spec = describeNodeCompletionSpec({
    kind: asset.kind,
    assetId: asset.id,
    hasLab: asset.hasLab,
    quickChecks: asset.quickChecks,
    isDetour: false,
    stepSequence: asset.stepSequence,
  });
  const baseNode: PathNodeV2 = {
    nodeId: options?.suffix ? `${asset.id}::${options.suffix}` : asset.id,
    assetId: asset.id,
    kind: asset.kind,
    title: asset.title,
    subtitle: asset.subtitle,
    href: asset.href,
    stageId,
    stageTitle,
    skillUnitIds: asset.skillUnitIds,
    estimatedMinutes: asset.estimatedMinutes,
    status: 'pending',
    completionMode: spec.completionMode,
    scopeLabel: spec.scopeLabel,
    completionRuleText: spec.completionRuleText,
    groupId: options?.groupId,
    groupTitle: options?.groupTitle,
    vesselKey: asset.vesselKey,
    stepSequence: asset.stepSequence,
    skipAheadFolded: options?.skipAheadFolded,
    hasLab: asset.hasLab,
    quickChecks: asset.quickChecks,
    interactionHint: asset.interactionHint,
    evidenceHint: asset.evidenceHint,
    referenceAids: collectReferenceAidsForSkills(index, asset.skillUnitIds, 5),
  };
  const verdict = verifyNodeCompletionEvidence(baseNode, signals);
  const isCompleted =
    Boolean(options?.completedOverride?.has(asset.id)) || verdict.satisfied;
  return {
    ...baseNode,
    status: isCompleted ? 'completed' : 'pending',
    ...(isCompleted && verdict.evidenceSummary
      ? { completionEvidenceSummary: verdict.evidenceSummary }
      : {}),
  };
}

export function computeSessionWindowNodeIds(
  nodes: PathNodeV2[],
  sessionMinutes: SessionLensMinutes,
): string[] {
  const pending = nodes.filter(
    (node) => node.status !== 'completed' && node.status !== 'skipped',
  );
  const windowIds: string[] = [];
  let sum = 0;
  for (const node of pending) {
    if (windowIds.length > 0 && sum + node.estimatedMinutes > sessionMinutes) {
      break;
    }
    windowIds.push(node.nodeId);
    sum += node.estimatedMinutes;
  }
  return windowIds;
}

function isMasteredSkill(
  skillUnitId: string,
  signals: LearnerSignalSnapshot,
): boolean {
  const sig = signals.skillSignals[skillUnitId];
  return Boolean(sig && sig.evidenceCount >= 2 && sig.mastery >= 0.82);
}

function findBestHandoutsForSkills(
  skillUnitIds: string[],
  index: PathAssetIndex,
  maxCount: number,
  seenAssets: Set<string>,
): PathAssetEntry[] {
  const picked: PathAssetEntry[] = [];
  for (const sid of skillUnitIds) {
    const candidates = index.assets.filter(
      (a) =>
        a.kind === 'handout_section' &&
        !seenAssets.has(a.id) &&
        a.skillUnitIds.includes(sid) &&
        !a.title.includes('解答') &&
        !a.title.includes('参考资料'),
    );
    // Prefer sections with labs or quickchecks
    candidates.sort((a, b) => {
      const scoreA = (a.hasLab ? 2 : 0) + (a.quickChecks?.length ? 2 : 0);
      const scoreB = (b.hasLab ? 2 : 0) + (b.quickChecks?.length ? 2 : 0);
      return scoreB - scoreA;
    });
    for (const c of candidates) {
      if (picked.length >= maxCount) return picked;
      seenAssets.add(c.id);
      picked.push(c);
    }
  }
  return picked;
}

function buildVesselPlan(
  vesselKey: VesselKey,
  archetype: PathArchetype,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): { title: string; description: string; stages: PathStageV2[]; nodes: PathNodeV2[]; targetSkillUnitIds: string[] } {
  const track = pbg.vesselTracks.find((t) => t.vesselKey === vesselKey) ?? pbg.vesselTracks[0];
  const simSteps = index.assets
    .filter((a) => a.kind === 'simulation_step' && a.vesselKey === track.vesselKey)
    .sort((a, b) => (a.stepSequence ?? 0) - (b.stepSequence ?? 0));

  const seenAssets = new Set<string>();
  const nodes: PathNodeV2[] = [];
  const stages: PathStageV2[] = [];
  const targetSkillSet = new Set<string>();

  for (let i = 0; i < track.stages.length; i += 1) {
    const stageMeta = track.stages[i];
    const [minStep, maxStep] = stageMeta.stepRange;
    const stageSteps = simSteps.filter(
      (s) => (s.stepSequence ?? 0) >= minStep && (s.stepSequence ?? 0) <= maxStep,
    );
    const stageSkills = [...new Set(stageSteps.flatMap((s) => s.skillUnitIds))];
    for (const sk of stageSkills) targetSkillSet.add(sk);

    const stageNodeIds: string[] = [];
    const handoutQuota =
      archetype === 'pbl-engineering' ? 1 : archetype === 'systematic-mastery' ? 3 : 1;
    const preHandouts = findBestHandoutsForSkills(stageSkills, index, handoutQuota, seenAssets);

    for (const h of preHandouts) {
      const mastered =
        archetype === 'diagnostic-sprint' &&
        h.skillUnitIds.every((id) => isMasteredSkill(id, signals));
      const n = makeNode(h, stageMeta.stageId, stageMeta.title, index, signals, {
        skipAheadFolded: mastered,
      });
      nodes.push(n);
      stageNodeIds.push(n.nodeId);
    }

    if (archetype === 'systematic-mastery') {
      const courseAsset = index.assets.find(
        (a) =>
          a.kind === 'interactive_course' &&
          !seenAssets.has(a.id) &&
          a.skillUnitIds.some((id) => stageSkills.includes(id)),
      );
      if (courseAsset) {
        seenAssets.add(courseAsset.id);
        const n = makeNode(courseAsset, stageMeta.stageId, stageMeta.title, index, signals);
        nodes.push(n);
        stageNodeIds.push(n.nodeId);
      }
    }

    // All atomic steps in stage for PBL & Mastery, or key milestone steps for Sprint
    const selectedSteps =
      archetype === 'diagnostic-sprint'
        ? stageSteps.filter((s, idx) => {
            const unmastered = s.skillUnitIds.some((id) => !isMasteredSkill(id, signals));
            return unmastered || idx === 0 || idx === stageSteps.length - 1;
          })
        : stageSteps;

    const groupId = `${stageMeta.stageId}:sim-group`;
    const groupTitle = `${track.shortTitle} · Step ${minStep}–${maxStep} 实船实验组`;

    for (const stepAsset of selectedSteps) {
      seenAssets.add(stepAsset.id);
      const n = makeNode(stepAsset, stageMeta.stageId, stageMeta.title, index, signals, {
        groupId,
        groupTitle,
      });
      nodes.push(n);
      stageNodeIds.push(n.nodeId);
    }

    stages.push({
      stageId: stageMeta.stageId,
      title: stageMeta.title,
      subtitle: stageMeta.description,
      order: i + 1,
      nodeIds: stageNodeIds,
    });
  }

  return {
    title: `${track.shortTitle}工程主线路径`,
    description: `${track.title}（${nodes.length} 个可执行学习与实船原子步骤）`,
    stages,
    nodes,
    targetSkillUnitIds: [...targetSkillSet],
  };
}

function buildCourseVolumePlan(
  volumeId: string,
  archetype: PathArchetype,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): { title: string; description: string; stages: PathStageV2[]; nodes: PathNodeV2[]; targetSkillUnitIds: string[] } {
  const volume = pbg.volumes.find((v) => v.id === volumeId) ?? pbg.volumes[0];
  const seenAssets = new Set<string>();
  const nodes: PathNodeV2[] = [];
  const stages: PathStageV2[] = [];
  const targetSkillSet = new Set<string>();

  const primaryVessel: VesselKey = volume.recommendedVessels[0] ?? 'destroyer';
  const vesselTrack = pbg.vesselTracks.find((t) => t.vesselKey === primaryVessel)!;

  volume.lessonIds.forEach((lessonId, idx) => {
    const stageId = `vol-${volume.id}-lesson-${lessonId}`;
    const lessonCourse = index.assets.find(
      (a) => a.kind === 'interactive_course' && a.lessonId === lessonId,
    );
    const lessonSections = index.assets.filter(
      (a) => a.kind === 'handout_section' && a.lessonId === lessonId,
    );
    const lessonTitle =
      lessonSections[0]?.subtitle ?? lessonCourse?.title ?? `第 ${lessonId} 讲`;
    const stageNodeIds: string[] = [];

    const unitIds = pbg.skillUnits
      .filter((u) => u.lessonIds.includes(lessonId))
      .map((u) => u.id);
    for (const u of unitIds) targetSkillSet.add(u);

    // Pick handout sections
    const filteredSections = lessonSections.filter(
      (s) => !s.title.includes('参考资料') && !s.title.includes('独立数值复现脚本'),
    );
    const sectionLimit =
      archetype === 'pbl-engineering' ? 2 : archetype === 'diagnostic-sprint' ? 2 : 4;
    for (const sec of filteredSections.slice(0, sectionLimit)) {
      if (seenAssets.has(sec.id)) continue;
      seenAssets.add(sec.id);
      const mastered =
        archetype === 'diagnostic-sprint' &&
        sec.skillUnitIds.every((id) => isMasteredSkill(id, signals));
      const n = makeNode(sec, stageId, lessonTitle, index, signals, {
        skipAheadFolded: mastered,
      });
      nodes.push(n);
      stageNodeIds.push(n.nodeId);
    }

    if (lessonCourse && archetype !== 'pbl-engineering' && !seenAssets.has(lessonCourse.id)) {
      seenAssets.add(lessonCourse.id);
      const n = makeNode(lessonCourse, stageId, lessonTitle, index, signals);
      nodes.push(n);
      stageNodeIds.push(n.nodeId);
    }

    // Interleave vessel atomic simulation steps matching unit skill units
    const matchingVesselSteps = index.assets.filter(
      (a) =>
        a.kind === 'simulation_step' &&
        !seenAssets.has(a.id) &&
        a.skillUnitIds.some((id) => unitIds.includes(id)) &&
        (a.vesselKey === primaryVessel || a.vesselTier === 'core'),
    );
    matchingVesselSteps.sort((a, b) => {
      const scoreA = a.vesselKey === primaryVessel ? 0 : 100;
      const scoreB = b.vesselKey === primaryVessel ? 0 : 100;
      return scoreA + (a.stepSequence ?? 0) - (scoreB + (b.stepSequence ?? 0));
    });
    const simLimit = archetype === 'pbl-engineering' ? 4 : 2;
    const pickedSimSteps = matchingVesselSteps.slice(0, simLimit);
    if (pickedSimSteps.length > 0) {
      const groupId = `${stageId}:sim-group`;
      const groupTitle = `${vesselTrack.shortTitle} · 配套实船实验`;
      for (const s of pickedSimSteps) {
        seenAssets.add(s.id);
        const n = makeNode(s, stageId, lessonTitle, index, signals, {
          groupId,
          groupTitle,
        });
        nodes.push(n);
        stageNodeIds.push(n.nodeId);
      }
    }

    stages.push({
      stageId,
      title: lessonTitle,
      subtitle: `单元 ${lessonId} 讲义深读、互动探究与船舶验证`,
      order: idx + 1,
      nodeIds: stageNodeIds,
    });
  });

  // Closing quiz practice
  const quizAsset = index.assets.find((a) => a.id === 'tool:adaptive-practice');
  if (quizAsset && stages.length > 0) {
    const lastStage = stages[stages.length - 1];
    const qNode = makeNode(quizAsset, lastStage.stageId, lastStage.title, index, signals);
    nodes.push(qNode);
    lastStage.nodeIds.push(qNode.nodeId);
  }

  return {
    title: `${volume.title} · 系统学习路线`,
    description: `${volume.subtitle}（串联讲义、互动课程与实船同步步骤）`,
    stages,
    nodes,
    targetSkillUnitIds: [...targetSkillSet],
  };
}

function buildTargetedSkillPlan(
  input: BuildPlanInput,
  archetype: PathArchetype,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): { title: string; description: string; stages: PathStageV2[]; nodes: PathNodeV2[]; targetSkillUnitIds: string[] } {
  const chosenSkills =
    input.targetSkillUnitIds && input.targetSkillUnitIds.length > 0
      ? input.targetSkillUnitIds
      : signals.weakestSkillUnitIds;

  // Include topological prerequisites that are weak/unseen (limited cleanly so route stays focused)
  const orderedSkills: string[] = [];
  const visited = new Set<string>();
  const addWithPrereq = (skillId: string, depth: number) => {
    if (visited.has(skillId) || depth > 1) return;
    visited.add(skillId);
    if (depth === 0) {
      const prereqs = pbg.edges
        .filter((e) => e.to === skillId && e.type === 'PREREQUISITE')
        .map((e) => e.from)
        .filter((id) => !isMasteredSkill(id, signals));
      for (const p of prereqs.slice(0, 1)) {
        addWithPrereq(p, depth + 1);
      }
    }
    orderedSkills.push(skillId);
  };
  for (const id of chosenSkills.slice(0, 6)) {
    addWithPrereq(id, 0);
  }

  const seenAssets = new Set<string>();
  const nodes: PathNodeV2[] = [];
  const stages: PathStageV2[] = [];

  // Stage 1: Diagnosis & concept review
  const stage1Id = 'targeted-stage-review';
  const stage1Nodes: string[] = [];
  const quizAsset = index.assets.find((a) => a.id === 'tool:adaptive-practice');
  if (quizAsset && archetype === 'diagnostic-sprint') {
    seenAssets.add(quizAsset.id);
    const n = makeNode(quizAsset, stage1Id, '阶段一：快速定位与核心回溯', index, signals);
    nodes.push(n);
    stage1Nodes.push(n.nodeId);
  }
  const handouts = findBestHandoutsForSkills(orderedSkills, index, 5, seenAssets);
  for (const h of handouts) {
    const n = makeNode(h, stage1Id, '阶段一：快速定位与核心回溯', index, signals);
    nodes.push(n);
    stage1Nodes.push(n.nodeId);
  }
  stages.push({
    stageId: stage1Id,
    title: '阶段一：薄弱概念精讲与自测',
    subtitle: '精准回到核心讲义锚点与快测校验，修复理解断点',
    order: 1,
    nodeIds: stage1Nodes,
  });

  // Stage 2: Interactive tool / course consolidation
  const stage2Id = 'targeted-stage-practice';
  const stage2Nodes: string[] = [];
  const tools = index.assets.filter(
    (a) =>
      (a.kind === 'interactive_tool' || a.kind === 'interactive_course') &&
      !seenAssets.has(a.id) &&
      a.skillUnitIds.some((id) => orderedSkills.includes(id)),
  );
  for (const t of tools.slice(0, 3)) {
    seenAssets.add(t.id);
    const n = makeNode(t, stage2Id, '阶段二：多表征互动强化', index, signals);
    nodes.push(n);
    stage2Nodes.push(n.nodeId);
  }
  if (stage2Nodes.length > 0) {
    stages.push({
      stageId: stage2Id,
      title: '阶段二：多表征互动强化',
      subtitle: '在互动实验台与课程步骤中打通时域/频域/复平面映射',
      order: 2,
      nodeIds: stage2Nodes,
    });
  }

  // Stage 3: Vessel verification (recombine cross-vessel atomic steps)
  const stage3Id = 'targeted-stage-vessel';
  const stage3Nodes: string[] = [];
  const preferredVessel = input.vesselKey;
  const simSteps = index.assets
    .filter(
      (a) =>
        a.kind === 'simulation_step' &&
        !seenAssets.has(a.id) &&
        a.skillUnitIds.some((id) => orderedSkills.includes(id)) &&
        (!preferredVessel || a.vesselKey === preferredVessel || a.vesselTier === 'core'),
    )
    .sort((a, b) => {
      const aPref = preferredVessel && a.vesselKey === preferredVessel ? -100 : a.vesselTier === 'core' ? 0 : 50;
      const bPref = preferredVessel && b.vesselKey === preferredVessel ? -100 : b.vesselTier === 'core' ? 0 : 50;
      return aPref + (a.stepSequence ?? 0) - (bPref + (b.stepSequence ?? 0));
    })
    .slice(0, 6);

  for (const s of simSteps) {
    seenAssets.add(s.id);
    const trackShort = s.vesselKey ? `${s.vesselKey}` : 'ship';
    const n = makeNode(s, stage3Id, '阶段三：实船工况闭环验证', index, signals, {
      groupId: `${stage3Id}:${trackShort}`,
      groupTitle: `${s.title.split(' Step ')[0]} · 靶向验证步骤`,
    });
    nodes.push(n);
    stage3Nodes.push(n.nodeId);
  }
  if (quizAsset && !seenAssets.has(quizAsset.id)) {
    const n = makeNode(quizAsset, stage3Id, '阶段三：实船工况闭环验证', index, signals);
    nodes.push(n);
    stage3Nodes.push(n.nodeId);
  }
  if (stage3Nodes.length > 0) {
    stages.push({
      stageId: stage3Id,
      title: '阶段三：实船工况闭环验证',
      subtitle: '通过原子仿真实验步骤检验掌握迁移，确认能力闭环',
      order: stages.length + 1,
      nodeIds: stage3Nodes,
    });
  }

  const title =
    input.preferredTitle ??
    (input.entryMode === 'weakness' ? '薄弱项靶向突破路线' : '定制专题学习路线');
  const description =
    input.customGoalText
      ? `围绕“${input.customGoalText}”自动编排的讲义、互动与实船融合路线`
      : '根据你的实时作答、阅读与实船表现生成的零阻断补强路线';

  return {
    title,
    description,
    stages,
    nodes,
    targetSkillUnitIds: orderedSkills,
  };
}

export function buildDeterministicPlan(
  input: BuildPlanInput,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): PlannedRouteResult {
  const archetype = input.archetype ?? defaultArchetypeForEntry(input.entryMode);
  const sessionMinutes: SessionLensMinutes = input.sessionMinutes ?? 45;

  let core: {
    title: string;
    description: string;
    stages: PathStageV2[];
    nodes: PathNodeV2[];
    targetSkillUnitIds: string[];
  };
  let goalId: string;

  if (input.entryMode === 'vessel') {
    const vesselKey = input.vesselKey ?? 'destroyer';
    core = buildVesselPlan(vesselKey, archetype, pbg, index, signals);
    goalId = `v2:vessel:${vesselKey}`;
  } else if (input.entryMode === 'course-volume') {
    const volumeId = input.volumeId ?? 'vol-1';
    core = buildCourseVolumePlan(volumeId, archetype, pbg, index, signals);
    goalId = `v2:volume:${volumeId}`;
  } else if (input.entryMode === 'weakness') {
    core = buildTargetedSkillPlan(input, archetype, pbg, index, signals);
    goalId = 'v2:weakness:auto';
  } else {
    if (input.vesselKey && (!input.targetSkillUnitIds || input.targetSkillUnitIds.length === 0)) {
      core = buildVesselPlan(input.vesselKey, archetype, pbg, index, signals);
    } else if (input.volumeId && (!input.targetSkillUnitIds || input.targetSkillUnitIds.length === 0)) {
      core = buildCourseVolumePlan(input.volumeId, archetype, pbg, index, signals);
    } else {
      core = buildTargetedSkillPlan(input, archetype, pbg, index, signals);
    }
    goalId = `v2:custom:${input.vesselKey ?? input.volumeId ?? 'mixed'}`;
  }

  const estimatedTime = Math.max(
    15,
    core.nodes.reduce((sum, node) => sum + node.estimatedMinutes, 0),
  );
  const completedNodeIds = core.nodes
    .filter((n) => n.status === 'completed')
    .map((n) => n.nodeId);
  const sessionWindowNodeIds = computeSessionWindowNodeIds(core.nodes, sessionMinutes);

  const payload: LearningPathPayloadV2 = {
    schemaVersion: 'act-path-v2',
    entryMode: input.entryMode,
    archetype,
    sessionMinutes,
    vesselKey: input.vesselKey,
    volumeId: input.volumeId,
    customGoalText: input.customGoalText,
    targetSkillUnitIds: core.targetSkillUnitIds,
    stages: core.stages,
    nodes: core.nodes,
    completedNodeIds,
    skippedNodeIds: [],
    sessionWindowNodeIds,
    signalBaselineEvidenceCount: signals.totalEvidenceCount,
    pendingEvolution: null,
    nextExtensionSuggestion: null,
  };

  return {
    title: core.title,
    description: core.description,
    estimatedTime,
    goalId,
    payload,
  };
}

export function findCurrentCursorNodeId(payload: LearningPathPayloadV2): string | null {
  const firstPending = payload.nodes.find(
    (n) => n.status !== 'completed' && n.status !== 'skipped',
  );
  return firstPending?.nodeId ?? payload.nodes[payload.nodes.length - 1]?.nodeId ?? null;
}

export function switchArchetypePreservingPrefix(
  existing: LearningPathPayloadV2,
  nextArchetype: PathArchetype,
  pbg: PedagogicalBackboneGraph,
  index: PathAssetIndex,
  signals: LearnerSignalSnapshot,
): LearningPathPayloadV2 {
  const fresh = buildDeterministicPlan(
    {
      entryMode: existing.entryMode,
      archetype: nextArchetype,
      sessionMinutes: existing.sessionMinutes,
      vesselKey: existing.vesselKey,
      volumeId: existing.volumeId,
      customGoalText: existing.customGoalText,
      targetSkillUnitIds: existing.targetSkillUnitIds,
    },
    pbg,
    index,
    signals,
  ).payload;

  // Completed prefix nodes are permanently immutable
  const lockedPrefix = existing.nodes.filter(
    (node) => node.status === 'completed' || node.status === 'skipped',
  );
  const lockedAssetIds = new Set(lockedPrefix.map((n) => n.assetId));
  const suffixNodes = fresh.nodes.filter((n) => !lockedAssetIds.has(n.assetId));
  const mergedNodes = [...lockedPrefix, ...suffixNodes];

  const stageBuckets = new Map<string, PathStageV2>();
  for (const node of mergedNodes) {
    const existingStage = stageBuckets.get(node.stageId);
    if (!existingStage) {
      stageBuckets.set(node.stageId, {
        stageId: node.stageId,
        title: node.stageTitle,
        subtitle:
          fresh.stages.find((s) => s.stageId === node.stageId)?.subtitle ??
          existing.stages.find((s) => s.stageId === node.stageId)?.subtitle ??
          '',
        order: stageBuckets.size + 1,
        nodeIds: [node.nodeId],
      });
    } else {
      existingStage.nodeIds.push(node.nodeId);
    }
  }

  return {
    ...existing,
    archetype: nextArchetype,
    stages: [...stageBuckets.values()],
    nodes: mergedNodes,
    sessionWindowNodeIds: computeSessionWindowNodeIds(mergedNodes, existing.sessionMinutes),
    pendingEvolution: null,
  };
}
