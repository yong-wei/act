import type {
  LearnerSignalSnapshot,
  NodeCompletionMode,
  PathNodeV2,
} from './types';

export interface NodeCompletionSpec {
  completionMode: NodeCompletionMode;
  scopeLabel: string;
  completionRuleText: string;
}

export interface NodeCompletionVerdict {
  satisfied: boolean;
  evidenceSummary?: string;
  missingReason: string;
}

function hasSectionInteractionRequirement(
  node: Pick<PathNodeV2, 'hasLab' | 'quickChecks'>,
): boolean {
  return Boolean(node.hasLab || (node.quickChecks && node.quickChecks.length > 0));
}

export function describeNodeCompletionSpec(
  node: Pick<
    PathNodeV2,
    'kind' | 'assetId' | 'hasLab' | 'quickChecks' | 'isDetour' | 'stepSequence'
  >,
): NodeCompletionSpec {
  if (node.kind === 'handout_section') {
    const needsInteraction = hasSectionInteractionRequirement(node);
    return {
      scopeLabel: '单节精读',
      completionMode: node.isDetour ? 'guided_self_check' : 'evidence_required',
      completionRuleText: needsInteraction
        ? '精读本节内容（停留满 12 秒，或阅读满 5 秒后在节末确认）并完成节内微实验或随堂检测后自动达标'
        : '精读本节内容（停留满 12 秒，或阅读满 5 秒后在节末确认已读懂）后自动达标',
    };
  }
  if (node.kind === 'simulation_step') {
    return {
      scopeLabel: node.stepSequence ? `第 ${node.stepSequence} 步实船仿真` : '单步实船仿真',
      completionMode: 'evidence_required',
      completionRuleText: '在实船仿真页完成本步运行并点击「提交本步」通过核验后自动达标',
    };
  }
  if (node.kind === 'interactive_course') {
    return {
      scopeLabel: '单课互动演播',
      completionMode: 'evidence_required',
      completionRuleText: '进入互动课堂并完成至少 1 次互动环节作答或提交后自动达标',
    };
  }
  if (node.kind === 'adaptive_quiz') {
    return {
      scopeLabel: '自适应诊断刷题',
      completionMode: 'evidence_required',
      completionRuleText: '在自适应刷题中完成至少 2 道对应知识点题目作答后自动达标',
    };
  }
  return {
    scopeLabel: '交互工具实验',
    completionMode: node.isDetour ? 'guided_self_check' : 'evidence_required',
    completionRuleText: '在交互实验台完成至少 1 次参数调试或分析交互后自动达标',
  };
}

export function verifyNodeCompletionEvidence(
  node: PathNodeV2,
  signals: LearnerSignalSnapshot,
): NodeCompletionVerdict {
  if (node.kind === 'handout_section') {
    const sectionKey = node.assetId.startsWith('handout:')
      ? node.assetId.slice('handout:'.length)
      : node.assetId;
    const readDone =
      signals.verifiedHandoutSectionKeys.includes(sectionKey) ||
      signals.completedAssetIds.includes(node.assetId);
    const needsInteraction = hasSectionInteractionRequirement(node);
    const interacted =
      !needsInteraction || signals.interactedHandoutSectionKeys.includes(sectionKey);

    if (readDone && interacted) {
      return {
        satisfied: true,
        evidenceSummary: needsInteraction ? '已完成本节精读与节内交互' : '已完成本节精读',
        missingReason: '',
      };
    }
    if (readDone && !interacted) {
      return {
        satisfied: false,
        missingReason: '本节精读时长已达到，请顺手体验节内微实验或完成随堂检测后即可自动达标',
      };
    }
    return {
      satisfied: false,
      missingReason: needsInteraction
        ? '请先进入讲义停留精读本节内容（或阅读满 5 秒后在节末确认），并完成节内交互练习'
        : '请先进入讲义精读本节内容（停留满 12 秒，或阅读满 5 秒后在节末点击确认）',
    };
  }

  if (node.kind === 'simulation_step') {
    if (signals.completedAssetIds.includes(node.assetId)) {
      return {
        satisfied: true,
        evidenceSummary: '已完成仿真运行并提交通过核验',
        missingReason: '',
      };
    }
    if (signals.failedVesselStepIds.includes(node.assetId)) {
      return {
        satisfied: false,
        missingReason: '本步已提交但尚未达标，请按实验页提示调整后重新提交',
      };
    }
    return {
      satisfied: false,
      missingReason: '请先在虚拟仿真页完成本步运行并点击「提交本步」',
    };
  }

  if (node.kind === 'interactive_course') {
    const slug = node.assetId.startsWith('course:')
      ? node.assetId.slice('course:'.length)
      : node.assetId;
    const unitMatch = slug.match(/^unit-(\d+-\d+)/);
    const shortLessonId = unitMatch ? unitMatch[1] : slug;
    const done =
      signals.completedAssetIds.includes(node.assetId) ||
      signals.completedCourseLessonIds.includes(slug) ||
      signals.completedCourseLessonIds.includes(shortLessonId);
    if (done) {
      return {
        satisfied: true,
        evidenceSummary: '已参与互动演播并提交作答',
        missingReason: '',
      };
    }
    return {
      satisfied: false,
      missingReason: '请先进入对应互动课程并完成至少 1 次互动环节作答或提交',
    };
  }

  if (node.kind === 'adaptive_quiz') {
    const matchedAnswers = node.skillUnitIds.reduce(
      (sum, id) => sum + (signals.answeredSkillCounts[id] ?? 0),
      0,
    );
    const done =
      signals.completedAssetIds.includes(node.assetId) ||
      matchedAnswers >= 2 ||
      signals.totalAdaptiveAnswers >= 3;
    if (done) {
      return {
        satisfied: true,
        evidenceSummary: `已完成 ${Math.max(matchedAnswers, signals.totalAdaptiveAnswers)} 道自适应练习作答`,
        missingReason: '',
      };
    }
    return {
      satisfied: false,
      missingReason: '请先前往自适应刷题完成至少 2 道相关题目作答',
    };
  }

  // interactive_tool
  const slug = node.assetId.startsWith('tool:')
    ? node.assetId.slice('tool:'.length)
    : node.assetId;
  const done =
    signals.completedAssetIds.includes(node.assetId) ||
    signals.completedToolSlugs.includes(slug);
  if (done) {
    return {
      satisfied: true,
      evidenceSummary: '已完成实验台参数调试与分析交互',
      missingReason: '',
    };
  }
  return {
    satisfied: false,
    missingReason: '请先进入交互实验台完成至少 1 次参数调节或分析操作',
  };
}
