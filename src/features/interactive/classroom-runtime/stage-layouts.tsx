'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';

import {
  isRegisteredClassroomStageLayout,
  type ClassroomStageLayoutId,
  type InteractiveRuntimeActivityCardManifest,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeModuleManifest,
  type InteractiveRuntimeStepManifest,
  type StageFormulaLine,
} from '@/lib/interactive-lesson-manifest';

import { resolveBeatVisualState, type ResolvedBeatVisualState } from './beat-choreography';
import {
  ControlStageLab,
  type ControlStageLabConfig,
  type ControlStageLabLiveSummary,
  type ControlStageLabScene,
} from './control-stage-lab';
import {
  BeatTextReveal,
  CodeWalkthroughStage,
  FormulaAssemblyStage,
  MagicMoveRegion,
  STAGE_EASE_OUT,
  STAGE_SPRING,
  StageRichText,
} from './motion-primitives';
import {
  isNativeDiagramSpec,
  NativeStageDiagram,
  resolveNativeDiagramId,
  type NativeStageDiagramId,
} from './native-stage-diagrams';
import type {
  ClassroomOptionBucket,
  ClassroomTelemetrySnapshot,
  ClassroomViewerRole,
} from './types';

export interface ClassroomStageActivityState {
  selectedValues: Record<string, string>;
  submitted: boolean;
  releasedCardIds?: string[];
  revealedCardIds?: string[];
  revealedAnswersByCard?: Record<string, { referenceAnswer?: string; explanation?: string }>;
  submittedCardIds?: string[];
  submitting?: boolean;
  submitError?: string | null;
  onSelectOption?: (cardId: string, value: string) => void;
  onSubmitActivity?: (answers?: Record<string, string>) => void | Promise<void>;
  onSubmitCard?: (cardId: string, overrideValue?: string) => void | Promise<void>;
}

export interface ClassroomStageRendererProps {
  manifest: InteractiveRuntimeManifest;
  step: InteractiveRuntimeStepManifest;
  stepIndex: number;
  totalSteps: number;
  beatIndex: number;
  role: ClassroomViewerRole;
  mediaBaseUrl: string;
  isActivityReleased: boolean;
  isAnswerRevealed: boolean;
  telemetry?: ClassroomTelemetrySnapshot | null;
  activityState?: ClassroomStageActivityState;
  activeCardId?: string;
  onActiveCardChange?: (cardId: string) => void;
  onOpenHandout?: () => void;
  /** Emits live simulation parameters & metrics so Konling AI stays step- and slider-aware */
  onLiveLabStateChange?: (summary: ControlStageLabLiveSummary | null) => void;
  /** Render lightweight static thumbnail mode (used in presenter console preview) */
  thumbnail?: boolean;
}

function asArray<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function resolveAssetUrl(mediaBaseUrl: string, filename?: string): string | null {
  if (!filename) return null;
  if (filename.startsWith('http://') || filename.startsWith('https://') || filename.startsWith('/')) {
    return filename;
  }
  const base = mediaBaseUrl.endsWith('/') ? mediaBaseUrl.slice(0, -1) : mediaBaseUrl;
  return `${base}/${filename}`;
}

export function extractLabConfig(module: InteractiveRuntimeModuleManifest): ControlStageLabConfig {
  const p = module.payload ?? {};
  const plantNum = Array.isArray(p.plantNumerator)
    ? p.plantNumerator.map(Number).filter(Number.isFinite)
    : Array.isArray(p.plant_numerator)
      ? p.plant_numerator.map(Number).filter(Number.isFinite)
      : undefined;
  const plantDen = Array.isArray(p.plantDenominator)
    ? p.plantDenominator.map(Number).filter(Number.isFinite)
    : Array.isArray(p.plant_denominator)
      ? p.plant_denominator.map(Number).filter(Number.isFinite)
      : undefined;
  const rawGainRange = p.gainRange ?? p.gain_range;
  const rawScene = asString(p.scene).trim();
  return {
    scene: rawScene as ControlStageLabScene,
    title: asString(p.title, module.title ?? ''),
    subtitle: asString(p.subtitle),
    initialParams: (p.initialParams ?? p.initial_params) as ControlStageLabConfig['initialParams'],
    feasibleRegion: (p.feasibleRegion ?? p.feasible_region) as ControlStageLabConfig['feasibleRegion'],
    targetHotspotId: (p.targetHotspotId ?? p.target_hotspot_id) as ControlStageLabConfig['targetHotspotId'],
    allowSubmit: Boolean(p.allowSubmit ?? p.allow_submit),
    submitLabel: asString(p.submitLabel ?? p.submit_label) || undefined,
    showBode: Boolean(p.showBode ?? p.show_bode),
    showNyquist: Boolean(p.showNyquist ?? p.show_nyquist),
    lockFreqView: (asString(p.lockFreqView ?? p.lock_freq_view) || undefined) as ControlStageLabConfig['lockFreqView'],
    hideMargins: Boolean(p.hideMargins ?? p.hide_margins),
    plantTemplate: (asString(p.plantTemplate ?? p.plant_template) || undefined) as ControlStageLabConfig['plantTemplate'],
    plantNumerator: plantNum && plantNum.length > 0 ? plantNum : undefined,
    plantDenominator: plantDen && plantDen.length > 0 ? plantDen : undefined,
    controllerKind: (asString(p.controllerKind ?? p.controller_kind) || undefined) as ControlStageLabConfig['controllerKind'],
    minPhaseMarginDeg: typeof (p.minPhaseMarginDeg ?? p.min_phase_margin_deg) === 'number'
      ? Number(p.minPhaseMarginDeg ?? p.min_phase_margin_deg)
      : undefined,
    gainRange: Array.isArray(rawGainRange) && rawGainRange.length === 3
      ? (rawGainRange.map(Number) as [number, number, number])
      : undefined,
    settlingBandRatio: typeof (p.settlingBandRatio ?? p.settling_band_ratio) === 'number'
      ? Number(p.settlingBandRatio ?? p.settling_band_ratio)
      : undefined,
    timeHorizonSec: typeof (p.timeHorizonSec ?? p.time_horizon_sec) === 'number'
      ? Number(p.timeHorizonSec ?? p.time_horizon_sec)
      : undefined,
    initialShipMode: (asString(p.initialShipMode ?? p.initial_ship_mode) || undefined) as ControlStageLabConfig['initialShipMode'],
    compactMobile: Boolean(p.compactMobile ?? p.compact_mobile),
    intuitiveLabels: Boolean(p.intuitiveLabels ?? p.intuitive_labels),
    outputLabel: asString(p.outputLabel ?? p.output_label) || undefined,
  };
}

function extractFormulaLines(step: InteractiveRuntimeStepManifest): { title?: string; lines: StageFormulaLine[] } {
  const mod = step.modules.find(
    (m) => Array.isArray(m.payload?.formulaLines) || Array.isArray(m.payload?.formula_lines),
  );
  const rawLines = asArray<Record<string, unknown>>(
    mod?.payload?.formulaLines ?? mod?.payload?.formula_lines ?? step.contentBlocks?.formulaLines,
  );
  const lines: StageFormulaLine[] = rawLines.map((line, idx) => ({
    id: asString(line.id, `line-${idx + 1}`),
    label: asString(line.label) || undefined,
    note: asString(line.note) || undefined,
    tokens: asArray<Record<string, unknown>>(line.tokens).map((tok, tIdx) => ({
      id: asString(tok.id, `tok-${idx}-${tIdx}`),
      latex: asString(tok.latex, asString(tok.text)),
      colorRole: tok.colorRole as StageFormulaLine['tokens'][number]['colorRole']
        ?? (tok.color_role as StageFormulaLine['tokens'][number]['colorRole']),
      strikeThrough: Boolean(tok.strikeThrough ?? tok.strike_through),
      emphasis: (tok.emphasis as StageFormulaLine['tokens'][number]['emphasis']) ?? 'normal',
    })),
  }));
  return { title: mod?.title, lines };
}

function extractBullets(module?: InteractiveRuntimeModuleManifest): Array<{ id: string; title?: string; text: string; tag?: string }> {
  if (!module) return [];
  const rawItems = asArray<unknown>(module.payload?.items ?? module.payload?.bullets ?? module.payload?.points);
  return rawItems.map((item, idx) => {
    if (typeof item === 'string') {
      return { id: `${module.id}-item-${idx + 1}`, text: item };
    }
    const rec = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(rec.id, `${module.id}-item-${idx + 1}`),
      title: asString(rec.title) || undefined,
      text: asString(rec.text ?? rec.body ?? rec.description),
      tag: asString(rec.tag ?? rec.badge) || undefined,
    };
  });
}

function bopppsChineseLabel(raw?: string): string {
  if (!raw) return '课堂演进';
  const normalized = raw.toLowerCase();
  if (normalized.includes('bridge')) return '情境导入';
  if (normalized.includes('objective')) return '学习目标';
  if (normalized.includes('pre')) return '课前诊断';
  if (normalized.includes('participatory')) return '核心探究';
  if (normalized.includes('post')) return '当堂检测';
  if (normalized.includes('summary')) return '知识收束';
  return raw;
}

