'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, Maximize2, Minimize2, X } from 'lucide-react';

import type { StageHandoutDrawerManifest } from '@/lib/interactive-lesson-manifest';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { tryRenderGovernedKatex } from '@/lib/governed-math/render-cache';
import {
  GOVERNED_KATEX_MACRO_PROFILE_HASH,
  GOVERNED_KATEX_MACRO_PROFILE_ID,
} from '@/lib/governed-math/types';
import { ClassroomHandoutCompanion } from '../handout-reader/classroom-handout-companion';

import { computeStageScale } from './beat-choreography';
import { STAGE_CANVAS_HEIGHT, STAGE_CANVAS_WIDTH } from './types';

export interface ClassroomStageViewportProps {
  children: ReactNode;
  className?: string;
  /** Optional ref to the element toggled into native browser fullscreen */
  fullscreenTargetRef?: React.RefObject<HTMLElement | null>;
  /** Expose fullscreen state changes to parent toolbars */
  onFullscreenChange?: (isFullscreen: boolean) => void;
  /** When true, render a subtle floating fullscreen button on hover */
  showFullscreenButton?: boolean;
  /** Render scaled preview thumbnail without letterbox padding */
  compact?: boolean;
  /** Fill 100% edge-to-edge without outer padding or rounded frame (ideal for fullscreen / collapsed-rail 16:9 monitors) */
  edgeToEdge?: boolean;
  /** Optional explicit theme override for preview/testing */
  stageTheme?: 'light' | 'dark';
  /** Optional overlays positioned over the scaled 16:9 canvas */
  canvasOverlay?: ReactNode;
}

function detectBrowserFullscreen(): boolean {
  if (typeof window === 'undefined') return false;
  if (Boolean(document.fullscreenElement)) return true;
  // Recognize real-user F11 / macOS native fullscreen windows filling the physical monitor
  // (exclude automated webdriver sessions where headless viewport often equals virtual screen)
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
  return (
    window.screen.width >= 1024 &&
    Math.abs(window.innerWidth - window.screen.width) <= 4 &&
    Math.abs(window.innerHeight - window.screen.height) <= 4
  );
}

/**
 * Strict 16:9 (1600x900) whole-canvas proportional stage container.
 * Guarantees zero internal vertical overflow on the stage surface and
 * fills 100% of the screen seamlessly when browser fullscreen or edge-to-edge immersive mode is active.
 */
