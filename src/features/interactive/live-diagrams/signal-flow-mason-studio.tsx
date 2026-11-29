'use client';

import { useMemo, useState } from 'react';
import { GitCompareArrows, RotateCcw } from 'lucide-react';

import { BlockDiagramStudio } from './block-diagram-studio';
import { getSurfacePalette, getToneColors, KatexFormula, LiveDiagramCanvas } from './math-canvas';
import type {
  DiagramMathAnchor,
  DiagramThemeMode,
  SfgBranchSpec,
  SfgNodeSpec,
  SignalFlowSpec,
} from './types';

function computeArcGeometry(from: SfgNodeSpec, to: SfgNodeSpec, curveOffset = 0) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Normal perpendicular vector
  const nx = -uy;
  const ny = ux;
  const r = 13;

  // Self-loop support when from === to
  if (from.id === to.id) {
    const h = curveOffset || -58;
    const path = `M ${from.x - 8} ${from.y - 10} C ${from.x - 42} ${from.y + h}, ${from.x + 42} ${from.y + h}, ${from.x + 8} ${from.y - 10}`;
    return { path, midX: from.x, midY: from.y + h * 0.72 };
  }

  const sx = from.x + ux * r;
  const sy = from.y + uy * r;
  const ex = to.x - ux * (r + 3);
  const ey = to.y - uy * (r + 3);
  const cx = (sx + ex) / 2 + nx * curveOffset;
  const cy = (sy + ey) / 2 + ny * curveOffset;
  const path =
    Math.abs(curveOffset) < 1
      ? `M ${sx} ${sy} L ${ex} ${ey}`
      : `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
  // Quadratic Bezier point at t=0.5
  const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
  const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;
  return { path, midX, midY };
}

export function SignalFlowMasonStudio({
  spec,
  theme = 'auto',
  beatIndex,
}: {
  spec: SignalFlowSpec;
  theme?: DiagramThemeMode;
  beatIndex?: number;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';

  const [viewMode, setViewMode] = useState<'sfg' | 'block' | 'split'>(
    spec.isomorphicBlocks && isPrint ? 'split' : 'sfg',
  );
  const [selectedKind, setSelectedKind] = useState<'all' | 'path' | 'loop' | 'pair'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activePath = useMemo(() => {
    if (selectedKind === 'path' && selectedId) {
      return spec.forwardPaths.find((p) => p.id === selectedId) ?? null;
    }
    if (!selectedId && typeof beatIndex === 'number' && !isPrint && beatIndex > 0) {
      const idx = (beatIndex - 1) % (spec.forwardPaths.length + spec.loops.length);
      if (idx < spec.forwardPaths.length) return spec.forwardPaths[idx]!;
    }
    return null;
  }, [beatIndex, isPrint, selectedId, selectedKind, spec.forwardPaths, spec.loops.length]);

  const activeLoop = useMemo(() => {
    if (selectedKind === 'loop' && selectedId) {
      return spec.loops.find((l) => l.id === selectedId) ?? null;
    }
    if (!selectedId && typeof beatIndex === 'number' && !isPrint && beatIndex > 0) {
      const idx = (beatIndex - 1) % (spec.forwardPaths.length + spec.loops.length);
      if (idx >= spec.forwardPaths.length) return spec.loops[idx - spec.forwardPaths.length]!;
    }
    return null;
  }, [beatIndex, isPrint, selectedId, selectedKind, spec.forwardPaths.length, spec.loops]);

  const activePair = useMemo(() => {
    if (selectedKind === 'pair' && selectedId) {
      return spec.nonTouchingPairs?.find((p) => p.id === selectedId) ?? null;
    }
    return null;
  }, [selectedId, selectedKind, spec.nonTouchingPairs]);

  const { activeNodeSet, activeBranchSet } = useMemo(() => {
    const nSet = new Set<string>();
    const bSet = new Set<string>();
    if (activePath) {
      activePath.nodeIds.forEach((n) => nSet.add(n));
      activePath.branchIds.forEach((b) => bSet.add(b));
    } else if (activeLoop) {
      activeLoop.nodeIds.forEach((n) => nSet.add(n));
      activeLoop.branchIds.forEach((b) => bSet.add(b));
    } else if (activePair) {
      for (const lid of activePair.loopIds) {
        const l = spec.loops.find((item) => item.id === lid);
        l?.nodeIds.forEach((n) => nSet.add(n));
        l?.branchIds.forEach((b) => bSet.add(b));
      }
    }
    return { activeNodeSet: nSet, activeBranchSet: bSet };
  }, [activeLoop, activePair, activePath, spec.loops]);

  const hasHighlight = activeNodeSet.size > 0 || activeBranchSet.size > 0;
  const nodeMap = useMemo(() => new Map(spec.nodes.map((n) => [n.id, n])), [spec.nodes]);

  const anchors: DiagramMathAnchor[] = useMemo(() => {
    const list: DiagramMathAnchor[] = [];
    for (const node of spec.nodes) {
      list.push({
        id: `sfg-n-${node.id}`,
        x: node.x,
        y: node.y + 24,
        text: node.label,
        latex: node.latex,
        tone: node.role === 'input' ? 'accent' : node.role === 'output' ? 'stable' : 'neutral',
        fontSize: 'xs',
        dimmed: hasHighlight && !activeNodeSet.has(node.id),
      });
    }
    for (const br of spec.branches) {
      const from = nodeMap.get(br.from);
      const to = nodeMap.get(br.to);
      if (!from || !to || !br.latex) continue;
      const geom = computeArcGeometry(from, to, br.curveOffset ?? 0);
      const lx = geom.midX + (br.labelOffset?.[0] ?? 0);
      const ly = geom.midY + (br.labelOffset?.[1] ?? (br.curveOffset && br.curveOffset > 0 ? 14 : -14));
      list.push({
        id: `sfg-b-${br.id}`,
        x: lx,
        y: ly,
        latex: br.latex,
        tone: br.tone ?? 'accent',
        fontSize: 'xs',
        pill: true,
        dimmed: hasHighlight && !activeBranchSet.has(br.id),
      });
    }
    return list;
  }, [activeBranchSet, activeNodeSet, hasHighlight, nodeMap, spec.branches, spec.nodes]);

  const toneKeys = ['accent', 'amber', 'stable', 'unstable', 'violet', 'neutral'] as const;

  const renderSfgCanvas = () => (
    <LiveDiagramCanvas viewBox={spec.viewBox} theme={theme} anchors={anchors} ariaLabel={spec.title}>
      <defs>
        {toneKeys.map((t) => {
          const c = getToneColors(t, theme);
          return (
            <marker
              key={t}
              id={`sfg-arrow-${spec.id}-${t}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill={c.fg} />
            </marker>
          );
        })}
        <pattern id={`sfg-grid-${spec.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={pal.gridLine} strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={spec.viewBox[0]} height={spec.viewBox[1]} fill={`url(#sfg-grid-${spec.id})`} />

      {spec.branches.map((br: SfgBranchSpec) => {
        const from = nodeMap.get(br.from);
        const to = nodeMap.get(br.to);
        if (!from || !to) return null;
        const { path } = computeArcGeometry(from, to, br.curveOffset ?? 0);
        const active = !hasHighlight || activeBranchSet.has(br.id);
        const tone = br.tone ?? 'accent';
        const c = getToneColors(tone, theme);
        return (
          <path
            key={br.id}
            d={path}
            fill="none"
            stroke={active ? c.fg : pal.borderStrong}
            strokeWidth={active ? 2.6 : 1.7}
            strokeDasharray={br.dashed ? '6 4' : undefined}
            opacity={active ? 1 : 0.22}
            markerEnd={`url(#sfg-arrow-${spec.id}-${tone})`}
          />
        );
      })}

      {spec.nodes.map((node) => {
        const active = !hasHighlight || activeNodeSet.has(node.id);
        const tone = node.role === 'input' ? 'accent' : node.role === 'output' ? 'stable' : 'amber';
        const c = getToneColors(tone, theme);
        return (
          <g key={node.id} opacity={active ? 1 : 0.28}>
            <circle cx={node.x} cy={node.y} r="10.5" fill={pal.surface} stroke={c.fg} strokeWidth="2.8" />
            <circle cx={node.x} cy={node.y} r="4.2" fill={c.fg} />
          </g>
        );
      })}
    </LiveDiagramCanvas>
  );

  return (
    <div className="space-y-3" data-testid={`live-sfg-${spec.id}`}>
      {!isPrint && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {spec.forwardPaths.map((fp) => {
              const selected = selectedKind === 'path' && selectedId === fp.id;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => {
                    setSelectedKind('path');
                    setSelectedId(selected ? null : fp.id);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-stable, #059669)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-stable-soft, rgba(5,150,105,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-stable, #059669)' : pal.inkMuted,
                  }}
                >
                  {fp.label}
                </button>
              );
            })}

            {spec.loops.map((lp) => {
              const selected = selectedKind === 'loop' && selectedId === lp.id;
              return (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => {
                    setSelectedKind('loop');
                    setSelectedId(selected ? null : lp.id);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-unstable, #dc2626)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-unstable-soft, rgba(220,38,38,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-unstable, #dc2626)' : pal.inkMuted,
                  }}
                >
                  {lp.label}
                </button>
              );
            })}

            {spec.nonTouchingPairs?.map((pair) => {
              const selected = selectedKind === 'pair' && selectedId === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    setSelectedKind('pair');
                    setSelectedId(selected ? null : pair.id);
                  }}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    borderColor: selected ? 'var(--stage-violet, #6d28d9)' : pal.border,
                    backgroundColor: selected ? 'var(--stage-violet-soft, rgba(109,40,217,0.12))' : pal.surface,
                    color: selected ? 'var(--stage-violet, #6d28d9)' : pal.inkMuted,
                  }}
                >
                  {pair.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {spec.isomorphicBlocks && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'sfg' ? 'split' : m === 'split' ? 'block' : 'sfg'))}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                style={{
                  borderColor: 'var(--stage-accent, #0284c7)',
                  backgroundColor: 'var(--stage-accent-soft, rgba(2,132,199,0.12))',
                  color: 'var(--stage-accent, #0284c7)',
                }}
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                {viewMode === 'sfg' ? '对照方框图' : viewMode === 'split' ? '只看方框图' : '回到信号流图'}
              </button>
            )}
            {selectedId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedKind('all');
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium"
                style={{ borderColor: pal.border, color: pal.inkMuted, backgroundColor: pal.surface }}
              >
                <RotateCcw className="h-3 w-3" />
                全部
              </button>
            )}
          </div>
        </div>
      )}

      {viewMode === 'split' && spec.isomorphicBlocks ? (
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 text-xs font-bold" style={{ color: pal.inkMuted }}>
              方框图视图（元件与节点对应）
            </div>
            <BlockDiagramStudio
              theme={theme}
              spec={{
                kind: 'block-diagram',
                id: `${spec.id}-iso`,
                title: `${spec.title} — 方框图`,
                ...spec.isomorphicBlocks,
              }}
            />
          </div>
          <div>
            <div className="mb-1 text-xs font-bold" style={{ color: pal.inkMuted }}>
              信号流图视图（变量作节点、传函作支路）
            </div>
            {renderSfgCanvas()}
          </div>
        </div>
      ) : viewMode === 'block' && spec.isomorphicBlocks ? (
        <BlockDiagramStudio
          theme={theme}
          spec={{
            kind: 'block-diagram',
            id: `${spec.id}-iso`,
            title: `${spec.title} — 方框图`,
            ...spec.isomorphicBlocks,
          }}
        />
      ) : (
        renderSfgCanvas()
      )}

      {/* Mason Formula Assembly Footer */}
      <div
        className="space-y-1.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm"
        style={{
          backgroundColor: pal.surfaceElevated,
          borderColor: pal.border,
          color: pal.ink,
        }}
      >
        {activePath && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold" style={{ color: getToneColors('stable', theme).fg }}>
              当前高亮 {activePath.label}：{activePath.note ?? '从输入到输出的无重复节点前向通路'}
            </span>
            <span className="rounded-md border px-2 py-0.5" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
              <KatexFormula latex={`${activePath.gainLatex},\\quad ${activePath.cofactorLatex}`} />
            </span>
          </div>
        )}
        {activeLoop && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold" style={{ color: getToneColors('unstable', theme).fg }}>
              当前高亮独立反馈回路 {activeLoop.label}
            </span>
            <span className="rounded-md border px-2 py-0.5" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
              <KatexFormula latex={activeLoop.gainLatex} />
            </span>
          </div>
        )}
        {activePair && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold" style={{ color: getToneColors('violet', theme).fg }}>
              两两互不接触回路组（无公共节点）：{activePair.label}
            </span>
            <span className="rounded-md border px-2 py-0.5" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
              <KatexFormula latex={activePair.productLatex} />
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-1.5" style={{ borderColor: pal.border }}>
          <KatexFormula latex={spec.masonDeltaLatex} />
          <span className="font-bold" style={{ color: pal.inkStrong }}>
            <KatexFormula latex={spec.masonOverallLatex} />
          </span>
        </div>
      </div>
    </div>
  );
}