function StageHeaderBar({
  step,
  stepIndex,
  totalSteps,
  beatState,
  onOpenHandout,
  thumbnail,
}: {
  step: InteractiveRuntimeStepManifest;
  stepIndex: number;
  totalSteps: number;
  beatState: ResolvedBeatVisualState;
  onOpenHandout?: () => void;
  thumbnail?: boolean;
}) {
  const hasSubtitle = Boolean(step.subtitle && step.subtitle.trim().length > 0);
  return (
    <header
      className={`flex shrink-0 items-center justify-between gap-4 border-b px-8 ${
        hasSubtitle ? 'h-[88px]' : 'h-[80px]'
      }`}
      style={{
        borderColor: 'var(--stage-border)',
        backgroundColor: 'var(--stage-surface)',
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span
          className="shrink-0 rounded-full px-3.5 py-1 text-[19px] font-bold tracking-wider"
          style={{
            backgroundColor: 'var(--stage-accent-soft)',
            color: 'var(--stage-accent)',
          }}
        >
          {bopppsChineseLabel(step.bopppsStage)}
        </span>
        <span className="shrink-0 font-mono text-[19px] font-bold" style={{ color: 'var(--stage-ink-subtle)' }}>
          {String(stepIndex + 1).padStart(2, '0')} / {String(totalSteps).padStart(2, '0')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h1
            data-stage-title=""
            className={`truncate font-bold tracking-tight leading-tight ${
              hasSubtitle ? 'text-[27px]' : 'text-[29px]'
            }`}
            style={{ color: 'var(--stage-ink-strong)' }}
          >
            <StageRichText text={step.title} />
          </h1>
          {hasSubtitle && (
            <p
              data-stage-subtitle=""
              className="mt-0.5 truncate text-[19px] leading-tight font-medium"
              style={{ color: 'var(--stage-ink-muted)' }}
            >
              <StageRichText text={step.subtitle!} />
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3.5">
        {beatState.totalBeats > 1 && (
          <div className="flex items-center gap-2.5" aria-label={`当前第 ${beatState.beatIndex + 1} 拍，共 ${beatState.totalBeats} 拍`}>
            {beatState.beat?.label && !thumbnail && (
              <span
                data-stage-beat-label=""
                className="shrink-0 whitespace-nowrap text-[19px] font-bold"
                style={{ color: 'var(--stage-ink-muted)' }}
              >
                {beatState.beat.label}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              {Array.from({ length: beatState.totalBeats }).map((_, idx) => {
                const isCurrent = idx === beatState.beatIndex;
                const isDone = idx < beatState.beatIndex;
                return (
                  <span
                    key={idx}
                    className="h-3 rounded-full transition-all duration-300"
                    style={{
                      width: isCurrent ? '26px' : '10px',
                      backgroundColor: isCurrent
                        ? 'var(--stage-accent)'
                        : isDone
                          ? 'var(--stage-accent-border)'
                          : 'var(--stage-border-strong)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {!thumbnail && onOpenHandout && step.handoutDrawer && (
          <button
            type="button"
            onClick={onOpenHandout}
            data-testid="open-handout-drawer-btn"
            className="no-print inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-1.5 text-[19px] font-bold transition-colors"
            style={{
              backgroundColor: 'var(--stage-surface-elevated)',
              borderColor: 'var(--stage-border)',
              color: 'var(--stage-ink)',
            }}
          >
            <BookOpen className="h-5 w-5" style={{ color: 'var(--stage-accent)' }} />
            深读讲义
          </button>
        )}
      </div>
    </header>
  );
}

/**
 * 1. hero-media-bridge: Native animated illustration / intro video toggle paired with beat-spotlighted hook & goals.
 */
function HeroMediaBridgeLayout({
  lessonId,
  step,
  beatState,
  mediaBaseUrl,
  thumbnail,
}: {
  lessonId: string;
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  mediaBaseUrl: string;
  thumbnail?: boolean;
}) {
  const bridge = step.mediaBridge;
  const videoUrl = resolveAssetUrl(mediaBaseUrl, bridge?.introVideoFilename);
  const diagramMod = step.modules.find((mod) =>
    Boolean(mod.payload?.diagramId || mod.payload?.diagramRef || isNativeDiagramSpec(mod.payload?.diagramSpec)),
  );
  const diagramRef = diagramMod && typeof diagramMod.payload?.diagramRef === 'string'
    ? diagramMod.payload.diagramRef
    : null;
  const diagramSpec = diagramMod && isNativeDiagramSpec(diagramMod.payload.diagramSpec)
    ? diagramMod.payload.diagramSpec
    : null;
  const explicitDiagramId =
    diagramMod && typeof diagramMod.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(diagramMod.payload.diagramId, lessonId, step.id)
      : null;
  const nativeDiagramId = explicitDiagramId ?? resolveNativeDiagramId(bridge?.fallbackComicSrc, lessonId, step.id);
  const hasNativeDiagram = Boolean(diagramRef || diagramSpec || nativeDiagramId);
  const [viewMode, setViewMode] = useState<'video' | 'diagram'>(
    hasNativeDiagram ? 'diagram' : videoUrl ? 'video' : 'diagram',
  );

  const narrativeMod = step.modules.find((mod) => mod.kind !== 'compute.panel' && mod !== diagramMod);
  const goalsMod = step.modules.find((mod) => mod.id !== narrativeMod?.id && mod !== diagramMod);
  const hookHeadline = asString(
    narrativeMod?.payload?.headline ?? narrativeMod?.payload?.text,
    step.title,
  );
  const hookSubtext = asString(narrativeMod?.payload?.subtext ?? narrativeMod?.payload?.summary);
  const goals = extractBullets(goalsMod ?? narrativeMod);

  const isMultiBeat = beatState.totalBeats > 1;
  // Always list all right-hand items upfront from Beat 0; spotlight left media on Beat 0,
  // then clarify the core hook and all remaining items cleanly by Beat 1+
  const focusMedia = !isMultiBeat || beatState.beatIndex === 0;
  const focusHook = isMultiBeat && (beatState.totalBeats <= 2 ? beatState.beatIndex >= 1 : beatState.beatIndex === 1);
  const focusGoals = !isMultiBeat || (beatState.totalBeats <= 2 ? beatState.beatIndex >= 1 : beatState.beatIndex >= 2);

  return (
    <div className="grid h-full grid-cols-12 gap-6 p-7">
      <MagicMoveRegion
        regionId="hero-media"
        scaleRole={beatState.regionOverrides['hero-media']?.scale ?? (focusMedia ? 'focus' : 'normal')}
        highlighted={focusMedia}
        dimmed={isMultiBeat && !focusMedia}
        className="col-span-7 flex flex-col overflow-hidden p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="truncate text-[20px] font-bold" style={{ color: 'var(--stage-ink-muted)' }}>
            {bridge?.caption ?? '课程情境导入演播'}
          </span>
          {videoUrl && hasNativeDiagram && !thumbnail && (
            <div className="flex shrink-0 rounded-xl border p-1 text-[19px]" style={{ borderColor: 'var(--stage-border)' }}>
              <button
                type="button"
                onClick={() => setViewMode('diagram')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-bold"
                style={{
                  backgroundColor: viewMode === 'diagram' ? 'var(--stage-accent)' : 'transparent',
                  color: viewMode === 'diagram' ? '#fff' : 'var(--stage-ink-muted)',
                }}
              >
                <ImageIcon className="h-4 w-4" />
                原生图解
              </button>
              <button
                type="button"
                onClick={() => setViewMode('video')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-bold"
                style={{
                  backgroundColor: viewMode === 'video' ? 'var(--stage-accent)' : 'transparent',
                  color: viewMode === 'video' ? '#fff' : 'var(--stage-ink-muted)',
                }}
              >
                <Film className="h-4 w-4" />
                导入视频
              </button>
            </div>
          )}
        </div>

        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl"
          style={{ backgroundColor: viewMode === 'video' ? 'var(--stage-code-bg)' : 'var(--stage-bg)' }}
        >
          {viewMode === 'video' && videoUrl ? (
            <video
              src={videoUrl}
              controls={!thumbnail}
              playsInline
              preload="metadata"
              className="h-full w-full object-contain"
            />
          ) : hasNativeDiagram ? (
            <NativeStageDiagram diagramId={nativeDiagramId} diagramRef={diagramRef} spec={diagramSpec} beatIndex={beatState.beatIndex} />
          ) : (
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <Sparkles className="h-10 w-10" style={{ color: 'var(--stage-accent)' }} />
              <p className="text-2xl font-bold">{step.title}</p>
            </div>
          )}
        </div>
      </MagicMoveRegion>

      <div className="col-span-5 flex min-w-0 flex-col justify-between gap-4">
        <MagicMoveRegion
          regionId="hero-hook"
          highlighted={focusHook}
          dimmed={isMultiBeat && !focusHook}
          scaleRole={focusHook ? 'focus' : 'normal'}
          className="flex min-w-0 flex-col gap-2.5 p-5"
        >
          <div className="text-[19px] font-bold tracking-wider uppercase" style={{ color: 'var(--stage-amber)' }}>
            本讲核心追问
          </div>
          <p className="text-[27px] leading-snug font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
            <StageRichText text={hookHeadline} />
          </p>
          {hookSubtext && (
            <p className="text-[20px] leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
              <StageRichText text={hookSubtext} />
            </p>
          )}
        </MagicMoveRegion>

        <div className="flex flex-1 flex-col justify-center gap-3">
          {goals.slice(0, 4).map((goal, idx) => (
            <BeatTextReveal
              key={goal.id}
              id={goal.id}
              visible
              active={focusGoals}
              dimmed={isMultiBeat && !focusGoals}
              delay={idx * 0.05}
              className="flex items-start gap-3.5 rounded-xl px-5 py-3"
            >
                <span
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-[19px] font-bold"
                  style={{
                    backgroundColor: 'var(--stage-accent-soft)',
                    color: 'var(--stage-accent)',
                  }}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  {goal.title && (
                    <div className="text-[22px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                      {goal.title}
                    </div>
                  )}
                  <div className="text-[19px] leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
                    <StageRichText text={goal.text} />
                  </div>
                </div>
              </BeatTextReveal>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 2. split-visual-explain: 60% visual/lab/formula + 40% progressively revealed, beat-spotlighted key takeaways.
 */
function SplitVisualExplainLayout({
  lessonId,
  step,
  beatState,
  mediaBaseUrl,
  role,
  isActivityReleased,
  isAnswerRevealed,
  telemetry,
  activityState,
  onLiveLabStateChange,
}: {
  lessonId: string;
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  mediaBaseUrl: string;
  role: ClassroomViewerRole;
  isActivityReleased: boolean;
  isAnswerRevealed: boolean;
  telemetry?: ClassroomTelemetrySnapshot | null;
  activityState?: ClassroomStageActivityState;
  onLiveLabStateChange?: (summary: ControlStageLabLiveSummary | null) => void;
}) {
  const labMod = step.modules.find((mod) => mod.kind === 'compute.panel');
  const formulaData = extractFormulaLines(step);
  const mediaMods = step.modules.filter((mod) =>
    Boolean(
      mod.payload?.diagramId
      || mod.payload?.diagramRef
      || mod.payload?.diagramSpec
      || mod.payload?.imageSrc
      || mod.payload?.src,
    ),
  );
  const explainMod = step.modules.find((mod) => mod !== labMod && !mediaMods.includes(mod)) ?? step.modules[0];
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  useEffect(() => {
    setActiveMediaIdx(0);
  }, [step.id]);
  const clampedMediaIdx = mediaMods.length > 0 ? Math.min(activeMediaIdx, mediaMods.length - 1) : 0;
  const mediaMod = mediaMods[clampedMediaIdx];
  const points = extractBullets(explainMod);
  const summaryText = asString(explainMod?.payload?.summary ?? explainMod?.payload?.text);

  const diagramRef = mediaMod && typeof mediaMod.payload?.diagramRef === 'string'
    ? mediaMod.payload.diagramRef
    : null;
  const diagramSpec = mediaMod && isNativeDiagramSpec(mediaMod.payload.diagramSpec)
    ? mediaMod.payload.diagramSpec
    : null;
  const mediaAsset = mediaMod ? asString(mediaMod.payload.imageSrc ?? mediaMod.payload.src) : '';
  const nativeDiagramId =
    (mediaMod && typeof mediaMod.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(mediaMod.payload.diagramId, lessonId, step.id)
      : null)
    ?? (mediaMod ? resolveNativeDiagramId(mediaAsset, lessonId, step.id) : null);

  const isMultiBeat = beatState.totalBeats > 1;
  const activePointIdx = points.length > 0 ? Math.min(beatState.beatIndex, points.length - 1) : -1;
  const focusVisualDirectly = Boolean(labMod) && isMultiBeat && beatState.beatIndex >= points.length;

  const renderMediaTabBar = () =>
    mediaMods.length > 1 ? (
      <div
        role="tablist"
        aria-label="切换本幕图示"
        data-testid="split-visual-media-tabs"
        className="mb-2 flex shrink-0 flex-wrap items-center gap-1.5"
      >
        {mediaMods.map((mod, idx) => {
          const active = idx === clampedMediaIdx;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveMediaIdx(idx)}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
              style={
                active
                  ? {
                      borderColor: 'var(--stage-accent)',
                      backgroundColor: 'color-mix(in srgb, var(--stage-accent) 16%, transparent)',
                      color: 'var(--stage-accent)',
                      fontWeight: 700,
                    }
                  : {
                      borderColor: 'var(--stage-surface-border)',
                      color: 'var(--stage-muted)',
                    }
              }
            >
              {mod.title ?? `图示 ${idx + 1}`}
            </button>
          );
        })}
      </div>
    ) : null;

  return (
    <div className="grid h-full grid-cols-12 gap-6 p-7">
      <MagicMoveRegion
        regionId="split-visual"
        scaleRole={beatState.regionOverrides['split-visual']?.scale ?? (focusVisualDirectly ? 'focus' : 'normal')}
        highlighted={focusVisualDirectly || beatState.focusModuleIds.has('split-visual')}
        dimmed={beatState.dimModuleIds.has('split-visual')}
        className="col-span-7 flex min-h-0 flex-col overflow-hidden"
      >
        {labMod ? (
          <ControlStageLab
            config={extractLabConfig(labMod)}
            beatPlotState={beatState.plotState}
            role={role}
            canSubmit={isActivityReleased && (role === 'student' || role === 'guest')}
            submitted={activityState?.submitted}
            revealReference={isAnswerRevealed}
            hotspotBuckets={telemetry?.hotspotBuckets}
            scatterPoints={telemetry?.scatterPoints}
            onSubmitPayload={activityState?.onSubmitActivity}
            onLiveStateChange={onLiveLabStateChange}
          />
        ) : formulaData.lines.length > 0 ? (
          <FormulaAssemblyStage
            title={formulaData.title}
            lines={formulaData.lines}
            visibleLineIds={beatState.formulaLineIds}
            activeLineId={beatState.formulaActiveLineId}
          />
        ) : diagramRef || diagramSpec || nativeDiagramId ? (
          <div className="flex h-full w-full flex-col p-3">
            {renderMediaTabBar()}
            <div className="min-h-0 flex-1 w-full overflow-x-hidden overflow-y-auto pr-1">
              <div className="flex min-h-full w-full items-center justify-center">
                <NativeStageDiagram
                  key={mediaMod?.id ?? diagramRef ?? nativeDiagramId ?? 'diagram'}
                  diagramId={nativeDiagramId}
                  diagramRef={diagramRef}
                  spec={diagramSpec}
                  beatIndex={beatState.beatIndex}
                />
              </div>
            </div>
          </div>
        ) : mediaMod ? (
          <div className="flex h-full w-full flex-col p-4">
            {renderMediaTabBar()}
            <div className="flex min-h-0 flex-1 w-full flex-col items-center justify-center gap-2 overflow-hidden p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={mediaMod.id}
                src={resolveAssetUrl(mediaBaseUrl, mediaAsset) ?? ''}
                alt={mediaMod.title ?? step.title}
                className="h-full min-h-0 w-full rounded-xl object-contain"
              />
              {asString(mediaMod.payload?.caption) && (
                <p className="shrink-0 text-center text-[16px] font-medium leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
                  {asString(mediaMod.payload?.caption)}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-center gap-4 p-8">
            <span className="text-[20px] font-bold" style={{ color: 'var(--stage-accent)' }}>
              <StageRichText text={explainMod?.title ?? step.title} />
            </span>
            <p className="text-2xl leading-relaxed font-semibold">
              <StageRichText text={summaryText || step.title} />
            </p>
          </div>
        )}
      </MagicMoveRegion>

      {(() => {
        const displayedPoints = points.slice(0, 5);
        const isDenseList = displayedPoints.length >= 4;
        const hasExplicitPointFocus = displayedPoints.some((pt) => beatState.focusModuleIds.has(pt.id));
        const revealedIndices = displayedPoints
          .map((pt, idx) => (beatState.textRevealIds?.has(pt.id) ? idx : -1))
          .filter((idx) => idx >= 0);
        const lastRevealedIdx = revealedIndices.length > 0
          ? revealedIndices[revealedIndices.length - 1]!
          : activePointIdx;

        return (
          <div className={`col-span-5 flex min-h-0 min-w-0 flex-col justify-center ${isDenseList ? 'gap-2.5' : 'gap-3.5'}`}>
            {summaryText && (labMod || formulaData.lines.length > 0 || mediaMod) && (
              <m.div
                animate={{ opacity: isMultiBeat && beatState.beatIndex > 0 ? 0.36 : 1 }}
                transition={{ duration: 0.32 }}
                className={`rounded-2xl border font-semibold leading-snug ${
                  isDenseList ? 'px-4 py-2.5 text-[18px]' : 'px-5 py-3.5 text-[21px]'
                }`}
                style={{
                  backgroundColor: 'var(--stage-accent-soft)',
                  borderColor: 'var(--stage-accent-border)',
                  color: 'var(--stage-ink-strong)',
                }}
              >
                <StageRichText text={summaryText} />
              </m.div>
            )}

            <div className={`flex flex-col ${isDenseList ? 'gap-2' : 'gap-3'}`}>
              {displayedPoints.map((pt, idx) => {
                const active = !focusVisualDirectly && (
                  hasExplicitPointFocus
                    ? beatState.focusModuleIds.has(pt.id)
                    : beatState.focusModuleIds.size > 0
                      ? false
                      : isMultiBeat && beatState.textRevealIds
                        ? idx === lastRevealedIdx
                        : isMultiBeat
                          ? idx === activePointIdx
                          : true
                );
                const dimmed = isMultiBeat && !active;
                return (
                  <BeatTextReveal
                    key={pt.id}
                    id={pt.id}
                    visible
                    active={active}
                    dimmed={dimmed}
                    className={`rounded-2xl ${isDenseList ? 'px-4 py-2.5' : 'px-5 py-3.5'}`}
                  >
                    <div
                      className={`flex flex-col ${isDenseList ? 'gap-1' : 'gap-1.5'}`}
                      style={{
                        color: active ? 'var(--stage-ink-strong)' : 'var(--stage-ink)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`${isDenseList ? 'text-[19px]' : 'text-[22px]'} font-bold`}>
                          <StageRichText text={pt.title ?? `要点 ${idx + 1}`} />
                        </span>
                        {pt.tag && (
                          <span
                            className="shrink-0 rounded-full px-3 py-0.5 text-[17px] font-bold"
                            style={{
                              backgroundColor: 'var(--stage-amber-soft)',
                              color: 'var(--stage-amber)',
                            }}
                          >
                            {pt.tag}
                          </span>
                        )}
                      </div>
                      <p
                        className={`${isDenseList ? 'text-[17px]' : 'text-[20px]'} leading-snug`}
                        style={{ color: 'var(--stage-ink-muted)' }}
                      >
                        <StageRichText text={pt.text} />
                      </p>
                    </div>
                  </BeatTextReveal>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/**
 * 3. formula-assembly-theater: Centered Manim-style tokenized algebraic choreography.
 */
function FormulaAssemblyTheaterLayout({
  step,
  beatState,
}: {
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
}) {
  const { title, lines } = extractFormulaLines(step);
  const noteMod = step.modules.find((mod) => Boolean(mod.payload?.insight || mod.payload?.takeaway));
  const insight = asString(noteMod?.payload?.insight ?? noteMod?.payload?.takeaway);
  const cue = beatState.beat?.cue;

  return (
    <div className="flex h-full flex-col justify-between gap-5 px-14 py-8">
      <div className="min-h-0 flex-1">
        <FormulaAssemblyStage
          title={title ?? '核心公式动态推导'}
          lines={lines}
          visibleLineIds={beatState.formulaLineIds}
          activeLineId={beatState.formulaActiveLineId}
        />
      </div>

      {(cue || insight) && (
        <m.div
          key={cue ?? insight}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: STAGE_EASE_OUT }}
          className="flex items-center justify-between gap-6 rounded-2xl border px-7 py-4"
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-accent-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 shrink-0" style={{ color: 'var(--stage-amber)' }} />
            <p className="text-[22px] font-semibold" style={{ color: 'var(--stage-ink-strong)' }}>
              <StageRichText text={cue || insight} />
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-4 text-[19px] font-bold">
            <span style={{ color: 'var(--stage-formula-known)' }}>● 已知量</span>
            <span style={{ color: 'var(--stage-formula-transform)' }}>● 代数变形</span>
            <span style={{ color: 'var(--stage-formula-cancel)' }}>● 抵消项</span>
            <span style={{ color: 'var(--stage-formula-result)' }}>● 最终结论</span>
          </div>
        </m.div>
      )}
    </div>
  );
}

/**
 * 4. compute-lab-stage: 72% direct-manipulation Rust/WASM control canvas + 28% mission guide rail.
 */
function ComputeLabStageLayout({
  step,
  beatState,
  role,
  isActivityReleased,
  isAnswerRevealed,
  telemetry,
  activityState,
  onLiveLabStateChange,
}: {
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  role: ClassroomViewerRole;
  isActivityReleased: boolean;
  isAnswerRevealed: boolean;
  telemetry?: ClassroomTelemetrySnapshot | null;
  activityState?: ClassroomStageActivityState;
  onLiveLabStateChange?: (summary: ControlStageLabLiveSummary | null) => void;
}) {
  const labMod = step.modules.find((mod) => mod.kind === 'compute.panel');
  const guideMod = step.modules.find((mod) => mod !== labMod);
  const prompts = extractBullets(guideMod).slice(0, 4);
  const missionText = asString(
    guideMod?.payload?.mission ?? guideMod?.payload?.text ?? step.interactionSpec.studentTask,
  );
  const isMultiBeat = beatState.totalBeats > 1;
  const isFinalBeat = beatState.beatIndex >= beatState.totalBeats - 1;
  const activePromptIdx = prompts.length > 0 ? Math.min(beatState.beatIndex, prompts.length - 1) : -1;

  return (
    <div className="grid h-full grid-cols-12 gap-6 p-7">
      <MagicMoveRegion regionId="compute-lab-main" highlighted className="col-span-9 flex min-h-0 flex-col overflow-hidden">
        {labMod ? (
          <ControlStageLab
            config={extractLabConfig(labMod)}
            beatPlotState={beatState.plotState}
            role={role}
            canSubmit={isActivityReleased && (role === 'student' || role === 'guest')}
            submitted={activityState?.submitted}
            revealReference={isAnswerRevealed}
            hotspotBuckets={telemetry?.hotspotBuckets}
            scatterPoints={telemetry?.scatterPoints}
            onSubmitPayload={activityState?.onSubmitActivity}
            onLiveStateChange={onLiveLabStateChange}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xl" style={{ color: 'var(--stage-ink-muted)' }}>
            本幕未配置交互实验画布模块
          </div>
        )}
      </MagicMoveRegion>

      <div className="col-span-3 flex min-h-0 min-w-0 flex-col justify-between gap-3">
        <m.div
          animate={{ opacity: isMultiBeat && beatState.beatIndex > 0 && prompts.length > 0 ? 0.42 : 1 }}
          transition={{ duration: 0.3 }}
          className="classroom-stage-surface flex flex-col gap-2 rounded-2xl p-4"
        >
          <div className="text-[19px] font-bold tracking-wider uppercase" style={{ color: 'var(--stage-accent)' }}>
            实验探究任务
          </div>
          <p className="text-[20px] leading-snug font-semibold" style={{ color: 'var(--stage-ink-strong)' }}>
            <StageRichText text={missionText || '拖动参数或极点，观察时域波形与性能指标的因果联动。'} />
          </p>
        </m.div>

        <div className="flex min-h-0 flex-1 flex-col gap-2.5 px-1 py-0.5">
          {prompts.map((item, idx) => {
            const active = isMultiBeat
              ? isFinalBeat && prompts.length > beatState.totalBeats
                ? idx >= beatState.beatIndex
                : idx === activePromptIdx
              : true;
            const dimmed = isMultiBeat && !active;
            return (
              <BeatTextReveal
                key={item.id}
                id={item.id}
                visible
                active={active}
                dimmed={dimmed}
                className="rounded-xl px-4 py-3"
              >
                {item.title && (
                  <div className="text-[20px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                    <StageRichText text={item.title} />
                  </div>
                )}
                <div className="mt-0.5 text-[19px] leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
                  <StageRichText text={item.text} />
                </div>
              </BeatTextReveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 5. code-walkthrough-stage: Spotlight code (<= 12 lines) synced with live Rust/WASM plot output.
 */
function CodeWalkthroughStageLayout({
  step,
  beatState,
  role,
  onLiveLabStateChange,
}: {
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  role: ClassroomViewerRole;
  onLiveLabStateChange?: (summary: ControlStageLabLiveSummary | null) => void;
}) {
  const codeMod = step.modules.find(
    (mod) => mod.kind === 'code.example' || Boolean(mod.payload?.source || mod.payload?.code),
  );
  const labMod = step.modules.find((mod) => mod.kind === 'compute.panel');
  const source = asString(codeMod?.payload?.source ?? codeMod?.payload?.code, '% 暂无代码片段');
  const language = asString(codeMod?.payload?.language, 'MATLAB');
  const lineNotes = extractBullets(codeMod);
  const isMultiBeat = beatState.totalBeats > 1;
  const activeNoteIdx = lineNotes.length > 0 ? Math.min(beatState.beatIndex, lineNotes.length - 1) : -1;

  return (
    <div className="grid h-full grid-cols-12 gap-7 p-8">
      <div className="col-span-6 flex min-h-0 flex-col">
        <CodeWalkthroughStage
          title={codeMod?.title ?? '核心工程脚本演进'}
          language={language}
          source={source}
          highlightLines={beatState.codeHighlightLines}
          caption={beatState.beat?.cue}
        />
      </div>

      <div className="col-span-6 flex min-h-0 flex-col gap-4">
        {labMod ? (
          <div className="classroom-stage-surface min-h-0 flex-1 overflow-hidden rounded-2xl">
            <ControlStageLab
              config={extractLabConfig(labMod)}
              beatPlotState={beatState.plotState}
              role={role}
              onLiveStateChange={onLiveLabStateChange}
            />
          </div>
        ) : (
          <div className="classroom-stage-surface flex flex-1 flex-col justify-center gap-3.5 rounded-2xl p-6">
            {lineNotes.map((note, idx) => {
              const active = !isMultiBeat || idx === activeNoteIdx;
              return (
                <BeatTextReveal
                  key={note.id}
                  id={note.id}
                  visible
                  active={active}
                  dimmed={isMultiBeat && !active}
                  className="rounded-xl px-4 py-3.5"
                >
                  <div className="text-[22px] font-bold">{note.title}</div>
                  <div className="mt-1 text-[20px]" style={{ color: 'var(--stage-ink-muted)' }}>
                    <StageRichText text={note.text} />
                  </div>
                </BeatTextReveal>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 6. diagram-topology-stage: Animated closed-loop block diagram with signal flow pulse.
 */
function DiagramTopologyStageLayout({
  lessonId,
  step,
  beatState,
}: {
  lessonId: string;
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
}) {
  const specMod = step.modules.find((mod) =>
    Boolean(mod.payload?.diagramId || mod.payload?.diagramRef || isNativeDiagramSpec(mod.payload?.diagramSpec)),
  );
  const diagramRef = specMod && typeof specMod.payload?.diagramRef === 'string'
    ? specMod.payload.diagramRef
    : null;
  const diagramSpec = specMod && isNativeDiagramSpec(specMod.payload.diagramSpec)
    ? specMod.payload.diagramSpec
    : null;
  const explicitDiagramId: NativeStageDiagramId | null =
    specMod && typeof specMod.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(specMod.payload.diagramId, lessonId, step.id)
      : null;
  const diagMod = step.modules.find((mod) => Array.isArray(mod.payload?.nodes)) ?? specMod ?? step.modules[0];
  const nodes = asArray<Record<string, unknown>>(diagMod?.payload?.nodes);
  const takeaway = asString(diagMod?.payload?.takeaway ?? diagMod?.payload?.summary, beatState.beat?.cue ?? '');
  const hasFeedback =
    diagMod?.payload?.hasFeedback === false || diagMod?.payload?.has_feedback === false
      ? false
      : true;
  const feedbackLabel = asString(
    diagMod?.payload?.feedbackLabel ?? diagMod?.payload?.feedback_label,
    lessonId === '1-1' ? '测速传感器回传 yₘ(t)' : 'H(s) 传感器负反馈',
  );

  if (diagramRef || diagramSpec || explicitDiagramId) {
    return (
      <div className="flex h-full flex-col justify-between gap-5 p-8">
        <div className="classroom-stage-surface flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl p-4">
          <NativeStageDiagram diagramId={explicitDiagramId} diagramRef={diagramRef} spec={diagramSpec} beatIndex={beatState.beatIndex} />
        </div>
        {takeaway && (
          <div
            className="flex items-center gap-3 rounded-2xl border px-7 py-4 text-[22px] font-semibold"
            style={{
              backgroundColor: 'var(--stage-surface)',
              borderColor: 'var(--stage-accent-border)',
              color: 'var(--stage-ink-strong)',
            }}
          >
            <Layers className="h-6 w-6 shrink-0" style={{ color: 'var(--stage-accent)' }} />
            <StageRichText text={takeaway} />
          </div>
        )}
      </div>
    );
  }

  const defaultNodes = nodes.length > 0
    ? nodes.map((n, idx) => ({
        id: asString(n.id, `n-${idx + 1}`),
        label: asString(n.label, `环节 ${idx + 1}`),
        formula: asString(n.formula),
        role: asString(n.role, 'forward'),
      }))
    : lessonId === '1-1' || !hasFeedback
      ? [
          { id: 'ref', label: '输入指令', formula: 'r(t)', role: 'input' },
          { id: 'ctrl', label: '调节装置', formula: 'u(t)', role: 'controller' },
          { id: 'plant', label: '被控对象', formula: 'y = a(u+d)', role: 'plant' },
          { id: 'out', label: '实际输出', formula: 'y(t)', role: 'output' },
        ]
      : [
          { id: 'ref', label: '期望航向 R(s)', formula: 'r(t)', role: 'input' },
          { id: 'ctrl', label: '控制器 Gc(s)', formula: 'K', role: 'controller' },
          { id: 'plant', label: '被控对象 Gp(s)', formula: '1/(s(Ts+1))', role: 'plant' },
          { id: 'out', label: '实际输出 C(s)', formula: 'c(t)', role: 'output' },
        ];

  const hasHighlight = beatState.highlightGraphIds.size > 0;

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-8">
      <div className="classroom-stage-surface flex min-h-0 flex-1 items-center justify-center rounded-2xl p-5">
        <svg viewBox="0 0 1320 420" className="h-full w-full" role="img" aria-label={hasFeedback ? '控制系统闭环信号流拓扑图' : '开环单向控制拓扑图'}>
          <defs>
            <marker id="stage-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--stage-accent)" />
            </marker>
          </defs>

          {hasFeedback ? (
            <>
              {/* Forward signal path with comparison junction */}
              <line x1="215" y1="150" x2="315" y2="150" stroke="var(--stage-accent)" strokeWidth="4" markerEnd="url(#stage-arrow)" className="classroom-signal-flow-line" />
              <circle cx="345" cy="150" r="28" fill="var(--stage-surface)" stroke="var(--stage-accent)" strokeWidth="3.5" />
              <text x="345" y="158" textAnchor="middle" fontSize="24" fontWeight="700" fill="var(--stage-ink-strong)">Σ</text>
              <text x="310" y="132" fontSize="20" fontWeight="700" fill="var(--stage-stable)">+</text>
              <text x="320" y="200" fontSize="24" fontWeight="700" fill="var(--stage-unstable)">−</text>
              <line x1="373" y1="150" x2="480" y2="150" stroke="var(--stage-accent)" strokeWidth="4" markerEnd="url(#stage-arrow)" className="classroom-signal-flow-line" />
            </>
          ) : (
            /* Pure unidirectional open-loop forward path without summing minus */
            <line x1="215" y1="150" x2="480" y2="150" stroke="var(--stage-accent)" strokeWidth="4" markerEnd="url(#stage-arrow)" className="classroom-signal-flow-line" />
          )}

          <line x1="730" y1="150" x2="825" y2="150" stroke="var(--stage-accent)" strokeWidth="4" markerEnd="url(#stage-arrow)" className="classroom-signal-flow-line" />
          <line x1="1075" y1="150" x2="1145" y2="150" stroke="var(--stage-accent)" strokeWidth="4" markerEnd="url(#stage-arrow)" className="classroom-signal-flow-line" />

          {hasFeedback && (
            <>
              {/* Feedback loop */}
              <path
                d="M 1110 150 L 1110 330 L 830 330"
                fill="none"
                stroke="var(--stage-amber)"
                strokeWidth="3.5"
                markerEnd="url(#stage-arrow)"
                className="classroom-signal-flow-line"
              />
              <path
                d="M 540 330 L 345 330 L 345 182"
                fill="none"
                stroke="var(--stage-amber)"
                strokeWidth="3.5"
                markerEnd="url(#stage-arrow)"
                className="classroom-signal-flow-line"
              />
            </>
          )}

          {/* Nodes */}
          {[
            { node: defaultNodes[0]!, x: 25, y: 100, w: 190, h: 100 },
            { node: defaultNodes[1]!, x: 490, y: 92, w: 240, h: 116 },
            { node: defaultNodes[2]!, x: 835, y: 92, w: 240, h: 116 },
            { node: defaultNodes[3]!, x: 1155, y: 100, w: 150, h: 100 },
          ].map(({ node, x, y, w, h }) => {
            const active = !hasHighlight || beatState.highlightGraphIds.has(node.id);
            return (
              <g key={node.id} opacity={active ? 1 : 0.24}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="16"
                  fill="var(--stage-surface-elevated)"
                  stroke={active ? 'var(--stage-accent)' : 'var(--stage-border)'}
                  strokeWidth={active ? 3.5 : 1.5}
                />
                <text x={x + w / 2} y={y + 46} textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--stage-ink-strong)">
                  {node.label}
                </text>
                {node.formula && (
                  <text x={x + w / 2} y={y + 82} textAnchor="middle" fontSize="20" fontFamily="monospace" fontWeight="700" fill="var(--stage-accent)">
                    {node.formula}
                  </text>
                )}
              </g>
            );
          })}

          {/* Feedback sensor block */}
          {hasFeedback && (
            <g opacity={!hasHighlight || beatState.highlightGraphIds.has('feedback') ? 1 : 0.24}>
              <rect x="550" y="282" width="270" height="94" rx="16" fill="var(--stage-amber-soft)" stroke="var(--stage-amber)" strokeWidth="3" />
              <text x="685" y="338" textAnchor="middle" fontSize="21" fontWeight="700" fill="var(--stage-ink-strong)">
                {feedbackLabel}
              </text>
            </g>
          )}
        </svg>
      </div>

      {takeaway && (
        <div
          className="flex items-center gap-3 rounded-2xl border px-7 py-4 text-[22px] font-semibold"
          style={{
            backgroundColor: 'var(--stage-surface)',
            borderColor: 'var(--stage-accent-border)',
            color: 'var(--stage-ink-strong)',
          }}
        >
          <Layers className="h-6 w-6 shrink-0" style={{ color: 'var(--stage-accent)' }} />
          <StageRichText text={takeaway} />
        </div>
      )}
    </div>
  );
}

/**
 * 7. dual-compare-stage: Left vs Right side-by-side engineering tradeoff cards + bottom verdict
 * with strict beat spotlighting (Beat 0 Left -> Beat 1 Right dims Left -> Beat 2 Verdict dims both).
 */
function DualCompareStageLayout({
  lessonId,
  step,
  beatState,
  mediaBaseUrl,
}: {
  lessonId: string;
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  mediaBaseUrl: string;
}) {
  const compareMod =
    step.modules.find((mod) => mod.payload?.left && mod.payload?.right)
    ?? step.modules.find((mod) => Array.isArray(mod.payload?.columns) && mod.payload.columns.length >= 2)
    ?? step.modules[0];
  const diagramMod =
    step.modules.find((mod) =>
      mod !== compareMod
      && Boolean(mod.payload?.diagramId || mod.payload?.diagramRef || mod.payload?.diagramSpec || mod.payload?.imageSrc),
    )
    ?? (Boolean(compareMod?.payload?.diagramId || compareMod?.payload?.diagramRef || compareMod?.payload?.diagramSpec || compareMod?.payload?.imageSrc)
      ? compareMod
      : undefined);

  const columnsArr = Array.isArray(compareMod?.payload?.columns)
    ? (compareMod.payload.columns as Record<string, unknown>[])
    : [];
  const left = (compareMod?.payload?.left ?? columnsArr[0] ?? {}) as Record<string, unknown>;
  const right = (compareMod?.payload?.right ?? columnsArr[1] ?? {}) as Record<string, unknown>;
  const verdict = asString(compareMod?.payload?.verdict ?? beatState.beat?.cue);

  const compDiagramRef = diagramMod && typeof diagramMod.payload?.diagramRef === 'string'
    ? diagramMod.payload.diagramRef
    : null;
  const compDiagramSpec = diagramMod && isNativeDiagramSpec(diagramMod.payload?.diagramSpec)
    ? diagramMod.payload.diagramSpec
    : null;
  const compAsset = diagramMod ? asString(diagramMod.payload?.imageSrc ?? diagramMod.payload?.src) : '';
  const compDiagramId =
    (diagramMod && typeof diagramMod.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(diagramMod.payload.diagramId, lessonId, step.id)
      : null)
    ?? (diagramMod ? resolveNativeDiagramId(compAsset, lessonId, step.id) : null);
  const compImageUrl = resolveAssetUrl(mediaBaseUrl, compAsset);
  const hasBottomDiagram = Boolean(compDiagramRef || compDiagramSpec || compDiagramId || compImageUrl);

  const isMultiBeat = beatState.totalBeats > 1;
  const focusLeft = !isMultiBeat || beatState.beatIndex === 0;
  const focusRight = isMultiBeat && beatState.beatIndex === 1;
  const hasVerdict = Boolean(verdict);
  const focusVerdict = !isMultiBeat || beatState.beatIndex >= 2;

  const renderCard = (
    side: Record<string, unknown>,
    id: string,
    accentVar: string,
    visible: boolean,
    highlighted: boolean,
    dimmed: boolean,
  ) => (
    <MagicMoveRegion
      regionId={id}
      visible={visible}
      highlighted={highlighted}
      dimmed={dimmed}
      scaleRole={highlighted ? 'focus' : 'normal'}
      className={`flex min-h-0 flex-col justify-between ${
        hasBottomDiagram ? 'flex-1 gap-2 overflow-hidden p-4' : 'gap-3.5 p-7'
      }`}
    >
      <div className={hasBottomDiagram ? 'space-y-1.5' : 'space-y-3.5'}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`${hasBottomDiagram ? 'text-[21px]' : 'text-[28px]'} font-bold leading-tight`} style={{ color: 'var(--stage-ink-strong)' }}>
            <StageRichText text={asString(side.title, id === 'compare-left' ? '方案 A' : '方案 B')} />
          </h2>
          {asString(side.badge) && (
            <span
              className={`shrink-0 rounded-full font-bold ${
                hasBottomDiagram ? 'px-3 py-0.5 text-[15px]' : 'px-4 py-1 text-[18px]'
              }`}
              style={{
                backgroundColor: `var(--stage-${accentVar}-soft)`,
                color: `var(--stage-${accentVar})`,
              }}
            >
              {asString(side.badge)}
            </span>
          )}
        </div>
        {asString(side.summary) && (
          <p className={`${hasBottomDiagram ? 'text-[17px]' : 'text-[21px]'} leading-snug`} style={{ color: 'var(--stage-ink-muted)' }}>
            <StageRichText text={asString(side.summary)} />
          </p>
        )}
        <ul className={hasBottomDiagram ? 'space-y-1.5 pt-0.5' : 'space-y-2.5 pt-1'}>
          {asArray<string>(side.points).map((pt, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2 rounded-xl px-3.5 ${
                hasBottomDiagram ? 'py-1.5 text-[16.5px]' : 'py-3 text-[20px]'
              } leading-snug`}
              style={{ backgroundColor: 'var(--stage-surface-elevated)' }}
            >
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: `var(--stage-${accentVar})` }} />
              <span><StageRichText text={pt} /></span>
            </li>
          ))}
        </ul>
      </div>
      {asString(side.metric) && (
        <div
          className={`rounded-xl px-4 ${hasBottomDiagram ? 'py-1.5 text-[16px]' : 'py-3 text-[20px]'} font-mono font-bold`}
          style={{
            backgroundColor: `var(--stage-${accentVar}-soft)`,
            color: `var(--stage-${accentVar})`,
          }}
        >
          {asString(side.metric)}
        </div>
      )}
    </MagicMoveRegion>
  );

  if (hasBottomDiagram) {
    return (
      <div className="grid h-full grid-cols-12 gap-5 p-6">
        <div className="col-span-5 flex min-h-0 flex-col gap-3.5">
          {renderCard(left, 'compare-left', 'accent', true, focusLeft, isMultiBeat && !focusLeft)}
          {renderCard(right, 'compare-right', 'amber', true, focusRight, isMultiBeat && !focusRight)}
        </div>

        <div className="col-span-7 flex min-h-0 flex-col gap-3.5">
          <MagicMoveRegion
            regionId="dual-compare-diagram"
            highlighted={focusVerdict}
            dimmed={isMultiBeat && !focusVerdict}
            scaleRole={focusVerdict ? 'focus' : 'normal'}
            className="flex min-h-0 flex-1 flex-col overflow-hidden p-4"
          >
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <span className="text-[18px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                {asString(diagramMod?.payload?.caption, '复合控制结构全景图')}
              </span>
              <span
                className="rounded-full px-3 py-0.5 text-[15px] font-bold"
                style={{
                  backgroundColor: focusVerdict ? 'var(--stage-accent-soft)' : 'var(--stage-surface-elevated)',
                  color: focusVerdict ? 'var(--stage-accent)' : 'var(--stage-ink-muted)',
                }}
              >
                {asString(diagramMod?.payload?.badge, '结构对比图解')}
              </span>
            </div>
            <div
              data-testid="dual-compare-composite-diagram"
              className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl"
              style={{ backgroundColor: 'var(--stage-bg)' }}
            >
              {(compDiagramRef || compDiagramSpec || compDiagramId) ? (
                <NativeStageDiagram
                  diagramId={compDiagramId}
                  diagramRef={compDiagramRef}
                  spec={compDiagramSpec}
                  beatIndex={beatState.beatIndex}
                />
              ) : compImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={compImageUrl} alt={step.title} className="h-full w-full object-contain" />
              ) : null}
            </div>
          </MagicMoveRegion>

          {hasVerdict && (
            <m.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{
                opacity: !isMultiBeat || focusVerdict ? 1 : 0.36,
                y: 0,
                scale: 1,
              }}
              transition={STAGE_SPRING}
              className="shrink-0 rounded-2xl border-2 px-5 py-3 text-[18px] leading-snug font-bold"
              style={{
                backgroundColor: 'var(--stage-stable-soft)',
                borderColor: 'var(--stage-stable)',
                color: 'var(--stage-stable)',
                boxShadow: focusVerdict && isMultiBeat ? 'var(--stage-shadow-focus)' : 'none',
              }}
            >
              <StageRichText text={verdict} />
            </m.div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-5">
        {renderCard(left, 'compare-left', 'accent', true, focusLeft, isMultiBeat && !focusLeft)}
        {renderCard(right, 'compare-right', 'amber', true, focusRight, isMultiBeat && !focusRight)}
      </div>
      {hasVerdict && (
        <m.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{
            opacity: !isMultiBeat || focusVerdict ? 1 : 0.36,
            y: 0,
            scale: 1,
          }}
          transition={STAGE_SPRING}
          className="rounded-2xl border-2 px-7 py-3 text-center text-[21px] font-bold"
          style={{
            backgroundColor: 'var(--stage-stable-soft)',
            borderColor: 'var(--stage-stable)',
            color: 'var(--stage-stable)',
            boxShadow: focusVerdict && isMultiBeat ? 'var(--stage-shadow-focus)' : 'none',
          }}
        >
          <StageRichText text={verdict} />
        </m.div>
      )}
    </div>
  );
}

/**
 * 8. live-poll-arena: Large-screen POE prediction / pre-test / post-test arena with live option bars
 * and multi-card tab switching (`题 1 / 题 2`) with isolated card-level release, reveal, and small-sample safety.
 */
function LivePollArenaLayout({
  step,
  beatState,
  role,
  isActivityReleased,
  isAnswerRevealed,
  telemetry,
  activityState,
  activeCardId,
  onActiveCardChange,
}: {
  step: InteractiveRuntimeStepManifest;
  beatState?: ResolvedBeatVisualState;
  role: ClassroomViewerRole;
  isActivityReleased: boolean;
  isAnswerRevealed: boolean;
  telemetry?: ClassroomTelemetrySnapshot | null;
  activityState?: ClassroomStageActivityState;
  activeCardId?: string;
  onActiveCardChange?: (cardId: string) => void;
}) {
  const cards: InteractiveRuntimeActivityCardManifest[] = step.interactionSpec.activityCards ?? [];
  const [internalCardIndex, setInternalCardIndex] = useState(0);
  useEffect(() => {
    setInternalCardIndex(0);
  }, [step.id]);
  useEffect(() => {
    if (cards.length > 1 && !activeCardId && beatState) {
      setInternalCardIndex(Math.min(beatState.beatIndex, cards.length - 1));
    }
  }, [activeCardId, beatState, cards.length]);

  const controlledIdx = activeCardId
    ? cards.findIndex((c) => c.id === activeCardId)
    : -1;
  const activeCardIndex = controlledIdx >= 0
    ? controlledIdx
    : Math.min(internalCardIndex, Math.max(0, cards.length - 1));
  const activeCard = cards[activeCardIndex];
  const scenarioMod = step.modules.find((mod) => mod.kind !== 'activity.panel');
  const scenarioText = asString(scenarioMod?.payload?.text ?? scenarioMod?.payload?.summary);
  const beatGuides = extractBullets(scenarioMod);
  const isMultiBeat = Boolean(beatState && beatState.totalBeats > 1);
  const activeBeatIndex = beatState?.beatIndex ?? 0;
  const currentBeatGuide = beatGuides.length > 0
    ? beatGuides[Math.min(activeBeatIndex, beatGuides.length - 1)]
    : undefined;
  const singleCardBeatSpotlightLeft = isMultiBeat && cards.length <= 1 && activeBeatIndex === 0;
  const singleCardBeatSpotlightRight = !isMultiBeat || cards.length > 1 || activeBeatIndex >= 1;

  const cardSummary = activeCard ? telemetry?.optionBucketsByCard?.[activeCard.id] : undefined;
  const activeSuppressed = Boolean(
    cardSummary?.suppressed ?? (cards.length <= 1 ? telemetry?.optionBucketsSuppressed : false),
  );
  const resolvedBuckets = cardSummary
    ? cardSummary.buckets
    : cards.length <= 1
      ? telemetry?.optionBuckets ?? []
      : [];

  const bucketsByValue = new Map<string, ClassroomOptionBucket>();
  for (const b of resolvedBuckets) {
    bucketsByValue.set(b.value, b);
  }

  const isMultiCard = cards.length > 1;
  const cardReleased = Boolean(
    activeCard && activityState?.releasedCardIds !== undefined
      ? activityState.releasedCardIds.includes(activeCard.id)
      : !isMultiCard && isActivityReleased,
  );
  const cardRevealed = Boolean(
    role === 'replay'
    || (activeCard && activityState?.revealedCardIds !== undefined
      ? activityState.revealedCardIds.includes(activeCard.id)
      : !isMultiCard && isAnswerRevealed),
  );
  const selectedValue = activeCard ? activityState?.selectedValues?.[activeCard.id] ?? '' : '';
  const canInteractiveClick = (role === 'student' || role === 'guest') && cardReleased;
  const showReference = cardRevealed || role === 'replay';
  const authorizedReveal = activeCard ? activityState?.revealedAnswersByCard?.[activeCard.id] : undefined;
  const resolvedReferenceAnswer = showReference
    ? authorizedReveal?.referenceAnswer ?? activeCard?.referenceAnswer
    : undefined;
  const resolvedExplanation = showReference
    ? authorizedReveal?.explanation ?? activeCard?.explanation
    : undefined;
  const cardSubmitted = Boolean(
    activeCard && activityState?.submittedCardIds !== undefined
      ? activityState.submittedCardIds.includes(activeCard.id)
      : !isMultiCard && activityState?.submitted,
  );
  const cardSubmittedCount = activeCard && telemetry?.submittedCountByCard?.[activeCard.id] !== undefined
    ? telemetry.submittedCountByCard[activeCard.id]!
    : telemetry?.submittedCountForStep ?? 0;

  return (
    <div className="flex h-full flex-col gap-4 p-7">
      {cards.length > 1 && (
        <div
          role="tablist"
          aria-label="切换本幕题目"
          data-testid="live-poll-card-tabs"
          className="flex shrink-0 flex-wrap items-center gap-2.5"
        >
          {cards.map((card, idx) => {
            const isActive = idx === activeCardIndex;
            const cReleased = activityState?.releasedCardIds !== undefined
              ? activityState.releasedCardIds.includes(card.id)
              : !isMultiCard && isActivityReleased;
            const cRevealed = role === 'replay'
              || (activityState?.revealedCardIds !== undefined
                ? activityState.revealedCardIds.includes(card.id)
                : !isMultiCard && isAnswerRevealed);
            const cDone = Boolean(activityState?.submittedCardIds?.includes(card.id));
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`live-poll-tab-${idx + 1}`}
                onClick={() => {
                  setInternalCardIndex(idx);
                  onActiveCardChange?.(card.id);
                }}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-[19px] font-bold transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--stage-accent)' : 'var(--stage-surface)',
                  borderColor: isActive ? 'var(--stage-accent)' : 'var(--stage-border)',
                  color: isActive ? '#fff' : 'var(--stage-ink-strong)',
                }}
              >
                <span>题 {idx + 1}</span>
                {cRevealed ? (
                  <span className="rounded-md bg-white/20 px-2 py-0.5 text-[14px]">已揭晓</span>
                ) : cDone ? (
                  <span className="rounded-md bg-white/20 px-2 py-0.5 text-[14px]">已提交</span>
                ) : cReleased ? (
                  <span className="rounded-md bg-white/20 px-2 py-0.5 text-[14px]">作答中</span>
                ) : (
                  <span className="rounded-md bg-black/10 px-2 py-0.5 text-[14px]">未发题</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-12 gap-7">
        <MagicMoveRegion
          regionId="poll-scenario"
          highlighted={singleCardBeatSpotlightLeft}
          dimmed={false}
          scaleRole={singleCardBeatSpotlightLeft ? 'focus' : 'normal'}
          className="col-span-5 flex min-h-0 flex-col justify-between overflow-y-auto p-6"
        >
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-[19px] font-bold" style={{ backgroundColor: 'var(--stage-amber-soft)', color: 'var(--stage-amber)' }}>
              {role === 'teacher'
                ? cardReleased
                  ? `实时作答进行中 · 本题已交 ${cardSubmittedCount} 人`
                  : '按 R 键向全班发题'
                : cardReleased
                  ? '课堂实时互动'
                  : '等待教师发布作答'}
            </div>

            <h2 className="text-[25px] leading-snug font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
              <StageRichText text={activeCard?.prompt ?? step.interactionSpec.studentTask ?? step.title} />
            </h2>

            {scenarioText && (
              <p className="text-[19px] leading-relaxed" style={{ color: 'var(--stage-ink-muted)' }}>
                <StageRichText text={scenarioText} />
              </p>
            )}

            {beatGuides.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {beatGuides.map((guide, idx) => {
                  const active = !isMultiBeat || idx === Math.min(activeBeatIndex, beatGuides.length - 1);
                  return (
                    <BeatTextReveal
                      key={guide.id}
                      id={guide.id}
                      visible
                      active={active}
                      dimmed={isMultiBeat && !active}
                      className="rounded-xl px-4 py-2.5"
                    >
                      <div className="text-[16px] font-bold" style={{ color: active ? 'var(--stage-accent)' : 'var(--stage-ink-strong)' }}>
                        {guide.title ?? `第 ${idx + 1} 拍引导`}
                      </div>
                      <div className="mt-0.5 text-[17.5px] leading-snug font-medium" style={{ color: 'var(--stage-ink-muted)' }}>
                        <StageRichText text={guide.text} />
                      </div>
                    </BeatTextReveal>
                  );
                })}
              </div>
            ) : (
              isMultiBeat && cards.length <= 1 && beatState?.beat?.cue && (
                <m.div
                  key={beatState.beat.id ?? `beat-${activeBeatIndex}`}
                  data-testid="live-poll-beat-guide"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: STAGE_EASE_OUT }}
                  className="rounded-xl border px-4 py-3"
                  style={{
                    backgroundColor: 'var(--stage-accent-soft)',
                    borderColor: 'var(--stage-accent-border)',
                  }}
                >
                  <div className="text-[16px] font-bold" style={{ color: 'var(--stage-accent)' }}>
                    {beatState.beat.label ?? '本拍思路提示'}
                  </div>
                  <div className="mt-1 text-[18px] leading-snug font-medium" style={{ color: 'var(--stage-ink-strong)' }}>
                    <StageRichText text={beatState.beat.cue} />
                  </div>
                </m.div>
              )
            )}
          </div>

          {showReference && resolvedReferenceAnswer && (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border px-5 py-4"
              style={{
                backgroundColor: 'var(--stage-stable-soft)',
                borderColor: 'var(--stage-stable-border)',
              }}
            >
              <div className="text-[18px] font-bold uppercase" style={{ color: 'var(--stage-stable)' }}>
                参考答案已揭晓
              </div>
              <div className="mt-1 text-[21px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                选项 {resolvedReferenceAnswer}
              </div>
              {resolvedExplanation && (
                <div className="mt-1.5 text-[17px] leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
                  <StageRichText text={resolvedExplanation} />
                </div>
              )}
            </m.div>
          )}
        </MagicMoveRegion>

        <div
          className={`col-span-7 flex flex-col justify-center gap-3 transition-opacity duration-300 ${
            !singleCardBeatSpotlightRight && !cardReleased && !cardRevealed && !selectedValue
              ? 'opacity-80'
              : 'opacity-100'
          }`}
        >
          {(role === 'teacher' || showReference) && activeSuppressed && (
            <div
              data-testid="live-poll-small-sample-notice"
              className="rounded-xl border border-dashed px-4 py-2 text-[17px] font-semibold"
              style={{ borderColor: 'var(--stage-amber-border)', color: 'var(--stage-amber)', backgroundColor: 'var(--stage-amber-soft)' }}
            >
              本题样本不足 5 人，暂不展示班级选项分布
            </div>
          )}

          {(activeCard?.options ?? []).map((opt, idx) => {
            const isSelected = selectedValue === opt.value;
            const isRef = showReference && resolvedReferenceAnswer === opt.value;
            const isDimmedDistractor = showReference && Boolean(resolvedReferenceAnswer) && !isRef;
            const bucket = activeSuppressed ? undefined : bucketsByValue.get(opt.value);
            const pct = bucket?.percentage ?? 0;

            return (
              <m.button
                key={opt.value}
                type="button"
                disabled={!canInteractiveClick}
                onClick={() => activeCard && activityState?.onSelectOption?.(activeCard.id, opt.value)}
                animate={{ opacity: isDimmedDistractor ? 0.42 : 1, scale: 1 }}
                transition={STAGE_SPRING}
                whileTap={canInteractiveClick ? { scale: 0.99 } : undefined}
                className="relative overflow-hidden rounded-2xl border px-6 py-3.5 text-left transition-all disabled:cursor-default"
                style={{
                  backgroundColor: isRef
                    ? 'var(--stage-stable-soft)'
                    : isSelected
                      ? 'var(--stage-accent-soft)'
                      : 'var(--stage-surface)',
                  borderColor: isRef
                    ? 'var(--stage-stable)'
                    : isSelected
                      ? 'var(--stage-accent)'
                      : 'var(--stage-border)',
                  borderWidth: isSelected || isRef ? '2.5px' : '1px',
                }}
              >
                {(role === 'teacher' || showReference) && !activeSuppressed && bucket && (
                  <m.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, pct)}%` }}
                    transition={STAGE_SPRING}
                    className="pointer-events-none absolute inset-y-0 left-0 opacity-20"
                    style={{ backgroundColor: isRef ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                  />
                )}

                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-[20px] font-bold"
                      style={{
                        backgroundColor: isRef
                          ? 'var(--stage-stable)'
                          : isSelected
                            ? 'var(--stage-accent)'
                            : 'var(--stage-surface-elevated)',
                        color: isRef || isSelected ? '#fff' : 'var(--stage-ink-strong)',
                      }}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-[21px] leading-snug font-semibold" style={{ color: 'var(--stage-ink-strong)' }}>
                      <StageRichText text={opt.label} />
                    </span>
                  </div>

                  {(role === 'teacher' || showReference) && !activeSuppressed && bucket && (
                    <span className="shrink-0 font-mono text-[19px] font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
                      {bucket.count} 人 ({pct}%)
                    </span>
                  )}
                </div>
              </m.button>
            );
          })}

          {canInteractiveClick && activeCard && (activityState?.onSubmitCard || activityState?.onSubmitActivity) && (
            <div className="mt-1 flex flex-col gap-2">
              {activityState?.submitError && (
                <div className="rounded-xl px-4 py-2 text-[17px] font-semibold" style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}>
                  {activityState.submitError}
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[18px] font-medium" style={{ color: 'var(--stage-ink-muted)' }}>
                  {cardSubmitted
                    ? role === 'guest'
                      ? '已记录演示作答'
                      : '已保存你的提交 · 等待教师揭晓参考解析'
                    : '选择上方选项后点击提交'}
                </span>
                <button
                  type="button"
                  disabled={!selectedValue || Boolean(activityState?.submitting)}
                  onClick={() => {
                    if (activityState?.onSubmitCard) {
                      void activityState.onSubmitCard(activeCard.id, selectedValue);
                    } else {
                      void activityState?.onSubmitActivity?.();
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-[19px] font-bold text-white transition-opacity disabled:opacity-40"
                  style={{ backgroundColor: cardSubmitted ? 'var(--stage-stable)' : 'var(--stage-accent)' }}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {activityState?.submitting ? '保存中…' : cardSubmitted ? '更新提交' : '提交本题'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 9. summary-infograph-hub: Native theme-aware vector infographic + beat-spotlighted takeaways + next-lesson preview.
 * Beat 0: Spotlight left native infograph; Beat 1: Spotlight right takeaways; Beat 2: Spotlight next-lesson banner.
 */
function SummaryInfographHubLayout({
  lessonId,
  step,
  beatState,
  mediaBaseUrl,
}: {
  lessonId: string;
  step: InteractiveRuntimeStepManifest;
  beatState: ResolvedBeatVisualState;
  mediaBaseUrl: string;
}) {
  const infoMod = step.modules.find((mod) =>
    Boolean(
      mod.payload?.diagramId
      || mod.payload?.diagramRef
      || mod.payload?.diagramSpec
      || mod.payload?.infographSrc
      || mod.payload?.imageSrc,
    ),
  );
  const summaryMod = step.modules.find((mod) => mod !== infoMod) ?? step.modules[0];
  const diagramRef = infoMod && typeof infoMod.payload?.diagramRef === 'string'
    ? infoMod.payload.diagramRef
    : null;
  const diagramSpec = infoMod && isNativeDiagramSpec(infoMod.payload.diagramSpec)
    ? infoMod.payload.diagramSpec
    : null;
  const rawAsset = asString(infoMod?.payload?.infographSrc ?? infoMod?.payload?.imageSrc ?? step.mediaBridge?.fallbackComicSrc);
  const nativeDiagramId =
    (infoMod && typeof infoMod.payload?.diagramId === 'string'
      ? resolveNativeDiagramId(infoMod.payload.diagramId, lessonId, step.id)
      : null)
    ?? resolveNativeDiagramId(rawAsset, lessonId, step.id);
  const infoUrl = resolveAssetUrl(mediaBaseUrl, rawAsset);
  const takeaways = extractBullets(summaryMod);
  const nextLessonHint = asString(summaryMod?.payload?.nextLessonHint ?? summaryMod?.payload?.next_lesson_hint);

  const isMultiBeat = beatState.totalBeats > 1;
  const focusInfograph = !isMultiBeat || beatState.beatIndex === 0;
  const focusTakeaways = !isMultiBeat || beatState.beatIndex === 1;
  const hasNextBanner = Boolean(nextLessonHint);
  const focusNextBanner = !isMultiBeat || beatState.beatIndex >= Math.min(2, Math.max(0, beatState.totalBeats - 1));

  return (
    <div className="grid h-full grid-cols-12 gap-6 p-7">
      <MagicMoveRegion
        regionId="summary-infograph"
        highlighted={focusInfograph}
        dimmed={isMultiBeat && !focusInfograph}
        scaleRole={focusInfograph ? 'focus' : 'normal'}
        className="col-span-7 flex min-h-0 flex-col overflow-hidden p-4"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[20px] font-bold" style={{ color: 'var(--stage-accent)' }}>
            全课原生矢量知识总览
          </span>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl" style={{ backgroundColor: 'var(--stage-bg)' }}>
          {diagramRef || diagramSpec || nativeDiagramId ? (
            <NativeStageDiagram diagramId={nativeDiagramId} diagramRef={diagramRef} spec={diagramSpec} beatIndex={beatState.beatIndex} />
          ) : infoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={infoUrl} alt={step.title} className="max-h-full max-w-full object-contain" />
          ) : (
            <div className="text-[21px]" style={{ color: 'var(--stage-ink-muted)' }}>本课知识图谱与总结卡片</div>
          )}
        </div>
      </MagicMoveRegion>

      <div className="col-span-5 flex min-h-0 min-w-0 flex-col justify-between gap-2.5">
        <div className="flex min-h-0 flex-1 flex-col gap-2 px-1 py-0.5">
          <div className="text-[18px] font-bold tracking-wider uppercase" style={{ color: 'var(--stage-stable)' }}>
            本讲核心带走清单
          </div>
          {takeaways.slice(0, 4).map((item, idx) => (
            <BeatTextReveal
              key={item.id}
              id={item.id}
              visible
              active={focusTakeaways}
              dimmed={isMultiBeat && !focusTakeaways}
              delay={idx * 0.05}
              className="flex items-start gap-2.5 rounded-xl px-3.5 py-2"
            >
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--stage-stable)' }} />
              <div className="min-w-0">
                {item.title && <div className="text-[18px] font-bold leading-snug" style={{ color: 'var(--stage-ink-strong)' }}>{item.title}</div>}
                <div className="mt-0.5 text-[16px] leading-snug" style={{ color: 'var(--stage-ink-muted)' }}>
                  <StageRichText text={item.text} />
                </div>
              </div>
            </BeatTextReveal>
          ))}
        </div>

        {hasNextBanner && (
          <m.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{
              opacity: !isMultiBeat || focusNextBanner ? 1 : 0.36,
              y: 0,
              scale: 1,
            }}
            transition={STAGE_SPRING}
            className="mx-1 shrink-0 rounded-2xl border-2 px-4 py-2.5"
            style={{
              backgroundColor: 'var(--stage-accent-soft)',
              borderColor: 'var(--stage-accent)',
              boxShadow: focusNextBanner && isMultiBeat ? 'var(--stage-shadow-focus)' : 'none',
            }}
          >
            <div className="text-[16px] font-bold uppercase" style={{ color: 'var(--stage-accent)' }}>
              下讲预告
            </div>
            <div className="mt-0.5 text-[16.5px] leading-snug font-semibold" style={{ color: 'var(--stage-ink-strong)' }}>
              {nextLessonHint}
            </div>
          </m.div>
        )}
      </div>
    </div>
  );
}

/**
 * Main 16:9 Stage Layout Dispatcher.
 * Explicitly fails closed if a v2 step specifies an unregistered layout id.
 */
export function ClassroomStageRenderer({
  manifest,
  step,
  stepIndex,
  totalSteps,
  beatIndex,
  role,
  mediaBaseUrl,
  isActivityReleased,
  isAnswerRevealed,
  telemetry,
  activityState,
  activeCardId,
  onActiveCardChange,
  onOpenHandout,
  onLiveLabStateChange,
  thumbnail = false,
}: ClassroomStageRendererProps) {
  const beatState = resolveBeatVisualState(step, beatIndex);
  const layoutId = step.stageLayout;

  let body: ReactNode;
  if (!isRegisteredClassroomStageLayout(layoutId)) {
    body = (
      <div
        data-testid="unregistered-stage-layout-error"
        className="flex h-full flex-col items-center justify-center gap-4 p-12 text-center"
      >
        <div
          className="flex h-16 w-16 items-center justify-center rounded-2xl"
          style={{ backgroundColor: 'var(--stage-unstable-soft)', color: 'var(--stage-unstable)' }}
        >
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold" style={{ color: 'var(--stage-ink-strong)' }}>
          当前幕声明了未注册的舞台版式，已安全阻断渲染
        </h2>
        <p className="max-w-xl text-[18px]" style={{ color: 'var(--stage-ink-muted)' }}>
          为防止投影版面错乱，系统仅允许使用已注册的 9 套 16:9 教学舞台版式。请核对课程契约后重新导出运行态清单。
        </p>
      </div>
    );
  } else {
    const registeredLayout: ClassroomStageLayoutId = layoutId;
    switch (registeredLayout) {
      case 'hero-media-bridge':
        body = (
          <HeroMediaBridgeLayout
            lessonId={manifest.lessonId}
            step={step}
            beatState={beatState}
            mediaBaseUrl={mediaBaseUrl}
            thumbnail={thumbnail}
          />
        );
        break;
      case 'split-visual-explain':
        body = (
          <SplitVisualExplainLayout
            lessonId={manifest.lessonId}
            step={step}
            beatState={beatState}
            mediaBaseUrl={mediaBaseUrl}
            role={role}
            isActivityReleased={isActivityReleased}
            isAnswerRevealed={isAnswerRevealed}
            telemetry={telemetry}
            activityState={activityState}
            onLiveLabStateChange={onLiveLabStateChange}
          />
        );
        break;
      case 'formula-assembly-theater':
        body = <FormulaAssemblyTheaterLayout step={step} beatState={beatState} />;
        break;
      case 'compute-lab-stage':
        body = (
          <ComputeLabStageLayout
            step={step}
            beatState={beatState}
            role={role}
            isActivityReleased={isActivityReleased}
            isAnswerRevealed={isAnswerRevealed}
            telemetry={telemetry}
            activityState={activityState}
            onLiveLabStateChange={onLiveLabStateChange}
          />
        );
        break;
      case 'code-walkthrough-stage':
        body = (
          <CodeWalkthroughStageLayout
            step={step}
            beatState={beatState}
            role={role}
            onLiveLabStateChange={onLiveLabStateChange}
          />
        );
        break;
      case 'diagram-topology-stage':
        body = <DiagramTopologyStageLayout lessonId={manifest.lessonId} step={step} beatState={beatState} />;
        break;
      case 'dual-compare-stage':
        body = <DualCompareStageLayout lessonId={manifest.lessonId} step={step} beatState={beatState} mediaBaseUrl={mediaBaseUrl} />;
        break;
      case 'live-poll-arena':
        body = (
          <LivePollArenaLayout
            step={step}
            beatState={beatState}
            role={role}
            isActivityReleased={isActivityReleased}
            isAnswerRevealed={isAnswerRevealed}
            telemetry={telemetry}
            activityState={activityState}
            activeCardId={activeCardId}
            onActiveCardChange={onActiveCardChange}
          />
        );
        break;
      case 'summary-infograph-hub':
        body = (
          <SummaryInfographHubLayout
            lessonId={manifest.lessonId}
            step={step}
            beatState={beatState}
            mediaBaseUrl={mediaBaseUrl}
          />
        );
        break;
    }
  }

  return (
    <div
      data-stage-layout={layoutId ?? 'unregistered'}
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <StageHeaderBar
        step={step}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        beatState={beatState}
        onOpenHandout={onOpenHandout}
        thumbnail={thumbnail}
      />
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <m.div
            key={step.id}
            data-stage-step={step.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.28, ease: STAGE_EASE_OUT }}
            className="h-full w-full overflow-hidden"
          >
            {body}
          </m.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
