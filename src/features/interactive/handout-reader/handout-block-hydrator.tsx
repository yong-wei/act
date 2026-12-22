'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Eye,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

import type {
  ControlAnalysisRequest,
  ControlAnalysisResult,
} from '@/resources/control-system/analysis/types';
import { useControlEngine } from '@/resources/control-system/analysis/use-control-engine';
import {
  ensureWrappedLatex,
  parsePipeTableAlignments,
  parsePipeTableRow,
} from '@/lib/interactive-handout/math-normalization';
import {
  extractStandaloneTableCaption,
  isPipeTableStartAt,
  parsePdfTableColsComment,
} from '@/lib/interactive-handout/parser';
import type {
  HandoutTableAlignment,
  InteractiveHandoutBlock,
} from '@/lib/interactive-handout/types';
import {
  ControlStageLab,
  type ControlStageLabConfig,
  type ControlStageLabLiveSummary,
  type ControlStageLabScene,
} from '../classroom-runtime/control-stage-lab';
import { LiveDiagramRenderer } from '../live-diagrams/live-diagram-renderer';
import { HandoutInlineRenderer, PlainMathMarkdownText } from './handout-inline-renderer';

export interface HandoutBlockHydratorProps {
  block: InteractiveHandoutBlock;
  widgetOverrides: Record<string, { params: Record<string, number>; seq: number }>;
  onTriggerParam?: (widgetId: string, params: Record<string, number>, label: string) => void;
  onOpenPopover?: (term: string, refLessonId?: string) => void;
  onExpandDeepDive?: (blockId: string, title: string) => void;
  onLabInteract?: (widgetId: string, summary: ControlStageLabLiveSummary) => void;
  onQuickCheckSubmit?: (cardId: string, selectedValue: string, isCorrect: boolean) => void;
  onJumpToStep?: (stepId: string) => void;
  onJumpToAnchor?: (anchorId: string) => void;
  /** True during an active live class session before teacher reveals answers. */
  antiSpoiler?: boolean;
  /** True when answer-bearing deepdive blocks (e.g., dd-1-1-exercises) must stay locked until exercises unlock. */
  deepDiveLocked?: boolean;
  /** Compact mode used inside classroom narrow side rail. */
  compact?: boolean;
}

function mapLabOverrideToBeatPlotState(
  scene: string,
  override?: { params: Record<string, number>; seq: number },
): Record<string, unknown> | null {
  if (!override) return null;
  const p = override.params;
  const usesGain =
    scene === 'root_locus_lab' ||
    scene === 'three_domain_ship' ||
    scene === 'bode_nyquist_lab' ||
    scene === 'routh_stability_lab' ||
    scene === 'compensator_design_lab';
  const mapped: Record<string, unknown> = { ...p, __seq: override.seq };
  if (usesGain && typeof p.K === 'number' && p.gain === undefined) {
    mapped.gain = p.K;
  }
  if (scene === 'ship_cruise_static_lab' && typeof p.mode === 'number') {
    const modes = ['open_loop_fixed', 'prop_negative', 'ff_disturbance', 'dist_ff_plus_fb', 'target_ff_plus_fb'] as const;
    const modeKey = modes[Math.max(0, Math.min(modes.length - 1, Math.round(p.mode)))];
    if (modeKey) mapped.shipMode = modeKey;
  }
  if (scene === 'routh_stability_lab' && typeof p.a === 'number' && p.paramA === undefined) {
    mapped.paramA = p.a;
  }
  if (scene === 'compensator_design_lab') {
    if (typeof p.Kp === 'number' && p.kp === undefined) mapped.kp = p.Kp;
    if (typeof p.Ki === 'number' && p.ki === undefined) mapped.ki = p.Ki;
    if (typeof p.Kd === 'number' && p.kd === undefined) mapped.kd = p.Kd;
  }
  return mapped;
}

/**
 * Pure Rust/WASM Open-Loop vs Closed-Loop real-time comparison lab (`useControlEngine`).
 */
