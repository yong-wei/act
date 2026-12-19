import type {
  InteractiveRuntimeActivityCardManifest,
  InteractiveRuntimeChoiceOptionManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import { getInteractiveResponseKindMetadata } from '@/lib/interactive-response-contracts';
import {
  isManifestObjectiveResponseKind,
  scoreManifestObjectiveCard,
} from '@/lib/manifest-objective-scoring';
import {
  evaluateShipCruiseSubmissionViaWasm,
  isShipCruiseCard,
  type ShipCruiseServerEvaluation,
} from '@/lib/ship-cruise-scoring';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function hasAnswerValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'object') return Object.keys(asRecord(value)).length > 0;
  return true;
}

function normalizeAnswerValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

function matchChoiceOption(
  card: InteractiveRuntimeActivityCardManifest,
  submitted: string | undefined,
): InteractiveRuntimeChoiceOptionManifest | undefined {
  if (!submitted) return undefined;
  const target = submitted.trim().toLowerCase();
  return card.options.find(
    (opt) => opt.value.trim().toLowerCase() === target || opt.label.trim().toLowerCase() === target,
  );
}

function extractRawCardAnswers(
  payload: Record<string, unknown>,
  cards: InteractiveRuntimeActivityCardManifest[],
): Record<string, unknown> {
  const answersSource = asRecord(payload.answers);
  const digestSource = asRecord(payload.answerDigest);
  const merged: Record<string, unknown> = {
    ...digestSource,
    ...answersSource,
  };

  if (Object.keys(merged).length === 0 && cards.length === 1) {
    const onlyCard = cards[0]!;
    const fallbackValue = payload.value ?? payload.selected;
    if (fallbackValue !== undefined) {
      merged[onlyCard.id] = fallbackValue;
    } else if (
      payload.controlMode !== undefined
      || payload.mode !== undefined
      || payload.engineeringFix !== undefined
    ) {
      merged[onlyCard.id] = {
        controlMode: payload.controlMode ?? payload.mode,
        k: payload.k ?? payload.K ?? payload.feedbackGainK,
        conflictIdentified: payload.conflictIdentified ?? payload.conflict,
        engineeringFix: payload.engineeringFix ?? payload.fix,
      };
    }
  }

  return merged;
}

export interface ServerManifestScoringReport {
  payload: Record<string, unknown>;
  validCardIds: string[];
  rejectedCardIds: string[];
  unreleasedCardIds: string[];
}

