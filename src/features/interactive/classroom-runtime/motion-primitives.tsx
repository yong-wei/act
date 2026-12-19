'use client';

import type { ReactNode } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m } from 'motion/react';

import type {
  StageFormulaColorRole,
  StageFormulaLine,
  StageFormulaToken,
} from '@/lib/interactive-lesson-manifest';
import { tryRenderGovernedKatex } from '@/lib/governed-math/render-cache';
import {
  GOVERNED_KATEX_MACRO_PROFILE_HASH,
  GOVERNED_KATEX_MACRO_PROFILE_ID,
} from '@/lib/governed-math/types';

export const STAGE_SPRING = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const STAGE_EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Root motion provider for Classroom 2.0.
 * Loads only `domMax` (layout / shared-element Magic Move) lazily and honors system reducedMotion.
 */
export function ClassroomMotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={STAGE_SPRING}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

export interface MagicMoveRegionProps {
  regionId: string;
  visible?: boolean;
  scaleRole?: 'focus' | 'normal' | 'anchor';
  dimmed?: boolean;
  highlighted?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Spatial choreography container powered by Motion `layoutId`.
 * Smoothly scales, repositions, highlights, or dims stage regions across beats
 * (Keynote Magic Move feel in native HTML).
 */
export function MagicMoveRegion({
  regionId,
  visible = true,
  scaleRole = 'normal',
  dimmed = false,
  highlighted = false,
  className = '',
  children,
}: MagicMoveRegionProps) {
  if (!visible) return null;

  const targetScale = scaleRole === 'anchor' ? 0.96 : 1;
  const targetOpacity = dimmed ? 0.34 : 1;

  return (
    <m.div
      layout
      layoutId={`stage-region-${regionId}`}
      data-magic-region={regionId}
      data-scale-role={scaleRole}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{
        opacity: targetOpacity,
        y: 0,
        scale: targetScale,
      }}
      exit={{ opacity: 0, y: -14, scale: 0.96 }}
      transition={{
        layout: STAGE_SPRING,
        opacity: { duration: 0.32, ease: STAGE_EASE_OUT },
        y: { duration: 0.38, ease: STAGE_EASE_OUT },
        scale: STAGE_SPRING,
      }}
      className={`${highlighted ? 'classroom-stage-surface-focus' : 'classroom-stage-surface'} rounded-2xl transition-colors duration-300 ${className}`}
    >
      {children}
    </m.div>
  );
}

export interface BeatTextRevealProps {
  id: string;
  visible?: boolean;
  active?: boolean;
  dimmed?: boolean;
  delay?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Beat-synchronized typographic entrance with subtle upward lift and non-focus dimming.
 */
export function BeatTextReveal({
  id,
  visible = true,
  active = false,
  dimmed = false,
  delay = 0,
  className = '',
  children,
}: BeatTextRevealProps) {
  const beatStateAttr = active ? 'active' : dimmed ? 'dimmed' : 'normal';
  return (
    <AnimatePresence mode="popLayout">
      {visible && (
        <m.div
          key={id}
          layout="position"
          data-beat-block={id}
          data-beat-state={beatStateAttr}
          initial={{ opacity: 0, y: 12 }}
          animate={{
            opacity: dimmed ? 0.32 : 1,
            y: 0,
            scale: dimmed ? 0.985 : 1,
          }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, delay, ease: STAGE_EASE_OUT }}
          className={`transition-colors duration-300 ${
            active
              ? 'classroom-stage-surface-focus'
              : 'classroom-stage-surface'
          } ${className}`}
          style={{
            boxShadow: active
              ? 'inset 4px 0 0 0 var(--stage-accent), var(--stage-shadow-focus)'
              : undefined,
          }}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}

const ROLE_BG: Record<StageFormulaColorRole, string> = {
  known: 'var(--stage-accent-soft)',
  transform: 'var(--stage-amber-soft)',
  cancel: 'var(--stage-unstable-soft)',
  target: 'var(--stage-violet-soft)',
  result: 'var(--stage-stable-soft)',
};

const ROLE_BORDER: Record<StageFormulaColorRole, string> = {
  known: 'var(--stage-accent-border)',
  transform: 'var(--stage-amber-border)',
  cancel: 'var(--stage-unstable-border)',
  target: 'var(--stage-violet)',
  result: 'var(--stage-stable-border)',
};

function RenderKatexToken({ latex, displayMode = false }: { latex: string; displayMode?: boolean }) {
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
  return <span className="font-mono">{latex}</span>;
}

function FormulaTokenChip({
  token,
  lineActive,
}: {
  token: StageFormulaToken;
  lineActive: boolean;
}) {
  const role = token.colorRole;
  const isFocus = token.emphasis === 'focus' || (lineActive && Boolean(role));
  const isMuted = token.emphasis === 'muted';

  return (
    <m.span
      layout
      layoutId={`formula-token-${token.id}`}
      data-formula-token={token.id}
      data-role={role}
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: isMuted ? 0.42 : 1,
        y: 0,
      }}
      exit={{ opacity: 0 }}
      transition={STAGE_SPRING}
      className="classroom-stage-formula-token relative box-border inline-flex max-w-full shrink-0 items-center rounded-lg px-3 py-1.5 text-[1.85rem] leading-tight font-medium"
      style={{
        backgroundColor: role && isFocus ? ROLE_BG[role] : 'transparent',
        border: role && isFocus ? `1.5px solid ${ROLE_BORDER[role]}` : '1.5px solid transparent',
        boxShadow: role && isFocus ? '0 2px 10px -2px rgba(15, 23, 42, 0.14)' : 'none',
      }}
    >
      <RenderKatexToken latex={token.latex} />
      {token.strikeThrough && (
        <m.span
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.42, ease: STAGE_EASE_OUT }}
          className="pointer-events-none absolute inset-x-1 top-1/2 h-[3px] origin-left -rotate-6 rounded-full"
          style={{ backgroundColor: 'var(--stage-formula-cancel)' }}
        />
      )}
    </m.span>
  );
}

