'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_SHOP_CONFIG,
  OdysseyExecution,
  SHIP_X_OFFSET,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from '@/features/control-odyssey/domain/public-api';
import type { OdysseyStructureId } from '@/lib/control-engine/odyssey-types';

const ALL_ODYSSEY_STRUCTURES: readonly OdysseyStructureId[] = CONTROL_SHOP_CONFIG.items.map(
  (item) => item.unlocks.structure,
);
import { SimulationClock } from '@/lib/simulation';
import { getSimulationDeltaFromMilliseconds } from '@/resources/simulations/lib/simulation-timing';
import {
  computeSimulationStepBrowserSync,
  isBrowserControlEngineReady as isControlOdysseyRuntimeReady,
  preloadBrowserControlEngine as preloadControlOdysseyRuntime,
} from '@/lib/control-engine/client';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { AuvAvatar } from './AuvAvatar';
import { GameRenderer } from './GameRenderer';
import { subscribeOdysseyAssetReady } from './odyssey-asset-loader';
import { appendOdysseyTelemetry, clearOdysseyTelemetry } from './telemetry-bus';

export interface GameCanvasAudioCallbacks {
  onWallWarning?: () => void;
  onDisturbance?: () => void;
  onCrash?: () => void;
  onVictory?: () => void;
}

interface GameCanvasProps {
  lockSetpointInput?: boolean;
  isArenaAssigned?: boolean;
  readCommand?: () => -1 | 0 | 1;
  onTouchCommand?: (command: -1 | 0 | 1) => void;
  audioCallbacks?: GameCanvasAudioCallbacks;
  onRuntimeStatusChange?: (status: 'ready' | 'loading' | 'error') => void;
  onStartFromIdle?: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  lockSetpointInput = false,
  isArenaAssigned = false,
  readCommand,
  onTouchCommand,
  audioCallbacks,
  onRuntimeStatusChange,
  onStartFromIdle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shipLayerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<GameRenderer>(new GameRenderer());
  const executionRef = useRef<OdysseyExecution | null>(null);
  const clockRef = useRef(new SimulationClock({ dt: 1 / 60, maxSubSteps: 6 }));
  const lastTimeRef = useRef(0);
  const keyFallbackRef = useRef({ up: false, down: false });
  const mountedRef = useRef(true);
  const wakeRenderRef = useRef<(() => void) | null>(null);

  const audioRef = useRef(audioCallbacks);
  audioRef.current = audioCallbacks;

  const readCommandRef = useRef(readCommand);
  readCommandRef.current = readCommand;

  const {
    arenaAssigned: storeArenaAssigned,
    gameState,
    setGameState,
    controlMode,
    controllerId,
    compensator,
    twoDof,
    enableFeedforward,
    enableSpeedFeedback,
    enableSmithPredictor,
    hardwareLevels,
    actuatorSaturated,
    currentLevelId,
    currentTier,
    resetToken,
    ghostTrace,
    ghostAppearance,
  } = useGameStore(
    useShallow((state) => ({
      arenaAssigned: state.arenaAssigned,
      gameState: state.gameState,
      setGameState: state.setGameState,
      controlMode: state.controlMode,
      controllerId: state.controllerId,
      compensator: state.compensator,
      twoDof: state.twoDof,
      enableFeedforward: state.enableFeedforward,
      enableSpeedFeedback: state.enableSpeedFeedback,
      enableSmithPredictor: state.enableSmithPredictor,
      hardwareLevels: state.hardwareLevels,
      actuatorSaturated: state.actuatorSaturated,
      currentLevelId: state.currentLevelId,
      currentTier: state.currentTier,
      resetToken: state.resetToken,
      ghostTrace: state.ghostTrace,
      ghostAppearance: state.ghostAppearance,
    })),
  );

  const [runtimeStatus, setRuntimeStatus] = useState<'ready' | 'loading' | 'error'>(() =>
    isControlOdysseyRuntimeReady() ? 'ready' : 'loading',
  );

  const loadEngine = useCallback(() => {
    if (isControlOdysseyRuntimeReady()) {
      setRuntimeStatus('ready');
      onRuntimeStatusChange?.('ready');
      return;
    }
    setRuntimeStatus('loading');
    onRuntimeStatusChange?.('loading');
    void preloadControlOdysseyRuntime()
      .then(() => {
        if (mountedRef.current) {
          setRuntimeStatus('ready');
          onRuntimeStatusChange?.('ready');
        }
      })
      .catch(() => {
        if (mountedRef.current) {
          setRuntimeStatus('error');
          onRuntimeStatusChange?.('error');
        }
      });
  }, [onRuntimeStatusChange]);

