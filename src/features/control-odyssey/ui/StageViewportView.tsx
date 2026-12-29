'use client';

import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bot,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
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

type ScopeMode = 'compact' | 'expanded' | 'collapsed';

interface StageViewportViewProps {
  level: ControlOdysseyLevel;
  isArenaAssigned: boolean;
  readCommand: () => -1 | 0 | 1;
  onTouchCommand: (command: -1 | 0 | 1) => void;
  audioCallbacks: GameCanvasAudioCallbacks;
  isMuted: boolean;
  onToggleMute: () => void;
  isFullscreen?: boolean;
  fullscreenSupported?: boolean;
  onToggleFullscreen?: () => void;
  scopeCycleNonce?: number;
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

const SCOPE_ORDER: readonly ScopeMode[] = ['compact', 'expanded', 'collapsed'];

export const StageViewportView: React.FC<StageViewportViewProps> = ({
  level,
  isArenaAssigned,
  readCommand,
  onTouchCommand,
  audioCallbacks,
  isMuted,
  onToggleMute,
  isFullscreen = false,
  fullscreenSupported = false,
  onToggleFullscreen,
  scopeCycleNonce = 0,
  onStartOrResume,
  onTogglePause,
  onInstantRestart,
  onToggleLiveTuning,
  onBack,
  onOpenGlobalAI,
}) => {
  const [scopeMode, setScopeMode] = useState<ScopeMode>('compact');

  useEffect(() => {
    if (scopeCycleNonce <= 0) return;
    setScopeMode((prev) => {
      const idx = SCOPE_ORDER.indexOf(prev);
      return SCOPE_ORDER[(idx + 1) % SCOPE_ORDER.length];
    });
  }, [scopeCycleNonce]);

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

  const cycleScope = () => {
    setScopeMode((prev) => {
      const idx = SCOPE_ORDER.indexOf(prev);
      return SCOPE_ORDER[(idx + 1) % SCOPE_ORDER.length];
    });
  };

  return (
    <div className="relative h-full w-full flex-1 overflow-hidden bg-[#020617] text-[#f1f5f9]">
      {/* 100% Edge-to-Edge Fullscreen Ocean Stage Canvas */}
      <div className="absolute inset-0">
        <GameCanvas
          lockSetpointInput={isArenaAssigned}
          isArenaAssigned={isArenaAssigned}
          readCommand={readCommand}
          onTouchCommand={onTouchCommand}
          audioCallbacks={audioCallbacks}
          onStartFromIdle={onStartOrResume}
        />
      </div>

      {/* Floating Translucent Top Game HUD Capsules (Explicit Hex Ink Immune to .light Global Overrides) */}
      <header className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2 sm:inset-x-4">
        {/* Left: Back + Mission & Submersible Status Pill */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl border border-[#ffffff26] bg-[#020617cc] px-2.5 py-1.5 text-[#f8fafc] shadow-lg backdrop-blur-md">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="退出全屏并返回上一级"
            title="返回海图 / 整备室"
            className="h-8 w-8 shrink-0 rounded-xl text-[#e2e8f0] hover:bg-[#ffffff1a] hover:text-[#ffffff]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="min-w-0 pr-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-extrabold text-[#ffffff] sm:text-sm">
                {level.name}
              </span>
              <span className="rounded-md bg-[#06b6d433] px-1.5 py-0.5 text-[10px] font-bold text-[#a5f3fc]">
                {TIER_LABEL[currentTier] ?? currentTier}
              </span>
              <span className="hidden rounded-md border border-[#34d39959] bg-[#10b98126] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#a7f3d0] xl:inline">
                {evolution.code} · {evolution.shortName}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#cbd5e1]">
              <span>{controlMode === 'AUTO' ? `自动 · ${controllerId}` : '手动舵控'}</span>
              {controlMode === 'AUTO' && (
                <span className="font-mono text-[#67e8f9]">ΔR {autoOffset.toFixed(0)}</span>
              )}
              {actuatorSaturated && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#fcd34d]">
                  <AlertTriangle className="h-3 w-3" />
                  推力饱和
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Sleek Live Voyage Progress & Telemetry Readout Pill */}
        <div className="pointer-events-auto hidden items-center gap-3 rounded-2xl border border-[#ffffff26] bg-[#020617cc] px-3.5 py-2 shadow-lg backdrop-blur-md md:flex">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-4 text-[11px]">
              <span className="font-semibold text-[#cbd5e1]">{sector.name}</span>
              <span className="font-mono font-bold text-[#6ee7b7]">
                {Math.round(distance)} / {maxDistance}m ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-44 overflow-hidden rounded-full bg-[#ffffff26] lg:w-56">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${sector.palette.accent}, ${sector.palette.glow})`,
                }}
              />
            </div>
          </div>

          <div className="h-6 w-px bg-[#ffffff26]" />

          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-[#cbd5e1]">
              推力{' '}
              <strong className={cn(actuatorSaturated ? 'text-[#fcd34d]' : 'text-[#67e8f9]')}>
                {shipU.toFixed(2)}
              </strong>
            </span>
            <span className="text-[#cbd5e1]">
              超调 <strong className="text-[#ffffff]">{metrics.maxOvershoot.toFixed(1)}%</strong>
            </span>
          </div>
        </div>

        {/* Right: Floating Game Controls + Native Fullscreen Toggle */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-[#ffffff26] bg-[#020617cc] p-1.5 shadow-lg backdrop-blur-md">
          {gameState === 'RUNNING' || gameState === 'PAUSED' ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onTogglePause}
              className="h-8 gap-1 rounded-xl px-2.5 text-xs text-[#f1f5f9] hover:bg-[#ffffff1f] hover:text-[#ffffff]"
              title="暂停或继续 (P)"
            >
              {gameState === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{gameState === 'PAUSED' ? '继续' : '暂停'}</span>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onInstantRestart}
            className="h-8 gap-1 rounded-xl px-2.5 text-xs text-[#f1f5f9] hover:bg-[#ffffff1f] hover:text-[#ffffff]"
            title="原地立即重开 (R)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">重飞</span>
          </Button>

          {!isArenaAssigned && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onToggleLiveTuning}
              className="h-8 gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#a5f3fc] hover:bg-[#06b6d433] hover:text-[#ffffff]"
              title="打开实时调参抽屉 (T)"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">调参</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={cycleScope}
            className="h-8 gap-1 rounded-xl px-2.5 text-xs text-[#e2e8f0] hover:bg-[#ffffff1f] hover:text-[#ffffff]"
            title="切换示波器显示模式 (O)"
          >
            <Activity className="h-3.5 w-3.5 text-[#6ee7b7]" />
            <span className="hidden lg:inline">
              {scopeMode === 'collapsed' ? '示波器' : scopeMode === 'expanded' ? '收起波形' : '放大波形'}
            </span>
          </Button>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onToggleMute}
            aria-label={isMuted ? '取消静音' : '静音'}
            className="h-8 w-8 rounded-xl text-[#e2e8f0] hover:bg-[#ffffff1f] hover:text-[#ffffff]"
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-[#94a3b8]" /> : <Volume2 className="h-4 w-4" />}
          </Button>

          {onOpenGlobalAI && !isFullscreen && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onOpenGlobalAI}
              className="h-8 gap-1 rounded-xl px-2.5 text-xs text-[#e2e8f0] hover:bg-[#ffffff1f] hover:text-[#ffffff]"
              title="向控灵提问"
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">控灵</span>
            </Button>
          )}

          {fullscreenSupported && onToggleFullscreen && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? '退出浏览器全屏' : '进入浏览器全屏'}
              title={isFullscreen ? '退出全屏 (F)' : '浏览器真全屏 (F)'}
              className="h-8 gap-1 rounded-xl bg-[#06b6d438] px-2.5 text-xs font-bold text-[#a5f3fc] hover:bg-[#06b6d459] hover:text-[#ffffff]"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? '退出全屏' : '全屏'}</span>
            </Button>
          )}
        </div>
      </header>

      {/* Bottom Floating Collapsible Glassmorphic Telemetry Oscilloscope */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between sm:inset-x-4">
        {scopeMode === 'collapsed' ? (
          <button
            type="button"
            onClick={() => setScopeMode('compact')}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#ffffff26] bg-[#020617cc] px-3.5 py-1.5 text-xs font-semibold text-[#e2e8f0] shadow-lg backdrop-blur-md transition hover:border-[#22d3ee80] hover:text-[#ffffff]"
          >
            <Activity className="h-3.5 w-3.5 text-[#34d399]" />
            <span>展开实时示波器 (O)</span>
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="pointer-events-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#ffffff26] bg-[#020617cc] shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-[#ffffff1a] px-3 py-1 text-[11px] text-[#cbd5e1]">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-[#34d399]" />
                <span className="font-semibold text-[#ffffff]">实时遥测示波器</span>
                <span className="hidden text-[#94a3b8] sm:inline">快捷键 O 切换形态</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setScopeMode((prev) => (prev === 'expanded' ? 'compact' : 'expanded'))}
                  className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-[10px] font-semibold text-[#a5f3fc] hover:bg-[#ffffff1a]"
                >
                  {scopeMode === 'expanded' ? '紧凑' : '放大'}
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode('collapsed')}
                  className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-[10px] font-semibold text-[#cbd5e1] hover:bg-[#ffffff1a]"
                  aria-label="收起示波器"
                >
                  收起
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className={scopeMode === 'expanded' ? 'h-[144px]' : 'h-[82px]'}>
              <TelemetryScope height={scopeMode === 'expanded' ? 144 : 82} surface="dark" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
