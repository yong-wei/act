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
  stepRevealProgress: Record<string, number>;
  openBrowse: boolean;
  updatedAt: number;
}

export interface ClassroomOptionBucket {
  value: string;
  label: string;
  count: number;
  percentage: number;
  isReference?: boolean;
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
  understoodCount: number;
  confusedCount: number;
  confusedRatio: number;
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
  optionBuckets: ClassroomOptionBucket[];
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
    | 'trigger-picker'
    | 'clear-annotations';
  sessionId: string;
  sender: 'stage' | 'console';
  sentAt: number;
  payload?: Partial<ClassroomStageSyncPayload> & {
    stepId?: string;
    beatIndex?: number;
    overlay?: ClassroomOverlayMode;
    durationSec?: number;
    pickedStudentName?: string;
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
  stepRevealProgress: {},
  openBrowse: false,
  updatedAt: 0,
};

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
    stepRevealProgress,
    openBrowse,
    updatedAt,
  };
}

/**
 * Strip named student details before projecting telemetry onto the main classroom screen.
 */
export function anonymizeTelemetryForProjection(
  snapshot: ClassroomTelemetrySnapshot,
): ClassroomTelemetrySnapshot {
  return {
    ...snapshot,
    roster: undefined,
    scatterPoints: snapshot.scatterPoints.map((pt) => ({
      zeta: pt.zeta,
      wn: pt.wn,
      satisfied: pt.satisfied,
    })),
  };
}
