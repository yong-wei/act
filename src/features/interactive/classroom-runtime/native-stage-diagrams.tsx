'use client';

import { m } from 'motion/react';

import {
  DeclarativeNativeDiagram,
  isNativeDiagramSpec,
  type NativeDiagramSpec,
} from './declarative-stage-diagrams';
import { LiveDiagramRenderer } from '../live-diagrams/live-diagram-renderer';
import { STAGE_EASE_OUT, STAGE_SPRING } from './motion-primitives';

export { isNativeDiagramSpec, type NativeDiagramSpec };

export type NativeStageDiagramId =
  | 'unit-1-1-hero'
  | 'unit-1-1-nomoto-model'
  | 'unit-1-1-roadmap'
  | 'unit-1-1-infograph'
  | 'unit-2-2-hero'
  | 'unit-2-2-test-inputs'
  | 'unit-2-2-infograph';

const ASSET_TO_DIAGRAM_ID: Record<string, NativeStageDiagramId> = {
  '1-1-cover-comic.png': 'unit-1-1-hero',
  '1-1-open-loop-block.png': 'unit-1-1-nomoto-model',
  '1-1-example-correction-triptych.png': 'unit-1-1-roadmap',
  '1-1-info.png': 'unit-1-1-infograph',
  '2-2-ship-01-three-case-time-response-gallery.png': 'unit-2-2-hero',
  '2-2-td-01-time-domain-input-response-overview.svg': 'unit-2-2-test-inputs',
  '2-2-info.png': 'unit-2-2-infograph',
};

export function resolveNativeDiagramId(
  assetName?: string | null,
  lessonId?: string,
  stepId?: string,
): NativeStageDiagramId | null {
  if (assetName) {
    const clean = assetName.split('/').pop() ?? assetName;
    if (clean in ASSET_TO_DIAGRAM_ID) {
      return ASSET_TO_DIAGRAM_ID[clean]!;
    }
  }
  if (lessonId === '1-1') {
    if (stepId === 'step-01') return 'unit-1-1-hero';
    if (stepId === 'step-03') return 'unit-1-1-nomoto-model';
    if (stepId === 'step-11') return 'unit-1-1-roadmap';
    if (stepId === 'step-13') return 'unit-1-1-infograph';
  }
  if (lessonId === '2-2') {
    if (stepId === 'step-01') return 'unit-2-2-hero';
    if (stepId === 'step-03') return 'unit-2-2-test-inputs';
    if (stepId === 'step-13') return 'unit-2-2-infograph';
  }
  return null;
}

/**
 * 1-1 Step 01: Vessel facing crosswind disturbance — desired heading r(t) vs actual c(t).
 */
