'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import * as QRCode from 'qrcode/lib/browser';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  LogOut,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Power,
  QrCode,
  RotateCcw,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { buildClassroomJoinUrl } from '@/features/interactive/shared/teacher-join-qr-dialog';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import { useInteractiveTracking } from '@/features/interactive/hooks/useInteractiveTracking';
import { buildCourseEvent } from '@/features/interactive/session-framework/build-course-event';
import { useCourseEventTracking } from '@/features/interactive/session-framework/use-course-event-tracking';
import {
  buildManifestSubmissionEventPayload,
  findManifestStepForSubmission,
  normalizeManifestSubmissionAnswers,
} from '@/features/interactive/shared/manifest-runtime/submission-controller';
import { COURSE_EVENT_TYPES } from '@/lib/classroom-analytics/event-taxonomy';
import type { InteractiveRuntimeManifest, InteractiveRuntimeStepManifest } from '@/lib/interactive-lesson-manifest';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import type { StudentPersonalRevealSummary } from '@/lib/session-reveal';
import { resolvePathBridgeContextFromSearchParams } from '@/lib/path-bridge-v2';
import { persistPathLaunchedCourseDemoIfCurrentStep } from '@/resources/simulations/persisted-run-client';
import { ClassroomHandoutCompanion } from '../handout-reader/classroom-handout-companion';

import { clampBeatIndex, getStepBeatCount, resolveBeatVisualState } from './beat-choreography';
import { ControlStageLab, type ControlStageLabLiveSummary } from './control-stage-lab';
import { buildClassroomStepKonlingContext } from './konling-context';
import { ClassroomMotionRoot, StageRichText } from './motion-primitives';
import { ClassroomStageRenderer, extractLabConfig } from './stage-layouts';
import { ClassroomHandoutDrawer, ClassroomStageViewport } from './stage-viewport';
import { ClassroomStudentReplayView } from './student-replay-view';
import {
  isCardReleased,
  isCardRevealed,
  normalizeTeacherSyncPayload,
  type ClassroomStageSyncPayload,
} from './types';

export function resolveActiveQuizCardId({
  cards,
  beatIndex,
  manualCardId,
}: {
  cards: ReadonlyArray<{ id: string }>;
  beatIndex: number;
  manualCardId?: string;
}): string | undefined {
  if (cards.length === 0) return undefined;
  if (manualCardId && cards.some((card) => card.id === manualCardId)) {
    return manualCardId;
  }
  if (cards.length > 1) {
    const clampedIndex = Math.max(0, Math.min(beatIndex, cards.length - 1));
    return cards[clampedIndex]?.id;
  }
  return cards[0]?.id;
}

export function resolveRevealedCardIdsForStep({
  isDemo,
  demoSelfCheckedForStep,
  submittedCardsForStep,
  stepId,
  stepCardIds,
  teacherSync,
}: {
  isDemo: boolean;
  demoSelfCheckedForStep: boolean;
  submittedCardsForStep?: Record<string, boolean>;
  stepId: string;
  stepCardIds: string[];
  teacherSync: ClassroomStageSyncPayload;
}): string[] {
  if (isDemo) {
    if (demoSelfCheckedForStep) return stepCardIds;
    return stepCardIds.filter((cid) => Boolean(submittedCardsForStep?.[cid]));
  }
  return stepCardIds.filter((cid) => isCardRevealed(teacherSync, stepId, cid, stepCardIds));
}

export function isQuizSpoilerProtectedStep(step: Pick<InteractiveRuntimeStepManifest, 'stageLayout' | 'interactionSpec' | 'aiContextSpec'>): boolean {
  return (
    (step.interactionSpec.activityCards?.length ?? 0) > 0
    || step.stageLayout === 'live-poll-arena'
    || Boolean(step.aiContextSpec?.antiSpoiler)
  );
}

export function hasUnrevealedFutureQuizStep({
  steps,
  currentStepId,
  isDemo,
  demoSelfChecked,
  submittedCardsByStep,
  teacherSync,
}: {
  steps: readonly Pick<InteractiveRuntimeStepManifest, 'id' | 'stageLayout' | 'interactionSpec' | 'aiContextSpec'>[];
  currentStepId: string;
  isDemo: boolean;
  demoSelfChecked: Record<string, boolean>;
  submittedCardsByStep: Record<string, Record<string, boolean> | undefined>;
  teacherSync: ClassroomStageSyncPayload;
}): boolean {
  const currentIdx = steps.findIndex((step) => step.id === currentStepId);
  if (currentIdx < 0) return false;
  for (let i = currentIdx + 1; i < steps.length; i += 1) {
    const step = steps[i]!;
    const cards = step.interactionSpec.activityCards ?? [];
    const hasQuizCard = cards.some((card) => card.responseKind !== 'parameter.set');
    const isQuizStep = step.stageLayout === 'live-poll-arena' || hasQuizCard;
    if (!isQuizStep) continue;
    const cardIds = cards.map((card) => card.id);
    const revealed =
      (isDemo && Boolean(demoSelfChecked[step.id]))
      || (cards.length > 0
        ? resolveRevealedCardIdsForStep({
            isDemo,
            demoSelfCheckedForStep: Boolean(demoSelfChecked[step.id]),
            submittedCardsForStep: submittedCardsByStep[step.id],
            stepId: step.id,
            stepCardIds: cardIds,
            teacherSync,
          }).length === cards.length
        : teacherSync.revealedStepIds.includes(step.id));
    if (!revealed) return true;
  }
  return false;
}

export interface ClassroomStudentStageProps {
  sessionId: string;
  routeSegment: string;
  manifest: InteractiveRuntimeManifest;
  mediaBaseUrl: string;
  initialSessionStatus?: string;
  demoStepId?: string;
  /** Durable submitted answers loaded on initial SSR / replay fetch */
  initialSubmittedAnswers?: Record<string, Record<string, string>>;
  interactiveHandout?: InteractiveHandoutDocument | null;
}

const BOOKMARK_STORAGE_PREFIX = 'act-classroom-bookmarks:';

