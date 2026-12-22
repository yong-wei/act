'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SimulationFeedbackTone } from '../components/simulation-action-alert';

/**
 * 统一封装船舶仿真的「极速计算」状态、实时等效倍速采样与低倍速提示。
 * 开启时暂停 3D 渲染以释放 CPU 给物理与控制步进。
 */
export function useFastComputeMode({
  running,
  activeSeq,
  speedScale,
  notifyFeedback,
}: {
  running: boolean;
  activeSeq: number;
  speedScale: number;
  notifyFeedback?: (text: string, tone?: SimulationFeedbackTone) => void;
}) {
  const [fastComputeMode, setFastComputeMode] = useState(false);
  const [actualSpeedScale, setActualSpeedScale] = useState<number | null>(null);
  const fastComputeModeRef = useRef(fastComputeMode);
  fastComputeModeRef.current = fastComputeMode;
  const speedScaleRef = useRef(speedScale);
  speedScaleRef.current = speedScale;
  const activeSeqRef = useRef(activeSeq);
  activeSeqRef.current = activeSeq;
  const notifyFeedbackRef = useRef(notifyFeedback);
  notifyFeedbackRef.current = notifyFeedback;
  const sampleWindowRef = useRef<{ wallMs: number; simTimeS: number } | null>(null);
  const lowSpeedStreakRef = useRef(0);
  const hintShownStepsRef = useRef(new Set<number>());

  useEffect(() => {
    sampleWindowRef.current = null;
    lowSpeedStreakRef.current = 0;
    setActualSpeedScale(null);
  }, [running, activeSeq, speedScale, fastComputeMode]);

  const recordSimProgress = useCallback((timestampMs: number, simTimeS: number) => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      sampleWindowRef.current = null;
      lowSpeedStreakRef.current = 0;
      return;
    }
    const win = sampleWindowRef.current;
    if (!win) {
      sampleWindowRef.current = { wallMs: timestampMs, simTimeS };
      return;
    }
    const wallElapsedS = (timestampMs - win.wallMs) / 1000;
    if (wallElapsedS < 1.0) return;
    const simElapsedS = Math.max(0, simTimeS - win.simTimeS);
    const measuredScale = simElapsedS / wallElapsedS;
    sampleWindowRef.current = { wallMs: timestampMs, simTimeS };
    setActualSpeedScale(measuredScale);
    if (measuredScale < Math.min(1, speedScaleRef.current * 0.25)) {
      lowSpeedStreakRef.current += 1;
      if (
        lowSpeedStreakRef.current >= 3
        && !fastComputeModeRef.current
        && !hintShownStepsRef.current.has(activeSeqRef.current)
      ) {
        hintShownStepsRef.current.add(activeSeqRef.current);
        notifyFeedbackRef.current?.(
          '当前浏览器 3D 渲染较慢，可点击底部工具栏「极速计算」降低 3D 帧率以显著提升仿真速度。',
          'info',
        );
      }
    } else {
      lowSpeedStreakRef.current = 0;
    }
  }, []);

  const toggleFastComputeMode = useCallback(() => {
    setFastComputeMode((prev) => !prev);
  }, []);

  return {
    fastComputeMode,
    fastComputeModeRef,
    actualSpeedScale,
    recordSimProgress,
    toggleFastComputeMode,
  };
}
