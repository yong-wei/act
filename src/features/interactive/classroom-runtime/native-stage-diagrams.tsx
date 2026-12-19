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
  | 'unit-1-1-cruise-hero-2026'
  | 'unit-1-1-open-loop-2026'
  | 'unit-1-1-closed-loop-2026'
  | 'unit-1-1-composite-2026'
  | 'unit-1-1-summary-2026'
  | 'unit-1-2-ship-heading-hero-2026'
  | 'unit-1-2-engineering-loop-2026'
  | 'unit-1-2-loop-sweep-2026'
  | 'unit-1-2-summary-2026'
  | 'unit-2-2-hero'
  | 'unit-2-2-test-inputs'
  | 'unit-2-2-infograph';

const ASSET_TO_DIAGRAM_ID: Record<string, NativeStageDiagramId> = {
  '1-1-cover-comic.png': 'unit-1-1-hero',
  '1-1-open-loop-block.png': 'unit-1-1-nomoto-model',
  '1-1-example-correction-triptych.png': 'unit-1-1-roadmap',
  '1-1-info.png': 'unit-1-1-infograph',
  'unit-1-1-cruise-hero-2026': 'unit-1-1-cruise-hero-2026',
  'unit-1-1-open-loop-2026': 'unit-1-1-open-loop-2026',
  '1-1-ship-open-loop-2026.webp': 'unit-1-1-open-loop-2026',
  'unit-1-1-closed-loop-2026': 'unit-1-1-closed-loop-2026',
  '1-1-ship-closed-loop-2026.webp': 'unit-1-1-closed-loop-2026',
  'unit-1-1-composite-2026': 'unit-1-1-composite-2026',
  '1-1-ship-composite-2026.webp': 'unit-1-1-composite-2026',
  'unit-1-1-summary-2026': 'unit-1-1-summary-2026',
  'unit-1-2-ship-heading-hero-2026': 'unit-1-2-ship-heading-hero-2026',
  'unit-1-2-engineering-loop-2026': 'unit-1-2-engineering-loop-2026',
  '1-2-engineering-loop-2026.webp': 'unit-1-2-engineering-loop-2026',
  'unit-1-2-loop-sweep-2026': 'unit-1-2-loop-sweep-2026',
  'unit-1-2-summary-2026': 'unit-1-2-summary-2026',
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
    if (stepId === 'step-01') return 'unit-1-1-cruise-hero-2026';
    if (stepId === 'step-05') return 'unit-1-1-open-loop-2026';
    if (stepId === 'step-06') return 'unit-1-1-closed-loop-2026';
    if (stepId === 'step-09') return 'unit-1-1-composite-2026';
    if (stepId === 'step-13') return 'unit-1-1-summary-2026';
    return null;
  }
  if (lessonId === '1-2') {
    if (stepId === 'step-01') return 'unit-1-2-ship-heading-hero-2026';
    if (stepId === 'step-02' || stepId === 'step-06') return 'unit-1-2-engineering-loop-2026';
    if (stepId === 'step-08') return 'unit-1-2-loop-sweep-2026';
    if (stepId === 'step-12') return 'unit-1-2-summary-2026';
    return null;
  }
  if (lessonId === '2-2') {
    if (stepId === 'step-01') return 'unit-2-2-hero';
    if (stepId === 'step-03') return 'unit-2-2-test-inputs';
    if (stepId === 'step-13') return 'unit-2-2-infograph';
  }
  return null;
}

/**
 * 1-1 (2026) Step 01: Far-ocean vessel constant-speed cruise scene under headwind and cargo load.
 */
function Unit11CruiseHero2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusConditions = beatIndex === 0;
  const focusQuestion = beatIndex >= 1;

  return (
    <svg
      viewBox="0 0 860 500"
      className="h-full w-full"
      role="img"
      aria-label="远洋船舶定速巡航情景示意图"
    >
      <defs>
        <marker id="u11-26-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u11-26-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
        <marker id="u11-26-arrow-stable" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-stable)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="860" height="500" rx="18" fill="var(--stage-bg)" />

      {/* Sea waves */}
      {[320, 355, 390, 425].map((y) => (
        <path
          key={y}
          d={`M 28 ${y} Q 230 ${y - 9} 430 ${y} T 832 ${y}`}
          fill="none"
          stroke="var(--stage-grid-major)"
          strokeWidth="1.8"
        />
      ))}

      {/* Target speed banner */}
      <g opacity={focusConditions || focusQuestion ? 1 : 0.7}>
        <rect x="36" y="30" width="290" height="62" rx="14" fill="var(--stage-stable-soft)" stroke="var(--stage-stable)" strokeWidth="2" />
        <text x="56" y="56" fontSize="17" fontWeight="800" fill="var(--stage-stable)">巡航任务目标</text>
        <text x="56" y="80" fontSize="20" fontWeight="800" fill="var(--stage-ink-strong)">给定航速 r = 10 节</text>
      </g>

      {/* Headwind d(t) arrows */}
      <m.g
        animate={{ opacity: focusConditions ? 1 : 0.55, x: focusConditions ? [0, -8, 0] : 0 }}
        transition={{ duration: 2.2, repeat: focusConditions ? Infinity : 0, ease: 'easeInOut' }}
      >
        <rect x="520" y="30" width="304" height="68" rx="14" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="2" />
        <text x="540" y="56" fontSize="17" fontWeight="800" fill="var(--stage-amber)">迎面逆风扰动 d = -1</text>
        <text x="540" y="82" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">等效推力损失，拖慢实测航速 y</text>
        <line x1="780" y1="150" x2="640" y2="150" stroke="var(--stage-amber)" strokeWidth="4" markerEnd="url(#u11-26-arrow-amber)" />
        <line x1="760" y1="190" x2="620" y2="190" stroke="var(--stage-amber)" strokeWidth="3.5" markerEnd="url(#u11-26-arrow-amber)" />
      </m.g>

      {/* Vessel hull & bridge */}
      <m.g
        animate={{ y: focusQuestion ? [0, -3, 0] : 0 }}
        transition={{ duration: 2.8, repeat: focusQuestion ? Infinity : 0, ease: 'easeInOut' }}
      >
        <path
          d="M 190 300 L 610 300 L 560 358 L 220 358 Z"
          fill="var(--stage-surface-elevated)"
          stroke="var(--stage-accent)"
          strokeWidth="3.2"
        />
        <rect x="260" y="222" width="120" height="78" rx="10" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.4" />
        <rect x="282" y="238" width="76" height="26" rx="6" fill="var(--stage-accent-soft)" />
        <text x="320" y="256" textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--stage-accent)">驾驶台</text>
        {/* Cargo containers */}
        <rect x="405" y="254" width="150" height="46" rx="8" fill="var(--stage-violet-soft)" stroke="var(--stage-violet)" strokeWidth="2" />
        <text x="480" y="282" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-violet)">载重变化 a = 2 → 1.8</text>
        {/* Thrust arrow */}
        <line x1="92" y1="328" x2="184" y2="328" stroke="var(--stage-accent)" strokeWidth="4.5" markerEnd="url(#u11-26-arrow-accent)" />
        <text x="136" y="312" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-accent)">推力 u</text>
        {/* Output arrow */}
        <line x1="616" y1="328" x2="758" y2="328" stroke="var(--stage-stable)" strokeWidth="4.5" markerEnd="url(#u11-26-arrow-stable)" />
        <text x="688" y="312" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-stable)">实际航速 y(t)</text>
      </m.g>

      {/* Bottom core inquiry bar */}
      <m.g
        animate={{ opacity: focusQuestion ? 1 : 0.48 }}
        transition={{ duration: 0.35, ease: STAGE_EASE_OUT }}
      >
        <rect x="36" y="420" width="788" height="58" rx="14" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
        <text x="430" y="455" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">
          不靠人工盯表手推油门，机器怎样根据测速与风况自动把航速稳在 10 节附近？
        </text>
      </m.g>
    </svg>
  );
}

