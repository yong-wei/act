'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SimulationClock } from '@/lib/simulation';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { useMarineGridVisibility } from '../scene/lines/marine-grid';
import { useSceneQuality } from '../scene/quality';
import {
  ONBOARDING_STORAGE_KEY,
  shouldShowOnboardingTour,
} from '../components/simulation-onboarding-tour';
import {
  CameraViewSwitcher,
  type CameraViewOption,
  type CameraViewSwitcherProps,
} from '../components/camera-view-switcher';
import { SimulationTopBar, simulationUi } from '../components/simulation-ui';
import { useSimulationSceneTheme } from '../components/simulation-theme';
import type { SimulationFeedbackTone } from '../components/simulation-action-alert';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  getSimulationDeltaFromMilliseconds,
  planAdaptiveBatchStep,
  type SimulationInputSchedule,
} from '../lib/simulation-timing';
import { vesselSampleMark } from './vessel-experiment';
import { useFastComputeMode } from './use-fast-compute-mode';

/** QA 钩子：把质量档位与派生预算暴露为 DOM 属性（性能 spec 与视觉 QA 消费）。 */
export function SceneQualityAttributes() {
  const { tier, override, params } = useSceneQuality();
  return (
    <span
      hidden
      data-scene-quality-tier={tier}
      data-scene-quality-override={override ?? ''}
      data-wake-particle-cap={Math.round(2200 * params.particleScale)}
      data-water-tier={params.waterTier}
      data-post-enabled={params.postEnabled}
    />
  );
}

export interface FastComputeModeOverride {
  fastComputeMode: boolean;
  actualSpeedScale: number | null;
  recordSimProgress: (timestampMs: number, simTimeS: number) => void;
  toggleFastComputeMode: () => void;
}

export interface UseVesselSimulationShellOptions {
  running: boolean;
  activeSeq: number;
  notifyFeedback?: (text: string, tone?: SimulationFeedbackTone) => void;
  initialCameraMode?: string;
  initialSpeedScale?: number;
  isEmbedded?: boolean;
  fastComputeOverride?: FastComputeModeOverride;
  createClock?: () => SimulationClock;
}

/**
 * 统一七船仿真页壳层的共享 UI 状态、引导回放控制与固定步长调度 ref。
 */
