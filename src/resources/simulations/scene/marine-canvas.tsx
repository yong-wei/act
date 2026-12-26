'use client';

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree, type CanvasProps } from '@react-three/fiber';
import type { SimulationModelId } from '@/lib/browser-delivery/types';
import { createMarineRenderer, marineRendererIdentity, type MarineGraphicsApi } from './marine-renderer';
import { preloadPureCodeShipModule } from '../pure-code-ships/loader';
import {
  classifyGraphicsFailure,
  probeModelCapability,
  type GraphicsFailureKind,
} from '../lib/simulation-capability';
import { publishMarineCanvasStatus, registerMarineTestResetter } from '../lib/marine-status-store';

let cachedAutoGraphicsApiPromise: Promise<{ api: MarineGraphicsApi; fallback: boolean }> | null = null;

registerMarineTestResetter(() => {
  cachedAutoGraphicsApiPromise = null;
});

function probeAutoGraphicsApi(): Promise<{ api: MarineGraphicsApi; fallback: boolean }> {
  if (!cachedAutoGraphicsApiPromise) {
    // A separate canvas keeps an unsuccessful GPU context from locking the real canvas.
    cachedAutoGraphicsApiPromise = createMarineRenderer(document.createElement('canvas'), 'webgpu')
      .then((renderer) => {
        renderer.dispose();
        return { api: 'webgpu' as const, fallback: false };
      })
      .catch(() => ({ api: 'webgl' as const, fallback: true }));
  }
  return cachedAutoGraphicsApiPromise;
}

class RendererBoundary extends Component<{ children: ReactNode; onFailure: (error: Error) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { this.props.onFailure(error); }
  render() { return this.state.failed ? null : this.props.children; }
}

const FAILURE_COPY: Record<GraphicsFailureKind, { title: string; cause: string; advice: string }> = {
  'context-unavailable': {
    title: '当前浏览器环境不支持本实验的三维画面或计算环境',
    cause: '浏览器版本过低、未开启硬件加速，或三维图形与计算能力被浏览器或系统禁用。',
    advice: '请升级当前浏览器，或改用最新版 Edge、Firefox 或 Chrome 打开本实验，并确认开启了硬件加速；机房设备可联系教师确认环境。',
  },
  'device-lost': {
    title: '三维画面连接中断',
    cause: '显卡驱动或浏览器释放了图形资源，画面连接被中断。',
    advice: '已提交的步骤成绩仍保留在你的账号记录中。当前步骤尚未提交的填写内容不会自动保存：如需保留，请在恢复画面后完成本步提交；刷新会需要重新填写当前步骤。若频繁中断，请更换一台设备继续。',
  },
  'init-defect': {
    title: '三维画面初始化出现异常',
    cause: '画面组件初始化时发生未预期的错误，可能是应用缺陷或环境兼容性问题。',
    advice: '请先尝试刷新页面或更换浏览器；若仍出现，请把下方诊断信息截图反馈给教师。',
  },
};

function MarineFailurePanel({ kind, detail, backend }: { kind: GraphicsFailureKind; detail?: string; backend?: string | null }) {
  const copy = FAILURE_COPY[kind];
  return (
    <div
      role="alert"
      data-marine-status="failed"
      data-marine-failure-kind={kind}
      className="mx-auto flex max-w-xl flex-col gap-3 rounded-lg border border-destructive/40 bg-card/95 p-5 text-sm leading-relaxed shadow-lg"
    >
      <p className="text-base font-semibold text-destructive">{copy.title}</p>
      <p className="text-muted-foreground">{copy.cause}</p>
      <p>{copy.advice}</p>
      <details className="rounded border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none">诊断信息（教师/排障用）</summary>
        <p className="mt-2 break-all">kind: {kind}{backend ? ` · backend: ${backend}` : ''}</p>
        {detail ? <p className="mt-1 break-all">{detail}</p> : null}
      </details>
    </div>
  );
}

