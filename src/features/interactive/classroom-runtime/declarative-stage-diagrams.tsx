'use client';

import { m } from 'motion/react';

import { STAGE_SPRING } from './motion-primitives';

export type StageSemanticTone = 'accent' | 'amber' | 'stable' | 'unstable' | 'violet';

export interface PipelineRowSpec {
  id: string;
  header: string;
  tone: StageSemanticTone;
  nodes: Array<{ label: string; sub?: string; tone?: StageSemanticTone }>;
  formula?: string;
  badgeTitle?: string;
  badgeValue?: string;
}

export interface QuadCardSpec {
  id: string;
  title: string;
  badge: string;
  tag: string;
  tone: StageSemanticTone;
  /** Optional SVG paths in local 396x238 card coordinates (plot x: 46..374, y: 62..196) */
  inputPath?: string;
  respPath?: string;
  /** Or clean summary formula / rule when illustrating conceptual comparison */
  formula?: string;
  caption?: string;
  focusBeats?: number[];
}

export interface SPlaneMarkerSpec {
  kind: 'pole' | 'zero' | 'point';
  re: number;
  im: number;
  label?: string;
  tone?: StageSemanticTone;
}

export interface SPlaneMapSpec {
  kind: 'splane-map';
  title: string;
  subtitle?: string;
  mode?: 'splane' | 'nyquist' | 'bode-sketch';
  markers: SPlaneMarkerSpec[];
  curves?: Array<{ path: string; tone: StageSemanticTone; dashed?: boolean; label?: string }>;
  regions?: Array<{ x: number; y: number; w: number; h: number; label: string; tone: StageSemanticTone; focusBeat?: number }>;
  footerNote?: string;
}