function Unit11HeroDiagram({ beatIndex }: { beatIndex: number }) {
  const focusWind = beatIndex === 0;
  const focusError = beatIndex === 1;
  const focusMap = beatIndex >= 2;

  return (
    <svg
      viewBox="0 0 840 500"
      className="h-full w-full"
      role="img"
      aria-label="船舶遭遇侧风偏航与闭环航向控制全景示意图"
    >
      <defs>
        <marker id="u11-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u11-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
        <marker id="u11-arrow-stable" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-stable)" />
        </marker>
      </defs>

      {/* Subtle sea contour grid */}
      <rect x="0" y="0" width="840" height="500" rx="18" fill="var(--stage-bg)" />
      {[90, 175, 260, 345, 430].map((y) => (
        <path
          key={y}
          d={`M 24 ${y} Q 220 ${y - 10} 420 ${y} T 816 ${y}`}
          fill="none"
          stroke="var(--stage-grid-major)"
          strokeWidth="1.5"
        />
      ))}

      {/* Target heading track r(t) */}
      <g opacity={focusWind || focusError ? 1 : 0.72}>
        <line
          x1="90"
          y1="260"
          x2="740"
          y2="260"
          stroke="var(--stage-stable)"
          strokeWidth="3.5"
          strokeDasharray="10 8"
          markerEnd="url(#u11-arrow-stable)"
        />
        <rect x="545" y="216" width="210" height="34" rx="10" fill="var(--stage-stable-soft)" stroke="var(--stage-stable-border)" strokeWidth="1.5" />
        <text x="650" y="239" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-stable)">
          期望航线 r(t) = 0°
        </text>
      </g>

      {/* Crosswind gusts d(t) */}
      <m.g
        animate={{ opacity: focusWind ? 1 : 0.42, y: focusWind ? [0, 5, 0] : 0 }}
        transition={{ duration: 2.2, repeat: focusWind ? Infinity : 0, ease: 'easeInOut' }}
      >
        {[220, 340, 460].map((x) => (
          <line
            key={x}
            x1={x}
            y1="56"
            x2={x}
            y2="144"
            stroke="var(--stage-amber)"
            strokeWidth="3.5"
            markerEnd="url(#u11-arrow-amber)"
            className="classroom-signal-flow-line"
          />
        ))}
        <rect x="235" y="18" width="240" height="36" rx="12" fill="var(--stage-amber-soft)" stroke="var(--stage-amber-border)" strokeWidth="1.5" />
        <text x="355" y="42" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-amber)">
          未知侧风扰动 d(t)
        </text>
      </m.g>

      {/* Vessel hull yawing slightly under crosswind */}
      <m.g
        style={{ transformOrigin: '360px 260px' }}
        animate={{ rotate: focusWind ? 14 : focusError ? 8 : 2 }}
        transition={STAGE_SPRING}
      >
        {/* Rudder blade */}
        <line x1="210" y1="260" x2="178" y2="278" stroke="var(--stage-accent)" strokeWidth="7" strokeLinecap="round" />
        {/* Hull silhouette */}
        <path
          d="M 212 232 L 430 232 Q 495 244 520 260 Q 495 276 430 288 L 212 288 Z"
          fill="var(--stage-surface)"
          stroke="var(--stage-accent)"
          strokeWidth="3.5"
        />
        {/* Bridge cabin */}
        <rect x="290" y="242" width="84" height="36" rx="8" fill="var(--stage-accent-soft)" stroke="var(--stage-accent)" strokeWidth="2" />
        <text x="332" y="266" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-ink-strong)">
          船舶对象
        </text>
        {/* Actual heading ray */}
        <line
          x1="520"
          y1="260"
          x2="680"
          y2="260"
          stroke="var(--stage-accent)"
          strokeWidth="3.5"
          markerEnd="url(#u11-arrow-accent)"
        />
      </m.g>

      {/* Heading error e(t) arc callout */}
      <m.g
        animate={{ opacity: focusError ? 1 : 0.48, scale: focusError ? 1.03 : 1 }}
        transition={STAGE_SPRING}
      >
        <path d="M 595 260 A 120 120 0 0 1 582 308" fill="none" stroke="var(--stage-unstable)" strokeWidth="4" />
        <rect x="530" y="314" width="265" height="44" rx="12" fill="var(--stage-unstable-soft)" stroke="var(--stage-unstable-border)" strokeWidth="2" />
        <text x="662" y="342" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-unstable)">
          偏航误差 e(t) = r(t) − c(t)
        </text>
      </m.g>

      {/* Bottom 5-module course map strip */}
      <m.g
        animate={{ opacity: focusMap ? 1 : 0.45, y: focusMap ? 0 : 8 }}
        transition={{ duration: 0.4, ease: STAGE_EASE_OUT }}
      >
        {[
          { x: 40, label: '① 建模' },
          { x: 196, label: '② 时域' },
          { x: 352, label: '③ 根轨迹' },
          { x: 508, label: '④ 频域' },
          { x: 664, label: '⑤ 校正' },
        ].map((item, idx) => (
          <g key={item.label}>
            <rect
              x={item.x}
              y="416"
              width="136"
              height="52"
              rx="14"
              fill={focusMap ? 'var(--stage-accent-soft)' : 'var(--stage-surface)'}
              stroke={focusMap ? 'var(--stage-accent)' : 'var(--stage-border)'}
              strokeWidth={focusMap ? 2.5 : 1.5}
            />
            <text x={item.x + 68} y="449" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-ink-strong)">
              {item.label}
            </text>
            {idx < 4 && (
              <line x1={item.x + 136} y1="442" x2={item.x + 156} y2="442" stroke="var(--stage-accent)" strokeWidth="3" />
            )}
          </g>
        ))}
      </m.g>
    </svg>
  );
}

/**
 * 1-1 Step 03: Ship Nomoto first-order + integrator block model Gp(s) = 1 / [s(1.2s + 1)].
 */
