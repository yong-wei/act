'use client';

import type { CSSProperties, ReactNode } from 'react';
import { tryRenderGovernedKatex } from '@/lib/governed-math/render-cache';
import {
  GOVERNED_KATEX_MACRO_PROFILE_HASH,
  GOVERNED_KATEX_MACRO_PROFILE_ID,
} from '@/lib/governed-math/types';
import type { DiagramMathAnchor, DiagramThemeMode, DiagramTone } from './types';

export interface ResolvedToneColors {
  fg: string;
  soft: string;
  border: string;
}

export function getToneColors(tone: DiagramTone = 'accent', theme: DiagramThemeMode = 'auto'): ResolvedToneColors {
  if (theme === 'print') {
    switch (tone) {
      case 'amber':
        return { fg: '#b45309', soft: '#fef3c7', border: '#d97706' };
      case 'stable':
        return { fg: '#047857', soft: '#d1fae5', border: '#059669' };
      case 'unstable':
        return { fg: '#b91c1c', soft: '#fee2e2', border: '#dc2626' };
      case 'violet':
        return { fg: '#6d28d9', soft: '#ede9fe', border: '#7c3aed' };
      case 'neutral':
        return { fg: '#334155', soft: '#f1f5f9', border: '#94a3b8' };
      case 'accent':
      default:
        return { fg: '#0369a1', soft: '#e0f2fe', border: '#0284c7' };
    }
  }

  switch (tone) {
    case 'amber':
      return { fg: 'var(--stage-amber, #d97706)', soft: 'var(--stage-amber-soft, rgba(217,119,6,0.12))', border: 'var(--stage-amber-border, rgba(217,119,6,0.4))' };
    case 'stable':
      return { fg: 'var(--stage-stable, #059669)', soft: 'var(--stage-stable-soft, rgba(5,150,105,0.12))', border: 'var(--stage-stable-border, rgba(5,150,105,0.4))' };
    case 'unstable':
      return { fg: 'var(--stage-unstable, #dc2626)', soft: 'var(--stage-unstable-soft, rgba(220,38,38,0.12))', border: 'var(--stage-unstable-border, rgba(220,38,38,0.4))' };
    case 'violet':
      return { fg: 'var(--stage-violet, #6d28d9)', soft: 'var(--stage-violet-soft, rgba(109,40,217,0.12))', border: 'var(--stage-violet, #7c3aed)' };
    case 'neutral':
      return { fg: 'var(--stage-ink-muted, #475569)', soft: 'var(--stage-surface-elevated, #f1f5f9)', border: 'var(--stage-border-strong, rgba(15,23,42,0.25))' };
    case 'accent':
    default:
      return { fg: 'var(--stage-accent, #0284c7)', soft: 'var(--stage-accent-soft, rgba(2,132,199,0.12))', border: 'var(--stage-accent-border, rgba(2,132,199,0.4))' };
  }
}

export function getSurfacePalette(theme: DiagramThemeMode = 'auto') {
  if (theme === 'print') {
    return {
      bg: '#ffffff',
      surface: '#ffffff',
      surfaceElevated: '#f8fafc',
      border: '#cbd5e1',
      borderStrong: '#64748b',
      gridLine: 'rgba(15, 23, 42, 0.055)',
      gridMajor: 'rgba(15, 23, 42, 0.11)',
      ink: '#0f172a',
      inkStrong: '#020617',
      inkMuted: '#475569',
      inkSubtle: '#64748b',
    };
  }
  return {
    bg: 'var(--stage-bg, #f8fafc)',
    surface: 'var(--stage-surface, #ffffff)',
    surfaceElevated: 'var(--stage-surface-elevated, #f1f5f9)',
    border: 'var(--stage-border, rgba(15,23,42,0.14))',
    borderStrong: 'var(--stage-border-strong, rgba(15,23,42,0.28))',
    gridLine: 'var(--stage-grid-line, rgba(15,23,42,0.045))',
    gridMajor: 'var(--stage-grid-major, rgba(15,23,42,0.09))',
    ink: 'var(--stage-ink, #0f172a)',
    inkStrong: 'var(--stage-ink-strong, #020617)',
    inkMuted: 'var(--stage-ink-muted, #475569)',
    inkSubtle: 'var(--stage-ink-subtle, #64748b)',
  };
}

export function KatexFormula({
  latex,
  displayMode = false,
  className = '',
  style,
}: {
  latex: string;
  displayMode?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const rendered = tryRenderGovernedKatex({
    latex,
    displayMode,
    macroProfileId: GOVERNED_KATEX_MACRO_PROFILE_ID,
    macroProfileHash: GOVERNED_KATEX_MACRO_PROFILE_HASH,
    theme: 'light',
  });
  if (rendered.ok) {
    return (
      <span
        className={`live-diagram-katex ${className}`}
        style={style}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }
  return (
    <span className={`font-mono text-xs ${className}`} style={style}>
      {latex}
    </span>
  );
}

const FONT_SIZE_CLASS: Record<NonNullable<DiagramMathAnchor['fontSize']>, string> = {
  xs: 'text-[11px] sm:text-[12px]',
  sm: 'text-[12px] sm:text-[13.5px]',
  md: 'text-[13.5px] sm:text-[15px]',
  lg: 'text-[15px] sm:text-[17px]',
};

/**
 * Vector SVG geometry paired with percentage-positioned HTML KaTeX overlay.
 * Explicitly avoids SVG <foreignObject> so formulas stay razor-sharp in Safari, dark mode,
 * browser print preview, and Playwright vector PDF export.
 */
export function LiveDiagramCanvas({
  viewBox,
  theme = 'auto',
  anchors = [],
  children,
  svgProps,
  ariaLabel,
}: {
  viewBox: [number, number];
  theme?: DiagramThemeMode;
  anchors?: DiagramMathAnchor[];
  children: ReactNode;
  svgProps?: React.SVGProps<SVGSVGElement>;
  ariaLabel?: string;
}) {
  const [vbW, vbH] = viewBox;
  const pal = getSurfacePalette(theme);

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border select-none"
      style={{
        aspectRatio: `${vbW} / ${vbH}`,
        backgroundColor: pal.bg,
        borderColor: pal.border,
      }}
    >
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="block h-full w-full"
        role="img"
        aria-label={ariaLabel}
        {...svgProps}
      >
        {children}
      </svg>

      {anchors.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {anchors.map((a) => {
            const c = a.tone ? getToneColors(a.tone, theme) : null;
            const leftPct = (a.x / vbW) * 100;
            const topPct = (a.y / vbH) * 100;
            const translateX = a.align === 'left' ? '0%' : a.align === 'right' ? '-100%' : '-50%';
            const fontCls = FONT_SIZE_CLASS[a.fontSize ?? 'sm'];

            return (
              <div
                key={a.id}
                className={`absolute leading-tight whitespace-nowrap transition-opacity duration-200 ${fontCls} ${
                  a.pill ? 'rounded-md border px-1.5 py-0.5 shadow-xs' : ''
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: `translate(${translateX}, -50%)`,
                  opacity: a.dimmed ? 0.25 : 1,
                  color: c ? c.fg : pal.inkStrong,
                  backgroundColor: a.pill ? pal.surface : undefined,
                  borderColor: a.pill ? (c ? c.border : pal.border) : undefined,
                }}
              >
                <span className="inline-flex items-center gap-1 font-semibold">
                  {a.text && <span>{a.text}</span>}
                  {a.latex && <KatexFormula latex={a.latex} />}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