export interface RoadmapDiagramSpec {
  kind: 'roadmap';
  stages: Array<{ title: string; name: string; sub: string; group: number; tone: StageSemanticTone }>;
  pillars?: Array<{ label: string; desc: string; group: number; tone: StageSemanticTone }>;
  bottomTitle?: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export interface InfographQuadSpec {
  kind: 'infograph';
  hubTop: string;
  hubBottom: string;
  quadrants: Array<{
    title: string;
    formula: string;
    desc: string;
    tone: StageSemanticTone;
  }>;
}

export type NativeDiagramSpec =
  | { kind: 'pipeline'; title?: string; rows: PipelineRowSpec[] }
  | { kind: 'quad-waveforms'; cards: QuadCardSpec[] }
  | SPlaneMapSpec
  | RoadmapDiagramSpec
  | InfographQuadSpec;

export function isNativeDiagramSpec(raw: unknown): raw is NativeDiagramSpec {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const kind = (raw as { kind?: unknown }).kind;
  return (
    kind === 'pipeline' ||
    kind === 'quad-waveforms' ||
    kind === 'splane-map' ||
    kind === 'roadmap' ||
    kind === 'infograph'
  );
}

function toneVars(tone: StageSemanticTone = 'accent') {
  return {
    fg: `var(--stage-${tone})`,
    soft: `var(--stage-${tone}-soft)`,
    border: tone === 'violet' ? 'var(--stage-violet)' : `var(--stage-${tone}-border)`,
  };
}

function PipelineDiagram({ rows, beatIndex }: { rows: PipelineRowSpec[]; beatIndex: number }) {
  const rowCount = Math.max(1, Math.min(3, rows.length));
  const rowH = rowCount === 2 ? 236 : 158;
  const gap = rowCount === 2 ? 24 : 20;
  const startY = 24;

  return (
    <svg viewBox="0 0 860 560" className="h-full w-full" role="img" aria-label="工程机理因果与模型演进矢量图">
      <defs>
        <marker id="decl-pipe-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
      </defs>
      <rect x="0" y="0" width="860" height="560" rx="18" fill="var(--stage-bg)" />

      {rows.slice(0, 3).map((row, rIdx) => {
        const y = startY + rIdx * (rowH + gap);
        const active = rows.length <= 1 || rIdx === Math.min(beatIndex, rows.length - 1);
        const c = toneVars(row.tone);
        const nodeCount = row.nodes.length;
        const innerLeft = 56;
        const innerRight = 804;
        const availW = innerRight - innerLeft;
        const arrowW = 46;
        const boxW = nodeCount > 0 ? Math.min(220, (availW - Math.max(0, nodeCount - 1) * arrowW) / nodeCount) : 200;
        const totalW = nodeCount * boxW + Math.max(0, nodeCount - 1) * arrowW;
        const offsetX = innerLeft + (availW - totalW) / 2;

        return (
          <m.g
            key={row.id}
            animate={{ opacity: active ? 1 : 0.34 }}
            transition={{ duration: 0.3 }}
          >
            <rect
              x="30"
              y={y}
              width="800"
              height={rowH}
              rx="18"
              fill={active && row.formula ? c.soft : 'var(--stage-surface)'}
              stroke={active ? c.fg : 'var(--stage-border)'}
              strokeWidth={active ? 3 : 1.5}
            />
            <text x="56" y={y + 36} fontSize="20" fontWeight="800" fill={c.fg}>
              {row.header}
            </text>

            {row.formula ? (
              <g>
                <text x="56" y={y + (rowH > 180 ? 124 : 102)} fontSize="25" fontFamily="monospace" fontWeight="800" fill="var(--stage-ink-strong)">
                  {row.formula}
                </text>
                {row.badgeTitle && row.badgeValue && (
                  <g>
                    <rect x="572" y={y + (rowH > 180 ? 86 : 62)} width="234" height="68" rx="14" fill="var(--stage-surface)" stroke={c.border} strokeWidth="2" />
                    <text x="689" y={y + (rowH > 180 ? 114 : 90)} textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-ink-muted)">
                      {row.badgeTitle}
                    </text>
                    <text x="689" y={y + (rowH > 180 ? 142 : 118)} textAnchor="middle" fontSize="20" fontFamily="monospace" fontWeight="800" fill={c.fg}>
                      {row.badgeValue}
                    </text>
                  </g>
                )}
              </g>
            ) : (
              row.nodes.map((node, nIdx) => {
                const nx = offsetX + nIdx * (boxW + arrowW);
                const ny = y + (rowH > 180 ? 84 : 58);
                const nh = rowH > 180 ? 104 : 78;
                const nc = toneVars(node.tone ?? row.tone);
                return (
                  <g key={`${row.id}-n-${nIdx}`}>
                    <rect x={nx} y={ny} width={boxW} height={nh} rx="14" fill={nc.soft} stroke={nc.fg} strokeWidth="2.2" />
                    <text x={nx + boxW / 2} y={ny + (node.sub ? nh * 0.43 : nh * 0.57)} textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">
                      {node.label}
                    </text>
                    {node.sub && (
                      <text x={nx + boxW / 2} y={ny + nh * 0.77} textAnchor="middle" fontSize="18" fontFamily="monospace" fontWeight="700" fill={nc.fg}>
                        {node.sub}
                      </text>
                    )}
                    {nIdx < nodeCount - 1 && (
                      <line
                        x1={nx + boxW + 4}
                        y1={ny + nh / 2}
                        x2={nx + boxW + arrowW - 6}
                        y2={ny + nh / 2}
                        stroke="var(--stage-accent)"
                        strokeWidth="3.5"
                        markerEnd="url(#decl-pipe-arrow)"
                        className="classroom-signal-flow-line"
                      />
                    )}
                  </g>
                );
              })
            )}
          </m.g>
        );
      })}
    </svg>
  );
}

