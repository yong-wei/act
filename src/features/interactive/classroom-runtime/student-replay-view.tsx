'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Power,
  Sparkles,
} from 'lucide-react';

import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { StageThemeToggle as ThemeToggle } from './stage-theme-toggle';
import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';

import {
  advanceClickerPosition,
  getStepBeatCount,
  retreatClickerPosition,
} from './beat-choreography';
import type { ControlStageLabLiveSummary } from './control-stage-lab';
import { buildClassroomStepKonlingContext } from './konling-context';
import { ClassroomMotionRoot, StageRichText } from './motion-primitives';
import { ClassroomStageRenderer } from './stage-layouts';
import { ClassroomHandoutDrawer, ClassroomStageViewport } from './stage-viewport';

export interface ClassroomStudentReplayViewProps {
  sessionId: string;
  routeSegment: string;
  manifest: InteractiveRuntimeManifest;
  mediaBaseUrl: string;
  submittedAnswers?: Record<string, Record<string, string>>;
  interactiveHandout?: InteractiveHandoutDocument | null;
  unlockedDeepDives?: Record<string, string>;
}

/**
 * Post-Class Read-Only Replay View.
 * Automatically mounts when a class session is `FINISHED`.
 * Students can freely scrub all steps & beats, inspect full deep-dive handouts,
 * review their durable submitted answers against revealed reference answers,
 * and ask Konling AI contextual follow-up questions — strictly read-only,
 * never mutating closed-session live state or active-submission watermarks.
 */
