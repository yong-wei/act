'use client';

import { useCallback, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';

import { getSurfacePalette, getToneColors, KatexFormula, LiveDiagramCanvas } from './math-canvas';
import type {
  BlockDiagramSpec,
  BlockEdgeSpec,
  BlockNodeSpec,
  BlockReductionStep,
  BlockSwitchVariant,
  DiagramMathAnchor,
  DiagramThemeMode,
  JunctionNodeSpec,
} from './types';

export function resolveVisibleBlockElements(
  spec: BlockDiagramSpec,
  activeVariant: BlockSwitchVariant | null,
  effectiveReductionStep: BlockReductionStep | null,
): {
  visibleBlocks: BlockNodeSpec[];
  visibleEdges: BlockEdgeSpec[];
  visibleJunctions: JunctionNodeSpec[];
} {
  const hiddenB = new Set<string>([
    ...(activeVariant?.hiddenBlockIds ?? []),
    ...(effectiveReductionStep?.hiddenBlockIds ?? []),
  ]);
  const hiddenE = new Set<string>([
    ...(activeVariant?.hiddenEdgeIds ?? []),
    ...(effectiveReductionStep?.hiddenEdgeIds ?? []),
  ]);
  const hiddenJ = new Set<string>([
    ...(activeVariant?.hiddenJunctionIds ?? []),
    ...(effectiveReductionStep?.hiddenJunctionIds ?? []),
  ]);

  return {
    visibleBlocks: [
      ...spec.blocks.filter((b) => !hiddenB.has(b.id)),
      ...(activeVariant?.extraBlocks ?? []).filter((b) => !hiddenB.has(b.id)),
      ...(effectiveReductionStep?.extraBlocks ?? []),
    ],
    visibleEdges: [
      ...spec.edges.filter((e) => !hiddenE.has(e.id)),
      ...(activeVariant?.extraEdges ?? []).filter((e) => !hiddenE.has(e.id)),
      ...(effectiveReductionStep?.extraEdges ?? []),
    ],
    visibleJunctions: [
      ...spec.junctions.filter((j) => !hiddenJ.has(j.id)),
      ...(activeVariant?.extraJunctions ?? []).filter((j) => !hiddenJ.has(j.id)),
    ],
  };
}

function pointsToSvgPath(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  return points.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

function edgeMidpoint(points: Array<[number, number]>): [number, number] {
  if (points.length === 0) return [0, 0];
  if (points.length === 1) return points[0]!;
  if (points.length === 2) {
    return [(points[0]![0] + points[1]![0]) / 2, (points[0]![1] + points[1]![1]) / 2];
  }
  const mid = points[Math.floor(points.length / 2)]!;
  return mid;
}

export function BlockDiagramStudio({
  spec,
  theme = 'auto',
  beatIndex,
}: {
  spec: BlockDiagramSpec;
  theme?: DiagramThemeMode;
  beatIndex?: number;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';

  const [activeTraceId, setActiveTraceId] = useState<string | null>(null);
  const [reductionIdx, setReductionIdx] = useState<number>(0);
  const [variantId, setVariantId] = useState<string | null>(
    spec.switchVariants && spec.switchVariants.length > 0 ? spec.switchVariants[0]!.id : null,
  );
  const [clickedBlockId, setClickedBlockId] = useState<string | null>(null);

  const activeVariant = useMemo(
    () => spec.switchVariants?.find((v) => v.id === variantId) ?? null,
    [spec.switchVariants, variantId],
  );

  const visibleReductionSteps = useMemo(
    () => spec.reductionSteps?.filter((rs) => !rs.variantId || rs.variantId === variantId) ?? [],
    [spec.reductionSteps, variantId],
  );

  // If no manual trace/reduction selection has been made and classroom beatIndex changes, sync subtly
  const effectiveReductionStep = useMemo(() => {
    if (visibleReductionSteps.length === 0) return null;
    if (isPrint) return visibleReductionSteps[0]!;
    if (reductionIdx > 0) return visibleReductionSteps[Math.min(reductionIdx - 1, visibleReductionSteps.length - 1)]!;
    if (typeof beatIndex === 'number' && beatIndex > 0 && !activeTraceId) {
      const idx = Math.min(beatIndex - 1, visibleReductionSteps.length - 1);
      return visibleReductionSteps[idx]!;
    }
    return null;
  }, [activeTraceId, beatIndex, isPrint, reductionIdx, visibleReductionSteps]);

  const activeTrace = useMemo(() => {
    if (!spec.traces || spec.traces.length === 0 || isPrint) return null;
    if (activeTraceId) return spec.traces.find((t) => t.id === activeTraceId) ?? null;
    if (typeof beatIndex === 'number' && !visibleReductionSteps.length) {
      return spec.traces[beatIndex % spec.traces.length] ?? null;
    }
    return null;
  }, [activeTraceId, beatIndex, isPrint, spec.traces, visibleReductionSteps.length]);

  const { visibleBlocks, visibleEdges, visibleJunctions } = useMemo(
    () => resolveVisibleBlockElements(spec, activeVariant, effectiveReductionStep),
    [activeVariant, effectiveReductionStep, spec],
  );

  const hasHighlight = !isPrint && Boolean(activeTrace || effectiveReductionStep?.activeBlockIds?.length || clickedBlockId);
  const isBlockActive = useCallback((id: string) => {
    if (clickedBlockId) return id === clickedBlockId;
    if (activeTrace) return activeTrace.activeBlockIds.includes(id);
    if (effectiveReductionStep?.activeBlockIds?.length) {
      return effectiveReductionStep.activeBlockIds.includes(id);
    }
    return true;
  }, [activeTrace, clickedBlockId, effectiveReductionStep]);
  const isEdgeActive = useCallback((id: string) => {
    if (activeTrace) return activeTrace.activeEdgeIds.includes(id);
    if (effectiveReductionStep?.activeEdgeIds?.length) {
      return effectiveReductionStep.activeEdgeIds.includes(id);
    }
    return true;
  }, [activeTrace, effectiveReductionStep]);

  const anchors: DiagramMathAnchor[] = useMemo(() => {
    const list: DiagramMathAnchor[] = [];
    for (const blk of visibleBlocks) {
      const dimmed = hasHighlight && !isBlockActive(blk.id);
      if (blk.title) {
        list.push({
          id: `blk-title-${blk.id}`,
          x: blk.x + blk.w / 2,
          y: blk.y + (blk.latex ? blk.h * 0.3 : blk.h * 0.5),
          text: blk.title,
          tone: blk.tone ?? 'accent',
          fontSize: 'xs',
          dimmed,
        });
      }
      if (blk.latex) {
        list.push({
          id: `blk-latex-${blk.id}`,
          x: blk.x + blk.w / 2,
          y: blk.y + (blk.title ? blk.h * 0.66 : blk.h * 0.5),
          latex: blk.latex,
          tone: blk.tone ?? 'accent',
          fontSize: blk.title ? 'sm' : 'md',
          dimmed,
        });
      }
    }
    for (const edge of visibleEdges) {
      if (!edge.label && !edge.latex) continue;
      const [mx, my] = edge.labelPos ?? edgeMidpoint(edge.points);
      list.push({
        id: `edge-${edge.id}`,
        x: mx,
        y: my,
        text: edge.label,
        latex: edge.latex,
        tone: edge.tone ?? 'neutral',
        fontSize: 'xs',
        pill: true,
        dimmed: hasHighlight && !isEdgeActive(edge.id),
      });
    }
    return list;
  }, [hasHighlight, visibleBlocks, visibleEdges, isBlockActive, isEdgeActive]);

  const activeFormula =
    effectiveReductionStep?.formulaLatex ??
    activeVariant?.formulaLatex ??
    activeTrace?.formulaLatex ??
    spec.formulaBannerLatex;

  const activeDescription =
    (clickedBlockId && visibleBlocks.find((b) => b.id === clickedBlockId)?.subLabel) ||
    effectiveReductionStep?.description ||
    activeVariant?.description ||
    activeTrace?.description;

  const toneKeys = ['accent', 'amber', 'stable', 'unstable', 'violet', 'neutral'] as const;

  return (
    <div className="space-y-3" data-testid={`live-block-diagram-${spec.id}`}>
      {/* Interactive Mode Controls (hidden in static PDF print mode) */}
      {!isPrint && (spec.switchVariants?.length || visibleReductionSteps.length || spec.traces?.length) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {spec.switchVariants?.map((v) => {
              const selected = v.id === variantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVariantId(v.id);
                    setReductionIdx(0);
                    setActiveTraceId(null);
                    setClickedBlockId(null);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-accent, #0284c7)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-accent-soft, rgba(2,132,199,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-accent, #0284c7)' : pal.inkMuted,
                  }}
                >
                  {v.label}
                </button>
              );
            })}

            {visibleReductionSteps.map((rs, idx) => {
              const selected = effectiveReductionStep?.id === rs.id;
              return (
                <button
                  key={rs.id}
                  type="button"
                  onClick={() => {
                    setReductionIdx(idx + 1);
                    setActiveTraceId(null);
                    setClickedBlockId(null);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-stable, #059669)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-stable-soft, rgba(5,150,105,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-stable, #059669)' : pal.inkMuted,
                  }}
                >
                  {rs.label}
                </button>
              );
            })}

            {spec.traces?.map((tr) => {
              const selected = activeTrace?.id === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    setActiveTraceId(selected ? null : tr.id);
                    setClickedBlockId(null);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-amber, #d97706)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-amber-soft, rgba(217,119,6,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-amber, #d97706)' : pal.inkMuted,
                  }}
                >
                  {tr.label}
                </button>
              );
            })}
          </div>

          {(activeTraceId || reductionIdx > 0 || clickedBlockId) && (
            <button
              type="button"
              onClick={() => {
                setActiveTraceId(null);
                setReductionIdx(0);
                setClickedBlockId(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition hover:opacity-80"
              style={{ borderColor: pal.border, color: pal.inkMuted, backgroundColor: pal.surface }}
            >
              <RotateCcw className="h-3 w-3" />
              重置视角
            </button>
          )}
        </div>
      )}

      <LiveDiagramCanvas viewBox={spec.viewBox} theme={theme} anchors={anchors} ariaLabel={spec.title}>
        <defs>
          {toneKeys.map((t) => {
            const c = getToneColors(t, theme);
            return (
              <marker
                key={t}
                id={`bd-arrow-${spec.id}-${t}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill={c.fg} />
              </marker>
            );
          })}
          <pattern id={`bd-grid-${spec.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={pal.gridLine} strokeWidth="1" />
          </pattern>
        </defs>

        <rect x="0" y="0" width={spec.viewBox[0]} height={spec.viewBox[1]} fill={`url(#bd-grid-${spec.id})`} />

        {/* Edges */}
        {visibleEdges.map((edge) => {
          const active = !hasHighlight || isEdgeActive(edge.id);
          const tone = edge.tone ?? 'neutral';
          const c = getToneColors(tone, theme);
          return (
            <path
              key={edge.id}
              d={pointsToSvgPath(edge.points)}
              fill="none"
              stroke={active ? c.fg : pal.borderStrong}
              strokeWidth={active ? 2.5 : 1.7}
              strokeDasharray={edge.dashed ? '6 4' : undefined}
              strokeLinejoin="round"
              opacity={active ? 1 : 0.25}
              markerEnd={edge.noArrow ? undefined : `url(#bd-arrow-${spec.id}-${tone})`}
            />
          );
        })}

        {/* Junctions (summing / takeoff) */}
        {visibleJunctions.map((jn) => {
          const active = !activeTrace?.activeJunctionIds || activeTrace.activeJunctionIds.includes(jn.id);
          if (jn.kind === 'branch') {
            return (
              <circle
                key={jn.id}
                cx={jn.x}
                cy={jn.y}
                r={5.5}
                fill={pal.inkStrong}
                opacity={active ? 1 : 0.28}
              />
            );
          }
          return (
            <g key={jn.id} opacity={active ? 1 : 0.3}>
              <circle
                cx={jn.x}
                cy={jn.y}
                r={17}
                fill={pal.surface}
                stroke={pal.borderStrong}
                strokeWidth="2.4"
              />
              <line x1={jn.x - 10} y1={jn.y - 10} x2={jn.x + 10} y2={jn.y + 10} stroke={pal.border} strokeWidth="1.3" />
              <line x1={jn.x + 10} y1={jn.y - 10} x2={jn.x - 10} y2={jn.y + 10} stroke={pal.border} strokeWidth="1.3" />
              {jn.signs?.map((s, idx) => (
                <text
                  key={idx}
                  x={jn.x + s.dx}
                  y={jn.y + s.dy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="15"
                  fontWeight="800"
                  fill={s.sign === '-' ? getToneColors('unstable', theme).fg : getToneColors('stable', theme).fg}
                >
                  {s.sign}
                </text>
              ))}
            </g>
          );
        })}

        {/* Blocks */}
        {visibleBlocks.map((blk) => {
          const active = !hasHighlight || isBlockActive(blk.id);
          const c = getToneColors(blk.tone ?? 'accent', theme);
          return (
            <g
              key={blk.id}
              onClick={isPrint ? undefined : () => setClickedBlockId(clickedBlockId === blk.id ? null : blk.id)}
              style={{ cursor: isPrint ? 'default' : 'pointer' }}
              opacity={active ? 1 : 0.28}
            >
              <rect
                x={blk.x}
                y={blk.y}
                width={blk.w}
                height={blk.h}
                rx="12"
                fill={pal.surface}
                stroke={c.border}
                strokeWidth={clickedBlockId === blk.id ? 3.2 : 2.3}
              />
              <rect
                x={blk.x}
                y={blk.y}
                width={blk.w}
                height={Math.min(8, blk.h * 0.14)}
                rx="4"
                fill={c.soft}
              />
            </g>
          );
        })}
      </LiveDiagramCanvas>

      {(activeFormula || activeDescription) && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm"
          style={{
            backgroundColor: pal.surfaceElevated,
            borderColor: pal.border,
            color: pal.ink,
          }}
        >
          {activeDescription && <span className="font-medium leading-6">{activeDescription}</span>}
          {activeFormula && (
            <span className="rounded-lg border px-2.5 py-1 font-semibold" style={{ backgroundColor: pal.surface, borderColor: pal.border, color: pal.inkStrong }}>
              <KatexFormula latex={activeFormula} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