function QuadWaveformsDiagram({ cards, beatIndex }: { cards: QuadCardSpec[]; beatIndex: number }) {
  const slots = [
    { x: 24, y: 24 },
    { x: 440, y: 24 },
    { x: 24, y: 286 },
    { x: 440, y: 286 },
  ];

  return (
    <svg viewBox="0 0 860 548" className="h-full w-full" role="img" aria-label="四象限典型特性对比矢量图">
      <rect x="0" y="0" width="860" height="548" rx="18" fill="var(--stage-bg)" />

      {cards.slice(0, 4).map((card, idx) => {
        const pos = slots[idx]!;
        const c = toneVars(card.tone);
        const isActive = card.focusBeats
          ? card.focusBeats.includes(beatIndex)
          : idx === Math.min(beatIndex, cards.length - 1);

        return (
          <m.g
            key={card.id}
            transform={`translate(${pos.x}, ${pos.y})`}
            animate={{ opacity: isActive ? 1 : 0.34 }}
            transition={{ duration: 0.3 }}
          >
            <rect
              x="0"
              y="0"
              width="396"
              height="238"
              rx="16"
              fill="var(--stage-surface)"
              stroke={isActive ? c.fg : 'var(--stage-border)'}
              strokeWidth={isActive ? 3 : 1.5}
            />
            <text x="18" y="36" fontSize="21" fontWeight="800" fill="var(--stage-ink-strong)">
              {card.title}
            </text>
            <rect x="236" y="10" width="144" height="36" rx="10" fill={c.soft} />
            <text x="308" y="34" textAnchor="middle" fontSize="18" fontFamily="monospace" fontWeight="800" fill={c.fg}>
              {card.badge}
            </text>

            {card.respPath ? (
              <g>
                <line x1="40" y1="184" x2="374" y2="184" stroke="var(--stage-border-strong)" strokeWidth="2" />
                <line x1="88" y1="62" x2="88" y2="196" stroke="var(--stage-border-strong)" strokeWidth="2" />
                {card.inputPath && (
                  <path d={card.inputPath} fill="none" stroke="var(--stage-ink-subtle)" strokeWidth="2.5" strokeDasharray="6 5" />
                )}
                <path d={card.respPath} fill="none" stroke={c.fg} strokeWidth="4.2" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                {card.formula && (
                  <text x="20" y="120" fontSize="24" fontFamily="monospace" fontWeight="800" fill={c.fg}>
                    {card.formula}
                  </text>
                )}
                {card.caption && (
                  <text x="20" y="168" fontSize="19" fontWeight="600" fill="var(--stage-ink-muted)">
                    {card.caption}
                  </text>
                )}
              </g>
            )}

            <text x="18" y="220" fontSize="18" fontWeight="700" fill="var(--stage-ink-muted)">
              {card.respPath ? '虚线: 参考　实线: 响应' : ''}
            </text>
            <text x="378" y="220" textAnchor="end" fontSize="18" fontWeight="800" fill={c.fg}>
              {card.tag}
            </text>
          </m.g>
        );
      })}
    </svg>
  );
}

