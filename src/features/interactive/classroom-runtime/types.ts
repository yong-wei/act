import type {
  InteractiveRuntimeManifest,
  InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';

export const STAGE_CANVAS_WIDTH = 1600;
export const STAGE_CANVAS_HEIGHT = 900;

export type ClassroomOverlayMode = 'none' | 'stats' | 'qr' | 'blackout';

export type ClassroomViewerRole = 'teacher' | 'student' | 'guest' | 'replay';

export interface ClassroomStageSyncPayload {
  activeStepId: string;
  activeBeatIndex: number;
  activeOverlay: ClassroomOverlayMode;
  countdownEndsAt: number | null;
  releasedStepIds: string[];
  revealedStepIds: string[];
  releasedCardIds?: string[];
  revealedCardIds?: string[];
  stepRevealProgress: Record<string, number>;
  openBrowse: boolean;
  updatedAt: number;
}

export const MIN_PROJECTION_SAMPLE = 5;

export interface ClassroomOptionBucket {
  value: string;
  label: string;
  count: number;
  percentage: number;
  isReference?: boolean;
}

export interface ClassroomCardOptionSummary {
  cardId: string;
  cardTitle?: string;
  learnerCount: number;
  suppressed?: boolean;
  minSampleThreshold?: number;
  buckets: ClassroomOptionBucket[];
}

export interface ClassroomMisconceptionBucket {
  tag: string;
  label: string;
  count: number;
  percentage: number;
  remediationHint?: string;
}

export type ClassroomShipCruiseGainBand = 'le_6' | 'between_6_and_9_5' | 'ge_9_5';

export interface ClassroomShipCruiseSummary {
  validLearnerCount: number;
  suppressed?: boolean;
  minSampleThreshold?: number;
  controlModeBuckets: ClassroomOptionBucket[];
  gainBandBuckets: ClassroomOptionBucket[];
  feedbackLearnerCount: number;
  windSatisfiedCount: number;
  noiseSatisfiedCount: number;
  conflictRecognizedCount: number;
  validFixCount: number;
  windSatisfiedRate: number;
  noiseSatisfiedRate: number;
  conflictRecognizedRate: number;
  validFixRate: number;
  gainBandSuppressed?: boolean;
}

export interface ClassroomHotspotBucket {
  regionId: string;
  x: number;
  y: number;
  count: number;
}

export interface ClassroomParamScatterPoint {
  zeta: number;
  wn: number;
  satisfied: boolean;
  /** Only populated in teacher console private view; stripped in anonymized projection */
  studentName?: string;
}

export interface ClassroomConfusionPulseSummary {
  windowSec: number;
  stepId?: string;
  understoodCount: number;
  confusedCount: number;
  totalCount?: number;
  confusedRatio: number;
  suggestSlowDown?: boolean;
  sampleSuppressed?: boolean;
  minSampleThreshold?: number;
  updatedAt: number;
}

export interface ClassroomRosterMember {
  userId: string;
  name: string;
  submittedStepIds: string[];
  lastActiveAt: string | null;
  latestAnswerSummary?: string;
}

export interface ClassroomTelemetrySnapshot {
  sessionId: string;
  status: 'PENDING' | 'ACTIVE' | 'PAUSED' | 'FINISHED' | string;
  joinCode?: string;
  totalJoined: number;
  activeStepId: string;
  submittedCountForStep: number;
  submittedCountByCard?: Record<string, number>;
  optionBuckets: ClassroomOptionBucket[];
  optionBucketsLearnerCount?: number;
  optionBucketsSuppressed?: boolean;
  optionBucketsByCard?: Record<string, ClassroomCardOptionSummary>;
  misconceptionBucketsByCard?: Record<string, ClassroomMisconceptionBucket[]>;
  shipCruiseSummary?: ClassroomShipCruiseSummary;
  hotspotBuckets: ClassroomHotspotBucket[];
  scatterPoints: ClassroomParamScatterPoint[];
  pulse: ClassroomConfusionPulseSummary;
  /** Teacher-only named roster; MUST be omitted in projection overlays and student payloads */
  roster?: ClassroomRosterMember[];
  updatedAt: number;
}

export interface ClassroomBroadcastMessage {
  type:
    | 'sync-state'
    | 'request-state'
    | 'set-step-beat'
    | 'toggle-release'
    | 'toggle-reveal'
    | 'toggle-open-browse'
    | 'set-overlay'
    | 'start-countdown'
    | 'clear-annotations';
  sessionId: string;
  sender: 'stage' | 'console';
  sentAt: number;
  payload?: Partial<ClassroomStageSyncPayload> & {
    stepId?: string;
    cardId?: string;
    beatIndex?: number;
    overlay?: ClassroomOverlayMode;
    durationSec?: number;
  };
}

export interface ClassroomStageRuntimeContext {
  manifest: InteractiveRuntimeManifest;
  step: InteractiveRuntimeStepManifest;
  stepIndex: number;
  totalSteps: number;
  beatIndex: number;
  totalBeats: number;
  role: ClassroomViewerRole;
  isActivityReleased: boolean;
  isAnswerRevealed: boolean;
  mediaBaseUrl: string;
  telemetry?: ClassroomTelemetrySnapshot | null;
}

export const DEFAULT_CLASSROOM_SYNC_PAYLOAD: Omit<ClassroomStageSyncPayload, 'activeStepId'> = {
  activeBeatIndex: 0,
  activeOverlay: 'none',
  countdownEndsAt: null,
  releasedStepIds: [],
  revealedStepIds: [],
  releasedCardIds: [],
  revealedCardIds: [],
  stepRevealProgress: {},
  openBrowse: false,
  updatedAt: 0,
};

export function isCardReleased(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  cardId: string,
  stepCardIds?: string[],
): boolean {
  const cardList = sync.releasedCardIds ?? [];
  if (stepCardIds && stepCardIds.length > 1) {
    if (cardList.includes(cardId)) return true;
    // If card-level release entries already exist for this multi-card step, honor them exclusively
    if (stepCardIds.some((id) => cardList.includes(id))) return false;
  }
  return cardList.includes(cardId) || sync.releasedStepIds.includes(stepId);
}

export function isCardRevealed(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  cardId: string,
  stepCardIds?: string[],
): boolean {
  const cardList = sync.revealedCardIds ?? [];
  if (stepCardIds && stepCardIds.length > 1) {
    if (cardList.includes(cardId)) return true;
    // If card-level reveal entries already exist for this multi-card step, honor them exclusively
    if (stepCardIds.some((id) => cardList.includes(id))) return false;
  }
  return cardList.includes(cardId) || sync.revealedStepIds.includes(stepId);
}

/**
 * Unified step-level release transition shared across main stage, console, keyboard
 * shortcuts, and BroadcastChannel so closing a step always clears card-level authorizations too.
 */
export function toggleStepReleaseInSync(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  stepCardIds: string[],
): ClassroomStageSyncPayload {
  const isStepActive =
    sync.releasedStepIds.includes(stepId)
    || (stepCardIds.length > 0 && stepCardIds.every((cid) => (sync.releasedCardIds ?? []).includes(cid)));
  if (isStepActive) {
    const cardSet = new Set(stepCardIds);
    return {
      ...sync,
      releasedStepIds: sync.releasedStepIds.filter((id) => id !== stepId),
      releasedCardIds: (sync.releasedCardIds ?? []).filter((id) => !cardSet.has(id)),
    };
  }
  return {
    ...sync,
    releasedStepIds: Array.from(new Set([...sync.releasedStepIds, stepId])),
    releasedCardIds: Array.from(new Set([...(sync.releasedCardIds ?? []), ...stepCardIds])),
  };
}

/**
 * Unified step-level reveal transition shared across main stage, console, keyboard
 * shortcuts, and BroadcastChannel so closing reveal always clears card-level reveals too.
 */
export function toggleStepRevealInSync(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  stepCardIds: string[],
): ClassroomStageSyncPayload {
  const isStepActive =
    sync.revealedStepIds.includes(stepId)
    || (stepCardIds.length > 0 && stepCardIds.every((cid) => (sync.revealedCardIds ?? []).includes(cid)));
  if (isStepActive) {
    const cardSet = new Set(stepCardIds);
    return {
      ...sync,
      revealedStepIds: sync.revealedStepIds.filter((id) => id !== stepId),
      revealedCardIds: (sync.revealedCardIds ?? []).filter((id) => !cardSet.has(id)),
    };
  }
  return {
    ...sync,
    revealedStepIds: Array.from(new Set([...sync.revealedStepIds, stepId])),
    revealedCardIds: Array.from(new Set([...(sync.revealedCardIds ?? []), ...stepCardIds])),
  };
}

export function toggleCardReleaseInSync(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  cardId: string,
  stepCardIds: string[],
): ClassroomStageSyncPayload {
  const effectiveReleased = new Set(
    stepCardIds.filter((cid) => isCardReleased(sync, stepId, cid, stepCardIds)),
  );
  if (effectiveReleased.has(cardId)) {
    effectiveReleased.delete(cardId);
  } else {
    effectiveReleased.add(cardId);
  }
  const otherCards = (sync.releasedCardIds ?? []).filter((id) => !stepCardIds.includes(id));
  const nextCardReleased = [...otherCards, ...Array.from(effectiveReleased)];
  const allReleased = stepCardIds.length > 0 && effectiveReleased.size === stepCardIds.length;
  const nextStepReleased = allReleased
    ? Array.from(new Set([...sync.releasedStepIds, stepId]))
    : sync.releasedStepIds.filter((id) => id !== stepId);
  return {
    ...sync,
    releasedStepIds: nextStepReleased,
    releasedCardIds: nextCardReleased,
  };
}

export function toggleCardRevealInSync(
  sync: ClassroomStageSyncPayload,
  stepId: string,
  cardId: string,
  stepCardIds: string[],
): ClassroomStageSyncPayload {
  const effectiveRevealed = new Set(
    stepCardIds.filter((cid) => isCardRevealed(sync, stepId, cid, stepCardIds)),
  );
  if (effectiveRevealed.has(cardId)) {
    effectiveRevealed.delete(cardId);
  } else {
    effectiveRevealed.add(cardId);
  }
  const otherCards = (sync.revealedCardIds ?? []).filter((id) => !stepCardIds.includes(id));
  const nextCardRevealed = [...otherCards, ...Array.from(effectiveRevealed)];
  const allRevealed = stepCardIds.length > 0 && effectiveRevealed.size === stepCardIds.length;
  const nextStepRevealed = allRevealed
    ? Array.from(new Set([...sync.revealedStepIds, stepId]))
    : sync.revealedStepIds.filter((id) => id !== stepId);
  return {
    ...sync,
    revealedStepIds: nextStepRevealed,
    revealedCardIds: nextCardRevealed,
  };
}

export function createBroadcastChannelName(sessionId: string): string {
  return `act-classroom:${sessionId}`;
}

export function normalizeTeacherSyncPayload(
  raw: unknown,
  fallbackStepId: string,
): ClassroomStageSyncPayload {
  const data = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};

  const activeStepId = typeof data.activeStepId === 'string' && data.activeStepId.trim()
    ? data.activeStepId.trim()
    : typeof data.currentStepId === 'string' && data.currentStepId.trim()
      ? data.currentStepId.trim()
      : fallbackStepId;

  const rawBeat = Number(data.activeBeatIndex ?? data.beatIndex ?? 0);
  const activeBeatIndex = Number.isFinite(rawBeat) && rawBeat >= 0 ? Math.floor(rawBeat) : 0;

  const rawOverlay = data.activeOverlay;
  const activeOverlay: ClassroomOverlayMode =
    rawOverlay === 'stats' || rawOverlay === 'qr' || rawOverlay === 'blackout'
      ? rawOverlay
      : 'none';

  const rawCountdown = data.countdownEndsAt;
  const countdownEndsAt = typeof rawCountdown === 'number' && Number.isFinite(rawCountdown)
    ? rawCountdown
    : null;

  const releasedStepIds = Array.isArray(data.releasedStepIds)
    ? data.releasedStepIds.map(String)
    : Array.isArray(data.unlockedSteps)
      ? data.unlockedSteps.map(String)
      : [];

  const revealedStepIds = Array.isArray(data.revealedStepIds)
    ? data.revealedStepIds.map(String)
    : Array.isArray(data.revealedAnswerSteps)
      ? data.revealedAnswerSteps.map(String)
      : [];

  const releasedCardIds = Array.isArray(data.releasedCardIds)
    ? data.releasedCardIds.map(String)
    : [];

  const revealedCardIds = Array.isArray(data.revealedCardIds)
    ? data.revealedCardIds.map(String)
    : [];

  const rawProgress = data.stepRevealProgress;
  const stepRevealProgress: Record<string, number> = {};
  if (rawProgress && typeof rawProgress === 'object' && !Array.isArray(rawProgress)) {
    for (const [key, val] of Object.entries(rawProgress as Record<string, unknown>)) {
      const n = Number(val);
      if (Number.isFinite(n) && n >= 0) stepRevealProgress[key] = Math.floor(n);
    }
  }

  const openBrowse = Boolean(data.openBrowse ?? data.allowFreeNavigation);
  const updatedAt = typeof data.updatedAt === 'number' && Number.isFinite(data.updatedAt)
    ? data.updatedAt
    : Date.now();

  return {
    activeStepId,
    activeBeatIndex,
    activeOverlay,
    countdownEndsAt,
    releasedStepIds,
    revealedStepIds,
    releasedCardIds,
    revealedCardIds,
    stepRevealProgress,
    openBrowse,
    updatedAt,
  };
}

