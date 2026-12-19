'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as QRCode from 'qrcode/lib/browser';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  Grid,
  Maximize2,
  Minimize2,
  Moon,
  PenTool,
  Power,
  QrCode,
  Send,
  Timer,
  Unlock,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import { buildClassroomJoinUrl } from '@/features/interactive/shared/teacher-join-qr-dialog';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

import {
  advanceClickerPosition,
  clampBeatIndex,
  getStepBeatCount,
  retreatClickerPosition,
} from './beat-choreography';
import type { ControlStageLabLiveSummary } from './control-stage-lab';
import { buildClassroomStepKonlingContext } from './konling-context';
import { ClassroomMotionRoot } from './motion-primitives';
import { ClassroomStageRenderer } from './stage-layouts';
import { ClassroomHandoutDrawer, ClassroomStageViewport } from './stage-viewport';
import {
  anonymizeTelemetryForProjection,
  createBroadcastChannelName,
  isCardReleased,
  isCardRevealed,
  normalizeTeacherSyncPayload,
  persistTeacherSyncMutation,
  STAGE_CANVAS_HEIGHT,
  STAGE_CANVAS_WIDTH,
  toggleStepReleaseInSync,
  toggleStepRevealInSync,
  type ClassroomBroadcastMessage,
  type ClassroomOverlayMode,
  type ClassroomStageSyncPayload,
  type ClassroomTelemetrySnapshot,
} from './types';

export interface ClassroomTeacherStageProps {
  sessionId: string;
  routeSegment: string;
  manifest: InteractiveRuntimeManifest;
  mediaBaseUrl: string;
  initialSync?: ClassroomStageSyncPayload;
}

interface Stroke {
  points: Array<[number, number]>;
}

/**
 * Classroom 2.0 Teacher Main Projection Stage.
 * Detached from AppShell (`fixed inset-0 h-screen w-screen`), clean 16:9 canvas,
 * clicker & keyboard shortcuts, temporary SVG laser/pen annotations, anonymized
 * telemetry overlay, and live dual-screen sync with Presenter Console.
 */