function ShipNomotoModelDiagram({ beatIndex }: { beatIndex: number }) {
  const b0 = beatIndex === 0;
  const b1 = beatIndex === 1;
  const b2 = beatIndex >= 2;

  return (
    <svg
      viewBox="0 0 860 560"
      className="h-full w-full"
      role="img"
      aria-label="船舶 Nomoto 航向传递函数动态结构图"
    >
      <defs>
        <marker id="nomoto-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="860" height="560" rx="18" fill="var(--stage-bg)" />

      {/* Top physical vessel causal panel */}
      <m.g animate={{ opacity: b0 ? 1 : 0.36 }} transition={{ duration: 0.35 }}>
        <rect
          x="36"
          y="28"
          width="788"
          height="148"
          rx="18"
          fill="var(--stage-surface)"
          stroke={b0 ? 'var(--stage-accent)' : 'var(--stage-border)'}
          strokeWidth={b0 ? 3 : 1.5}
        />
        <text x="64" y="64" fontSize="18" fontWeight="700" fill="var(--stage-accent)">
          ① 物理对象因果链：舵叶偏转如何推动船艏转向？
        </text>
        {/* Mini rudder + vessel */}
        <line x1="128" y1="120" x2="94" y2="136" stroke="var(--stage-amber)" strokeWidth="7" strokeLinecap="round" />
        <path
          d="M 132 100 L 292 100 Q 332 110 348 120 Q 332 130 292 140 L 132 140 Z"
          fill="var(--stage-surface-elevated)"
          stroke="var(--stage-accent)"
          strokeWidth="2.5"
        />
        <text x="225" y="126" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-ink-strong)">
          舵角 δ(t) → 力矩
        </text>

        <line x1="365" y1="120" x2="435" y2="120" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#nomoto-arrow)" className="classroom-signal-flow-line" />
        <rect x="448" y="92" width="148" height="56" rx="12" fill="var(--stage-amber-soft)" stroke="var(--stage-amber-border)" strokeWidth="1.5" />
        <text x="522" y="117" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-ink-strong)">转艏角速度</text>
        <text x="522" y="140" textAnchor="middle" fontSize="17" fontFamily="monospace" fontWeight="700" fill="var(--stage-amber)">r(t) = dψ/dt</text>

        <line x1="604" y1="120" x2="660" y2="120" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#nomoto-arrow)" className="classroom-signal-flow-line" />
        <rect x="672" y="92" width="128" height="56" rx="12" fill="var(--stage-stable-soft)" stroke="var(--stage-stable-border)" strokeWidth="1.5" />
        <text x="736" y="117" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--stage-ink-strong)">航向角</text>
        <text x="736" y="140" textAnchor="middle" fontSize="17" fontFamily="monospace" fontWeight="700" fill="var(--stage-stable)">ψ(t)</text>
      </m.g>

      {/* Middle cascaded transfer-function blocks */}
      <m.g animate={{ opacity: b1 ? 1 : 0.36 }} transition={{ duration: 0.35 }}>
        <rect
          x="36"
          y="204"
          width="788"
          height="168"
          rx="18"
          fill="var(--stage-surface)"
          stroke={b1 ? 'var(--stage-accent)' : 'var(--stage-border)'}
          strokeWidth={b1 ? 3 : 1.5}
        />
        <text x="64" y="238" fontSize="18" fontWeight="700" fill="var(--stage-amber)">
          ② 两步级联分解：一阶惯性滞后 × 积分累加
        </text>

        {/* Input label */}
        <text x="86" y="305" textAnchor="middle" fontSize="20" fontFamily="monospace" fontWeight="700" fill="var(--stage-ink-strong)">Δ(s)</text>
        <line x1="126" y1="298" x2="188" y2="298" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#nomoto-arrow)" className="classroom-signal-flow-line" />

        {/* Block 1: First-order inertia */}
        <rect x="198" y="256" width="212" height="86" rx="14" fill="var(--stage-accent-soft)" stroke="var(--stage-accent)" strokeWidth="2.5" />
        <text x="304" y="289" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-ink-strong)">惯性环节 (T = 1.2s)</text>
        <text x="304" y="322" textAnchor="middle" fontSize="21" fontFamily="monospace" fontWeight="800" fill="var(--stage-accent)">1 / (1.2s + 1)</text>

        {/* Intermediate signal */}
        <line x1="414" y1="298" x2="496" y2="298" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#nomoto-arrow)" className="classroom-signal-flow-line" />
        <text x="455" y="284" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--stage-ink-muted)">R(s)</text>

        {/* Block 2: Integrator */}
        <rect x="506" y="256" width="188" height="86" rx="14" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="2.5" />
        <text x="600" y="289" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-ink-strong)">纯积分环节</text>
        <text x="600" y="322" textAnchor="middle" fontSize="22" fontFamily="monospace" fontWeight="800" fill="var(--stage-amber)">1 / s</text>

        <line x1="698" y1="298" x2="752" y2="298" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#nomoto-arrow)" className="classroom-signal-flow-line" />
        <text x="786" y="305" textAnchor="middle" fontSize="20" fontFamily="monospace" fontWeight="700" fill="var(--stage-stable)">Ψ(s)</text>
      </m.g>

      {/* Bottom combined Nomoto transfer function + open-loop poles */}
      <m.g animate={{ opacity: b2 ? 1 : 0.36, scale: b2 ? 1.01 : 0.99 }} transition={STAGE_SPRING}>
        <rect
          x="36"
          y="400"
          width="788"
          height="134"
          rx="18"
          fill={b2 ? 'var(--stage-stable-soft)' : 'var(--stage-surface)'}
          stroke={b2 ? 'var(--stage-stable)' : 'var(--stage-border)'}
          strokeWidth={b2 ? 3 : 1.5}
        />
        <text x="64" y="436" fontSize="18" fontWeight="700" fill="var(--stage-stable)">
          ③ 串联定型：贯穿本讲的标准船舶对象传递函数
        </text>
        <text x="64" y="492" fontSize="24" fontFamily="monospace" fontWeight="800" fill="var(--stage-ink-strong)">
          Gp(s) = Ψ(s)/Δ(s) = 1/[s(1.2s+1)]
        </text>
        <rect x="576" y="452" width="224" height="58" rx="12" fill="var(--stage-surface)" stroke="var(--stage-stable-border)" strokeWidth="1.5" />
        <text x="688" y="477" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-ink-muted)">开环固有极点</text>
        <text x="688" y="500" textAnchor="middle" fontSize="18" fontFamily="monospace" fontWeight="800" fill="var(--stage-stable)">p₁ = 0,  p₂ = −0.83</text>
      </m.g>
    </svg>
  );
}

/**
 * 1-1 Step 11: 5-Module semester roadmap + Pure P vs Lead response comparison strip.
 */
