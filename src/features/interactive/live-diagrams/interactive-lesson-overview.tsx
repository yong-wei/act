'use client';

import { useState } from 'react';
import { ArrowUpRight, Compass } from 'lucide-react';

import { getSurfacePalette, getToneColors, KatexFormula } from './math-canvas';
import type { DiagramThemeMode, InteractiveOverviewSpec } from './types';

export function InteractiveLessonOverview({
  spec,
  theme = 'auto',
  onJumpToAnchor,
}: {
  spec: InteractiveOverviewSpec;
  theme?: DiagramThemeMode;
  onJumpToAnchor?: (anchorId: string) => void;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';
  const [activeCardId, setActiveCardId] = useState<string | null>(spec.cards[0]?.id ?? null);

  return (
    <div
      className="space-y-4 rounded-2xl border p-4 sm:p-5"
      data-testid={`live-overview-${spec.id}`}
      style={{ backgroundColor: pal.bg, borderColor: pal.border }}
    >
      {/* Hub Banner */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
        style={{
          backgroundColor: pal.surface,
          borderColor: getToneColors('accent', theme).border,
        }}
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: getToneColors('accent', theme).fg }}>
            <Compass className="h-3.5 w-3.5" />
            单元 {spec.lessonId} · 互动知识总览
          </div>
          <h4 className="text-base font-bold" style={{ color: pal.inkStrong }}>
            {spec.hubTitle}
          </h4>
          <p className="text-xs" style={{ color: pal.inkMuted }}>
            {spec.hubSubtitle}
          </p>
        </div>

        <div
          className="rounded-xl border px-3.5 py-2 text-sm font-bold"
          style={{
            backgroundColor: getToneColors('accent', theme).soft,
            borderColor: getToneColors('accent', theme).border,
            color: getToneColors('accent', theme).fg,
          }}
        >
          <KatexFormula latex={spec.hubFormulaLatex} />
        </div>
      </div>

      {/* Interactive Quadrant Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {spec.cards.map((card) => {
          const c = getToneColors(card.tone, theme);
          const isSelected = !isPrint && activeCardId === card.id;
          return (
            <div
              key={card.id}
              onClick={isPrint ? undefined : () => setActiveCardId(card.id)}
              className="flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 transition"
              style={{
                cursor: isPrint ? 'default' : 'pointer',
                backgroundColor: isSelected ? c.soft : pal.surface,
                borderTopColor: isSelected ? c.border : pal.border,
                borderRightColor: isSelected ? c.border : pal.border,
                borderBottomColor: isSelected ? c.border : pal.border,
                borderLeftWidth: '4px',
                borderLeftColor: c.fg,
              }}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: c.soft, color: c.fg }}
                  >
                    {card.tag}
                  </span>
                  <span
                    className="rounded-md border px-2 py-0.5 text-xs font-semibold"
                    style={{ backgroundColor: pal.surface, borderColor: pal.border, color: c.fg }}
                  >
                    <KatexFormula latex={card.formulaLatex} />
                  </span>
                </div>

                <h5 className="text-sm font-bold" style={{ color: pal.inkStrong }}>
                  {card.title}
                </h5>
                <p className="text-xs leading-5" style={{ color: pal.ink }}>
                  {card.summary}
                </p>

                <ul className="space-y-1 text-xs leading-5" style={{ color: pal.inkMuted }}>
                  {card.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span style={{ color: c.fg }}>•</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {!isPrint && card.anchorId && onJumpToAnchor && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToAnchor(card.anchorId!);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition hover:opacity-80"
                    style={{ color: c.fg }}
                  >
                    回到正文章节
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