/**
 * 1-1 (2026) Step 05: Unidirectional open-loop topology (no feedback wire, no summing minus).
 */
function Unit11OpenLoop2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusForward = beatIndex === 0;
  const focusModel = beatIndex === 1;
  const focusDrop = beatIndex >= 2;

  return (
    <svg viewBox="0 0 880 420" className="h-full w-full" role="img" aria-label="船舶定速开环控制结构图">
      <defs>
        <marker id="u11-ol-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u11-ol-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="880" height="420" rx="18" fill="var(--stage-bg)" />

      {/* Reference input r */}
      <g opacity={focusForward || focusModel ? 1 : 0.7}>
        <rect x="28" y="136" width="136" height="72" rx="14" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.5" />
        <text x="96" y="166" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">目标航速</text>
        <text x="96" y="192" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-accent)">r = 10 节</text>
      </g>

      <line x1="164" y1="172" x2="226" y2="172" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-ol-arrow)" />

      {/* Preset open-loop controller */}
      <g opacity={focusForward || focusModel ? 1 : 0.7}>
        <rect x="234" y="128" width="176" height="88" rx="14" fill="var(--stage-surface-elevated)" stroke="var(--stage-accent)" strokeWidth="3" />
        <text x="322" y="162" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">预设控制指令</text>
        <text x="322" y="192" textAnchor="middle" fontSize="17" fontFamily="monospace" fontWeight="800" fill="var(--stage-accent)">u = 5（固定）</text>
      </g>

      <line x1="410" y1="172" x2="480" y2="172" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-ol-arrow)" />

      {/* Disturbance summing into plant */}
      <g opacity={focusDrop ? 1 : 0.65}>
        <line x1="510" y1="48" x2="510" y2="138" stroke="var(--stage-amber)" strokeWidth="3.5" markerEnd="url(#u11-ol-amber)" />
        <rect x="424" y="20" width="172" height="44" rx="10" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="1.8" />
        <text x="510" y="48" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-amber)">逆风扰动 d</text>
        <circle cx="510" cy="172" r="22" fill="var(--stage-surface)" stroke="var(--stage-amber)" strokeWidth="2.5" />
        <text x="510" y="179" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--stage-ink-strong)">+</text>
      </g>

      <line x1="532" y1="172" x2="582" y2="172" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-ol-arrow)" />

      {/* Plant */}
      <g opacity={focusModel || focusDrop ? 1 : 0.7}>
        <rect x="590" y="128" width="180" height="88" rx="14" fill="var(--stage-surface-elevated)" stroke="var(--stage-accent)" strokeWidth="3" />
        <text x="680" y="158" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">船体与推进装置</text>
        <text x="680" y="182" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="800" fill="var(--stage-accent)">y = a(u + d)</text>
        <text x="680" y="204" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--stage-ink-muted)">满载时 a = 2 → 1.8</text>
      </g>

      <line x1="770" y1="172" x2="848" y2="172" stroke="var(--stage-stable)" strokeWidth="3.5" markerEnd="url(#u11-ol-arrow)" />
      <text x="810" y="154" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-stable)">y(t)</text>

      {/* Explicit missing-feedback dashed callout + 3-card operating-point readout */}
      <g>
        <rect
          x="24"
          y="252"
          width="832"
          height="148"
          rx="16"
          fill="var(--stage-surface)"
          stroke={focusDrop ? 'var(--stage-amber)' : 'var(--stage-border)'}
          strokeWidth="2.2"
          strokeDasharray="8 6"
        />
        <text x="440" y="280" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-amber)">
          单向控制链路：无测速回传，控制器看不见实际航速 y(t)
        </text>

        <rect x="42" y="294" width="256" height="58" rx="10" fill="var(--stage-surface-elevated)" stroke="var(--stage-border)" strokeWidth="1.4" />
        <text x="170" y="317" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-ink-muted)">静水 (a=2, d=0)</text>
        <text x="170" y="340" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-stable)">y = 10.0 节（达标）</text>

        <rect x="312" y="294" width="256" height="58" rx="10" fill="var(--stage-surface-elevated)" stroke="var(--stage-amber)" strokeWidth="1.4" />
        <text x="440" y="317" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-ink-muted)">逆风 (d=−1)</text>
        <text x="440" y="340" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-unstable)">y = 8.0 节（掉 2.0 节）</text>

        <rect x="582" y="294" width="256" height="58" rx="10" fill="var(--stage-surface-elevated)" stroke="var(--stage-amber)" strokeWidth="1.4" />
        <text x="710" y="317" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-ink-muted)">满载 (a=1.8)</text>
        <text x="710" y="340" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-amber)">y = 9.0 节（掉 1.0 节）</text>

        <text x="440" y="380" textAnchor="middle" fontSize="14.5" fontWeight="600" fill="var(--stage-ink-muted)">
          结构简单、不引入测量噪声，但对风浪和载重变化毫无自主补偿能力
        </text>
      </g>
    </svg>
  );
}

