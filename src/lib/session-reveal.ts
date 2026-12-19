import {
  isCardRevealed,
  type ClassroomStageSyncPayload,
} from '@/features/interactive/classroom-runtime/types';
import { isClassroomTeacherOrAdmin } from '@/features/classroom/session/access-policy';
import { isAnswerBearingDeepDiveBlock } from '@/lib/interactive-handout/sanitize-student-handout';
import type { InteractiveHandoutBlock } from '@/lib/interactive-handout/types';
import type {
  InteractiveRuntimeManifest,
  InteractiveRuntimeReferenceMatchManifest,
} from '@/lib/interactive-lesson-manifest';
import { isShipCruiseCard } from '@/lib/ship-cruise-scoring';

export interface AuthorizedRevealedCardPayload {
  stepId: string;
  cardId: string;
  referenceAnswer?: string;
  explanation?: string;
  referenceMatches?: InteractiveRuntimeReferenceMatchManifest[];
}

export interface StudentPersonalGoalSummary {
  goalId: string;
  title: string;
  status: 'achieved' | 'needs_review' | 'pending';
  reviewTip: string;
}

export interface StudentPersonalRevealSummary {
  checkedCount: number;
  correctCount: number;
  goals: StudentPersonalGoalSummary[];
}

export interface AuthorizedSessionRevealResponse {
  sessionId: string;
  status: string;
  manifestHash: string | null;
  revealedCards: Record<string, AuthorizedRevealedCardPayload>;
  revealedCardIds: string[];
  exercisesUnlocked: boolean;
  unlockedDeepDives?: Record<string, string>;
  personalSummary?: StudentPersonalRevealSummary;
}

const LESSON_1_1_GOAL_ANCHORS: Array<{
  goalId: string;
  title: string;
  cardRefs: Array<{ stepId: string; cardId: string }>;
  reviewTip: string;
}> = [
  {
    goalId: 'goal-1',
    title: '目标 1：辨别开环、前馈、负反馈与正反馈',
    cardRefs: [
      { stepId: 'step-08', cardId: 'card-poe-polarity' },
      { stepId: 'step-12', cardId: 'card-post-1' },
    ],
    reviewTip: '重点回顾讲义 §2.2、§3.3 与 §5 习题 1：先看有没有测速输出回传比较点，再判断是抵消偏离还是助长偏离。',
  },
  {
    goalId: 'goal-2',
    title: '目标 2：静态稳速与逆风额外掉速计算',
    cardRefs: [{ stepId: 'step-12', cardId: 'card-post-2' }],
    reviewTip: '对照讲义 §3.2 式 1-1-4 与习题 2：联立 y=a(u+d) 与 u=K(r-y)，分清“逆风额外掉速”与“距目标总差值”。',
  },
  {
    goalId: 'goal-3',
    title: '目标 3：前馈与负反馈复合协同边界',
    cardRefs: [
      { stepId: 'step-10', cardId: 'card-ship-lab' },
      { stepId: 'step-12', cardId: 'card-post-2' },
    ],
    reviewTip: '复习讲义 §4.1：按可测扰动前馈能提前抵消已知风浪，但需风速测准；未知变化仍须温和负反馈兜底。',
  },
  {
    goalId: 'goal-4',
    title: '目标 4：高增益三类代价权衡与改进',
    cardRefs: [
      { stepId: 'step-10', cardId: 'card-ship-lab' },
      { stepId: 'step-12', cardId: 'card-post-2' },
    ],
    reviewTip: '回看讲义 §4.2：算清抗逆风下限 (K≥9.5) 与限噪声跳变上限 (K≤6.0) 的矛盾，并用可测扰动前馈或测速平滑破解。',
  },
];

function extractCardCorrectnessMap(
  responses: Array<{ stepId: string; responseData: unknown }>,
  expectedManifestHash: string | null,
): Map<string, boolean> {
  const byCard = new Map<string, boolean>();
  for (const row of responses) {
    const data =
      row.responseData && typeof row.responseData === 'object' && !Array.isArray(row.responseData)
        ? (row.responseData as Record<string, unknown>)
        : null;
    if (!data || data.serverScored !== true) continue;
    if (expectedManifestHash && data.boundManifestHash !== expectedManifestHash) {
      continue;
    }
    const summaries = Array.isArray(data.questionSummaries) ? data.questionSummaries : [];
    for (const entry of summaries) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const qid = typeof rec.questionId === 'string' ? rec.questionId : null;
      if (qid && typeof rec.isCorrect === 'boolean') {
        byCard.set(`${row.stepId}::${qid}`, rec.isCorrect);
      }
    }
  }
  return byCard;
}