export function ClassroomTeacherStage({
  sessionId,
  routeSegment,
  manifest,
  mediaBaseUrl,
  initialSync,
}: ClassroomTeacherStageProps) {
  const router = useRouter();
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const hideChromeTimerRef = useRef<number | null>(null);
  const [liveLabSummary, setLiveLabSummary] = useState<ControlStageLabLiveSummary | null>(null);

  const firstStepId = manifest.steps[0]?.id ?? 'step-01';
  const [sync, setSync] = useState<ClassroomStageSyncPayload>(() =>
    initialSync ?? {
      activeStepId: firstStepId,
      activeBeatIndex: 0,
      activeOverlay: 'none',
      countdownEndsAt: null,
      releasedStepIds: [],
      revealedStepIds: [],
      stepRevealProgress: {},
      openBrowse: false,
      updatedAt: 0,
    },
  );
  const syncRef = useRef(sync);
  syncRef.current = sync;
  const commitQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [telemetry, setTelemetry] = useState<ClassroomTelemetrySnapshot | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [handoutOpen, setHandoutOpen] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const [annotateMode, setAnnotateMode] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [drawingStroke, setDrawingStroke] = useState<Stroke | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [endDialogOpen, setEndDialogOpen] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const isDemo = sessionId === 'demo';

  const stepIndex = Math.max(
    0,
    manifest.steps.findIndex((s) => s.id === sync.activeStepId),
  );
  const currentStep = manifest.steps[stepIndex] ?? manifest.steps[0]!;
  const beatIndex = clampBeatIndex(currentStep, sync.activeBeatIndex);
  const totalBeats = getStepBeatCount(currentStep);

  const stepCards = currentStep.interactionSpec.activityCards ?? [];
  const isReleased =
    sync.releasedStepIds.includes(currentStep.id)
    || (stepCards.length > 0 && stepCards.every((c) => isCardReleased(sync, currentStep.id, c.id)));
  const isRevealed =
    sync.revealedStepIds.includes(currentStep.id)
    || (stepCards.length > 0 && stepCards.every((c) => isCardRevealed(sync, currentStep.id, c.id)));
  const safeTelemetry = useMemo(
    () => (telemetry ? anonymizeTelemetryForProjection(telemetry) : null),
    [telemetry],
  );

  // Persist teacher sync to server + mirror to same-machine presenter console via BroadcastChannel
  const commitSync = useCallback(
    (updater: (prev: ClassroomStageSyncPayload) => ClassroomStageSyncPayload, broadcast = true) => {
      const prevAuthoritative = syncRef.current;
      const optimisticNext = {
        ...updater(prevAuthoritative),
        updatedAt: Math.max(Date.now(), prevAuthoritative.updatedAt + 1),
      };
      syncRef.current = optimisticNext;
      setSync(optimisticNext);

      const postBroadcast = (payload: ClassroomStageSyncPayload) => {
        if (broadcast && channelRef.current) {
          channelRef.current.postMessage({
            type: 'sync-state',
            sessionId,
            sender: 'stage',
            sentAt: Date.now(),
            payload,
          } satisfies ClassroomBroadcastMessage);
        }
      };
      postBroadcast(optimisticNext);

      if (sessionId !== 'demo') {
        commitQueueRef.current = commitQueueRef.current.then(() =>
          persistTeacherSyncMutation({
            sessionId,
            lessonId: manifest.lessonId,
            firstStepId,
            prevAuthoritative,
            optimisticNext,
            updater,
            applyResolved: (resolved) => {
              syncRef.current = resolved;
              setSync(resolved);
              postBroadcast(resolved);
            },
          }),
        );
      }
    },
    [firstStepId, manifest.lessonId, sessionId],
  );

  // Clear temporary SVG annotations & live lab summary whenever switching steps
  useEffect(() => {
    setStrokes([]);
    setDrawingStroke(null);
    setLiveLabSummary(null);
  }, [currentStep.id]);

  // Keep global floating Konling (控灵) aware of the active teaching step, beat, and live parameters
  useEffect(() => {
    updatePageContext?.(
      buildClassroomStepKonlingContext({
        manifest,
        step: currentStep,
        beatIndex,
        role: 'teacher',
        isAnswerRevealed: isRevealed,
        liveLabSummary,
      }),
    );
  }, [beatIndex, currentStep, isRevealed, liveLabSummary, manifest, updatePageContext]);

  useEffect(() => {
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext]);

  // Countdown tick
  useEffect(() => {
    if (!sync.countdownEndsAt) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [sync.countdownEndsAt]);

  const activeStepIdRef = useRef(currentStep.id);
  activeStepIdRef.current = currentStep.id;

  // Initial load of session metadata, latest teacher sync, and telemetry (SSE with HTTP fallback)
  useEffect(() => {
    if (sessionId === 'demo') return undefined;
    let closed = false;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const fetchTelemetry = async () => {
      try {
        const res = await fetch(
          `/api/session/${sessionId}/telemetry?scope=projection&stepId=${encodeURIComponent(activeStepIdRef.current)}`,
          { cache: 'no-store' },
        );
        if (res.ok && !closed) {
          const json = (await res.json()) as { telemetry?: ClassroomTelemetrySnapshot };
          if (json.telemetry) {
            setTelemetry(json.telemetry);
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const loadInitial = async () => {
      try {
        const stateRes = await fetch(`/api/session/${sessionId}/state?scope=projection`, { cache: 'no-store' });
        if (stateRes.ok && !closed) {
          const json = (await stateRes.json()) as {
            session?: { joinCode?: string };
            teacherSync?: { data?: unknown };
          };
          if (json.session?.joinCode) setJoinCode(json.session.joinCode);
          if (json.teacherSync?.data) {
            const remote = normalizeTeacherSyncPayload(json.teacherSync.data, firstStepId);
            setSync((prev) => {
              const next = remote.updatedAt > prev.updatedAt ? remote : prev;
              syncRef.current = next;
              return next;
            });
          }
        }
      } catch {
        // Ignore
      }
      await fetchTelemetry();
    };
    void loadInitial();

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(`/api/session/${sessionId}/stream?scope=projection`);
      eventSource.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as { type?: string; data?: ClassroomTelemetrySnapshot };
          if (parsed.type === 'telemetry' && parsed.data && !closed) {
            setTelemetry(parsed.data);
          }
        } catch {
          // Ignore malformed frame
        }
      };
      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        if (!closed && !pollTimer) {
          pollTimer = window.setInterval(() => void fetchTelemetry(), 2500);
        }
      };
    } else {
      pollTimer = window.setInterval(() => void fetchTelemetry(), 2500);
    }

    // Also poll server sync lightly so iPad remote-control console changes reach the stage
    const remoteSyncTimer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}/state?scope=projection`, { cache: 'no-store' });
        if (!res.ok || closed) return;
        const json = (await res.json()) as { teacherSync?: { data?: unknown } };
        if (json.teacherSync?.data) {
          const remote = normalizeTeacherSyncPayload(json.teacherSync.data, firstStepId);
          setSync((prev) => {
            const next = remote.updatedAt > prev.updatedAt ? remote : prev;
            syncRef.current = next;
            return next;
          });
        }
      } catch {
        // Ignore
      }
    }, 2000);

    return () => {
      closed = true;
      eventSource?.close();
      if (pollTimer) window.clearInterval(pollTimer);
      window.clearInterval(remoteSyncTimer);
    };
  }, [firstStepId, sessionId]);

  // Same-machine BroadcastChannel bridge to Presenter Console (<16ms local sync)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel(createBroadcastChannelName(sessionId));
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<ClassroomBroadcastMessage>) => {
      const msg = event.data;
      if (!msg || msg.sessionId !== sessionId || msg.sender === 'stage') return;

      if (msg.type === 'request-state') {
        setSync((curr) => {
          ch.postMessage({
            type: 'sync-state',
            sessionId,
            sender: 'stage',
            sentAt: Date.now(),
            payload: curr,
          } satisfies ClassroomBroadcastMessage);
          return curr;
        });
        return;
      }

      if (msg.type === 'sync-state' && msg.payload) {
        setSync((prev) => {
          const incomingUpdatedAt =
            typeof msg.payload?.updatedAt === 'number' ? msg.payload.updatedAt : prev.updatedAt;
          if (incomingUpdatedAt < prev.updatedAt) return prev;
          const merged = { ...prev, ...msg.payload };
          syncRef.current = merged;
          return merged;
        });
        return;
      }

      if (msg.type === 'set-step-beat' && msg.payload?.stepId) {
        commitSync(
          (prev) => ({
            ...prev,
            activeStepId: msg.payload!.stepId!,
            activeBeatIndex: msg.payload!.beatIndex ?? 0,
          }),
          false,
        );
        return;
      }

      if (msg.type === 'toggle-release') {
        commitSync(
          (prev) => {
            const stepCardIds = (
              manifest.steps.find((s) => s.id === prev.activeStepId)?.interactionSpec.activityCards ?? []
            ).map((c) => c.id);
            return toggleStepReleaseInSync(prev, prev.activeStepId, stepCardIds);
          },
          false,
        );
        return;
      }

      if (msg.type === 'toggle-reveal') {
        commitSync(
          (prev) => {
            const stepCardIds = (
              manifest.steps.find((s) => s.id === prev.activeStepId)?.interactionSpec.activityCards ?? []
            ).map((c) => c.id);
            return toggleStepRevealInSync(prev, prev.activeStepId, stepCardIds);
          },
          false,
        );
        return;
      }

      if (msg.type === 'toggle-open-browse') {
        commitSync((prev) => ({ ...prev, openBrowse: !prev.openBrowse }), false);
        return;
      }

      if (msg.type === 'set-overlay' && msg.payload?.overlay) {
        commitSync((prev) => ({ ...prev, activeOverlay: msg.payload!.overlay! }), false);
        return;
      }

      if (msg.type === 'start-countdown') {
        const dur = msg.payload?.durationSec ?? 60;
        commitSync(
          (prev) => ({
            ...prev,
            countdownEndsAt: dur > 0 ? Date.now() + dur * 1000 : null,
          }),
          false,
        );
        return;
      }

      if (msg.type === 'clear-annotations') {
        setStrokes([]);
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [commitSync, manifest.steps, sessionId]);

  // Generate QR code when overlay is opened (works in both live and demo modes)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = isDemo
      ? `${window.location.origin}/interactive-learning/courses/${routeSegment}/student/demo`
      : joinCode
        ? buildClassroomJoinUrl(joinCode, window.location.origin)
        : '';
    if (!url) {
      setQrDataUrl(null);
      return;
    }
    void QRCode.toDataURL(url, { width: 960, margin: 2 }).then(setQrDataUrl).catch(() => setQrDataUrl(null));
  }, [isDemo, joinCode, routeSegment]);

  const handleNext = useCallback(() => {
    const next = advanceClickerPosition(manifest, stepIndex, beatIndex);
    if (!next) return;
    commitSync((prev) => ({
      ...prev,
      activeStepId: next.stepId,
      activeBeatIndex: next.beatIndex,
    }));
  }, [beatIndex, commitSync, manifest, stepIndex]);

  const handlePrev = useCallback(() => {
    const prevPos = retreatClickerPosition(manifest, stepIndex, beatIndex);
    if (!prevPos) return;
    commitSync((prev) => ({
      ...prev,
      activeStepId: prevPos.stepId,
      activeBeatIndex: prevPos.beatIndex,
    }));
  }, [beatIndex, commitSync, manifest, stepIndex]);

  const toggleRelease = useCallback(() => {
    const stepCardIds = (currentStep.interactionSpec.activityCards ?? []).map((c) => c.id);
    commitSync((prev) => toggleStepReleaseInSync(prev, currentStep.id, stepCardIds));
  }, [commitSync, currentStep.id, currentStep.interactionSpec.activityCards]);

  const toggleReveal = useCallback(() => {
    const stepCardIds = (currentStep.interactionSpec.activityCards ?? []).map((c) => c.id);
    commitSync((prev) => toggleStepRevealInSync(prev, currentStep.id, stepCardIds));
  }, [commitSync, currentStep.id, currentStep.interactionSpec.activityCards]);

  const toggleOverlay = useCallback(
    (target: ClassroomOverlayMode) => {
      commitSync((prev) => ({
        ...prev,
        activeOverlay: prev.activeOverlay === target ? 'none' : target,
      }));
    },
    [commitSync],
  );

  const toggleCountdown = useCallback(() => {
    commitSync((prev) => ({
      ...prev,
      countdownEndsAt: prev.countdownEndsAt && prev.countdownEndsAt > Date.now()
        ? null
        : Date.now() + 60_000,
    }));
  }, [commitSync]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        // Fullscreen documentElement so global floating Konling dock & sidebar stay visible in Top Layer
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore browser gesture constraint
    }
  }, []);

  const handleOpenConsole = useCallback(() => {
    const url = `/interactive-learning/courses/${routeSegment}/teacher/${sessionId}/console`;
    window.open(url, `classroom-console-${sessionId}`, 'width=1360,height=860,noopener');
  }, [routeSegment, sessionId]);

  const handleBackToCourse = useCallback(async () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    }
    router.push(`/interactive-learning/courses/${routeSegment}`);
  }, [routeSegment, router]);

  const handleEndSession = useCallback(async () => {
    if (finishing) return;
    setEndError(null);
    if (isDemo) {
      await handleBackToCourse();
      return;
    }
    setFinishing(true);
    try {
      const res = await fetch(`/api/session/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'FINISHED' }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        setEndError(errBody?.error || '结束课程失败，请检查网络或权限后重试。');
        return;
      }
      await handleBackToCourse();
    } catch {
      setEndError('结束课程请求异常，请重试。');
    } finally {
      setFinishing(false);
    }
  }, [finishing, handleBackToCourse, isDemo, sessionId]);

  // Keyboard & Clicker shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        toggleRelease();
      } else if (event.key === 'a' || event.key === 'A') {
        event.preventDefault();
        toggleReveal();
      } else if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        toggleOverlay('stats');
      } else if (event.key === 'q' || event.key === 'Q') {
        event.preventDefault();
        toggleOverlay('qr');
      } else if (event.key === 'b' || event.key === 'B') {
        event.preventDefault();
        toggleOverlay('blackout');
      } else if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        toggleCountdown();
      } else if (event.key === 'g' || event.key === 'G') {
        event.preventDefault();
        setGridOpen((v) => !v);
      } else if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        setHandoutOpen((v) => !v);
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === 'Escape') {
        setGridOpen(false);
        setHandoutOpen(false);
        setEndDialogOpen(false);
        if (sync.activeOverlay !== 'none') toggleOverlay('none');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, sync.activeOverlay, toggleCountdown, toggleFullscreen, toggleOverlay, toggleRelease, toggleReveal]);

  // Auto-fade floating teacher chrome after 3s of mouse inactivity
  const wakeChrome = useCallback(() => {
    setChromeVisible(true);
    if (hideChromeTimerRef.current) window.clearTimeout(hideChromeTimerRef.current);
    hideChromeTimerRef.current = window.setTimeout(() => setChromeVisible(false), 3200);
  }, []);

  useEffect(() => {
    wakeChrome();
    return () => {
      if (hideChromeTimerRef.current) window.clearTimeout(hideChromeTimerRef.current);
    };
  }, [wakeChrome]);

  const countdownSec = sync.countdownEndsAt
    ? Math.max(0, Math.ceil((sync.countdownEndsAt - nowMs) / 1000))
    : null;

  // Ephemeral SVG freehand annotation layer over the 1600x900 canvas
  const annotationOverlay = (
    <svg
      viewBox={`0 0 ${STAGE_CANVAS_WIDTH} ${STAGE_CANVAS_HEIGHT}`}
      className={`absolute inset-0 z-20 h-full w-full ${annotateMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
      onPointerDown={(e) => {
        if (!annotateMode) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * STAGE_CANVAS_WIDTH;
        const y = ((e.clientY - rect.top) / rect.height) * STAGE_CANVAS_HEIGHT;
        setDrawingStroke({ points: [[x, y]] });
      }}
      onPointerMove={(e) => {
        if (!annotateMode || !drawingStroke) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * STAGE_CANVAS_WIDTH;
        const y = ((e.clientY - rect.top) / rect.height) * STAGE_CANVAS_HEIGHT;
        setDrawingStroke((prev) => (prev ? { points: [...prev.points, [x, y]] } : null));
      }}
      onPointerUp={() => {
        if (drawingStroke && drawingStroke.points.length > 1) {
          setStrokes((prev) => [...prev, drawingStroke]);
        }
        setDrawingStroke(null);
      }}
    >
      {[...strokes, ...(drawingStroke ? [drawingStroke] : [])].map((stroke, idx) => (
        <polyline
          key={idx}
          fill="none"
          stroke="var(--stage-unstable)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={stroke.points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
        />
      ))}
    </svg>
  );

  return (
    <ClassroomMotionRoot>
      <div
        ref={rootRef}
        data-classroom-stage=""
        data-testid="classroom-teacher-stage"
        onMouseMove={wakeChrome}
        className="fixed inset-0 z-40 flex h-screen w-screen flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--stage-letterbox)' }}
      >
        {/* Minimal Slim Teacher Header (Back on Top-Left, QR & End Course on Top-Right) */}
        <header
          className={`no-print flex h-11 shrink-0 items-center justify-between border-b px-4 transition-opacity duration-200 ${
            isFullscreen
              ? `fixed inset-x-4 top-2.5 z-40 rounded-2xl border shadow-xl backdrop-blur-md ${
                  chromeVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none hover:opacity-100'
                }`
              : ''
          }`}
          style={{
            backgroundColor: isFullscreen
              ? 'color-mix(in srgb, var(--stage-surface) 92%, transparent)'
              : 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
            color: 'var(--stage-ink)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => void handleBackToCourse()}
              data-testid="teacher-back-btn"
              aria-label="返回课程首页"
              title="返回课程首页"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold sm:text-sm"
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
              className="shrink-0 rounded-full px-3 py-0.5 text-xs font-bold sm:text-sm"
              style={{
                backgroundColor: isDemo ? 'var(--stage-amber-soft)' : 'var(--stage-accent-soft)',
                color: isDemo ? 'var(--stage-amber)' : 'var(--stage-accent)',
              }}
            >
              {isDemo ? '教师演示' : '教师主屏'}
            </span>
            <span className="truncate text-sm font-bold sm:text-[15px]">{manifest.courseTitle}</span>
            <span className="hidden font-mono text-sm sm:inline" style={{ color: 'var(--stage-ink-muted)' }}>
              {stepIndex + 1} / {manifest.steps.length}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => toggleOverlay('qr')}
              data-testid="teacher-top-qr-btn"
              aria-label="唤出加入课堂二维码"
              title={
                !isDemo && joinCode
                  ? `随时唤出课堂加入二维码 (Q) · 口令 ${joinCode}`
                  : '随时唤出课堂加入二维码 (Q)'
              }
              className="inline-flex shrink-0 items-center justify-center rounded-lg border p-1.5"
              style={{
                borderColor: 'var(--stage-accent-border)',
                backgroundColor: sync.activeOverlay === 'qr' ? 'var(--stage-accent)' : 'var(--stage-accent-soft)',
                color: sync.activeOverlay === 'qr' ? '#fff' : 'var(--stage-accent)',
              }}
            >
              <QrCode className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEndError(null);
                setEndDialogOpen(true);
              }}
              data-testid="teacher-top-end-btn"
              aria-label="结束课程"
              title={isDemo ? '结束演示预览并返回课程页' : '结束本堂课（学生自动转入课后复盘态）'}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border p-1.5"
              style={{
                borderColor: 'var(--stage-unstable)',
                backgroundColor: 'var(--stage-unstable-soft)',
                color: 'var(--stage-unstable)',
              }}
            >
              <Power className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Pure 16:9 Stage Canvas */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <ClassroomStageViewport
            fullscreenTargetRef={rootRef}
            onFullscreenChange={setIsFullscreen}
            edgeToEdge
            canvasOverlay={annotationOverlay}
          >
            <ClassroomStageRenderer
              manifest={manifest}
              step={currentStep}
              stepIndex={stepIndex}
              totalSteps={manifest.steps.length}
              beatIndex={beatIndex}
              role="teacher"
              mediaBaseUrl={mediaBaseUrl}
              isActivityReleased={isReleased}
              isAnswerRevealed={isRevealed}
              telemetry={safeTelemetry}
              activityState={{
                selectedValues: {},
                submitted: false,
                releasedCardIds: sync.releasedCardIds,
                revealedCardIds: sync.revealedCardIds,
              }}
              onOpenHandout={() => setHandoutOpen(true)}
              onLiveLabStateChange={setLiveLabSummary}
            />
          </ClassroomStageViewport>

          {/* Floating Countdown Pill */}
          {countdownSec !== null && countdownSec > 0 && (
            <div
              data-testid="teacher-countdown-pill"
              className={`absolute right-8 ${isFullscreen ? 'top-16' : 'top-4'} z-30 flex items-center gap-2 rounded-2xl border px-5 py-2.5 font-mono text-2xl font-black shadow-xl`}
              style={{
                backgroundColor: countdownSec <= 10 ? 'var(--stage-unstable)' : 'var(--stage-surface)',
                borderColor: 'var(--stage-border-strong)',
                color: countdownSec <= 10 ? '#fff' : 'var(--stage-amber)',
              }}
            >
              <Clock className="h-6 w-6" />
              {String(Math.floor(countdownSec / 60)).padStart(2, '0')}:
              {String(countdownSec % 60).padStart(2, '0')}
            </div>
          )}

          {/* Anonymized Live Telemetry Projection Overlay (Shortcut: P) */}
          {sync.activeOverlay === 'stats' && (
            <div
              data-testid="teacher-stats-overlay"
              className="absolute inset-0 z-30 flex items-center justify-center p-10"
              style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(8px)' }}
            >
              <div
                className="classroom-stage-surface flex max-h-[86vh] w-full max-w-4xl flex-col gap-5 overflow-y-auto rounded-3xl p-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
                      全班实时匿名统计（保护学生隐私 · 不显示实名 · 不展示不足 5 人局部样本）
                    </span>
                    <h2 className="mt-1 text-2xl font-bold">{currentStep.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleOverlay('none')}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{ borderColor: 'var(--stage-border)' }}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                    <div className="text-xs font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>本幕已提交</div>
                    <div className="mt-1 font-mono text-4xl font-black" style={{ color: 'var(--stage-accent)' }}>
                      {safeTelemetry?.submittedCountForStep ?? 0} / {safeTelemetry?.totalJoined ?? 0}
                    </div>
                  </div>
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--stage-stable-soft)' }}>
                    <div className="text-xs font-semibold" style={{ color: 'var(--stage-stable)' }}>近 1 分钟听懂</div>
                    <div className="mt-1 font-mono text-4xl font-black" style={{ color: 'var(--stage-stable)' }}>
                      {safeTelemetry?.pulse.sampleSuppressed ? '<5' : safeTelemetry?.pulse.understoodCount ?? 0}
                    </div>
                  </div>
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--stage-amber-soft)' }}>
                    <div className="text-xs font-semibold" style={{ color: 'var(--stage-amber)' }}>近 1 分钟有疑问</div>
                    <div className="mt-1 font-mono text-4xl font-black" style={{ color: 'var(--stage-amber)' }}>
                      {safeTelemetry?.pulse.sampleSuppressed ? '<5' : safeTelemetry?.pulse.confusedCount ?? 0}
                    </div>
                  </div>
                </div>

                {safeTelemetry?.shipCruiseSummary ? (
                  safeTelemetry.shipCruiseSummary.suppressed ? (
                    <p className="rounded-2xl border border-dashed px-5 py-4 text-center text-base font-semibold" style={{ borderColor: 'var(--stage-amber-border)', color: 'var(--stage-amber)' }}>
                      实验方案有效提交样本不足 5 人，暂不展示班级分布
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-5">
                      <div className="space-y-2.5">
                        <div className="text-sm font-bold" style={{ color: 'var(--stage-ink-muted)' }}>控制模式选择分布</div>
                        {safeTelemetry.shipCruiseSummary.controlModeBuckets.map((bucket) => (
                          <div key={bucket.value} className="space-y-1">
                            <div className="flex justify-between text-sm font-bold">
                              <span>{bucket.label}</span>
                              <span className="font-mono">{bucket.count} 人 ({bucket.percentage}%)</span>
                            </div>
                            <div className="h-3.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--stage-surface-muted)' }}>
                              <div className="h-full rounded-full" style={{ width: `${bucket.percentage}%`, backgroundColor: 'var(--stage-accent)' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2.5">
                        <div className="text-sm font-bold" style={{ color: 'var(--stage-ink-muted)' }}>
                          反馈增益区间（不含无反馈模式）与目标达成率
                        </div>
                        {safeTelemetry.shipCruiseSummary.gainBandSuppressed ? (
                          <p
                            data-testid="ship-cruise-gain-band-suppressed"
                            className="rounded-xl p-3 text-sm font-semibold"
                            style={{ backgroundColor: 'var(--stage-surface-elevated)', color: 'var(--stage-ink-muted)' }}
                          >
                            含反馈模式的有效提交样本不足 5 人，暂不展示增益区间分布
                          </p>
                        ) : (
                          safeTelemetry.shipCruiseSummary.gainBandBuckets.map((bucket) => (
                            <div key={bucket.value} className="space-y-1">
                              <div className="flex justify-between text-sm font-bold">
                                <span>{bucket.label}</span>
                                <span className="font-mono">{bucket.count} 人 ({bucket.percentage}%)</span>
                              </div>
                              <div className="h-3.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--stage-surface-muted)' }}>
                                <div className="h-full rounded-full" style={{ width: `${bucket.percentage}%`, backgroundColor: 'var(--stage-amber)' }} />
                              </div>
                            </div>
                          ))
                        )}
                        <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-bold">
                          <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                            抗逆风达标 {safeTelemetry.shipCruiseSummary.windSatisfiedRate}%
                          </div>
                          <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                            噪声约束达标 {safeTelemetry.shipCruiseSummary.noiseSatisfiedRate}%
                          </div>
                          <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                            识别单K冲突 {safeTelemetry.shipCruiseSummary.conflictRecognizedRate}%
                          </div>
                          <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--stage-stable-soft)', color: 'var(--stage-stable)' }}>
                            有效工程改进 {safeTelemetry.shipCruiseSummary.validFixRate}%
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                ) : safeTelemetry?.optionBucketsByCard && Object.keys(safeTelemetry.optionBucketsByCard).length > 0 ? (
                  <div className="space-y-5">
                    {Object.values(safeTelemetry.optionBucketsByCard).map((cardSummary, cIdx) => (
                      <div key={cardSummary.cardId} className="space-y-2.5">
                        <div className="text-sm font-bold" style={{ color: 'var(--stage-ink-muted)' }}>
                          {cardSummary.cardTitle ?? `题 ${cIdx + 1}`}
                        </div>
                        {cardSummary.suppressed ? (
                          <div className="rounded-xl border border-dashed px-4 py-2.5 text-sm font-semibold" style={{ borderColor: 'var(--stage-amber-border)', color: 'var(--stage-amber)' }}>
                            本题样本不足 5 人，暂不展示分布
                          </div>
                        ) : (
                          cardSummary.buckets.map((bucket) => (
                            <div key={bucket.value} className="space-y-1">
                              <div className="flex justify-between text-base font-bold">
                                <span>{bucket.label}</span>
                                <span className="font-mono">{bucket.count} 人 ({bucket.percentage}%)</span>
                              </div>
                              <div className="h-4 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--stage-surface-muted)' }}>
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${bucket.percentage}%`, backgroundColor: 'var(--stage-accent)' }}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                ) : safeTelemetry?.optionBucketsSuppressed ? (
                  <p className="rounded-2xl border border-dashed px-5 py-4 text-center text-base font-semibold" style={{ borderColor: 'var(--stage-amber-border)', color: 'var(--stage-amber)' }}>
                    样本不足 5 人，暂不展示选项分布
                  </p>
                ) : safeTelemetry && safeTelemetry.optionBuckets.length > 0 ? (
                  <div className="space-y-3">
                    {safeTelemetry.optionBuckets.map((bucket) => (
                      <div key={bucket.value} className="space-y-1">
                        <div className="flex justify-between text-base font-bold">
                          <span>选项 {bucket.label}</span>
                          <span className="font-mono">{bucket.count} 人 ({bucket.percentage}%)</span>
                        </div>
                        <div className="h-5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--stage-surface-muted)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${bucket.percentage}%`,
                              backgroundColor: 'var(--stage-accent)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-base" style={{ color: 'var(--stage-ink-muted)' }}>
                    当前幕暂无选择题分布，实验参数与课堂进展请见主舞台与教师控制台。
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Join QR Overlay (Shortcut: Q) */}
          {sync.activeOverlay === 'qr' && (
            <div
              data-testid="teacher-qr-overlay"
              className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
              style={{ backgroundColor: 'rgba(2, 6, 23, 0.86)', backdropFilter: 'blur(8px)' }}
              onClick={() => toggleOverlay('none')}
            >
              <div
                className="classroom-stage-surface flex max-h-[94vh] max-w-[94vw] flex-col items-center gap-6 rounded-3xl p-6 text-center shadow-2xl sm:p-8 lg:flex-row lg:gap-10 lg:text-left"
                onClick={(e) => e.stopPropagation()}
              >
                {qrDataUrl && (
                  <div className="shrink-0 rounded-3xl bg-white p-4 shadow-xl sm:p-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="课堂二维码"
                      className="h-[min(56vh,80vw)] w-[min(56vh,80vw)] object-contain lg:h-[min(72vh,56vw,720px)] lg:w-[min(72vh,56vw,720px)]"
                    />
                  </div>
                )}
                <div className="flex max-w-sm flex-col items-center gap-5 lg:items-start">
                  <div className="text-base font-bold tracking-widest uppercase sm:text-lg" style={{ color: 'var(--stage-accent)' }}>
                    {isDemo ? '演示模式 · 扫码体验学生端' : '扫码或输入口令加入 / 重连本堂课'}
                  </div>
                  {!isDemo ? (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--stage-ink-muted)' }}>
                        6 位课堂加入口令
                      </div>
                      <div className="font-mono text-6xl font-black tracking-[0.22em] whitespace-nowrap xl:text-7xl" style={{ color: 'var(--stage-accent)' }}>
                        {joinCode || '------'}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed sm:text-base" style={{ color: 'var(--stage-ink-muted)' }}>
                      当前处于演示模式；正式从课程首页启动实时课堂后，此处将显示专属 6 位加入口令便于学生掉线后扫码重连。
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleOverlay('none')}
                    className="rounded-xl border px-6 py-2.5 text-sm font-bold sm:text-base"
                    style={{ borderColor: 'var(--stage-border)' }}
                  >
                    关闭浮层 (Esc)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Blackout Screen (Shortcut: B) */}
          {sync.activeOverlay === 'blackout' && (
            <button
              type="button"
              data-testid="teacher-blackout-overlay"
              onClick={() => toggleOverlay('none')}
              className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black text-slate-500"
            >
              <Moon className="mb-3 h-10 w-10 opacity-40" />
              <span className="text-sm">已黑屏聚焦讲解 · 按 B 或点击任意处恢复投影</span>
            </button>
          )}
        </div>

        {/* Auto-fading Bottom Slim Control Dock */}
        <footer
          className={`no-print pointer-events-auto fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border px-3 py-2 shadow-2xl transition-opacity duration-300 ${
            chromeVisible ? 'opacity-100' : 'opacity-0 hover:opacity-100'
          }`}
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-border-strong)',
          }}
        >
          <button
            type="button"
            onClick={handlePrev}
            aria-label="上一拍"
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ borderColor: 'var(--stage-border)' }}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setGridOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-bold"
            style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
            title="幕次网格 (G)"
          >
            <Grid className="h-3.5 w-3.5" />
            {stepIndex + 1}/{manifest.steps.length} · 拍 {beatIndex + 1}/{totalBeats}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="下一拍"
            data-testid="teacher-next-beat-btn"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: 'var(--stage-accent)' }}
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="mx-1 h-5 w-px" style={{ backgroundColor: 'var(--stage-border)' }} />

          <button
            type="button"
            onClick={toggleRelease}
            data-testid="teacher-toggle-release-btn"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: isReleased ? 'var(--stage-stable)' : 'var(--stage-surface-elevated)',
              color: isReleased ? '#fff' : 'var(--stage-ink)',
            }}
            title="发布/关闭学生作答 (R)"
          >
            <Send className="h-3.5 w-3.5" />
            {isReleased ? '作答已放行' : '发题 (R)'}
          </button>

          <button
            type="button"
            onClick={toggleReveal}
            data-testid="teacher-toggle-reveal-btn"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: isRevealed ? 'var(--stage-amber)' : 'var(--stage-surface-elevated)',
              color: isRevealed ? '#fff' : 'var(--stage-ink)',
            }}
            title="揭晓/隐藏参考答案 (A)"
          >
            {isRevealed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {isRevealed ? '答案已揭晓' : '揭晓 (A)'}
          </button>

          <button
            type="button"
            onClick={() => toggleOverlay('stats')}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: sync.activeOverlay === 'stats' ? 'var(--stage-accent-soft)' : 'transparent',
              color: sync.activeOverlay === 'stats' ? 'var(--stage-accent)' : 'var(--stage-ink)',
            }}
            title="匿名实时统计投屏 (P)"
          >
            <BarChart3 className="h-4 w-4" />
            统计
          </button>

          <button
            type="button"
            onClick={toggleCountdown}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            title="60秒倒计时 (T)"
          >
            <Timer className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAnnotateMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: annotateMode ? 'var(--stage-unstable-soft)' : 'transparent',
              color: annotateMode ? 'var(--stage-unstable)' : 'var(--stage-ink)',
            }}
            title="临时画笔批注"
          >
            <PenTool className="h-4 w-4" />
          </button>

          {strokes.length > 0 && (
            <button
              type="button"
              onClick={() => setStrokes([])}
              className="rounded-xl p-1.5"
              title="清除画笔"
            >
              <Eraser className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleOverlay('qr')}
            className="rounded-xl p-1.5"
            title="加入口令二维码 (Q)"
          >
            <QrCode className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => commitSync((prev) => ({ ...prev, openBrowse: !prev.openBrowse }))}
            className="rounded-xl p-1.5"
            style={{ color: sync.openBrowse ? 'var(--stage-stable)' : 'var(--stage-ink-muted)' }}
            title={sync.openBrowse ? '已开启学生自由翻阅' : '开启学生自由翻阅'}
          >
            <Unlock className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setHandoutOpen(true)}
            className="rounded-xl p-1.5"
            title="深读讲义 (H)"
          >
            <BookOpen className="h-4 w-4" />
          </button>

          <div className="mx-1 h-5 w-px" style={{ backgroundColor: 'var(--stage-border)' }} />

          <button
            type="button"
            onClick={handleOpenConsole}
            data-testid="teacher-stage-open-console-btn"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
            style={{
              borderColor: 'var(--stage-accent-border)',
              color: 'var(--stage-accent)',
            }}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            副屏控制台
          </button>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="全屏切换"
            className="rounded-xl p-1.5"
            title="全屏 (F)"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            disabled={finishing}
            onClick={() => {
              setEndError(null);
              setEndDialogOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--stage-unstable-soft)',
              color: 'var(--stage-unstable)',
            }}
            title={isDemo ? '结束演示并返回课程页' : '结束本堂课（学生自动转入课后复盘态）'}
          >
            <Power className="h-3.5 w-3.5" />
            结课
          </button>
        </footer>

        {/* Step Grid Drawer (Shortcut: G) */}
        {gridOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-10"
            style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(6px)' }}
            onClick={() => setGridOpen(false)}
          >
            <div
              className="classroom-stage-surface flex max-h-[85vh] w-full max-w-5xl flex-col gap-5 overflow-hidden rounded-3xl p-7"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">{manifest.courseTitle} · 全课幕次导航</h2>
                <button type="button" onClick={() => setGridOpen(false)} className="rounded-lg p-1.5">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-4 overflow-y-auto pr-1">
                {manifest.steps.map((s, idx) => {
                  const active = idx === stepIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        commitSync((prev) => ({ ...prev, activeStepId: s.id, activeBeatIndex: 0 }));
                        setGridOpen(false);
                      }}
                      className="flex flex-col gap-1.5 rounded-2xl border p-4 text-left transition-all"
                      style={{
                        backgroundColor: active ? 'var(--stage-accent-soft)' : 'var(--stage-bg)',
                        borderColor: active ? 'var(--stage-accent)' : 'var(--stage-border)',
                      }}
                    >
                      <span className="font-mono text-xs font-bold" style={{ color: 'var(--stage-accent)' }}>
                        第 {String(idx + 1).padStart(2, '0')} 幕 · {getStepBeatCount(s)} 拍
                      </span>
                      <span className="line-clamp-2 text-sm font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                        {s.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <ClassroomHandoutDrawer
          open={handoutOpen}
          onClose={() => setHandoutOpen(false)}
          stepTitle={currentStep.title}
          handout={currentStep.handoutDrawer}
        />

        {/* End Course Confirmation Modal */}
        {endDialogOpen && (
          <div
            data-testid="teacher-end-confirm-dialog"
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(6px)' }}
            onClick={() => setEndDialogOpen(false)}
          >
            <div
              className="classroom-stage-surface flex w-full max-w-md flex-col gap-4 rounded-3xl p-7 shadow-2xl"
              style={{ color: 'var(--stage-ink)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                  {isDemo ? '结束演示预览？' : '结束本堂互动课程？'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEndDialogOpen(false)}
                  aria-label="取消结束课程"
                  className="rounded-lg p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                {isDemo
                  ? `当前演播处于第 ${stepIndex + 1} / ${manifest.steps.length} 幕。确认结束将退出演示并返回《${manifest.courseTitle}》课程首页。`
                  : `当前处于第 ${stepIndex + 1} / ${manifest.steps.length} 幕。点击确认结课后，所有在线学生端将自动切换为只读课后复盘模式，并保留全部作答记录与参考解析。`}
              </p>
              {endError && (
                <div
                  role="alert"
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}
                >
                  {endError}
                </div>
              )}
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEndDialogOpen(false)}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  继续授课
                </button>
                <button
                  type="button"
                  disabled={finishing}
                  onClick={() => void handleEndSession()}
                  data-testid="teacher-confirm-end-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-45"
                  style={{ backgroundColor: 'var(--stage-unstable)' }}
                >
                  <Power className="h-4 w-4" />
                  {finishing ? '正在结课…' : '确认结束课程'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ClassroomMotionRoot>
  );
}
