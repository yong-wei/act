'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Gamepad2,
  Info,
  Layers,
  Lock,
  Play,
  Settings2,
  ShieldAlert,
  Sliders,
  Sparkles,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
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
import {
  SECTOR_ART_BUNDLES,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import { TuningPanel } from './TuningPanel';
import type { AiRecommendedParams } from './types';

interface MissionBriefingViewProps {
  level: ControlOdysseyLevel;
  tierProgress: Record<string, LevelTier>;
  isArenaAssigned: boolean;
  onBackToSeaChart: () => void;
  onStartMission: () => void;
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
  { id: 'bronze', label: '青铜', subtitle: '单一阶跃 · 零观测噪声', badgeClass: 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  { id: 'silver', label: '白银', subtitle: '多阶跃序列 · 水声噪声', badgeClass: 'border-slate-400/60 bg-slate-400/10 text-slate-700 dark:text-slate-200' },
  { id: 'gold', label: '黄金', subtitle: '多阶跃 + 暗流强扰动', badgeClass: 'border-yellow-500/60 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300' },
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
  isArenaAssigned,
  onBackToSeaChart,
  onStartMission,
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
  const disturbanceLabel = tierConfig.disturbance.type === 'output-step' ? '输出阶跃暗流' : '平静水域';

  const aiSection = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-foreground">AI 整定顾问</div>
          <p className="text-xs text-muted-foreground">
            结合当前海域模型、硬件规格与历史高分配置生成可一键回填的参数建议（当前积分：{controlCredits.toLocaleString()}）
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
    <div className="mx-auto w-full max-w-5xl px-4 py-6 text-foreground sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-md sm:p-7">
        {!isArenaAssigned && (
          <div className="mb-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToSeaChart}
              className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              返回海图选关
            </Button>
          </div>
        )}

        {/* Header + AUV Preview with Sector Backdrop */}
        <div className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-border/80 bg-slate-950 p-5 text-slate-100 shadow-inner sm:flex-row sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sectorArt.background}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/78 to-slate-950/55" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/70 px-3 py-0.5 text-xs font-medium text-cyan-300 backdrop-blur-sm">
              <span>{sector.name}</span>
              <span>·</span>
              <span>{level.plantLabel}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{level.name}</h2>
            <p className="mt-1 text-sm text-slate-200/85">{level.description}</p>
          </div>
          <div className="relative z-10 flex items-center gap-3 rounded-xl border border-cyan-400/25 bg-slate-950/80 px-4 py-2.5 text-slate-200 backdrop-blur-md">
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
            />
            <div className="text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <span>深海 AUV 潜航器</span>
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  {evolution.code} · {evolution.shortName}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                推力 Lv{hwSpecs.effectiveLevels.actuator} · 传感 Lv{hwSpecs.effectiveLevels.sensor} · 航电 Lv{hwSpecs.effectiveLevels.avionics}
              </div>
            </div>
          </div>
        </div>

        {/* Arena Official Banner */}
        {isArenaAssigned && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 text-xs leading-relaxed text-foreground">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <div className="font-bold text-primary">竞技场官方指定航段模式</div>
              <p className="mt-1 text-muted-foreground">
                本任务已锁定为自动闭环（AUTO）模式，难度系数锁定为 1.00，并统一采用竞技场标准硬件配置（推进执行器 Lv3、姿态传感器 Lv5、飞控航电 Lv5，全部结构已开放）；通关成绩将直连竞技场官方评定，不计入普通积分与海图进度。
              </p>
            </div>
          </div>
        )}

        {/* Plant Spec */}
        <div className="mt-5 rounded-xl border border-border bg-background/60 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
            <Info className="h-4 w-4" />
            <span>航道工况与被控对象特性</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
            <div>
              <div className="text-muted-foreground">对象动态</div>
              <div className="mt-0.5 font-semibold text-foreground">{level.plantLabel}</div>
            </div>
            <div>
              <div className="text-muted-foreground">水声传输延时</div>
              <div className="mt-0.5 font-semibold text-foreground">
                {hasDelay ? '存在纯延时环节' : '无纯延时'}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">目标航程</div>
              <div className="mt-0.5 font-mono font-semibold text-foreground">{tierConfig.distance}m</div>
            </div>
            <div>
              <div className="text-muted-foreground">海流扰动</div>
              <div className="mt-0.5 font-semibold text-foreground">{disturbanceLabel}</div>
            </div>
          </div>
        </div>

        {/* Tier & Difficulty */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-2.5 lg:col-span-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Layers className="h-4 w-4 text-amber-500" />
              <span>选择潜航难度阶梯</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {TIER_OPTIONS.map((option) => {
                const unlocked = isArenaAssigned || TIER_ORDER.indexOf(option.id) <= TIER_ORDER.indexOf(highestTier);
                const selected = effectiveTier === option.id;
                const cfg = getTierConfig(level.id, option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setCurrentTier(option.id)}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border p-3 text-left transition',
                      selected
                        ? `${option.badgeClass} ring-2 ring-primary/30`
                        : 'border-border bg-background/60 hover:border-primary/40',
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
                    {cfg.restriction && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        <span>{cfg.restriction.label}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Sliders className="h-4 w-4 text-emerald-500" />
              <span>海沟通道宽度</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>包络宽度系数</span>
              <span className="font-mono font-semibold text-foreground">
                {(isArenaAssigned ? 1 : difficultyScale).toFixed(2)}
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
            <p className="mt-2 text-[11px] text-muted-foreground">
              当前得分倍率：
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                x{(isArenaAssigned ? 1 : scoreMultiplier).toFixed(2)}
              </span>
              {isArenaAssigned ? '（官方模式已锁定）' : '（通道越窄倍率越高）'}
            </p>
          </div>
        </div>

        {/* Prominent Silver/Gold Restriction Notice */}
        {tierConfig.restriction && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3.5 text-xs">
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

        {/* Mode Selection */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={isArenaAssigned}
            onClick={() => !isArenaAssigned && setControlMode('MANUAL')}
            className={cn(
              'rounded-xl border p-4 text-left transition',
              controlMode === 'MANUAL'
                ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20'
                : 'border-border bg-background/60 hover:border-primary/40',
              isArenaAssigned && 'cursor-not-allowed opacity-45',
            )}
          >
            <div className="flex items-center gap-2 font-bold text-foreground">
              <Gamepad2 className="h-4 w-4 text-amber-500" />
              <span>手动舵控模式</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              通过 W/S 或 ↑/↓ 手动改变推进舵量，直观感受深海对象的惯性与延时。
            </p>
          </button>

          <button
            type="button"
            onClick={() => setControlMode('AUTO')}
            className={cn(
              'rounded-xl border p-4 text-left transition',
              controlMode === 'AUTO'
                ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                : 'border-border bg-background/60 hover:border-primary/40',
            )}
          >
            <div className="flex items-center gap-2 font-bold text-foreground">
              <Settings2 className="h-4 w-4 text-primary" />
              <span>自动闭环模式</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              启用 PID 主控、串联校正网络及辅助复合回路，实现高精度定深跟踪与抗扰。
            </p>
          </button>
        </div>

        {/* Tuning Panel & Block Diagram */}
        <div className="mt-5">
          <TuningPanel
            aiSection={aiSection}
            showBlockDiagram={true}
            isArenaAssigned={isArenaAssigned}
          />
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {onOpenGlobalAI && (
            <Button
              type="button"
              variant="outline"
              onClick={onOpenGlobalAI}
              className="h-12 gap-2 px-5"
            >
              <Bot className="h-4 w-4" />
              问控灵调参思路
            </Button>
          )}
          <Button
            type="button"
            onClick={onStartMission}
            className="h-12 gap-2 rounded-xl bg-primary px-8 text-base font-bold text-primary-foreground shadow-lg hover:bg-primary/90"
          >
            <Play className="h-5 w-5" />
            开始潜航任务
          </Button>
        </div>
      </div>
    </div>
  );
};
