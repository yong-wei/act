'use client';

import { useCallback, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';

import { getSurfacePalette, getToneColors, KatexFormula, LiveDiagramCanvas } from './math-canvas';
import type { ArchitectureFlowSpec, DiagramMathAnchor, DiagramThemeMode } from './types';

export function ArchitectureFlowDiagram({
  spec,
  theme = 'auto',
  beatIndex,
}: {
  spec: ArchitectureFlowSpec;
  theme?: DiagramThemeMode;
  beatIndex?: number;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [scenarioId, setScenarioId] = useState<string | null>(null);

  const activeScenario = useMemo(() => {
    if (!spec.scenarios || spec.scenarios.length === 0 || isPrint) return null;
    if (scenarioId) return spec.scenarios.find((s) => s.id === scenarioId) ?? null;
    if (typeof beatIndex === 'number') return spec.scenarios[beatIndex % spec.scenarios.length] ?? null;
    return null;
  }, [beatIndex, isPrint, scenarioId, spec.scenarios]);

  const hasHighlight = Boolean(selectedNodeId || activeScenario);
  const isNodeActive = useCallback((id: string) => {
    if (selectedNodeId) return id === selectedNodeId;
    if (activeScenario) return activeScenario.activeNodeIds.includes(id);
    return true;
  }, [activeScenario, selectedNodeId]);
  const isEdgeActive = useCallback((id: string) => {
    if (activeScenario) return activeScenario.activeEdgeIds.includes(id);
    return !selectedNodeId;
  }, [activeScenario, selectedNodeId]);

  const anchors: DiagramMathAnchor[] = useMemo(() => {
    const list: DiagramMathAnchor[] = [];
    for (const lane of spec.lanes ?? []) {
      list.push({
        id: `lane-${lane.label}`,
        x: 22,
        y: lane.y + 18,
        text: lane.label,
        tone: lane.tone ?? 'neutral',
        align: 'left',
        fontSize: 'xs',
      });
    }
    for (const n of spec.nodes) {
      const dimmed = hasHighlight && !isNodeActive(n.id);
      list.push({
        id: `an-t-${n.id}`,
        x: n.x + n.w / 2,
        y: n.y + (n.latex ? n.h * 0.32 : n.h * 0.5),
        text: n.title,
        tone: n.tone ?? 'accent',
        fontSize: 'xs',
        dimmed,
      });
      if (n.latex) {
        list.push({
          id: `an-l-${n.id}`,
          x: n.x + n.w / 2,
          y: n.y + n.h * 0.68,
          latex: n.latex,
          tone: n.tone ?? 'accent',
          fontSize: 'xs',
          dimmed,
        });
      }
    }
    for (const e of spec.edges) {
      if (!e.label && !e.latex) continue;
      const pts = e.points;
      const mid = pts[Math.floor(pts.length / 2)] ?? [0, 0];
      const [lx, ly] = e.labelPos ?? mid;
      list.push({
        id: `ae-${e.id}`,
        x: lx,
        y: ly,
        text: e.label,
        latex: e.latex,
        tone: e.tone ?? 'neutral',
        fontSize: 'xs',
        pill: true,
        dimmed: hasHighlight && !isEdgeActive(e.id),
      });
    }
    return list;
  }, [hasHighlight, isNodeActive, isEdgeActive, spec.edges, spec.lanes, spec.nodes]);

  const activeNode = spec.nodes.find((n) => n.id === selectedNodeId);
  const detailText = activeNode?.detail ?? activeScenario?.description;
  const detailFormula = activeNode?.latex ?? activeScenario?.highlightFormulaLatex;
  const toneKeys = ['accent', 'amber', 'stable', 'unstable', 'violet', 'neutral'] as const;

  return (
    <div className="space-y-3" data-testid={`live-arch-${spec.id}`}>
      {!isPrint && (spec.scenarios?.length || selectedNodeId) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {spec.scenarios?.map((sc) => {
              const selected = activeScenario?.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setScenarioId(selected ? null : sc.id);
                    setSelectedNodeId(null);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-accent, #0284c7)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-accent-soft, rgba(2,132,199,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-accent, #0284c7)' : pal.inkMuted,
                  }}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
          {(scenarioId || selectedNodeId) && (
            <button
              type="button"
              onClick={() => {
                setScenarioId(null);
                setSelectedNodeId(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium"
              style={{ borderColor: pal.border, color: pal.inkMuted, backgroundColor: pal.surface }}
            >
              <RotateCcw className="h-3 w-3" />
              重置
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
                id={`af-arrow-${spec.id}-${t}`}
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
          <pattern id={`af-grid-${spec.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={pal.gridLine} strokeWidth="1" />
          </pattern>
        </defs>

        <rect x="0" y="0" width={spec.viewBox[0]} height={spec.viewBox[1]} fill={`url(#af-grid-${spec.id})`} />

        {(spec.lanes ?? []).map((lane, idx) => {
          const c = getToneColors(lane.tone ?? 'neutral', theme);
          return (
            <rect
              key={idx}
              x={12}
              y={lane.y}
              width={spec.viewBox[0] - 24}
              height={lane.h}
              rx="14"
              fill={c.soft}
              stroke={c.border}
              strokeWidth="1.4"
              strokeDasharray="6 4"
            />
          );
        })}

        {spec.edges.map((e) => {
          const active = !hasHighlight || isEdgeActive(e.id);
          const tone = e.tone ?? 'neutral';
          const c = getToneColors(tone, theme);
          const d = e.points.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
          return (
            <path
              key={e.id}
              d={d}
              fill="none"
              stroke={active ? c.fg : pal.borderStrong}
              strokeWidth={active ? 2.4 : 1.6}
              strokeDasharray={e.dashed ? '6 4' : undefined}
              opacity={active ? 1 : 0.25}
              markerEnd={`url(#af-arrow-${spec.id}-${tone})`}
            />
          );
        })}

        {spec.nodes.map((n) => {
          const active = !hasHighlight || isNodeActive(n.id);
          const c = getToneColors(n.tone ?? 'accent', theme);
          return (
            <g
              key={n.id}
              onClick={isPrint ? undefined : () => setSelectedNodeId(selectedNodeId === n.id ? null : n.id)}
              style={{ cursor: isPrint ? 'default' : 'pointer' }}
              opacity={active ? 1 : 0.3}
            >
              <rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                rx="13"
                fill={pal.surface}
                stroke={c.border}
                strokeWidth={selectedNodeId === n.id ? 3.2 : 2.2}
              />
            </g>
          );
        })}
      </LiveDiagramCanvas>

      {(detailText || detailFormula) && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm"
          style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}
        >
          {detailText && <span className="leading-6 font-medium">{detailText}</span>}
          {detailFormula && (
            <span className="rounded-lg border px-2.5 py-1 font-semibold" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
              <KatexFormula latex={detailFormula} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
