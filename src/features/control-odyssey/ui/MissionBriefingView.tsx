'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Gamepad2,
  Layers,
  Lock,
  Play,
  Settings2,
  ShieldAlert,
  ShoppingBag,
  Sliders,
  Sparkles,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  getFirstClearBonus,
  getHardwareSpecs,
  getSectorForLevel,
  getTierConfig,
  type ControlOdysseyLevel,
} from '@/features/control-odyssey/domain/public-api';
import type { LevelTier } from '@/lib/control-engine/odyssey-types';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AuvAvatar } from './AuvAvatar';
import { ControlBlockDiagram } from './ControlBlockDiagram';
import {
  SECTOR_ART_BUNDLES,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import { TuningPanel } from './TuningPanel';
import type { AiRecommendedParams } from './types';

interface MissionBriefingViewProps {
  level: ControlOdysseyLevel;
  tierProgress: Record<string, LevelTier>;
  clearedTiers?: Partial<Record<LevelTier, number>>;
  isArenaAssigned: boolean;
  onBackToSeaChart: () => void;
  onStartMission: () => void;
  onOpenShop?: () => void;
  onOpenGlobalAI?: () => void;
  aiLoading: boolean;
  aiError: string | null;
  aiContent: string | null;
  aiUpdatedAt: string | null;
  aiRecommendedParams: AiRecommendedParams | null;
  onRequestAiAdvice: () => void;
  onApplyRecommendedParams: (params: AiRecommendedParams) => void;
  aiAssistCost: number;
}

const TIER_OPTIONS: {
  id: LevelTier;
  label: string;
  subtitle: string;
  badgeClass: string;
}[] = [
  { id: 'bronze', label: '青铜', subtitle: '单一阶跃 · 零噪声', badgeClass: 'border-amber-500/60 bg-amber-500/12 text-amber-800 dark:text-amber-300' },
  { id: 'silver', label: '白银', subtitle: '多阶跃 · 水声噪声', badgeClass: 'border-slate-400/70 bg-slate-500/12 text-slate-800 dark:text-slate-200' },
  { id: 'gold', label: '黄金', subtitle: '多阶跃 + 暗流强扰', badgeClass: 'border-yellow-500/70 bg-yellow-500/12 text-yellow-800 dark:text-yellow-300' },
];

const TIER_ORDER: LevelTier[] = ['bronze', 'silver', 'gold'];

const markdownComponents: Components = {
  h2: ({ children }) => <h3 className="mt-3 mb-1.5 text-sm font-semibold text-foreground">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-2.5 mb-1 text-xs font-semibold text-foreground">{children}</h4>,
  p: ({ children }) => <p className="mb-2 text-xs leading-relaxed text-muted-foreground last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="ml-4 list-disc space-y-1 text-xs text-muted-foreground">{children}</ul>,
  ol: ({ children }) => <ol className="ml-4 list-decimal space-y-1 text-xs text-muted-foreground">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-primary">{children}</code>
  ),
};