function Unit11RoadmapDiagram({ beatIndex }: { beatIndex: number }) {
  const modules = [
    { idx: 0, group: 0, title: '模块 1', name: '反馈全局观', weeks: '第 1-2 周', tone: 'accent' },
    { idx: 1, group: 0, title: '模块 2', name: '建模与时域', weeks: '第 3-4 周', tone: 'accent' },
    { idx: 2, group: 1, title: '模块 3', name: '稳定与根轨迹', weeks: '第 5-8 周', tone: 'amber' },
    { idx: 3, group: 1, title: '模块 4', name: '频域 Bode 图', weeks: '第 9-12 周', tone: 'amber' },
    { idx: 4, group: 2, title: '模块 5', name: '校正与智能', weeks: '第 13-16 周', tone: 'stable' },
  ];

  const activeGroup = Math.min(beatIndex, 2);

  return (
    <svg
      viewBox="0 0 860 560"
      className="h-full w-full"
      role="img"
      aria-label="自动控制原理五大模块全学期演进路线图"
    >
      <rect x="0" y="0" width="860" height="560" rx="18" fill="var(--stage-bg)" />

      {/* Connecting spine track */}
      <line x1="90" y1="158" x2="770" y2="158" stroke="var(--stage-border-strong)" strokeWidth="5" strokeLinecap="round" />
      <line x1="90" y1="158" x2="770" y2="158" stroke="var(--stage-accent)" strokeWidth="4" className="classroom-signal-flow-line" />

      {/* Top 5-module cards */}
      {modules.map((mod, i) => {
        const cx = 96 + i * 167;
        const isActive = mod.group === activeGroup;
        const toneColor = `var(--stage-${mod.tone})`;
        const toneSoft = `var(--stage-${mod.tone}-soft)`;
        return (
          <m.g
            key={mod.title}
            animate={{ opacity: isActive ? 1 : 0.34, y: isActive ? -6 : 0 }}
            transition={STAGE_SPRING}
          >
            <circle cx={cx} cy="158" r="14" fill={isActive ? toneColor : 'var(--stage-surface)'} stroke={toneColor} strokeWidth="3.5" />
            <rect
              x={cx - 74}
              y="46"
              width="148"
              height="92"
              rx="14"
              fill={isActive ? toneSoft : 'var(--stage-surface)'}
              stroke={isActive ? toneColor : 'var(--stage-border)'}
              strokeWidth={isActive ? 2.5 : 1.5}
            />
            <text x={cx} y="76" textAnchor="middle" fontSize="18" fontWeight="700" fill={toneColor}>
              {mod.title}
            </text>
            <text x={cx} y="104" textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">
              {mod.name}
            </text>
            <text x={cx} y="129" textAnchor="middle" fontSize="17" fontWeight="600" fill="var(--stage-ink-muted)">
              {mod.weeks}
            </text>
          </m.g>
        );
      })}

      {/* Three horizontal capability pillars */}
      {[
        { group: 0, x: 38, w: 250, label: '建模 + 时域基线', desc: '写传函 · 看 tr / Mp / ts', tone: 'accent' },
        { group: 1, x: 305, w: 250, label: '复频域 + 频域体检', desc: '判生死 · 读稳定裕度 γ', tone: 'amber' },
        { group: 2, x: 572, w: 250, label: '工程综合与校正', desc: 'PID / 超前校正 · 智能控制', tone: 'stable' },
      ].map((pillar) => {
        const active = pillar.group === activeGroup;
        return (
          <m.g key={pillar.label} animate={{ opacity: active ? 1 : 0.34 }} transition={{ duration: 0.3 }}>
            <rect
              x={pillar.x}
              y="196"
              width={pillar.w}
              height="84"
              rx="14"
              fill="var(--stage-surface)"
              stroke={active ? `var(--stage-${pillar.tone})` : 'var(--stage-border)'}
              strokeWidth={active ? 2.5 : 1.5}
            />
            <text x={pillar.x + pillar.w / 2} y="230" textAnchor="middle" fontSize="19" fontWeight="800" fill={`var(--stage-${pillar.tone})`}>
              {pillar.label}
            </text>
            <text x={pillar.x + pillar.w / 2} y="260" textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--stage-ink-muted)">
              {pillar.desc}
            </text>
          </m.g>
        );
      })}

      {/* Bottom engineering payoff panel: P vs Lead response */}
      <m.g animate={{ opacity: activeGroup === 2 ? 1 : 0.45 }} transition={{ duration: 0.35 }}>
        <rect
          x="38"
          y="306"
          width="784"
          height="226"
          rx="18"
          fill="var(--stage-surface)"
          stroke={activeGroup === 2 ? 'var(--stage-stable)' : 'var(--stage-border)'}
          strokeWidth={activeGroup === 2 ? 2.5 : 1.5}
        />
        <text x="64" y="342" fontSize="18" fontWeight="700" fill="var(--stage-ink-strong)">
          全学期最终目标：把同一条船从“高超调震荡”改造为“快准稳”
        </text>
        {/* Reference line y=1 */}
        <line x1="76" y1="418" x2="788" y2="418" stroke="var(--stage-border-strong)" strokeWidth="2" strokeDasharray="7 6" />
        <text x="794" y="423" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--stage-ink-muted)">1.0</text>
        {/* High-K Pure P curve (red dashed, high overshoot) */}
        <path
          d="M 76 502 C 130 498, 170 342, 232 346 C 288 350, 322 462, 384 448 C 440 434, 480 400, 540 416 C 600 426, 680 417, 788 418"
          fill="none"
          stroke="var(--stage-unstable)"
          strokeWidth="3.5"
          strokeDasharray="8 6"
        />
        {/* Lead compensated curve (green solid, fast + low overshoot) */}
        <path
          d="M 76 502 C 120 492, 160 402, 224 406 C 280 410, 340 420, 440 418 L 788 418"
          fill="none"
          stroke="var(--stage-stable)"
          strokeWidth="4.5"
        />
        {/* Legend badges */}
        <rect x="466" y="356" width="146" height="32" rx="8" fill="var(--stage-unstable-soft)" />
        <text x="539" y="378" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-unstable)">
          纯比例高增益
        </text>
        <rect x="626" y="356" width="160" height="32" rx="8" fill="var(--stage-stable-soft)" />
        <text x="706" y="378" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-stable)">
          超前校正后
        </text>
      </m.g>
    </svg>
  );
}