  useEffect(() => {
    mountedRef.current = true;
    loadEngine();
    return () => {
      mountedRef.current = false;
    };
  }, [loadEngine]);

  // Fallback keyboard handler only when external hook does not provide readCommand
  useEffect(() => {
    if (readCommand) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keyFallbackRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keyFallbackRef.current.down = true;
      if (e.key === ' ' && useGameStore.getState().gameState === 'IDLE') {
        setGameState('RUNNING');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keyFallbackRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keyFallbackRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [readCommand, setGameState]);

  // Rebuild OdysseyExecution on reset or level/tier change
  useEffect(() => {
    const store = useGameStore.getState();
    const arenaActive = isArenaAssigned || store.arenaAssigned;
    const effectiveStructures: readonly OdysseyStructureId[] = arenaActive
      ? ALL_ODYSSEY_STRUCTURES
      : store.unlockedStructures;
    const effectiveHw = arenaActive ? ARENA_STANDARD_HARDWARE_LEVELS : store.hardwareLevels;

    const runtime = new OdysseyExecution(currentLevelId, currentTier, {
      unlockedStructures: effectiveStructures,
      hardwareLevels: effectiveHw,
      seedVersion: 2,
      arenaAssigned: arenaActive,
    });
    const extraLookahead = Math.max(0, rendererRef.current.getVisibleWorldWidth() - VIEWPORT_WIDTH);
    runtime.prepareTerrain(arenaActive ? 1 : store.difficultyScale, extraLookahead);

    executionRef.current = runtime;
    lastTimeRef.current = 0;
    clockRef.current.reset();
    rendererRef.current.resetEffects();
    clearOdysseyTelemetry();
    keyFallbackRef.current = { up: false, down: false };
    useGameStore.setState({
      inputTrace: null,
      autoOffset: 0,
      lastCollisionDiagnosis: null,
      maxDistance: runtime.tierConfig.distance,
    });
    wakeRenderRef.current?.();
  }, [resetToken, currentLevelId, currentTier, isArenaAssigned, storeArenaAssigned]);

  // Main render + simulation loop with ResizeObserver & power-saving idle sleep
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = rendererRef.current;
    let animationFrameId: number | null = null;
    let isDisposed = false;

    const syncSize = () => {
      renderer.syncCanvasSize(
        canvas,
        container?.clientWidth || undefined,
        container?.clientHeight || undefined,
      );
    };
    syncSize();

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          syncSize();
          scheduleFrame();
        })
      : null;
    if (observer && container) {
      observer.observe(container);
    }

    const updateShipOverlay = (
      shipY: number,
      pitchDeg: number,
      scaleX: number,
      scaleY: number,
      poseOffsetX: number,
      poseOffsetY: number,
    ) => {
      const shipEl = shipLayerRef.current;
      if (!shipEl) return;
      const uniformScale = Math.min(scaleX, scaleY);
      const safeScale = Number.isFinite(uniformScale) && uniformScale > 0 ? uniformScale : 1;
      const offsetX = (canvas.offsetLeft || 0) + poseOffsetX + SHIP_X_OFFSET * scaleX;
      const offsetY = (canvas.offsetTop || 0) + poseOffsetY + shipY * scaleY;
      shipEl.style.left = `${offsetX}px`;
      shipEl.style.top = `${offsetY}px`;
      shipEl.style.transform = `translate(-50%, -50%) rotate(${pitchDeg.toFixed(2)}deg) scale(${safeScale})`;
    };