function CompareLoopWasmLab({
  block,
  externalOverride,
  onGainChange,
}: {
  block: Extract<InteractiveHandoutBlock, { type: 'compare-loop' }>;
  externalOverride?: { params: Record<string, number>; seq: number };
  onGainChange?: (k: number) => void;
}) {
  const [K, setK] = useState<number>(block.initialGain);

  const lastSeqRef = useRef<number>(-1);
  useEffect(() => {
    if (!externalOverride || externalOverride.seq === lastSeqRef.current) return;
    lastSeqRef.current = externalOverride.seq;
    const nextK = externalOverride.params.K ?? externalOverride.params.gain;
    if (typeof nextK === 'number' && Number.isFinite(nextK)) {
      setK(nextK);
    }
  }, [externalOverride]);

  const openReq = useMemo<ControlAnalysisRequest>(
    () => ({
      runtimeMode: 'analysis',
      caseId: `handout-compare-open-${block.widgetId}`,
      plant: {
        numerator: block.plantNumerator,
        denominator: block.plantDenominator,
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k: K }, label: 'K' }],
      outputs: ['step_response', 'root_locus'],
      feedbackMode: 'open_loop',
      includeTeachingAnnotations: true,
      settlingBandRatio: 0.05,
      timeRange: { start: 0, end: 8, samples: 160 },
      frequencyRange: { min: 0.1, max: 20, samples: 40 },
      rootLocus: { minGain: 0.1, maxGain: block.maxGain, samples: 32, currentGain: K },
    }),
    [K, block.maxGain, block.plantDenominator, block.plantNumerator, block.widgetId],
  );

  const closedReq = useMemo<ControlAnalysisRequest>(
    () => ({
      runtimeMode: 'analysis',
      caseId: `handout-compare-closed-${block.widgetId}`,
      plant: {
        numerator: block.plantNumerator,
        denominator: block.plantDenominator,
        coefficientOrder: 'descending',
      },
      structures: [{ kind: 'gain', enabled: true, params: { k: K }, label: 'K' }],
      outputs: ['step_response', 'root_locus'],
      feedbackMode: 'unity_feedback',
      includeTeachingAnnotations: true,
      settlingBandRatio: 0.05,
      timeRange: { start: 0, end: 8, samples: 160 },
      frequencyRange: { min: 0.1, max: 20, samples: 40 },
      rootLocus: { minGain: 0.1, maxGain: block.maxGain, samples: 32, currentGain: K },
    }),
    [K, block.maxGain, block.plantDenominator, block.plantNumerator, block.widgetId],
  );

  const openEngine = useControlEngine(openReq, undefined, true);
  const closedEngine = useControlEngine(closedReq, undefined, true);

  const lastOpenRef = useRef<ControlAnalysisResult | null>(null);
  const lastClosedRef = useRef<ControlAnalysisResult | null>(null);
  if (openEngine.result?.stepResponse?.points?.length) lastOpenRef.current = openEngine.result;
  if (closedEngine.result?.stepResponse?.points?.length) lastClosedRef.current = closedEngine.result;

  const openRes = openEngine.result ?? lastOpenRef.current;
  const closedRes = closedEngine.result ?? lastClosedRef.current;

  const buildMiniPath = (pts: Array<{ x: number; y: number }>, yMax: number) => {
    if (pts.length < 2) return '';
    const W = 280;
    const H = 150;
    const pL = 28;
    const pR = 12;
    const pT = 14;
    const pB = 22;
    const pw = W - pL - pR;
    const ph = H - pT - pB;
    const maxX = Math.max(1, pts[pts.length - 1]!.x);
    return pts
      .map((p, idx) => {
        const sx = pL + (Math.max(0, Math.min(maxX, p.x)) / maxX) * pw;
        const sy = pT + (1 - Math.max(0, Math.min(yMax, p.y)) / yMax) * ph;
        return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
      })
      .join(' ');
  };

  const openYMax = Math.max(16, Math.ceil(block.maxGain * 2.05));
  const closedYMax = 1.5;
  const closedTargetY = 14 + (1 - 1.0 / closedYMax) * (150 - 14 - 22);

  const openPath = useMemo(
    () => buildMiniPath(openRes?.stepResponse?.points ?? [], openYMax),
    [openRes, openYMax],
  );
  const closedPath = useMemo(
    () => buildMiniPath(closedRes?.stepResponse?.points ?? [], closedYMax),
    [closedRes],
  );

  const closedPoles =
    closedRes?.teachingAnnotations?.closedLoopPoles ??
    closedRes?.rootLocus?.currentPoles ??
    [];
  const openPoles = openRes?.rootLocus?.openLoopPoles ?? [];

  const updateK = (val: number) => {
    setK(val);
    onGainChange?.(val);
  };

  return (
    <div
      data-testid={`handout-compare-loop-${block.widgetId}`}
      className="my-6 overflow-hidden rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
        borderColor: 'var(--handout-border-strong, var(--stage-border-strong))',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
          <FlaskConical className="h-4 w-4" style={{ color: 'var(--handout-accent, var(--stage-accent))' }} />
          <span><PlainMathMarkdownText text={block.title} /></span>
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-bold"
          style={{
            backgroundColor: 'var(--handout-accent-soft, var(--stage-accent-soft))',
            color: 'var(--handout-accent, var(--stage-accent))',
          }}
        >
          当前增益 K = {K.toFixed(1)}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--handout-surface, var(--stage-surface))',
            borderColor: 'var(--handout-border, var(--stage-border))',
          }}
        >
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>闭环单位负反馈 Φ(s)</span>
            <span style={{ color: 'var(--handout-accent, var(--stage-accent))' }}>
              {closedPoles.length > 0
                ? `极点: ${closedPoles.map((p) => (Math.abs(p.im) < 0.01 ? p.re.toFixed(2) : `${p.re.toFixed(2)}${p.im >= 0 ? '+' : ''}${p.im.toFixed(2)}j`)).slice(0, 2).join(', ')}`
                : '求解中…'}
            </span>
          </div>
          <svg viewBox="0 0 280 150" className="w-full">
            <line x1="28" y1={closedTargetY} x2="268" y2={closedTargetY} stroke="var(--stage-stable, #16a34a)" strokeDasharray="4 4" strokeWidth="1" opacity="0.7" />
            <line x1="28" y1="128" x2="268" y2="128" stroke="var(--handout-border-strong, #94a3b8)" strokeWidth="1" />
            <line x1="28" y1="14" x2="28" y2="128" stroke="var(--handout-border-strong, #94a3b8)" strokeWidth="1" />
            {closedPath && <path d={closedPath} fill="none" stroke="var(--handout-accent, #0284c7)" strokeWidth="2.5" />}
            <text x="24" y="18" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">1.5</text>
            <text x="24" y={closedTargetY + 3} textAnchor="end" fontSize="9" fill="var(--stage-stable, #16a34a)">1.0</text>
            <text x="24" y="130" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">0</text>
            <text x="28" y="142" fontSize="9" fill="var(--handout-ink-muted, #64748b)">0s</text>
            <text x="268" y="142" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">8s</text>
            <text x="34" y={closedTargetY - 4} fontSize="10" fill="var(--stage-stable, #16a34a)">目标稳态 1.0</text>
          </svg>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--handout-surface, var(--stage-surface))',
            borderColor: 'var(--handout-border, var(--stage-border))',
          }}
        >
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>开环串联 G_开(s)</span>
            <span style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
              {openPoles.length > 0
                ? `极点恒定: ${openPoles.map((p) => p.re.toFixed(0)).join(', ')}`
                : '极点: 0, -4'}
            </span>
          </div>
          <svg viewBox="0 0 280 150" className="w-full">
            <line x1="28" y1="128" x2="268" y2="128" stroke="var(--handout-border-strong, #94a3b8)" strokeWidth="1" />
            <line x1="28" y1="14" x2="28" y2="128" stroke="var(--handout-border-strong, #94a3b8)" strokeWidth="1" />
            {openPath && <path d={openPath} fill="none" stroke="var(--stage-amber, #d97706)" strokeWidth="2.5" />}
            <text x="24" y="18" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">{openYMax}</text>
            <text x="24" y="130" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">0</text>
            <text x="28" y="142" fontSize="9" fill="var(--handout-ink-muted, #64748b)">0s</text>
            <text x="268" y="142" textAnchor="end" fontSize="9" fill="var(--handout-ink-muted, #64748b)">8s</text>
            <text x="34" y="26" fontSize="10" fill="var(--handout-ink-muted, #64748b)">形态不变，同一时刻输出与 K 成正比</text>
          </svg>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex min-w-[210px] flex-1 items-center gap-3 text-xs font-bold">
          <span className="shrink-0">拖动增益 K</span>
          <input
            type="range"
            min={block.minGain}
            max={block.maxGain}
            step={block.gainStep}
            value={K}
            onChange={(e) => updateK(Number(e.target.value))}
            className="flex-1 accent-sky-600"
          />
        </label>
        <div className="flex gap-1.5">
          {[1, 4, 8].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => updateK(preset)}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: Math.abs(K - preset) < 0.05 ? 'var(--handout-accent-soft, var(--stage-accent-soft))' : 'transparent',
                borderColor: Math.abs(K - preset) < 0.05 ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-border, var(--stage-border))',
                color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
              }}
            >
              K = {preset}
            </button>
          ))}
        </div>
      </div>
      {block.caption && (
        <p className="mt-2.5 text-xs leading-5" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
          <PlainMathMarkdownText text={block.caption} />
        </p>
      )}
    </div>
  );
}

