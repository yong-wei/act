'use client';

export type HandoutSourceSurface = 'handout_reader' | 'handout_drawer' | 'classroom_rail';

export interface HandoutProgressSnapshot {
  lessonId: string;
  lastSectionAnchor: string | null;
  lastStepId: string | null;
  readSectionAnchors: string[];
  completedBlockIds: string[];
  scrollPercent: number;
  completionPercent: number;
  activeReadSeconds: number;
  popoverOpenCount: number;
  labInteractCount: number;
  quickCheckCompletedCount: number;
  quickCheckCorrectCount: number;
  lastReadAt?: string;
}

const LOCAL_STORAGE_PREFIX = 'act-handout-progress:v1:';
const LOCAL_BOOK_RECENT_KEY = 'act-handout-progress:v1:recent';

export function readLocalHandoutProgress(lessonId: string): HandoutProgressSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${lessonId}`);
    if (!raw) return null;
    return JSON.parse(raw) as HandoutProgressSnapshot;
  } catch {
    return null;
  }
}

export function writeLocalHandoutProgress(snapshot: HandoutProgressSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${LOCAL_STORAGE_PREFIX}${snapshot.lessonId}`,
      JSON.stringify(snapshot),
    );
    window.localStorage.setItem(
      LOCAL_BOOK_RECENT_KEY,
      JSON.stringify({
        lessonId: snapshot.lessonId,
        lastSectionAnchor: snapshot.lastSectionAnchor,
        completionPercent: snapshot.completionPercent,
        updatedAt: new Date().toISOString(),
      }),
    );
  } catch {
    // Ignore storage quota errors in private mode.
  }
}

export function readLocalRecentHandout(): {
  lessonId: string;
  lastSectionAnchor: string | null;
  completionPercent: number;
  updatedAt: string;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_BOOK_RECENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Send stratified handout exploration or quick-check events cleanly without triggering
 * unauthenticated 401 noise in guest demo mode.
 */
export async function emitHandoutLearningEvent(input: {
  isAuthenticated: boolean;
  eventType:
    | 'handout_open'
    | 'handout_section_read'
    | 'handout_popover_open'
    | 'handout_deepdive_expand'
    | 'handout_param_trigger'
    | 'handout_lab_interact'
    | 'handout_note_activity'
    | 'handout_quickcheck_submit'
    | 'handout_lab_checkpoint';
  lessonId: string;
  sourceSurface: HandoutSourceSurface;
  sectionAnchor?: string;
  stepId?: string;
  payload?: Record<string, unknown>;
}): Promise<void> {
  if (!input.isAuthenticated) return;

  try {
    const clientEventId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `handout-${crypto.randomUUID()}`
        : `handout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    await fetch('/api/interactive/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        events: [
          {
            id: clientEventId,
            actionType: input.eventType,
            lessonId: input.lessonId,
            stepId: input.stepId,
            timestamp: Date.now(),
            eventData: {
              eventType: input.eventType,
              lessonId: input.lessonId,
              sectionAnchor: input.sectionAnchor,
              sourceSurface: input.sourceSurface,
              ...input.payload,
            },
          },
        ],
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function syncHandoutProgressToServer(
  isAuthenticated: boolean,
  payload: {
    lessonId: string;
    lastSectionAnchor?: string | null;
    lastStepId?: string | null;
    readSectionAnchors?: string[];
    completedBlockIds?: string[];
    scrollPercent?: number;
    totalSections?: number;
    activeReadSecondsDelta?: number;
    popoverOpenDelta?: number;
    labInteractDelta?: number;
    quickCheckCompletedDelta?: number;
    quickCheckCorrectDelta?: number;
    lastPathId?: string | null;
    lastNodeId?: string | null;
  },
): Promise<HandoutProgressSnapshot | null> {
  if (!isAuthenticated) return null;
  try {
    const res = await fetch('/api/handout-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { progress?: HandoutProgressSnapshot };
    return data.progress ?? null;
  } catch {
    return null;
  }
}