export function useVesselSimulationShell({
  running,
  activeSeq,
  notifyFeedback,
  initialCameraMode = 'chase',
  initialSpeedScale = 8,
  isEmbedded = false,
  fastComputeOverride,
  createClock,
}: UseVesselSimulationShellOptions) {
  const [cameraMode, setCameraMode] = useState<string>(initialCameraMode);
  const { showGrid, toggleGrid, finishGridIntro } = useMarineGridVisibility();
  const [speedScale, setSpeedScale] = useState<number>(initialSpeedScale);
  const speedScaleRef = useRef<number>(initialSpeedScale);

  useEffect(() => {
    speedScaleRef.current = speedScale;
  }, [speedScale]);

  const defaultFastCompute = useFastComputeMode({
    running: fastComputeOverride ? false : running,
    activeSeq,
    speedScale,
    notifyFeedback: fastComputeOverride ? undefined : notifyFeedback,
  });

  const fastComputeMode = fastComputeOverride
    ? fastComputeOverride.fastComputeMode
    : defaultFastCompute.fastComputeMode;
  const actualSpeedScale = fastComputeOverride
    ? fastComputeOverride.actualSpeedScale
    : defaultFastCompute.actualSpeedScale;
  const recordSimProgress = fastComputeOverride
    ? fastComputeOverride.recordSimProgress
    : defaultFastCompute.recordSimProgress;
  const toggleFastComputeMode = fastComputeOverride
    ? fastComputeOverride.toggleFastComputeMode
    : defaultFastCompute.toggleFastComputeMode;

  const recordSimProgressRef = useRef(recordSimProgress);
  recordSimProgressRef.current = recordSimProgress;

  const [resetCount, setResetCount] = useState(0);
  const [viewResetCount, setViewResetCount] = useState(0);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const sceneTheme = useSimulationSceneTheme();

  const handleHeroIntroComplete = useCallback(() => {
    finishGridIntro();
    if (isEmbedded || typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('embed') === '1') return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (shouldShowOnboardingTour({ storageValue: stored, search: window.location.search })) {
      setOnboardingOpen(true);
    }
  }, [finishGridIntro, isEmbedded]);

  const [initialClock] = useState(
    () =>
      createClock?.() ??
      new SimulationClock({
        dt: SIMULATION_FIXED_STEP_SECONDS,
        maxSubSteps: SIMULATION_MAX_SUB_STEPS,
      }),
  );
  const clockRef = useRef<SimulationClock>(initialClock);
  const batchCarryRef = useRef(0);
  const lastTimeRef = useRef(0);
  const lastHudUpdateRef = useRef(0);
  const lastTrajectoryTimeRef = useRef(0);
  const markRef = useRef(-1);
  const animationRef = useRef<number | null>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const getCameraSwitcherProps = useCallback(
    (
      views: readonly CameraViewOption[],
      overrides?: Partial<CameraViewSwitcherProps>,
    ): CameraViewSwitcherProps => ({
      currentMode: cameraMode,
      onModeChange: setCameraMode,
      onViewReset: () => setViewResetCount((previous) => previous + 1),
      views,
      gridEnabled: showGrid,
      onToggleGrid: toggleGrid,
      speedScale,
      onSpeedChange: setSpeedScale,
      maxSpeedScale: 8,
      actualSpeedScale,
      fastComputeMode,
      onToggleFastCompute: toggleFastComputeMode,
      ...overrides,
    }),
    [
      cameraMode,
      showGrid,
      toggleGrid,
      speedScale,
      actualSpeedScale,
      fastComputeMode,
      toggleFastComputeMode,
    ],
  );

  return {
    cameraMode,
    setCameraMode,
    showGrid,
    toggleGrid,
    finishGridIntro,
    speedScale,
    setSpeedScale,
    speedScaleRef,
    fastComputeMode,
    actualSpeedScale,
    recordSimProgress,
    recordSimProgressRef,
    toggleFastComputeMode,
    resetCount,
    setResetCount,
    viewResetCount,
    setViewResetCount,
    onboardingOpen,
    setOnboardingOpen,
    handleHeroIntroComplete,
    sceneTheme,
    controlsRef,
    clockRef,
    batchCarryRef,
    lastTimeRef,
    lastHudUpdateRef,
    lastTrajectoryTimeRef,
    markRef,
    animationRef,
    getCameraSwitcherProps,
  };
}

export interface CourseSimulationLike<
  TFrame = VesselSessionFrame,
  TTracePoint extends { timeS: number } = { timeS: number },
> {
  readonly ready: boolean;
  readonly running: boolean;
  readonly completed?: boolean;
  readonly durationS: number;
  read: () => TFrame | null | undefined;
  advance: (stepS: number) => TFrame | null | undefined;
  traceLength: () => number;
  traceSlice: (startIndex: number) => readonly TTracePoint[];
  inputSchedule: () => SimulationInputSchedule;
}

export interface StepCourseSimulationBatchOptions<
  TFrame = VesselSessionFrame,
  TTracePoint extends { timeS: number } = { timeS: number },
  TSample = unknown,
> {
  course: CourseSimulationLike<TFrame, TTracePoint>;
  timestamp: number;
  speedScale: number;
  clock: SimulationClock;
  batchCarryRef: { current: number };
  lastTimeRef: { current: number };
  markRef: { current: number };
  extractSamples: (points: TTracePoint[]) => readonly TSample[];
  observe: (sample: TSample) => void;
  trackLatest: (sample: TSample) => void;
  flushSamples?: () => void;
  onTracePoint?: (point: TTracePoint) => void;
  observeUnmarkedFinalPoint?: boolean;
  advanceClock?: (deltaSeconds: number, onTick: (dt: number) => void) => void;
  planStep?: typeof planAdaptiveBatchStep;
  readTraceSlice?: (startIndex: number) => readonly TTracePoint[];
}

export interface StepCourseSimulationBatchResult<
  TFrame = VesselSessionFrame,
  TTracePoint extends { timeS: number } = { timeS: number },
> {
  frame: TFrame | undefined;
  stepS: number;
  newPoints: readonly TTracePoint[];
}

/**
 * 统一执行单帧自适应批步进、轨迹增量采样（按 1Hz vesselSampleMark 节流）与最新样本同步。
 */
export function stepCourseSimulationBatch<
  TFrame extends { timeS: number } = VesselSessionFrame,
  TTracePoint extends { timeS: number } = { timeS: number },
  TSample = unknown,