function InteractiveLabCard({
  block,
  externalOverride,
  onLabInteract,
  compact,
}: {
  block: Extract<InteractiveHandoutBlock, { type: 'lab' }>;
  externalOverride?: { params: Record<string, number>; seq: number };
  onLabInteract?: (widgetId: string, summary: ControlStageLabLiveSummary) => void;
  compact?: boolean;
}) {
  const [localOverride, setLocalOverride] = useState<{ params: Record<string, number>; seq: number } | undefined>(undefined);
  const effectiveOverride = useMemo(() => {
    if (!externalOverride && !localOverride) return undefined;
    if (!externalOverride) return localOverride;
    if (!localOverride) return externalOverride;
    return externalOverride.seq >= localOverride.seq ? externalOverride : localOverride;
  }, [externalOverride, localOverride]);

  const mappedParams = useMemo(() => {
    const out: Record<string, number> = { ...block.initialParams };
    if (typeof out.K === 'number' && out.gain === undefined) {
      out.gain = out.K;
    }
    return out;
  }, [block.initialParams]);

  const labConfig = useMemo<ControlStageLabConfig>(
    () => ({
      scene: block.scene as ControlStageLabScene,
      title: block.title,
      subtitle: block.caption,
      initialParams: mappedParams,
      plantNumerator: block.plantNumerator,
      plantDenominator: block.plantDenominator,
      gainRange: block.gainRange,
      settlingBandRatio: block.settlingBandRatio,
      timeHorizonSec: block.timeHorizonSec,
      showNyquist: block.showNyquist,
      controllerKind: block.controllerKind,
      feasibleRegion: block.feasibleRegion,
      intuitiveLabels: block.scene === 'three_domain_ship' && block.widgetId === '1-2-three-domain-lab',
      outputLabel: block.scene === 'three_domain_ship' && block.widgetId === '1-2-three-domain-lab' ? '航向角输出' : '输出 y(t)',
      allowSubmit: false,
    }),
    [
      block.caption,
      block.controllerKind,
      block.feasibleRegion,
      block.gainRange,
      block.plantDenominator,
      block.plantNumerator,
      block.scene,
      block.settlingBandRatio,
      block.showNyquist,
      block.timeHorizonSec,
      block.title,
      block.widgetId,
      mappedParams,
    ],
  );

  const beatPlotState = useMemo(
    () => mapLabOverrideToBeatPlotState(block.scene, effectiveOverride),
    [block.scene, effectiveOverride],
  );

  return (
    <div
      data-testid={`handout-lab-${block.widgetId}`}
      className="my-6 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
        borderColor: 'var(--handout-border-strong, var(--stage-border-strong))',
      }}
    >
      {block.presets.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {block.presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setLocalOverride({
                    params: preset.params,
                    seq: Date.now(),
                  })
                }
                title={preset.note}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--handout-surface, var(--stage-surface))',
                  borderColor: 'var(--handout-border, var(--stage-border))',
                  color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setLocalOverride({
                params: { ...mappedParams },
                seq: Date.now(),
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium"
            style={{
              borderColor: 'var(--handout-border, var(--stage-border))',
              color: 'var(--handout-ink-muted, var(--stage-ink-muted))',
            }}
          >
            <RotateCcw className="h-3 w-3" />
            恢复默认
          </button>
        </div>
      )}

      <div className={compact ? 'min-h-[340px]' : 'min-h-[430px]'}>
        <ControlStageLab
          config={labConfig}
          beatPlotState={beatPlotState}
          role="student"
          onLiveStateChange={(summary) => onLabInteract?.(block.widgetId, summary)}
        />
      </div>
      {block.caption && (
        <p className="mt-2.5 text-xs leading-5" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
          <PlainMathMarkdownText text={block.caption} />
        </p>
      )}
    </div>
  );
}