function SPlaneMapDiagram({ spec, beatIndex }: { spec: SPlaneMapSpec; beatIndex: number }) {
  const cx = 540;
  const cy = 280;
  const scaleX = 56;
  const scaleY = 44;

  return (
    <svg viewBox="0 0 860 548" className="h-full w-full" role="img" aria-label={spec.title}>
      <rect x="0" y="0" width="860" height="548" rx="18" fill="var(--stage-bg)" />

      {/* Title bar */}
      <text x="36" y="46" fontSize="23" fontWeight="800" fill="var(--stage-ink-strong)">
        {spec.title}
      </text>
      {spec.subtitle && (
        <text x="36" y="76" fontSize="19" fontWeight="600" fill="var(--stage-ink-muted)">
          {spec.subtitle}
        </text>
      )}

      {/* Plot container */}
      <rect x="34" y="96" width="792" height="392" rx="16" fill="var(--stage-surface)" stroke="var(--stage-border)" strokeWidth="1.5" />

      {/* Default LHP / RHP tint when s-plane */}
      {spec.mode !== 'bode-sketch' && (
        <>
          <rect x={cx} y="102" width={820 - cx} height="380" rx="10" fill="var(--stage-unstable-soft)" opacity="0.55" />
          <text x={cx + 22} y="136" fontSize="19" fontWeight="800" fill="var(--stage-unstable)">
            右半平面（发散不稳定）
          </text>
          <text x="58" y="136" fontSize="19" fontWeight="800" fill="var(--stage-stable)">
            左半平面（收敛稳定区）
          </text>
        </>
      )}

      {/* Optional beat-reactive highlighted regions */}
      {spec.regions?.map((reg, idx) => {
        const active = reg.focusBeat == null || reg.focusBeat === beatIndex;
        const c = toneVars(reg.tone);
        return (
          <m.g key={`${reg.label}-${idx}`} animate={{ opacity: active ? 1 : 0.28 }} transition={{ duration: 0.3 }}>
            <rect x={reg.x} y={reg.y} width={reg.w} height={reg.h} rx="12" fill={c.soft} stroke={c.fg} strokeWidth="2.5" strokeDasharray="6 4" />
            <text x={reg.x + reg.w / 2} y={reg.y + reg.h / 2 + 6} textAnchor="middle" fontSize="19" fontWeight="800" fill={c.fg}>
              {reg.label}
            </text>
          </m.g>
        );
      })}

      {/* Axes */}
      <line x1="54" y1={cy} x2="812" y2={cy} stroke="var(--stage-border-strong)" strokeWidth="2.5" />
      <line x1={cx} y1="106" x2={cx} y2="478" stroke="var(--stage-border-strong)" strokeWidth="2.5" />
      <text x="802" y={cy - 12} textAnchor="end" fontSize="19" fontWeight="800" fill="var(--stage-ink-strong)">
        {spec.mode === 'nyquist' ? 'Re' : 'σ (实部)'}
      </text>
      <text x={cx + 10} y="470" fontSize="19" fontWeight="800" fill="var(--stage-ink-strong)">
        {spec.mode === 'nyquist' ? 'jIm' : 'jω (虚部)'}
      </text>

      {/* Curves */}
      {spec.curves?.map((curve, idx) => {
        const c = toneVars(curve.tone);
        return (
          <g key={`c-${idx}`}>
            <path
              d={curve.path}
              fill="none"
              stroke={c.fg}
              strokeWidth="4"
              strokeDasharray={curve.dashed ? '8 6' : undefined}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Poles / Zeros / Key Points */}
      {spec.markers.map((mk, idx) => {
        const mx = cx + mk.re * scaleX;
        const my = cy - mk.im * scaleY;
        const c = toneVars(mk.tone ?? (mk.re >= 0 ? 'unstable' : 'accent'));
        return (
          <g key={`mk-${idx}`}>
            {mk.kind === 'pole' ? (
              <>
                <line x1={mx - 10} y1={my - 10} x2={mx + 10} y2={my + 10} stroke={c.fg} strokeWidth="4" strokeLinecap="round" />
                <line x1={mx + 10} y1={my - 10} x2={mx - 10} y2={my + 10} stroke={c.fg} strokeWidth="4" strokeLinecap="round" />
              </>
            ) : mk.kind === 'zero' ? (
              <circle cx={mx} cy={my} r="10" fill="var(--stage-surface)" stroke={c.fg} strokeWidth="4" />
            ) : (
              <circle cx={mx} cy={my} r="8" fill={c.fg} stroke="var(--stage-surface)" strokeWidth="2.5" />
            )}
            {mk.label && (
              <text x={mx + 14} y={my - 10} fontSize="19" fontWeight="800" fill={c.fg}>
                {mk.label}
              </text>
            )}
          </g>
        );
      })}

      {spec.footerNote && (
        <text x="430" y="528" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--stage-ink-muted)">
          {spec.footerNote}
        </text>
      )}
    </svg>
  );
}

function RoadmapDiagram({ spec, beatIndex }: { spec: RoadmapDiagramSpec; beatIndex: number }) {
  const count = Math.max(1, spec.stages.length);
  const maxGroup = Math.max(...spec.stages.map((s) => s.group), 0);
  const activeGroup = Math.min(beatIndex, maxGroup);
  const w = Math.min(184, 760 / count - 12);
  const marginX = count === 1 ? 430 : Math.max(80, 24 + w / 2);
  const startX = marginX;
  const span = 860 - 2 * marginX;

  return (
    <svg viewBox="0 0 860 560" className="h-full w-full" role="img" aria-label="知识演进与工程方案对比图">
      <rect x="0" y="0" width="860" height="560" rx="18" fill="var(--stage-bg)" />

      <line x1={startX} y1="168" x2={860 - startX} y2="168" stroke="var(--stage-border-strong)" strokeWidth="5" strokeLinecap="round" />
      <line x1={startX} y1="168" x2={860 - startX} y2="168" stroke="var(--stage-accent)" strokeWidth="4" className="classroom-signal-flow-line" />

      {spec.stages.map((st, idx) => {
        const cx = count === 1 ? 430 : startX + (idx / (count - 1)) * span;
        const active = st.group === activeGroup;
        const c = toneVars(st.tone);
        return (
          <m.g key={`${st.title}-${idx}`} animate={{ opacity: active ? 1 : 0.34, y: active ? -6 : 0 }} transition={STAGE_SPRING}>
            <circle cx={cx} cy="168" r="14" fill={active ? c.fg : 'var(--stage-surface)'} stroke={c.fg} strokeWidth="3.5" />
            <rect x={cx - w / 2} y="38" width={w} height="106" rx="14" fill={active ? c.soft : 'var(--stage-surface)'} stroke={active ? c.fg : 'var(--stage-border)'} strokeWidth={active ? 2.8 : 1.5} />
            <text x={cx} y="70" textAnchor="middle" fontSize="18" fontWeight="700" fill={c.fg}>{st.title}</text>
            <text x={cx} y="102" textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">{st.name}</text>
            <text x={cx} y="130" textAnchor="middle" fontSize="17" fontWeight="600" fill="var(--stage-ink-muted)">{st.sub}</text>
          </m.g>
        );
      })}

      {spec.pillars && spec.pillars.length > 0 && spec.pillars.slice(0, 3).map((pl, idx) => {
        const w = 250;
        const x = 38 + idx * 267;
        const active = pl.group === activeGroup;
        const c = toneVars(pl.tone);
        return (
          <m.g key={`${pl.label}-${idx}`} animate={{ opacity: active ? 1 : 0.34 }} transition={{ duration: 0.3 }}>
            <rect x={x} y="202" width={w} height="92" rx="14" fill="var(--stage-surface)" stroke={active ? c.fg : 'var(--stage-border)'} strokeWidth={active ? 2.8 : 1.5} />
            <text x={x + w / 2} y="238" textAnchor="middle" fontSize="20" fontWeight="800" fill={c.fg}>{pl.label}</text>
            <text x={x + w / 2} y="272" textAnchor="middle" fontSize="18" fontWeight="600" fill="var(--stage-ink-muted)">{pl.desc}</text>
          </m.g>
        );
      })}

      <m.g animate={{ opacity: activeGroup === maxGroup ? 1 : 0.45 }} transition={{ duration: 0.35 }}>
        <rect x="38" y="318" width="784" height="214" rx="18" fill="var(--stage-surface)" stroke={activeGroup === maxGroup ? 'var(--stage-stable)' : 'var(--stage-border)'} strokeWidth={activeGroup === maxGroup ? 2.8 : 1.5} />
        <text x="64" y="354" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">
          {spec.bottomTitle ?? '工程效果对比：改造前 vs 改造后'}
        </text>
        <line x1="76" y1="426" x2="788" y2="426" stroke="var(--stage-border-strong)" strokeWidth="2" strokeDasharray="7 6" />
        <path
          d="M 76 502 C 130 498, 170 356, 232 360 C 288 364, 322 466, 384 452 C 440 438, 480 410, 540 424 C 600 434, 680 425, 788 426"
          fill="none"
          stroke="var(--stage-unstable)"
          strokeWidth="3.5"
          strokeDasharray="8 6"
        />
        <path
          d="M 76 502 C 120 492, 160 412, 224 416 C 280 420, 340 428, 440 426 L 788 426"
          fill="none"
          stroke="var(--stage-stable)"
          strokeWidth="4.5"
        />
        <rect x="444" y="366" width="166" height="36" rx="10" fill="var(--stage-unstable-soft)" />
        <text x="527" y="391" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-unstable)">
          {spec.beforeLabel ?? '未校正 / 原始方案'}
        </text>
        <rect x="622" y="366" width="166" height="36" rx="10" fill="var(--stage-stable-soft)" />
        <text x="705" y="391" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-stable)">
          {spec.afterLabel ?? '校正 / 优化方案'}
        </text>
      </m.g>
    </svg>
  );
}