/**
 * 1-1 Step 13 & Entry Tab 3: Full-lesson 4-quadrant native vector infograph.
 */
function Unit11InfographDiagram({ beatIndex }: { beatIndex: number }) {
  const cards = [
    {
      x: 28,
      y: 28,
      title: '① 负反馈闭环引擎',
      formula: 'e(t) = r(t) − c(t)',
      desc: '测量输出 → 计算偏差 → 持续纠偏抗侧风',
      tone: 'accent',
    },
    {
      x: 442,
      y: 28,
      title: '② 核心特征方程',
      formula: '1 + G(s) = 0',
      desc: '闭环分母之根决定稳定性与全部动态基因',
      tone: 'violet',
    },
    {
      x: 28,
      y: 274,
      title: '③ 三域等价视角',
      formula: '时域 ↔ s 平面 ↔ Bode',
      desc: 'K 增大 ⇒ 极点近虚轴 · Mp 增大 · γ 减小',
      tone: 'amber',
    },
    {
      x: 442,
      y: 274,
      title: '④ 工程权衡与校正',
      formula: '纯比例 P → 超前校正',
      desc: '分析找病根，校正补阻尼与相角裕度',
      tone: 'stable',
    },
  ];

  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="1-1 看见控制全貌全课知识信息图"
    >
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Center hub connector */}
      <line x1="430" y1="60" x2="430" y2="460" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />
      <line x1="60" y1="260" x2="800" y2="260" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />

      {cards.map((c, idx) => {
        // On beat 0 ("一图总览") all four quadrants shine; on later beats emphasize them coherently
        const highlight = beatIndex === 0 || idx === beatIndex % 4;
        const color = `var(--stage-${c.tone})`;
        const soft = `var(--stage-${c.tone}-soft)`;
        return (
          <m.g
            key={c.title}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: highlight ? 1 : 0.65, scale: 1 }}
            transition={{ duration: 0.35, delay: idx * 0.05 }}
          >
            <rect
              x={c.x}
              y={c.y}
              width="390"
              height="218"
              rx="18"
              fill="var(--stage-surface)"
              stroke={highlight ? color : 'var(--stage-border)'}
              strokeWidth={highlight ? 2.5 : 1.5}
            />
            <rect x={c.x + 20} y={c.y + 20} width="220" height="36" rx="10" fill={soft} />
            <text x={c.x + 34} y={c.y + 44} fontSize="18" fontWeight="800" fill={color}>
              {c.title}
            </text>
            <text x={c.x + 24} y={c.y + 114} fontSize="24" fontFamily="monospace" fontWeight="800" fill="var(--stage-ink-strong)">
              {c.formula}
            </text>
            <text x={c.x + 24} y={c.y + 172} fontSize="17" fontWeight="600" fill="var(--stage-ink-muted)">
              {c.desc}
            </text>
          </m.g>
        );
      })}

      {/* Central badge */}
      <circle cx="430" cy="260" r="46" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="3.5" />
      <text x="430" y="255" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-accent)">一条船</text>
      <text x="430" y="278" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-ink-strong)">控制全景</text>
    </svg>
  );
}

/**
 * 2-2 Step 01: Three ships receiving 30° step heading command (Overdamped vs Golden Underdamped vs Oscillatory).
 */
