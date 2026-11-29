'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import { useInteractiveTracking } from '@/features/interactive/hooks/useInteractiveTracking';
import { useCourseEventTracking } from '@/features/interactive/session-framework/use-course-event-tracking';
import {
  findManifestStepForSubmission,
  normalizeManifestSubmissionAnswers,
  useManifestSubmissionController,
} from '@/features/interactive/shared/manifest-runtime/submission-controller';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { ClassroomHandoutCompanion } from '../handout-reader/classroom-handout-companion';

import { clampBeatIndex, getStepBeatCount, resolveBeatVisualState } from './beat-choreography';
import type { ControlStageLabLiveSummary } from './control-stage-lab';
import { buildClassroomStepKonlingContext } from './konling-context';
import { ClassroomMotionRoot, StageRichText } from './motion-primitives';
import { ClassroomStageRenderer } from './stage-layouts';
import { ClassroomHandoutDrawer, ClassroomStageViewport } from './stage-viewport';
import { ClassroomStudentReplayView } from './student-replay-view';
import {
  normalizeTeacherSyncPayload,
  type ClassroomStageSyncPayload,
} from './types';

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
  const [handoutOpen, setHandoutOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, Record<string, string>>>(initialSubmittedAnswers);
  const [submittedSteps, setSubmittedSteps] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const stepId of Object.keys(initialSubmittedAnswers)) init[stepId] = true;
    return init;
  });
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
  const { trackCourseEvent } = useCourseEventTracking({
    resourceKey,
    resourceId: resourceKey,
    sessionId: isDemo ? null : sessionId,
    lessonKey: manifest.lessonId,
    actorRole: isDemo ? 'guest' : 'student',
    emit: interactiveTracking.emit,
  });
  const { submitManifestStepResponse } = useManifestSubmissionController({ trackCourseEvent });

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
        const res = await fetch(`/api/session/${sessionId}/state?scope=self`, { cache: 'no-store' });
        if (!res.ok || closed) return;
        const json = (await res.json()) as {
          session?: { status?: string };
          teacherSync?: { data?: unknown } | null;
        };
        applySnapshot({ status: json.session?.status, teacherSync: json.teacherSync });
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

  const isActivityReleased =
    isDemo || teacherSync.releasedStepIds.includes(currentStep.id);
  const isAnswerRevealed =
    (isDemo && Boolean(demoSelfChecked[currentStep.id]))
    || teacherSync.revealedStepIds.includes(currentStep.id);

  // Auto-open mobile Activity Action Sheet when teacher releases an activity on current step
  useEffect(() => {
    const hasCards = (currentStep.interactionSpec.activityCards?.length ?? 0) > 0;
    if (isActivityReleased && !isDemo && hasCards) {
      setMobileSheetOpen(true);
    }
    setRailTab(hasCards ? 'activity' : 'handout');
  }, [currentStep.id, currentStep.interactionSpec.activityCards?.length, isActivityReleased, isDemo]);

  // Reset live simulation telemetry when switching steps
  useEffect(() => {
    setLiveLabSummary(null);
  }, [currentStep.id]);

  // Sync rich step + beat + live-lab context to GlobalAI (控灵) so the floating assistant answers with precision
  useEffect(() => {
    updatePageContext?.(
      buildClassroomStepKonlingContext({
        manifest,
        step: currentStep,
        beatIndex: currentBeatIndex,
        role: isDemo ? 'guest' : 'student',
        isAnswerRevealed,
        liveLabSummary,
      }),
    );
  }, [currentBeatIndex, currentStep, isAnswerRevealed, isDemo, liveLabSummary, manifest, updatePageContext]);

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
    async (overrideAnswers?: Record<string, string>) => {
      const merged = normalizeManifestSubmissionAnswers({
        ...(draftAnswers[currentStep.id] ?? {}),
        ...(overrideAnswers ?? {}),
      });
      setDraftAnswers((prev) => ({ ...prev, [currentStep.id]: merged }));
      const wasSubmitted = Boolean(submittedSteps[currentStep.id]);
      setSubmittedSteps((prev) => ({ ...prev, [currentStep.id]: true }));

      if (isDemo) {
        setDemoSelfChecked((prev) => ({ ...prev, [currentStep.id]: true }));
        return;
      }

      // Canonical durable submission path (StudentStepResponse + LearningFact)
      submitManifestStepResponse({
        stepId: currentStep.id,
        isResubmit: wasSubmitted,
        response: {
          stepId: currentStep.id,
          submittedAt: Date.now(),
          answers: merged,
        },
        stepManifest: findManifestStepForSubmission(manifest, currentStep.id) ?? currentStep,
      });
    },
    [currentStep, draftAnswers, isDemo, manifest, submitManifestStepResponse, submittedSteps],
  );

  const handlePulse = useCallback(
    async (kind: 'understood' | 'confused') => {
      setPulseFeedback(kind);
      window.setTimeout(() => setPulseFeedback((curr) => (curr === kind ? null : curr)), 2400);
      if (isDemo) return;
      await fetch(`/api/session/${sessionId}/pulse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind }),
      }).catch(() => undefined);
    },
    [isDemo, sessionId],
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
  const isBookmarked = bookmarks.includes(currentStep.id);
  const beatState = resolveBeatVisualState(currentStep, currentBeatIndex);
  const totalBeats = getStepBeatCount(currentStep);
  const countdownSec = teacherSync.countdownEndsAt
    ? Math.max(0, Math.ceil((teacherSync.countdownEndsAt - nowMs) / 1000))
    : null;
  const cards = currentStep.interactionSpec.activityCards ?? [];

  const canStepPrev = resolvedStepIndex > 0 || (!isFollowingTeacher && currentBeatIndex > 0);
  const canStepNext =
    isDemo ||
    teacherSync.openBrowse ||
    resolvedStepIndex < teacherStepIndex ||
    (isDemo && currentBeatIndex + 1 < totalBeats);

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canStepNext, canStepPrev, goNext, goPrev, sessionStatus, toggleFullscreen]);

  // Seamless automatic transition to Read-Only Replay View once class finishes
  if (sessionStatus === 'FINISHED') {
    return (
      <ClassroomStudentReplayView
        sessionId={sessionId}
        routeSegment={routeSegment}
        manifest={manifest}
        mediaBaseUrl={mediaBaseUrl}
        submittedAnswers={draftAnswers}
        interactiveHandout={interactiveHandout}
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
          <div className="flex min-w-0 items-center gap-3">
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

          <div className="flex items-center gap-2">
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
                  isActivityReleased={isActivityReleased}
                  isAnswerRevealed={isAnswerRevealed}
                  activityState={{
                    selectedValues: stepAnswers,
                    submitted: isSubmitted,
                    onSelectOption: handleSelectOption,
                    onSubmitActivity: handleSubmit,
                  }}
                  onOpenHandout={() => setHandoutOpen(true)}
                  onLiveLabStateChange={setLiveLabSummary}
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
                      <div className="rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--stage-surface-elevated)', color: 'var(--stage-ink-muted)' }}>
                        本幕以互动演播或实验画布探究为主，可直接操作左侧主舞台或点击下方按钮打开深读讲义。
                      </div>
                    ) : (
                      cards.map((card) => {
                        const sel = stepAnswers[card.id] ?? '';
                        return (
                          <div
                            key={card.id}
                            className="space-y-3 rounded-xl border p-4"
                            style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                          >
                            <p className="text-sm font-bold leading-relaxed">
                              <StageRichText text={card.prompt} />
                            </p>

                            {card.options.length > 0 && (
                              <div className="space-y-2">
                                {card.options.map((opt, idx) => {
                                  const selected = sel === opt.value;
                                  const isRef = isAnswerRevealed && card.referenceAnswer === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      disabled={!isActivityReleased}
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
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}

                    {cards.length > 0 && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={!isActivityReleased}
                          onClick={() => void handleSubmit()}
                          data-testid="student-submit-btn"
                          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white disabled:opacity-45"
                          style={{ backgroundColor: isSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                        >
                          {isSubmitted ? <CheckCircle2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                          {!isActivityReleased
                            ? '等待教师发布作答'
                            : isSubmitted
                              ? '已提交（可修改重交）'
                              : '提交答案'}
                        </button>

                        {isSubmitted && !isAnswerRevealed && !isDemo && (
                          <div
                            data-testid="anti-spoiler-banner"
                            className="rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--stage-accent-soft)',
                              color: 'var(--stage-accent)',
                            }}
                          >
                            已安全记录你的课堂作答，等待教师揭晓全班分布与参考解析。
                          </div>
                        )}

                        {isAnswerRevealed && cards[0]?.referenceAnswer && (
                          <div
                            data-testid="revealed-answer-banner"
                            className="rounded-xl border px-3.5 py-2.5 text-xs font-bold"
                            style={{
                              backgroundColor: 'var(--stage-stable-soft)',
                              borderColor: 'var(--stage-stable-border)',
                              color: 'var(--stage-stable)',
                            }}
                          >
                            教师已揭晓参考答案：选项 {cards[0].referenceAnswer}
                          </div>
                        )}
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
                      antiSpoiler={!isDemo && !isAnswerRevealed}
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

                {cards.map((card) => (
                  <div key={card.id} className="space-y-3">
                    <p className="text-base font-bold leading-snug">
                      <StageRichText text={card.prompt} />
                    </p>
                    <div className="space-y-2">
                      {card.options.map((opt, idx) => {
                        const selected = stepAnswers[card.id] === opt.value;
                        const isRef = isAnswerRevealed && card.referenceAnswer === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={!isActivityReleased}
                            onClick={() => handleSelectOption(card.id, opt.value)}
                            className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold"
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
                  </div>
                ))}

                <button
                  type="button"
                  disabled={!isActivityReleased}
                  onClick={() => void handleSubmit()}
                  className="w-full rounded-xl py-3.5 text-sm font-bold text-white disabled:opacity-45"
                  style={{ backgroundColor: isSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                >
                  {isSubmitted ? '已提交 · 等待揭晓（可修改）' : '确认提交'}
                </button>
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
          antiSpoiler={!isDemo && !isAnswerRevealed}
        />
      </div>
    </ClassroomMotionRoot>
  );
}