/**
 * Build a strict whitelist anonymous projection DTO, stripping roster, joinCode,
 * teacher misconception diagnostics, studentName, and raw payloads, and applying
 * independent-learner N < 5 small-sample suppression per distribution.
 */
export function anonymizeTelemetryForProjection(
  snapshot: ClassroomTelemetrySnapshot,
): ClassroomTelemetrySnapshot {
  const primaryLearnerCount =
    snapshot.optionBucketsLearnerCount
    ?? snapshot.optionBuckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const primarySuppressed = snapshot.optionBuckets.length > 0 && primaryLearnerCount < MIN_PROJECTION_SAMPLE;

  const optionBucketsByCard = snapshot.optionBucketsByCard
    ? Object.fromEntries(
      Object.entries(snapshot.optionBucketsByCard).map(([cardId, summary]) => {
        const suppressed = summary.learnerCount < MIN_PROJECTION_SAMPLE;
        return [
          cardId,
          suppressed
            ? {
                cardId: summary.cardId,
                ...(summary.cardTitle ? { cardTitle: summary.cardTitle } : {}),
                learnerCount: 0,
                suppressed: true,
                minSampleThreshold: MIN_PROJECTION_SAMPLE,
                buckets: [],
              }
            : {
                cardId: summary.cardId,
                ...(summary.cardTitle ? { cardTitle: summary.cardTitle } : {}),
                learnerCount: summary.learnerCount,
                suppressed: false,
                minSampleThreshold: MIN_PROJECTION_SAMPLE,
                buckets: summary.buckets.map((b) => ({
                  value: b.value,
                  label: b.label,
                  count: b.count,
                  percentage: b.percentage,
                  ...(b.isReference !== undefined ? { isReference: b.isReference } : {}),
                })),
              },
        ];
      }),
    )
    : undefined;

  const shipCruiseSummary: ClassroomShipCruiseSummary | undefined = snapshot.shipCruiseSummary
    ? snapshot.shipCruiseSummary.validLearnerCount < MIN_PROJECTION_SAMPLE
      ? {
          validLearnerCount: 0,
          suppressed: true,
          gainBandSuppressed: true,
          minSampleThreshold: MIN_PROJECTION_SAMPLE,
          controlModeBuckets: [],
          gainBandBuckets: [],
          feedbackLearnerCount: 0,
          windSatisfiedCount: 0,
          noiseSatisfiedCount: 0,
          conflictRecognizedCount: 0,
          validFixCount: 0,
          windSatisfiedRate: 0,
          noiseSatisfiedRate: 0,
          conflictRecognizedRate: 0,
          validFixRate: 0,
        }
      : (() => {
          const gainBandSuppressed =
            snapshot.shipCruiseSummary.feedbackLearnerCount < MIN_PROJECTION_SAMPLE;
          return {
            validLearnerCount: snapshot.shipCruiseSummary.validLearnerCount,
            suppressed: false,
            gainBandSuppressed,
            minSampleThreshold: MIN_PROJECTION_SAMPLE,
            controlModeBuckets: snapshot.shipCruiseSummary.controlModeBuckets.map((b) => ({
              value: b.value,
              label: b.label,
              count: b.count,
              percentage: b.percentage,
            })),
            gainBandBuckets: gainBandSuppressed
              ? []
              : snapshot.shipCruiseSummary.gainBandBuckets.map((b) => ({
                  value: b.value,
                  label: b.label,
                  count: b.count,
                  percentage: b.percentage,
                })),
            feedbackLearnerCount: gainBandSuppressed
              ? 0
              : snapshot.shipCruiseSummary.feedbackLearnerCount,
            windSatisfiedCount: snapshot.shipCruiseSummary.windSatisfiedCount,
            noiseSatisfiedCount: snapshot.shipCruiseSummary.noiseSatisfiedCount,
            conflictRecognizedCount: snapshot.shipCruiseSummary.conflictRecognizedCount,
            validFixCount: snapshot.shipCruiseSummary.validFixCount,
            windSatisfiedRate: snapshot.shipCruiseSummary.windSatisfiedRate,
            noiseSatisfiedRate: snapshot.shipCruiseSummary.noiseSatisfiedRate,
            conflictRecognizedRate: snapshot.shipCruiseSummary.conflictRecognizedRate,
            validFixRate: snapshot.shipCruiseSummary.validFixRate,
          };
        })()
    : undefined;

  const pulseTotal = snapshot.pulse.totalCount ?? (snapshot.pulse.understoodCount + snapshot.pulse.confusedCount);
  const pulseSuppressed = pulseTotal > 0 && pulseTotal < MIN_PROJECTION_SAMPLE;
  const pulse: ClassroomConfusionPulseSummary = pulseSuppressed
    ? {
        windowSec: snapshot.pulse.windowSec,
        ...(snapshot.pulse.stepId ? { stepId: snapshot.pulse.stepId } : {}),
        understoodCount: 0,
        confusedCount: 0,
        totalCount: 0,
        confusedRatio: 0,
        suggestSlowDown: false,
        sampleSuppressed: true,
        minSampleThreshold: MIN_PROJECTION_SAMPLE,
        updatedAt: snapshot.pulse.updatedAt,
      }
    : {
        windowSec: snapshot.pulse.windowSec,
        ...(snapshot.pulse.stepId ? { stepId: snapshot.pulse.stepId } : {}),
        understoodCount: snapshot.pulse.understoodCount,
        confusedCount: snapshot.pulse.confusedCount,
        totalCount: pulseTotal,
        confusedRatio: snapshot.pulse.confusedRatio,
        ...(snapshot.pulse.suggestSlowDown !== undefined
          ? { suggestSlowDown: snapshot.pulse.suggestSlowDown }
          : {}),
        sampleSuppressed: false,
        minSampleThreshold: MIN_PROJECTION_SAMPLE,
        updatedAt: snapshot.pulse.updatedAt,
      };

  return {
    sessionId: snapshot.sessionId,
    status: snapshot.status,
    totalJoined: snapshot.totalJoined,
    activeStepId: snapshot.activeStepId,
    submittedCountForStep: snapshot.submittedCountForStep,
    ...(snapshot.submittedCountByCard ? { submittedCountByCard: { ...snapshot.submittedCountByCard } } : {}),
    optionBuckets: primarySuppressed
      ? []
      : snapshot.optionBuckets.map((b) => ({
          value: b.value,
          label: b.label,
          count: b.count,
          percentage: b.percentage,
          ...(b.isReference !== undefined ? { isReference: b.isReference } : {}),
        })),
    optionBucketsLearnerCount: primarySuppressed ? 0 : primaryLearnerCount,
    optionBucketsSuppressed: primarySuppressed,
    ...(optionBucketsByCard ? { optionBucketsByCard } : {}),
    ...(shipCruiseSummary ? { shipCruiseSummary } : {}),
    hotspotBuckets: snapshot.hotspotBuckets.map((h) => ({
      regionId: h.regionId,
      x: h.x,
      y: h.y,
      count: h.count,
    })),
    scatterPoints: snapshot.scatterPoints.map((pt) => ({
      zeta: pt.zeta,
      wn: pt.wn,
      satisfied: pt.satisfied,
    })),
    pulse,
    updatedAt: snapshot.updatedAt,
  };
}