function Unit22HeroDiagram({ beatIndex }: { beatIndex: number }) {
  return (
    <svg
      viewBox="0 0 840 500"
      className="h-full w-full"
      role="img"
      aria-label="三艘船同受 30 度阶跃航向指令的时域响应竞赛"
    >
      <rect x="0" y="0" width="840" height="500" rx="18" fill="var(--stage-bg)" />

      {/* Grid & Axes */}
      {[100, 170, 240, 310, 380].map((y) => (
        <line key={y} x1="88" y1={y} x2="788" y2={y} stroke="var(--stage-grid-major)" strokeWidth="1.5" />
      ))}
      <line x1="88" y1="68" x2="88" y2="412" stroke="var(--stage-border-strong)" strokeWidth="2.5" />
      <line x1="88" y1="412" x2="796" y2="412" stroke="var(--stage-border-strong)" strokeWidth="2.5" />

      {/* Target 30° steady line */}
      <line x1="88" y1="220" x2="788" y2="220" stroke="var(--stage-stable)" strokeWidth="2.5" strokeDasharray="9 7" />
      <text x="74" y="226" textAnchor="end" fontSize="18" fontWeight="800" fill="var(--stage-stable)">30°</text>
      <text x="74" y="416" textAnchor="end" fontSize="16" fontWeight="700" fill="var(--stage-ink-muted)">0°</text>
      <text x="780" y="446" textAnchor="end" fontSize="17" fontWeight="700" fill="var(--stage-ink-muted)">时间 t (s)</text>

      {/* Ship C: Violent underdamped oscillation (red) */}
      <m.path
        d="M 88 412 C 145 404, 185 88, 246 96 C 304 104, 344 316, 408 300 C 468 284, 514 168, 578 186 C 638 202, 692 238, 788 220"
        fill="none"
        stroke="var(--stage-unstable)"
        strokeWidth="4"
        initial={{ pathLength: 0.1 }}
        animate={{ pathLength: 1, opacity: beatIndex === 0 ? 1 : 0.7 }}
        transition={{ duration: 0.9, ease: STAGE_EASE_OUT }}
      />

      {/* Ship A: Slow overdamped (amber) */}
      <m.path
        d="M 88 412 C 180 398, 300 326, 440 272 C 560 236, 680 226, 788 222"
        fill="none"
        stroke="var(--stage-amber)"
        strokeWidth="4"
        strokeDasharray="10 6"
        initial={{ pathLength: 0.1 }}
        animate={{ pathLength: 1, opacity: beatIndex === 0 ? 1 : 0.7 }}
        transition={{ duration: 0.9, delay: 0.12, ease: STAGE_EASE_OUT }}
      />

      {/* Ship B: Optimal underdamped ζ ≈ 0.707 (accent bright) */}
      <m.path
        d="M 88 412 C 142 396, 198 214, 274 206 C 344 198, 412 224, 520 220 L 788 220"
        fill="none"
        stroke="var(--stage-accent)"
        strokeWidth="5"
        initial={{ pathLength: 0.1 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.24, ease: STAGE_EASE_OUT }}
      />

      {/* Legend pills */}
      <g>
        <rect x="114" y="34" width="206" height="38" rx="11" fill="var(--stage-unstable-soft)" stroke="var(--stage-unstable-border)" strokeWidth="1.5" />
        <text x="217" y="59" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-unstable)">
          丙船：冲得猛 · 震荡久
        </text>
        <rect x="336" y="34" width="218" height="38" rx="11" fill="var(--stage-accent-soft)" stroke="var(--stage-accent-border)" strokeWidth="2" />
        <text x="445" y="59" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-accent)">
          乙船：快准稳（黄金阻尼）
        </text>
        <rect x="570" y="34" width="210" height="38" rx="11" fill="var(--stage-amber-soft)" stroke="var(--stage-amber-border)" strokeWidth="1.5" />
        <text x="675" y="59" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--stage-amber)">
          甲船：无超调 · 慢如蜗牛
        </text>
      </g>

      {/* Bottom three metric questions */}
      <rect x="96" y="454" width="206" height="34" rx="10" fill="var(--stage-surface)" stroke="var(--stage-border)" />
      <text x="199" y="477" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-accent)">多快？上升时间 tr</text>
      <rect x="322" y="454" width="206" height="34" rx="10" fill="var(--stage-surface)" stroke="var(--stage-border)" />
      <text x="425" y="477" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-unstable)">多冲？超调量 Mp</text>
      <rect x="548" y="454" width="206" height="34" rx="10" fill="var(--stage-surface)" stroke="var(--stage-border)" />
      <text x="651" y="477" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-stable)">多稳？调节时间 ts</text>
    </svg>
  );
}

/**
 * 2-2 Step 03: Typical test inputs (Step / Impulse / Ramp / Sinusoid) with beat spotlight.
 */