export async function evaluateAndApplyServerManifestScoring(
  payload: Record<string, unknown>,
  step: InteractiveRuntimeStepManifest,
  boundManifestHash: string | null,
  options?: { authorizedCardIds?: Set<string> | null },
): Promise<ServerManifestScoringReport> {
  const {
    score: _clientScore,
    isCorrect: _clientIsCorrect,
    correctCount: _clientCorrectCount,
    objectiveTotal: _clientObjectiveTotal,
    questionSummaries: _clientQuestionSummaries,
    responseSummaries: _clientResponseSummaries,
    referenceAnswer: _clientRefAnswer,
    shipCruiseEvaluationsByCard: _clientShipEval,
    serverScored: _clientServerScored,
    boundManifestHash: _clientManifestHash,
    misconceptionTag: _clientMisconceptionTag,
    misconceptionTags: _clientMisconceptionTags,
    ...cleanBase
  } = payload;

  const cards = step.interactionSpec.activityCards ?? [];
  if (cards.length === 0) {
    return {
      payload: cleanBase,
      validCardIds: [],
      rejectedCardIds: [],
      unreleasedCardIds: [],
    };
  }

  const rawCardAnswers = extractRawCardAnswers(payload, cards);
  const sanitizedAnswerStrings: Record<string, string> = {};
  const questionSummaries: Array<Record<string, unknown>> = [];
  const responseSummaries: Array<Record<string, unknown>> = [];
  const shipCruiseEvaluationsByCard: Record<string, ShipCruiseServerEvaluation> = {};
  const validCardIds: string[] = [];
  const rejectedCardIds: string[] = [];
  const unreleasedCardIds: string[] = [];

  for (const card of cards) {
    const rawCardAnswer = rawCardAnswers[card.id];
    const answered = hasAnswerValue(rawCardAnswer);
    const normalizedAnswerStr = normalizeAnswerValue(rawCardAnswer);
    const shipCard = isShipCruiseCard(step, card);
    const flatShipCandidate =
      !answered && shipCard && cards.length === 1 && Object.keys(rawCardAnswers).length > 0
        ? rawCardAnswers
        : null;

    if (
      (answered || Boolean(flatShipCandidate))
      && options?.authorizedCardIds
      && !options.authorizedCardIds.has(card.id)
    ) {
      unreleasedCardIds.push(card.id);
      continue;
    }

    const metadata = getInteractiveResponseKindMetadata(card.responseKind);

    if (isManifestObjectiveResponseKind(card.responseKind)) {
      if (card.responseKind === 'choice.single' && card.options.length > 0) {
        if (!answered) {
          continue;
        }
        const matchedOpt = matchChoiceOption(card, normalizedAnswerStr);
        if (!matchedOpt) {
          rejectedCardIds.push(card.id);
          continue;
        }
        const canonicalValue = matchedOpt.value;
        sanitizedAnswerStrings[card.id] = canonicalValue;
        validCardIds.push(card.id);
        const scoring = scoreManifestObjectiveCard(card, canonicalValue);
        const misconceptionTag = scoring.isCorrect === false ? matchedOpt.misconceptionTag : undefined;
        responseSummaries.push({
          cardId: card.id,
          title: card.title,
          responseKind: scoring.kind,
          legacyResponseKind: card.legacyResponseKind,
          responseCategory: metadata.category,
          answered: scoring.answered,
          submittedAnswer: canonicalValue,
          scoringSupported: typeof scoring.score === 'number',
          unsupportedReason: scoring.unsupportedReason,
        });
        questionSummaries.push({
          questionId: card.id,
          title: card.title,
          responseKind: scoring.kind,
          legacyResponseKind: card.legacyResponseKind,
          responseCategory: metadata.category,
          studentAnswer: canonicalValue,
          referenceAnswer: card.referenceAnswer,
          referenceValue: scoring.referenceValue,
          answered: scoring.answered,
          isCorrect: scoring.isCorrect,
          score: scoring.score,
          scoringVersion: scoring.scoringVersion,
          normalizedSubmitted: scoring.normalizedSubmitted,
          normalizedReference: scoring.normalizedReference,
          scoringDetail: scoring.detail,
          unsupportedReason: scoring.unsupportedReason,
          ...(misconceptionTag ? { misconceptionTag } : {}),
        });
        continue;
      }

      if (answered && normalizedAnswerStr.trim()) {
        sanitizedAnswerStrings[card.id] = normalizedAnswerStr;
        validCardIds.push(card.id);
      }
      const scoring = scoreManifestObjectiveCard(card, rawCardAnswer);
      const matchedOpt = matchChoiceOption(card, normalizedAnswerStr);
      const misconceptionTag = scoring.isCorrect === false ? matchedOpt?.misconceptionTag : undefined;
      responseSummaries.push({
        cardId: card.id,
        title: card.title,
        responseKind: scoring.kind,
        legacyResponseKind: card.legacyResponseKind,
        responseCategory: metadata.category,
        answered: scoring.answered,
        submittedAnswer: scoring.answered ? normalizedAnswerStr : null,
        scoringSupported: typeof scoring.score === 'number',
        unsupportedReason: scoring.unsupportedReason,
      });

      if (scoring.referenceValue !== undefined || scoring.answered || scoring.unsupportedReason) {
        questionSummaries.push({
          questionId: card.id,
          title: card.title,
          responseKind: scoring.kind,
          legacyResponseKind: card.legacyResponseKind,
          responseCategory: metadata.category,
          studentAnswer: scoring.answered ? normalizedAnswerStr : null,
          referenceAnswer: card.referenceAnswer,
          referenceValue: scoring.referenceValue,
          answered: scoring.answered,
          isCorrect: scoring.isCorrect,
          score: scoring.score,
          scoringVersion: scoring.scoringVersion,
          normalizedSubmitted: scoring.normalizedSubmitted,
          normalizedReference: scoring.normalizedReference,
          scoringDetail: scoring.detail,
          unsupportedReason: scoring.unsupportedReason,
          ...(misconceptionTag ? { misconceptionTag } : {}),
        });
      }
      continue;
    }

    if (shipCard) {
      const rawCandidate = answered ? rawCardAnswer : flatShipCandidate;
      const evaluation = rawCandidate ? await evaluateShipCruiseSubmissionViaWasm(rawCandidate) : null;
      if (!evaluation) {
        if (rawCandidate) rejectedCardIds.push(card.id);
        continue;
      }
      const serialized = normalizedAnswerStr || JSON.stringify(rawCandidate);
      sanitizedAnswerStrings[card.id] = serialized;
      validCardIds.push(card.id);
      shipCruiseEvaluationsByCard[card.id] = evaluation;
      questionSummaries.push({
        questionId: card.id,
        title: card.title,
        responseKind: card.responseKind,
        legacyResponseKind: card.legacyResponseKind,
        responseCategory: metadata.category,
        studentAnswer: serialized,
        answered: true,
        isCorrect: evaluation.isCorrect,
        score: evaluation.score,
        scoringVersion: evaluation.scoringVersion,
        scoringDetail: {
          controlMode: evaluation.controlMode,
          hasFeedbackMode: evaluation.hasFeedbackMode,
          k: evaluation.k,
          gainBand: evaluation.gainBand,
          windExtraDrop: evaluation.windExtraDrop,
          absDeltaU: evaluation.absDeltaU,
          windSatisfied: evaluation.windSatisfied,
          noiseSatisfied: evaluation.noiseSatisfied,
          conflictRecognized: evaluation.conflictRecognized,
          engineeringFix: evaluation.engineeringFix,
          validFix: evaluation.validFix,
        },
        ...(evaluation.misconceptionTag ? { misconceptionTag: evaluation.misconceptionTag } : {}),
      });
      responseSummaries.push({
        cardId: card.id,
        title: card.title,
        responseKind: card.responseKind,
        legacyResponseKind: card.legacyResponseKind,
        responseCategory: metadata.category,
        answered: true,
        submittedAnswer: serialized,
        scoringSupported: true,
      });
      continue;
    }

    if (answered && normalizedAnswerStr.trim()) {
      sanitizedAnswerStrings[card.id] = normalizedAnswerStr;
      validCardIds.push(card.id);
    }
    responseSummaries.push({
      cardId: card.id,
      title: card.title,
      responseKind: card.responseKind,
      legacyResponseKind: card.legacyResponseKind,
      responseCategory: metadata.category,
      answered,
      submittedAnswer: answered ? normalizedAnswerStr : null,
      scoringSupported: false,
      unsupportedReason:
        metadata.scoring === 'subjective' ? 'subjective_response_kind' : `${metadata.category}_response_kind`,
    });
  }

  const scoreable = questionSummaries.filter((item) => typeof item.score === 'number');
  const scoringSupported = scoreable.length > 0;
  const correctCount = scoreable.filter((item) => item.isCorrect === true).length;
  const objectiveTotal = scoreable.length;
  const score = scoringSupported
    ? roundScore((scoreable.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / objectiveTotal) * 100)
    : undefined;
  const evidenceQuality = scoringSupported
    ? 'rich'
    : Object.keys(sanitizedAnswerStrings).length > 0
      ? 'partial'
      : 'missing';

  return {
    payload: {
      ...cleanBase,
      answers: sanitizedAnswerStrings,
      answerDigest: sanitizedAnswerStrings,
      responseSummaries,
      questionSummaries,
      scoringSupported,
      evidenceQuality,
      serverScored: true,
      ...(boundManifestHash ? { boundManifestHash } : {}),
      ...(scoringSupported ? { correctCount, objectiveTotal, score } : {}),
      ...(Object.keys(shipCruiseEvaluationsByCard).length > 0 ? { shipCruiseEvaluationsByCard } : {}),
    },
    validCardIds,
    rejectedCardIds,
    unreleasedCardIds,
  };
}

/**
 * Strip untrusted client scoring fields and authoritatively re-score an entire
 * manifest step submission against the session-bound manifest revision and Rust WASM.
 */
export async function applyServerAuthoritativeManifestScoring(
  payload: Record<string, unknown>,
  step: InteractiveRuntimeStepManifest,
  boundManifestHash: string | null,
): Promise<Record<string, unknown>> {
  const report = await evaluateAndApplyServerManifestScoring(payload, step, boundManifestHash);
  return report.payload;
}
