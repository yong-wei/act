'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as QRCode from 'qrcode/lib/browser';
import {
  AlertCircle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Moon,
  QrCode,
  Send,
  Shuffle,
  Smartphone,
  Timer,
  Unlock,
  Users,
  X,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';

import {
  advanceClickerPosition,
  clampBeatIndex,
  getStepBeatCount,
  resolveNextPreviewTarget,
  retreatClickerPosition,
} from './beat-choreography';
import { buildClassroomStepKonlingContext } from './konling-context';
import { ClassroomMotionRoot } from './motion-primitives';
import { ClassroomStageRenderer } from './stage-layouts';
import { ClassroomStageViewport } from './stage-viewport';
import {
  createBroadcastChannelName,
  normalizeTeacherSyncPayload,
  type ClassroomBroadcastMessage,
  type ClassroomOverlayMode,
  type ClassroomStageSyncPayload,
  type ClassroomTelemetrySnapshot,
} from './types';

export interface ClassroomPresenterConsoleProps {
  sessionId: string;
  routeSegment: string;
  manifest: InteractiveRuntimeManifest;
  mediaBaseUrl: string;
}

/**
 * Classroom 2.0 Secondary Presenter Console.
 * Works both on a secondary extended monitor (sub-16ms BroadcastChannel sync)
 * and remotely on a teacher's iPad/phone via authenticated URL / QR code.
 * Displays private `speakerNotes`, next-beat/next-step preview, live telemetry,
 * named student roster, confusion thermometer, and random picker.
 */
export function ClassroomPresenterConsole({
  sessionId,
  routeSegment,
  manifest,
  mediaBaseUrl,
}: ClassroomPresenterConsoleProps) {
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();
  const channelRef = useRef<BroadcastChannel | null>(null);
  const firstStepId = manifest.steps[0]?.id ?? 'step-01';

  const [sync, setSync] = useState<ClassroomStageSyncPayload>(() => ({
    activeStepId: firstStepId,
    activeBeatIndex: 0,
    activeOverlay: 'none',
    countdownEndsAt: null,
    releasedStepIds: [],
    revealedStepIds: [],
    stepRevealProgress: {},
    openBrowse: false,
    updatedAt: 0,
  }));
  const [telemetry, setTelemetry] = useState<ClassroomTelemetrySnapshot | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [pickedStudent, setPickedStudent] = useState<string | null>(null);
  const [remoteQrOpen, setRemoteQrOpen] = useState(false);
  const [remoteQrUrl, setRemoteQrUrl] = useState<string | null>(null);

  const stepIndex = Math.max(0, manifest.steps.findIndex((s) => s.id === sync.activeStepId));
  const currentStep = manifest.steps[stepIndex] ?? manifest.steps[0]!;
  const beatIndex = clampBeatIndex(currentStep, sync.activeBeatIndex);
  const totalBeats = getStepBeatCount(currentStep);
  const nextPreview = resolveNextPreviewTarget(manifest, stepIndex, beatIndex);

  const isReleased = sync.releasedStepIds.includes(currentStep.id);
  const isRevealed = sync.revealedStepIds.includes(currentStep.id);

  // Sync presenter console step/beat context to Konling (控灵)
  useEffect(() => {
    updatePageContext?.(
      buildClassroomStepKonlingContext({
        manifest,
        step: currentStep,
        beatIndex,
        role: 'teacher',
        isAnswerRevealed: isRevealed,
      }),
    );
  }, [beatIndex, currentStep, isRevealed, manifest, updatePageContext]);

  useEffect(() => {
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext]);

  // Elapsed class clock
  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Push command both over BroadcastChannel (same-machine instant) and server (cross-device iPad)
  const commitFromConsole = useCallback(
    (updater: (prev: ClassroomStageSyncPayload) => ClassroomStageSyncPayload) => {
      setSync((prev) => {
        const next = { ...updater(prev), updatedAt: Date.now() };
        if (channelRef.current) {
          channelRef.current.postMessage({
            type: 'sync-state',
            sessionId,
            sender: 'console',
            sentAt: Date.now(),
            payload: next,
          } satisfies ClassroomBroadcastMessage);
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

  // BroadcastChannel listener
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel(createBroadcastChannelName(sessionId));
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<ClassroomBroadcastMessage>) => {
      const msg = event.data;
      if (!msg || msg.sessionId !== sessionId || msg.sender === 'console') return;
      if (msg.type === 'sync-state' && msg.payload) {
        setSync((prev) => ({ ...prev, ...msg.payload }));
      }
    };

    // Request latest state from main stage if already open on same machine
    ch.postMessage({
      type: 'request-state',
      sessionId,
      sender: 'console',
      sentAt: Date.now(),
    } satisfies ClassroomBroadcastMessage);

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [sessionId]);

  // Subscribe to teacher telemetry SSE + initial state sync from server (enables iPad remote)
  useEffect(() => {
    if (sessionId === 'demo') return undefined;
    let closed = false;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const loadTelemetry = async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}/telemetry`, { cache: 'no-store' });
        if (res.ok && !closed) {
          const json = (await res.json()) as { telemetry?: ClassroomTelemetrySnapshot };
          if (json.telemetry) setTelemetry(json.telemetry);
        }
      } catch {
        // Ignore
      }
    };

    const loadState = async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}/state?scope=self`, { cache: 'no-store' });
        if (res.ok && !closed) {
          const json = (await res.json()) as { teacherSync?: { data?: unknown } };
          if (json.teacherSync?.data) {
            const serverSync = normalizeTeacherSyncPayload(json.teacherSync.data, firstStepId);
            setSync((prev) => (serverSync.updatedAt > prev.updatedAt ? serverSync : prev));
          }
        }
      } catch {
        // Ignore
      }
      await loadTelemetry();
    };
    void loadState();

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(`/api/session/${sessionId}/stream?scope=teacher`);
      eventSource.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as { type?: string; data?: ClassroomTelemetrySnapshot };
          if (parsed.type === 'telemetry' && parsed.data && !closed) {
            setTelemetry(parsed.data);
          }
        } catch {
          // Ignore
        }
      };
      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        if (!closed && !pollTimer) {
          pollTimer = window.setInterval(() => void loadTelemetry(), 2500);
        }
      };
    } else {
      pollTimer = window.setInterval(() => void loadTelemetry(), 2500);
    }

    return () => {
      closed = true;
      eventSource?.close();
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [firstStepId, sessionId]);

  // Remote-control QR for iPad / phone
  useEffect(() => {
    if (!remoteQrOpen || typeof window === 'undefined') return;
    const url = `${window.location.origin}/interactive-learning/courses/${routeSegment}/teacher/${sessionId}/console`;
    void QRCode.toDataURL(url, { width: 280, margin: 2 }).then(setRemoteQrUrl).catch(() => undefined);
  }, [remoteQrOpen, routeSegment, sessionId]);

  const handleNext = () => {
    const next = advanceClickerPosition(manifest, stepIndex, beatIndex);
    if (!next) return;
    commitFromConsole((prev) => ({
      ...prev,
      activeStepId: next.stepId,
      activeBeatIndex: next.beatIndex,
    }));
  };

  const handlePrev = () => {
    const prevPos = retreatClickerPosition(manifest, stepIndex, beatIndex);
    if (!prevPos) return;
    commitFromConsole((prev) => ({
      ...prev,
      activeStepId: prevPos.stepId,
      activeBeatIndex: prevPos.beatIndex,
    }));
  };

  const toggleOverlay = (overlay: ClassroomOverlayMode) => {
    commitFromConsole((prev) => ({
      ...prev,
      activeOverlay: prev.activeOverlay === overlay ? 'none' : overlay,
    }));
  };

  const handleRandomPick = () => {
    const roster = telemetry?.roster ?? [];
    if (roster.length === 0) {
      setPickedStudent('当前暂无已入班学生');
      return;
    }
    const chosen = roster[Math.floor(Math.random() * roster.length)]!;
    setPickedStudent(chosen.name);
    channelRef.current?.postMessage({
      type: 'trigger-picker',
      sessionId,
      sender: 'console',
      sentAt: Date.now(),
      payload: { pickedStudentName: chosen.name },
    } satisfies ClassroomBroadcastMessage);
  };

  const confusedCount = telemetry?.pulse.confusedCount ?? 0;
  const understoodCount = telemetry?.pulse.understoodCount ?? 0;
  const confusedAlert = (telemetry?.pulse.confusedRatio ?? 0) >= 0.3 && confusedCount >= 2;
  const notes = currentStep.speakerNotes;

  return (
    <ClassroomMotionRoot>
      <div
        data-classroom-stage=""
        data-testid="classroom-presenter-console"
        className="fixed inset-0 z-40 flex h-screen w-screen flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--stage-bg)', color: 'var(--stage-ink)' }}
      >
        {/* Top Console Status Bar */}
        <header
          className="flex h-14 shrink-0 items-center justify-between border-b px-5"
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--stage-accent-soft)',
                color: 'var(--stage-accent)',
              }}
            >
              教师演讲者控制台（副屏）
            </span>
            <span className="font-bold">{manifest.courseTitle}</span>
            <span className="font-mono text-xs" style={{ color: 'var(--stage-ink-muted)' }}>
              第 {stepIndex + 1}/{manifest.steps.length} 幕 · 第 {beatIndex + 1}/{totalBeats} 拍
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>
              <Clock className="h-4 w-4" />
              {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
              {String(elapsedSec % 60).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={() => setRemoteQrOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <Smartphone className="h-3.5 w-3.5" />
              平板/手机遥控
            </button>

            <ThemeToggle />
          </div>
        </header>

        {/* Main 3-Column Presenter Layout */}
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 overflow-hidden p-4">
          {/* Left Column: Current Mirror + Next Preview */}
          <div className="col-span-5 flex min-h-0 flex-col gap-4">
            <section className="classroom-stage-surface flex min-h-0 flex-[1.2] flex-col overflow-hidden rounded-2xl p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--stage-accent)' }}>当前投影主屏画面</span>
                <span style={{ color: 'var(--stage-ink-muted)' }}>{currentStep.title}</span>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden rounded-xl border" style={{ borderColor: 'var(--stage-border)' }}>
                <ClassroomStageViewport compact>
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
                    telemetry={telemetry}
                    thumbnail
                  />
                </ClassroomStageViewport>
              </div>
            </section>

            <section className="classroom-stage-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--stage-amber)' }}>
                  {nextPreview.kind === 'next-beat'
                    ? '下一拍预告'
                    : nextPreview.kind === 'next-step'
                      ? '下一幕预告'
                      : '已是本课最后一拍'}
                </span>
                {nextPreview.beatLabel && (
                  <span style={{ color: 'var(--stage-ink-muted)' }}>{nextPreview.beatLabel}</span>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden rounded-xl border" style={{ borderColor: 'var(--stage-border)' }}>
                {nextPreview.step ? (
                  <ClassroomStageViewport compact>
                    <ClassroomStageRenderer
                      manifest={manifest}
                      step={nextPreview.step}
                      stepIndex={nextPreview.stepIndex ?? stepIndex}
                      totalSteps={manifest.steps.length}
                      beatIndex={nextPreview.beatIndex ?? 0}
                      role="teacher"
                      mediaBaseUrl={mediaBaseUrl}
                      isActivityReleased={false}
                      isAnswerRevealed={false}
                      thumbnail
                    />
                  </ClassroomStageViewport>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                    本讲演播已到达尾声，可在主屏点击「结课」进入复盘态。
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Center Column: Private Speaker Notes & Primary Remote Deck */}
          <div className="col-span-4 flex min-h-0 flex-col gap-4">
            <section
              data-testid="presenter-speaker-notes"
              className="classroom-stage-surface flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
                  教师私密讲稿（学生端不可见）
                </h2>
                {notes?.timingHint && (
                  <span className="rounded-md px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                    建议 {notes.timingHint}
                  </span>
                )}
              </div>

              {notes?.talkingPoints && notes.talkingPoints.length > 0 ? (
                <ul className="space-y-2.5 text-base leading-relaxed">
                  {notes.talkingPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl px-4 py-3"
                      style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                    >
                      {pt}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                  本幕按主舞台节拍自然推进讲解即可。
                </p>
              )}

              {notes?.boardCues && notes.boardCues.length > 0 && (
                <div className="space-y-1.5 rounded-xl border p-3.5" style={{ borderColor: 'var(--stage-accent-border)' }}>
                  <div className="text-xs font-bold" style={{ color: 'var(--stage-accent)' }}>板书与演示提示</div>
                  {notes.boardCues.map((cue, idx) => (
                    <div key={idx} className="text-sm">{cue}</div>
                  ))}
                </div>
              )}

              {notes?.misconceptionWatch && notes.misconceptionWatch.length > 0 && (
                <div className="space-y-1.5 rounded-xl border p-3.5" style={{ borderColor: 'var(--stage-amber-border)', backgroundColor: 'var(--stage-amber-soft)' }}>
                  <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--stage-amber)' }}>
                    <AlertCircle className="h-3.5 w-3.5" />
                    高频误区预警
                  </div>
                  {notes.misconceptionWatch.map((m, idx) => (
                    <div key={idx} className="text-sm">{m}</div>
                  ))}
                </div>
              )}
            </section>

            {/* Touch-friendly Clicker & Command Pad */}
            <section className="classroom-stage-surface flex flex-col gap-3 rounded-2xl p-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="flex items-center justify-center gap-2 rounded-xl border py-3.5 text-base font-bold"
                  style={{ borderColor: 'var(--stage-border-strong)' }}
                >
                  <ChevronLeft className="h-5 w-5" />
                  上一拍
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  data-testid="console-next-beat-btn"
                  className="flex items-center justify-center gap-2 rounded-xl py-3.5 text-base font-bold text-white"
                  style={{ backgroundColor: 'var(--stage-accent)' }}
                >
                  下一拍
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() =>
                    commitFromConsole((prev) => ({
                      ...prev,
                      releasedStepIds: prev.releasedStepIds.includes(currentStep.id)
                        ? prev.releasedStepIds.filter((id) => id !== currentStep.id)
                        : [...prev.releasedStepIds, currentStep.id],
                    }))
                  }
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{
                    backgroundColor: isReleased ? 'var(--stage-stable)' : 'var(--stage-surface-elevated)',
                    color: isReleased ? '#fff' : 'var(--stage-ink)',
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  {isReleased ? '已放行' : '发题'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitFromConsole((prev) => ({
                      ...prev,
                      revealedStepIds: prev.revealedStepIds.includes(currentStep.id)
                        ? prev.revealedStepIds.filter((id) => id !== currentStep.id)
                        : [...prev.revealedStepIds, currentStep.id],
                    }))
                  }
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{
                    backgroundColor: isRevealed ? 'var(--stage-amber)' : 'var(--stage-surface-elevated)',
                    color: isRevealed ? '#fff' : 'var(--stage-ink)',
                  }}
                >
                  {isRevealed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {isRevealed ? '已揭晓' : '揭晓'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleOverlay('stats')}
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{
                    backgroundColor: sync.activeOverlay === 'stats' ? 'var(--stage-accent)' : 'var(--stage-surface-elevated)',
                    color: sync.activeOverlay === 'stats' ? '#fff' : 'var(--stage-ink)',
                  }}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  投屏统计
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitFromConsole((prev) => ({
                      ...prev,
                      countdownEndsAt: prev.countdownEndsAt && prev.countdownEndsAt > Date.now()
                        ? null
                        : Date.now() + 60_000,
                    }))
                  }
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                >
                  <Timer className="h-3.5 w-3.5" />
                  60s 计时
                </button>
                <button
                  type="button"
                  onClick={() => toggleOverlay('qr')}
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  口令码
                </button>
                <button
                  type="button"
                  onClick={() => toggleOverlay('blackout')}
                  className="flex items-center justify-center gap-1 rounded-xl py-2.5"
                  style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                >
                  <Moon className="h-3.5 w-3.5" />
                  黑屏
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Confusion Thermometer, Live Stats, Named Roster & Random Picker */}
          <div className="col-span-3 flex min-h-0 flex-col gap-4">
            {/* Confusion Pulse Thermometer */}
            <section
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: confusedAlert ? 'var(--stage-unstable-soft)' : 'var(--stage-surface)',
                borderColor: confusedAlert ? 'var(--stage-unstable)' : 'var(--stage-border)',
              }}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4" style={{ color: confusedAlert ? 'var(--stage-unstable)' : 'var(--stage-amber)' }} />
                  懂惑温度计（近 60 秒）
                </span>
                {confusedAlert && (
                  <span style={{ color: 'var(--stage-unstable)' }}>建议放慢复讲</span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl py-2" style={{ backgroundColor: 'var(--stage-stable-soft)' }}>
                  <div className="font-mono text-2xl font-black" style={{ color: 'var(--stage-stable)' }}>
                    {understoodCount}
                  </div>
                  <div className="text-[11px] font-semibold">听懂了</div>
                </div>
                <div className="rounded-xl py-2" style={{ backgroundColor: 'var(--stage-amber-soft)' }}>
                  <div className="font-mono text-2xl font-black" style={{ color: 'var(--stage-amber)' }}>
                    {confusedCount}
                  </div>
                  <div className="text-[11px] font-semibold">有点晕</div>
                </div>
              </div>
            </section>

            {/* Named Student Roster & Random Picker */}
            <section className="classroom-stage-surface flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Users className="h-4 w-4" style={{ color: 'var(--stage-accent)' }} />
                  实名作答 ({telemetry?.submittedCountForStep ?? 0}/{telemetry?.totalJoined ?? 0})
                </span>
                <button
                  type="button"
                  onClick={handleRandomPick}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--stage-violet)' }}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  随机点名
                </button>
              </div>

              {pickedStudent && (
                <div
                  className="rounded-xl px-3 py-2 text-center text-sm font-bold"
                  style={{
                    backgroundColor: 'var(--stage-violet-soft)',
                    color: 'var(--stage-violet)',
                  }}
                >
                  已点名：{pickedStudent}
                </div>
              )}

              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {(telemetry?.roster ?? []).length === 0 ? (
                  <p className="py-6 text-center" style={{ color: 'var(--stage-ink-muted)' }}>
                    等待学生加入或提交作答…
                  </p>
                ) : (
                  telemetry!.roster!.map((member) => {
                    const done = member.submittedStepIds.includes(currentStep.id);
                    return (
                      <div
                        key={member.userId}
                        className="flex items-center justify-between rounded-xl px-3 py-2"
                        style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                      >
                        <span className="truncate font-semibold">{member.name}</span>
                        <span
                          className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
                          style={{
                            backgroundColor: done ? 'var(--stage-stable-soft)' : 'transparent',
                            color: done ? 'var(--stage-stable)' : 'var(--stage-ink-subtle)',
                          }}
                        >
                          {done ? member.latestAnswerSummary || '已交' : '未交'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={() => commitFromConsole((prev) => ({ ...prev, openBrowse: !prev.openBrowse }))}
                className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
                style={{
                  borderColor: sync.openBrowse ? 'var(--stage-stable)' : 'var(--stage-border)',
                  color: sync.openBrowse ? 'var(--stage-stable)' : 'var(--stage-ink-muted)',
                }}
              >
                <Unlock className="h-3.5 w-3.5" />
                {sync.openBrowse ? '已允许学生自由翻阅全课' : '切换为学生自由翻阅'}
              </button>
            </section>
          </div>
        </div>

        {/* Cross-Device iPad/Phone Remote QR Modal */}
        {remoteQrOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)' }}
            onClick={() => setRemoteQrOpen(false)}
          >
            <div
              className="classroom-stage-surface flex max-w-md flex-col items-center gap-4 rounded-3xl p-7 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex w-full items-center justify-between">
                <h3 className="text-base font-bold">扫码开启平板 / 手机教师遥控</h3>
                <button type="button" onClick={() => setRemoteQrOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {remoteQrUrl && (
                <div className="rounded-2xl bg-white p-3">
                  <img src={remoteQrUrl} alt="教师遥控二维码" className="h-56 w-56" />
                </div>
              )}
              <p className="text-xs leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                使用已登录教师账号的 iPad 或手机扫码即可远程控制翻拍、查看私密讲稿与实时统计；非教师账号访问将被服务端自动拦截。
              </p>
            </div>
          </div>
        )}
      </div>
    </ClassroomMotionRoot>
  );
}
