'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as QRCode from 'qrcode/lib/browser';
import {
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
  normalizeTeacherSyncPayload,
  STAGE_CANVAS_HEIGHT,
  STAGE_CANVAS_WIDTH,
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
      updatedAt: Date.now(),
    },
  );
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
  const [finishing, setFinishing] = useState(false);
  const [pickedBanner, setPickedBanner] = useState<string | null>(null);

  const stepIndex = Math.max(
    0,
    manifest.steps.findIndex((s) => s.id === sync.activeStepId),
  );
  const currentStep = manifest.steps[stepIndex] ?? manifest.steps[0]!;
  const beatIndex = clampBeatIndex(currentStep, sync.activeBeatIndex);
  const totalBeats = getStepBeatCount(currentStep);

  const isReleased = sync.releasedStepIds.includes(currentStep.id);
  const isRevealed = sync.revealedStepIds.includes(currentStep.id);
  const safeTelemetry = useMemo(
    () => (telemetry ? anonymizeTelemetryForProjection(telemetry) : null),
    [telemetry],
  );

  // Persist teacher sync to server + mirror to same-machine presenter console via BroadcastChannel
  const commitSync = useCallback(
    (updater: (prev: ClassroomStageSyncPayload) => ClassroomStageSyncPayload, broadcast = true) => {
      setSync((prev) => {
        const next = { ...updater(prev), updatedAt: Date.now() };
        if (broadcast && channelRef.current) {
          const msg: ClassroomBroadcastMessage = {
            type: 'sync-state',
            sessionId,
            sender: 'stage',
            sentAt: Date.now(),
            payload: next,
          };
          channelRef.current.postMessage(msg);
        }
        if (sessionId !== 'demo') {
          void fetch(`/api/session/${sessionId}/state`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemId: 'teacher:course-sync',
              stateKey: 'teacher-sync',
              lessonKey: manifest.lessonId,
              data: next,
            }),
          }).catch(() => undefined);
        }
        return next;
      });
    },
    [manifest.lessonId, sessionId],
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

  // Initial load of session metadata, latest teacher sync, and telemetry (SSE with HTTP fallback)
  useEffect(() => {
    if (sessionId === 'demo') return undefined;
    let closed = false;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const fetchTelemetry = async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}/telemetry`, { cache: 'no-store' });
        if (res.ok && !closed) {
          const json = (await res.json()) as { telemetry?: ClassroomTelemetrySnapshot };
          if (json.telemetry) {
            setTelemetry(json.telemetry);
            if (json.telemetry.joinCode) setJoinCode(json.telemetry.joinCode);
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const loadInitial = async () => {
      try {
        const stateRes = await fetch(`/api/session/${sessionId}/state?scope=teacher-view`, { cache: 'no-store' });
        if (stateRes.ok && !closed) {
          const json = (await stateRes.json()) as {
            session?: { joinCode?: string };
            teacherSync?: { data?: unknown };
          };
          if (json.session?.joinCode) setJoinCode(json.session.joinCode);
          if (json.teacherSync?.data) {
            setSync(normalizeTeacherSyncPayload(json.teacherSync.data, firstStepId));
          }
        }
      } catch {
        // Ignore
      }
      await fetchTelemetry();
    };
    void loadInitial();

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(`/api/session/${sessionId}/stream?scope=teacher`);
      eventSource.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as { type?: string; data?: ClassroomTelemetrySnapshot };
          if (parsed.type === 'telemetry' && parsed.data && !closed) {
            setTelemetry(parsed.data);
            if (parsed.data.joinCode) setJoinCode(parsed.data.joinCode);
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
        const res = await fetch(`/api/session/${sessionId}/state?scope=self`, { cache: 'no-store' });
        if (!res.ok || closed) return;
        const json = (await res.json()) as { teacherSync?: { data?: unknown } };
        if (json.teacherSync?.data) {
          const remote = normalizeTeacherSyncPayload(json.teacherSync.data, firstStepId);
          setSync((prev) => (remote.updatedAt > prev.updatedAt ? remote : prev));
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
        setSync((prev) => ({ ...prev, ...msg.payload }));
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
            const exists = prev.releasedStepIds.includes(prev.activeStepId);
            return {
              ...prev,
              releasedStepIds: exists
                ? prev.releasedStepIds.filter((id) => id !== prev.activeStepId)
                : [...prev.releasedStepIds, prev.activeStepId],
            };
          },
          false,
        );
        return;
      }

      if (msg.type === 'toggle-reveal') {
        commitSync(
          (prev) => {
            const exists = prev.revealedStepIds.includes(prev.activeStepId);
            return {
              ...prev,
              revealedStepIds: exists
                ? prev.revealedStepIds.filter((id) => id !== prev.activeStepId)
                : [...prev.revealedStepIds, prev.activeStepId],
            };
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

      if (msg.type === 'trigger-picker' && msg.payload?.pickedStudentName) {
        setPickedBanner(msg.payload.pickedStudentName);
        window.setTimeout(() => setPickedBanner(null), 6000);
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
  }, [commitSync, sessionId]);

  // Generate QR code when overlay is opened
  useEffect(() => {
    if (!joinCode || typeof window === 'undefined') return;
    const url = buildClassroomJoinUrl(joinCode, window.location.origin);
    void QRCode.toDataURL(url, { width: 320, margin: 2 }).then(setQrDataUrl).catch(() => undefined);
  }, [joinCode]);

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
    commitSync((prev) => {
      const exists = prev.releasedStepIds.includes(currentStep.id);
      return {
        ...prev,
        releasedStepIds: exists
          ? prev.releasedStepIds.filter((id) => id !== currentStep.id)
          : [...prev.releasedStepIds, currentStep.id],
      };
    });
  }, [commitSync, currentStep.id]);

  const toggleReveal = useCallback(() => {
    commitSync((prev) => {
      const exists = prev.revealedStepIds.includes(currentStep.id);
      return {
        ...prev,
        revealedStepIds: exists
          ? prev.revealedStepIds.filter((id) => id !== currentStep.id)
          : [...prev.revealedStepIds, currentStep.id],
      };
    });
  }, [commitSync, currentStep.id]);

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

  const handleEndSession = useCallback(async () => {
    if (sessionId === 'demo' || finishing) return;
    setFinishing(true);
    try {
      await fetch(`/api/session/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'FINISHED' }),
      });
      router.push(`/interactive-learning/courses/${routeSegment}`);
    } finally {
      setFinishing(false);
    }
  }, [finishing, routeSegment, router, sessionId]);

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
              onOpenHandout={() => setHandoutOpen(true)}
              onLiveLabStateChange={setLiveLabSummary}
            />
          </ClassroomStageViewport>

          {/* Floating Countdown Pill */}
          {countdownSec !== null && countdownSec > 0 && (
            <div
              data-testid="teacher-countdown-pill"
              className="absolute right-8 top-6 z-30 flex items-center gap-2 rounded-2xl border px-5 py-2.5 font-mono text-2xl font-black shadow-xl"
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

          {/* Random Picker Spotlight Toast */}
          {pickedBanner && (
            <div
              className="absolute left-1/2 top-8 z-30 -translate-x-1/2 rounded-2xl border px-8 py-4 text-2xl font-black shadow-2xl"
              style={{
                backgroundColor: 'var(--stage-accent)',
                borderColor: '#fff',
                color: '#fff',
              }}
            >
              随机邀请作答：{pickedBanner}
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
                className="classroom-stage-surface flex w-full max-w-4xl flex-col gap-6 rounded-3xl p-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
                      全班实时匿名统计（保护学生隐私 · 不显示实名）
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
                      {safeTelemetry?.pulse.understoodCount ?? 0}
                    </div>
                  </div>
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--stage-amber-soft)' }}>
                    <div className="text-xs font-semibold" style={{ color: 'var(--stage-amber)' }}>近 1 分钟有疑问</div>
                    <div className="mt-1 font-mono text-4xl font-black" style={{ color: 'var(--stage-amber)' }}>
                      {safeTelemetry?.pulse.confusedCount ?? 0}
                    </div>
                  </div>
                </div>

                {safeTelemetry && safeTelemetry.optionBuckets.length > 0 ? (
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
                    当前幕暂无选择题分布，实验参数散点与热区已直接叠加在主舞台画布中。
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Join QR Overlay (Shortcut: Q) */}
          {sync.activeOverlay === 'qr' && (
            <div
              data-testid="teacher-qr-overlay"
              className="absolute inset-0 z-30 flex items-center justify-center p-10"
              style={{ backgroundColor: 'rgba(2, 6, 23, 0.78)', backdropFilter: 'blur(8px)' }}
              onClick={() => toggleOverlay('none')}
            >
              <div
                className="classroom-stage-surface flex flex-col items-center gap-5 rounded-3xl p-10 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-sm font-bold tracking-widest uppercase" style={{ color: 'var(--stage-accent)' }}>
                  扫码或输入口令加入本堂课
                </div>
                {qrDataUrl && (
                  <div className="rounded-2xl bg-white p-4">
                    <img src={qrDataUrl} alt="课堂二维码" className="h-64 w-64" />
                  </div>
                )}
                <div className="font-mono text-6xl font-black tracking-[0.22em]" style={{ color: 'var(--stage-accent)' }}>
                  {joinCode || '------'}
                </div>
                <button
                  type="button"
                  onClick={() => toggleOverlay('none')}
                  className="rounded-xl border px-5 py-2 text-sm font-semibold"
                  style={{ borderColor: 'var(--stage-border)' }}
                >
                  关闭浮层 (Esc)
                </button>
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

          {sessionId !== 'demo' && (
            <button
              type="button"
              disabled={finishing}
              onClick={() => void handleEndSession()}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--stage-unstable-soft)',
                color: 'var(--stage-unstable)',
              }}
              title="结束本堂课（学生自动转入课后复盘态）"
            >
              <Power className="h-3.5 w-3.5" />
              结课
            </button>
          )}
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
      </div>
    </ClassroomMotionRoot>
  );
}
