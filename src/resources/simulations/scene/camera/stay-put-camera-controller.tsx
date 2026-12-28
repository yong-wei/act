'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

import { frameVesselIntro, type IntroInsets } from './frame-box';
import { orbitFrameAt, ORBIT_PERIOD_SECONDS, SCENE_CAMERA_SHOTS } from './camera-shots';
import {
  createViewOffsetStore,
  resolveStayPutGoal,
  shouldReanchorOnCameraIdentityChange,
  translateWithShip,
  ZERO_ORBIT_OFFSET,
  type ShotFrame,
} from './stay-put';
import {
  resolveWorldHullClearance,
  sampleSafeLocalTrajectory,
  shipLocalOffsetToWorld,
  worldToShipLocalOffset,
  type VesselHullCollider,
} from './hull-collision-bounds';
import {
  evaluateDirectorTimeline,
  IDLE_DIRECTOR_VISUAL_STATE,
  resolveDirectorShotFrame,
  type DirectorKeyframe,
  type DirectorVisualState,
  type StepDirectorScript,
} from './step-director';

export interface CameraDirectorConfig {
  readonly enabled: boolean;
  /** 纯代码船模是否已完成加载挂载；仅就绪后才开始电影级开场长镜头。 */
  readonly modelReady: boolean;
  /** 仿真是否正在运行：每个步骤首次点击「运行」自动切向动作部件特写。 */
  readonly isRunning: boolean;
  readonly script: StepDirectorScript | null;
  readonly stepKey: string;
  readonly activeEventId?: string | null;
  readonly replaySignal?: number;
  readonly onVisualStateChange?: (state: DirectorVisualState) => void;
  /** 电影级开场长镜头播完或中途跳过时触发一次（供首次进入弹窗引导使用）。 */
  readonly onHeroIntroComplete?: () => void;
}

export interface StayPutCameraControllerProps {
  /** 当前视角：SCENE_CAMERA_SHOTS 的 id、'closeup'（步骤特写）或 'free'。 */
  readonly view: string;
  /** 逐帧采样船舶世界位置。 */
  readonly positionSampler: () => { readonly x: number; readonly z: number };
  /** 逐帧采样航向角（弧度）。 */
  readonly headingSampler: () => number;
  readonly shipLength: number;
  readonly controlsRef: React.RefObject<OrbitControlsImpl | null>;
  readonly enabled?: boolean;
  /** 视角切换过渡时长（秒）。 */
  readonly transitionSeconds?: number;
  /** 显式复位信号：再次点选当前视图时递增，触发清空该视角用户偏移并回到标准机位。 */
  readonly resetSignal?: number;
  /** 船体复合碰撞包络：提供后自动在运镜绕船与手动旋转缩放时防止镜头穿入船体。 */
  readonly hullCollider?: VesselHullCollider | null;
  /** 显式允许进入船体内部（如学生主动打开船壳透视或内部剖视视角）。 */
  readonly allowInterior?: boolean;
  /** 可选科普分步导演运镜脚本（拖拽/滚轮交互立即中断并将控制权交还用户）。 */
  readonly director?: CameraDirectorConfig;
}

interface CameraTransition {
  active: boolean;
  elapsed: number;
  from: ShotFrame;
  to: ShotFrame;
}

const DEFAULT_FOV_DEG = 60;
const EMPTY_INSETS: IntroInsets = { left: 0, right: 0, top: 0, bottom: 0 };
const INTRO_EDGES = ['left', 'right', 'top', 'bottom'] as const;
function measureIntroInsets(canvas: HTMLCanvasElement, shell: Element): IntroInsets {
  const view = canvas.getBoundingClientRect();
  if (view.width <= 0 || view.height <= 0) return EMPTY_INSETS;
  const rect = (selector: string) => shell.querySelector(selector)?.getBoundingClientRect();
  const left = rect('[data-simulation-local-panel="left"]');
  const right = rect('[data-simulation-local-panel="right"]');
  const top = rect('[data-simulation-mission-tracker]');
  const hint = rect('[data-simulation-local-hint-strip]');
  const bottom = hint?.height ? hint : rect('[data-simulation-local-bottom-tool-strip="camera-controls"]');
  // 窄屏打开的上下浮层不占用横向视野。
  return {
    left: left?.width && left.width < view.width / 2 ? Math.max(0, (left.right - view.left) / view.width) : 0,
    right: right?.width && right.width < view.width / 2 ? Math.max(0, (view.right - right.left) / view.width) : 0,
    top: top?.height ? THREE.MathUtils.clamp((top.bottom - view.top) / view.height, 0, 0.35) : 0,
    bottom: bottom?.height ? THREE.MathUtils.clamp((view.bottom - bottom.top) / view.height, 0, 0.4) : 0,
  };
}
const RETURN_TO_STANDARD_SHOT: DirectorKeyframe = {
  durationSec: 1.75,
  holdSec: 0,
  fovDeg: DEFAULT_FOV_DEG,
  camera: { alongM: 0, acrossM: 0, heightM: 0 },
  target: { alongM: 0, acrossM: 0, heightM: 0 },
  waterCutaway: false,
  hullXRay: false,
  focusHighlightKey: null,
  returnToStandard: true,
};