/**
 * 1-1 (2026) Step 06: Negative-feedback closed-loop block diagram with explicit signal terms.
 */
function Unit11ClosedLoop2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusFeedback = beatIndex === 0;
  const focusCompare = beatIndex === 1;
  const focusAction = beatIndex === 2;
  const focusDistNoise = beatIndex >= 3;

  return (
    <svg viewBox="0 0 880 420" className="h-full w-full" role="img" aria-label="负反馈闭环控制系统结构图">
      <defs>
        <marker id="u11-cl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u11-cl-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="880" height="420" rx="18" fill="var(--stage-bg)" />

      {/* r(t) */}
      <line x1="28" y1="150" x2="118" y2="150" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cl-arrow)" />
      <text x="72" y="134" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">目标 r(t)</text>

      {/* Comparison junction (+ / -) */}
      <g opacity={focusCompare || focusAction ? 1 : 0.72}>
        <circle cx="146" cy="150" r="24" fill="var(--stage-surface)" stroke={focusCompare ? 'var(--stage-stable)' : 'var(--stage-accent)'} strokeWidth="3.2" />
        <text x="116" y="138" fontSize="18" fontWeight="800" fill="var(--stage-stable)">+</text>
        <text x="158" y="190" fontSize="22" fontWeight="800" fill="var(--stage-unstable)">−</text>
      </g>

      {/* e(t) */}
      <line x1="170" y1="150" x2="256" y2="150" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cl-arrow)" />
      <text x="213" y="134" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-stable)">偏差 e=r−yₘ</text>

      {/* Controller */}
      <g opacity={focusAction || focusCompare ? 1 : 0.72}>
        <rect x="264" y="106" width="160" height="88" rx="14" fill="var(--stage-surface-elevated)" stroke="var(--stage-accent)" strokeWidth="3" />
        <text x="344" y="142" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">控制器</text>
        <text x="344" y="172" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="800" fill="var(--stage-accent)">u = K·e(t)</text>
      </g>

      {/* u(t) */}
      <line x1="424" y1="150" x2="504" y2="150" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cl-arrow)" />
      <text x="464" y="134" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-accent)">u(t)</text>

      {/* d(t) disturbance entry */}
      <g opacity={focusDistNoise ? 1 : 0.52}>
        <line x1="530" y1="42" x2="530" y2="120" stroke="var(--stage-amber)" strokeWidth="3.5" markerEnd="url(#u11-cl-amber)" />
        <rect x="456" y="14" width="148" height="36" rx="9" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="1.6" />
        <text x="530" y="38" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--stage-amber)">扰动 d(t)</text>
        <circle cx="530" cy="150" r="20" fill="var(--stage-surface)" stroke="var(--stage-amber)" strokeWidth="2.4" />
        <text x="530" y="157" textAnchor="middle" fontSize="20" fontWeight="800">+</text>
      </g>

      <line x1="550" y1="150" x2="600" y2="150" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cl-arrow)" />

      {/* Plant */}
      <rect x="608" y="106" width="176" height="88" rx="14" fill="var(--stage-surface-elevated)" stroke="var(--stage-accent)" strokeWidth="3" />
      <text x="696" y="142" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">被控对象</text>
      <text x="696" y="170" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-ink-muted)">船体与推进装置</text>

      {/* y(t) output */}
      <line x1="784" y1="150" x2="858" y2="150" stroke="var(--stage-stable)" strokeWidth="3.5" markerEnd="url(#u11-cl-arrow)" />
      <text x="824" y="132" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-stable)">y(t)</text>

      {/* Bottom feedback branch + sensor + n(t) */}
      <g opacity={focusFeedback || focusDistNoise ? 1 : 0.72}>
        <path d="M 812 150 L 812 316 L 610 316" fill="none" stroke="var(--stage-amber)" strokeWidth="3.5" markerEnd="url(#u11-cl-amber)" />
        <rect x="404" y="274" width="198" height="82" rx="14" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="2.8" />
        <text x="503" y="308" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">测速传感器</text>
        <text x="503" y="336" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-amber)">测量值 yₘ = y + n</text>
        <path d="M 404 316 L 146 316 L 146 178" fill="none" stroke="var(--stage-amber)" strokeWidth="3.5" markerEnd="url(#u11-cl-amber)" />
        <text x="276" y="302" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-amber)">回传 yₘ(t)</text>
      </g>

      {/* Noise n(t) arrow */}
      <g opacity={focusDistNoise ? 1 : 0.48}>
        <line x1="686" y1="382" x2="606" y2="332" stroke="var(--stage-unstable)" strokeWidth="2.8" markerEnd="url(#u11-cl-amber)" />
        <text x="722" y="392" fontSize="15" fontWeight="800" fill="var(--stage-unstable)">测量噪声 n(t)</text>
      </g>
    </svg>
  );
}