    const simulateStep = () => {
      const runtime = executionRef.current;
      const store = useGameStore.getState();
      if (!runtime || store.gameState !== 'RUNNING' || runtime.terminal) return false;
      if (!isControlOdysseyRuntimeReady()) return false;

      const allowInput = !(lockSetpointInput && store.controlMode === 'AUTO');
      const rawCmd = readCommandRef.current
        ? readCommandRef.current()
        : (Number(keyFallbackRef.current.down) - Number(keyFallbackRef.current.up));
      const command = allowInput ? rawCmd : 0;

      const arenaActive = isArenaAssigned || store.arenaAssigned;
      const runConfig = store.buildRunConfig();
      if (arenaActive) {
        runConfig.controlMode = 'AUTO';
        runConfig.difficultyScale = 1;
      }

      const continuing = runtime.advance(runConfig, command, computeSimulationStepBrowserSync);
      const worldX = runtime.scrollX + SHIP_X_OFFSET;
      const runtimePoints = runtime.telemetry.getPoints();
      const latestRuntimePoint = runtimePoints[runtimePoints.length - 1];

      appendOdysseyTelemetry({
        r: runtime.displayR,
        filteredR: runtime.lastSample?.filteredReference,
        y: runtime.state.y,
        rawY: runtime.state.y,
        u: runtime.state.u,
        distance: runtime.scrollX,
        time: runtime.state.time,
        error: Math.abs(runtime.state.y - runtime.displayR),
        actuatorSaturated: runtime.lastSample?.actuatorSaturated,
        stepStartTime: latestRuntimePoint ? (latestRuntimePoint.stepStartTime ?? null) : null,
        stepTarget: latestRuntimePoint?.stepTarget,
        stepDirection: latestRuntimePoint?.stepDirection,
        terms: runtime.lastSample?.controllerTerms,
      });

      if (
        runtime.tierConfig.disturbance.type === 'output-step'
        && runtime.tierConfig.disturbance.events.some(
          (ev) => worldX >= ev.at && worldX <= ev.at + (ev.duration ?? 160),
        )
      ) {
        audioRef.current?.onDisturbance?.();
      }

      // Ten UI updates per simulation second + unconditional terminal flush
      if (runtime.trace.totalSteps % 6 === 0 || !continuing) {
        store.updateMetrics(
          runtime.state.y,
          runtime.state.u,
          runtime.displayR,
          runtime.terminal === 'VICTORY' ? runtime.tierConfig.distance : runtime.scrollX,
          runtime.getMetrics(),
          {
            shipV: runtime.state.v,
            actuatorSaturated: Boolean(runtime.lastSample?.actuatorSaturated),
          },
        );
        store.setAutoOffset(runtime.autoOffset);
      }

      if (!continuing) {
        if (runtime.terminal === 'GAME_OVER') {
          audioRef.current?.onCrash?.();
        } else if (runtime.terminal === 'VICTORY') {
          audioRef.current?.onVictory?.();
        }
        useGameStore.setState({
          inputTrace: runtime.getInputTrace(),
          lastCollisionDiagnosis: runtime.collisionDiagnosis,
          gameState: runtime.terminal!,
        });
      }
      return continuing;
    };

    const renderFrame = (time: number) => {
      animationFrameId = null;
      if (isDisposed) return;

      const prevTime = lastTimeRef.current;
      const frameElapsedMs = prevTime > 0 ? Math.max(0, Math.min(250, time - prevTime)) : 0;
      const frameDt = getSimulationDeltaFromMilliseconds(time, prevTime, 1);
      lastTimeRef.current = time;

      const storeState = useGameStore.getState();
      if (storeState.gameState === 'RUNNING') {
        clockRef.current.advance(frameDt, simulateStep);
      } else {
        clockRef.current.reset();
      }

      const runtime = executionRef.current;
      const latestStore = useGameStore.getState();
      if (runtime) {
        const extraLookahead = Math.max(0, renderer.getVisibleWorldWidth() - VIEWPORT_WIDTH);
        if (extraLookahead > 0) {
          const arenaActive = isArenaAssigned || latestStore.arenaAssigned;
          runtime.prepareTerrain(arenaActive ? 1 : latestStore.difficultyScale, extraLookahead);
        }
      }
      const pose = renderer.render(
        ctx,
        canvas,
        {
          levelId: latestStore.currentLevelId,
          gameState: latestStore.gameState,
          scrollX: runtime?.scrollX ?? 0,
          shipY: runtime?.state.y ?? VIEWPORT_HEIGHT / 2,
          shipV: runtime?.state.v ?? 0,
          shipU: runtime?.state.u ?? 0,
          actuatorSaturated: Boolean(runtime?.lastSample?.actuatorSaturated),
          controlMode: latestStore.controlMode,
          autoOffset: runtime?.autoOffset ?? 0,
          maxDistance: runtime?.tierConfig.distance ?? latestStore.maxDistance,
          segments: runtime?.segments ?? [],
          tierConfig: runtime?.tierConfig ?? null,
          telemetry: runtime?.telemetry.getPoints() ?? [],
          ghostTrace: latestStore.ghostTrace,
          ghostAppearance: latestStore.ghostAppearance,
          hardwareLevels: (isArenaAssigned || latestStore.arenaAssigned)
            ? ARENA_STANDARD_HARDWARE_LEVELS
            : latestStore.hardwareLevels,
        },
        frameElapsedMs,
      );

      if (pose.nearWall) {
        audioRef.current?.onWallWarning?.();
      }
      updateShipOverlay(pose.shipY, pose.pitchDeg, pose.scaleX, pose.scaleY, pose.offsetX, pose.offsetY);

      if (renderer.needsAnimation(latestStore.gameState)) {
        scheduleFrame();
      }
    };

    function scheduleFrame() {
      if (isDisposed || animationFrameId !== null) return;
      animationFrameId = requestAnimationFrame(renderFrame);
    }