export interface FormulaAssemblyStageProps {
  title?: string;
  lines: StageFormulaLine[];
  visibleLineIds?: Set<string> | null;
  activeLineId?: string | null;
  className?: string;
}

/**
 * Manim-style progressive KaTeX formula assembly theater.
 * Individual algebraic tokens carry `layoutId` so shared terms physically fly,
 * scale, shift semantic color roles, or cancel with an animated diagonal strike.
 */
export function FormulaAssemblyStage({
  title,
  lines,
  visibleLineIds,
  activeLineId,
  className = '',
}: FormulaAssemblyStageProps) {
  const listedIds = visibleLineIds && visibleLineIds.size > 0
    ? Array.from(visibleLineIds)
    : [];
  const lastListedId = listedIds.length > 0 ? listedIds[listedIds.length - 1] : undefined;
  const resolvedActiveLineId = activeLineId ?? lastListedId ?? lines[lines.length - 1]?.id ?? null;

  return (
    <div
      data-testid="formula-assembly-stage"
      className={`flex h-full flex-col justify-center gap-4 px-8 py-6 ${className}`}
    >
      {title && (
        <div
          className="text-[20px] font-bold tracking-wider uppercase"
          style={{ color: 'var(--stage-accent)' }}
        >
          <StageRichText text={title} />
        </div>
      )}
      <div className="flex flex-col gap-3.5">
        <AnimatePresence mode="popLayout">
          {lines.map((line) => {
            const isActive = line.id === resolvedActiveLineId;

            return (
              <m.div
                key={line.id}
                layout
                data-formula-line={line.id}
                data-formula-active={isActive ? 'true' : 'false'}
                initial={{ opacity: 0, y: 14, scale: 0.985 }}
                animate={{
                  opacity: isActive ? 1 : 0.34,
                  y: 0,
                  scale: isActive ? 1 : 0.985,
                }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                transition={STAGE_SPRING}
                className="flex flex-col gap-2 rounded-2xl px-6 py-3.5"
                style={{
                  backgroundColor: isActive
                    ? 'var(--stage-surface)'
                    : 'var(--stage-surface-elevated)',
                  border: isActive
                    ? '2px solid var(--stage-accent)'
                    : '1.5px solid var(--stage-border)',
                  boxShadow: isActive
                    ? 'inset 5px 0 0 0 var(--stage-accent), var(--stage-shadow-focus)'
                    : 'none',
                }}
              >
                <div className="flex items-center justify-between gap-4">
                  {line.label && (
                    <span
                      className="rounded-md px-3 py-1 text-[19px] font-bold"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--stage-accent-soft)'
                          : 'var(--stage-surface-muted)',
                        color: isActive ? 'var(--stage-accent)' : 'var(--stage-ink-muted)',
                      }}
                    >
                      {line.label}
                    </span>
                  )}
                  {line.note && (
                    <span className="text-[19px] font-semibold" style={{ color: 'var(--stage-ink-muted)' }}>
                      <StageRichText text={line.note} />
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-1">
                  {line.tokens.map((token) => (
                    <FormulaTokenChip key={token.id} token={token} lineActive={isActive} />
                  ))}
                </div>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface CodeWalkthroughStageProps {
  title?: string;
  language?: string;
  source: string;
  highlightLines?: Set<number>;
  caption?: string;
  className?: string;
}

/**
 * Spotlight code walkthrough panel (≤ 12 visible lines recommended on 16:9 stage).
 * Active lines illuminate with a luminous accent bar while context lines smoothly dim.
 */
export function CodeWalkthroughStage({
  title,
  language = 'MATLAB',
  source,
  highlightLines,
  caption,
  className = '',
}: CodeWalkthroughStageProps) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const hasHighlight = Boolean(highlightLines && highlightLines.size > 0);
  const dense = lines.length >= 10;

  return (
    <div
      data-testid="code-walkthrough-stage"
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border ${className}`}
      style={{
        backgroundColor: 'var(--stage-code-bg)',
        borderColor: 'var(--stage-border-strong)',
        color: 'var(--stage-code-ink)',
      }}
    >
      <div
        className="flex shrink-0 items-center justify-between border-b px-5 py-2.5"
        style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-[19px] font-bold tracking-wide text-slate-200">
            {title ?? '代码演进'}
          </span>
        </div>
        <span className="rounded-md bg-sky-500/20 px-3 py-1 font-mono text-[18px] font-bold text-sky-300">
          {language}
        </span>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-3 font-mono ${
          dense ? 'gap-0.5 py-2 text-[15.5px] leading-6' : 'gap-1.5 py-4 text-[21px] leading-10'
        }`}
      >
        {lines.map((lineText, idx) => {
          const lineNumber = idx + 1;
          const isHighlighted = !hasHighlight || highlightLines!.has(lineNumber);
          return (
            <m.div
              key={lineNumber}
              layout
              data-code-line={lineNumber}
              data-code-highlighted={isHighlighted ? 'true' : 'false'}
              animate={{
                opacity: isHighlighted ? 1 : 0.28,
                x: hasHighlight && isHighlighted ? 4 : 0,
              }}
              transition={{ duration: 0.28, ease: STAGE_EASE_OUT }}
              className="flex min-w-0 items-baseline rounded-lg px-2.5 py-0.5"
              style={{
                backgroundColor:
                  hasHighlight && isHighlighted
                    ? 'var(--stage-code-highlight-bg)'
                    : 'transparent',
                borderLeft:
                  hasHighlight && isHighlighted
                    ? '4px solid var(--stage-code-highlight-bar)'
                    : '4px solid transparent',
              }}
            >
              <span className={`mr-3 w-6 shrink-0 select-none text-right text-slate-400 ${dense ? 'text-[14px]' : 'text-[19px]'}`}>
                {lineNumber}
              </span>
              <span className="min-w-0 whitespace-pre-wrap break-all">{lineText || ' '}</span>
            </m.div>
          );
        })}
      </div>

      {caption && (
        <div
          className="shrink-0 border-t px-5 py-2.5 text-[18px] leading-snug font-medium text-sky-200"
          style={{ borderColor: 'rgba(148, 163, 184, 0.2)' }}
        >
          {caption}
        </div>
      )}
    </div>
  );
}

/**
 * Inline governed KaTeX & bold helper for stage prose (handles $...$ inline formulas,
 * **bold**, and nested inline formulas inside **bold $...$**).
 */
export function StageRichText({ text, className = '' }: { text: string; className?: string }) {
  const renderMathSegments = (segment: string, keyPrefix: string) => {
    const mathParts = segment.split(/(\$[^$]+\$)/g);
    return mathParts.map((part, mIdx) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        return <RenderKatexToken key={`${keyPrefix}-m-${mIdx}`} latex={part.slice(1, -1)} />;
      }
      return <span key={`${keyPrefix}-t-${mIdx}`}>{part}</span>;
    });
  };

  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className={className}>
      {boldParts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={`b-${idx}`} style={{ color: 'var(--stage-ink-strong)' }}>
              {renderMathSegments(part.slice(2, -2), `b-${idx}`)}
            </strong>
          );
        }
        return <span key={`p-${idx}`}>{renderMathSegments(part, `p-${idx}`)}</span>;
      })}
    </span>
  );
}