/**
 * 1-1 (2026) Step 09: Composite disturbance feedforward + target feedforward + negative feedback diagram.
 */
function Unit11Composite2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusFf = beatIndex === 0 || beatIndex >= 2;
  const focusFb = beatIndex >= 1;

  return (
    <svg viewBox="0 0 880 390" className="h-full w-full" role="img" aria-label="前馈与负反馈复合控制结构示意图">
      <defs>
        <marker id="u11-cp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u11-cp-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="880" height="390" rx="18" fill="var(--stage-bg)" />

      {/* Top disturbance feedforward branch */}
      <g opacity={focusFf ? 1 : 0.45}>
        <rect x="34" y="20" width="184" height="64" rx="12" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="2.2" />
        <text x="126" y="47" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-amber)">测风估计 d̂(t)</text>
        <text x="126" y="70" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--stage-ink-muted)">掉速前抢先感知</text>

        <line x1="218" y1="52" x2="294" y2="52" stroke="var(--stage-amber)" strokeWidth="3.2" markerEnd="url(#u11-cp-amber)" />

        <rect x="302" y="20" width="204" height="64" rx="12" fill="var(--stage-surface-elevated)" stroke="var(--stage-amber)" strokeWidth="2.6" />
        <text x="404" y="47" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">扰动前馈补偿</text>
        <text x="404" y="72" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="800" fill="var(--stage-amber)">u_ff = u₀ − d̂</text>

        <path d="M 506 52 L 520 52 L 520 144" fill="none" stroke="var(--stage-amber)" strokeWidth="3.2" markerEnd="url(#u11-cp-amber)" />
      </g>

      {/* Main feedback path */}
      <g opacity={focusFb ? 1 : 0.55}>
        <line x1="28" y1="176" x2="108" y2="176" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cp-arrow)" />
        <text x="64" y="156" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">r = 10</text>
        <circle cx="132" cy="176" r="22" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="3" />
        <text x="106" y="164" fontSize="18" fontWeight="800" fill="var(--stage-stable)">+</text>
        <text x="142" y="212" fontSize="20" fontWeight="800" fill="var(--stage-unstable)">−</text>

        <line x1="154" y1="176" x2="236" y2="176" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cp-arrow)" />
        <text x="195" y="158" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-stable)">e</text>

        <rect x="244" y="134" width="180" height="84" rx="14" fill="var(--stage-surface-elevated)" stroke="var(--stage-accent)" strokeWidth="2.8" />
        <text x="334" y="168" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">温和负反馈</text>
        <text x="334" y="198" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="800" fill="var(--stage-accent)">u_fb = K·e(t)</text>

        <line x1="424" y1="176" x2="492" y2="176" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cp-arrow)" />
      </g>

      {/* Control summation point */}
      <circle cx="520" cy="176" r="24" fill="var(--stage-stable-soft)" stroke="var(--stage-stable)" strokeWidth="3" />
      <text x="520" y="183" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--stage-stable)">+</text>

      <line x1="544" y1="176" x2="612" y2="176" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u11-cp-arrow)" />
      <text x="578" y="156" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-ink-strong)">总指令 u</text>

      {/* Plant */}
      <rect x="620" y="134" width="174" height="84" rx="14" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.8" />
      <text x="707" y="170" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">船舶对象</text>
      <text x="707" y="198" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--stage-accent)">y = a(u + d)</text>

      <line x1="794" y1="176" x2="854" y2="176" stroke="var(--stage-stable)" strokeWidth="3.5" markerEnd="url(#u11-cp-arrow)" />
      <text x="828" y="156" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-stable)">y</text>

      {/* Return loop */}
      <path d="M 812 176 L 812 322 L 132 322 L 132 202" fill="none" stroke="var(--stage-accent)" strokeWidth="3.2" markerEnd="url(#u11-cp-arrow)" />
      <rect x="242" y="296" width="440" height="50" rx="12" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
      <text x="462" y="328" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--stage-ink-strong)">实测航速回传兜底（减小满载与未知偏差）</text>
    </svg>
  );
}

/**
 * 1-1 (2026) Step 13 & Entry Tab 3: Zero-jargon 4-quadrant native infographic.
 */
function Unit11Summary2026Diagram({ beatIndex }: { beatIndex: number }) {
  const cards = [
    {
      x: 28,
      y: 28,
      title: '① 自动控制与核心信号',
      formula: 'e = r − yₘ ,  yₘ = y + n',
      desc: '测量实际输出 → 计算偏差 → 驱动执行机构纠偏',
      tone: 'accent',
    },
    {
      x: 442,
      y: 28,
      title: '② 开环 · 负反馈 · 正反馈',
      formula: '负反馈按偏差抵消｜正反馈扩大偏离',
      desc: '开环无回传怕风浪；极性接反会把微小偏离越推越远',
      tone: 'violet',
    },
    {
      x: 28,
      y: 274,
      title: '③ 前馈-反馈复合协同',
      formula: 'u = 5 − d̂ + K·e',
      desc: '可测扰动前馈先挡已知风，负反馈接力兜底未知负载变化',
      tone: 'amber',
    },
    {
      x: 442,
      y: 274,
      title: '④ 反馈的三类工程代价',
      formula: '残差 · 噪声 |Δu|=K|Δn| · 延迟振荡',
      desc: '有限 K 留残差、高 K 放大测速噪声、延迟过大易振荡，需增益权衡与复合',
      tone: 'stable',
    },
  ];

  return (
    <svg viewBox="0 0 860 520" className="h-full w-full" role="img" aria-label="1-1 自动控制基本概念与调节机制全景总结图">
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />
      <line x1="430" y1="60" x2="430" y2="460" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />
      <line x1="60" y1="260" x2="800" y2="260" stroke="var(--stage-border)" strokeWidth="2" strokeDasharray="6 6" />

      {cards.map((c, idx) => {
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
            <rect x={c.x + 20} y={c.y + 20} width="260" height="36" rx="10" fill={soft} />
            <text x={c.x + 34} y={c.y + 44} fontSize="18" fontWeight="800" fill={color}>
              {c.title}
            </text>
            <text x={c.x + 22} y={c.y + 104} fontSize="19" fontFamily="monospace" fontWeight="800" fill="var(--stage-ink-strong)">
              {c.formula}
            </text>
            <text x={c.x + 22} y={c.y + 150} fontSize="15.5" fontWeight="600" fill="var(--stage-ink-muted)">
              {c.desc.slice(0, 22)}
            </text>
            {c.desc.length > 22 && (
              <text x={c.x + 22} y={c.y + 178} fontSize="15.5" fontWeight="600" fill="var(--stage-ink-muted)">
                {c.desc.slice(22)}
              </text>
            )}
          </m.g>
        );
      })}
    </svg>
  );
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