function InfographQuadDiagram({ spec, beatIndex }: { spec: InfographQuadSpec; beatIndex: number }) {
  const slots = [
    { x: 24, y: 24 },
    { x: 444, y: 24 },
    { x: 24, y: 274 },
    { x: 444, y: 274 },
  ];

  return (
    <svg viewBox="0 0 860 520" className="h-full w-full" role="img" aria-label={`${spec.hubTop} ${spec.hubBottom} 全课知识信息图`}>
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />
      <line x1="430" y1="54" x2="430" y2="466" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />
      <line x1="54" y1="260" x2="806" y2="260" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />

      {spec.quadrants.slice(0, 4).map((q, idx) => {
        const pos = slots[idx]!;
        const c = toneVars(q.tone);
        const highlight = beatIndex === 0 || idx === beatIndex % 4;
        return (
          <m.g key={`${q.title}-${idx}`} animate={{ opacity: highlight ? 1 : 0.62 }} transition={{ duration: 0.3 }}>
            <rect
              x={pos.x}
              y={pos.y}
              width="392"
              height="222"
              rx="18"
              fill="var(--stage-surface)"
              stroke={highlight ? c.fg : 'var(--stage-border)'}
              strokeWidth={highlight ? 2.8 : 1.5}
            />
            <rect x={pos.x + 18} y={pos.y + 18} width="268" height="38" rx="10" fill={c.soft} />
            <text x={pos.x + 32} y={pos.y + 44} fontSize="20" fontWeight="800" fill={c.fg}>
              {q.title}
            </text>
            <text x={pos.x + 22} y={pos.y + 118} fontSize="24" fontFamily="monospace" fontWeight="800" fill="var(--stage-ink-strong)">
              {q.formula}
            </text>
            <text x={pos.x + 22} y={pos.y + 178} fontSize="19" fontWeight="600" fill="var(--stage-ink-muted)">
              {q.desc}
            </text>
          </m.g>
        );
      })}

      <circle cx="430" cy="260" r="52" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="3.5" />
      <text x="430" y="253" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-accent)">{spec.hubTop}</text>
      <text x="430" y="279" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">{spec.hubBottom}</text>
    </svg>
  );
}

export function DeclarativeNativeDiagram({
  spec,
  beatIndex = 0,
}: {
  spec: NativeDiagramSpec;
  beatIndex?: number;
}) {
  return (
    <div data-native-diagram={`declarative-${spec.kind}`} className="h-full w-full">
      {spec.kind === 'pipeline' && <PipelineDiagram rows={spec.rows} beatIndex={beatIndex} />}
      {spec.kind === 'quad-waveforms' && <QuadWaveformsDiagram cards={spec.cards} beatIndex={beatIndex} />}
      {spec.kind === 'splane-map' && <SPlaneMapDiagram spec={spec} beatIndex={beatIndex} />}
      {spec.kind === 'roadmap' && <RoadmapDiagram spec={spec} beatIndex={beatIndex} />}
      {spec.kind === 'infograph' && <InfographQuadDiagram spec={spec} beatIndex={beatIndex} />}
    </div>
  );
}