export function ClassroomStudentReplayView({
  sessionId,
  routeSegment,
  manifest,
  mediaBaseUrl,
  submittedAnswers = {},
  interactiveHandout,
  unlockedDeepDives,
}: ClassroomStudentReplayViewProps) {
  const { updatePageContext, clearDynamicPageContext } = useGlobalAI();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const topTimerRef = useRef<number | null>(null);
  const bottomTimerRef = useRef<number | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [beatIndex, setBeatIndex] = useState(0);
  const [handoutOpen, setHandoutOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [topBarHot, setTopBarHot] = useState(false);
  const [bottomBarHot, setBottomBarHot] = useState(true);
  const [liveLabSummary, setLiveLabSummary] = useState<ControlStageLabLiveSummary | null>(null);

  const bookmarks = useMemo(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(`act-classroom-bookmarks:${manifest.lessonId}:${sessionId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }, [manifest.lessonId, sessionId]);

  const currentStep = manifest.steps[stepIndex] ?? manifest.steps[0]!;
  const totalBeats = getStepBeatCount(currentStep);
  const myAnswers = submittedAnswers[currentStep.id] ?? {};
  const cards = currentStep.interactionSpec.activityCards ?? [];

  useEffect(() => {
    setLiveLabSummary(null);
  }, [currentStep.id]);

  // Keep global floating Konling (控灵) synced with current replay step, beat, and live lab parameters
  useEffect(() => {
    updatePageContext?.(
      buildClassroomStepKonlingContext({
        manifest,
        step: currentStep,
        beatIndex,
        role: 'replay',
        isAnswerRevealed: true,
        liveLabSummary,
      }),
    );
  }, [beatIndex, currentStep, liveLabSummary, manifest, updatePageContext]);

  useEffect(() => {
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext]);

  const handleNext = useCallback(() => {
    const next = advanceClickerPosition(manifest, stepIndex, beatIndex);
    if (!next) return;
    setStepIndex(next.stepIndex);
    setBeatIndex(next.beatIndex);
  }, [beatIndex, manifest, stepIndex]);

  const handlePrev = useCallback(() => {
    const prev = retreatClickerPosition(manifest, stepIndex, beatIndex);
    if (!prev) return;
    setStepIndex(prev.stepIndex);
    setBeatIndex(prev.beatIndex);
  }, [beatIndex, manifest, stepIndex]);

  const toggleFullscreen = useCallback(async () => {
    // Fullscreen documentElement so global floating Konling dock & sidebar remain visible in Top Layer
    const target = document.documentElement;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // Ignore gesture restrictions
    }
  }, []);

  const immersiveStage = isFullscreen || !railOpen;

  const handleStageMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!immersiveStage) return;
      if (event.clientY <= 72) {
        setTopBarHot(true);
        if (topTimerRef.current) window.clearTimeout(topTimerRef.current);
        topTimerRef.current = window.setTimeout(() => setTopBarHot(false), 2400);
      }
      if (window.innerHeight - event.clientY <= 84) {
        setBottomBarHot(true);
        if (bottomTimerRef.current) window.clearTimeout(bottomTimerRef.current);
        bottomTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 2600);
      }
    },
    [immersiveStage],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, toggleFullscreen]);

  useEffect(() => {
    if (!immersiveStage) {
      setTopBarHot(false);
      setBottomBarHot(true);
      return;
    }
    setTopBarHot(false);
    setBottomBarHot(true);
    if (bottomTimerRef.current) window.clearTimeout(bottomTimerRef.current);
    bottomTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 2400);
    return () => {
      if (topTimerRef.current) window.clearTimeout(topTimerRef.current);
      if (bottomTimerRef.current) window.clearTimeout(bottomTimerRef.current);
    };
  }, [immersiveStage]);

  return (
    <ClassroomMotionRoot>
      <div
        ref={rootRef}
        data-classroom-stage=""
        data-testid="classroom-student-replay-view"
        onMouseMove={handleStageMouseMove}
        className="fixed inset-0 z-30 flex h-screen w-screen flex-col overflow-hidden"
        style={{ backgroundColor: immersiveStage ? 'var(--stage-letterbox)' : 'var(--stage-bg)', color: 'var(--stage-ink)' }}
      >
        <header
          onMouseEnter={() => {
            if (!immersiveStage) return;
            if (topTimerRef.current) window.clearTimeout(topTimerRef.current);
            setTopBarHot(true);
          }}
          onMouseLeave={() => {
            if (!immersiveStage) return;
            topTimerRef.current = window.setTimeout(() => setTopBarHot(false), 1000);
          }}
          className={`flex h-11 shrink-0 items-center justify-between border-b px-5 transition-all duration-200 ${
            immersiveStage
              ? `fixed inset-x-4 top-2.5 z-40 rounded-2xl border shadow-xl backdrop-blur-md ${
                  topBarHot
                    ? 'translate-y-0 opacity-100 pointer-events-auto'
                    : '-translate-y-2 opacity-0 pointer-events-none'
                }`
              : ''
          }`}
          style={{
            backgroundColor: immersiveStage ? 'color-mix(in srgb, var(--stage-surface) 92%, transparent)' : 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={`/interactive-learning/courses/${routeSegment}`}
              data-testid="replay-back-btn"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-semibold"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </Link>
            <span
              className="shrink-0 rounded-full px-3 py-0.5 text-sm font-bold"
              style={{
                backgroundColor: 'var(--stage-violet-soft)',
                color: 'var(--stage-violet)',
              }}
            >
              课后只读复盘模式
            </span>
            <span className="truncate text-[15px] font-bold">{manifest.courseTitle}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHandoutOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-sm font-semibold"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              <BookOpen className="h-4 w-4" />
              深读讲义
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
              title={isFullscreen ? '退出全屏 (F)' : '全屏满屏复盘 (F)'}
              className="rounded-lg border p-1.5"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRailOpen((v) => !v)}
              aria-label="切换复盘侧栏"
              title={railOpen ? '收起复盘栏（16:9 满屏显示）' : '展开复盘栏'}
              className="hidden rounded-lg border p-1.5 lg:inline-flex"
              style={{ borderColor: 'var(--stage-border)' }}
            >
              {railOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            </button>
            <Link
              href={`/interactive-learning/courses/${routeSegment}`}
              data-testid="replay-exit-btn"
              aria-label="退出复盘"
              title="退出复盘并返回课程首页"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border p-1.5"
              style={{
                borderColor: 'var(--stage-unstable)',
                backgroundColor: 'var(--stage-unstable-soft)',
                color: 'var(--stage-unstable)',
              }}
            >
              <Power className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left: Full 16:9 Stage with free beat scrubbing */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-hidden">
              <ClassroomStageViewport
                fullscreenTargetRef={rootRef}
                onFullscreenChange={setIsFullscreen}
                edgeToEdge={immersiveStage}
              >
                <ClassroomStageRenderer
                  manifest={manifest}
                  step={currentStep}
                  stepIndex={stepIndex}
                  totalSteps={manifest.steps.length}
                  beatIndex={beatIndex}
                  role="replay"
                  mediaBaseUrl={mediaBaseUrl}
                  isActivityReleased={false}
                  isAnswerRevealed={true}
                  activityState={{
                    selectedValues: myAnswers,
                    submitted: Object.keys(myAnswers).length > 0,
                  }}
                  onOpenHandout={() => setHandoutOpen(true)}
                  onLiveLabStateChange={setLiveLabSummary}
                />
              </ClassroomStageViewport>
            </div>

            <div
              onMouseEnter={() => {
                if (!immersiveStage) return;
                if (bottomTimerRef.current) window.clearTimeout(bottomTimerRef.current);
                setBottomBarHot(true);
              }}
              onMouseLeave={() => {
                if (!immersiveStage) return;
                bottomTimerRef.current = window.setTimeout(() => setBottomBarHot(false), 1200);
              }}
              className={
                immersiveStage
                  ? `no-print fixed bottom-3 left-1/2 z-40 flex h-11 max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 shadow-xl backdrop-blur-md transition-opacity duration-200 ${
                      bottomBarHot ? 'opacity-100' : 'opacity-30 hover:opacity-100'
                    }`
                  : 'flex h-11 shrink-0 items-center justify-between border-t px-5'
              }
              style={{
                backgroundColor: immersiveStage
                  ? 'color-mix(in srgb, var(--stage-surface) 92%, transparent)'
                  : 'var(--stage-surface)',
                borderColor: 'var(--stage-border)',
              }}
            >
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 rounded-xl border px-3.5 py-1.5 text-sm font-bold"
                style={{ borderColor: 'var(--stage-border)' }}
              >
                <ChevronLeft className="h-4 w-4" />
                上一拍
              </button>

              <div className="flex items-center gap-2 overflow-x-auto px-3">
                {manifest.steps.map((s, idx) => {
                  const active = idx === stepIndex;
                  const bookmarked = bookmarks.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setStepIndex(idx);
                        setBeatIndex(0);
                      }}
                      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold"
                      style={{
                        backgroundColor: active ? 'var(--stage-accent)' : 'var(--stage-surface-elevated)',
                        color: active ? '#fff' : 'var(--stage-ink)',
                      }}
                      title={s.title}
                    >
                      {idx + 1}
                      {bookmarked && (
                        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--stage-accent)' }}
              >
                下一拍 ({beatIndex + 1}/{totalBeats})
                <ChevronRight className="h-4 w-4" />
              </button>

              {immersiveStage && (
                <div className="flex items-center gap-1.5 border-l pl-2.5" style={{ borderColor: 'var(--stage-border)' }}>
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
                    className="rounded-lg border p-1.5"
                    style={{ borderColor: 'var(--stage-border)' }}
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  {!railOpen && !isFullscreen && (
                    <button
                      type="button"
                      onClick={() => setRailOpen(true)}
                      aria-label="展开复盘侧栏"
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

          {/* Right: Durable Answer vs Reference Review Rail (hidden when collapsed or fullscreen) */}
          {railOpen && !isFullscreen && (
            <aside
              className="hidden w-[340px] shrink-0 flex-col gap-4 overflow-y-auto border-l p-5 pb-24 lg:flex"
            style={{
              backgroundColor: 'var(--stage-surface)',
              borderColor: 'var(--stage-border)',
            }}
          >
            <div className="flex items-center gap-2 text-sm font-bold uppercase" style={{ color: 'var(--stage-violet)' }}>
              <Sparkles className="h-4 w-4" />
              本幕复盘与作答对照
            </div>

            {cards.length > 0 ? (
              cards.map((card) => {
                const mine = myAnswers[card.id];
                const isCorrect = mine && card.referenceAnswer && mine === card.referenceAnswer;
                return (
                  <div
                    key={card.id}
                    className="space-y-2.5 rounded-xl border p-4 text-sm"
                    style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
                  >
                    <div className="font-bold">
                      <StageRichText text={card.prompt} />
                    </div>
                    <div className="text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                      我的课中作答：<strong>{mine ?? '课中未作答'}</strong>
                    </div>
                    {card.referenceAnswer && (
                      <div
                        className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold"
                        style={{
                          backgroundColor: isCorrect ? 'var(--stage-stable-soft)' : 'var(--stage-accent-soft)',
                          color: isCorrect ? 'var(--stage-stable)' : 'var(--stage-accent)',
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        参考答案：{card.referenceAnswer}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="text-sm leading-6" style={{ color: 'var(--stage-ink-muted)' }}>
                本幕为动态演示与交互实验，可点击上方「深读讲义」查看完整数学推导，或随时点击右下角悬浮的「控灵」AI 助手进行一对一追问。
              </p>
            )}

            {bookmarks.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--stage-amber)' }}>
                  <Bookmark className="h-3.5 w-3.5" />
                  课中标记的疑点
                </div>
                {bookmarks.map((id) => {
                  const idx = manifest.steps.findIndex((s) => s.id === id);
                  if (idx < 0) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setStepIndex(idx);
                        setBeatIndex(0);
                      }}
                      className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold"
                      style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
                    >
                      第 {idx + 1} 幕：{manifest.steps[idx]!.title}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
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
          antiSpoiler={false}
          deepDiveLocked={false}
          unlockedDeepDives={unlockedDeepDives}
        />
      </div>
    </ClassroomMotionRoot>
  );
}