export const MissionBriefingView: React.FC<MissionBriefingViewProps> = ({
  level,
  tierProgress,
  clearedTiers,
  isArenaAssigned,
  onBackToSeaChart,
  onStartMission,
  onOpenShop,
  onOpenGlobalAI,
  aiLoading,
  aiError,
  aiContent,
  aiUpdatedAt,
  aiRecommendedParams,
  onRequestAiAdvice,
  onApplyRecommendedParams,
  aiAssistCost,
}) => {
  const currentTier = useGameStore((s) => s.currentTier);
  const setCurrentTier = useGameStore((s) => s.setCurrentTier);
  const controlMode = useGameStore((s) => s.controlMode);
  const setControlMode = useGameStore((s) => s.setControlMode);
  const controllerId = useGameStore((s) => s.controllerId);
  const compensator = useGameStore((s) => s.compensator);
  const enableFeedforward = useGameStore((s) => s.enableFeedforward);
  const enableSpeedFeedback = useGameStore((s) => s.enableSpeedFeedback);
  const enableSmithPredictor = useGameStore((s) => s.enableSmithPredictor);
  const twoDof = useGameStore((s) => s.twoDof);
  const hardwareLevels = useGameStore((s) => s.hardwareLevels);
  const difficultyScale = useGameStore((s) => s.difficultyScale);
  const setDifficultyScale = useGameStore((s) => s.setDifficultyScale);
  const controlCredits = useGameStore((s) => s.controlCredits);

  const sector = getSectorForLevel(level.id);
  const sectorArt = SECTOR_ART_BUNDLES[sector.id];
  const highestTier = tierProgress[level.id] ?? 'bronze';
  const effectiveTier = isArenaAssigned
    ? currentTier
    : TIER_ORDER.indexOf(currentTier) <= TIER_ORDER.indexOf(highestTier)
      ? currentTier
      : highestTier;
  const tierConfig = getTierConfig(level.id, effectiveTier);
  const effectiveHw = isArenaAssigned ? ARENA_STANDARD_HARDWARE_LEVELS : hardwareLevels;
  const hwSpecs = getHardwareSpecs(effectiveHw, tierConfig.restriction, effectiveTier);
  const evolution = resolveSubmersibleEvolution(hwSpecs.effectiveLevels);

  const scoreMultiplier = Math.max(0.7, Math.min(1.4, 1 / difficultyScale));
  const hasDelay = Boolean(level.model.delay && level.model.delay > 0);
  const hasDisturbance = tierConfig.disturbance.type === 'output-step';
  const disturbanceLabel = hasDisturbance ? '输出阶跃暗流' : '平静水域';

  const aiSection = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-foreground">AI 整定顾问</div>
          <p className="text-xs text-muted-foreground">
            结合当前海域模型、硬件规格与历史高分配置生成可一键回填的参数建议（可用积分：{controlCredits.toLocaleString()}）
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={aiLoading || controlCredits < aiAssistCost}
          onClick={onRequestAiAdvice}
          className="gap-1.5"
        >
          <Bot className="h-4 w-4" />
          {aiLoading ? '正在分析工况…' : `AI 建议 (${aiAssistCost} 积分)`}
        </Button>
      </div>
      {controlCredits < aiAssistCost && (
        <p className="text-xs text-amber-600 dark:text-amber-300">
          积分不足（需 {aiAssistCost} 积分），请先通过普通潜航闯关积累积分。
        </p>
      )}
      {aiError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
          {aiError}
        </div>
      )}
      {aiContent && (
        <div className="space-y-3 rounded-lg border border-border bg-card/70 p-3">
          {aiUpdatedAt && (
            <div className="text-[11px] text-muted-foreground">
              建议生成于 {new Date(aiUpdatedAt).toLocaleString('zh-CN')}
            </div>
          )}
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {aiContent}
          </ReactMarkdown>
          {aiRecommendedParams && (
            <div className="flex items-center justify-end border-t border-border pt-2.5">
              <Button
                type="button"
                size="sm"
                onClick={() => onApplyRecommendedParams(aiRecommendedParams)}
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键填入推荐参数
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="flex min-h-full w-full flex-1 flex-col bg-platform-canvas text-foreground"
      data-odyssey-view="tactical-loadout-deck"
    >
      {/* Top Edge-to-Edge Tactical Mission Command Bar (Launch Button Always One Click Away) */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {!isArenaAssigned && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBackToSeaChart}
              className="h-9 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回海图
            </Button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: sector.palette.accent }}
              />
              <span className="text-xs font-bold text-primary">{sector.name}</span>
              <span className="text-muted-foreground">·</span>
              <h1 className="truncate text-base font-black tracking-tight text-foreground sm:text-lg">
                {level.name}
              </h1>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <span>对象：<strong className="font-semibold text-foreground">{level.plantLabel}</strong></span>
              <span>航程：<strong className="font-mono font-semibold text-foreground">{tierConfig.distance}m</strong></span>
              <span>延时：<strong className="font-semibold text-foreground">{hasDelay ? '存在纯延时' : '无纯延时'}</strong></span>
              <span>扰动：<strong className="font-semibold text-foreground">{disturbanceLabel}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenShop && !isArenaAssigned && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenShop}
              className="h-10 gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-500" />
              <span>装备库</span>
              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                {controlCredits.toLocaleString()}
              </span>
            </Button>
          )}
          {onOpenGlobalAI && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenGlobalAI}
              className="h-10 gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Bot className="h-4 w-4" />
              问控灵
            </Button>
          )}
          <Button
            type="button"
            onClick={onStartMission}
            className="h-10 gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-emerald-600 px-6 text-sm font-extrabold text-[#ffffff] shadow-lg shadow-sky-600/20 hover:brightness-110 dark:from-emerald-400 dark:via-cyan-400 dark:to-sky-400 dark:text-[#020617]"
          >
            <Play className="h-4 w-4 fill-current" />
            开始潜航任务
          </Button>
        </div>
      </header>

      {/* Arena Official Banner (Edge-to-edge strip if Arena assigned) */}
      {isArenaAssigned && (
        <div className="border-b border-primary/30 bg-primary/8 px-4 py-2.5 text-xs text-foreground sm:px-6 lg:px-8">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="leading-relaxed">
              <strong className="font-bold text-primary">竞技场官方指定航段模式：</strong>
              已锁定为自动闭环（AUTO）与 1.00 通道系数，统一采用竞技场标准硬件配置（推进 Lv3 / 传感 Lv5 / 航电 Lv5，全部结构已开放）；通关成绩将直连竞技场官方评定。
            </p>
          </div>
        </div>
      )}

      {/* Full-Width Dual-Column Loadout Workspace (Zero Outer Wrapper Card) */}
      <div className="grid flex-1 grid-cols-1 gap-0 lg:grid-cols-12">
        {/* Left Column (42%): Live Submersible Hangar Bay + Difficulty/Tier + Real-Time Control Block Diagram */}
        <section className="flex flex-col gap-5 border-b border-border bg-platform-surface/50 p-4 sm:p-6 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-7">
          {/* Dual-Theme Submersible Launch Bay */}
          <div className="relative overflow-hidden rounded-2xl border border-sky-200/90 bg-sky-50 p-5 shadow-sm dark:border-cyan-500/25 dark:bg-slate-950">
            {/* Sector Panorama Backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sectorArt.background}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 dark:opacity-55"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/90 via-sky-50/78 to-cyan-100/45 dark:from-slate-950/90 dark:via-slate-950/72 dark:to-slate-950/45" />

            <div className="relative z-10 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/80 bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-sky-900 dark:border-cyan-400/35 dark:bg-slate-900/80 dark:text-cyan-200">
                  {evolution.code} · {evolution.name}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  推力 Lv{hwSpecs.effectiveLevels.actuator} · 传感 Lv{hwSpecs.effectiveLevels.sensor} · 航电 Lv{hwSpecs.effectiveLevels.avionics}
                </span>
              </div>

              <div className="flex h-[136px] items-center justify-center rounded-xl border border-sky-200/75 bg-[radial-gradient(circle_at_50%_48%,rgba(56,189,248,0.2),rgba(240,249,255,0.88))] dark:border-cyan-500/20 dark:bg-[radial-gradient(circle_at_50%_48%,rgba(14,116,144,0.34),rgba(2,6,23,0.88))]">
                <AuvAvatar
                  controlMode={controlMode}
                  controllerId={controllerId}
                  compensatorKind={compensator.kind}
                  enableFeedforward={enableFeedforward}
                  enableSpeedFeedback={enableSpeedFeedback}
                  enableSmithPredictor={enableSmithPredictor}
                  enableTwoDof={twoDof.enabled}
                  hardwareLevels={hwSpecs.effectiveLevels}
                  animate={true}
                  className="!h-[108px] !w-[216px]"
                />
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {level.description}
              </p>
            </div>
          </div>

          {/* Tier Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Layers className="h-4 w-4 text-amber-500" />
                <span>潜航难度阶梯</span>
              </div>
              <span className="text-[11px] text-muted-foreground">通关逐阶解锁高难工况</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {TIER_OPTIONS.map((option) => {
                const unlocked = isArenaAssigned || TIER_ORDER.indexOf(option.id) <= TIER_ORDER.indexOf(highestTier);
                const selected = effectiveTier === option.id;
                const cfg = getTierConfig(level.id, option.id);
                const alreadyCleared =
                  option.id === 'bronze'
                    ? highestTier === 'silver' || highestTier === 'gold' || (clearedTiers?.bronze ?? 0) > 0
                    : option.id === 'silver'
                      ? highestTier === 'gold' || (clearedTiers?.silver ?? 0) > 0
                      : (clearedTiers?.gold ?? 0) > 0;
                const firstClearBonus = getFirstClearBonus(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setCurrentTier(option.id)}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border p-3 text-left transition',
                      selected
                        ? `${option.badgeClass} ring-2 ring-primary/35 shadow-sm`
                        : 'border-border bg-card hover:border-primary/45',
                      !unlocked && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{option.label}</span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">{option.subtitle}</p>
                    </div>
                    {!isArenaAssigned && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {alreadyCleared ? (
                          <span className="inline-flex items-center rounded bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                            已领首通
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                            首通 +{firstClearBonus} 积分
                          </span>
                        )}
                      </div>
                    )}
                    {cfg.restriction && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{cfg.restriction.label}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prominent Restriction Banner */}
          {tierConfig.restriction && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <div>
                <div className="font-bold text-amber-800 dark:text-amber-200">
                  特殊工况约束：{tierConfig.restriction.label}
                </div>
                <p className="mt-0.5 text-amber-900/80 dark:text-amber-100/80">
                  {tierConfig.restriction.description}
                </p>
              </div>
            </div>
          )}

          {/* Channel Envelope Width */}
          <div className="rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                <Sliders className="h-3.5 w-3.5 text-emerald-500" />
                海沟通道宽度系数
              </span>
              <span className="font-mono font-bold text-foreground">
                {(isArenaAssigned ? 1 : difficultyScale).toFixed(2)}
                <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                  得分 x{(isArenaAssigned ? 1 : scoreMultiplier).toFixed(2)}
                </span>
              </span>
            </div>
            <input
              aria-label="海沟通道宽度系数"
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              disabled={isArenaAssigned}
              value={isArenaAssigned ? 1 : difficultyScale}
              onChange={(e) => setDifficultyScale(parseFloat(e.target.value))}
              className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {isArenaAssigned ? '官方竞技场模式已锁定标准通道宽度（1.00）。' : '通道越窄容错越小，通关得分倍率越高。'}
            </p>
          </div>

          {/* Live Synchronized Closed-Loop Control Block Diagram */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">实时闭环控制结构图</span>
              <span className="text-[11px] text-muted-foreground">与右侧控制器配置即时联动</span>
            </div>
            <ControlBlockDiagram
              controlMode={controlMode}
              controllerId={controllerId}
              compensatorKind={compensator.kind}
              enableSpeedFeedback={enableSpeedFeedback}
              enableFeedforward={enableFeedforward}
              enableSmithPredictor={enableSmithPredictor}
              enableTwoDof={twoDof.enabled}
              hasDisturbance={hasDisturbance}
              hasDelay={hasDelay}
            />
          </div>
        </section>

        {/* Right Column (58%): Control Mode + Controller Structure & Parameter Tuning + AI Advisor */}
        <section className="flex flex-col gap-5 p-4 sm:p-6 lg:col-span-7 lg:p-7">
          {/* Mode Selection */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isArenaAssigned}
              onClick={() => !isArenaAssigned && setControlMode('MANUAL')}
              className={cn(
                'flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                controlMode === 'MANUAL'
                  ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20'
                  : 'border-border bg-card hover:border-primary/45',
                isArenaAssigned && 'cursor-not-allowed opacity-45',
              )}
            >
              <div className="rounded-lg bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
                <Gamepad2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">手动舵控模式</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  用 W/S 或 ↑/↓ 手动调节推力，直观体验深海惯性与延时。
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setControlMode('AUTO')}
              className={cn(
                'flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                controlMode === 'AUTO'
                  ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                  : 'border-border bg-card hover:border-primary/45',
              )}
            >
              <div className="rounded-lg bg-primary/15 p-2 text-primary">
                <Settings2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">自动闭环模式</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  装配 PID、串联校正与复合前馈/预估回路，精准跟踪定深。
                </p>
              </div>
            </button>
          </div>

          {/* Direct Full-Width Tuning Workbench */}
          <TuningPanel
            aiSection={aiSection}
            showBlockDiagram={false}
            isArenaAssigned={isArenaAssigned}
          />
        </section>
      </div>
    </div>
  );
};