function DerivationTheaterCard({
  block,
}: {
  block: Extract<InteractiveHandoutBlock, { type: 'derivation' }>;
}) {
  const [visibleSteps, setVisibleSteps] = useState(1);

  return (
    <div
      data-testid={`handout-derivation-${block.widgetId}`}
      className="my-5 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
        borderColor: 'var(--handout-border-strong, var(--stage-border-strong))',
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
          <Sparkles className="h-4 w-4" style={{ color: 'var(--handout-accent, var(--stage-accent))' }} />
          <span><PlainMathMarkdownText text={block.title} /></span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {visibleSteps < block.steps.length ? (
            <button
              type="button"
              onClick={() => setVisibleSteps((c) => Math.min(block.steps.length, c + 1))}
              className="rounded-lg px-2.5 py-1 font-semibold text-white"
              style={{ backgroundColor: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              推进下一步 ({visibleSteps}/{block.steps.length})
            </button>
          ) : null}
          {visibleSteps < block.steps.length ? (
            <button
              type="button"
              onClick={() => setVisibleSteps(block.steps.length)}
              className="rounded-lg border px-2.5 py-1 font-medium"
              style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
            >
              全部展开
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleSteps(1)}
              className="rounded-lg border px-2.5 py-1 font-medium"
              style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
            >
              收起逐行回放
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {block.steps.slice(0, visibleSteps).map((step, idx) => (
          <div
            key={step.label}
            className="rounded-xl border px-4 py-3"
            style={{
              backgroundColor: 'var(--handout-surface, var(--stage-surface))',
              borderColor:
                idx === visibleSteps - 1
                  ? 'var(--handout-accent-border, var(--stage-accent-border))'
                  : 'var(--handout-border, var(--stage-border))',
            }}
          >
            <div className="mb-1 flex items-center justify-between text-xs font-bold" style={{ color: 'var(--handout-accent, var(--stage-accent))' }}>
              <span><PlainMathMarkdownText text={step.label} /></span>
            </div>
            <div className="overflow-x-auto text-base">
              <PlainMathMarkdownText
                text={`$$${step.formula}${step.equationNumber && !/\\tag\{/u.test(step.formula) ? ` \\tag{${step.equationNumber}}` : ''}$$`}
              />
            </div>
            {step.note && (
              <div className="mt-1 text-xs leading-5" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
                <PlainMathMarkdownText text={step.note} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function isAnswerBearingDeepDive(block: Extract<InteractiveHandoutBlock, { type: 'deepdive' }>): boolean {
  const key = block.blockKey.toLowerCase();
  return (
    key.includes('exercise')
    || key.includes('answer')
    || key.includes('solution')
    || block.title.includes('解答')
    || block.title.includes('答案')
    || block.title.includes('参考')
  );
}

function estimateVisualTextSegmentLength(segment: string): number {
  const withoutDirectives = segment
    .replace(/<!--[\s\S]*?-->/gu, '')
    .replace(/\{\{tip\|([^|}]+)\|[^}]*\}\}/gu, '$1')
    .replace(/\{\{param\|[^|}]+\|[^|}]+\|([^}]+)\}\}/gu, '$1')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/\*\*/gu, '')
    .replace(/\*/gu, '');

  const normalized = withoutDirectives.replace(/\$([^$\n]+)\$/gu, (_m, expr: string) =>
    expr
      .replace(/\\(?:mathrm|text|mathbf|operatorname)\{([^{}]*)\}/gu, '$1')
      .replace(/\\(?:frac)\{([^{}]*)\}\{([^{}]*)\}/gu, '$1/$2')
      .replace(/\\(?:displaystyle|limits|left|right|,|;|!)/gu, '')
      .replace(/\\(?:vert|lvert|rvert)/gu, '|')
      .replace(/\\(?:Vert|lVert|rVert|\|)/gu, '‖')
      .replace(/\\[A-Za-z]+/gu, 'X')
      .replace(/[{}^_]/gu, ''),
  );

  let width = 0;
  for (const ch of normalized) {
    width += ch.charCodeAt(0) > 127 ? 2 : 1;
  }
  return width;
}

function estimateVisualCellLength(cell: string): number {
  const segments = cell.split(/<br\s*\/?>/iu);
  let maxLen = 0;
  for (const seg of segments) {
    const len = estimateVisualTextSegmentLength(seg.trim());
    if (len > maxLen) maxLen = len;
  }
  return maxLen;
}

function alignmentClassName(align?: HandoutTableAlignment): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

function HandoutTableCard({
  headers,
  rows,
  alignments,
  colWidths,
  caption,
  compact = false,
  nested = false,
  onTriggerParam,
  onOpenPopover,
}: {
  headers: string[];
  rows: string[][];
  alignments?: HandoutTableAlignment[];
  colWidths?: number[];
  caption?: string;
  compact?: boolean;
  nested?: boolean;
  onTriggerParam?: (widgetId: string, params: Record<string, number>, label: string) => void;
  onOpenPopover?: (term: string, refLessonId?: string) => void;
}) {
  const isDense = compact || headers.length >= 6;
  const hasExplicitWidths =
    Array.isArray(colWidths) &&
    colWidths.length === headers.length &&
    colWidths.every((w) => Number.isFinite(w) && w > 0);
  const totalWidthWeight = hasExplicitWidths
    ? colWidths!.reduce((sum, w) => sum + w, 0)
    : 0;

  const colMetrics = headers.map((header, ci) => {
    const headerLen = estimateVisualCellLength(header);
    let maxLen = headerLen;
    for (const row of rows) {
      const cellLen = estimateVisualCellLength(row[ci] ?? '');
      if (cellLen > maxLen) maxLen = cellLen;
    }
    let minWidth = isDense ? '8.5rem' : '10rem';
    let cellNoWrap = false;
    if (maxLen <= 10) {
      cellNoWrap = maxLen <= 7;
      minWidth = '4.25rem';
    } else if (maxLen <= 18) {
      minWidth = isDense ? '6.5rem' : '7.5rem';
    } else if (maxLen > 32) {
      minWidth = isDense ? '13rem' : '15rem';
    }
    return {
      headerNoWrap: headerLen <= 12,
      cellNoWrap,
      minWidth,
      widthPct:
        hasExplicitWidths && totalWidthWeight > 0
          ? (colWidths![ci]! / totalWidthWeight) * 100
          : null,
    };
  });

  const tableMinWidth = hasExplicitWidths
    ? `${Math.max(compact ? 420 : 520, headers.length * 115)}px`
    : undefined;

  const cellPadClass = isDense
    ? 'px-2.5 py-2 text-[13px] leading-6'
    : 'px-3.5 py-2.5 text-sm leading-6';

  return (
    <div
      className={`${nested ? 'my-3' : 'my-5'} overflow-hidden rounded-2xl border`}
      style={{
        borderColor: 'var(--handout-border, var(--stage-border))',
        backgroundColor: 'var(--handout-surface, var(--stage-surface))',
      }}
    >
      {caption && (
        <div
          data-testid="handout-table-caption"
          className="border-b px-4 py-2.5 text-center text-[13.5px] font-bold leading-6"
          style={{
            backgroundColor: 'var(--handout-surface, var(--stage-surface))',
            borderColor: 'var(--handout-border, var(--stage-border))',
            color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
          }}
        >
          <HandoutInlineRenderer
            text={caption}
            onTriggerParam={onTriggerParam}
            onOpenPopover={onOpenPopover}
          />
        </div>
      )}
      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse"
          style={{
            color: 'var(--handout-ink, var(--stage-ink))',
            ...(tableMinWidth ? { minWidth: tableMinWidth } : {}),
          }}
        >
          {hasExplicitWidths && (
            <colgroup>
              {colMetrics.map((metric, ci) => (
                <col
                  key={ci}
                  style={metric.widthPct !== null ? { width: `${metric.widthPct.toFixed(2)}%` } : undefined}
                />
              ))}
            </colgroup>
          )}
          <thead>
            <tr
              style={{
                backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
              }}
            >
              {headers.map((header, i) => {
                const metric = colMetrics[i]!;
                return (
                  <th
                    key={i}
                    className={`border-b ${cellPadClass} ${alignmentClassName(alignments?.[i])} align-middle font-bold ${
                      metric.headerNoWrap ? 'whitespace-nowrap' : ''
                    }`}
                    style={{
                      borderColor: 'var(--handout-border, var(--stage-border))',
                      color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
                      ...(hasExplicitWidths ? {} : { minWidth: metric.minWidth }),
                    }}
                  >
                    <HandoutInlineRenderer
                      text={header}
                      onTriggerParam={onTriggerParam}
                      onOpenPopover={onOpenPopover}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => {
              const isLastRow = rIdx === rows.length - 1;
              return (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => {
                    const metric = colMetrics[cIdx]!;
                    const cell = row[cIdx] ?? '';
                    return (
                      <td
                        key={cIdx}
                        className={`${isLastRow ? '' : 'border-b'} ${cellPadClass} ${alignmentClassName(alignments?.[cIdx])} align-top ${
                          metric.cellNoWrap ? 'whitespace-nowrap' : ''
                        }`}
                        style={{
                          borderColor: 'var(--handout-border, var(--stage-border))',
                          ...(hasExplicitWidths ? {} : { minWidth: metric.minWidth }),
                        }}
                      >
                        <HandoutInlineRenderer
                          text={cell}
                          onTriggerParam={onTriggerParam}
                          onOpenPopover={onOpenPopover}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderRichMarkdownSubBlocks(
  raw: string,
  options: {
    compact?: boolean;
    preserveSingleNewlines?: boolean;
    paragraphClassName?: string;
    onTriggerParam?: (widgetId: string, params: Record<string, number>, label: string) => void;
    onOpenPopover?: (term: string, refLessonId?: string) => void;
  },
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const codeBlockRe = /```([^\n]*)\n([\s\S]*?)```/gu;
  let lastIndex = 0;
  let seq = 0;

  const renderProseSegment = (segment: string) => {
    const lines = segment.split(/\r?\n/u);
    type PendingItem =
      | { kind: 'para'; text: string }
      | {
          kind: 'table';
          headers: string[];
          rows: string[][];
          alignments: HandoutTableAlignment[];
          colWidths?: number[];
          caption?: string;
        };

    const items: PendingItem[] = [];
    let pendingCols: number[] | undefined;
    let i = 0;

    while (i < lines.length) {
      const line = lines[i]!;
      const trimmed = line.trim();
      if (!trimmed) {
        i += 1;
        continue;
      }

      const cols = parsePdfTableColsComment(line);
      if (cols) {
        pendingCols = cols;
        i += 1;
        continue;
      }

      if (trimmed.startsWith('<!--')) {
        if (trimmed.includes('-->')) {
          i += 1;
          continue;
        }
        i += 1;
        while (i < lines.length && !lines[i]!.includes('-->')) {
          i += 1;
        }
        if (i < lines.length) i += 1;
        continue;
      }

      if (isPipeTableStartAt(lines, i)) {
        const headers = parsePipeTableRow(trimmed);
        const alignments = parsePipeTableAlignments(lines[i + 1]!, headers.length);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length) {
          const rowTrim = lines[i]!.trim();
          if (!rowTrim) break;
          if (rowTrim.startsWith('<!--') && rowTrim.includes('-->')) {
            i += 1;
            continue;
          }
          if (!rowTrim.includes('|')) break;
          const parsedRow = parsePipeTableRow(lines[i]!);
          if (parsedRow.length < headers.length) {
            while (parsedRow.length < headers.length) parsedRow.push('');
          }
          rows.push(
            parsedRow.length > headers.length && parsedRow.slice(headers.length).every((c) => c === '')
              ? parsedRow.slice(0, headers.length)
              : parsedRow,
          );
          i += 1;
        }

        const colWidths =
          pendingCols && pendingCols.length === headers.length ? pendingCols : undefined;
        pendingCols = undefined;

        let caption: string | undefined;
        const prevItem = items[items.length - 1];
        if (prevItem && prevItem.kind === 'para' && !prevItem.text.includes('\n')) {
          const aboveCap = extractStandaloneTableCaption(prevItem.text);
          if (aboveCap) {
            items.pop();
            caption = aboveCap;
          }
        }
        if (!caption) {
          let look = i;
          while (look < lines.length) {
            const lt = lines[look]!.trim();
            if (!lt) {
              look += 1;
              continue;
            }
            if (lt.startsWith('<!--') && lt.includes('-->')) {
              look += 1;
              continue;
            }
            break;
          }
          if (look < lines.length) {
            const belowCap = extractStandaloneTableCaption(lines[look]!);
            const nextAfterCap = lines[look + 1]?.trim() ?? '';
            if (belowCap && (!nextAfterCap || nextAfterCap.startsWith('<!--') || isPipeTableStartAt(lines, look + 1))) {
              caption = belowCap;
              i = look + 1;
            }
          }
        }

        items.push({ kind: 'table', headers, rows, alignments, colWidths, caption });
        continue;
      }

      const paraLines: string[] = [line];
      i += 1;
      while (i < lines.length) {
        const nextLine = lines[i]!;
        const nextTrim = nextLine.trim();
        if (!nextTrim || nextTrim.startsWith('<!--') || isPipeTableStartAt(lines, i)) {
          break;
        }
        paraLines.push(nextLine);
        i += 1;
      }
      const paraText = paraLines.join('\n').trim();
      if (paraText.includes('\n') || !extractStandaloneTableCaption(paraText)) {
        pendingCols = undefined;
      }
      items.push({ kind: 'para', text: paraText });
    }

    for (const item of items) {
      seq += 1;
      if (item.kind === 'table') {
        nodes.push(
          <HandoutTableCard
            key={`tbl-${seq}`}
            headers={item.headers}
            rows={item.rows}
            alignments={item.alignments.some((a) => a !== 'left') ? item.alignments : undefined}
            colWidths={item.colWidths}
            caption={item.caption}
            compact={options.compact}
            nested
            onTriggerParam={options.onTriggerParam}
            onOpenPopover={options.onOpenPopover}
          />,
        );
      } else {
        nodes.push(
          <div
            key={`p-${seq}`}
            className={`${options.paragraphClassName ?? 'my-2.5 text-[15px] leading-7'} ${
              options.preserveSingleNewlines ? 'whitespace-pre-line' : ''
            }`}
          >
            <HandoutInlineRenderer
              text={item.text}
              onTriggerParam={options.onTriggerParam}
              onOpenPopover={options.onOpenPopover}
            />
          </div>,
        );
      }
    }
  };

  for (const match of raw.matchAll(codeBlockRe)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      renderProseSegment(raw.slice(lastIndex, start));
    }
    seq += 1;
    nodes.push(
      <CodeSnippetCard
        key={`code-${seq}`}
        language={(match[1] ?? '').trim() || 'matlab'}
        code={(match[2] ?? '').trimEnd()}
      />,
    );
    lastIndex = start + match[0].length;
  }

  if (lastIndex < raw.length) {
    renderProseSegment(raw.slice(lastIndex));
  }

  return nodes;
}

function DeepDiveAccordion({
  block,
  antiSpoiler = false,
  deepDiveLocked = false,
  compact = false,
  onExpandDeepDive,
  onTriggerParam,
  onOpenPopover,
}: {
  block: Extract<InteractiveHandoutBlock, { type: 'deepdive' }>;
  antiSpoiler?: boolean;
  deepDiveLocked?: boolean;
  compact?: boolean;
  onExpandDeepDive?: (blockId: string, title: string) => void;
  onTriggerParam?: (widgetId: string, params: Record<string, number>, label: string) => void;
  onOpenPopover?: (term: string, refLessonId?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const locked = Boolean(
    (deepDiveLocked && isAnswerBearingDeepDive(block))
    || (antiSpoiler && isAnswerBearingDeepDive(block)),
  );

  const toggle = () => {
    if (locked) return;
    const next = !open;
    setOpen(next);
    if (next) {
      onExpandDeepDive?.(block.blockKey, block.title);
    }
  };

  return (
    <div
      data-testid={`handout-deepdive-${block.blockKey}`}
      className="my-4 overflow-hidden rounded-2xl border"
      style={{
        backgroundColor: 'var(--handout-surface, var(--stage-surface))',
        borderColor: 'var(--handout-border, var(--stage-border))',
      }}
    >
      <button
        type="button"
        disabled={locked}
        onClick={toggle}
        aria-expanded={locked ? false : open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:opacity-90 disabled:cursor-not-allowed"
        style={{ backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
            {open && !locked ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
            <span><PlainMathMarkdownText text={block.title} /></span>
          </div>
          {locked ? (
            <p
              data-testid={`handout-deepdive-locked-${block.blockKey}`}
              className="mt-1 pl-6 text-xs font-semibold"
              style={{ color: 'var(--stage-amber, #d97706)' }}
            >
              课堂防剧透保护中 · 待教师揭晓全部相关题卡或结课进入复盘态后自动解锁答案与解析
            </p>
          ) : (
            !open && block.summary && (
              <p className="mt-0.5 pl-6 text-xs" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
                <PlainMathMarkdownText text={block.summary} />
              </p>
            )
          )}
        </div>
        <span className="shrink-0 text-xs font-semibold" style={{ color: locked ? 'var(--stage-amber, #d97706)' : 'var(--handout-accent, var(--stage-accent))' }}>
          {locked ? '待揭晓解锁' : open ? '收起' : '展开推演'}
        </span>
      </button>
      {open && !locked && (
        <div className="border-t px-4 py-3.5" style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}>
          {renderRichMarkdownSubBlocks(block.markdown, {
            compact,
            onTriggerParam,
            onOpenPopover,
          })}
        </div>
      )}
    </div>
  );
}

function QuickCheckCard({
  block,
  antiSpoiler,
  onQuickCheckSubmit,
}: {
  block: Extract<InteractiveHandoutBlock, { type: 'quickcheck' }>;
  antiSpoiler?: boolean;
  onQuickCheckSubmit?: (cardId: string, selectedValue: string, isCorrect: boolean) => void;
}) {
  const [selected, setSelected] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const effectiveAntiSpoiler = Boolean(antiSpoiler) || !block.referenceAnswer.trim();
  const isCorrect = submitted && !effectiveAntiSpoiler && selected === block.referenceAnswer;

  return (
    <div
      data-testid={`handout-quickcheck-${block.cardId}`}
      className="my-5 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--handout-surface, var(--stage-surface))',
        borderColor: 'var(--handout-accent-border, var(--stage-accent-border))',
      }}
    >
      <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--handout-accent, var(--stage-accent))' }}>
        <HelpCircle className="h-3.5 w-3.5" />
        <span><PlainMathMarkdownText text={block.title || '行内微自测 · 即点即判'} /></span>
      </div>
      <p className="mb-3 text-[15.5px] font-semibold leading-7" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
        <PlainMathMarkdownText text={block.prompt} />
      </p>

      <div className="space-y-2">
        {block.options.map((opt) => {
          const picked = selected === opt.value;
          const revealRight = submitted && !effectiveAntiSpoiler && opt.value === block.referenceAnswer;
          const revealWrong = submitted && !effectiveAntiSpoiler && picked && opt.value !== block.referenceAnswer;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setSelected(opt.value);
                setSubmitted(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors"
              style={{
                backgroundColor: revealRight
                  ? 'var(--stage-stable-soft, rgba(22,163,74,0.12))'
                  : revealWrong
                    ? 'var(--stage-unstable-soft, rgba(220,38,38,0.12))'
                    : picked
                      ? 'var(--handout-accent-soft, var(--stage-accent-soft))'
                      : 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
                borderColor: revealRight
                  ? 'var(--stage-stable, #16a34a)'
                  : revealWrong
                    ? 'var(--stage-unstable, #dc2626)'
                    : picked
                      ? 'var(--handout-accent, var(--stage-accent))'
                      : 'var(--handout-border, var(--stage-border))',
                color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
              }}
            >
              <span className="font-mono text-xs font-bold">{opt.value}.</span>
              <span><PlainMathMarkdownText text={opt.label} /></span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={!selected}
          onClick={() => {
            setSubmitted(true);
            onQuickCheckSubmit?.(
              block.cardId,
              selected,
              !effectiveAntiSpoiler && selected === block.referenceAnswer,
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
          style={{ backgroundColor: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          核对判断
        </button>

        {submitted && effectiveAntiSpoiler && (
          <span className="text-xs font-semibold" style={{ color: 'var(--handout-accent, var(--stage-accent))' }}>
            随堂进行中，答案将在教师揭晓后自动呈现
          </span>
        )}
      </div>

      {submitted && !effectiveAntiSpoiler && (
        <div
          className="mt-3 rounded-xl border px-3.5 py-2.5 text-sm leading-6"
          style={{
            backgroundColor: isCorrect
              ? 'var(--stage-stable-soft, rgba(22,163,74,0.1))'
              : 'var(--stage-amber-soft, rgba(217,119,6,0.1))',
            borderColor: isCorrect ? 'var(--stage-stable, #16a34a)' : 'var(--stage-amber, #d97706)',
            color: 'var(--handout-ink, var(--stage-ink))',
          }}
        >
          <div className="font-bold" style={{ color: isCorrect ? 'var(--stage-stable, #16a34a)' : 'var(--stage-amber, #d97706)' }}>
            {isCorrect ? '判断准确！' : `参考答案是 ${block.referenceAnswer}`}
          </div>
          {block.explanation && (
            <p className="mt-1">
              <PlainMathMarkdownText text={block.explanation} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function CodeSnippetCard({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="my-4 overflow-hidden rounded-2xl border"
      style={{ borderColor: 'var(--handout-border-strong, var(--stage-border-strong))' }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-2 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
          borderColor: 'var(--handout-border, var(--stage-border))',
          color: 'var(--handout-ink-muted, var(--stage-ink-muted))',
        }}
      >
        <span className="uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:opacity-80"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? '已复制' : '复制代码'}
        </button>
      </div>
      <pre
        className="overflow-x-auto p-4 font-mono text-[13px] leading-6"
        style={{
          backgroundColor: 'var(--handout-code-block-bg, #0f172a)',
          color: 'var(--handout-code-block-ink, #e2e8f0)',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function HandoutBlockHydrator({
  block,
  widgetOverrides,
  onTriggerParam,
  onOpenPopover,
  onExpandDeepDive,
  onLabInteract,
  onQuickCheckSubmit,
  onJumpToAnchor,
  antiSpoiler = false,
  deepDiveLocked = false,
  compact = false,
}: HandoutBlockHydratorProps) {
  if (block.type === 'hr') {
    return (
      <hr
        className="my-7 border-t"
        style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
      />
    );
  }

  if (block.type === 'heading') {
    return (
      <h4
        className="mt-6 mb-2 text-base font-bold"
        style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}
      >
        <PlainMathMarkdownText text={block.title} />
      </h4>
    );
  }

  if (block.type === 'paragraph') {
    return (
      <p
        className={compact ? 'my-3 text-[15px] leading-7' : 'my-4 text-[16.5px] leading-[1.85]'}
        style={{ color: 'var(--handout-ink, var(--stage-ink))' }}
      >
        <HandoutInlineRenderer
          text={block.markdown}
          onTriggerParam={onTriggerParam}
          onOpenPopover={onOpenPopover}
        />
      </p>
    );
  }

  if (block.type === 'list') {
    const ListTag = block.ordered ? 'ol' : 'ul';
    return (
      <ListTag
        start={block.ordered ? block.start : undefined}
        className={`my-3.5 space-y-2 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'} ${
          compact ? 'text-[14.5px] leading-7' : 'text-[16px] leading-[1.8]'
        }`}
        style={{ color: 'var(--handout-ink, var(--stage-ink))' }}
      >
        {block.items.map((item, idx) => (
          <li key={idx}>
            <HandoutInlineRenderer
              text={item}
              onTriggerParam={onTriggerParam}
              onOpenPopover={onOpenPopover}
            />
          </li>
        ))}
      </ListTag>
    );
  }

  if (block.type === 'blockquote') {
    return (
      <blockquote
        className="my-4 rounded-r-2xl border-l-4 px-4 py-3 text-[15.5px] leading-7"
        style={{
          borderColor: 'var(--handout-accent, var(--stage-accent))',
          backgroundColor: 'var(--handout-accent-soft, var(--stage-accent-soft))',
          color: 'var(--handout-ink, var(--stage-ink))',
        }}
      >
        <HandoutInlineRenderer
          text={block.markdown}
          onTriggerParam={onTriggerParam}
          onOpenPopover={onOpenPopover}
        />
      </blockquote>
    );
  }

  if (block.type === 'table') {
    return (
      <HandoutTableCard
        headers={block.headers}
        rows={block.rows}
        alignments={block.alignments}
        colWidths={block.colWidths}
        caption={block.caption}
        compact={compact}
        onTriggerParam={onTriggerParam}
        onOpenPopover={onOpenPopover}
      />
    );
  }

  if (block.type === 'code') {
    return <CodeSnippetCard language={block.language} code={block.code} />;
  }

  if (block.type === 'figure') {
    return (
      <figure
        className="my-6 overflow-hidden rounded-2xl border p-3"
        style={{
          backgroundColor: 'var(--handout-surface, var(--stage-surface))',
          borderColor: 'var(--handout-border, var(--stage-border))',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={block.src}
          alt={block.alt}
          className="mx-auto max-h-[380px] w-full rounded-xl bg-white object-contain"
        />
        {(block.caption || block.alt) && (
          <figcaption
            className="mt-2.5 text-center text-xs leading-5"
            style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}
          >
            <PlainMathMarkdownText text={block.caption || block.alt} />
          </figcaption>
        )}
      </figure>
    );
  }

  if (block.type === 'diagram') {
    return (
      <LiveDiagramRenderer
        diagramRef={block.diagramRef}
        title={block.title}
        caption={block.caption}
        compact={compact}
        onJumpToAnchor={(anchorId) => {
          if (onJumpToAnchor) {
            onJumpToAnchor(anchorId);
            return;
          }
          if (typeof document === 'undefined') return;
          const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
            ? CSS.escape(anchorId)
            : anchorId.replace(/"/g, '\\"');
          const el = document.getElementById(anchorId) ?? document.querySelector(`[data-companion-anchor="${escaped}"]`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
    );
  }

  if (block.type === 'lab') {
    return (
      <InteractiveLabCard
        block={block}
        externalOverride={widgetOverrides[block.widgetId]}
        onLabInteract={onLabInteract}
        compact={compact}
      />
    );
  }

  if (block.type === 'compare-loop') {
    return (
      <CompareLoopWasmLab
        block={block}
        externalOverride={widgetOverrides[block.widgetId]}
      />
    );
  }

  if (block.type === 'derivation') {
    return <DerivationTheaterCard block={block} />;
  }

  if (block.type === 'deepdive') {
    return (
      <DeepDiveAccordion
        block={block}
        antiSpoiler={antiSpoiler}
        deepDiveLocked={deepDiveLocked}
        compact={compact}
        onExpandDeepDive={onExpandDeepDive}
        onTriggerParam={onTriggerParam}
        onOpenPopover={onOpenPopover}
      />
    );
  }

  if (block.type === 'quickcheck') {
    return (
      <QuickCheckCard
        block={block}
        antiSpoiler={antiSpoiler}
        onQuickCheckSubmit={onQuickCheckSubmit}
      />
    );
  }

  if (block.type === 'callout') {
    const icon =
      block.tone === 'boundary' ? (
        <ShieldAlert className="h-4 w-4 shrink-0" />
      ) : block.tone === 'hook' ? (
        <Compass className="h-4 w-4 shrink-0" />
      ) : (
        <Lightbulb className="h-4 w-4 shrink-0" />
      );
    const borderCol =
      block.tone === 'boundary'
        ? 'var(--stage-amber, #d97706)'
        : block.tone === 'hook'
          ? 'var(--stage-violet, #7c3aed)'
          : 'var(--handout-accent, var(--stage-accent, #0284c7))';

    return (
      <aside
        className="my-5 rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
          borderColor: borderCol,
          borderLeftWidth: '4px',
        }}
      >
        <div className="mb-2 flex items-center gap-2 text-sm font-bold" style={{ color: borderCol }}>
          {icon}
          <span><PlainMathMarkdownText text={block.title} /></span>
        </div>
        <div className="space-y-2 text-[15px] leading-7" style={{ color: 'var(--handout-ink, var(--stage-ink))' }}>
          {renderRichMarkdownSubBlocks(block.markdown, {
            compact,
            preserveSingleNewlines: true,
            paragraphClassName: 'text-[15px] leading-7',
            onTriggerParam,
            onOpenPopover,
          })}
        </div>
      </aside>
    );
  }

  if (block.type === 'symbols') {
    const hasUnits = block.items.some((item) => {
      const u = item.unit?.trim();
      return Boolean(u && u !== '-' && u !== '—');
    });
    return (
      <div
        className="my-5 overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
      >
        <div
          className="flex items-center gap-2 border-b px-4 py-2.5 text-sm font-bold"
          style={{
            backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
            borderColor: 'var(--handout-border, var(--stage-border))',
            color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
          }}
        >
          <Eye className="h-4 w-4" style={{ color: 'var(--handout-accent, var(--stage-accent))' }} />
          <span><PlainMathMarkdownText text={block.title} /></span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" style={{ color: 'var(--handout-ink, var(--stage-ink))' }}>
            <tbody>
              {block.items.map((item, idx) => {
                const isLast = idx === block.items.length - 1;
                return (
                  <tr key={idx} data-testid={`handout-symbol-row-${idx}`}>
                    <td
                      className={`${isLast ? '' : 'border-b'} whitespace-nowrap px-4 py-2 align-top font-medium`}
                      style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
                    >
                      <PlainMathMarkdownText text={ensureWrappedLatex(item.symbol)} />
                    </td>
                    <td
                      className={`${isLast ? '' : 'border-b'} px-4 py-2 align-top leading-6`}
                      style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
                    >
                      <HandoutInlineRenderer
                        text={item.meaning}
                        onTriggerParam={onTriggerParam}
                        onOpenPopover={onOpenPopover}
                      />
                    </td>
                    {hasUnits ? (
                      <td
                        className={`${isLast ? '' : 'border-b'} whitespace-nowrap px-4 py-2 align-top text-xs`}
                        style={{
                          borderColor: 'var(--handout-border, var(--stage-border))',
                          color: 'var(--handout-ink-muted, var(--stage-ink-muted))',
                        }}
                      >
                        {item.unit && item.unit !== '-' && item.unit !== '—' ? (
                          <PlainMathMarkdownText text={ensureWrappedLatex(item.unit)} />
                        ) : (
                          '—'
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return null;
}