/**
 * 1-2 (2026) Step 01: Ship heading turn scenario — gentle vs excessive rudder command.
 */
function Unit12ShipHeadingHero2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusShip = beatIndex === 0;
  const focusOscillation = beatIndex >= 1;

  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="船舶航向改向与打舵过猛振荡情景示意图"
    >
      <defs>
        <marker id="u12-26-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u12-26-arrow-unstable" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-unstable)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Left panel: Ship hull & inertia */}
      <m.g animate={{ opacity: focusShip || focusOscillation ? 1 : 0.65 }} transition={{ duration: 0.3 }}>
        <rect x="28" y="26" width="388" height="380" rx="16" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
        <text x="50" y="60" fontSize="18" fontWeight="800" fill="var(--stage-accent)">
          ① 改向任务：目标航向 30°
        </text>
        <text x="50" y="88" fontSize="15" fontWeight="600" fill="var(--stage-ink-muted)">
          万吨船体惯性大 · 舵角转动滞后于口令
        </text>

        {/* Sea guide tracks */}
        <line x1="60" y1="300" x2="386" y2="300" stroke="var(--stage-border-strong)" strokeWidth="2" strokeDasharray="6 5" />
        <text x="64" y="324" fontSize="14.5" fontWeight="700" fill="var(--stage-ink-muted)">原航向 0°</text>

        <line x1="60" y1="300" x2="378" y2="152" stroke="var(--stage-stable)" strokeWidth="3" strokeDasharray="8 6" />
        <rect x="220" y="114" width="176" height="34" rx="10" fill="var(--stage-stable-soft)" stroke="var(--stage-stable)" strokeWidth="1.5" />
        <text x="308" y="137" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-stable)">目标新航向 30°</text>

        {/* Turning ship silhouette */}
        <m.g
          style={{ transformOrigin: '215px 252px' }}
          animate={{ rotate: focusOscillation ? [-10, -34, -18, -28] : [-8, -24, -22] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M 110 232 L 280 232 Q 318 242 332 252 Q 318 262 280 272 L 110 272 Z"
            fill="var(--stage-surface-elevated)"
            stroke="var(--stage-accent)"
            strokeWidth="3"
          />
          <line x1="108" y1="252" x2="72" y2="272" stroke="var(--stage-amber)" strokeWidth="7" strokeLinecap="round" />
          <text x="210" y="258" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
            货轮转向
          </text>
        </m.g>

        <rect x="50" y="346" width="344" height="44" rx="10" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="1.5" />
        <text x="222" y="374" textAnchor="middle" fontSize="15.5" fontWeight="700" fill="var(--stage-amber)">
          舵机转角 + 船体惯性滞后 → 改向需要过程
        </text>
      </m.g>

      {/* Right panel: Gentle vs aggressive rudder heading curve */}
      <m.g animate={{ opacity: focusOscillation ? 1 : 0.72 }} transition={{ duration: 0.3 }}>
        <rect x="436" y="26" width="396" height="380" rx="16" fill="var(--stage-surface)" stroke={focusOscillation ? 'var(--stage-unstable)' : 'var(--stage-border)'} strokeWidth={focusOscillation ? 2.6 : 1.8} />
        <text x="458" y="60" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">
          ② 打舵越猛，结果反而越稳还是越摆？
        </text>

        {/* Chart axes */}
        <line x1="474" y1="334" x2="804" y2="334" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="474" y1="106" x2="474" y2="334" stroke="var(--stage-border-strong)" strokeWidth="2" />
        <line x1="474" y1="186" x2="804" y2="186" stroke="var(--stage-stable)" strokeWidth="2" strokeDasharray="6 5" />
        <text x="482" y="176" fontSize="14.5" fontWeight="800" fill="var(--stage-stable)">目标 30°</text>
        <text x="796" y="356" textAnchor="end" fontSize="14.5" fontWeight="700" fill="var(--stage-ink-muted)">时间</text>

        {/* Gentle rudder curve */}
        <path
          d="M 474 334 C 520 318, 560 226, 620 198 C 668 182, 725 186, 798 186"
          fill="none"
          stroke="var(--stage-stable)"
          strokeWidth="4"
        />

        {/* Aggressive rudder oscillatory curve */}
        <path
          d="M 474 334 C 492 246, 514 114, 540 120 C 566 126, 578 266, 608 258 C 638 250, 652 122, 682 128 C 712 134, 726 254, 756 248 C 776 244, 788 164, 800 156"
          fill="none"
          stroke="var(--stage-unstable)"
          strokeWidth="3.5"
        />

        {/* Legend boxes safely inside card */}
        <rect x="466" y="362" width="160" height="32" rx="8" fill="var(--stage-stable-soft)" />
        <text x="546" y="383" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="var(--stage-stable)">柔和调舵：平稳贴近</text>

        <rect x="640" y="362" width="174" height="32" rx="8" fill="var(--stage-unstable-soft)" />
        <text x="727" y="383" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="var(--stage-unstable)">猛打满舵：冲过头反复摆</text>
      </m.g>

      {/* Bottom inquiry bar */}
      <m.g animate={{ opacity: focusOscillation ? 1 : 0.6 }} transition={{ duration: 0.3, ease: STAGE_EASE_OUT }}>
        <rect x="28" y="424" width="804" height="72" rx="14" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
        <text x="430" y="456" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--stage-ink-strong)">
          怎样定量衡量“稳、快、准”？为什么单纯调大纠偏旋钮反而先冲过头、再越线振荡？
        </text>
        <text x="430" y="482" textAnchor="middle" fontSize="15.5" fontWeight="700" fill="var(--stage-accent)">
          本讲把直觉变成三把量化尺子与三张联动观察窗口
        </text>
      </m.g>
    </svg>
  );
}

