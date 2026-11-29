'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { BookOpen, Link2, Maximize2, Sparkles } from 'lucide-react';

import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import type { StageHandoutDrawerManifest } from '@/lib/interactive-lesson-manifest';
import { HandoutBlockHydrator } from './handout-block-hydrator';
import { PlainMathMarkdownText } from './handout-inline-renderer';
import { HandoutNotesPanel } from './handout-notes-panel';
import { emitHandoutLearningEvent } from './handout-telemetry';

export interface ClassroomHandoutCompanionProps {
  lessonId: string;
  routeSegment: string;
  currentStepId: string;
  stepTitle: string;
  interactiveHandout?: InteractiveHandoutDocument | null;
  fallbackDrawer?: StageHandoutDrawerManifest;
  sessionId?: string;
  antiSpoiler?: boolean;
  isDrawer?: boolean;
  onExpandToFullModal?: () => void;
}

export function ClassroomHandoutCompanion({
  lessonId,
  routeSegment,
  currentStepId,
  stepTitle,
  interactiveHandout,
  fallbackDrawer,
  sessionId,
  antiSpoiler = false,
  isDrawer = false,
  onExpandToFullModal,
}: ClassroomHandoutCompanionProps) {
  const { status: sessionStatus, data: sessionData } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated' && Boolean(sessionData?.user);

  const [followStep, setFollowStep] = useState(true);
  const [widgetOverrides, setWidgetOverrides] = useState<
    Record<string, { params: Record<string, number>; seq: number }>
  >({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const mappedSection = useMemo(() => {
    if (!interactiveHandout) return null;
    const hit = interactiveHandout.stepMap[currentStepId];
    if (hit) {
      return interactiveHandout.sections.find((s) => s.anchorId === hit.anchorId) ?? null;
    }
    return interactiveHandout.sections[0] ?? null;
  }, [currentStepId, interactiveHandout]);

  const sectionsToDisplay = useMemo(() => {
    if (!interactiveHandout) return [];
    if (isDrawer) return interactiveHandout.sections;
    if (followStep && mappedSection) {
      return [mappedSection];
    }
    return interactiveHandout.sections;
  }, [followStep, interactiveHandout, isDrawer, mappedSection]);

  useEffect(() => {
    if (!isDrawer || !followStep || !mappedSection) return;
    const target = scrollContainerRef.current?.querySelector(
      `[data-companion-anchor="${mappedSection.anchorId}"]`,
    );
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [followStep, isDrawer, mappedSection]);

  const [returnHref, setReturnHref] = useState(
    sessionId && sessionId !== 'demo'
      ? `/interactive-learning/courses/${routeSegment}/student/${sessionId}`
      : `/interactive-learning/courses/${routeSegment}/student/demo?step=${encodeURIComponent(currentStepId)}`,
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const path = `${window.location.pathname}${window.location.search}`;
      setReturnHref(path);
    }
  }, [currentStepId]);

  const fullBookHref = `/interactive-learning/handouts/${lessonId}?step=${encodeURIComponent(
    currentStepId,
  )}&returnTo=${encodeURIComponent(returnHref)}`;

  if (!interactiveHandout) {
    // Graceful legacy fallback if structured handout JSON wasn't supplied
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold" style={{ color: 'var(--stage-accent)' }}>
            {stepTitle}
          </span>
          <Link
            href={fullBookHref}
            data-testid="handout-fullscreen-link"
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold"
            style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-accent)' }}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            全屏电子书
          </Link>
        </div>

        {!fallbackDrawer || fallbackDrawer.sections.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
            本幕核心内容已呈现在主舞台上，可点击上方进入完整互动电子书。
          </p>
        ) : (
          fallbackDrawer.sections.map((sec) => (
            <div
              key={sec.id}
              className="space-y-2 rounded-xl border p-3.5"
              style={{ borderColor: 'var(--stage-border)', backgroundColor: 'var(--stage-bg)' }}
            >
              <h3 className="text-sm font-bold"><PlainMathMarkdownText text={sec.title} /></h3>
              {sec.body && <p className="text-sm leading-6 whitespace-pre-line">{sec.body}</p>}
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      data-testid={isDrawer ? 'classroom-handout-drawer-companion' : 'classroom-handout-rail-companion'}
      className="space-y-4"
    >
      {/* Top Sync Control Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5"
        style={{
          backgroundColor: 'var(--stage-surface-elevated)',
          borderColor: 'var(--stage-border)',
        }}
      >
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setFollowStep((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold transition-colors"
            style={{
              backgroundColor: followStep ? 'var(--stage-accent-soft)' : 'transparent',
              borderColor: followStep ? 'var(--stage-accent-border)' : 'var(--stage-border)',
              color: followStep ? 'var(--stage-accent)' : 'var(--stage-ink-muted)',
            }}
          >
            <Link2 className="h-3 w-3" />
            {followStep ? '跟随当前幕' : '显示整讲'}
          </button>
          {interactiveHandout.edition === 'interactive' && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-500">
              <Sparkles className="h-3 w-3" />
              全互动精装
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!isDrawer && onExpandToFullModal && (
            <button
              type="button"
              onClick={onExpandToFullModal}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
              style={{ borderColor: 'var(--stage-border)', color: 'var(--stage-ink)' }}
            >
              <BookOpen className="h-3 w-3" />
              侧抽屉速览
            </button>
          )}
          <Link
            href={fullBookHref}
            data-testid="handout-fullscreen-link"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--stage-accent)' }}
          >
            <Maximize2 className="h-3 w-3" />
            全屏电子书精读
          </Link>
        </div>
      </div>

      {/* Synced Sections Body */}
      <div className="space-y-6">
        {sectionsToDisplay.map((sec) => {
          const isCurrentMapped = mappedSection?.anchorId === sec.anchorId;
          return (
            <section
              key={sec.anchorId}
              data-companion-anchor={sec.anchorId}
              className="rounded-2xl border p-4 transition-colors"
              style={{
                backgroundColor: 'var(--stage-bg)',
                borderColor: isCurrentMapped ? 'var(--stage-accent-border)' : 'var(--stage-border)',
              }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--stage-ink-strong)' }}>
                  <PlainMathMarkdownText text={sec.title} />
                </h3>
                {isCurrentMapped && (
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ backgroundColor: 'var(--stage-accent-soft)', color: 'var(--stage-accent)' }}
                  >
                    对应当前幕
                  </span>
                )}
              </div>

              {sec.blocks.map((block) => (
                <HandoutBlockHydrator
                  key={block.id}
                  block={block}
                  widgetOverrides={widgetOverrides}
                  antiSpoiler={antiSpoiler}
                  compact={!isDrawer}
                  onJumpToAnchor={(anchorId) => {
                    setFollowStep(false);
                    setTimeout(() => {
                      const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
                        ? CSS.escape(anchorId)
                        : anchorId.replace(/"/g, '\\"');
                      const target =
                        scrollContainerRef.current?.querySelector(`[data-companion-anchor="${escaped}"]`) ??
                        document.getElementById(anchorId);
                      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 60);
                  }}
                  onTriggerParam={(widgetId, params) => {
                    setWidgetOverrides((prev) => ({
                      ...prev,
                      [widgetId]: { params, seq: Date.now() },
                    }));
                    void emitHandoutLearningEvent({
                      isAuthenticated,
                      eventType: 'handout_param_trigger',
                      lessonId,
                      sourceSurface: isDrawer ? 'handout_drawer' : 'classroom_rail',
                      sectionAnchor: sec.anchorId,
                      stepId: currentStepId,
                      payload: { widgetId, params },
                    });
                  }}
                />
              ))}
            </section>
          );
        })}
      </div>

      {/* Synchronized Section Notes synced with Full-Screen E-Book */}
      <HandoutNotesPanel
        lessonId={lessonId}
        sectionAnchor={mappedSection?.anchorId ?? null}
        sectionTitle={mappedSection?.title ?? stepTitle}
        stepId={currentStepId}
        sessionId={sessionId}
        sourceSurface={isDrawer ? 'handout_drawer' : 'classroom_rail'}
        isAuthenticated={isAuthenticated}
        compact
      />
    </div>
  );
}