>({
  course,
  timestamp,
  speedScale,
  clock,
  batchCarryRef,
  lastTimeRef,
  markRef,
  extractSamples,
  observe,
  trackLatest,
  flushSamples,
  onTracePoint,
  observeUnmarkedFinalPoint = false,
  advanceClock,
  planStep,
  readTraceSlice,
}: StepCourseSimulationBatchOptions<TFrame, TTracePoint, TSample>): StepCourseSimulationBatchResult<
  TFrame,
  TTracePoint
> {
  const frameDt = getSimulationDeltaFromMilliseconds(timestamp, lastTimeRef.current, speedScale);
  lastTimeRef.current = timestamp;
  let pendingSeconds = 0;
  const runClockAdvance = advanceClock ?? ((dt: number, onTick: (stepDt: number) => void) => clock.advance(dt, onTick));
  runClockAdvance(frameDt, (dt) => {
    pendingSeconds += dt;
  });

  let frame = course.read() ?? undefined;
  const runPlanStep = planStep ?? planAdaptiveBatchStep;
  const plan = frame
    ? runPlanStep({
        currentTimeS: frame.timeS,
        durationS: course.durationS,
        budgetS: batchCarryRef.current + pendingSeconds,
        speedScale,
        schedule: course.inputSchedule(),
      })
    : { stepS: 0, carryS: 0 };
  batchCarryRef.current = plan.carryS;

  let newPoints: readonly TTracePoint[] = [];
  if (plan.stepS > 0 && course.running) {
    const prevTraceLen = course.traceLength();
    const advanced = course.advance(plan.stepS);
    if (advanced) {
      frame = advanced;
      newPoints = readTraceSlice ? readTraceSlice(prevTraceLen) : course.traceSlice(prevTraceLen);
      if (newPoints.length > 0) {
        const lastIndex = newPoints.length - 1;
        for (let i = 0; i <= lastIndex; i += 1) {
          const pt = newPoints[i];
          onTracePoint?.(pt);
          const mark = vesselSampleMark(pt.timeS);
          if (mark > markRef.current || (observeUnmarkedFinalPoint && !course.running && i === lastIndex)) {
            markRef.current = Math.max(markRef.current, mark);
            const sample = extractSamples([pt])[0];
            if (sample) observe(sample);
          }
        }
        const latestSample = extractSamples([newPoints[lastIndex]])[0];
        if (latestSample) trackLatest(latestSample);
        if (flushSamples && frame && (course.completed || frame.timeS >= course.durationS - 1e-8)) {
          flushSamples();
        }
      }
    }
  }

  return { frame, stepS: plan.stepS, newPoints };
}

export interface VesselSimulationTopBarConfig {
  title: string;
  subtitle?: string;
  badge?: string;
  className?: string;
}

export interface VesselSimulationChromeProps {
  canvas: ReactNode;
  children?: ReactNode;
  overlays?: ReactNode;
  qualityAttributes?: ReactNode;
  sceneShellName?: string;
  cameraSwitcher?: CameraViewSwitcherProps;
  cameraSwitcherNode?: ReactNode;
  topBar?: VesselSimulationTopBarConfig | null;
}

/**
 * 统一七船仿真页面的外层壳体布局（质量属性锚点、画布、业务停靠区、相机切换栏、顶部信息条与引导浮层）。
 */
export function VesselSimulationChrome({
  canvas,
  children,
  overlays,
  qualityAttributes,
  sceneShellName,
  cameraSwitcher,
  cameraSwitcherNode,
  topBar,
}: VesselSimulationChromeProps) {
  return (
    <div
      className={simulationUi.root}
      data-sim-ui
      {...(sceneShellName ? { 'data-scene-shell': sceneShellName } : {})}
    >
      {qualityAttributes ?? <SceneQualityAttributes />}
      {canvas}
      {children}
      {cameraSwitcherNode ?? (
        cameraSwitcher ? (
          <CameraViewSwitcher
            {...cameraSwitcher}
            className={cameraSwitcher.className ?? simulationUi.cameraSwitcherPosition}
          />
        ) : null
      )}
      {topBar ? (
        <SimulationTopBar
          title={topBar.title}
          subtitle={topBar.subtitle}
          badge={topBar.badge}
          className={topBar.className}
        />
      ) : null}
      {overlays}
    </div>
  );
}
