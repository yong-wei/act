'use client';

import { Sparkles } from 'lucide-react';

import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { ArchitectureFlowDiagram } from './architecture-flow-diagram';
import { BlockDiagramStudio } from './block-diagram-studio';
import { InteractiveLessonOverview } from './interactive-lesson-overview';
import { LiveControlPlot } from './live-control-plot';
import { getSurfacePalette, getToneColors } from './math-canvas';
import { SignalFlowMasonStudio } from './signal-flow-mason-studio';
import type { DiagramThemeMode, LiveDiagramSpec, PrecomputedWasmResults } from './types';

export interface LiveDiagramRendererProps {
  diagramRef?: string;
  spec?: LiveDiagramSpec | null;
  title?: string;
  caption?: string;
  theme?: DiagramThemeMode;
  compact?: boolean;
  beatIndex?: number;
  precomputedResults?: PrecomputedWasmResults;
  onJumpToAnchor?: (anchorId: string) => void;
}

export function LiveDiagramRenderer({
  diagramRef,
  spec: directSpec,
  title: overrideTitle,
  caption,
  theme = 'auto',
  compact = false,
  beatIndex,
  precomputedResults,
  onJumpToAnchor,
}: LiveDiagramRendererProps) {
  const spec = directSpec ?? (diagramRef ? getLiveDiagramSpec(diagramRef) : null);
  const pal = getSurfacePalette(theme);
  const cAccent = getToneColors('accent', theme);
  const isPrint = theme === 'print';

  if (!spec) {
    return (
      <div
        className="my-4 rounded-xl border px-4 py-3 text-xs font-mono"
        style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.inkMuted }}
      >
        未找到实时图示定义：{diagramRef ?? 'unknown'}
      </div>
    );
  }

  const displayTitle = overrideTitle ?? spec.title;
  const displayCaption = caption ?? spec.subtitle;

  return (
    <figure
      className={compact ? 'my-3' : 'my-6'}
      data-testid={`handout-diagram-${spec.id}`}
      data-live-diagram-ref={diagramRef ?? spec.id}
    >
      <div
        className="rounded-2xl border p-3.5 sm:p-4"
        style={{
          backgroundColor: pal.surface,
          borderColor: pal.border,
        }}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!isPrint && (
              <span
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: cAccent.soft, color: cAccent.fg }}
              >
                <Sparkles className="h-3 w-3" />
                实时矢量图示
              </span>
            )}
            <span className="text-sm font-bold sm:text-[15px]" style={{ color: pal.inkStrong }}>
              {displayTitle}
            </span>
          </div>
          {!isPrint && spec.subtitle && (
            <span className="text-xs" style={{ color: pal.inkMuted }}>
              {spec.subtitle}
            </span>
          )}
        </div>

        {spec.kind === 'block-diagram' && (
          <BlockDiagramStudio spec={spec} theme={theme} beatIndex={beatIndex} />
        )}
        {spec.kind === 'signal-flow' && (
          <SignalFlowMasonStudio spec={spec} theme={theme} beatIndex={beatIndex} />
        )}
        {spec.kind === 'live-plot' && (
          <LiveControlPlot spec={spec} theme={theme} precomputedResults={precomputedResults} />
        )}
        {spec.kind === 'architecture-flow' && (
          <ArchitectureFlowDiagram spec={spec} theme={theme} beatIndex={beatIndex} />
        )}
        {spec.kind === 'interactive-overview' && (
          <InteractiveLessonOverview spec={spec} theme={theme} onJumpToAnchor={onJumpToAnchor} />
        )}
      </div>

      {displayCaption && (
        <figcaption
          className="mt-2 text-center text-xs leading-5"
          style={{ color: pal.inkMuted }}
        >
          {displayCaption}
        </figcaption>
      )}
    </figure>
  );
}