export function buildAuthorizedSessionRevealPayload(input: {
  sessionId: string;
  sessionStatus: string;
  actorRole: unknown;
  manifest: InteractiveRuntimeManifest;
  manifestHash: string | null;
  teacherSync: ClassroomStageSyncPayload;
  stepIdFilter?: string | null;
  handoutBlocks?: InteractiveHandoutBlock[];
  studentResponses?: Array<{ stepId: string; responseData: unknown }>;
}): AuthorizedSessionRevealResponse {
  const isTeacherOrFinished =
    isClassroomTeacherOrAdmin(input.actorRole) || input.sessionStatus === 'FINISHED';

  const normalizedFilter = input.stepIdFilter?.trim() || null;
  const targetSteps = normalizedFilter
    ? input.manifest.steps.filter((step) => step.id === normalizedFilter)
    : input.manifest.steps;

  const revealedCards: Record<string, AuthorizedRevealedCardPayload> = {};
  for (const step of targetSteps) {
    const stepCards = step.interactionSpec.activityCards ?? [];
    const stepCardIds = stepCards.map((c) => c.id);
    for (const card of stepCards) {
      const authorized =
        isTeacherOrFinished || isCardRevealed(input.teacherSync, step.id, card.id, stepCardIds);
      if (!authorized) continue;
      const entry: AuthorizedRevealedCardPayload = {
        stepId: step.id,
        cardId: card.id,
        ...(card.referenceAnswer !== undefined ? { referenceAnswer: card.referenceAnswer } : {}),
        ...(card.explanation !== undefined ? { explanation: card.explanation } : {}),
        ...(card.referenceMatches?.length ? { referenceMatches: card.referenceMatches } : {}),
      };
      if (
        isShipCruiseCard(step, card)
        && entry.referenceAnswer === undefined
        && card.explanation
      ) {
        entry.referenceAnswer = card.explanation;
      }
      revealedCards[card.id] = entry;
    }
  }

  let exercisesUnlocked = isTeacherOrFinished;
  if (!exercisesUnlocked) {
    const postSteps = input.manifest.steps.filter(
      (step) => step.bopppsStage?.toLowerCase().includes('post') || step.id === 'step-12',
    );
    const unlockSourceSteps = postSteps.length > 0 ? postSteps : input.manifest.steps;
    const requiredPairs: Array<{ stepId: string; cardId: string; stepCardIds: string[] }> = [];
    for (const step of unlockSourceSteps) {
      const stepCards = step.interactionSpec.activityCards ?? [];
      const stepCardIds = stepCards.map((c) => c.id);
      for (const card of stepCards) {
        const hasKey = Boolean(card.referenceAnswer) || Boolean(card.referenceMatches?.length);
        if (hasKey || isShipCruiseCard(step, card)) {
          requiredPairs.push({ stepId: step.id, cardId: card.id, stepCardIds });
        }
      }
    }
    exercisesUnlocked =
      requiredPairs.length > 0
      && requiredPairs.every(({ stepId, cardId, stepCardIds }) =>
        isCardRevealed(input.teacherSync, stepId, cardId, stepCardIds),
      );
  }

  let unlockedDeepDives: Record<string, string> | undefined;
  if (exercisesUnlocked && input.handoutBlocks?.length) {
    unlockedDeepDives = {};
    for (const block of input.handoutBlocks) {
      if (block.type === 'deepdive' && isAnswerBearingDeepDiveBlock(block)) {
        unlockedDeepDives[block.blockKey] = block.markdown;
      }
    }
  }

  let personalSummary: StudentPersonalRevealSummary | undefined;
  if (input.studentResponses) {
    const correctnessMap = extractCardCorrectnessMap(input.studentResponses, input.manifestHash);
    const allCardMap = new Map<string, string[]>();
    for (const step of input.manifest.steps) {
      allCardMap.set(step.id, (step.interactionSpec.activityCards ?? []).map((c) => c.id));
    }
    const isCardAuthorized = (stepId: string, cardId: string) =>
      isTeacherOrFinished
      || isCardRevealed(input.teacherSync, stepId, cardId, allCardMap.get(stepId));

    // Evaluate non-pre-assessment revealed cards for student summary (never compute pre-to-post gain)
    let checkedCount = 0;
    let correctCount = 0;
    for (const step of input.manifest.steps) {
      if (step.bopppsStage?.toLowerCase().includes('pre') || step.id === 'step-03') continue;
      for (const card of step.interactionSpec.activityCards ?? []) {
        if (!isCardAuthorized(step.id, card.id)) continue;
        const ok = correctnessMap.get(`${step.id}::${card.id}`);
        if (ok !== undefined) {
          checkedCount += 1;
          if (ok) correctCount += 1;
        }
      }
    }

    const goals: StudentPersonalGoalSummary[] =
      input.manifest.lessonId === '1-1'
        ? LESSON_1_1_GOAL_ANCHORS.map((anchor) => {
            const allAnchorsAuthorized = anchor.cardRefs.every((ref) =>
              isCardAuthorized(ref.stepId, ref.cardId),
            );
            const evaluated = anchor.cardRefs
              .filter((ref) => isCardAuthorized(ref.stepId, ref.cardId))
              .map((ref) => correctnessMap.get(`${ref.stepId}::${ref.cardId}`))
              .filter((v): v is boolean => v !== undefined);

            if (evaluated.some((ok) => !ok)) {
              return {
                goalId: anchor.goalId,
                title: anchor.title,
                status: 'needs_review',
                reviewTip: allAnchorsAuthorized
                  ? anchor.reviewTip
                  : '请结合本讲讲义对应小节复查本题思路，待本目标全部活动揭晓后查看完整诊断。',
              };
            }

            if (allAnchorsAuthorized && evaluated.length === anchor.cardRefs.length && evaluated.every(Boolean)) {
              return {
                goalId: anchor.goalId,
                title: anchor.title,
                status: 'achieved',
                reviewTip: '本目标对应核心检验已达成，课后可对照讲义速查表巩固。',
              };
            }

            return {
              goalId: anchor.goalId,
              title: anchor.title,
              status: 'pending',
              reviewTip: '待本目标对应的课堂活动全部揭晓并完成作答后生成个人达标诊断。',
            };
          })
        : [];

    personalSummary = {
      checkedCount,
      correctCount,
      goals,
    };
  }

  return {
    sessionId: input.sessionId,
    status: input.sessionStatus,
    manifestHash: input.manifestHash,
    revealedCards,
    revealedCardIds: Object.keys(revealedCards),
    exercisesUnlocked,
    ...(unlockedDeepDives && Object.keys(unlockedDeepDives).length > 0 ? { unlockedDeepDives } : {}),
    ...(personalSummary ? { personalSummary } : {}),
  };
}