export function ClassroomStageViewport({
  children,
  className = '',
  fullscreenTargetRef,
  onFullscreenChange,
  showFullscreenButton = false,
  compact = false,
  edgeToEdge = false,
  stageTheme,
  canvasOverlay,
}: ClassroomStageViewportProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scaleInfo, setScaleInfo] = useState(() => ({
    scale: 1,
    renderedWidth: STAGE_CANVAS_WIDTH,
    renderedHeight: STAGE_CANVAS_HEIGHT,
  }));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isFullscreenRef = useRef(false);

  const fullBleed = compact || isFullscreen || edgeToEdge;

  const syncFullscreen = useCallback(() => {
    const fs = detectBrowserFullscreen();
    setIsFullscreen(fs);
    if (isFullscreenRef.current !== fs) {
      isFullscreenRef.current = fs;
      onFullscreenChange?.(fs);
    }
  }, [onFullscreenChange]);

  const measure = useCallback(() => {
    const el = outerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = fullBleed ? 0 : 4;
    const availW = Math.max(120, rect.width - pad * 2);
    const availH = Math.max(80, rect.height - pad * 2);
    setScaleInfo(computeStageScale(availW, availH, STAGE_CANVAS_WIDTH, STAGE_CANVAS_HEIGHT));
  }, [fullBleed]);

  useEffect(() => {
    syncFullscreen();
    measure();
    const el = outerRef.current;
    const onResize = () => {
      syncFullscreen();
      measure();
    };
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    window.addEventListener('resize', onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [measure, syncFullscreen]);

  useEffect(() => {
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [syncFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const target = document.documentElement ?? fullscreenTargetRef?.current ?? outerRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not user-gesture initiated
    }
  }, [fullscreenTargetRef]);

  return (
    <div
      ref={outerRef}
      data-classroom-stage=""
      data-stage-theme={stageTheme}
      data-stage-fullscreen={isFullscreen ? 'true' : 'false'}
      data-stage-fullbleed={fullBleed ? 'true' : 'false'}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden select-none ${className}`}
      style={{ backgroundColor: 'var(--stage-letterbox)' }}
    >
      {/* Scaled wrapper keeps exact physical layout box matching the scaled 16:9 canvas */}
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: `${scaleInfo.renderedWidth}px`,
          height: `${scaleInfo.renderedHeight}px`,
          borderRadius: fullBleed ? 0 : '12px',
          boxShadow: fullBleed ? 'none' : 'var(--stage-shadow-canvas)',
          border: fullBleed ? 'none' : '1px solid var(--stage-border)',
        }}
      >
        <div
          data-stage-canvas="1600x900"
          className="classroom-stage-grid relative overflow-hidden"
          style={{
            width: `${STAGE_CANVAS_WIDTH}px`,
            height: `${STAGE_CANVAS_HEIGHT}px`,
            transform: `scale(${scaleInfo.scale})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
          {canvasOverlay}
        </div>
      </div>

      {showFullscreenButton && (
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
          className="no-print absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-lg border opacity-0 transition-opacity duration-200 hover:opacity-100 focus:opacity-100 group-hover:opacity-100"
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-border)',
            color: 'var(--stage-ink)',
          }}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

function HandoutFormula({ latex }: { latex: string }) {
  const rendered = tryRenderGovernedKatex({
    latex,
    displayMode: true,
    macroProfileId: GOVERNED_KATEX_MACRO_PROFILE_ID,
    macroProfileHash: GOVERNED_KATEX_MACRO_PROFILE_HASH,
    theme: 'light',
  });
  if (rendered.ok) {
    return (
      <div
        className="my-2 overflow-x-auto rounded-lg px-3 py-2 text-sm"
        style={{
          backgroundColor: 'var(--stage-surface-elevated)',
          border: '1px solid var(--stage-border)',
        }}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }
  return (
    <pre
      className="my-2 overflow-x-auto rounded-lg px-3 py-2 font-mono text-xs"
      style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
    >
      {latex}
    </pre>
  );
}

export interface ClassroomHandoutDrawerProps {
  open: boolean;
  onClose: () => void;
  stepTitle: string;
  handout?: StageHandoutDrawerManifest;
  interactiveHandout?: InteractiveHandoutDocument | null;
  lessonId?: string;
  routeSegment?: string;
  currentStepId?: string;
  sessionId?: string;
  antiSpoiler?: boolean;
  lockToCurrentStep?: boolean;
  deepDiveLocked?: boolean;
  unlockedDeepDives?: Record<string, string>;
}

/**
 * Slide-over Deep-Dive Handout Drawer.
 * Holds dense textbook derivations, symbol tables, engineering notes, and full MATLAB scripts
 * off the 16:9 stage while staying 1 click away for both teachers and students.
 */
export function ClassroomHandoutDrawer({
  open,
  onClose,
  stepTitle,
  handout,
  interactiveHandout,
  lessonId,
  routeSegment,
  currentStepId,
  sessionId,
  antiSpoiler = false,
  lockToCurrentStep,
  deepDiveLocked = false,
  unlockedDeepDives,
}: ClassroomHandoutDrawerProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-classroom-stage=""
      data-testid="handout-drawer"
      className="fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.45)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={handout?.title ?? '深读讲义'}
        className="flex h-full w-full max-w-xl flex-col overflow-hidden border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--stage-surface)',
          borderColor: 'var(--stage-border-strong)',
          color: 'var(--stage-ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className="flex items-start justify-between gap-4 border-b px-6 py-4"
          style={{ borderColor: 'var(--stage-border)' }}
        >
          <div className="min-w-0">
            <div
              className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wider uppercase"
              style={{ color: 'var(--stage-accent)' }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              深读讲义与完整推导
            </div>
            <h2 className="truncate text-lg font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
              {handout?.title ?? stepTitle}
            </h2>
            {handout?.summary && (
              <p className="mt-1 text-sm" style={{ color: 'var(--stage-ink-muted)' }}>
                {handout.summary}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭讲义抽屉"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors"
            style={{
              borderColor: 'var(--stage-border)',
              color: 'var(--stage-ink-muted)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 select-text">
          {interactiveHandout ? (
            <ClassroomHandoutCompanion
              lessonId={lessonId ?? interactiveHandout.lessonId}
              routeSegment={routeSegment ?? interactiveHandout.routeSegment}
              currentStepId={currentStepId ?? 'step-01'}
              stepTitle={stepTitle}
              interactiveHandout={interactiveHandout}
              fallbackDrawer={handout}
              sessionId={sessionId}
              antiSpoiler={antiSpoiler}
              lockToCurrentStep={lockToCurrentStep}
              deepDiveLocked={deepDiveLocked}
              unlockedDeepDives={unlockedDeepDives}
              isDrawer
            />
          ) : (() => {
            const visibleSections = !handout
              ? []
              : antiSpoiler || deepDiveLocked
                ? handout.sections.filter((sec) => !/解答|答案|参考|自测|冲突|矛盾|极性|代价|前测/.test(sec.title))
                : handout.sections;
            if (visibleSections.length === 0) {
              return (
                <div
                  className="rounded-xl border p-5 text-sm"
                  style={{
                    borderColor: 'var(--stage-border)',
                    backgroundColor: 'var(--stage-surface-elevated)',
                    color: 'var(--stage-ink-muted)',
                  }}
                >
                  本幕核心推导与结论已呈现在主舞台上，防剧透期间相关自测解析将在教师揭晓后解锁。
                </div>
              );
            }
            return visibleSections.map((section) => (
              <section
                key={section.id}
                className="space-y-3 rounded-xl border p-4"
                style={{
                  borderColor: 'var(--stage-border)',
                  backgroundColor: 'var(--stage-bg)',
                }}
              >
                <h3 className="text-base font-semibold" style={{ color: 'var(--stage-ink-strong)' }}>
                  {section.title}
                </h3>
                {section.body && (
                  <p className="text-sm leading-7 whitespace-pre-line" style={{ color: 'var(--stage-ink)' }}>
                    {section.body}
                  </p>
                )}
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="space-y-1.5 pl-4 text-sm leading-6 list-disc" style={{ color: 'var(--stage-ink)' }}>
                    {section.bullets.map((bullet, idx) => (
                      <li key={idx}>{bullet}</li>
                    ))}
                  </ul>
                )}
                {section.formulas && section.formulas.length > 0 && (
                  <div className="space-y-2">
                    {section.formulas.map((formula, idx) => (
                      <HandoutFormula key={idx} latex={formula} />
                    ))}
                  </div>
                )}
                {section.symbols && section.symbols.length > 0 && (
                  <div className="overflow-hidden rounded-lg border" style={{ borderColor: 'var(--stage-border)' }}>
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                          <th className="px-3 py-2 font-semibold">符号</th>
                          <th className="px-3 py-2 font-semibold">物理/工程含义</th>
                          <th className="px-3 py-2 font-semibold">单位</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.symbols.map((sym, idx) => {
                          const rendered = tryRenderGovernedKatex({
                            latex: sym.symbol,
                            displayMode: false,
                            macroProfileId: GOVERNED_KATEX_MACRO_PROFILE_ID,
                            macroProfileHash: GOVERNED_KATEX_MACRO_PROFILE_HASH,
                            theme: 'light',
                          });
                          return (
                            <tr key={idx} className="border-t" style={{ borderColor: 'var(--stage-border)' }}>
                              <td className="px-3 py-2 font-medium">
                                {rendered.ok ? (
                                  <span dangerouslySetInnerHTML={{ __html: rendered.html }} />
                                ) : (
                                  <code>{sym.symbol}</code>
                                )}
                              </td>
                              <td className="px-3 py-2">{sym.meaning}</td>
                              <td className="px-3 py-2 text-xs" style={{ color: 'var(--stage-ink-muted)' }}>
                                {sym.unit ?? '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {section.table && section.table.columns.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border" style={{ borderColor: 'var(--stage-border)' }}>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr style={{ backgroundColor: 'var(--stage-surface-elevated)' }}>
                          {section.table.columns.map((col, idx) => (
                            <th key={idx} className="px-3 py-2 font-semibold">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="border-t" style={{ borderColor: 'var(--stage-border)' }}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3 py-2">{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {section.code && (
                  <pre
                    className="overflow-x-auto rounded-lg p-3.5 font-mono text-xs leading-6"
                    style={{
                      backgroundColor: 'var(--stage-code-bg)',
                      color: 'var(--stage-code-ink)',
                    }}
                  >
                    <code>{section.code.source}</code>
                  </pre>
                )}
              </section>
            ));
          })()}
        </div>
      </aside>
    </div>
  );
}