export interface PersistTeacherSyncMutationParams {
  sessionId: string;
  lessonId: string;
  firstStepId: string;
  prevAuthoritative: ClassroomStageSyncPayload;
  optimisticNext: ClassroomStageSyncPayload;
  updater: (prev: ClassroomStageSyncPayload) => ClassroomStageSyncPayload;
  applyResolved?: (resolved: ClassroomStageSyncPayload) => void;
}

/**
 * Serialized cross-device sync writer: pre-reads authoritative projection before
 * writing, checks version changes against the pre-mutation baseline (`prevAuthoritative`),
 * attaches `expectedUpdatedAt`, and rebases + retries on HTTP 409 conflicts.
 */
export async function persistTeacherSyncMutation({
  sessionId,
  lessonId,
  firstStepId,
  prevAuthoritative,
  optimisticNext,
  updater,
  applyResolved,
}: PersistTeacherSyncMutationParams): Promise<void> {
  let base = prevAuthoritative;
  let lastConfirmedServerSync: ClassroomStageSyncPayload | null = null;
  let expectedUpdatedAt: number | null =
    prevAuthoritative.updatedAt > 0 ? prevAuthoritative.updatedAt : null;

  try {
    const latestRes = await fetch(`/api/session/${sessionId}/state?scope=projection`, {
      cache: 'no-store',
    });
    if (latestRes.ok) {
      const latestJson = (await latestRes.json()) as { teacherSync?: { data?: unknown } };
      if (latestJson.teacherSync?.data) {
        const remote = normalizeTeacherSyncPayload(latestJson.teacherSync.data, firstStepId);
        lastConfirmedServerSync = remote;
        expectedUpdatedAt = remote.updatedAt > 0 ? remote.updatedAt : null;
        if (remote.updatedAt > prevAuthoritative.updatedAt) {
          base = remote;
        }
      } else {
        expectedUpdatedAt = null;
      }
    }
  } catch {
    // Fall back to pre-mutation optimistic state when pre-read fails transiently
  }

  let payloadToSend =
    base === prevAuthoritative
      ? optimisticNext
      : {
          ...updater(base),
          updatedAt: Math.max(Date.now(), base.updatedAt + 1, optimisticNext.updatedAt),
        };

  if (payloadToSend !== optimisticNext) {
    applyResolved?.(payloadToSend);
  }

  const maxAttempts = 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(`/api/session/${sessionId}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: 'teacher:course-sync',
          stateKey: 'teacher-sync',
          lessonKey: lessonId,
          expectedUpdatedAt,
          data: payloadToSend,
        }),
      });
    } catch {
      return;
    }

    if (res.ok) {
      applyResolved?.(payloadToSend);
      return;
    }

    if (res.status !== 409) {
      applyResolved?.(lastConfirmedServerSync ?? prevAuthoritative);
      return;
    }

    let conflictRemoteData: unknown = null;
    try {
      const conflictJson = (await res.json()) as { teacherSync?: { data?: unknown } };
      conflictRemoteData = conflictJson.teacherSync?.data ?? null;
    } catch {
      conflictRemoteData = null;
    }

    if (!conflictRemoteData) {
      try {
        const retryRes = await fetch(`/api/session/${sessionId}/state?scope=projection`, {
          cache: 'no-store',
        });
        if (retryRes.ok) {
          const retryJson = (await retryRes.json()) as { teacherSync?: { data?: unknown } };
          conflictRemoteData = retryJson.teacherSync?.data ?? null;
        }
      } catch {
        applyResolved?.(lastConfirmedServerSync ?? prevAuthoritative);
        return;
      }
    }

    if (!conflictRemoteData) {
      applyResolved?.(lastConfirmedServerSync ?? prevAuthoritative);
      return;
    }

    const conflictRemote = normalizeTeacherSyncPayload(conflictRemoteData, firstStepId);
    lastConfirmedServerSync = conflictRemote;
    if (attempt >= maxAttempts - 1) {
      break;
    }

    expectedUpdatedAt = conflictRemote.updatedAt > 0 ? conflictRemote.updatedAt : null;
    payloadToSend = {
      ...updater(conflictRemote),
      updatedAt: Math.max(Date.now(), conflictRemote.updatedAt + 1, payloadToSend.updatedAt + 1),
    };
    applyResolved?.(payloadToSend);
  }

  // Roll back local UI and BroadcastChannel when all conflict retries are exhausted
  applyResolved?.(lastConfirmedServerSync ?? prevAuthoritative);
}