function loadBookmarks(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Classroom 2.0 Heterogeneous Adaptive Student Runtime.
 * - Desktop / landscape tablet (>=1024px): 65% synced 16:9 stage + 35% collapsible companion rail
 * - Portrait mobile (<768px): Current-beat readable focus card + auto-popping Activity Action Sheet + 1-tap pulse
 * - Anti-spoiler live submission via canonical `useManifestSubmissionController`
 * - Seamless read-only `ClassroomStudentReplayView` transition when session status becomes `FINISHED`
 */
export function buildNonShipLabTelemetryPayload(
  summary: ControlStageLabLiveSummary,
): Record<string, unknown> {
  const gainAlias =
    (summary.scene === 'bode_nyquist_lab' || summary.scene === 'routh_stability_lab' || summary.scene === 'root_locus_lab') &&
    typeof summary.params.K === 'number' &&
    summary.params.gain == null
      ? { gain: summary.params.K }
      : {};
  return {
    scene: summary.scene,
    ...gainAlias,
    ...summary.params,
  };
}

export function ClassroomStudentStage({
  sessionId,
  routeSegment,
  manifest,
  mediaBaseUrl,
  initialSessionStatus = 'ACTIVE',
  demoStepId,
  initialSubmittedAnswers = {},
  interactiveHandout,
}: ClassroomStudentStageProps) {
  const isDemo = sessionId === 'demo';
  const router = useRouter();
  const { data: authSession } = useSession();
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();

  const firstStepId = demoStepId && manifest.steps.some((s) => s.id === demoStepId)
    ? demoStepId
    : manifest.steps[0]?.id ?? 'step-01';

  const [sessionStatus, setSessionStatus] = useState<string>(isDemo ? 'DEMO' : initialSessionStatus);
  const [teacherSync, setTeacherSync] = useState<ClassroomStageSyncPayload>(() => ({
    activeStepId: firstStepId,
    activeBeatIndex: 0,
    activeOverlay: 'none',
    countdownEndsAt: null,
    releasedStepIds: isDemo ? manifest.steps.map((s) => s.id) : [],
    revealedStepIds: [],
    stepRevealProgress: {},
    openBrowse: isDemo,
    updatedAt: Date.now(),
  }));

  const rootRef = useRef<HTMLDivElement | null>(null);
  const topChromeTimerRef = useRef<number | null>(null);
  const bottomChromeTimerRef = useRef<number | null>(null);
  const [manualViewStepId, setManualViewStepId] = useState<string | null>(isDemo ? firstStepId : null);
  const [manualBeatIndex, setManualBeatIndex] = useState<number>(0);
  const [railOpen, setRailOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [topBarHot, setTopBarHot] = useState(false);
  const [bottomBarHot, setBottomBarHot] = useState(true);
  const [railTab, setRailTab] = useState<'activity' | 'handout'>(() => {
    const first = manifest.steps.find((s) => s.id === firstStepId) ?? manifest.steps[0];
    return (first?.interactionSpec.activityCards?.length ?? 0) > 0 ? 'activity' : 'handout';
  });
  const [liveLabSummary, setLiveLabSummary] = useState<ControlStageLabLiveSummary | null>(null);
  const labParamSigRef = useRef<string>('');
  const [handoutOpen, setHandoutOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
  const [exitingCourse, setExitingCourse] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, Record<string, string>>>(initialSubmittedAnswers);
  const [confirmedAnswers, setConfirmedAnswers] = useState<Record<string, Record<string, string>>>(
    initialSubmittedAnswers,
  );
  const [submittedSteps, setSubmittedSteps] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const [stepId, answers] of Object.entries(initialSubmittedAnswers)) {
      const stepCards = manifest.steps.find((s) => s.id === stepId)?.interactionSpec.activityCards ?? [];
      if (stepCards.length <= 1) {
        if (Object.keys(answers ?? {}).some(Boolean)) init[stepId] = true;
      } else if (stepCards.every((c) => Boolean(answers?.[c.id]?.trim()))) {
        init[stepId] = true;
      }
    }
    return init;
  });
  const [submittedCardsByStep, setSubmittedCardsByStep] = useState<Record<string, Record<string, boolean>>>(() => {
    const init: Record<string, Record<string, boolean>> = {};
    for (const [stepId, answers] of Object.entries(initialSubmittedAnswers)) {
      init[stepId] = Object.fromEntries(
        Object.keys(answers ?? {}).filter(Boolean).map((cid) => [cid, true]),
      );
    }
    return init;
  });
  const [submittingStepId, setSubmittingStepId] = useState<string | null>(null);
  const [submitErrorByStep, setSubmitErrorByStep] = useState<Record<string, string | null>>({});
  const [revealedAnswersByCard, setRevealedAnswersByCard] = useState<
    Record<string, { referenceAnswer?: string; explanation?: string }>
  >({});
  const [unlockedDeepDives, setUnlockedDeepDives] = useState<Record<string, string>>({});
  const [personalSummary, setPersonalSummary] = useState<StudentPersonalRevealSummary | null>(null);
  const [exercisesUnlocked, setExercisesUnlocked] = useState<boolean>(
    isDemo || initialSessionStatus === 'FINISHED',
  );
  const [activeCardIdByStep, setActiveCardIdByStep] = useState<Record<string, string>>({});
  const [pulseFeedback, setPulseFeedback] = useState<'understood' | 'confused' | null>(null);
  const [demoSelfChecked, setDemoSelfChecked] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const bookmarkKey = `${BOOKMARK_STORAGE_PREFIX}${manifest.lessonId}:${sessionId}`;
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks(bookmarkKey));

  const resourceKey = `interactive:${manifest.lessonId}`;
  const interactiveTracking = useInteractiveTracking({
    resourceId: resourceKey,
    resourceKey,
    userId: authSession?.user?.id,
    sessionId: isDemo ? undefined : sessionId,
  });
  const {
    trackCourseEvent,
    trackStepView,
    trackStepLeave,
    trackWorkspaceParamChange,
    flushWorkspaceParamChanges,
  } = useCourseEventTracking({
    resourceKey,
    resourceId: resourceKey,
    sessionId: isDemo ? null : sessionId,
    lessonKey: manifest.lessonId,
    actorRole: isDemo ? 'guest' : 'student',
    emit: interactiveTracking.emit,
  });

  const shipExplorationRef = useRef<{
    stepId: string | null;
    exploredModes: Set<string>;
    minK: number | null;
    maxK: number | null;
    testedWind: boolean;
    testedLoad: boolean;
    testedNoise: boolean;
  }>({
    stepId: null,
    exploredModes: new Set<string>(),
    minK: null,
    maxK: null,
    testedWind: false,
    testedLoad: false,
    testedNoise: false,
  });

  const getExplorationMilestonesSnapshot = useCallback((stepId: string) => {
    const tracker = shipExplorationRef.current;
    if (tracker.stepId !== stepId || tracker.exploredModes.size === 0) return undefined;
    return {
      exploredModes: Array.from(tracker.exploredModes),
      ...(tracker.minK !== null ? { minK: tracker.minK } : {}),
      ...(tracker.maxK !== null ? { maxK: tracker.maxK } : {}),
      testedWind: tracker.testedWind,
      testedLoad: tracker.testedLoad,
      testedNoise: tracker.testedNoise,
    };
  }, []);

  // Subscribe to teacher sync SSE (falling back to HTTP polling)
  useEffect(() => {
    if (isDemo) return undefined;
    let closed = false;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const applySnapshot = (payload: { status?: string; teacherSync?: { data?: unknown } | null }) => {
      if (closed) return;
      if (payload.status) setSessionStatus(payload.status);
      if (payload.teacherSync?.data) {
        setTeacherSync(normalizeTeacherSyncPayload(payload.teacherSync.data, firstStepId));
      }
    };

    const pollOnce = async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}?studentSync=1`, { cache: 'no-store' });
        if (!res.ok || closed) return;
        const json = (await res.json()) as {
          status?: string;
          joinCode?: string;
          session?: { status?: string; joinCode?: string };
          teacherSync?: { data?: unknown } | null;
        };
        const resolvedJoinCode = json.joinCode ?? json.session?.joinCode;
        if (typeof resolvedJoinCode === 'string' && resolvedJoinCode.trim()) {
          setJoinCode(resolvedJoinCode.trim());
        }
        let resolvedSync = json.teacherSync;
        if (!resolvedSync?.data && !closed) {
          const fallbackRes = await fetch(`/api/session/${sessionId}/state?scope=student-view`, {
            cache: 'no-store',
          });
          if (fallbackRes.ok && !closed) {
            const fallbackJson = (await fallbackRes.json()) as {
              teacherStates?: Array<{ data?: unknown }>;
            };
            resolvedSync = fallbackJson.teacherStates?.[0] ?? resolvedSync;
          }
        }
        applySnapshot({ status: json.status ?? json.session?.status, teacherSync: resolvedSync });
      } catch {
        // Ignore transient network errors
      }
    };

    void pollOnce();

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(`/api/session/${sessionId}/stream`);
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as {
            type?: string;
            data?: { status?: string; teacherSync?: { data?: unknown } | null };
          };
          if (parsed.data) applySnapshot(parsed.data);
        } catch {
          // Ignore malformed SSE frame
        }
      };
      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        if (!closed && !pollTimer) {
          pollTimer = window.setInterval(() => void pollOnce(), 3000);
        }
      };
    } else {
      pollTimer = window.setInterval(() => void pollOnce(), 3000);
    }

    return () => {
      closed = true;
      eventSource?.close();
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [firstStepId, isDemo, sessionId]);

  useEffect(() => {
    if (!qrOpen || typeof window === 'undefined') return;
    const targetUrl = isDemo
      ? `${window.location.origin}/interactive-learning/courses/${routeSegment}/student/demo`
      : joinCode
        ? buildClassroomJoinUrl(joinCode, window.location.origin)
        : '';
    if (!targetUrl) {
      setQrDataUrl(null);
      return;
    }
    void QRCode.toDataURL(targetUrl, { width: 960, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [isDemo, joinCode, qrOpen, routeSegment]);

  // Close QR / exit dialogs on Escape
  useEffect(() => {
    if (!qrOpen && !exitDialogOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (qrOpen) setQrOpen(false);
      else if (exitDialogOpen) setExitDialogOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitDialogOpen, qrOpen]);

  // Countdown tick
  useEffect(() => {
    if (!teacherSync.countdownEndsAt) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [teacherSync.countdownEndsAt]);

  const teacherStepIndex = Math.max(
    0,
    manifest.steps.findIndex((s) => s.id === teacherSync.activeStepId),
  );

  // Enforce backward-only review unless teacher enables openBrowse (or guest demo)
  const resolvedStepIndex = useMemo(() => {
    if (!manualViewStepId) return teacherStepIndex;
    const idx = manifest.steps.findIndex((s) => s.id === manualViewStepId);
    if (idx < 0) return teacherStepIndex;
    if (isDemo || teacherSync.openBrowse || idx <= teacherStepIndex) return idx;
    return teacherStepIndex;
  }, [isDemo, manifest.steps, manualViewStepId, teacherStepIndex, teacherSync.openBrowse]);

  const isFollowingTeacher = !isDemo && (!manualViewStepId || resolvedStepIndex === teacherStepIndex);
  const currentStep = manifest.steps[resolvedStepIndex] ?? manifest.steps[0]!;
  const currentBeatIndex = isFollowingTeacher
    ? clampBeatIndex(currentStep, teacherSync.activeBeatIndex)
    : clampBeatIndex(currentStep, manualBeatIndex);

  const handleLeaveToCourse = useCallback(async () => {
    if (exitingCourse) return;
    setExitingCourse(true);
    try {
      flushWorkspaceParamChanges('step_leave', currentStep.id);
      if (!isDemo) {
        trackStepLeave(currentStep.id);
      }
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      router.push(`/interactive-learning/courses/${routeSegment}`);
    } finally {
      setExitingCourse(false);
    }
  }, [currentStep.id, exitingCourse, flushWorkspaceParamChanges, isDemo, routeSegment, router, trackStepLeave]);

  const cards = useMemo(() => currentStep.interactionSpec.activityCards ?? [], [currentStep]);
  const stepCardIds = useMemo(() => cards.map((c) => c.id), [cards]);
  const releasedCardIdsForStep = useMemo(() => {
    if (isDemo) return stepCardIds;
    return stepCardIds.filter((cid) => isCardReleased(teacherSync, currentStep.id, cid, stepCardIds));
  }, [currentStep.id, isDemo, stepCardIds, teacherSync]);
  const revealedCardIdsForStep = useMemo(
    () =>
      resolveRevealedCardIdsForStep({
        isDemo,
        demoSelfCheckedForStep: Boolean(demoSelfChecked[currentStep.id]),
        submittedCardsForStep: submittedCardsByStep[currentStep.id],
        stepId: currentStep.id,
        stepCardIds,
        teacherSync,
      }),
    [currentStep.id, demoSelfChecked, isDemo, stepCardIds, submittedCardsByStep, teacherSync],
  );
  const isActivityReleased =
    isDemo
    || (cards.length > 0
      ? releasedCardIdsForStep.length > 0
      : teacherSync.releasedStepIds.includes(currentStep.id));
  const isAnswerRevealed =
    (isDemo && Boolean(demoSelfChecked[currentStep.id]))
    || (cards.length > 0
      ? revealedCardIdsForStep.length === cards.length
      : teacherSync.revealedStepIds.includes(currentStep.id));
  const futureQuizLocked = useMemo(
    () =>
      hasUnrevealedFutureQuizStep({
        steps: manifest.steps,
        currentStepId: currentStep.id,
        isDemo,
        demoSelfChecked,
        submittedCardsByStep,
        teacherSync,
      }),
    [currentStep.id, demoSelfChecked, isDemo, manifest.steps, submittedCardsByStep, teacherSync],
  );
  const quizSectionLocked =
    (!isAnswerRevealed && isQuizSpoilerProtectedStep(currentStep))
    || futureQuizLocked;
  const handoutAntiSpoiler = quizSectionLocked || (!isDemo && !isAnswerRevealed);

  // Auto-open mobile Activity Action Sheet when teacher releases an activity on current step
  useEffect(() => {
    const hasCards = cards.length > 0;
    if (isActivityReleased && !isDemo && hasCards) {
      setMobileSheetOpen(true);
    }
    setRailTab(hasCards ? 'activity' : 'handout');
  }, [cards.length, currentStep.id, isActivityReleased, isDemo]);

  // Reset live simulation telemetry and track Layer-2 LESSON_STEP_VIEW / LESSON_STEP_LEAVE
  const previousStepRef = useRef<{ stepId: string; enteredAt: number } | null>(null);
  useEffect(() => {
    setLiveLabSummary(null);
    const prev = previousStepRef.current;
    if (prev && prev.stepId !== currentStep.id) {
      const dwellMs = Math.max(0, Date.now() - prev.enteredAt);
      const milestones = getExplorationMilestonesSnapshot(prev.stepId);
      trackStepLeave(prev.stepId, {
        dwellMs,
        ...(milestones ? { explorationMilestones: milestones } : {}),
      });
    }
    previousStepRef.current = { stepId: currentStep.id, enteredAt: Date.now() };
    shipExplorationRef.current = {
      stepId: currentStep.id,
      exploredModes: new Set<string>(),
      minK: null,
      maxK: null,
      testedWind: false,
      testedLoad: false,
      testedNoise: false,
    };
    trackStepView(currentStep.id, {
      beatIndex: currentBeatIndex,
      role: isDemo ? 'guest' : 'student',
    });
  }, [currentStep.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      const curr = previousStepRef.current;
      if (curr) {
        const dwellMs = Math.max(0, Date.now() - curr.enteredAt);
        const milestones = getExplorationMilestonesSnapshot(curr.stepId);
        trackStepLeave(curr.stepId, {
          dwellMs,
          ...(milestones ? { explorationMilestones: milestones } : {}),
        });
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch authorized card reveals when any reveal is active or session finished
  const revealKey = [
    sessionStatus,
    currentStep.id,
    teacherSync.revealedStepIds.join(','),
    (teacherSync.revealedCardIds ?? []).join(','),
  ].join('|');

  useEffect(() => {
    if (isDemo) {
      setExercisesUnlocked(true);
      return undefined;
    }
    const hasAnyReveal =
      sessionStatus === 'FINISHED'
      || teacherSync.revealedStepIds.length > 0
      || (teacherSync.revealedCardIds?.length ?? 0) > 0;
    if (!hasAnyReveal) {
      setExercisesUnlocked(false);
      return undefined;
    }
    let cancelled = false;
    const revealUrl = sessionStatus === 'FINISHED'
      ? `/api/session/${sessionId}/reveal`
      : `/api/session/${sessionId}/reveal?stepId=${encodeURIComponent(currentStep.id)}`;
    void fetch(revealUrl, {
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          revealedCards?: Record<string, { referenceAnswer?: string; explanation?: string }>;
          exercisesUnlocked?: boolean;
          unlockedDeepDives?: Record<string, string>;
          personalSummary?: StudentPersonalRevealSummary;
        };
        if (cancelled) return;
        if (json.revealedCards) {
          setRevealedAnswersByCard((prev) => ({ ...prev, ...json.revealedCards }));
        }
        if (typeof json.exercisesUnlocked === 'boolean') {
          setExercisesUnlocked(json.exercisesUnlocked);
        }
        if (json.unlockedDeepDives) {
          setUnlockedDeepDives((prev) => ({ ...prev, ...json.unlockedDeepDives }));
        }
        if (json.personalSummary) {
          setPersonalSummary(json.personalSummary);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [currentStep.id, isDemo, revealKey, sessionId, sessionStatus, teacherSync.revealedCardIds, teacherSync.revealedStepIds]);

  const handleLiveLabStateChange = useCallback(
    (summary: ControlStageLabLiveSummary | null) => {
      setLiveLabSummary(summary);
      if (!summary) return;
      if (!summary.staticShipCruise) {
        const paramSig = `${currentStep.id}:${summary.scene}:${JSON.stringify(summary.params)}`;
        if (paramSig !== labParamSigRef.current) {
          labParamSigRef.current = paramSig;
          trackWorkspaceParamChange(currentStep.id, buildNonShipLabTelemetryPayload(summary));
        }
        return;
      }
      const sc = summary.staticShipCruise;
      const tracker = shipExplorationRef.current;
      if (tracker.stepId !== currentStep.id) {
        tracker.stepId = currentStep.id;
        tracker.exploredModes = new Set();
        tracker.minK = null;
        tracker.maxK = null;
        tracker.testedWind = false;
        tracker.testedLoad = false;
        tracker.testedNoise = false;
      }
      tracker.exploredModes.add(sc.mode);
      tracker.minK = tracker.minK === null ? sc.K : Math.min(tracker.minK, sc.K);
      tracker.maxK = tracker.maxK === null ? sc.K : Math.max(tracker.maxK, sc.K);
      if (sc.windDisturbanceD < -0.1) tracker.testedWind = true;
      if (Math.abs(sc.coeffA - 2.0) > 0.05) tracker.testedLoad = true;
      if (sc.noiseStepDn > 0.01) tracker.testedNoise = true;

      trackWorkspaceParamChange(currentStep.id, {
        scene: summary.scene,
        controlMode: sc.mode,
        feedbackGainK: sc.K,
        windDisturbanceD: sc.windDisturbanceD,
        coeffA: sc.coeffA,
        noiseStepDn: sc.noiseStepDn,
      });
    },
    [currentStep.id, trackWorkspaceParamChange],
  );

  const activeCardSelectionKey = `${currentStep.id}:${currentBeatIndex}`;
  const activeCardId = resolveActiveQuizCardId({
    cards: currentStep.interactionSpec.activityCards ?? [],
    beatIndex: currentBeatIndex,
    manualCardId: activeCardIdByStep[activeCardSelectionKey],
  });

  // Sync rich step + beat + live-lab context to GlobalAI (控灵) so the floating assistant answers with precision
  useEffect(() => {
    updatePageContext?.(
      buildClassroomStepKonlingContext({
        manifest,
        step: currentStep,
        beatIndex: currentBeatIndex,
        activeCardId,
        role: isDemo ? 'guest' : 'student',
        isAnswerRevealed,
        liveLabSummary,
      }),
    );
  }, [activeCardId, currentBeatIndex, currentStep, isAnswerRevealed, isDemo, liveLabSummary, manifest, updatePageContext]);

  useEffect(() => {
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext]);

  const handleSelectOption = useCallback((cardId: string, value: string) => {
    setDraftAnswers((prev) => ({
      ...prev,
      [currentStep.id]: {
        ...(prev[currentStep.id] ?? {}),
        [cardId]: value,
      },
    }));
  }, [currentStep.id]);

  const handleSubmit = useCallback(
    async (overrideAnswers?: Record<string, string>, submittedCardIdsSubset?: string[]) => {
      const stepCards = currentStep.interactionSpec.activityCards ?? [];
      let nextDraftUpdate: Record<string, string> = {};
      let payloadAnswers: Record<string, string> = {};

      if (
        stepCards.length === 1
        && stepCards[0]?.responseKind === 'parameter.set'
        && overrideAnswers
        && !(stepCards[0].id in overrideAnswers)
        && Object.keys(overrideAnswers).length > 0
      ) {
        // Always re-serialize fresh structured parameter-lab submission under the sole parameter.set card id
        const serialized = JSON.stringify(overrideAnswers);
        payloadAnswers = { [stepCards[0].id]: serialized };
        nextDraftUpdate = { [stepCards[0].id]: serialized };
      } else if (submittedCardIdsSubset && submittedCardIdsSubset.length > 0) {
        // Strictly send ONLY the explicitly submitted card(s); never attach other cards' unconfirmed drafts
        const currentDraft = draftAnswers[currentStep.id] ?? {};
        for (const cid of submittedCardIdsSubset) {
          const rawVal = overrideAnswers?.[cid] ?? currentDraft[cid] ?? '';
          const norm = normalizeManifestSubmissionAnswers({ [cid]: rawVal });
          if (norm[cid] && norm[cid].trim().length > 0) {
            payloadAnswers[cid] = norm[cid];
            nextDraftUpdate[cid] = norm[cid];
          }
        }
      } else {
        const merged = normalizeManifestSubmissionAnswers({
          ...(draftAnswers[currentStep.id] ?? {}),
          ...(overrideAnswers ?? {}),
        });
        payloadAnswers = merged;
        nextDraftUpdate = merged;
      }

      if (Object.keys(nextDraftUpdate).length > 0) {
        setDraftAnswers((prev) => ({
          ...prev,
          [currentStep.id]: {
            ...(prev[currentStep.id] ?? {}),
            ...nextDraftUpdate,
          },
        }));
      }

      const newlyAnsweredCardIds =
        submittedCardIdsSubset && submittedCardIdsSubset.length > 0
          ? submittedCardIdsSubset.filter((cid) => Boolean(payloadAnswers[cid]))
          : Object.keys(payloadAnswers).filter((key) => {
              const val = payloadAnswers[key];
              return typeof val === 'string' && val.trim().length > 0 && stepCards.some((c) => c.id === key);
            });
      const resolvedCardIds =
        newlyAnsweredCardIds.length > 0
          ? newlyAnsweredCardIds
          : stepCards.length === 1 && stepCards[0] && payloadAnswers[stepCards[0].id]
            ? [stepCards[0].id]
            : [];

      if (resolvedCardIds.length === 0) {
        setSubmitErrorByStep((prev) => ({ ...prev, [currentStep.id]: '请先完成本题选择或参数确认后再提交。' }));
        return;
      }

      if (isDemo) {
        const nextCardMap = {
          ...(submittedCardsByStep[currentStep.id] ?? {}),
          ...Object.fromEntries(resolvedCardIds.map((cid) => [cid, true])),
        };
        setConfirmedAnswers((prev) => ({
          ...prev,
          [currentStep.id]: {
            ...(prev[currentStep.id] ?? {}),
            ...Object.fromEntries(
              resolvedCardIds.map((cid) => [cid, String(payloadAnswers[cid] ?? '')]),
            ),
          },
        }));
        setSubmittedCardsByStep((prev) => ({ ...prev, [currentStep.id]: nextCardMap }));
        const allCardsDone = stepCards.length <= 1 || stepCards.every((c) => Boolean(nextCardMap[c.id]));
        if (allCardsDone) {
          setSubmittedSteps((prev) => ({ ...prev, [currentStep.id]: true }));
          setDemoSelfChecked((prev) => ({ ...prev, [currentStep.id]: true }));
        }
        return;
      }

      const wasSubmitted = resolvedCardIds.some((cid) => Boolean(submittedCardsByStep[currentStep.id]?.[cid]));
      const submittedAt = Date.now();
      const attemptKey = `${currentStep.id}:${resolvedCardIds.join(',')}:response:${submittedAt}`;
      const clientEventId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `manifest-submit:${attemptKey}`;
      const launchContext = typeof window === 'undefined'
        ? null
        : resolvePathBridgeContextFromSearchParams(new URLSearchParams(window.location.search));

      const explorationMilestones = getExplorationMilestonesSnapshot(currentStep.id);
      const eventPayload = buildManifestSubmissionEventPayload({
        stepId: currentStep.id,
        response: {
          stepId: currentStep.id,
          submittedAt,
          answers: payloadAnswers,
        },
        stepManifest: findManifestStepForSubmission(manifest, currentStep.id) ?? currentStep,
        submittedAt,
        attemptKey,
        extraEvidence: explorationMilestones ? { explorationMilestones } : undefined,
      });

      const eventType = wasSubmitted ? COURSE_EVENT_TYPES.LESSON_RESUBMIT : COURSE_EVENT_TYPES.LESSON_SUBMIT;
      const eventData: Record<string, unknown> = {
        ...eventPayload.data,
        eventType,
        clientEventId,
        ...(launchContext
          ? {
              pathId: launchContext.pathId,
              nodeId: launchContext.nodeId,
              resourceType: launchContext.resourceType,
            }
          : {}),
      };

      flushWorkspaceParamChanges('submit', currentStep.id);
      setSubmittingStepId(currentStep.id);
      setSubmitErrorByStep((prev) => ({ ...prev, [currentStep.id]: null }));

      try {
        const canonicalEvent = buildCourseEvent({
          eventType,
          resourceKey,
          resourceId: resourceKey,
          sessionId,
          lessonKey: manifest.lessonId,
          actorRole: 'student',
          stepId: currentStep.id,
          attemptKey,
          clientEventAt: submittedAt,
          clientEventId,
          data: eventData,
        });
        const res = await fetch('/api/interactive/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ events: [{ ...canonicalEvent, id: clientEventId }] }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          degraded?: number;
          acceptedSubmissions?: number;
          submissionDuplicates?: number;
          postSessionReviewSubmissions?: number;
          error?: string;
        };
        const persisted =
          res.ok
          && json.success === true
          && (json.degraded ?? 0) === 0
          && ((json.acceptedSubmissions ?? 0) > 0
            || (json.submissionDuplicates ?? 0) > 0
            || (json.postSessionReviewSubmissions ?? 0) > 0);
        if (!persisted) {
          throw new Error(json.error || '提交未能保存，请检查网络后重试。');
        }

        const nextCardMap = {
          ...(submittedCardsByStep[currentStep.id] ?? {}),
          ...Object.fromEntries(resolvedCardIds.map((cid) => [cid, true])),
        };
        setConfirmedAnswers((prev) => ({
          ...prev,
          [currentStep.id]: {
            ...(prev[currentStep.id] ?? {}),
            ...Object.fromEntries(
              resolvedCardIds.map((cid) => [cid, String(payloadAnswers[cid] ?? '')]),
            ),
          },
        }));
        setSubmittedCardsByStep((prev) => ({ ...prev, [currentStep.id]: nextCardMap }));
        const allCardsDone = stepCards.length <= 1 || stepCards.every((c) => Boolean(nextCardMap[c.id]));
        if (allCardsDone) {
          setSubmittedSteps((prev) => ({ ...prev, [currentStep.id]: true }));
        }
        void persistPathLaunchedCourseDemoIfCurrentStep({
          stepId: currentStep.id,
          clientEventId,
          attemptKey,
          submittedAt,
          eventData,
        });
      } catch (err) {
        setSubmitErrorByStep((prev) => ({
          ...prev,
          [currentStep.id]: err instanceof Error ? err.message : '提交保存失败，请点击重试。',
        }));
      } finally {
        setSubmittingStepId((curr) => (curr === currentStep.id ? null : curr));
      }
    },
    [
      currentStep,
      draftAnswers,
      flushWorkspaceParamChanges,
      getExplorationMilestonesSnapshot,
      isDemo,
      manifest,
      resourceKey,
      sessionId,
      submittedCardsByStep,
    ],
  );

  const handleSubmitCard = useCallback(
    async (cardId: string, overrideValue?: string) => {
      const nextVal = overrideValue ?? draftAnswers[currentStep.id]?.[cardId] ?? '';
      await handleSubmit({ [cardId]: nextVal }, [cardId]);
    },
    [currentStep.id, draftAnswers, handleSubmit],
  );

  const handlePulse = useCallback(
    async (kind: 'understood' | 'confused') => {
      setPulseFeedback(kind);
      window.setTimeout(() => setPulseFeedback((curr) => (curr === kind ? null : curr)), 2400);
      if (isDemo) return;
      await fetch(`/api/session/${sessionId}/pulse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, stepId: currentStep.id }),
      }).catch(() => undefined);
    },
    [currentStep.id, isDemo, sessionId],
  );

  const toggleBookmark = useCallback(() => {
    setBookmarks((prev) => {
      const next = prev.includes(currentStep.id)
        ? prev.filter((id) => id !== currentStep.id)
        : [...prev, currentStep.id];
      try {
        window.localStorage.setItem(bookmarkKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  }, [bookmarkKey, currentStep.id]);

  const toggleFullscreen = useCallback(async () => {
    // Fullscreen documentElement (not an inner subtree) so global floating Konling dock & sidebar stay visible in Top Layer
    const target = document.documentElement;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not user-gesture initiated
    }
  }, []);

  const immersiveStage = isFullscreen || !railOpen;

  const handleStageMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!immersiveStage) return;
      const nearTop = event.clientY <= 72;
      const nearBottom = window.innerHeight - event.clientY <= 84;
      if (nearTop) {
        setTopBarHot(true);
        if (topChromeTimerRef.current) window.clearTimeout(topChromeTimerRef.current);
        topChromeTimerRef.current = window.setTimeout(() => setTopBarHot(false), 2400);
      }
      if (nearBottom) {
        setBottomBarHot(true);
        if (bottomChromeTimerRef.current) window.clearTimeout(bottomChromeTimerRef.current);
        bottomChromeTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 2600);
      }
    },
    [immersiveStage],
  );

  useEffect(() => {
    if (!immersiveStage) {
      setTopBarHot(false);
      setBottomBarHot(true);
      return;
    }
    setTopBarHot(false);
    setBottomBarHot(true);
    if (bottomChromeTimerRef.current) window.clearTimeout(bottomChromeTimerRef.current);
    bottomChromeTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 2400);
    return () => {
      if (topChromeTimerRef.current) window.clearTimeout(topChromeTimerRef.current);
      if (bottomChromeTimerRef.current) window.clearTimeout(bottomChromeTimerRef.current);
    };
  }, [immersiveStage]);

  const stepAnswers = draftAnswers[currentStep.id] ?? {};
  const isSubmitted = Boolean(submittedSteps[currentStep.id]);
  const submittedCardIdsForStep = useMemo(
    () =>
      Object.entries(submittedCardsByStep[currentStep.id] ?? {})
        .filter(([, done]) => Boolean(done))
        .map(([cid]) => cid),
    [currentStep.id, submittedCardsByStep],
  );
  const isSubmitting = submittingStepId === currentStep.id;
  const submitError = submitErrorByStep[currentStep.id] ?? null;
  const labMod = currentStep.modules.find((mod) => mod.kind === 'compute.panel');
  const mobileLabConfig = useMemo(() => (labMod ? extractLabConfig(labMod) : null), [labMod]);
  const isBookmarked = bookmarks.includes(currentStep.id);
  const beatState = resolveBeatVisualState(currentStep, currentBeatIndex);
  const totalBeats = getStepBeatCount(currentStep);
  const countdownSec = teacherSync.countdownEndsAt
    ? Math.max(0, Math.ceil((teacherSync.countdownEndsAt - nowMs) / 1000))
    : null;

  const canStepPrev = resolvedStepIndex > 0 || (!isFollowingTeacher && currentBeatIndex > 0);
  const hasMoreBeatsInDemo = isDemo && currentBeatIndex + 1 < totalBeats;
  const hasNextAllowedStep =
    resolvedStepIndex + 1 < manifest.steps.length
    && (isDemo || teacherSync.openBrowse || resolvedStepIndex < teacherStepIndex);
  const canStepNext = hasMoreBeatsInDemo || hasNextAllowedStep;
  const isAtFinalStageEnd =
    resolvedStepIndex === manifest.steps.length - 1
    && (!isDemo || currentBeatIndex + 1 >= totalBeats);

  const goPrev = useCallback(() => {
    if (isDemo && currentBeatIndex > 0) {
      setManualBeatIndex(currentBeatIndex - 1);
      return;
    }
    if (resolvedStepIndex > 0) {
      const prevStep = manifest.steps[resolvedStepIndex - 1]!;
      setManualViewStepId(prevStep.id);
      setManualBeatIndex(0);
    }
  }, [currentBeatIndex, isDemo, manifest.steps, resolvedStepIndex]);

  const goNext = useCallback(() => {
    if (isDemo && currentBeatIndex + 1 < totalBeats) {
      setManualBeatIndex(currentBeatIndex + 1);
      return;
    }
    if (resolvedStepIndex + 1 < manifest.steps.length && canStepNext) {
      const nextStep = manifest.steps[resolvedStepIndex + 1]!;
      if (!isDemo && !teacherSync.openBrowse && resolvedStepIndex + 1 === teacherStepIndex) {
        setManualViewStepId(null);
      } else {
        setManualViewStepId(nextStep.id);
        setManualBeatIndex(0);
      }
    }
  }, [canStepNext, currentBeatIndex, isDemo, manifest.steps, resolvedStepIndex, teacherStepIndex, teacherSync.openBrowse, totalBeats]);

  // Keyboard navigation (← / → / Space / F) so immersive fullscreen feels like Keynote
  useEffect(() => {
    if (sessionStatus === 'FINISHED') return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
        if (canStepNext) {
          event.preventDefault();
          goNext();
        }
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        if (canStepPrev) {
          event.preventDefault();
          goPrev();
        }
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === 'Escape') {
        setQrOpen(false);
        setExitDialogOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canStepNext, canStepPrev, goNext, goPrev, sessionStatus, toggleFullscreen]);

  const replayManifest = useMemo(() => {
    if (sessionStatus !== 'FINISHED') return manifest;
    return {
      ...manifest,
      steps: manifest.steps.map((s) => ({
        ...s,
        interactionSpec: {
          ...s.interactionSpec,
          activityCards: s.interactionSpec.activityCards?.map((card) => {
            const revealed = revealedAnswersByCard[card.id];
            if (!revealed) return card;
            return {
              ...card,
              ...(revealed.referenceAnswer !== undefined ? { referenceAnswer: revealed.referenceAnswer } : {}),
              ...(revealed.explanation !== undefined ? { explanation: revealed.explanation } : {}),
            };
          }),
        },
      })),
    };
  }, [manifest, revealedAnswersByCard, sessionStatus]);

  // Seamless automatic transition to Read-Only Replay View once class finishes
  if (sessionStatus === 'FINISHED') {
    return (
      <ClassroomStudentReplayView
        sessionId={sessionId}
        routeSegment={routeSegment}
        manifest={replayManifest}
        mediaBaseUrl={mediaBaseUrl}
        submittedAnswers={confirmedAnswers}
        interactiveHandout={interactiveHandout}
        unlockedDeepDives={unlockedDeepDives}
      />
    );
  }

  return (
    <ClassroomMotionRoot>
      <div
        ref={rootRef}
        data-classroom-stage=""
        data-testid="classroom-student-stage"
        data-immersive-stage={immersiveStage ? 'true' : 'false'}
        onMouseMove={handleStageMouseMove}
        className="fixed inset-0 z-30 flex h-screen w-screen flex-col overflow-hidden"
        style={{ backgroundColor: immersiveStage ? 'var(--stage-letterbox)' : 'var(--stage-bg)', color: 'var(--stage-ink)' }}
      >
        {/* Minimal Slim Top Navigation Bar (auto-floats as translucent overlay in fullscreen / collapsed-rail mode so 16:9 fills 100%) */}
        <header
          onMouseEnter={() => {
            if (!immersiveStage) return;
            if (topChromeTimerRef.current) window.clearTimeout(topChromeTimerRef.current);
            setTopBarHot(true);
          }}
          onMouseLeave={() => {
            if (!immersiveStage) return;
            topChromeTimerRef.current = window.setTimeout(() => setTopBarHot(false), 1000);
          }}
          className={`flex h-11 shrink-0 items-center justify-between border-b px-4 transition-all duration-200 ${
            immersiveStage
              ? `md:fixed md:inset-x-4 md:top-2.5 md:z-40 md:rounded-2xl md:border md:shadow-xl md:backdrop-blur-md ${
                  topBarHot
                    ? 'md:translate-y-0 md:opacity-100 md:pointer-events-auto'
                    : 'md:-translate-y-2 md:opacity-0 md:pointer-events-none'
                }`
              : ''
          }`}
          style={{
            backgroundColor: immersiveStage ? 'color-mix(in srgb, var(--stage-surface) 92%, transparent)' : 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => void handleLeaveToCourse()}
              data-testid="student-back-btn"
              aria-label="返回课程首页"
              title="返回课程首页"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors sm:text-sm"
              style={{
                borderColor: 'var(--stage-border)',
                backgroundColor: 'var(--stage-bg)',
                color: 'var(--stage-ink-strong)',
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回</span>
            </button>
            <span
              className="shrink-0 rounded-full px-3 py-0.5 text-sm font-bold"
              style={{
                backgroundColor: isDemo ? 'var(--stage-amber-soft)' : 'var(--stage-stable-soft)',
                color: isDemo ? 'var(--stage-amber)' : 'var(--stage-stable)',
              }}
            >
              {isDemo ? '演示体验' : isFollowingTeacher ? '课堂同步中' : '回看已讲幕'}
            </span>
            <span className="truncate text-[15px] font-bold">{manifest.courseTitle}</span>
            <span className="hidden font-mono text-sm sm:inline" style={{ color: 'var(--stage-ink-muted)' }}>
              {resolvedStepIndex + 1} / {manifest.steps.length}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isDemo && !isFollowingTeacher && (
              <button
                type="button"
                onClick={() => setManualViewStepId(null)}
                data-testid="resync-teacher-btn"
                className="inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--stage-accent)' }}
              >
                <RotateCcw className="h-4 w-4" />
                回到教师画面
              </button>
            )}

            {countdownSec !== null && countdownSec > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-sm font-bold"
                style={{
                  backgroundColor: 'var(--stage-amber-soft)',
                  color: 'var(--stage-amber)',
                }}
              >
                <Clock className="h-4 w-4" />
                {countdownSec}s
              </span>
            )}

            <button
              type="button"
              onClick={toggleBookmark}
              aria-label="标记疑点书签"
              className="rounded-lg p-1.5"
              style={{ color: isBookmarked ? 'var(--stage-amber)' : 'var(--stage-ink-muted)' }}
              title={isBookmarked ? '已标记为疑点' : '标记疑点便于课后复盘'}
            >
              {isBookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              data-testid="student-fullscreen-btn"
              aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
              title={isFullscreen ? '退出全屏 (F)' : '全屏满屏演示 (F)'}
              className="hidden rounded-lg border p-1.5 md:inline-flex"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setRailOpen((v) => !v)}
              data-testid="student-toggle-rail-btn"
              aria-label="切换伴随栏"
              title={railOpen ? '收起伴随栏（16:9 满屏显示）' : '展开伴随栏'}
              className="hidden rounded-lg border p-1.5 lg:inline-flex"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              {railOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              data-testid="student-qr-btn"
              aria-label="唤出加入课堂二维码"
              title="随时唤出课堂加入二维码（掉线重连 / 扫码加入）"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border p-1.5"
              style={{
                borderColor: 'var(--stage-accent-border)',
                backgroundColor: 'var(--stage-accent-soft)',
                color: 'var(--stage-accent)',
              }}
            >
              <QrCode className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setExitDialogOpen(true)}
              data-testid="student-end-course-btn"
              aria-label={isDemo ? '结束课程' : '退出课堂'}
              title={isDemo ? '结束本次演示学习并退出' : '退出当前互动课堂'}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border p-1.5"
              style={{
                borderColor: 'var(--stage-unstable)',
                backgroundColor: 'var(--stage-unstable-soft)',
                color: 'var(--stage-unstable)',
              }}
            >
              {isDemo ? <Power className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* DESKTOP & LANDSCAPE TABLET (>=768px): Synced 16:9 Stage + Collapsible Companion Rail */}
        <div className="hidden min-h-0 flex-1 overflow-hidden md:flex">
          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-hidden">
              <ClassroomStageViewport
                fullscreenTargetRef={rootRef}
                onFullscreenChange={setIsFullscreen}
                edgeToEdge={immersiveStage}
              >
                <ClassroomStageRenderer
                  manifest={manifest}
                  step={currentStep}
                  stepIndex={resolvedStepIndex}
                  totalSteps={manifest.steps.length}
                  beatIndex={currentBeatIndex}
                  role={isDemo ? 'guest' : 'student'}
                  mediaBaseUrl={mediaBaseUrl}
                  isActivityReleased={cards.length > 1 ? false : isActivityReleased}
                  isAnswerRevealed={cards.length > 1 ? false : isAnswerRevealed}
                  activityState={{
                    selectedValues: stepAnswers,
                    submitted: cards.length > 1 ? false : isSubmitted,
                    releasedCardIds: releasedCardIdsForStep,
                    revealedCardIds: revealedCardIdsForStep,
                    revealedAnswersByCard,
                    submittedCardIds: submittedCardIdsForStep,
                    submitting: isSubmitting,
                    submitError,
                    onSelectOption: handleSelectOption,
                    onSubmitActivity: handleSubmit,
                    onSubmitCard: handleSubmitCard,
                  }}
                  activeCardId={activeCardId}
                  onActiveCardChange={(cid) =>
                    setActiveCardIdByStep((prev) => ({ ...prev, [activeCardSelectionKey]: cid }))
                  }
                  onOpenHandout={() => setHandoutOpen(true)}
                  onLiveLabStateChange={handleLiveLabStateChange}
                />
              </ClassroomStageViewport>
            </div>

            {/* Bottom Compact Step Review + 1-Tap Pulse Bar (auto-floats as glass dock in immersive full-bleed mode) */}
            <div
              onMouseEnter={() => {
                if (!immersiveStage) return;
                if (bottomChromeTimerRef.current) window.clearTimeout(bottomChromeTimerRef.current);
                setBottomBarHot(true);
              }}
              onMouseLeave={() => {
                if (!immersiveStage) return;
                bottomChromeTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 1200);
              }}
              className={
                immersiveStage
                  ? `no-print fixed bottom-3 left-1/2 z-40 flex h-11 -translate-x-1/2 items-center gap-4 rounded-2xl border px-4 shadow-xl backdrop-blur-md transition-opacity duration-200 ${
                      bottomBarHot ? 'opacity-100' : 'opacity-30 hover:opacity-100'
                    }`
                  : 'flex h-11 shrink-0 items-center justify-between border-t px-4'
              }
              style={{
                backgroundColor: immersiveStage
                  ? 'color-mix(in srgb, var(--stage-surface) 92%, transparent)'
                  : 'var(--stage-surface)',
                borderColor: 'var(--stage-border)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!canStepPrev}
                  onClick={goPrev}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-35"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {isDemo && totalBeats > 1 ? '上一拍' : '上一幕'}
                </button>
                {isDemo && totalBeats > 1 && (
                  <span className="font-mono text-sm font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>
                    拍 {currentBeatIndex + 1} / {totalBeats}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!canStepNext}
                  onClick={goNext}
                  data-testid="student-demo-next-btn"
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-35"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  {isDemo && currentBeatIndex + 1 < totalBeats ? '下一拍' : '下一幕'}
                  <ChevronRight className="h-4 w-4" />
                </button>
                {isAtFinalStageEnd && (
                  <button
                    type="button"
                    onClick={() => setExitDialogOpen(true)}
                    data-testid="student-finish-bottom-btn"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold text-white shadow-sm"
                    style={{ backgroundColor: 'var(--stage-stable)' }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isDemo ? '完成并结束课程' : '完成并退出'}
                  </button>
                )}
              </div>

              {!isDemo && (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handlePulse('understood')}
                    data-testid="pulse-understood-btn"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-semibold transition-colors"
                    style={{
                      backgroundColor: pulseFeedback === 'understood' ? 'var(--stage-stable)' : 'var(--stage-stable-soft)',
                      borderColor: 'var(--stage-stable-border)',
                      color: pulseFeedback === 'understood' ? '#fff' : 'var(--stage-stable)',
                    }}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    听懂了
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePulse('confused')}
                    data-testid="pulse-confused-btn"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-semibold transition-colors"
                    style={{
                      backgroundColor: pulseFeedback === 'confused' ? 'var(--stage-amber)' : 'var(--stage-amber-soft)',
                      borderColor: 'var(--stage-amber-border)',
                      color: pulseFeedback === 'confused' ? '#fff' : 'var(--stage-amber)',
                    }}
                  >
                    <HelpCircle className="h-4 w-4" />
                    有点晕
                  </button>
                </div>
              )}
              {immersiveStage && (
                <div className="flex items-center gap-1.5 border-l pl-3" style={{ borderColor: 'var(--stage-border)' }}>
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
                    title={isFullscreen ? '退出全屏 (F)' : '全屏满屏演示 (F)'}
                    className="rounded-lg border p-1.5"
                    style={{ borderColor: 'var(--stage-border)' }}
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  {!railOpen && !isFullscreen && (
                    <button
                      type="button"
                      onClick={() => setRailOpen(true)}
                      data-testid="student-expand-rail-btn"
                      aria-label="展开伴随栏"
                      title="展开右侧伴随栏"
                      className="hidden items-center gap-1 rounded-lg border px-2.5 py-1 text-sm font-semibold lg:inline-flex"
                      style={{ borderColor: 'var(--stage-border)' }}
                    >
                      <PanelRightOpen className="h-4 w-4" />
                      侧栏
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Collapsible 35% Companion Rail (Desktop; hidden during fullscreen so 16:9 fills 100%) */}
          {railOpen && !isFullscreen && (
            <aside
              className="flex w-[360px] shrink-0 flex-col border-l xl:w-[400px]"
              style={{
                backgroundColor: 'var(--stage-surface)',
                borderColor: 'var(--stage-border)',
              }}
            >
              <div className="grid grid-cols-2 border-b text-sm font-bold" style={{ borderColor: 'var(--stage-border)' }}>
                {[
                  { id: 'activity' as const, label: '课堂互动' },
                  { id: 'handout' as const, label: '深读讲义' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRailTab(tab.id)}
                    className="py-3 transition-colors"
                    style={{
                      borderBottom: railTab === tab.id ? '2px solid var(--stage-accent)' : '2px solid transparent',
                      color: railTab === tab.id ? 'var(--stage-accent)' : 'var(--stage-ink-muted)',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-4 pb-24">
                {railTab === 'activity' && (
                  <div className="space-y-4">
                    {cards.length === 0 ? (
                      <div className="space-y-3">
                        <div className="rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--stage-surface-elevated)', color: 'var(--stage-ink-muted)' }}>
                          本幕以互动演播或实验画布探究为主，可直接操作左侧主舞台或打开深读讲义。
                        </div>
                        {currentStep.id === 'step-13' && (
                          <div
                            data-testid="student-step13-personal-summary"
                            className="space-y-2.5 rounded-xl border p-4 text-xs"
                            style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                          >
                            <div className="font-bold" style={{ color: 'var(--stage-accent)' }}>我的课堂个人表现摘要</div>
                            <div className="flex justify-between">
                              <span style={{ color: 'var(--stage-ink-muted)' }}>已提交作答幕数</span>
                              <span className="font-mono font-bold">
                                {Object.values(submittedSteps).filter(Boolean).length} 幕
                              </span>
                            </div>
                            {personalSummary && personalSummary.checkedCount > 0 && (
                              <div className="flex justify-between">
                                <span style={{ color: 'var(--stage-ink-muted)' }}>已揭晓题卡达标数</span>
                                <span className="font-mono font-bold" style={{ color: 'var(--stage-stable)' }}>
                                  {personalSummary.correctCount} / {personalSummary.checkedCount} 题
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span style={{ color: 'var(--stage-ink-muted)' }}>疑点收藏书签</span>
                              <span className="font-mono font-bold">{bookmarks.length} 个</span>
                            </div>
                            {personalSummary?.goals && personalSummary.goals.length > 0 && (
                              <div className="space-y-1.5 border-t pt-2" style={{ borderColor: 'var(--stage-border)' }}>
                                <div className="font-bold" style={{ color: 'var(--stage-ink-strong)' }}>分目标达标与复习建议</div>
                                {personalSummary.goals.map((g) => (
                                  <div key={g.goalId} className="rounded-lg p-2" style={{ backgroundColor: 'var(--stage-surface)' }}>
                                    <div className="flex items-center justify-between gap-2 font-semibold">
                                      <span>{g.title}</span>
                                      <span
                                        style={{
                                          color:
                                            g.status === 'achieved'
                                              ? 'var(--stage-stable)'
                                              : g.status === 'needs_review'
                                                ? 'var(--stage-amber)'
                                                : 'var(--stage-ink-muted)',
                                        }}
                                      >
                                        {g.status === 'achieved' ? '已达标' : g.status === 'needs_review' ? '建议复习' : '待揭晓'}
                                      </span>
                                    </div>
                                    {g.status !== 'achieved' && (
                                      <p className="mt-1 leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                                        {g.reviewTip}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {bookmarks.length > 0 && (
                              <div className="pt-1" style={{ color: 'var(--stage-ink-subtle)' }}>
                                课后可从收藏幕次重点复盘。
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      cards.map((card, cardIdx) => {
                        const sel = stepAnswers[card.id] ?? '';
                        const cardReleased = isDemo || isCardReleased(teacherSync, currentStep.id, card.id, stepCardIds);
                        const cardRevealed =
                          (isDemo && Boolean(demoSelfChecked[currentStep.id]))
                          || isCardRevealed(teacherSync, currentStep.id, card.id, stepCardIds);
                        const cardSubmitted =
                          cards.length > 1
                            ? Boolean(submittedCardsByStep[currentStep.id]?.[card.id])
                            : Boolean(submittedCardsByStep[currentStep.id]?.[card.id]) || isSubmitted;
                        const authReveal = revealedAnswersByCard[card.id];
                        const refAnswer = cardRevealed ? (authReveal?.referenceAnswer ?? card.referenceAnswer) : undefined;
                        const refExplanation = cardRevealed ? (authReveal?.explanation ?? card.explanation) : undefined;
                        return (
                          <div
                            key={card.id}
                            className="space-y-3 rounded-xl border p-4"
                            style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-bold">
                              <span style={{ color: 'var(--stage-accent)' }}>
                                {cards.length > 1 ? `题 ${cardIdx + 1} / ${cards.length}` : card.title ?? '课堂互动'}
                              </span>
                              <span style={{ color: cardSubmitted ? 'var(--stage-stable)' : 'var(--stage-ink-muted)' }}>
                                {cardRevealed ? '已揭晓' : cardSubmitted ? '已保存' : cardReleased ? '作答中' : '未发题'}
                              </span>
                            </div>
                            <p className="text-sm font-bold leading-relaxed">
                              <StageRichText text={card.prompt} />
                            </p>

                            {card.options.length > 0 ? (
                              <div className="space-y-2">
                                {card.options.map((opt, idx) => {
                                  const selected = sel === opt.value;
                                  const isRef = cardRevealed && refAnswer === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      disabled={!cardReleased}
                                      onClick={() => handleSelectOption(card.id, opt.value)}
                                      className="flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium disabled:opacity-55"
                                      style={{
                                        backgroundColor: isRef
                                          ? 'var(--stage-stable-soft)'
                                          : selected
                                            ? 'var(--stage-accent-soft)'
                                            : 'var(--stage-surface)',
                                        borderColor: isRef
                                          ? 'var(--stage-stable)'
                                          : selected
                                            ? 'var(--stage-accent)'
                                            : 'var(--stage-border)',
                                      }}
                                    >
                                      <span className="font-mono text-xs font-bold">{String.fromCharCode(65 + idx)}.</span>
                                      <span><StageRichText text={opt.label} /></span>
                                    </button>
                                  );
                                })}
                                {cards.length > 1 && (
                                  <button
                                    type="button"
                                    disabled={!cardReleased || !sel || isSubmitting}
                                    onClick={() => void handleSubmitCard(card.id, sel)}
                                    data-testid={`student-submit-card-${card.id}`}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white disabled:opacity-45"
                                    style={{ backgroundColor: cardSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                                  >
                                    {cardSubmitted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                                    {isSubmitting ? '保存中…' : cardSubmitted ? `更新题 ${cardIdx + 1} 提交` : `提交题 ${cardIdx + 1}`}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs" style={{ color: 'var(--stage-ink-muted)' }}>
                                请在左侧实验面板完成参数探索、冲突判断与工程方案提交。
                              </p>
                            )}

                            {cardSubmitted && !cardRevealed && !isDemo && (
                              <div
                                data-testid="anti-spoiler-banner"
                                className="rounded-xl px-3 py-2 text-xs font-semibold"
                                style={{
                                  backgroundColor: 'var(--stage-accent-soft)',
                                  color: 'var(--stage-accent)',
                                }}
                              >
                                已安全记录本题作答，等待教师揭晓参考解析。
                              </div>
                            )}

                            {cardRevealed && refAnswer && (
                              <div
                                data-testid="revealed-answer-banner"
                                className="space-y-1 rounded-xl border px-3 py-2 text-xs"
                                style={{
                                  backgroundColor: 'var(--stage-stable-soft)',
                                  borderColor: 'var(--stage-stable-border)',
                                  color: 'var(--stage-stable)',
                                }}
                              >
                                <div className="font-bold">教师已揭晓参考答案：{refAnswer}</div>
                                {refExplanation && (
                                  <div style={{ color: 'var(--stage-ink-muted)' }}>
                                    <StageRichText text={refExplanation} />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}

                    {cards.length === 1 && cards[0] && cards[0].options.length > 0 && (
                      <div className="space-y-2">
                        {submitError && (
                          <div className="rounded-xl px-3.5 py-2 text-xs font-semibold" style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}>
                            {submitError}
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={!isActivityReleased || isSubmitting || !stepAnswers[cards[0].id]}
                          onClick={() => void handleSubmit()}
                          data-testid="student-submit-btn"
                          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white disabled:opacity-45"
                          style={{ backgroundColor: isSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                        >
                          {isSubmitted ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                          {!isActivityReleased
                            ? '等待教师发布作答'
                            : isSubmitting
                              ? '正在保存…'
                              : isSubmitted
                                ? '已提交（可修改重交）'
                                : '提交答案'}
                        </button>
                      </div>
                    )}
                    {cards.length > 1 && submitError && (
                      <div className="rounded-xl px-3.5 py-2 text-xs font-semibold" style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}>
                        {submitError}
                      </div>
                    )}
                  </div>
                )}

                {railTab === 'handout' && (
                  <div className="space-y-4">
                    <ClassroomHandoutCompanion
                      lessonId={manifest.lessonId}
                      routeSegment={routeSegment}
                      currentStepId={currentStep.id}
                      stepTitle={currentStep.title}
                      interactiveHandout={interactiveHandout}
                      fallbackDrawer={currentStep.handoutDrawer}
                      sessionId={sessionId}
                      antiSpoiler={handoutAntiSpoiler}
                      lockToCurrentStep={quizSectionLocked}
                      deepDiveLocked={!isDemo && !exercisesUnlocked}
                      unlockedDeepDives={unlockedDeepDives}
                      onExpandToFullModal={() => setHandoutOpen(true)}
                    />

                    <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--stage-border)' }}>
                      <div className="text-sm font-bold" style={{ color: 'var(--stage-ink-muted)' }}>
                        已标记的疑点书签 ({bookmarks.length})
                      </div>
                      {bookmarks.length === 0 ? (
                        <p className="text-sm" style={{ color: 'var(--stage-ink-subtle)' }}>
                          点击顶栏书签图标，即可把难点收藏到课后复盘清单；随时可通过右下角悬浮的「控灵」助手提问。
                        </p>
                      ) : (
                        bookmarks.map((id) => {
                          const s = manifest.steps.find((item) => item.id === id);
                          return (
                            <div
                              key={id}
                              className="rounded-lg px-3 py-2 text-sm font-semibold"
                              style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                            >
                              {s?.title ?? '已收藏幕次'}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* PORTRAIT MOBILE (<768px): Current-Beat Focus Card + Auto-Popping Activity Action Sheet */}
        <div
          data-testid="mobile-student-focus-view"
          className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-4 md:hidden"
        >
          <div className="space-y-4">
            <div className="classroom-stage-surface space-y-2.5 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--stage-accent)' }}>
                <span>第 {resolvedStepIndex + 1} / {manifest.steps.length} 幕</span>
                <span>拍 {currentBeatIndex + 1} / {totalBeats}</span>
              </div>
              <h1 className="text-xl font-extrabold leading-snug" style={{ color: 'var(--stage-ink-strong)' }}>
                {currentStep.title}
              </h1>
              {beatState.beat?.cue && (
                <p
                  className="rounded-xl px-3.5 py-2.5 text-sm font-medium leading-relaxed"
                  style={{ backgroundColor: 'var(--stage-accent-soft)', color: 'var(--stage-ink-strong)' }}
                >
                  <StageRichText text={beatState.beat.cue} />
                </p>
              )}
              <p className="text-xs" style={{ color: 'var(--stage-ink-muted)' }}>
                横屏旋转手机可查看完整 16:9 同步动态舞台。
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setHandoutOpen(true)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-bold"
                style={{ backgroundColor: 'var(--stage-surface)', borderColor: 'var(--stage-border)' }}
              >
                <BookOpen className="h-4 w-4" />
                查看深读讲义
              </button>
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--stage-accent)' }}
                >
                  <Send className="h-4 w-4" />
                  {isActivityReleased ? '立即作答' : '查看题目'}
                </button>
              )}
            </div>
          </div>

          {/* Mobile 1-Tap Understanding/Confusion Pulse Bar */}
          {!isDemo && (
            <div className="mt-4 grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handlePulse('understood')}
                className="flex items-center justify-center gap-2 rounded-2xl border py-3.5 text-sm font-bold"
                style={{
                  backgroundColor: pulseFeedback === 'understood' ? 'var(--stage-stable)' : 'var(--stage-stable-soft)',
                  borderColor: 'var(--stage-stable-border)',
                  color: pulseFeedback === 'understood' ? '#fff' : 'var(--stage-stable)',
                }}
              >
                <ThumbsUp className="h-4 w-4" />
                这一拍听懂了
              </button>
              <button
                type="button"
                onClick={() => void handlePulse('confused')}
                className="flex items-center justify-center gap-2 rounded-2xl border py-3.5 text-sm font-bold"
                style={{
                  backgroundColor: pulseFeedback === 'confused' ? 'var(--stage-amber)' : 'var(--stage-amber-soft)',
                  borderColor: 'var(--stage-amber-border)',
                  color: pulseFeedback === 'confused' ? '#fff' : 'var(--stage-amber)',
                }}
              >
                <HelpCircle className="h-4 w-4" />
                有点晕，求慢一点
              </button>
            </div>
          )}

          {/* Auto-Popping Mobile Activity Action Sheet */}
          {mobileSheetOpen && cards.length > 0 && (
            <div
              data-testid="mobile-activity-action-sheet"
              className="fixed inset-0 z-50 flex items-end"
              style={{ backgroundColor: 'rgba(2, 6, 23, 0.55)' }}
              onClick={() => setMobileSheetOpen(false)}
            >
              <div
                className="flex max-h-[82vh] w-full flex-col gap-4 overflow-y-auto rounded-t-3xl border-t p-5"
                style={{
                  backgroundColor: 'var(--stage-surface)',
                  borderColor: 'var(--stage-border-strong)',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold" style={{ color: 'var(--stage-accent)' }}>
                    {isActivityReleased ? '教师已发题 · 快速作答' : '等待教师开启作答'}
                  </span>
                  <button type="button" onClick={() => setMobileSheetOpen(false)}>
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {mobileLabConfig && mobileLabConfig.scene === 'ship_cruise_static_lab' ? (
                  <ControlStageLab
                    config={{ ...mobileLabConfig, compactMobile: true }}
                    beatPlotState={beatState.plotState}
                    role={isDemo ? 'guest' : 'student'}
                    canSubmit={isActivityReleased}
                    submitted={isSubmitted}
                    revealReference={isAnswerRevealed}
                    onSubmitPayload={(payload) => handleSubmit(payload)}
                    onLiveStateChange={handleLiveLabStateChange}
                  />
                ) : (
                  <>
                    {cards.map((card, cardIdx) => {
                      const cardReleased = isDemo || isCardReleased(teacherSync, currentStep.id, card.id, stepCardIds);
                      const cardRevealed =
                        (isDemo && Boolean(demoSelfChecked[currentStep.id]))
                        || isCardRevealed(teacherSync, currentStep.id, card.id, stepCardIds);
                      const cardSubmitted =
                        cards.length > 1
                          ? Boolean(submittedCardsByStep[currentStep.id]?.[card.id])
                          : Boolean(submittedCardsByStep[currentStep.id]?.[card.id]) || isSubmitted;
                      const sel = stepAnswers[card.id] ?? '';
                      const authReveal = revealedAnswersByCard[card.id];
                      const refAnswer = cardRevealed ? (authReveal?.referenceAnswer ?? card.referenceAnswer) : undefined;
                      return (
                        <div key={card.id} className="space-y-3">
                          {cards.length > 1 && (
                            <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--stage-accent)' }}>
                              <span>题 {cardIdx + 1} / {cards.length}</span>
                              <span style={{ color: cardSubmitted ? 'var(--stage-stable)' : 'var(--stage-ink-muted)' }}>
                                {cardRevealed ? '已揭晓' : cardSubmitted ? '已保存' : cardReleased ? '作答中' : '未发题'}
                              </span>
                            </div>
                          )}
                          <p className="text-base font-bold leading-snug">
                            <StageRichText text={card.prompt} />
                          </p>
                          <div className="space-y-2">
                            {card.options.map((opt, idx) => {
                              const selected = stepAnswers[card.id] === opt.value;
                              const isRef = cardRevealed && refAnswer === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  disabled={!cardReleased}
                                  onClick={() => handleSelectOption(card.id, opt.value)}
                                  className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold disabled:opacity-50"
                                  style={{
                                    backgroundColor: isRef
                                      ? 'var(--stage-stable-soft)'
                                      : selected
                                        ? 'var(--stage-accent-soft)'
                                        : 'var(--stage-bg)',
                                    borderColor: isRef
                                      ? 'var(--stage-stable)'
                                      : selected
                                        ? 'var(--stage-accent)'
                                        : 'var(--stage-border)',
                                  }}
                                >
                                  <span className="font-mono font-bold">{String.fromCharCode(65 + idx)}.</span>
                                  <span><StageRichText text={opt.label} /></span>
                                </button>
                              );
                            })}
                          </div>
                          {cards.length > 1 && (
                            <button
                              type="button"
                              disabled={!cardReleased || !sel || isSubmitting}
                              onClick={() => void handleSubmitCard(card.id, sel)}
                              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-45"
                              style={{ backgroundColor: cardSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                            >
                              {isSubmitting ? '保存中…' : cardSubmitted ? `更新题 ${cardIdx + 1} 提交` : `确认提交题 ${cardIdx + 1}`}
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {submitError && (
                      <div className="rounded-xl px-3.5 py-2 text-xs font-semibold" style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}>
                        {submitError}
                      </div>
                    )}

                    {cards.length === 1 && (
                      <button
                        type="button"
                        disabled={!isActivityReleased || isSubmitting || !stepAnswers[cards[0]!.id]}
                        onClick={() => void handleSubmit()}
                        className="w-full rounded-xl py-3.5 text-sm font-bold text-white disabled:opacity-45"
                        style={{ backgroundColor: isSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                      >
                        {isSubmitting ? '保存中…' : isSubmitted ? '已保存 · 等待揭晓（可修改）' : '确认提交'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <ClassroomHandoutDrawer
          open={handoutOpen}
          onClose={() => setHandoutOpen(false)}
          stepTitle={currentStep.title}
          handout={currentStep.handoutDrawer}
          interactiveHandout={interactiveHandout}
          lessonId={manifest.lessonId}
          routeSegment={routeSegment}
          currentStepId={currentStep.id}
          sessionId={sessionId}
          antiSpoiler={handoutAntiSpoiler}
          lockToCurrentStep={quizSectionLocked}
          deepDiveLocked={!isDemo && !exercisesUnlocked}
          unlockedDeepDives={unlockedDeepDives}
        />

        {/* Join Classroom QR Overlay (always reachable for mid-class rejoin) */}
        {qrOpen && (
          <div
            data-testid="student-qr-overlay"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)', backdropFilter: 'blur(8px)' }}
            onClick={() => setQrOpen(false)}
          >
            <div
              className="classroom-stage-surface relative flex max-h-[94vh] max-w-[94vw] flex-col items-center gap-6 rounded-3xl p-6 text-center shadow-2xl sm:p-8 lg:flex-row lg:gap-10 lg:text-left"
              onClick={(e) => e.stopPropagation()}
            >
              {qrDataUrl ? (
                <div className="shrink-0 rounded-3xl bg-white p-4 shadow-xl sm:p-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="课堂加入二维码"
                    className="h-[min(56vh,80vw)] w-[min(56vh,80vw)] object-contain lg:h-[min(72vh,56vw,720px)] lg:w-[min(72vh,56vw,720px)]"
                  />
                </div>
              ) : (
                <div
                  className="flex h-[min(56vh,80vw)] w-[min(56vh,80vw)] shrink-0 items-center justify-center rounded-3xl border border-dashed px-6 text-base font-medium lg:h-[min(72vh,56vw,720px)] lg:w-[min(72vh,56vw,720px)]"
                  style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink-muted)' }}
                >
                  {isDemo ? '正在生成演示二维码…' : '正在同步课堂口令，若掉线请向讲台大屏或教师确认 6 位口令'}
                </div>
              )}

              <div className="flex max-w-sm flex-col items-center gap-5 lg:items-start">
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-base font-bold tracking-wider uppercase sm:text-lg" style={{ color: 'var(--stage-accent)' }}>
                    {isDemo ? '演示入口二维码' : '加入本堂互动课'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQrOpen(false)}
                    aria-label="关闭二维码弹窗"
                    className="rounded-lg p-1"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {!isDemo && joinCode && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold sm:text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                      6 位课堂加入口令（掉线重连适用）
                    </div>
                    <div
                      className="font-mono text-5xl font-black tracking-[0.22em] whitespace-nowrap xl:text-6xl"
                      style={{ color: 'var(--stage-accent)' }}
                    >
                      {joinCode}
                    </div>
                  </div>
                )}

                {isDemo && (
                  <p className="text-sm leading-relaxed sm:text-base" style={{ color: 'var(--stage-ink-muted)' }}>
                    演示模式二维码指向本课学生体验页；教师正式开启课堂后，此处将显示专属 6 位加入口令便于掉线后扫码重连。
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  className="w-full rounded-xl border px-6 py-2.5 text-sm font-bold sm:text-base lg:w-auto"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  关闭 (Esc)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Explicit End / Leave Course Confirmation Modal */}
        {exitDialogOpen && (
          <div
            data-testid="student-exit-confirm-dialog"
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(6px)' }}
            onClick={() => setExitDialogOpen(false)}
          >
            <div
              className="classroom-stage-surface flex w-full max-w-md flex-col gap-4 rounded-3xl p-7 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                  {isDemo ? '结束本节互动课程？' : '退出当前互动课堂？'}
                </h2>
                <button
                  type="button"
                  onClick={() => setExitDialogOpen(false)}
                  aria-label="关闭结束课程提示"
                  className="rounded-lg p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                {isDemo
                  ? `当前进度为第 ${resolvedStepIndex + 1} / ${manifest.steps.length} 幕。确认结束将退出演示模式并返回《${manifest.courseTitle}》课程首页。`
                  : `当前处于第 ${resolvedStepIndex + 1} / ${manifest.steps.length} 幕，已提交的随堂作答已保存；退出后可随时通过课堂二维码重新加入（全班会话由教师统一结课）。`}
              </p>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setExitDialogOpen(false)}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  继续学习
                </button>
                <button
                  type="button"
                  disabled={exitingCourse}
                  onClick={() => void handleLeaveToCourse()}
                  data-testid="student-confirm-exit-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-45"
                  style={{ backgroundColor: 'var(--stage-unstable)' }}
                >
                  {isDemo ? <Power className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                  {exitingCourse ? '正在返回…' : isDemo ? '确认结束课程' : '确认退出'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ClassroomMotionRoot>
  );
}
