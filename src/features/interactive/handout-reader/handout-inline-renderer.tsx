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

type InlineToken =
  | { kind: 'displayMath'; latex: string }
  | { kind: 'inlineMath'; latex: string }
  | { kind: 'code'; code: string }
  | { kind: 'br' }
  | { kind: 'bold'; inner: string }
  | { kind: 'italic'; inner: string }
  | { kind: 'link'; label: string; href: string }
  | { kind: 'text'; text: string };

function findClosingDelimiterOutsideMathAndCode(
  input: string,
  from: number,
  delim: '**' | '*',
): number {
  let i = from;
  while (i < input.length) {
    const ch = input[i];
    if (ch === '\n') return -1;
    if (ch === '\\' && i + 1 < input.length) {
      i += 2;
      continue;
    }
    if (ch === '`') {
      const endCode = input.indexOf('`', i + 1);
      if (endCode !== -1 && !input.slice(i + 1, endCode).includes('\n')) {
        i = endCode + 1;
        continue;
      }
    }
    if (ch === '$') {
      if (input[i + 1] === '$') {
        const endDisp = input.indexOf('$$', i + 2);
        if (endDisp !== -1) {
          i = endDisp + 2;
          continue;
        }
      } else {
        let j = i + 1;
        while (j < input.length && input[j] !== '\n') {
          if (input[j] === '\\' && j + 1 < input.length) {
            j += 2;
            continue;
          }
          if (input[j] === '$') break;
          j += 1;
        }
        if (j < input.length && input[j] === '$') {
          i = j + 1;
          continue;
        }
      }
    }
    if (delim === '**') {
      if (input[i] === '*' && input[i + 1] === '*') {
        return i;
      }
    } else if (input[i] === '*' && input[i + 1] !== '*' && input[i - 1] !== '*') {
      return i;
    }
    i += 1;
  }
  return -1;
}

function tokenizePlainMathMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let i = 0;
  let textStart = 0;

  const flushText = (end: number) => {
    if (end > textStart) {
      tokens.push({ kind: 'text', text: text.slice(textStart, end) });
    }
  };

  while (i < text.length) {
    if (text.startsWith('<!--', i)) {
      const endComment = text.indexOf('-->', i + 4);
      if (endComment !== -1) {
        flushText(i);
        i = endComment + 3;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '<') {
      const brMatch = /^<br\s*\/?>/iu.exec(text.slice(i, i + 12));
      if (brMatch) {
        flushText(i);
        tokens.push({ kind: 'br' });
        i += brMatch[0].length;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '\\' && i + 1 < text.length && '$*|`[]'.includes(text[i + 1]!)) {
      flushText(i);
      tokens.push({ kind: 'text', text: text[i + 1]! });
      i += 2;
      textStart = i;
      continue;
    }

    if (text[i] === '$' && text[i + 1] === '$') {
      const endDisp = text.indexOf('$$', i + 2);
      if (endDisp !== -1 && endDisp > i + 2) {
        flushText(i);
        tokens.push({ kind: 'displayMath', latex: text.slice(i + 2, endDisp).trim() });
        i = endDisp + 2;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '$') {
      let j = i + 1;
      while (j < text.length && text[j] !== '\n') {
        if (text[j] === '\\' && j + 1 < text.length) {
          j += 2;
          continue;
        }
        if (text[j] === '$') break;
        j += 1;
      }
      if (j < text.length && text[j] === '$' && j > i + 1) {
        flushText(i);
        tokens.push({ kind: 'inlineMath', latex: text.slice(i + 1, j) });
        i = j + 1;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '`') {
      const endCode = text.indexOf('`', i + 1);
      if (endCode !== -1 && endCode > i + 1 && !text.slice(i + 1, endCode).includes('\n')) {
        flushText(i);
        tokens.push({ kind: 'code', code: text.slice(i + 1, endCode) });
        i = endCode + 1;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '*' && text[i + 1] === '*') {
      const closeIdx = findClosingDelimiterOutsideMathAndCode(text, i + 2, '**');
      if (closeIdx !== -1 && closeIdx > i + 2) {
        flushText(i);
        tokens.push({ kind: 'bold', inner: text.slice(i + 2, closeIdx) });
        i = closeIdx + 2;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '*' && text[i + 1] !== '*' && text[i + 1] && !/\s/u.test(text[i + 1]!)) {
      const closeIdx = findClosingDelimiterOutsideMathAndCode(text, i + 1, '*');
      if (closeIdx !== -1 && closeIdx > i + 1 && !/\s/u.test(text[closeIdx - 1]!)) {
        flushText(i);
        tokens.push({ kind: 'italic', inner: text.slice(i + 1, closeIdx) });
        i = closeIdx + 1;
        textStart = i;
        continue;
      }
    }

    if (text[i] === '[') {
      const linkMatch = /^\[([^\]\n]+)\]\(([^)\n]+)\)/u.exec(text.slice(i));
      if (linkMatch) {
        flushText(i);
        tokens.push({ kind: 'link', label: linkMatch[1]!, href: linkMatch[2]! });
        i += linkMatch[0].length;
        textStart = i;
        continue;
      }
    }

    i += 1;
  }

  flushText(text.length);
  return tokens;
}

/**
 * Renders markdown formatting (**bold**, *italic*, `code`, [link](href), `<br>`), strips stray HTML comments,
 * and renders `$...$` / `$$...$$` KaTeX with math-aware delimiter scanning so `**$K^*$**` and `*表（$y_0$）*` parse cleanly.
 */
export function PlainMathMarkdownText({ text }: { text: string }) {
  const tokens = tokenizePlainMathMarkdown(text);

  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'displayMath') {
          return (
            <span key={idx} className="handout-display-math my-4 block w-full overflow-x-auto py-1">
              {renderInlineKatex(tok.latex, true)}
            </span>
          );
        }
        if (tok.kind === 'inlineMath') {
          return (
            <span key={idx} className="mx-0.5 inline-block align-baseline">
              {renderInlineKatex(tok.latex, false)}
            </span>
          );
        }
        if (tok.kind === 'br') {
          return <br key={idx} />;
        }
        if (tok.kind === 'code') {
          return (
            <code
              key={idx}
              className="mx-0.5 rounded px-1.5 py-0.5 font-mono text-[0.88em]"
              style={{
                backgroundColor: 'var(--handout-code-bg, var(--stage-surface-elevated, rgba(148,163,184,0.16)))',
                color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
              }}
            >
              {tok.code}
            </code>
          );
        }
        if (tok.kind === 'bold') {
          return (
            <strong
              key={idx}
              className="font-semibold"
              style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}
            >
              <PlainMathMarkdownText text={tok.inner} />
            </strong>
          );
        }
        if (tok.kind === 'italic') {
          return (
            <em key={idx} className="italic">
              <PlainMathMarkdownText text={tok.inner} />
            </em>
          );
        }
        if (tok.kind === 'link') {
          return (
            <a
              key={idx}
              href={tok.href}
              className="underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
              style={{ color: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              <PlainMathMarkdownText text={tok.label} />
            </a>
          );
        }
        return <React.Fragment key={idx}>{tok.text}</React.Fragment>;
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
