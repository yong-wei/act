'use client';

import Link from 'next/link';
import React, { useEffect, useId, useRef, useState } from 'react';
import { BookOpen, SlidersHorizontal, Sparkles, X } from 'lucide-react';

import { tryRenderGovernedKatex } from '@/lib/governed-math/render-cache';
import {
  GOVERNED_KATEX_MACRO_PROFILE_HASH,
  GOVERNED_KATEX_MACRO_PROFILE_ID,
} from '@/lib/governed-math/types';
import { tokenizeInteractiveInline } from '@/lib/interactive-handout/parser';

export interface HandoutInlineRendererProps {
  text: string;
  onTriggerParam?: (widgetId: string, params: Record<string, number>, label: string) => void;
  onOpenPopover?: (term: string, refLessonId?: string) => void;
}

function renderInlineKatex(latex: string, displayMode: boolean): React.ReactNode {
  const rendered = tryRenderGovernedKatex({
    latex,
    displayMode,
    macroProfileId: GOVERNED_KATEX_MACRO_PROFILE_ID,
    macroProfileHash: GOVERNED_KATEX_MACRO_PROFILE_HASH,
    theme: 'light',
  });
  if (rendered.ok) {
    return <span dangerouslySetInnerHTML={{ __html: rendered.html }} />;
  }
  return <span className="font-mono text-[0.95em]">{latex}</span>;
}

function MathOnlyText({ text }: { text: string }) {
  const mathSplitRe = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/gu;
  const parts = text.split(mathSplitRe);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          return (
            <span key={idx} className="handout-display-math my-4 block w-full overflow-x-auto py-1">
              {renderInlineKatex(part.slice(2, -2).trim(), true)}
            </span>
          );
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          return (
            <span key={idx} className="mx-0.5 inline-block align-baseline">
              {renderInlineKatex(part.slice(1, -1), false)}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

/**
 * Renders basic markdown formatting (**bold**, *italic*, `code`, [link](href)) + $...$ / $$...$$ KaTeX
 * cleanly inside a text chunk, supporting nested math inside **bold** or *italic* spans.
 */
export function PlainMathMarkdownText({ text }: { text: string }) {
  // Outside-in match so `**软弹簧区（$0 < K < 4$）**` is parsed as one bold node containing math
  const tokenRe = /(\$\$[\s\S]+?\$\$|`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\n]+\)|\*[^*\n$]+\*)/gu;
  const parts = text.split(tokenRe);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          return <MathOnlyText key={idx} text={part} />;
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 rounded px-1.5 py-0.5 font-mono text-[0.88em]"
              style={{
                backgroundColor: 'var(--handout-code-bg, var(--stage-surface-elevated, rgba(148,163,184,0.16)))',
                color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
              }}
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
              <MathOnlyText text={part.slice(2, -2)} />
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic">
              <MathOnlyText text={part.slice(1, -1)} />
            </em>
          );
        }
        const linkMatch = /^\[([^\]\n]+)\]\(([^)\n]+)\)$/u.exec(part);
        if (linkMatch) {
          return (
            <a
              key={idx}
              href={linkMatch[2]}
              className="underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
              style={{ color: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              <MathOnlyText text={linkMatch[1]} />
            </a>
          );
        }
        return <MathOnlyText key={idx} text={part} />;
      })}
    </>
  );
}

function InlineTipPopover({
  term,
  body,
  refLessonId,
  onOpenPopover,
}: {
  term: string;
  body: string;
  refLessonId?: string;
  onOpenPopover?: (term: string, refLessonId?: string) => void;
}) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const popoverId = useId();
  const hoverTimerRef = useRef<number | null>(null);
  const isOpen = pinned || hovered;

  useEffect(() => {
    if (!pinned) return;
    const handleOutside = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setPinned(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [pinned]);

  const openTip = () => {
    if (!isOpen) {
      onOpenPopover?.(term, refLessonId);
    }
  };

  return (
    <span
      ref={containerRef}
      className="relative inline"
      onMouseEnter={() => {
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = window.setTimeout(() => {
          openTip();
          setHovered(true);
        }, 120);
      }}
      onMouseLeave={() => {
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = window.setTimeout(() => setHovered(false), 140);
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={popoverId}
        data-testid="handout-inline-tip-trigger"
        onClick={() => {
          const next = !pinned;
          if (next) openTip();
          setPinned(next);
          setHovered(false);
        }}
        className="mx-0.5 inline-flex items-center gap-0.5 rounded-sm px-1 py-0.5 text-left font-medium underline decoration-dashed decoration-2 underline-offset-4 transition-colors"
        style={{
          color: 'var(--handout-accent, var(--stage-accent, #0284c7))',
          backgroundColor: isOpen
            ? 'var(--handout-accent-soft, var(--stage-accent-soft, rgba(14,165,233,0.12)))'
            : 'transparent',
        }}
      >
        <PlainMathMarkdownText text={term} />
        <Sparkles className="ml-0.5 inline h-3 w-3 opacity-75" />
      </button>

      {isOpen && (
        <span
          id={popoverId}
          role="dialog"
          data-testid="handout-inline-tip-popover"
          className="absolute bottom-full left-0 z-40 mb-2 block w-[min(22rem,82vw)] rounded-2xl border p-4 text-left text-[13.5px] leading-6 shadow-xl"
          style={{
            backgroundColor: 'var(--handout-surface, var(--stage-surface, #ffffff))',
            borderColor: 'var(--handout-border-strong, var(--stage-border-strong, #cbd5e1))',
            color: 'var(--handout-ink, var(--stage-ink, #1e293b))',
          }}
        >
          <span className="mb-1.5 flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide"
              style={{ color: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              细节微注 · <PlainMathMarkdownText text={term} />
            </span>
            {pinned && (
              <button
                type="button"
                aria-label="关闭细节微注"
                onClick={(e) => {
                  e.stopPropagation();
                  setPinned(false);
                  setHovered(false);
                }}
                className="rounded p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </span>
          <span className="block">
            <PlainMathMarkdownText text={body} />
          </span>
          {refLessonId && (
            <Link
              href={`/interactive-learning/handouts/${refLessonId}`}
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
              style={{ color: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              回顾前置讲义 {refLessonId} →
            </Link>
          )}
        </span>
      )}
    </span>
  );
}

export function HandoutInlineRenderer({
  text,
  onTriggerParam,
  onOpenPopover,
}: HandoutInlineRendererProps) {
  const segments = tokenizeInteractiveInline(text);

  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <PlainMathMarkdownText key={idx} text={seg.value} />;
        }
        if (seg.kind === 'tip') {
          return (
            <InlineTipPopover
              key={idx}
              term={seg.term}
              body={seg.body}
              refLessonId={seg.refLessonId}
              onOpenPopover={onOpenPopover}
            />
          );
        }
        return (
          <button
            key={idx}
            type="button"
            data-testid={`handout-param-trigger-${seg.widgetId}`}
            onClick={() => onTriggerParam?.(seg.widgetId, seg.params, seg.label)}
            className="mx-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 align-baseline text-[0.9em] font-semibold transition-all hover:scale-[1.02] active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--handout-accent-soft, var(--stage-accent-soft, rgba(14,165,233,0.12)))',
              borderColor: 'var(--handout-accent-border, var(--stage-accent-border, rgba(14,165,233,0.38)))',
              color: 'var(--handout-accent, var(--stage-accent, #0284c7))',
            }}
          >
            <SlidersHorizontal className="h-3 w-3 shrink-0" />
            <span>{seg.label}</span>
          </button>
        );
      })}
    </>
  );
}