function TypicalTestInputsDiagram({ beatIndex }: { beatIndex: number }) {
  const panels = [
    {
      id: 'step',
      x: 24,
      y: 24,
      title: '单位阶跃 1(t)',
      laplace: 'R(s) = 1 / s',
      tag: '体检首选',
      tone: 'accent',
      focusBeats: [0, 2],
      inputPath: 'M 46 184 L 94 184 L 94 98 L 368 98',
      respPath: 'M 94 184 C 132 178, 168 78, 220 84 C 268 90, 304 104, 368 98',
    },
    {
      id: 'impulse',
      x: 440,
      y: 24,
      title: '单位脉冲 δ(t)',
      laplace: 'R(s) = 1',
      tag: '固有权重',
      tone: 'violet',
      focusBeats: [1, 2],
      inputPath: 'M 46 184 L 94 184 L 94 76 L 100 184 L 368 184',
      respPath: 'M 96 86 C 140 112, 200 162, 368 182',
    },
    {
      id: 'ramp',
      x: 24,
      y: 286,
      title: '单位斜坡 t·1(t)',
      laplace: 'R(s) = 1 / s²',
      tag: '等速跟踪',
      tone: 'amber',
      focusBeats: [1, 2],
      inputPath: 'M 46 184 L 94 184 L 368 78',
      respPath: 'M 94 184 C 156 182, 232 146, 368 98',
    },
    {
      id: 'sin',
      x: 440,
      y: 286,
      title: '正弦激励 sin(ωt)',
      laplace: '通往频域 Bode',
      tag: '下讲衔接',
      tone: 'stable',
      focusBeats: [2],
      inputPath: 'M 56 134 Q 100 72, 144 134 T 232 134 T 320 134 T 374 134',
      respPath: 'M 56 134 Q 112 88, 162 134 T 250 134 T 338 134',
    },
  ];

  return (
    <svg
      viewBox="0 0 860 548"
      className="h-full w-full"
      role="img"
      aria-label="控制系统四大典型测试输入信号与响应对比图"
    >
      <rect x="0" y="0" width="860" height="548" rx="18" fill="var(--stage-bg)" />

      {panels.map((p) => {
        const isActive = p.focusBeats.includes(Math.min(beatIndex, 2));
        const color = `var(--stage-${p.tone})`;
        const soft = `var(--stage-${p.tone}-soft)`;
        return (
          <m.g
            key={p.id}
            transform={`translate(${p.x}, ${p.y})`}
            animate={{ opacity: isActive ? 1 : 0.34 }}
            transition={{ duration: 0.35 }}
          >
            <rect
              x="0"
              y="0"
              width="396"
              height="238"
              rx="16"
              fill="var(--stage-surface)"
              stroke={isActive ? color : 'var(--stage-border)'}
              strokeWidth={isActive ? 2.8 : 1.5}
            />
            <text x="20" y="34" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">
              {p.title}
            </text>
            <rect x="242" y="12" width="136" height="32" rx="9" fill={soft} />
            <text x="310" y="34" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="800" fill={color}>
              {p.laplace}
            </text>

            {/* Mini axes */}
            <line x1="46" y1="184" x2="374" y2="184" stroke="var(--stage-border-strong)" strokeWidth="2" />
            <line x1="94" y1="62" x2="94" y2="196" stroke="var(--stage-border-strong)" strokeWidth="2" />

            {/* Input reference waveform */}
            <path d={p.inputPath} fill="none" stroke="var(--stage-ink-subtle)" strokeWidth="2.5" strokeDasharray="6 5" />
            {/* System response curve */}
            <path d={p.respPath} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />

            <text x="20" y="220" fontSize="16" fontWeight="700" fill="var(--stage-ink-muted)">
              虚线: 输入 r(t)　实线: 输出 c(t)
            </text>
            <text x="376" y="220" textAnchor="end" fontSize="16" fontWeight="800" fill={color}>
              {p.tag}
            </text>
          </m.g>
        );
      })}
    </svg>
  );
}

/**
 * 2-2 Step 13 & Entry Tab 3: Full-lesson 4-panel native vector summary infograph.
 */
