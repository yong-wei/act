'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VIEWPORT_HEIGHT } from '@/features/control-odyssey/domain/public-api';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import {
  clearOdysseyTelemetry,
  getOdysseyTelemetryPoints,
  subscribeOdysseyTelemetry,
} from './telemetry-bus';

interface TelemetryScopeProps {
  height?: number;
  showAnalysis?: boolean;
  settlingTime?: number;
  surface?: 'auto' | 'dark';
}

interface HoverReadout {
  xPx: number;
  distance: number;
  r: number;
  y: number;
  u: number;
  time: number;
}

const REDRAW_THROTTLE_MS = 50; // 20 Hz

export const TelemetryScope: React.FC<TelemetryScopeProps> = ({
  height = 110,
  showAnalysis = false,
  settlingTime,
  surface = 'auto',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverRatioRef = useRef<number | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverReadout | null>(null);

  const maxDistance = useGameStore((state) => state.maxDistance);
  const gameState = useGameStore((state) => state.gameState);
  const storeSettlingTime = useGameStore((state) => state.metrics.settlingTime);
  const effectiveSettlingTime = settlingTime ?? storeSettlingTime;
  const analysisActive = showAnalysis || gameState === 'VICTORY' || gameState === 'GAME_OVER';

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = containerRef.current ?? canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number | null = null;
    let forceImmediate = false;
    let lastRafRenderAt = 0;

    const syncSize = () => {
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const logicalW = Math.max(240, parent.clientWidth || 640);
      const logicalH = height;
      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
      canvas.style.width = `${logicalW}px`;
      canvas.style.height = `${logicalH}px`;
      return { logicalW, logicalH, dpr };
    };

    const render = () => {
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      if (w <= 0 || h <= 0) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isDark =
        surface === 'dark'
        || (typeof document !== 'undefined'
          && (document.documentElement.classList.contains('dark')
            || document.documentElement.dataset.theme === 'dark'));

      // Theme-aware background & grid
      ctx.fillStyle = surface === 'dark' ? 'rgba(2, 6, 23, 0.35)' : isDark ? '#020617' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = surface === 'dark' ? 'rgba(148, 163, 184, 0.16)' : isDark ? '#1e293b' : '#e2e8f0';
      ctx.lineWidth = 1;

      const leftPad = 38;
      const rightPad = 10;
      const topPadding = 20;
      const bottomPadding = 16;
      const plotW = Math.max(60, w - leftPad - rightPad);
      const uAreaHeight = Math.max(22, Math.round(h * 0.22));
      const mainPlotBottom = Math.max(topPadding + 14, h - uAreaHeight - bottomPadding);
      const mainPlotHeight = Math.max(14, mainPlotBottom - topPadding);
      const uPlotTop = mainPlotBottom + 4;
      const uPlotHeight = Math.max(12, h - bottomPadding - uPlotTop);

      // Grid lines
      ctx.beginPath();
      ctx.moveTo(leftPad, topPadding + mainPlotHeight / 2);
      ctx.lineTo(leftPad + plotW, topPadding + mainPlotHeight / 2);
      ctx.moveTo(leftPad, mainPlotBottom);
      ctx.lineTo(leftPad + plotW, mainPlotBottom);
      ctx.stroke();

      const points = getOdysseyTelemetryPoints();
      if (points.length < 2) {
        ctx.restore();
        return;
      }

      const distanceSpan = Math.max(maxDistance, 1);

      // Single-pass min/max computation + locate last reference step for accurate settling & overshoot markers
      let minSignal = Infinity;
      let maxSignal = -Infinity;
      let minU = Infinity;
      let maxU = -Infinity;
      // Determine whether this telemetry stream provides authoritative domain step metadata.
      // When present (stepStartTime is number | null rather than undefined), NEVER infer steps
      // from raw R deltas so manual AUTO setpoint biases cannot forge false reference steps.
      const hasAuthoritativeStepStream = points.some((pt) => pt.stepStartTime !== undefined);

      let lastStepIdx = -1;
      let lastStepStartTime: number | null = null;
      let lastStepDirection = 0;
      let lastStepTarget = points[points.length - 1]?.r ?? VIEWPORT_HEIGHT / 2;

      for (let i = 0; i < points.length; i += 1) {
        const pt = points[i];
        if (pt.r < minSignal) minSignal = pt.r;
        if (pt.r > maxSignal) maxSignal = pt.r;
        if (pt.y < minSignal) minSignal = pt.y;
        if (pt.y > maxSignal) maxSignal = pt.y;
        if (pt.u < minU) minU = pt.u;
        if (pt.u > maxU) maxU = pt.u;
        if (hasAuthoritativeStepStream) {
          if (typeof pt.stepStartTime === 'number' && Number.isFinite(pt.stepStartTime)) {
            if (lastStepStartTime === null || pt.stepStartTime > lastStepStartTime + 1e-6) {
              lastStepStartTime = pt.stepStartTime;
              lastStepIdx = i;
              lastStepDirection = pt.stepDirection ?? 0;
              lastStepTarget = pt.stepTarget ?? pt.r;
            }
          }
        } else if (i > 0 && Math.abs(pt.r - points[i - 1].r) > 0.5) {
          lastStepStartTime = pt.time;
          lastStepIdx = i;
          lastStepDirection = Math.sign(pt.r - points[i - 1].r);
          lastStepTarget = pt.r;
        }
      }

      // Compute directional overshoot peak strictly after the last active step
      let peakPoint: (typeof points)[number] | null = null;
      if (lastStepIdx >= 0 && lastStepDirection !== 0) {
        let bestOvershoot = 0;
        for (let i = lastStepIdx; i < points.length; i += 1) {
          const pt = points[i];
          const py = pt.rawY ?? pt.y;
          const overshoot = lastStepDirection > 0
            ? py - lastStepTarget
            : lastStepTarget - py;
          if (overshoot > bestOvershoot) {
            bestOvershoot = overshoot;
            peakPoint = pt;
          }
        }
      }

      if (!Number.isFinite(minSignal) || !Number.isFinite(maxSignal)) {
        minSignal = 0;
        maxSignal = VIEWPORT_HEIGHT;
      }
      if (maxSignal === minSignal) {
        maxSignal += 10;
        minSignal -= 10;
      }
      const sigPadding = Math.max(10, (maxSignal - minSignal) * 0.14);
      minSignal -= sigPadding;
      maxSignal += sigPadding;

      if (!Number.isFinite(minU) || !Number.isFinite(maxU)) {
        minU = -1;
        maxU = 1;
      }
      if (maxU === minU) {
        maxU += 0.5;
        minU -= 0.5;
      }
      const uPadding = Math.max(0.1, (maxU - minU) * 0.18);
      minU -= uPadding;
      maxU += uPadding;

      const scaleX = (dist: number) => leftPad + Math.min(1, Math.max(0, dist / distanceSpan)) * plotW;
      const scaleY = (val: number) =>
        topPadding + ((val - minSignal) / (maxSignal - minSignal)) * mainPlotHeight;
      const scaleU = (val: number) =>
        uPlotTop + ((maxU - val) / (maxU - minU)) * uPlotHeight;

      // Y-axis ticks
      ctx.fillStyle = isDark ? '#64748b' : '#475569';
      ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(minSignal)}`, leftPad - 4, topPadding + 7);
      ctx.fillText(`${Math.round(maxSignal)}`, leftPad - 4, mainPlotBottom - 2);
      ctx.fillText('U', leftPad - 4, uPlotTop + uPlotHeight * 0.65);

      // X-axis distance ticks
      ctx.textAlign = 'center';
      for (const frac of [0, 0.5, 1]) {
        const tx = leftPad + plotW * frac;
        ctx.fillText(`${Math.round(distanceSpan * frac)}m`, frac === 1 ? tx - 10 : tx, h - 3);
      }

      // Settlement analysis band: highlight settling time t_s interval from the last active step start
      if (
        analysisActive
        && Number.isFinite(effectiveSettlingTime)
        && effectiveSettlingTime > 0
        && lastStepIdx >= 0
        && lastStepStartTime !== null
      ) {
        const stepStartX = scaleX(points[lastStepIdx].distance);
        let settledX = scaleX(points[points.length - 1].distance);
        for (let i = lastStepIdx; i < points.length; i += 1) {
          if (points[i].time - lastStepStartTime >= effectiveSettlingTime) {
            settledX = scaleX(points[i].distance);
            break;
          }
        }
        const bandW = Math.max(2, settledX - stepStartX);
        ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.14)';
        ctx.fillRect(stepStartX, topPadding, bandW, mainPlotHeight);

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(stepStartX, topPadding);
        ctx.lineTo(stepStartX, mainPlotBottom);
        ctx.moveTo(settledX, topPadding);
        ctx.lineTo(settledX, mainPlotBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isDark ? '#6ee7b7' : '#047857';
        ctx.textAlign = settledX > leftPad + plotW - 124 ? 'right' : 'left';
        const labelX = settledX > leftPad + plotW - 124 ? settledX - 4 : settledX + 4;
        ctx.fillText(`调节时间 t_s = ${effectiveSettlingTime.toFixed(2)}s`, labelX, topPadding + 10);
      }

      // Reference R(t)
      ctx.beginPath();
      ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.85)' : 'rgba(51, 65, 85, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < points.length; i += 1) {
        const px = scaleX(points[i].distance);
        const py = scaleY(points[i].r);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Actual output Y(t)
      ctx.beginPath();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      for (let i = 0; i < points.length; i += 1) {
        const px = scaleX(points[i].distance);
        const py = scaleY(points[i].y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Control effort U(t)
      ctx.beginPath();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < points.length; i += 1) {
        const px = scaleX(points[i].distance);
        const py = scaleU(points[i].u);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // U zero baseline
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
      const uZero = Math.min(Math.max(scaleU(0), uPlotTop), h - bottomPadding);
      ctx.moveTo(leftPad, uZero);
      ctx.lineTo(leftPad + plotW, uZero);
      ctx.stroke();

      // Peak overshoot marker in analysis state
      if (analysisActive && peakPoint) {
        const peakX = scaleX(peakPoint.distance);
        const peakY = scaleY(peakPoint.y);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(peakX, peakY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#fde68a' : '#b45309';
        ctx.textAlign = peakX > leftPad + plotW * 0.75 ? 'right' : 'left';
        ctx.fillText('峰值', peakX + (peakX > leftPad + plotW * 0.75 ? -6 : 6), Math.max(topPadding + 10, peakY - 4));
      }

      // Hover crosshair
      if (hoverRatioRef.current !== null) {
        const cx = leftPad + hoverRatioRef.current * plotW;
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.7)' : 'rgba(2, 132, 199, 0.7)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(cx, topPadding);
        ctx.lineTo(cx, h - bottomPadding);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    };

    const schedule = (immediate = false) => {
      if (immediate) forceImmediate = true;
      if (animationId !== null) return;
      animationId = requestAnimationFrame((rafTime) => {
        animationId = null;
        if (!forceImmediate && lastRafRenderAt > 0 && rafTime - lastRafRenderAt < REDRAW_THROTTLE_MS) {
          schedule(false);
          return;
        }
        forceImmediate = false;
        lastRafRenderAt = rafTime;
        render();
      });
    };

    const resize = () => {
      syncSize();
      schedule(true);
    };

    syncSize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    const unsubscribe = subscribeOdysseyTelemetry(() => schedule(false));
    render();

    return () => {
      unsubscribe();
      observer.disconnect();
      if (animationId !== null) cancelAnimationFrame(animationId);
    };
  }, [height, maxDistance, analysisActive, effectiveSettlingTime, surface]);

  useEffect(() => {
    const handleClear = () => {
      clearOdysseyTelemetry();
    };
    window.addEventListener('control-odyssey-clear-scope', handleClear);
    return () => window.removeEventListener('control-odyssey-clear-scope', handleClear);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const leftPad = 38;
    const rightPad = 10;
    const plotW = Math.max(60, rect.width - leftPad - rightPad);
    const relX = e.clientX - rect.left - leftPad;
    const ratio = Math.min(1, Math.max(0, relX / plotW));
    hoverRatioRef.current = ratio;

    const points = getOdysseyTelemetryPoints();
    if (points.length === 0) {
      setHoverInfo(null);
      return;
    }
    const targetDist = ratio * Math.max(maxDistance, 1);
    let nearest = points[0];
    let minDiff = Math.abs(nearest.distance - targetDist);
    for (let i = 1; i < points.length; i += 1) {
      const diff = Math.abs(points[i].distance - targetDist);
      if (diff < minDiff) {
        minDiff = diff;
        nearest = points[i];
      }
    }
    setHoverInfo({
      xPx: leftPad + ratio * plotW,
      distance: nearest.distance,
      r: nearest.r,
      y: nearest.y,
      u: nearest.u,
      time: nearest.time,
    });
  };

  const handlePointerLeave = () => {
    hoverRatioRef.current = null;
    setHoverInfo(null);
  };

  const forceDark = surface === 'dark';

  return (
    <div
      ref={containerRef}
      className={forceDark ? 'relative w-full bg-transparent text-slate-100' : 'relative w-full border-t border-border bg-card'}
    >
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      />
      <div
        className={
          forceDark
            ? 'pointer-events-none absolute left-11 top-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-[#cbd5e1]'
            : 'pointer-events-none absolute left-11 top-1 flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted-foreground'
        }
      >
        <span className="inline-flex items-center gap-1">
          <span
            className={
              forceDark
                ? 'inline-block w-4 border-t-2 border-dashed border-[#f1f5f9]'
                : 'inline-block w-4 border-t-2 border-dashed border-foreground/80'
            }
          />
          给定 R(t)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 bg-blue-400" />
          响应 Y(t)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 bg-rose-400" />
          控制 U(t)
        </span>
      </div>
      {hoverInfo && (
        <div
          className={
            forceDark
              ? 'pointer-events-none absolute right-2 top-1 rounded border border-[#ffffff26] bg-[#020617e6] px-2 py-0.5 font-mono text-[10px] text-[#f1f5f9] shadow-sm'
              : 'pointer-events-none absolute right-2 top-1 rounded border border-border bg-background/95 px-2 py-0.5 font-mono text-[10px] text-foreground shadow-sm'
          }
        >
          {Math.round(hoverInfo.distance)}m · t={hoverInfo.time.toFixed(2)}s · R={hoverInfo.r.toFixed(1)} · Y={hoverInfo.y.toFixed(1)} · U={hoverInfo.u.toFixed(2)}
        </div>
      )}
    </div>
  );
};