export interface MarineCanvasProps extends Omit<CanvasProps, 'gl'> {
  preloadShipId?: SimulationModelId;
  /** 仿真暂停或未运行（空闲态）时降低三维渲染帧率，释放主线程供页面交互与表单提交 */
  idle?: boolean;
  /** 相机切换/步序变化等需要重绘触发器 */
  renderKey?: string | number;
}

function MarineIdleFrameDriver({
  idle,
  interacting,
  renderKey,
}: {
  idle: boolean;
  interacting: boolean;
  renderKey?: string | number;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const lastFrameCostMsRef = useRef(0);

  useEffect(() => {
    if (!idle || interacting) return;

    let cancelled = false;
    let timerId: number | null = null;
    let rafId = 0;
    let transitionFramesRemaining = renderKey !== undefined ? 2 : 0;

    const triggerFrameAndScheduleNext = () => {
      if (cancelled) return;
      if (document.visibilityState === 'hidden') {
        timerId = window.setTimeout(triggerFrameAndScheduleNext, 1000);
        return;
      }
      const startedAt = performance.now();
      invalidate();
      rafId = window.requestAnimationFrame(() => {
        if (cancelled) return;
        const frameCost = performance.now() - startedAt;
        lastFrameCostMsRef.current = frameCost;
        let nextDelayMs = frameCost > 80
          ? Math.min(2500, Math.max(800, Math.round(frameCost * 6)))
          : 500;
        if (transitionFramesRemaining > 0 && frameCost < 80) {
          transitionFramesRemaining -= 1;
          nextDelayMs = 120;
        } else {
          transitionFramesRemaining = 0;
        }
        timerId = window.setTimeout(triggerFrameAndScheduleNext, nextDelayMs);
      });
    };

    const handleResize = () => {
      if (!cancelled && document.visibilityState !== 'hidden') {
        invalidate();
      }
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleResize);
    triggerFrameAndScheduleNext();

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleResize);
      if (timerId !== null) window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [idle, interacting, renderKey, invalidate]);

  return null;
}

/**
 * All marine consumers share the renderer; only device selection varies.
 * 三态（#2151）：preparing-model → preparing-graphics → runnable；失败面板按分类给出
 * 学生可理解的原因、支持环境与恢复建议，原始异常收进诊断折叠。
 */
export function MarineCanvas({
  children,
  preloadShipId,
  idle = false,
  renderKey,
  frameloop: explicitFrameloop,
  ...props
}: MarineCanvasProps) {
  const [api, setApi] = useState<MarineGraphicsApi | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [graphicsReady, setGraphicsReady] = useState<MarineGraphicsApi | null>(null);
  const [failure, setFailure] = useState<{ kind: GraphicsFailureKind; detail?: string; backend?: string | null } | null>(null);
  const [fallback, setFallback] = useState(false);
  const [pointerDragging, setPointerDragging] = useState(false);
  const [wheelActive, setWheelActive] = useState(false);
  const wheelTimerRef = useRef<number | null>(null);
  const [explicit] = useState<MarineGraphicsApi | null>(() => {
    if (typeof window === 'undefined') return null;
    const value = new URLSearchParams(window.location.search).get('graphics');
    return value === 'webgl' || value === 'webgpu' ? value : null;
  });

  useEffect(() => {
    if (!preloadShipId) return;
    void preloadPureCodeShipModule(preloadShipId).catch(() => {});
  }, [preloadShipId]);

  useEffect(() => {
    let active = true;
    void probeModelCapability().then((result) => {
      if (!active) return;
      if (result.ok) setModelReady(true);
      else setFailure({
        kind: result.browserIncompatible ? 'context-unavailable' : 'init-defect',
        detail: result.detail,
      });
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (failure) return;
    if (explicit) { setApi(explicit); return; }
    void probeAutoGraphicsApi().then((result) => {
      if (!active) return;
      if (result.fallback) setFallback(true);
      setApi(result.api);
    });
    return () => { active = false; };
  }, [explicit, failure]);

  const failed = useCallback((failureError: Error, options?: { deviceLost?: boolean }) => {
    const kind = classifyGraphicsFailure(failureError, options);
    if (options?.deviceLost && api === 'webgpu') {
      cachedAutoGraphicsApiPromise = null;
    }
    if (!options?.deviceLost && !explicit && api === 'webgpu' && kind === 'context-unavailable') {
      cachedAutoGraphicsApiPromise = Promise.resolve({ api: 'webgl', fallback: true });
      setFallback(true);
      setApi('webgl');
      return;
    }
    setFailure({ kind, detail: failureError.message, backend: api });
  }, [api, explicit]);

  const status = useMemo(() => {
    if (failure) return 'failed' as const;
    if (!modelReady) return 'preparing-model' as const;
    if (!api || graphicsReady !== api) return 'preparing-graphics' as const;
    return 'runnable' as const;
  }, [failure, modelReady, api, graphicsReady]);

  useEffect(() => {
    publishMarineCanvasStatus(status);
    return () => publishMarineCanvasStatus(null);
  }, [status]);

  useEffect(() => {
    if (!pointerDragging) return;
    const stopDragging = () => setPointerDragging(false);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
    window.addEventListener('touchend', stopDragging);
    window.addEventListener('blur', stopDragging);
    return () => {
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
      window.removeEventListener('touchend', stopDragging);
      window.removeEventListener('blur', stopDragging);
    };
  }, [pointerDragging]);

  useEffect(() => () => {
    if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
  }, []);

  const handleCanvasWheel = useCallback(() => {
    if (!idle) return;
    setWheelActive(true);
    if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = window.setTimeout(() => {
      setWheelActive(false);
      wheelTimerRef.current = null;
    }, 600);
  }, [idle]);

  const interacting = pointerDragging || wheelActive;
  const effectiveFrameloop = explicitFrameloop ?? (idle && !interacting ? 'demand' : 'always');

  if (failure) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted/30 p-6">
        <MarineFailurePanel kind={failure.kind} detail={failure.detail} backend={failure.backend} />
      </div>
    );
  }
  if (!api) {
    return (
      <div
        role="status"
        data-marine-status={!modelReady ? 'preparing-model' : 'preparing-graphics'}
        className="flex h-full w-full items-center justify-center text-sm text-muted-foreground"
      >
        {!modelReady ? '正在准备仿真模型…' : '正在准备海面画面…'}
      </div>
    );
  }
  return (
    <div
      className="relative h-full w-full"
      data-marine-graphics={api}
      data-marine-fallback={fallback}
      data-marine-status={status}
      data-marine-frameloop={effectiveFrameloop}
      onPointerDown={() => { if (idle) setPointerDragging(true); }}
      onTouchStart={() => { if (idle) setPointerDragging(true); }}
      onWheel={handleCanvasWheel}
    >
      <RendererBoundary key={api} onFailure={(error) => failed(error)}>
        <Canvas {...props} frameloop={effectiveFrameloop} onCreated={(state) => {
          setGraphicsReady(api);
          props.onCreated?.(state);
        }} gl={async options => {
          try {
            const renderer = await createMarineRenderer(options.canvas as HTMLCanvasElement, api);
            renderer.onDeviceLost = () => failed(new Error('图形设备连接已中断。'), { deviceLost: true });
            renderer.domElement.dataset.marineBackend = marineRendererIdentity(renderer).api;
            return renderer;
          } catch (canvasError) {
            failed(canvasError instanceof Error ? canvasError : new Error('图形接口初始化失败。'));
            throw canvasError;
          }
        }}>
          {idle ? <MarineIdleFrameDriver idle={idle} interacting={interacting} renderKey={renderKey} /> : null}
          {children}
        </Canvas>
      </RendererBoundary>
      {!modelReady ? (
        <div
          role="status"
          data-marine-status="preparing-model"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/60 text-sm text-muted-foreground backdrop-blur-[1px]"
        >
          正在准备仿真模型…
        </div>
      ) : null}
    </div>
  );
}
