import type Redis from 'ioredis';

import { prisma } from '@/lib/prisma';
import { redisClient } from '@/lib/redis-client';
import type {
  InteractiveRuntimeActivityCardManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import { loadSessionBoundManifest } from '@/lib/session-bound-manifest';
import {
  evaluateShipCruiseSubmissionViaWasm,
  isShipCruiseCard,
  type ShipCruiseServerEvaluation,
} from '@/lib/ship-cruise-scoring';
import {
  anonymizeTelemetryForProjection,
  type ClassroomCardOptionSummary,
  type ClassroomHotspotBucket,
  type ClassroomMisconceptionBucket,
  type ClassroomOptionBucket,
  type ClassroomParamScatterPoint,
  type ClassroomRosterMember,
  type ClassroomShipCruiseGainBand,
  type ClassroomShipCruiseSummary,
  type ClassroomTelemetrySnapshot,
} from '@/features/interactive/classroom-runtime/types';

import { CLASSROOM_STREAM_HEARTBEAT_MS } from '../application/stream-policy';
import { readLatestTeacherSync } from './prisma-state-runtime';
import { isClassroomStreamEnabled } from './shared-classroom-reads';
import { readClassroomPulseSummary, teacherTelemetryChannel } from './pulse-window';

export const TEACHER_TELEMETRY_COALESCE_MS = 500;

interface TeacherHubRoom {
  listeners: Set<(payload: Uint8Array | null) => void>;
  projectionListeners: Set<(payload: Uint8Array | null) => void>;
  lastPayload?: Uint8Array;
  lastProjectionPayload?: Uint8Array;
  timer: ReturnType<typeof setTimeout> | null;
  reading: boolean;
  dirty: boolean;
  ready: Promise<unknown>;
}

interface TeacherHub {
  subscriber: Redis;
  rooms: Map<string, TeacherHubRoom>;
}

const TEACHER_HUB_KEY = Symbol.for('act.classroom-teacher-telemetry-hub');
const globalHub = globalThis as typeof globalThis & { [TEACHER_HUB_KEY]?: TeacherHub };
const encoder = new TextEncoder();
const heartbeat = encoder.encode('event: heartbeat\ndata: ok\n\n');

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function hasNonEmptyAnswer(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (typeof v === 'object') return Object.keys(asRecord(v)).length > 0;
  return true;
}

const SHIP_CRUISE_MODE_LABELS: Record<string, string> = {
  open_loop_fixed: '固定指令开环',
  prop_negative: '比例负反馈',
  ff_disturbance: '按可测扰动前馈',
  target_ff_plus_fb: '目标前馈＋负反馈',
  dist_ff_plus_fb: '扰动前馈＋负反馈',
};

const SHIP_CRUISE_GAIN_BAND_ORDER: Array<{ key: ClassroomShipCruiseGainBand; label: string }> = [
  { key: 'le_6', label: 'K ≤ 6.0' },
  { key: 'between_6_and_9_5', label: '6.0 < K < 9.5' },
  { key: 'ge_9_5', label: 'K ≥ 9.5' },
];

interface NormalizedCardSubmissionRecord {
  userId: string;
  stepId: string;
  cardId: string;
  responseKind: string;
  cardManifest?: InteractiveRuntimeActivityCardManifest;
  rawAnswer: unknown;
  payload: Record<string, unknown>;
  submittedAt: Date;
}

function expandStepResponseRecords(
  rows: Array<{
    userId: string;
    stepId: string;
    cardId: string;
    responseKind: string;
    answerPayload: unknown;
    submittedAt: Date;
    user?: { id: string; name: string | null } | null;
  }>,
  stepManifest: InteractiveRuntimeStepManifest | null | undefined,
): NormalizedCardSubmissionRecord[] {
  const cards = stepManifest?.interactionSpec.activityCards ?? [];
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const expanded: NormalizedCardSubmissionRecord[] = [];

  for (const row of rows) {
    const payload = asRecord(row.answerPayload);
    const answers = asRecord(payload.answers ?? payload.answerDigest);

    if (cards.length > 0) {
      const hasCardKeysInAnswers = Object.keys(answers).some((key) => cardsById.has(key));
      const isEnvelope =
        row.responseKind === 'manifest_step_response'
        || payload.responseKind === 'manifest_step_response'
        || hasCardKeysInAnswers;

      if (isEnvelope) {
        for (const card of cards) {
          let rawAnswer: unknown = answers[card.id];
          if (!hasNonEmptyAnswer(rawAnswer) && cards.length === 1) {
            rawAnswer = payload.value ?? payload.selected;
            if (
              !hasNonEmptyAnswer(rawAnswer)
              && (answers.controlMode !== undefined || answers.mode !== undefined || answers.engineeringFix !== undefined)
            ) {
              rawAnswer = answers;
            }
          }
          if (!hasNonEmptyAnswer(rawAnswer)) continue;
          expanded.push({
            userId: row.userId,
            stepId: row.stepId,
            cardId: card.id,
            responseKind: card.responseKind,
            cardManifest: card,
            rawAnswer,
            payload,
            submittedAt: row.submittedAt,
          });
        }
        continue;
      }

      const matchedCard = cardsById.get(row.cardId) ?? (cards.length === 1 ? cards[0] : undefined);
      if (!matchedCard) {
        continue;
      }
      const rawAnswer = payload.value ?? payload.selected ?? answers[matchedCard.id] ?? payload;
      expanded.push({
        userId: row.userId,
        stepId: row.stepId,
        cardId: matchedCard.id,
        responseKind: matchedCard.responseKind,
        cardManifest: matchedCard,
        rawAnswer,
        payload,
        submittedAt: row.submittedAt,
      });
      continue;
    }

    expanded.push({
      userId: row.userId,
      stepId: row.stepId,
      cardId: row.cardId,
      responseKind: row.responseKind,
      rawAnswer: payload.value ?? payload.selected ?? answers[row.cardId],
      payload,
      submittedAt: row.submittedAt,
    });
  }

  return expanded;
}

/**
 * Pure aggregator converting durable step responses + roster + sliding-window pulse
 * into a unified ClassroomTelemetrySnapshot for the teacher console & anonymized projection.
 */
export function aggregateTeacherTelemetry(input: {
  sessionId: string;
  status: string;
  joinCode?: string;
  activeStepId: string;
  rosterUsers: Array<{ id: string; name: string | null }>;
  responses: Array<{
    userId: string;
    stepId: string;
    cardId: string;
    responseKind: string;
    answerPayload: unknown;
    submittedAt: Date;
    user?: { id: string; name: string | null } | null;
  }>;
  pulse: ClassroomTelemetrySnapshot['pulse'];
  stepManifest?: InteractiveRuntimeStepManifest | null;
  shipCruiseEvaluations?: Map<string, ShipCruiseServerEvaluation>;
}): ClassroomTelemetrySnapshot {
  const rosterMap = new Map<string, ClassroomRosterMember>();
  for (const user of input.rosterUsers) {
    rosterMap.set(user.id, {
      userId: user.id,
      name: user.name?.trim() || '未命名学生',
      submittedStepIds: [],
      lastActiveAt: null,
    });
  }

  const activeRows: typeof input.responses = [];
  for (const row of input.responses) {
    const member = rosterMap.get(row.userId) ?? {
      userId: row.userId,
      name: row.user?.name?.trim() || '课堂成员',
      submittedStepIds: [],
      lastActiveAt: null,
    };
    if (!member.submittedStepIds.includes(row.stepId)) {
      member.submittedStepIds.push(row.stepId);
    }
    const iso = row.submittedAt.toISOString();
    if (!member.lastActiveAt || iso > member.lastActiveAt) {
      member.lastActiveAt = iso;
    }
    rosterMap.set(row.userId, member);

    if (row.stepId === input.activeStepId) {
      activeRows.push(row);
    }
  }

  // Expand manifest envelopes into per-card records and keep latest VALID submission per (userId, cardId)
  const latestByUserCard = new Map<string, NormalizedCardSubmissionRecord>();
  for (const rec of expandStepResponseRecords(activeRows, input.stepManifest)) {
    const payload = rec.payload;
    const answers = asRecord(payload.answers ?? payload);
    const key = `${rec.userId}::${rec.cardId}`;

    // Validate Ship Cruise parameter.set before admitting into latestByUserCard
    const shipCruiseCard = rec.cardManifest ? isShipCruiseCard(input.stepManifest, rec.cardManifest) : false;
    const isShipCruisePayload =
      shipCruiseCard
      || (rec.responseKind === 'parameter.set'
        && ('controlMode' in answers || 'engineeringFix' in answers || 'conflictIdentified' in answers));
    if (isShipCruisePayload) {
      const trustedShipEval =
        input.shipCruiseEvaluations?.get(key)
        ?? (payload.serverScored === true
          ? (asRecord(payload.shipCruiseEvaluationsByCard)[rec.cardId] as ShipCruiseServerEvaluation | undefined)
          : undefined);
      if (!trustedShipEval) {
        continue;
      }
      const prev = latestByUserCard.get(key);
      if (!prev || rec.submittedAt >= prev.submittedAt) {
        latestByUserCard.set(key, rec);
      }
      continue;
    }

    // Validate choice.single against authoritative card options BEFORE admitting into latestByUserCard
    if (rec.responseKind === 'choice.single' && rec.cardManifest?.options.length) {
      const rawSelected =
        typeof rec.rawAnswer === 'string'
          ? rec.rawAnswer.trim()
          : typeof payload.value === 'string'
            ? payload.value.trim()
            : typeof payload.selected === 'string'
              ? payload.selected.trim()
              : typeof answers[rec.cardId] === 'string'
                ? String(answers[rec.cardId]).trim()
                : '';
      const matchedOpt = rawSelected
        ? rec.cardManifest.options.find(
            (opt) =>
              opt.value.trim().toLowerCase() === rawSelected.toLowerCase()
              || opt.label.trim().toLowerCase() === rawSelected.toLowerCase(),
          )
        : undefined;
      if (!matchedOpt) {
        continue;
      }
      const prev = latestByUserCard.get(key);
      if (!prev || rec.submittedAt >= prev.submittedAt) {
        latestByUserCard.set(key, { ...rec, rawAnswer: matchedOpt.value });
      }
      continue;
    }

    const prev = latestByUserCard.get(key);
    if (!prev || rec.submittedAt >= prev.submittedAt) {
      latestByUserCard.set(key, rec);
    }
  }

  const submittedUsersByCard = new Map<string, Set<string>>();
  const anySubmittedUsersForStep = new Set<string>();
  const optionCountsByCard = new Map<string, Map<string, number>>();
  const misconceptionCountsByCard = new Map<
    string,
    Map<string, { label: string; count: number; remediationHint?: string }>
  >();
  const shipCruiseEvalByUser = new Map<string, ShipCruiseServerEvaluation>();
  const hotspotGrid = new Map<string, ClassroomHotspotBucket>();
  const scatterPoints: ClassroomParamScatterPoint[] = [];

  for (const rec of latestByUserCard.values()) {
    anySubmittedUsersForStep.add(rec.userId);
    let cardUsers = submittedUsersByCard.get(rec.cardId);
    if (!cardUsers) {
      cardUsers = new Set<string>();
      submittedUsersByCard.set(rec.cardId, cardUsers);
    }
    cardUsers.add(rec.userId);

    const payload = rec.payload;
    const answers = asRecord(payload.answers ?? payload);
    const memberName = rosterMap.get(rec.userId)?.name;

    // 1. Ship cruise parameter.set evaluation (never mixes into optionBuckets)
    const trustedShipEval =
      input.shipCruiseEvaluations?.get(`${rec.userId}::${rec.cardId}`)
      ?? (payload.serverScored === true
        ? (asRecord(payload.shipCruiseEvaluationsByCard)[rec.cardId] as ShipCruiseServerEvaluation | undefined)
        : undefined);
    const shipCruiseCard = rec.cardManifest ? isShipCruiseCard(input.stepManifest, rec.cardManifest) : false;
    if (trustedShipEval || (shipCruiseCard && rec.responseKind === 'parameter.set')) {
      if (trustedShipEval) {
        shipCruiseEvalByUser.set(rec.userId, trustedShipEval);
        const member = rosterMap.get(rec.userId);
        if (member) {
          const modeLabel = SHIP_CRUISE_MODE_LABELS[trustedShipEval.controlMode] ?? trustedShipEval.controlMode;
          member.latestAnswerSummary = `${modeLabel} · K=${trustedShipEval.k}`;
        }
      }
      continue;
    }

    // 2. Choice/poll answer buckets isolated strictly per cardId
    const isChoiceRecord =
      rec.responseKind === 'choice.single'
      || (!rec.cardManifest && rec.responseKind !== 'parameter.set' && !answers.hotspot_x && !answers.zeta);

    if (isChoiceRecord) {
      const selected =
        typeof rec.rawAnswer === 'string'
          ? rec.rawAnswer.trim()
          : typeof payload.value === 'string'
            ? payload.value.trim()
            : typeof payload.selected === 'string'
              ? payload.selected.trim()
              : typeof answers[rec.cardId] === 'string'
                ? String(answers[rec.cardId]).trim()
                : (Object.values(answers).find((v) => typeof v === 'string' && v.length > 0 && v.length <= 24) as string | undefined);

      if (selected) {
        let cardCounts = optionCountsByCard.get(rec.cardId);
        if (!cardCounts) {
          cardCounts = new Map<string, number>();
          optionCountsByCard.set(rec.cardId, cardCounts);
        }
        cardCounts.set(selected, (cardCounts.get(selected) ?? 0) + 1);

        const matchedOpt = rec.cardManifest?.options.find(
          (opt) => opt.value.trim().toLowerCase() === selected.toLowerCase() || opt.label.trim().toLowerCase() === selected.toLowerCase(),
        );
        if (matchedOpt?.misconceptionTag) {
          let mMap = misconceptionCountsByCard.get(rec.cardId);
          if (!mMap) {
            mMap = new Map();
            misconceptionCountsByCard.set(rec.cardId, mMap);
          }
          const prevM = mMap.get(matchedOpt.misconceptionTag);
          if (prevM) {
            prevM.count += 1;
          } else {
            mMap.set(matchedOpt.misconceptionTag, {
              label: matchedOpt.misconceptionLabel ?? matchedOpt.label,
              count: 1,
              ...(matchedOpt.remediationHint ? { remediationHint: matchedOpt.remediationHint } : {}),
            });
          }
        }

        const member = rosterMap.get(rec.userId);
        if (member) {
          member.latestAnswerSummary = (input.stepManifest?.interactionSpec.activityCards?.length ?? 0) > 1
            ? [member.latestAnswerSummary, `${rec.cardId}:${selected}`].filter(Boolean).join(' · ')
            : selected;
        }
      }
      continue;
    }

    // 3. Curve hotspot heatmap buckets
    const hx = Number(answers.hotspot_x ?? payload.hotspot_x);
    const hy = Number(answers.hotspot_y ?? payload.hotspot_y);
    const hRegion = typeof (answers.hotspot_region ?? payload.hotspot_region) === 'string'
      ? String(answers.hotspot_region ?? payload.hotspot_region)
      : 'point';
    if (Number.isFinite(hx) && Number.isFinite(hy)) {
      const bucketKey = `${hRegion}:${Math.round(hx * 4) / 4}:${Math.round(hy * 4) / 4}`;
      const existing = hotspotGrid.get(bucketKey);
      if (existing) {
        existing.count += 1;
      } else {
        hotspotGrid.set(bucketKey, {
          regionId: hRegion,
          x: Math.round(hx * 4) / 4,
          y: Math.round(hy * 4) / 4,
          count: 1,
        });
      }
      const member = rosterMap.get(rec.userId);
      if (member) member.latestAnswerSummary = `热区 (${hx.toFixed(1)}s, ${hy.toFixed(2)})`;
    }

    // 4. Feasible region (zeta, wn) scatter points
    const zeta = Number(answers.zeta ?? payload.zeta);
    const wn = Number(answers.wn ?? payload.wn);
    if (Number.isFinite(zeta) && Number.isFinite(wn) && wn > 0) {
      const satisfied =
        String(answers.feasible_satisfied ?? payload.feasible_satisfied) === 'true'
        || (zeta >= 0.5 && zeta * wn >= 2.0);
      scatterPoints.push({
        zeta,
        wn,
        satisfied,
        studentName: memberName,
      });
      const member = rosterMap.get(rec.userId);
      if (member) member.latestAnswerSummary = `ζ=${zeta.toFixed(2)}, ωn=${wn.toFixed(1)}`;
    }
  }

  const manifestCards = input.stepManifest?.interactionSpec.activityCards ?? [];
  const submittedCountByCard: Record<string, number> = {};
  for (const [cardId, users] of submittedUsersByCard.entries()) {
    submittedCountByCard[cardId] = users.size;
  }
  for (const card of manifestCards) {
    if (submittedCountByCard[card.id] === undefined) {
      submittedCountByCard[card.id] = 0;
    }
  }

  const submittedCountForStep = manifestCards.length > 0
    ? Array.from(anySubmittedUsersForStep).filter((userId) =>
        manifestCards.every((card) => submittedUsersByCard.get(card.id)?.has(userId)),
      ).length
    : anySubmittedUsersForStep.size;

  // Build isolated per-card option buckets & misconception buckets
  const optionBucketsByCard: Record<string, ClassroomCardOptionSummary> = {};
  const misconceptionBucketsByCard: Record<string, ClassroomMisconceptionBucket[]> = {};
  const manifestChoiceCards = manifestCards.filter((card) => card.responseKind === 'choice.single');
  const allChoiceCardIds = Array.from(
    new Set([
      ...manifestChoiceCards.map((c) => c.id),
      ...Array.from(optionCountsByCard.keys()),
    ]),
  );

  for (const cardId of allChoiceCardIds) {
    const cardManifest = manifestCards.find((c) => c.id === cardId);
    const counts = optionCountsByCard.get(cardId) ?? new Map<string, number>();
    const learnerCount = submittedUsersByCard.get(cardId)?.size ?? 0;
    const totalVotes = Array.from(counts.values()).reduce((sum, c) => sum + c, 0);

    let buckets: ClassroomOptionBucket[];
    if (cardManifest?.options.length) {
      // Only authoritative registered manifest options may appear in projection buckets
      buckets = cardManifest.options.map((opt) => {
        const count = counts.get(opt.value) ?? 0;
        return {
          value: opt.value,
          label: opt.label,
          count,
          percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
        };
      });
    } else {
      buckets = Array.from(counts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([value, count]) => ({
          value,
          label: value,
          count,
          percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
        }));
    }

    optionBucketsByCard[cardId] = {
      cardId,
      ...(cardManifest?.title ? { cardTitle: cardManifest.title } : {}),
      learnerCount,
      buckets,
    };

    const mCounts = misconceptionCountsByCard.get(cardId);
    if (mCounts && mCounts.size > 0) {
      misconceptionBucketsByCard[cardId] = Array.from(mCounts.entries())
        .sort(([, a], [, b]) => b.count - a.count)
        .map(([tag, info]) => ({
          tag,
          label: info.label,
          count: info.count,
          percentage: learnerCount > 0 ? Math.round((info.count / learnerCount) * 100) : 0,
          ...(info.remediationHint ? { remediationHint: info.remediationHint } : {}),
        }));
    }
  }

  const primaryChoiceCardId = manifestChoiceCards[0]?.id ?? allChoiceCardIds[0];
  const primarySummary = primaryChoiceCardId ? optionBucketsByCard[primaryChoiceCardId] : undefined;
  const optionBuckets: ClassroomOptionBucket[] = primarySummary ? primarySummary.buckets : [];
  const optionBucketsLearnerCount = primarySummary?.learnerCount ?? 0;

  let shipCruiseSummary: ClassroomShipCruiseSummary | undefined;
  const hasShipCardInManifest = manifestCards.some((c) => isShipCruiseCard(input.stepManifest, c));
  if (shipCruiseEvalByUser.size > 0 || hasShipCardInManifest) {
    const validLearnerCount = shipCruiseEvalByUser.size;
    const modeCounts = new Map<string, number>();
    const gainBandCounts = new Map<ClassroomShipCruiseGainBand, number>();
    let feedbackLearnerCount = 0;
    let windSatisfiedCount = 0;
    let noiseSatisfiedCount = 0;
    let conflictRecognizedCount = 0;
    let validFixCount = 0;

    for (const ev of shipCruiseEvalByUser.values()) {
      modeCounts.set(ev.controlMode, (modeCounts.get(ev.controlMode) ?? 0) + 1);
      if (ev.hasFeedbackMode && ev.gainBand) {
        feedbackLearnerCount += 1;
        gainBandCounts.set(ev.gainBand, (gainBandCounts.get(ev.gainBand) ?? 0) + 1);
      }
      if (ev.windSatisfied) windSatisfiedCount += 1;
      if (ev.noiseSatisfied) noiseSatisfiedCount += 1;
      if (ev.conflictRecognized) conflictRecognizedCount += 1;
      if (ev.validFix) validFixCount += 1;
    }

    const controlModeBuckets: ClassroomOptionBucket[] = Object.entries(SHIP_CRUISE_MODE_LABELS).map(
      ([modeKey, modeLabel]) => {
        const count = modeCounts.get(modeKey) ?? 0;
        return {
          value: modeKey,
          label: modeLabel,
          count,
          percentage: validLearnerCount > 0 ? Math.round((count / validLearnerCount) * 100) : 0,
        };
      },
    );

    const gainBandBuckets: ClassroomOptionBucket[] = SHIP_CRUISE_GAIN_BAND_ORDER.map(({ key, label }) => {
      const count = gainBandCounts.get(key) ?? 0;
      return {
        value: key,
        label,
        count,
        percentage: feedbackLearnerCount > 0 ? Math.round((count / feedbackLearnerCount) * 100) : 0,
      };
    });

    shipCruiseSummary = {
      validLearnerCount,
      controlModeBuckets,
      gainBandBuckets,
      feedbackLearnerCount,
      windSatisfiedCount,
      noiseSatisfiedCount,
      conflictRecognizedCount,
      validFixCount,
      windSatisfiedRate: validLearnerCount > 0 ? Math.round((windSatisfiedCount / validLearnerCount) * 100) : 0,
      noiseSatisfiedRate: validLearnerCount > 0 ? Math.round((noiseSatisfiedCount / validLearnerCount) * 100) : 0,
      conflictRecognizedRate: validLearnerCount > 0 ? Math.round((conflictRecognizedCount / validLearnerCount) * 100) : 0,
      validFixRate: validLearnerCount > 0 ? Math.round((validFixCount / validLearnerCount) * 100) : 0,
    };
  }

  return {
    sessionId: input.sessionId,
    status: input.status,
    joinCode: input.joinCode,
    totalJoined: rosterMap.size,
    activeStepId: input.activeStepId,
    submittedCountForStep,
    ...(Object.keys(submittedCountByCard).length > 0 ? { submittedCountByCard } : {}),
    optionBuckets,
    optionBucketsLearnerCount,
    ...(Object.keys(optionBucketsByCard).length > 0 ? { optionBucketsByCard } : {}),
    ...(Object.keys(misconceptionBucketsByCard).length > 0 ? { misconceptionBucketsByCard } : {}),
    ...(shipCruiseSummary ? { shipCruiseSummary } : {}),
    hotspotBuckets: Array.from(hotspotGrid.values()),
    scatterPoints,
    pulse: input.pulse,
    roster: Array.from(rosterMap.values()),
    updatedAt: Date.now(),
  };
}

export async function buildTeacherTelemetrySnapshot(
  sessionId: string,
  explicitStepId?: string | null,
): Promise<ClassroomTelemetrySnapshot | null> {
  const [session, teacherSync, responses, boundManifest] = await Promise.all([
    prisma.classSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        status: true,
        joinCode: true,
        currentItemId: true,
        class: {
          select: {
            students: {
              select: {
                user: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
    readLatestTeacherSync(sessionId),
    prisma.studentStepResponse.findMany({
      where: { sessionId },
      select: {
        userId: true,
        stepId: true,
        responseData: true,
        submittedAt: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { submittedAt: 'asc' },
    }),
    loadSessionBoundManifest(sessionId, null, { strictBinding: true }),
  ]);

  if (!session || boundManifest.manifestHashMismatch || boundManifest.strictBindingFailed || !boundManifest.manifest) {
    return null;
  }

  const syncData = asRecord(teacherSync?.data);
  const activeStepId =
    explicitStepId?.trim()
    || (typeof syncData.activeStepId === 'string' && syncData.activeStepId.trim())
    || (typeof syncData.currentStepId === 'string' && syncData.currentStepId.trim())
    || session.currentItemId
    || 'step-01';

  const pulse = await readClassroomPulseSummary(sessionId, 60, undefined, activeStepId);
  const stepManifest = boundManifest.manifest.steps.find((s) => s.id === activeStepId) ?? null;
  if (!stepManifest) {
    return null;
  }

  const rosterUsers = session.class?.students.map((s) => s.user) ?? [];
  const normalizedResponses = responses.map((row) => {
    const data = asRecord(row.responseData);
    const cardId = typeof data.cardId === 'string' ? data.cardId : row.stepId;
    const responseKind = typeof data.responseKind === 'string' ? data.responseKind : 'unknown';
    return {
      userId: row.userId,
      stepId: row.stepId,
      cardId,
      responseKind,
      answerPayload: row.responseData,
      submittedAt: row.submittedAt,
      user: row.user,
    };
  });

  // Server-recompute Ship Cruise evaluations via Rust WASM for activeStepId (oldest->newest valid wins)
  const shipCruiseEvaluations = new Map<string, ShipCruiseServerEvaluation>();
  const shipCards = (stepManifest?.interactionSpec.activityCards ?? []).filter((c) =>
    isShipCruiseCard(stepManifest, c),
  );
  if (shipCards.length > 0) {
    const activeExpanded = expandStepResponseRecords(
      normalizedResponses.filter((r) => r.stepId === activeStepId),
      stepManifest,
    ).sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());
    for (const rec of activeExpanded) {
      if (!shipCards.some((c) => c.id === rec.cardId)) continue;
      const evaluated = await evaluateShipCruiseSubmissionViaWasm(rec.rawAnswer);
      if (evaluated) {
        shipCruiseEvaluations.set(`${rec.userId}::${rec.cardId}`, evaluated);
      }
    }
  }

  return aggregateTeacherTelemetry({
    sessionId: session.id,
    status: session.status,
    joinCode: session.joinCode,
    activeStepId,
    rosterUsers,
    responses: normalizedResponses,
    pulse,
    stepManifest,
    ...(shipCruiseEvaluations.size > 0 ? { shipCruiseEvaluations } : {}),
  });
}

export async function buildProjectionTelemetrySnapshot(
  sessionId: string,
  explicitStepId?: string | null,
): Promise<ClassroomTelemetrySnapshot | null> {
  const fullSnapshot = await buildTeacherTelemetrySnapshot(sessionId, explicitStepId);
  return fullSnapshot ? anonymizeTelemetryForProjection(fullSnapshot) : null;
}

function getTeacherHub(redis: Redis): TeacherHub {
  if (globalHub[TEACHER_HUB_KEY]) return globalHub[TEACHER_HUB_KEY];
  const subscriber = redis.duplicate({
    maxRetriesPerRequest: 0,
    enableOfflineQueue: true,
    commandTimeout: 3000,
  });
  const hub: TeacherHub = { subscriber, rooms: new Map() };
  globalHub[TEACHER_HUB_KEY] = hub;

  subscriber.on('message', (channel: string) => {
    const sessionId = channel
      .replace(/^channel:session:/, '')
      .replace(/:teacher$/, '');
    const room = hub.rooms.get(sessionId);
    if (room) scheduleCoalescedRefresh(hub, sessionId, room);
  });

  subscriber.on('close', () => {
    if (globalHub[TEACHER_HUB_KEY] === hub) delete globalHub[TEACHER_HUB_KEY];
    for (const room of hub.rooms.values()) {
      if (room.timer) clearTimeout(room.timer);
      for (const listener of room.listeners) listener(null);
      for (const listener of room.projectionListeners) listener(null);
    }
    hub.rooms.clear();
    subscriber.disconnect();
  });

  subscriber.on('error', () => {
    // Clients automatically fall back to HTTP polling
  });

  return hub;
}

function scheduleCoalescedRefresh(hub: TeacherHub, sessionId: string, room: TeacherHubRoom) {
  room.dirty = true;
  if (room.timer) return;
  room.timer = setTimeout(() => {
    room.timer = null;
    void flushRoom(hub, sessionId, room);
  }, TEACHER_TELEMETRY_COALESCE_MS);
}

async function flushRoom(hub: TeacherHub, sessionId: string, room: TeacherHubRoom) {
  if (room.reading) return;
  room.reading = true;
  try {
    while (room.dirty && hub.rooms.get(sessionId) === room) {
      room.dirty = false;
      const snapshot = await buildTeacherTelemetrySnapshot(sessionId);
      if (hub.rooms.get(sessionId) !== room) return;
      if (!snapshot) {
        for (const listener of room.listeners) listener(null);
        for (const listener of room.projectionListeners) listener(null);
        return;
      }
      const frame = encoder.encode(`data: ${JSON.stringify({ type: 'telemetry', data: snapshot })}\n\n`);
      const projectionSnapshot = anonymizeTelemetryForProjection(snapshot);
      const projectionFrame = encoder.encode(
        `data: ${JSON.stringify({ type: 'telemetry', data: projectionSnapshot })}\n\n`,
      );
      room.lastPayload = frame;
      room.lastProjectionPayload = projectionFrame;
      for (const listener of room.listeners) listener(frame);
      for (const listener of room.projectionListeners) listener(projectionFrame);
    }
  } catch (error) {
    console.warn('[Teacher telemetry stream] refresh failed', error);
    for (const listener of room.listeners) listener(null);
    for (const listener of room.projectionListeners) listener(null);
  } finally {
    room.reading = false;
  }
}

/**
 * 500ms trailing-coalescing SSE stream exclusively for authenticated teachers/admins.
 * Projection mode emits strictly anonymized server-side DTOs before SSE framing.
 */
export function openTeacherTelemetryStreamAdapter(
  request: Request,
  sessionId: string,
  options?: { projectionOnly?: boolean },
) {
  const projectionOnly = options?.projectionOnly === true;
  const redis = redisClient.getClient();
  if (!isClassroomStreamEnabled() || redis?.status !== 'ready') {
    return new Response('Teacher telemetry stream unavailable', { status: 503 });
  }

  const hub = getTeacherHub(redis);
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const baseChannel = `channel:session:${sessionId}`;
      const teacherChannel = teacherTelemetryChannel(sessionId);

      let room = hub.rooms.get(sessionId);
      if (!room) {
        const next: TeacherHubRoom = {
          listeners: new Set(),
          projectionListeners: new Set(),
          timer: null,
          reading: false,
          dirty: true,
          ready: Promise.all([
            hub.subscriber.subscribe(baseChannel),
            hub.subscriber.subscribe(teacherChannel),
          ]),
        };
        hub.rooms.set(sessionId, next);
        void next.ready
          .then(() => flushRoom(hub, sessionId, next))
          .catch(() => {
            for (const fn of next.listeners) fn(null);
            for (const fn of next.projectionListeners) fn(null);
          });
        room = next;
      }

      const listener = (frame: Uint8Array | null) => {
        if (closed) return;
        if (!frame) {
          close();
          return;
        }
        if ((controller.desiredSize ?? 0) > 0) {
          controller.enqueue(frame);
        }
      };

      const interval = setInterval(() => {
        if (!closed && (controller.desiredSize ?? 0) > 0) {
          controller.enqueue(heartbeat);
        }
      }, CLASSROOM_STREAM_HEARTBEAT_MS);

      const targetListeners = projectionOnly ? room.projectionListeners : room.listeners;

      const detach = () => {
        if (closed) return;
        closed = true;
        clearInterval(interval);
        request.signal.removeEventListener('abort', close);
        room?.listeners.delete(listener);
        room?.projectionListeners.delete(listener);
        if (
          room
          && room.listeners.size === 0
          && room.projectionListeners.size === 0
          && hub.rooms.get(sessionId) === room
        ) {
          if (room.timer) clearTimeout(room.timer);
          hub.rooms.delete(sessionId);
          void hub.subscriber.unsubscribe(baseChannel, teacherChannel).catch(() => undefined);
        }
      };

      const close = () => {
        if (closed) return;
        detach();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      cleanup = detach;
      request.signal.addEventListener('abort', close, { once: true });
      if (request.signal.aborted) {
        close();
        return;
      }

      targetListeners.add(listener);
      const cached = projectionOnly ? room.lastProjectionPayload : room.lastPayload;
      if (cached) {
        listener(cached);
      }
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'private, no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