const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(t, 1), 3);

function applyCameraFov(camera: THREE.Camera, fovDeg: number) {
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fovDeg) > 0.05) {
    camera.fov = fovDeg;
    camera.updateProjectionMatrix();
  }
}

/**
 * 停留语义相机控制器 + 科普导演串联播放器：
 * - 交互结束后不主动回拉；各视角偏移跨模式切换保留；
 * - 首入等待模型就绪后播放唯一电影级宏观开场，结束后顺滑汇入跟船视角并通知引导系统；
 * - 切步保持安稳，点「运行」时才推向正在运动的执行器，支持串联事件动画并自动回归标准视角；
 * - 随时响应 `view === 'closeup'`（步骤自动匹配特写）且鼠标拖拽/滚轮立即中断交权。
 */
export function StayPutCameraController({
  view,
  positionSampler,
  headingSampler,
  shipLength,
  controlsRef,
  enabled = true,
  transitionSeconds = 0.7,
  resetSignal = 0,
  hullCollider = null,
  allowInterior = false,
  director,
}: StayPutCameraControllerProps) {
  const { camera, gl, size } = useThree();
  const introInsets = useRef({ ...EMPTY_INSETS });
  const insetGoal = useRef(EMPTY_INSETS);
  const store = useMemo(() => createViewOffsetStore(), []);
  const transitionRef = useRef<CameraTransition>({
    active: false,
    elapsed: 0,
    from: null as unknown as ShotFrame,
    to: null as unknown as ShotFrame,
  });
  const prevViewRef = useRef(view);
  const prevBaseTargetRef = useRef<THREE.Vector3 | null>(null);
  const prevResetSignalRef = useRef(resetSignal);
  const orbitAzimuthRef = useRef(0);
  const initializedRef = useRef(false);
  const anchoredCameraRef = useRef<THREE.Camera | null>(null);
  const pointerActiveRef = useRef(false);
  const interactingRef = useRef(false);
  const wasInteractingRef = useRef(false);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const viewRef = useRef(view);
  viewRef.current = view;
  const directorRef = useRef(director);
  directorRef.current = director;

  const directorStateRef = useRef<{
    phase:
      | 'waiting_model'
      | 'hero'
      | 'idle'
      | 'playing'
      | 'holding_run'
      | 'returning'
      | 'interrupted'
      | 'done';
    heroCompleted: boolean;
    heroReturnAt: number;
    keyframes: readonly DirectorKeyframe[];
    holdKeyframe: DirectorKeyframe | null;
    elapsedSec: number;
    startFrame: ShotFrame | null;
    startFovDeg: number;
    currentFovDeg: number;
    lastStepKey: string;
    runPlayedForStepKey: string;
    lastIsRunning: boolean;
    lastEventId: string | null;
    lastReplaySignal: number;
    lastVisualKey: string;
  }>({
    phase: 'idle',
    heroCompleted: false,
    heroReturnAt: 0,
    keyframes: [],
    holdKeyframe: null,
    elapsedSec: 0,
    startFrame: null,
    startFovDeg: DEFAULT_FOV_DEG,
    currentFovDeg: DEFAULT_FOV_DEG,
    lastStepKey: '',
    runPlayedForStepKey: '',
    lastIsRunning: false,
    lastEventId: null,
    lastReplaySignal: 0,
    lastVisualKey: '',
  });

  const emitDirectorVisual = useCallback((next: DirectorVisualState) => {
    const focus = next.waterCutawayFocusOffset;
    const key = [
      next.active ? 1 : 0,
      next.waterCutaway ? 1 : 0,
      next.hullXRay ? 1 : 0,
      next.waterCutawayRadiusM ?? '',
      focus ? `${focus.alongM},${focus.acrossM}` : '',
      next.focusHighlightKey ?? '',
    ].join('|');
    if (directorStateRef.current.lastVisualKey !== key) {
      directorStateRef.current.lastVisualKey = key;
      directorRef.current?.onVisualStateChange?.(next);
    }
  }, []);

  const notifyHeroCompleteOnce = useCallback(() => {
    const dState = directorStateRef.current;
    if (dState.heroCompleted) return;
    dState.heroCompleted = true;
    directorRef.current?.onHeroIntroComplete?.();
  }, []);

  const interruptDirector = useCallback(() => {
    const dState = directorStateRef.current;
    if (
      dState.phase === 'playing' ||
      dState.phase === 'hero' ||
      dState.phase === 'holding_run' ||
      dState.phase === 'returning'
    ) {
      const wasHero = dState.phase === 'hero';
      dState.phase = 'interrupted';
      dState.keyframes = [];
      dState.holdKeyframe = null;
      applyCameraFov(camera, DEFAULT_FOV_DEG);
      dState.currentFovDeg = DEFAULT_FOV_DEG;
      const closeup = viewRef.current === 'closeup' ? directorRef.current?.script?.closeupShot : null;
      if (closeup) {
        emitDirectorVisual({
          active: false,
          waterCutaway: Boolean(closeup.waterCutaway),
          waterCutawayFocusOffset: closeup.waterCutawayFocusOffset,
          waterCutawayRadiusM: closeup.waterCutawayRadiusM,
          hullXRay: Boolean(closeup.hullXRay),
          focusHighlightKey: closeup.focusHighlightKey ?? null,
        });
      } else {
        emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
      }
      if (wasHero) notifyHeroCompleteOnce();
    }
  }, [camera, emitDirectorVisual, notifyHeroCompleteOnce]);

  const computeStandardShotFrame = useCallback(
    (ship: { readonly x: number; readonly z: number }, headingRad: number): ShotFrame => {
      const activeView = viewRef.current;
      if (activeView === 'closeup' && directorRef.current?.script?.closeupShot) {
        return resolveDirectorShotFrame(directorRef.current.script.closeupShot, ship, headingRad);
      }
      const presetKey = (activeView in SCENE_CAMERA_SHOTS ? activeView : 'chase') as keyof typeof SCENE_CAMERA_SHOTS;
      return SCENE_CAMERA_SHOTS[presetKey].frame({
        shipX: ship.x,
        shipZ: ship.z,
        headingRad,
        shipLength,
      });
    },
    [shipLength],
  );

  // 自由视角阻尼手感。
  useEffect(() => {
    const controls = controlsRef.current;
    if (!enabled || !controls) return;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
  }, [controlsRef, enabled, view]);

  // 指针与滚轮交互追踪：立即中止导演队列，鼠标控制权永远第一。
  useEffect(() => {
    if (!enabled) return;
    const domElement = gl.domElement;
    const handlePointerDown = () => {
      pointerActiveRef.current = true;
      interactingRef.current = true;
      wasInteractingRef.current = true;
      interruptDirector();
    };
    const handlePointerUp = () => {
      pointerActiveRef.current = false;
      interactingRef.current = false;
    };
    const handleWheel = () => {
      interactingRef.current = true;
      wasInteractingRef.current = true;
      interruptDirector();
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = setTimeout(() => {
        interactingRef.current = false;
      }, 240);
    };
    domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    domElement.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      domElement.removeEventListener('wheel', handleWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [enabled, gl, interruptDirector]);

  // 视角切换：预设视角与步骤特写均平滑过渡，切换视图即让出自动导演控制。
  useEffect(() => {
    if (!enabled || prevViewRef.current === view) return;
    prevViewRef.current = view;
    interruptDirector();

    const ship = positionSampler();
    const headingRad = headingSampler();
    const isPresetOrCloseup = view in SCENE_CAMERA_SHOTS || (view === 'closeup' && Boolean(directorRef.current?.script?.closeupShot));
    if (!isPresetOrCloseup) {
      emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
      return;
    }

    const base =
      view === 'closeup' && directorRef.current?.script?.closeupShot
        ? resolveDirectorShotFrame(directorRef.current.script.closeupShot, ship, headingRad)
        : SCENE_CAMERA_SHOTS[view as keyof typeof SCENE_CAMERA_SHOTS].frame({
            shipX: ship.x,
            shipZ: ship.z,
            headingRad,
            shipLength,
          });
    if (view === 'orbit') {
      orbitAzimuthRef.current = Math.atan2(base.position.z - ship.z, base.position.x - ship.x);
    }
    const controls = controlsRef.current;
    transitionRef.current = {
      active: true,
      elapsed: 0,
      from: {
        position: camera.position.clone(),
        target: controls ? controls.target.clone() : base.target.clone(),
      },
      to: resolveStayPutGoal(base, store.get(view)),
    };
    prevBaseTargetRef.current = null;
    if (view === 'closeup' && directorRef.current?.script?.closeupShot) {
      const c = directorRef.current.script.closeupShot;
      emitDirectorVisual({
        active: false,
        waterCutaway: Boolean(c.waterCutaway),
        waterCutawayFocusOffset: c.waterCutawayFocusOffset,
        waterCutawayRadiusM: c.waterCutawayRadiusM,
        hullXRay: Boolean(c.hullXRay),
        focusHighlightKey: c.focusHighlightKey ?? null,
      });
    } else {
      emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
    }
  }, [view, enabled, camera, controlsRef, positionSampler, headingSampler, shipLength, store, interruptDirector, emitDirectorVisual]);

  // 显式复位：再次点选当前视图清空偏移并返回。
  useEffect(() => {
    if (!enabled || prevResetSignalRef.current === resetSignal) return;
    prevResetSignalRef.current = resetSignal;
    interruptDirector();
    const isPresetOrCloseup = view in SCENE_CAMERA_SHOTS || (view === 'closeup' && Boolean(directorRef.current?.script?.closeupShot));
    if (!isPresetOrCloseup) return;
    store.clear(view);
    const ship = positionSampler();
    const headingRad = headingSampler();
    const base =
      view === 'closeup' && directorRef.current?.script?.closeupShot
        ? resolveDirectorShotFrame(directorRef.current.script.closeupShot, ship, headingRad)
        : SCENE_CAMERA_SHOTS[view as keyof typeof SCENE_CAMERA_SHOTS].frame({
            shipX: ship.x,
            shipZ: ship.z,
            headingRad,
            shipLength,
          });
    if (view === 'orbit') {
      orbitAzimuthRef.current = Math.atan2(base.position.z - ship.z, base.position.x - ship.x);
    }
    const controls = controlsRef.current;
    transitionRef.current = {
      active: true,
      elapsed: 0,
      from: {
        position: camera.position.clone(),
        target: controls ? controls.target.clone() : base.target.clone(),
      },
      to: base,
    };
    prevBaseTargetRef.current = null;
  }, [resetSignal, enabled, view, camera, controlsRef, positionSampler, headingSampler, shipLength, store, interruptDirector]);

  const directorEnabled = Boolean(director?.enabled && director?.script);
  const directorModelReady = Boolean(director?.modelReady);

  // 只在开场、尺寸变化及收放面板时读布局。用户接管镜头后不再调整。
  useEffect(() => {
    const canvas = gl.domElement;
    const shell = canvas.closest?.('[data-simulation-local-workspace]') ?? canvas.closest?.('[data-sim-ui]');
    if (!shell || !enabled || !directorEnabled || directorStateRef.current.heroCompleted) return;
    const measure = () => {
      if (!directorStateRef.current.heroCompleted) insetGoal.current = measureIntroInsets(canvas, shell);
    };
    measure();
    Object.assign(introInsets.current, insetGoal.current);
    let handle = 0;
    const onToggle = (event: Event) => {
      if (directorStateRef.current.heroCompleted || !(event.target instanceof Element)) return;
      if (!event.target.closest('[data-simulation-panel-collapse-button], [data-simulation-panel-restore-handle], [data-simulation-local-hint-strip]')) return;
      cancelAnimationFrame(handle);
      handle = requestAnimationFrame(measure);
    };
    shell.addEventListener('click', onToggle, true);
    return () => {
      shell.removeEventListener('click', onToggle, true);
      cancelAnimationFrame(handle);
    };
  }, [gl, enabled, directorEnabled, directorModelReady, size.width, size.height]);
  const directorIsRunning = Boolean(director?.isRunning);
  const directorStepKey = director?.stepKey ?? '';
  const directorReplaySignal = director?.replaySignal ?? 0;
  const directorEventId = director?.activeEventId ?? null;

  // 导演编排生命周期：
  // 1) 首入等待 modelReady -> 播一次电影级宏观开场大片并回归跟船，随后弹出首次功能引导；
  // 2) 切换步骤 -> 安稳保持，若处于 closeup 视图则平滑更新到新步骤对应部件机位；
  // 3) 点击运行 / 重播 -> 推向动作部件，触发事件则无缝串联至下一部件，最后平滑回标准视图。
  useEffect(() => {
    const dState = directorStateRef.current;
    const script = director?.script;

    if (!enabled || !directorEnabled || !script) {
      if (
        dState.phase === 'playing' ||
        dState.phase === 'hero' ||
        dState.phase === 'waiting_model' ||
        dState.phase === 'holding_run' ||
        dState.phase === 'returning'
      ) {
        dState.phase = 'idle';
        dState.keyframes = [];
        dState.holdKeyframe = null;
        applyCameraFov(camera, DEFAULT_FOV_DEG);
        dState.currentFovDeg = DEFAULT_FOV_DEG;
        emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
      }
      if (directorModelReady && !dState.heroCompleted) {
        notifyHeroCompleteOnce();
      }
      dState.lastStepKey = directorStepKey;
      dState.lastIsRunning = directorIsRunning;
      dState.lastReplaySignal = directorReplaySignal;
      dState.lastEventId = directorEventId;
      return;
    }

    const controls = controlsRef.current;
    const currentShip = positionSampler();
    const currentHeading = headingSampler();
    const currentFallbackTarget = controls
      ? controls.target.clone()
      : new THREE.Vector3(currentShip.x, 0, currentShip.z);

    // 1) 开场大片门控：等待模型就绪后立即无缝开镜（仅播一次）
    if (!dState.heroCompleted) {
      if (!directorModelReady) {
        dState.phase = 'waiting_model';
        const firstHero = script.heroIntroShots[0];
        if (firstHero) {
          const initialFrame = frameVesselIntro(
            resolveDirectorShotFrame(firstHero, currentShip, currentHeading), hullCollider, currentShip, currentHeading,
            firstHero.fovDeg ?? DEFAULT_FOV_DEG, (camera as THREE.PerspectiveCamera).aspect, firstHero.waterCutaway,
            1, introInsets.current,
          );
          camera.position.copy(initialFrame.position);
          camera.lookAt(initialFrame.target);
          applyCameraFov(camera, firstHero.fovDeg ?? DEFAULT_FOV_DEG);
          dState.currentFovDeg = firstHero.fovDeg ?? DEFAULT_FOV_DEG;
          if (controls) {
            controls.target.copy(initialFrame.target);
            controls.update();
          }
          initializedRef.current = true;
        }
        dState.lastStepKey = directorStepKey;
        dState.lastReplaySignal = directorReplaySignal;
        dState.lastEventId = directorEventId;
        dState.lastIsRunning = directorIsRunning;
        return;
      }

      if (dState.phase !== 'hero') {
        const firstHero = script.heroIntroShots[0];
        const restHero = script.heroIntroShots.slice(1);
        const heroSequence = [...restHero, RETURN_TO_STANDARD_SHOT];
        const startFrame = firstHero
          ? resolveDirectorShotFrame(firstHero, currentShip, currentHeading)
          : { position: camera.position.clone(), target: currentFallbackTarget };
        dState.phase = 'hero';
        dState.elapsedSec = 0;
        dState.keyframes = heroSequence;
        dState.heroReturnAt = restHero.reduce(
          (sum, k) => sum + Math.max(0.2, k.durationSec) + Math.max(0, k.holdSec ?? 0), 0,
        );
        dState.startFrame = startFrame;
        dState.startFovDeg = firstHero?.fovDeg ?? dState.currentFovDeg;
        transitionRef.current.active = false;
        dState.lastStepKey = directorStepKey;
        dState.lastReplaySignal = directorReplaySignal;
        dState.lastEventId = directorEventId;
        dState.lastIsRunning = directorIsRunning;
        return;
      }
    }

    const stepChanged = directorStepKey !== dState.lastStepKey;
    const replayTriggered = directorReplaySignal !== dState.lastReplaySignal;
    const runEdge = directorIsRunning && !dState.lastIsRunning;
    const stopEdge = !directorIsRunning && dState.lastIsRunning;
    const eventBeat = directorEventId ? script.eventBeats?.[directorEventId] : undefined;
    const eventTriggered =
      Boolean(directorEventId) && directorEventId !== dState.lastEventId && Boolean(eventBeat);

    dState.lastStepKey = directorStepKey;
    dState.lastIsRunning = directorIsRunning;
    dState.lastReplaySignal = directorReplaySignal;
    dState.lastEventId = directorEventId;

    if (stepChanged) {
      if (dState.phase === 'hero') {
        notifyHeroCompleteOnce();
      }
      if (
        dState.phase === 'playing' ||
        dState.phase === 'hero' ||
        dState.phase === 'holding_run' ||
        dState.phase === 'returning'
      ) {
        dState.phase = 'idle';
        dState.keyframes = [];
        dState.holdKeyframe = null;
        applyCameraFov(camera, DEFAULT_FOV_DEG);
        dState.currentFovDeg = DEFAULT_FOV_DEG;
      }
      dState.runPlayedForStepKey = '';
      if (viewRef.current === 'closeup' && script.closeupShot) {
        const c = script.closeupShot;
        const base = resolveDirectorShotFrame(c, currentShip, currentHeading);
        transitionRef.current = {
          active: true,
          elapsed: 0,
          from: { position: camera.position.clone(), target: currentFallbackTarget },
          to: resolveStayPutGoal(base, store.get('closeup')),
        };
        emitDirectorVisual({
          active: false,
          waterCutaway: Boolean(c.waterCutaway),
          waterCutawayFocusOffset: c.waterCutawayFocusOffset,
          waterCutawayRadiusM: c.waterCutawayRadiusM,
          hullXRay: Boolean(c.hullXRay),
          focusHighlightKey: c.focusHighlightKey ?? null,
        });
      } else {
        emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
      }
      return;
    }

    // 重播按钮 / 本步点击运行：推向当前步骤运动部件特写；运行期间停留在活动部件下，停止后再回标准视角
    const firstRunInStep = runEdge && dState.runPlayedForStepKey !== directorStepKey;
    if (replayTriggered || firstRunInStep) {
      if (dState.phase === 'hero') {
        notifyHeroCompleteOnce();
      }
      const sequence: DirectorKeyframe[] = [...script.runShots];
      if (eventTriggered && eventBeat && eventBeat.length > 0) {
        sequence.push(...eventBeat);
      }
      if (!directorIsRunning) {
        sequence.push(RETURN_TO_STANDARD_SHOT);
      }
      if (firstRunInStep || directorIsRunning) {
        dState.runPlayedForStepKey = directorStepKey;
      }
      dState.phase = 'playing';
      dState.elapsedSec = 0;
      dState.holdKeyframe = null;
      dState.keyframes = sequence;
      dState.startFrame = { position: camera.position.clone(), target: currentFallbackTarget };
      dState.startFovDeg = dState.currentFovDeg;
      transitionRef.current.active = false;
      return;
    }

    // 运行期新触发故障/达标事件：从当前相机实时位置无缝接续事件分镜，运行期间停留在末尾部件视角
    if (
      eventTriggered &&
      eventBeat &&
      eventBeat.length > 0 &&
      dState.phase !== 'interrupted' &&
      !interactingRef.current &&
      !pointerActiveRef.current
    ) {
      if (dState.phase === 'hero') {
        notifyHeroCompleteOnce();
      }
      dState.phase = 'playing';
      dState.elapsedSec = 0;
      dState.holdKeyframe = null;
      dState.keyframes = directorIsRunning ? [...eventBeat] : [...eventBeat, RETURN_TO_STANDARD_SHOT];
      dState.startFrame = { position: camera.position.clone(), target: currentFallbackTarget };
      dState.startFovDeg = dState.currentFovDeg;
      transitionRef.current.active = false;
      return;
    }

    // 运行结束边沿：若未被打断且正处于部件特写或运镜中，平滑回切到标准跟船/设定视角
    if (stopEdge && (dState.phase === 'holding_run' || dState.phase === 'playing')) {
      dState.phase = 'returning';
      dState.elapsedSec = 0;
      dState.holdKeyframe = null;
      dState.keyframes = [RETURN_TO_STANDARD_SHOT];
      dState.startFrame = { position: camera.position.clone(), target: currentFallbackTarget };
      dState.startFovDeg = dState.currentFovDeg;
      dState.runPlayedForStepKey = '';
      transitionRef.current.active = false;
    }
  }, [
    enabled,
    directorEnabled,
    hullCollider,
    directorModelReady,
    directorIsRunning,
    director?.script,
    directorStepKey,
    directorReplaySignal,
    directorEventId,
    camera,
    controlsRef,
    positionSampler,
    headingSampler,
    store,
    emitDirectorVisual,
    notifyHeroCompleteOnce,
  ]);

  useFrame((state, delta) => {
    if (!enabled) return;
    const isCloseup = view === 'closeup' && Boolean(directorRef.current?.script?.closeupShot);
    const isPresetView = view in SCENE_CAMERA_SHOTS || isCloseup;
    const effectiveAllowInterior =
      Boolean(allowInterior) || (isCloseup && Boolean(directorRef.current?.script?.closeupShot?.allowInterior));
    const activeCollider = effectiveAllowInterior ? null : hullCollider;
    if (
      shouldReanchorOnCameraIdentityChange({
        previousCamera: anchoredCameraRef.current,
        currentCamera: camera,
        initialized: initializedRef.current,
        isPresetView,
      })
    ) {
      initializedRef.current = false;
      prevBaseTargetRef.current = null;
    }
    anchoredCameraRef.current = camera;
    const controls = controlsRef.current;
    const ship = positionSampler();
    const headingRad = headingSampler();
    const dState = directorStateRef.current;
    const movingCamera = dState.phase === 'hero' || dState.phase === 'playing' || dState.phase === 'returning'
      || transitionRef.current.active;
    if (movingCamera && state.frameloop === 'demand' && document.visibilityState === 'visible') {
      state.invalidate();
    }

    if (dState.phase === 'waiting_model') {
      return;
    }

    if (
      dState.phase === 'holding_run' &&
      dState.holdKeyframe &&
      directorRef.current?.enabled
    ) {
      const holdKf = dState.holdKeyframe;
      const holdFrame = holdKf.returnToStandard
        ? computeStandardShotFrame(ship, headingRad)
        : resolveDirectorShotFrame(holdKf, ship, headingRad);
      const safeHoldPos =
        activeCollider && !holdKf.allowInterior
          ? resolveWorldHullClearance(activeCollider, holdFrame.position, ship, headingRad).position
          : holdFrame.position;
      const holdFov = holdKf.fovDeg ?? DEFAULT_FOV_DEG;
      camera.position.copy(safeHoldPos);
      applyCameraFov(camera, holdFov);
      dState.currentFovDeg = holdFov;
      if (controls) {
        controls.target.copy(holdFrame.target);
        controls.update();
      } else {
        camera.lookAt(holdFrame.target);
      }
      initializedRef.current = true;
      wasInteractingRef.current = false;
      if (isPresetView) {
        prevBaseTargetRef.current = computeStandardShotFrame(ship, headingRad).target.clone();
      }
      emitDirectorVisual({
        active: true,
        waterCutaway: Boolean(holdKf.waterCutaway),
        waterCutawayFocusOffset: holdKf.waterCutawayFocusOffset,
        waterCutawayRadiusM: holdKf.waterCutawayRadiusM,
        hullXRay: Boolean(holdKf.hullXRay),
        focusHighlightKey: holdKf.focusHighlightKey ?? null,
        fovDeg: holdFov,
        allowInterior: Boolean(holdKf.allowInterior),
      });
      return;
    }

    if (
      (dState.phase === 'playing' || dState.phase === 'hero' || dState.phase === 'returning') &&
      dState.startFrame &&
      dState.keyframes.length > 0 &&
      directorRef.current?.enabled
    ) {
      const wasHero = dState.phase === 'hero';
      const wasPlaying = dState.phase === 'playing';
      dState.elapsedSec += Math.min(Math.max(delta, 0), 0.05);
      const result = evaluateDirectorTimeline({
        keyframes: dState.keyframes,
        elapsedSec: dState.elapsedSec,
        startFrame: dState.startFrame,
        startFovDeg: dState.startFovDeg,
        shipPos: ship,
        headingSceneRad: headingRad,
        resolveStandardFrame: () => computeStandardShotFrame(ship, headingRad),
        hullCollider: activeCollider,
      });
      const returnTime = Math.max(0, dState.elapsedSec - dState.heroReturnAt);
      const insets = introInsets.current;
      if (wasHero) {
        for (const side of INTRO_EDGES) {
          insets[side] = THREE.MathUtils.damp(insets[side], insetGoal.current[side], 10, delta);
        }
      }
      const frame = wasHero ? frameVesselIntro(
        result.frame, hullCollider, ship, headingRad, result.visual.fovDeg ?? DEFAULT_FOV_DEG,
        (camera as THREE.PerspectiveCamera).aspect, result.visual.waterCutaway,
        1 - easeOutCubic(returnTime / RETURN_TO_STANDARD_SHOT.durationSec), insets,
      ) : result.frame;
      camera.position.copy(frame.position);
      applyCameraFov(camera, result.visual.fovDeg ?? DEFAULT_FOV_DEG);
      dState.currentFovDeg = result.visual.fovDeg ?? DEFAULT_FOV_DEG;
      if (controls) {
        controls.target.copy(frame.target);
        controls.update();
      } else {
        camera.lookAt(frame.target);
      }
      initializedRef.current = true;
      wasInteractingRef.current = false;
      if (isPresetView) {
        prevBaseTargetRef.current = computeStandardShotFrame(ship, headingRad).target.clone();
      }
      emitDirectorVisual(result.visual);
      if (result.completed) {
        const lastKf = dState.keyframes[dState.keyframes.length - 1] ?? null;
        if (wasPlaying && lastKf && !lastKf.returnToStandard) {
          if (directorRef.current?.isRunning) {
            dState.phase = 'holding_run';
            dState.holdKeyframe = lastKf;
            dState.keyframes = [];
            return;
          }
          dState.phase = 'returning';
          dState.holdKeyframe = null;
          dState.elapsedSec = 0;
          dState.keyframes = [RETURN_TO_STANDARD_SHOT];
          dState.startFrame = {
            position: camera.position.clone(),
            target: controls ? controls.target.clone() : result.frame.target.clone(),
          };
          dState.startFovDeg = dState.currentFovDeg;
          dState.runPlayedForStepKey = '';
          return;
        }
        dState.phase = 'done';
        dState.keyframes = [];
        dState.holdKeyframe = null;
        applyCameraFov(camera, DEFAULT_FOV_DEG);
        dState.currentFovDeg = DEFAULT_FOV_DEG;
        if (wasHero) {
          notifyHeroCompleteOnce();
        }
        if (isCloseup && directorRef.current?.script?.closeupShot) {
          const c = directorRef.current.script.closeupShot;
          emitDirectorVisual({
            active: false,
            waterCutaway: Boolean(c.waterCutaway),
            waterCutawayFocusOffset: c.waterCutawayFocusOffset,
            waterCutawayRadiusM: c.waterCutawayRadiusM,
            hullXRay: Boolean(c.hullXRay),
            focusHighlightKey: c.focusHighlightKey ?? null,
          });
        } else {
          emitDirectorVisual(IDLE_DIRECTOR_VISUAL_STATE);
        }
      }
      return;
    }

    // 视图切换过渡动画（有碰撞包络且未允许穿入内部时自动沿绕船安全曲线滑行）
    const transition = transitionRef.current;
    if (transition.active) {
      transition.elapsed += delta;
      const t = easeOutCubic(transition.elapsed / transitionSeconds);
      if (activeCollider) {
        const fromLocal = worldToShipLocalOffset(transition.from.position, ship, headingRad);
        const toLocal = worldToShipLocalOffset(transition.to.position, ship, headingRad);
        const safeLocal = sampleSafeLocalTrajectory(fromLocal, toLocal, t, activeCollider);
        camera.position.copy(shipLocalOffsetToWorld(ship, headingRad, safeLocal));
      } else {
        camera.position.lerpVectors(transition.from.position, transition.to.position, t);
      }
      if (controls) {
        controls.target.lerpVectors(transition.from.target, transition.to.target, t);
        controls.update();
      }
      if (transition.elapsed >= transitionSeconds) {
        transition.active = false;
        camera.lookAt(transition.to.target);
        if (isPresetView) {
          prevBaseTargetRef.current = computeStandardShotFrame(ship, headingRad).target.clone();
        }
      }
      return;
    }

    if (!isPresetView) {
      if (activeCollider) {
        const cleared = resolveWorldHullClearance(activeCollider, camera.position, ship, headingRad);
        if (cleared.adjusted) {
          camera.position.copy(cleared.position);
          if (controls) {
            camera.lookAt(controls.target);
          }
        }
      }
      return;
    }

    if (view === 'orbit' && initializedRef.current && !(directorRef.current?.enabled && dState.phase !== 'idle')) {
      const hasUserOffset = store.get('orbit') !== ZERO_ORBIT_OFFSET;
      if (!hasUserOffset && !interactingRef.current && !pointerActiveRef.current && !wasInteractingRef.current) {
        orbitAzimuthRef.current += (delta * Math.PI * 2) / ORBIT_PERIOD_SECONDS;
        const orbitCenter = new THREE.Vector3(ship.x, 0, ship.z);
        const frame = orbitFrameAt(orbitCenter, orbitAzimuthRef.current, shipLength);
        const safeOrbitPos = activeCollider
          ? resolveWorldHullClearance(activeCollider, frame.position, ship, headingRad).position
          : frame.position;
        camera.position.copy(safeOrbitPos);
        if (controls) {
          controls.target.copy(frame.target);
          controls.update();
        } else {
          camera.lookAt(frame.target);
        }
        prevBaseTargetRef.current = frame.target.clone();
        return;
      }
    }

    const base =
      isCloseup && directorRef.current?.script?.closeupShot
        ? resolveDirectorShotFrame(directorRef.current.script.closeupShot, ship, headingRad)
        : SCENE_CAMERA_SHOTS[view as keyof typeof SCENE_CAMERA_SHOTS].frame({
            shipX: ship.x,
            shipZ: ship.z,
            headingRad,
            shipLength,
          });

    // 首次进入（未开导演开场时）：直接落位预设。
    if (!initializedRef.current) {
      const goal = resolveStayPutGoal(base, store.get(view));
      const safeGoalPos = activeCollider
        ? resolveWorldHullClearance(activeCollider, goal.position, ship, headingRad).position
        : goal.position;
      camera.position.copy(safeGoalPos);
      camera.lookAt(goal.target);
      if (controls) {
        controls.target.copy(goal.target);
        controls.update();
      }
      prevBaseTargetRef.current = base.target.clone();
      initializedRef.current = true;
      return;
    }

    if (!controls) return;

    const previousTarget = prevBaseTargetRef.current;
    if (previousTarget) {
      const shipDelta = base.target.clone().sub(previousTarget);
      if (shipDelta.lengthSq() > 1e-8) {
        const moved = translateWithShip(
          { position: camera.position, target: controls.target },
          shipDelta,
        );
        camera.position.copy(moved.position);
        controls.target.copy(moved.target);
      }
    }
    prevBaseTargetRef.current = base.target.clone();

    controls.update();
    if (activeCollider) {
      const cleared = resolveWorldHullClearance(activeCollider, camera.position, ship, headingRad);
      if (cleared.adjusted) {
        camera.position.copy(cleared.position);
        camera.lookAt(controls.target);
      }
    }
    if (!interactingRef.current && !pointerActiveRef.current && wasInteractingRef.current) {
      wasInteractingRef.current = false;
      store.capture(view, base, camera.position, controls.target);
    }
  });

  return null;
}