/**
 * 1-2 (2026) Step 02 & 06: 6-step engineering iterative workflow loop.
 */
function Unit12EngineeringLoop2026Diagram({ beatIndex }: { beatIndex: number }) {
  const focusTop = beatIndex === 0;
  const focusBottom = beatIndex >= 1;

  const nodes = [
    { id: 1, row: 0, x: 36, y: 40, title: '① 立性能标尺', desc: '把稳快准写清', tone: 'accent' },
    { id: 2, row: 0, x: 315, y: 40, title: '② 建系统模型', desc: '梳理动态因果规律', tone: 'accent' },
    { id: 3, row: 0, x: 594, y: 40, title: '③ 三域做诊断', desc: '时间·极点·扫频联动', tone: 'amber' },
    { id: 4, row: 1, x: 594, y: 218, title: '④ 综合调控制', desc: '选结构并配好参数', tone: 'violet' },
    { id: 5, row: 1, x: 315, y: 218, title: '⑤ 数字仿检验', desc: '数字窗口多档体检', tone: 'stable' },
    { id: 6, row: 1, x: 36, y: 218, title: '⑥ 实船与回退', desc: '实船微调·不达标回退', tone: 'stable' },
  ];

  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="控制工程六步闭环迭代工作流图"
    >
      <defs>
        <marker id="u12-eng-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
        </marker>
        <marker id="u12-eng-ret" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-amber)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Connecting forward arrows */}
      <line x1="270" y1="98" x2="306" y2="98" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u12-eng-arrow)" />
      <line x1="549" y1="98" x2="585" y2="98" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u12-eng-arrow)" />
      <line x1="709" y1="160" x2="709" y2="208" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u12-eng-arrow)" />
      <line x1="588" y1="276" x2="552" y2="276" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u12-eng-arrow)" />
      <line x1="309" y1="276" x2="273" y2="276" stroke="var(--stage-accent)" strokeWidth="3.5" markerEnd="url(#u12-eng-arrow)" />

      {/* 6 cards */}
      {nodes.map((node) => {
        const active = node.row === 0 ? focusTop : focusBottom;
        const color = `var(--stage-${node.tone})`;
        const soft = `var(--stage-${node.tone}-soft)`;
        return (
          <m.g key={node.id} animate={{ opacity: active ? 1 : 0.48 }} transition={{ duration: 0.3 }}>
            <rect
              x={node.x}
              y={node.y}
              width="230"
              height="116"
              rx="16"
              fill={active ? soft : 'var(--stage-surface)'}
              stroke={active ? color : 'var(--stage-border)'}
              strokeWidth={active ? 2.6 : 1.5}
            />
            <text x={node.x + 115} y={node.y + 46} textAnchor="middle" fontSize="20" fontWeight="800" fill={color}>
              {node.title}
            </text>
            <text x={node.x + 115} y={node.y + 82} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">
              {node.desc}
            </text>
          </m.g>
        );
      })}

      {/* Feedback iteration bar & upward return links */}
      <m.g animate={{ opacity: focusBottom ? 1 : 0.55 }} transition={{ duration: 0.3 }}>
        <path
          d="M 151 334 L 151 384 L 709 384"
          fill="none"
          stroke="var(--stage-amber)"
          strokeWidth="3"
          strokeDasharray="7 5"
        />
        <line x1="430" y1="384" x2="430" y2="342" stroke="var(--stage-amber)" strokeWidth="3" markerEnd="url(#u12-eng-ret)" />
        <line x1="709" y1="384" x2="709" y2="342" stroke="var(--stage-amber)" strokeWidth="3" markerEnd="url(#u12-eng-ret)" />

        <rect x="36" y="406" width="788" height="84" rx="16" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="2.2" />
        <text x="430" y="440" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--stage-amber)">
          控制工程不是“一竿子算到底”，而是闭环迭代回路
        </text>
        <text x="430" y="470" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">
          任一步不达标都要回退重调：建模失准重测对象、稳态差改结构、仿真不过关再改参数
        </text>
      </m.g>
    </svg>
  );
}

/**
 * 1-2 (2026) Step 08: Guide to reading the 3 linked windows without premature jargon.
 */