function Unit22InfographDiagram({ beatIndex }: { beatIndex: number }) {
  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="2-2 时域响应基础全课知识总览信息图"
    >
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Panel 1: First-order 63.2% anchor */}
      <m.g animate={{ opacity: beatIndex === 0 || beatIndex === 1 ? 1 : 0.65 }} transition={{ duration: 0.3 }}>
        <rect x="24" y="24" width="396" height="224" rx="18" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
        <text x="44" y="56" fontSize="19" fontWeight="800" fill="var(--stage-accent)">① 一阶系统铁律 (无超调)</text>
        <line x1="52" y1="196" x2="390" y2="196" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="52" y1="86" x2="390" y2="86" stroke="var(--stage-stable)" strokeWidth="1.5" strokeDasharray="6 5" />
        <path d="M 52 196 C 102 128, 178 92, 390 87" fill="none" stroke="var(--stage-accent)" strokeWidth="4" />
        <circle cx="136" cy="126" r="7" fill="var(--stage-amber)" />
        <line x1="136" y1="126" x2="136" y2="196" stroke="var(--stage-amber)" strokeWidth="2" strokeDasharray="4 4" />
        <text x="150" y="132" fontSize="17" fontWeight="800" fill="var(--stage-amber)">t = T → 63.2%</text>
        <text x="44" y="228" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--stage-ink-muted)">
          tr ≈ 2.2T · ts(±2%) ≈ 4T
        </text>
      </m.g>

      {/* Panel 2: Second-order 4-regime spectrum */}
      <m.g animate={{ opacity: beatIndex === 0 || beatIndex === 1 ? 1 : 0.65 }} transition={{ duration: 0.3 }}>
        <rect x="440" y="24" width="396" height="224" rx="18" fill="var(--stage-surface)" stroke="var(--stage-amber)" strokeWidth="2.2" />
        <text x="460" y="56" fontSize="19" fontWeight="800" fill="var(--stage-amber)">② 二阶系统四大阻尼谱</text>
        <line x1="468" y1="196" x2="808" y2="196" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="468" y1="122" x2="808" y2="122" stroke="var(--stage-border-strong)" strokeWidth="1.5" strokeDasharray="5 5" />
        <path d="M 468 196 C 508 66, 548 180, 592 78 C 632 174, 678 86, 728 164" fill="none" stroke="var(--stage-unstable)" strokeWidth="2.5" strokeDasharray="4 4" />
        <path d="M 468 196 C 516 114, 560 112, 622 124 L 806 122" fill="none" stroke="var(--stage-accent)" strokeWidth="4" />
        <path d="M 468 196 C 556 176, 650 138, 806 124" fill="none" stroke="var(--stage-stable)" strokeWidth="3" />
        <text x="460" y="228" fontSize="16" fontWeight="700" fill="var(--stage-ink-muted)">
          ζ=0 震荡 · 0&lt;ζ&lt;1 欠阻尼 · ζ≥1 无超调
        </text>
      </m.g>

      {/* Panel 3: s-plane geometry triangle */}
      <m.g animate={{ opacity: beatIndex === 0 || beatIndex === 1 ? 1 : 0.65 }} transition={{ duration: 0.3 }}>
        <rect x="24" y="272" width="396" height="224" rx="18" fill="var(--stage-surface)" stroke="var(--stage-violet)" strokeWidth="2.2" />
        <text x="44" y="304" fontSize="19" fontWeight="800" fill="var(--stage-violet)">③ s 平面极点几何三角</text>
        {/* Axes */}
        <line x1="60" y1="432" x2="386" y2="432" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="340" y1="322" x2="340" y2="466" stroke="var(--stage-border-strong)" strokeWidth="2" />
        {/* Triangle (origin at 340,432; pole at 176,342) */}
        <polygon points="340,432 176,432 176,342" fill="var(--stage-violet-soft)" stroke="var(--stage-violet)" strokeWidth="2.5" />
        <text x="256" y="456" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-stable)">σ = ζωn (控 ts)</text>
        <text x="166" y="392" textAnchor="end" fontSize="17" fontWeight="800" fill="var(--stage-amber)">ωd (控 tp)</text>
        <text x="266" y="376" fontSize="17" fontWeight="800" fill="var(--stage-violet)">ωn, θ (控 Mp)</text>
      </m.g>

      {/* Panel 4: Feasible wedge region */}
      <m.g animate={{ opacity: beatIndex === 0 || beatIndex >= 1 ? 1 : 0.65 }} transition={{ duration: 0.3 }}>
        <rect x="440" y="272" width="396" height="224" rx="18" fill="var(--stage-surface)" stroke="var(--stage-stable)" strokeWidth="2.2" />
        <text x="460" y="304" fontSize="19" fontWeight="800" fill="var(--stage-stable)">④ 反向设计：绿色楔形可行域</text>
        <line x1="468" y1="400" x2="808" y2="400" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="760" y1="322" x2="760" y2="472" stroke="var(--stage-border-strong)" strokeWidth="2" />
        {/* Green feasible wedge left of x=650 inside ±60° cone from (760,400) */}
        <polygon points="480,326 650,342 650,458 480,474" fill="var(--stage-stable-soft)" stroke="var(--stage-stable)" strokeWidth="2.5" />
        <line x1="650" y1="324" x2="650" y2="472" stroke="var(--stage-stable)" strokeWidth="2" strokeDasharray="5 4" />
        <circle cx="576" cy="376" r="7" fill="var(--stage-stable)" />
        <text x="564" y="405" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-stable)">达标可行域</text>
        <text x="460" y="486" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--stage-ink-muted)">
          Mp≤16.3%(ζ≥0.5) ∩ ts≤2s(σ≥2)
        </text>
      </m.g>
    </svg>
  );
}

export function NativeStageDiagram({
  diagramId,
  diagramRef,
  spec,
  beatIndex = 0,
}: {
  diagramId?: NativeStageDiagramId | null;
  diagramRef?: string | null;
  spec?: NativeDiagramSpec | null;
  beatIndex?: number;
}) {
  if (diagramRef) {
    return (
      <div data-native-diagram={diagramRef} className="h-full w-full overflow-y-auto px-1">
        <LiveDiagramRenderer diagramRef={diagramRef} beatIndex={beatIndex} compact />
      </div>
    );
  }
  if (spec) {
    return <DeclarativeNativeDiagram spec={spec} beatIndex={beatIndex} />;
  }
  if (!diagramId) return null;
  return (
    <div data-native-diagram={diagramId} className="h-full w-full">
      {diagramId === 'unit-1-1-hero' && <Unit11HeroDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-nomoto-model' && <ShipNomotoModelDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-roadmap' && <Unit11RoadmapDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-infograph' && <Unit11InfographDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-hero' && <Unit22HeroDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-test-inputs' && <TypicalTestInputsDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-infograph' && <Unit22InfographDiagram beatIndex={beatIndex} />}
    </div>
  );
}
