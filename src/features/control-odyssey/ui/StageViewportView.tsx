'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  getSectorForLevel,
  type ControlOdysseyLevel,
} from '@/features/control-odyssey/domain/public-api';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GameCanvas, type GameCanvasAudioCallbacks } from './GameCanvas';
import { resolveSubmersibleEvolution } from './odyssey-art-manifest';
import { TelemetryScope } from './TelemetryScope';

interface StageViewportViewProps {
  level: ControlOdysseyLevel;
  isArenaAssigned: boolean;
  readCommand: () => -1 | 0 | 1;
  onTouchCommand: (command: -1 | 0 | 1) => void;
  audioCallbacks: GameCanvasAudioCallbacks;
  isMuted: boolean;
  onToggleMute: () => void;
  onStartOrResume: () => void;
  onTogglePause: () => void;
  onInstantRestart: () => void;
  onToggleLiveTuning: () => void;
  onBack: () => void;
  onOpenGlobalAI?: () => void;
}

const TIER_LABEL: Record<string, string> = {
  bronze: '青铜',
  silver: '白银',
  gold: '黄金',
};

export const StageViewportView: React.FC<StageViewportViewProps> = ({
  level,
  isArenaAssigned,
  readCommand,
  onTouchCommand,
  audioCallbacks,
  isMuted,
  onToggleMute,
  onStartOrResume,
  onTogglePause,
  onInstantRestart,
  onToggleLiveTuning,
  onBack,
  onOpenGlobalAI,
}) => {
  const {
    gameState,
    distance,
    maxDistance,
    autoOffset,
    controlMode,
    controllerId,
    currentTier,
    shipU,
    actuatorSaturated,
    metrics,
    hardwareLevels,
  } = useGameStore(
    useShallow((state) => ({
      gameState: state.gameState,
      distance: state.distance,
      maxDistance: state.maxDistance,
      autoOffset: state.autoOffset,
      controlMode: state.controlMode,
      controllerId: state.controllerId,
      currentTier: state.currentTier,
      shipU: state.shipU,
      actuatorSaturated: state.actuatorSaturated,
      metrics: state.metrics,
      hardwareLevels: state.hardwareLevels,
    })),
  );

  const sector = getSectorForLevel(level.id);
  const evolution = resolveSubmersibleEvolution(
    isArenaAssigned ? ARENA_STANDARD_HARDWARE_LEVELS : hardwareLevels,
  );
  const progressPct = Math.min(100, Math.round((distance / Math.max(1, maxDistance)) * 100));

  return (
    <div className="flex h-full min-h-[calc(100dvh-7.5rem)] w-full flex-col overflow-hidden bg-background text-foreground">
      {/* L7 Top Submarine Bridge Cockpit HUD Bar */}
      <header className="relative flex flex-none flex-wrap items-center justify-between gap-2 border-b border-border bg-card/95 px-3 py-2 backdrop-blur-md sm:px-4">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] opacity-65"
          style={{
            background: `linear-gradient(90deg, ${sector.palette.accent} 0%, ${sector.palette.glow} ${progressPct}%, transparent ${progressPct}%)`,
          }}
        />
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="返回上一级"
            className="h-8 w-8 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-foreground">{level.name}</span>
              <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                {TIER_LABEL[currentTier] ?? currentTier}
              </span>
              <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                {sector.name}
              </span>
              <span className="hidden rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 lg:inline">
                {evolution.code} · {evolution.shortName}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>{controlMode === 'AUTO' ? `自动 · ${controllerId}` : '手动舵控'}</span>
              {controlMode === 'AUTO' && (
                <span className="font-mono text-primary">偏置 ΔR {autoOffset.toFixed(0)}</span>
              )}
              {actuatorSaturated && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-500">
                  <AlertTriangle className="h-3 w-3" />
                  推力饱和空化
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Telemetry Readouts & Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-3 rounded-lg border border-border bg-background/70 px-2.5 py-1 font-mono text-xs md:flex">
            <span>
              推力 <strong className={cn(actuatorSaturated ? 'text-amber-500' : 'text-cyan-600 dark:text-cyan-300')}>{shipU.toFixed(2)}</strong>
            </span>
            <span>
              超调 <strong>{metrics.maxOvershoot.toFixed(1)}%</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-border bg-background/70 px-2.5 py-1">
            <span className="text-[11px] text-muted-foreground">航程</span>
            <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {Math.round(distance)} / {maxDistance}m
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">({progressPct}%)</span>
          </div>

          <div className="flex items-center gap-1.5">
            {gameState === 'RUNNING' || gameState === 'PAUSED' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onTogglePause}
                className="h-8 gap-1 px-2.5 text-xs"
                title="暂停或继续 (P / Esc)"
              >
                {gameState === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{gameState === 'PAUSED' ? '继续' : '暂停'}</span>
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onInstantRestart}
              className="h-8 gap-1 px-2.5 text-xs"
              title="原地立即重开 (R)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重飞</span>
            </Button>

            {!isArenaAssigned && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onToggleLiveTuning}
                className="h-8 gap-1 px-2.5 text-xs"
                title="打开实时调参抽屉 (T)"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">实时调参</span>
              </Button>
            )}

            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onToggleMute}
              aria-label={isMuted ? '取消静音' : '静音'}
              className="h-8 w-8"
            >
              {isMuted ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4" />}
            </Button>

            {onOpenGlobalAI && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenGlobalAI}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden md:inline">问控灵</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main 2:1 Submarine Stage */}
      <div className="relative flex-1 overflow-hidden bg-slate-950">
        <GameCanvas
          lockSetpointInput={isArenaAssigned}
          isArenaAssigned={isArenaAssigned}
          readCommand={readCommand}
          onTouchCommand={onTouchCommand}
          audioCallbacks={audioCallbacks}
          onStartFromIdle={onStartOrResume}
        />
      </div>

      {/* Bottom Live Telemetry Oscilloscope */}
      <div className="h-[112px] flex-none bg-card">
        <TelemetryScope height={112} />
      </div>
    </div>
  );
};