    wakeRenderRef.current = scheduleFrame;
    const unsubscribeAssets = subscribeOdysseyAssetReady(scheduleFrame);
    scheduleFrame();

    return () => {
      isDisposed = true;
      wakeRenderRef.current = null;
      unsubscribeAssets();
      observer?.disconnect();
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [lockSetpointInput, isArenaAssigned]);

  // Wake renderer whenever store state or ghost replay changes
  useEffect(() => {
    wakeRenderRef.current?.();
  }, [gameState, resetToken, ghostTrace, ghostAppearance, controlMode]);

  const arenaActive = isArenaAssigned || storeArenaAssigned;
  const effectiveHw = arenaActive ? ARENA_STANDARD_HARDWARE_LEVELS : hardwareLevels;

  return (
    <div
      ref={containerRef}
      className="relative flex h-full min-h-[260px] w-full items-center justify-center overflow-hidden bg-slate-950"
    >
      <canvas ref={canvasRef} className="block" />

      {runtimeStatus !== 'ready' && (
        <div
          className="absolute inset-x-4 top-4 z-30 flex items-center justify-between gap-3 rounded-lg border border-border bg-card/95 px-3.5 py-2.5 text-xs text-foreground shadow-lg backdrop-blur"
          role="status"
          data-odyssey-engine-status={runtimeStatus}
        >
          <span>
            {runtimeStatus === 'loading'
              ? '正在准备潜航器控制引擎…'
              : '控制引擎加载失败，请检查网络连接后重试。'}
          </span>
          {runtimeStatus === 'error' && (
            <button
              type="button"
              onClick={loadEngine}
              className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition hover:opacity-90"
            >
              重试加载
            </button>
          )}
        </div>
      )}

      {/* L5 Dynamic AUV Avatar Overlay */}
      <div ref={shipLayerRef} className="pointer-events-none absolute left-0 top-0 z-10">
        <AuvAvatar
          controlMode={controlMode}
          controllerId={controllerId}
          compensatorKind={compensator.kind}
          enableFeedforward={enableFeedforward}
          enableSpeedFeedback={enableSpeedFeedback}
          enableSmithPredictor={enableSmithPredictor}
          enableTwoDof={twoDof.enabled}
          hardwareLevels={effectiveHw}
          actuatorSaturated={actuatorSaturated}
          animate={gameState === 'RUNNING'}
        />
      </div>

      {/* Idle / Paused Clean Chinese Overlay (DOM only, never duplicated on Canvas) */}
      {(gameState === 'IDLE' || gameState === 'PAUSED') && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#02061773] backdrop-blur-[1px]">
          <div className="rounded-2xl border border-[#22d3ee4d] bg-[#0f172ae6] px-6 py-5 text-center text-[#f1f5f9] shadow-2xl">
            <div className="text-lg font-bold tracking-wide text-[#ffffff]">
              {gameState === 'IDLE' ? '深海潜航已就绪' : '潜航已暂停'}
            </div>
            <p className="mt-1.5 text-xs text-[#cbd5e1]">
              {controlMode === 'AUTO'
                ? '按 空格键 启航 · T 实时调参 · O 示波器 · F 全屏 · P 暂停 · R 重开'
                : '按 空格键 启航 · W/S 或 ↑/↓ 控舵 · F 全屏 · O 示波器 · P 暂停'}
            </p>
            <button
              type="button"
              onClick={() => (onStartFromIdle ? onStartFromIdle() : setGameState('RUNNING'))}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-bold text-[#020617] transition hover:bg-cyan-400"
            >
              {gameState === 'IDLE' ? '启动潜航 (Space)' : '继续潜航 (Space)'}
            </button>
          </div>
        </div>
      )}

      {/* Touch / Mobile Thruster Paddles */}
      {onTouchCommand && gameState === 'RUNNING' && !(lockSetpointInput && controlMode === 'AUTO') && (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-20 flex flex-col gap-2 sm:hidden">
          <button
            type="button"
            aria-label="上浮"
            onPointerDown={() => onTouchCommand(-1)}
            onPointerUp={() => onTouchCommand(0)}
            onPointerCancel={() => onTouchCommand(0)}
            onPointerLeave={() => onTouchCommand(0)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/50 bg-slate-900/80 text-cyan-200 shadow-lg active:bg-cyan-500 active:text-slate-950"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="下潜"
            onPointerDown={() => onTouchCommand(1)}
            onPointerUp={() => onTouchCommand(0)}
            onPointerCancel={() => onTouchCommand(0)}
            onPointerLeave={() => onTouchCommand(0)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/50 bg-slate-900/80 text-cyan-200 shadow-lg active:bg-cyan-500 active:text-slate-950"
          >
            <ArrowDown className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
};