function Unit12LoopSweep2026Diagram({ beatIndex }: { beatIndex: number }) {
  const activeIdx = Math.min(beatIndex, 2);

  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="本课程三域联动窗口读图指引（零超前术语版）"
    >
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Window 1: Time domain */}
      <m.g animate={{ opacity: activeIdx === 0 ? 1 : 0.48 }} transition={{ duration: 0.3 }}>
        <rect
          x="26"
          y="28"
          width="256"
          height="392"
          rx="16"
          fill="var(--stage-surface)"
          stroke={activeIdx === 0 ? 'var(--stage-accent)' : 'var(--stage-border)'}
          strokeWidth={activeIdx === 0 ? 3 : 1.6}
        />
        <text x="154" y="64" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--stage-accent)">
          窗口 A · 时间历程
        </text>
        <text x="154" y="92" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-ink-muted)">
          直接看航向怎么一步步变
        </text>
        <rect x="44" y="114" width="220" height="170" rx="12" fill="var(--stage-bg)" stroke="var(--stage-border)" strokeWidth="1.2" />
        {/* Tolerance band */}
        <rect x="54" y="160" width="200" height="22" fill="var(--stage-stable-soft)" />
        <line x1="54" y1="171" x2="254" y2="171" stroke="var(--stage-stable)" strokeWidth="1.6" strokeDasharray="5 4" />
        <path d="M 54 270 C 86 244, 112 132, 138 138 C 164 144, 178 188, 212 173 L 254 171" fill="none" stroke="var(--stage-accent)" strokeWidth="3.5" />
        <text x="154" y="318" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 上升快慢 · 冲过头幅度
        </text>
        <text x="154" y="346" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 落稳耗时（±5%误差带）
        </text>
        <text x="154" y="388" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-accent)">
          回答：实际表现过不过关？
        </text>
      </m.g>

      {/* Window 2: Pole map */}
      <m.g animate={{ opacity: activeIdx === 1 ? 1 : 0.48 }} transition={{ duration: 0.3 }}>
        <rect
          x="302"
          y="28"
          width="256"
          height="392"
          rx="16"
          fill="var(--stage-surface)"
          stroke={activeIdx === 1 ? 'var(--stage-stable)' : 'var(--stage-border)'}
          strokeWidth={activeIdx === 1 ? 3 : 1.6}
        />
        <text x="430" y="64" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--stage-stable)">
          窗口 B · 极点地图
        </text>
        <text x="430" y="92" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-ink-muted)">
          左半收敛安全 · 右半发散失稳
        </text>
        <rect x="320" y="114" width="220" height="170" rx="12" fill="var(--stage-bg)" stroke="var(--stage-border)" strokeWidth="1.2" />
        <rect x="322" y="116" width="138" height="166" rx="10" fill="var(--stage-stable-soft)" />
        <rect x="460" y="116" width="78" height="166" rx="10" fill="var(--stage-unstable-soft)" />
        <line x1="460" y1="120" x2="460" y2="278" stroke="var(--stage-unstable)" strokeWidth="2.4" strokeDasharray="5 4" />
        <line x1="326" y1="199" x2="534" y2="199" stroke="var(--stage-border-strong)" strokeWidth="1.6" />
        <circle cx="404" cy="160" r="6" fill="var(--stage-accent)" />
        <circle cx="404" cy="238" r="6" fill="var(--stage-accent)" />
        <text x="386" y="140" textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--stage-stable)">左半收敛区</text>
        <text x="499" y="140" textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--stage-unstable)">右半发散</text>
        <text x="430" y="318" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 点越靠左：衰减越快
        </text>
        <text x="430" y="346" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 穿过虚轴到右半：立即失稳
        </text>
        <text x="430" y="388" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-stable)">
          回答：根源是否还守在左半区？
        </text>
      </m.g>

      {/* Window 3: Loop sine sweep */}
      <m.g animate={{ opacity: activeIdx === 2 ? 1 : 0.48 }} transition={{ duration: 0.3 }}>
        <rect
          x="578"
          y="28"
          width="256"
          height="392"
          rx="16"
          fill="var(--stage-surface)"
          stroke={activeIdx === 2 ? 'var(--stage-violet)' : 'var(--stage-border)'}
          strokeWidth={activeIdx === 2 ? 3 : 1.6}
        />
        <text x="706" y="64" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--stage-violet)">
          窗口 C · 回路扫频
        </text>
        <text x="706" y="92" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-ink-muted)">
          正弦打舵一圈后的放大与滞后
        </text>
        <rect x="596" y="114" width="220" height="170" rx="12" fill="var(--stage-bg)" stroke="var(--stage-border)" strokeWidth="1.2" />
        <line x1="608" y1="156" x2="804" y2="156" stroke="var(--stage-amber)" strokeWidth="1.8" strokeDasharray="5 4" />
        <text x="798" y="148" textAnchor="end" fontSize="13.5" fontWeight="800" fill="var(--stage-amber)">放大倍数 = 1</text>
        <path d="M 608 132 Q 704 156 800 188" fill="none" stroke="var(--stage-violet)" strokeWidth="3.2" />
        <circle cx="697" cy="156" r="4.5" fill="var(--stage-amber)" />
        <line x1="697" y1="156" x2="697" y2="233" stroke="var(--stage-stable)" strokeWidth="1.6" strokeDasharray="3 3" />
        <line x1="608" y1="252" x2="804" y2="252" stroke="var(--stage-unstable)" strokeWidth="1.8" strokeDasharray="5 4" />
        <text x="798" y="272" textAnchor="end" fontSize="13.5" fontWeight="800" fill="var(--stage-unstable)">滞后 180° 红线</text>
        <path d="M 608 214 Q 697 232 800 266" fill="none" stroke="var(--stage-accent)" strokeWidth="3.2" />
        <circle cx="697" cy="233" r="4.5" fill="var(--stage-stable)" />
        <line x1="697" y1="233" x2="697" y2="252" stroke="var(--stage-stable)" strokeWidth="3" />
        <text x="706" y="318" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 未越 180° 时余量越大越宽裕
        </text>
        <text x="706" y="346" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          • 余量降到 0°：刚好等幅自激
        </text>
        <text x="706" y="388" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="var(--stage-violet)">
          回答：离危险边线还剩几度余量？
        </text>
      </m.g>

      {/* Bottom linkage ribbon */}
      <rect x="26" y="438" width="808" height="58" rx="14" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
      <text x="430" y="473" textAnchor="middle" fontSize="17.5" fontWeight="800" fill="var(--stage-ink-strong)">
        本课程三域联动窗口同步锁定同一系统：拨动同一个参数旋钮，三张窗口一起给出同源答案
      </text>
    </svg>
  );
}

/**
 * 1-2 (2026) Step 12: Lesson summary + full-course "Modeling -> 3-Domain Analysis -> Synthesis" roadmap.
 */
function Unit12Summary2026Diagram({ beatIndex }: { beatIndex: number }) {
  // Beat 0 (全景图谱): all 4 panels; Beat 1 (带走清单): panels 1-3; Beat 2+ (下讲预告): panel 4
  const lightP1 = beatIndex === 0 || beatIndex === 1;
  const lightP2 = beatIndex === 0 || beatIndex === 1;
  const lightP3 = beatIndex === 0 || beatIndex === 1;
  const lightP4 = beatIndex === 0 || beatIndex >= 2;

  return (
    <svg
      viewBox="0 0 860 520"
      className="h-full w-full"
      role="img"
      aria-label="1-2 知识总结与全课主线图"
    >
      <rect x="0" y="0" width="860" height="520" rx="18" fill="var(--stage-bg)" />

      {/* Panel 1 */}
      <m.g animate={{ opacity: lightP1 ? 1 : 0.45 }} transition={{ duration: 0.3 }}>
        <rect x="26" y="24" width="394" height="224" rx="16" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="2.2" />
        <text x="48" y="58" fontSize="19" fontWeight="800" fill="var(--stage-accent)">① 稳、快、准三把标尺</text>
        <text x="48" y="92" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 稳（前提）：扰动后能收稳回目标</text>
        <text x="48" y="122" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 快（动态）：上升时间 + 落稳时间</text>
        <text x="48" y="152" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 准（稳态）：落稳后长期残余偏差有多小</text>
        <rect x="46" y="174" width="354" height="54" rx="10" fill="var(--stage-amber-soft)" />
        <text x="223" y="207" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-amber)">
          三者互相牵制：过猛冲快必增大冲过头与摆动
        </text>
      </m.g>

      {/* Panel 2 */}
      <m.g animate={{ opacity: lightP2 ? 1 : 0.45 }} transition={{ duration: 0.3 }}>
        <rect x="440" y="24" width="394" height="224" rx="16" fill="var(--stage-surface)" stroke="var(--stage-amber)" strokeWidth="2.2" />
        <text x="462" y="58" fontSize="19" fontWeight="800" fill="var(--stage-amber)">② 六步闭环迭代工程主线</text>
        <text x="462" y="94" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">1. 定性能标尺 → 2. 对象建模 → 3. 三域诊断</text>
        <text x="462" y="126" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">4. 综合调控制 → 5. 数字仿检验 → 6. 实船回退</text>
        <rect x="460" y="158" width="354" height="70" rx="10" fill="var(--stage-surface-elevated)" stroke="var(--stage-border)" strokeWidth="1.2" />
        <text x="637" y="187" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-ink-strong)">
          传统工具多提供单一视角命令
        </text>
        <text x="637" y="213" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--stage-accent)">
          本课程专用三域联动窗口专教同源贯通直觉
        </text>
      </m.g>

      {/* Panel 3 */}
      <m.g animate={{ opacity: lightP3 ? 1 : 0.45 }} transition={{ duration: 0.3 }}>
        <rect x="26" y="270" width="394" height="224" rx="16" fill="var(--stage-surface)" stroke="var(--stage-violet)" strokeWidth="2.2" />
        <text x="48" y="304" fontSize="19" fontWeight="800" fill="var(--stage-violet)">③ 三域联动关键物理底线</text>
        <text x="48" y="340" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 稳定域：左半收敛 ∩ 余量 &gt; 0°</text>
        <text x="48" y="370" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 临界线（K=42）：落到虚轴、余量 0°、等幅摆</text>
        <text x="48" y="400" fontSize="16" fontWeight="700" fill="var(--stage-ink-strong)">• 发散区（K=46）：极点进右半、余量 -1.8°</text>
        <rect x="46" y="422" width="354" height="54" rx="10" fill="var(--stage-violet-soft)" />
        <text x="223" y="455" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="var(--stage-violet)">
          纯比例旋钮迟早顾此失彼，后续需加综合校正
        </text>
      </m.g>

      {/* Panel 4 */}
      <m.g animate={{ opacity: lightP4 ? 1 : 0.45 }} transition={{ duration: 0.3 }}>
        <rect x="440" y="270" width="394" height="224" rx="16" fill="var(--stage-surface)" stroke="var(--stage-stable)" strokeWidth="2.2" />
        <text x="462" y="304" fontSize="19" fontWeight="800" fill="var(--stage-stable)">④ 全课三步走学习地图</text>
        <rect x="462" y="328" width="350" height="44" rx="10" fill="var(--stage-accent-soft)" />
        <text x="637" y="356" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-accent)">
          模块 1：先建模与结构框图（看清内部因果）
        </text>
        <rect x="462" y="384" width="350" height="44" rx="10" fill="var(--stage-violet-soft)" />
        <text x="637" y="412" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-violet)">
          模块 2–4：精学时间 · 极点 · 扫频三域工具
        </text>
        <rect x="462" y="440" width="350" height="44" rx="10" fill="var(--stage-stable-soft)" />
        <text x="637" y="468" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--stage-stable)">
          模块 5：综合设计破局，让稳快准同时达标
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
      {diagramId === 'unit-1-1-cruise-hero-2026' && <Unit11CruiseHero2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-open-loop-2026' && <Unit11OpenLoop2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-closed-loop-2026' && <Unit11ClosedLoop2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-composite-2026' && <Unit11Composite2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-1-summary-2026' && <Unit11Summary2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-2-ship-heading-hero-2026' && <Unit12ShipHeadingHero2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-2-engineering-loop-2026' && <Unit12EngineeringLoop2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-2-loop-sweep-2026' && <Unit12LoopSweep2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-1-2-summary-2026' && <Unit12Summary2026Diagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-hero' && <Unit22HeroDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-test-inputs' && <TypicalTestInputsDiagram beatIndex={beatIndex} />}
      {diagramId === 'unit-2-2-infograph' && <Unit22InfographDiagram beatIndex={beatIndex} />}
    </div>
  );
}
