'use client';
import { MarineGrid as Grid } from '../scene/lines/marine-grid';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

/**
 * LNG 船仿真组件
 * 长恒系列 LNG 运输船 - 带时滞和液货晃荡的高保真仿真
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Compass, Crosshair, Video, Orbit, ArrowDownFromLine, Droplets, Timer } from 'lucide-react';
import { MarineCanvas } from '../scene/marine-canvas';
import { MarineWater } from '../scene/water/marine-water';
import { UnderwaterAtmosphere } from '../scene/water/underwater-atmosphere';
import { resolveExperimentWaveVisual, type ExperimentWaveVisual } from '../scene/water/experiment-wave-sync';
import {
  resolveBerthTargetRingPosition,
  resolveStepVisualLinkage,
  type BerthRingVisualState,
} from '../scene';
import { SimulationClock } from '@/lib/simulation';
import { VersionedFleetShip, type FleetShipLivePose } from '@/resources/simulations/components/versioned-fleet-ship';
import type { BindingTelemetrySource } from '@/resources/simulations/components/semantic-bindings-rig';
import { RightClickFreeModeBridge } from '../components/camera-controller';
import {
  IDLE_DIRECTOR_VISUAL_STATE,
  SCENE_CAMERA_SHOTS,
  StayPutCameraController,
  getStepDirectorScript,
  getVesselHullCollider,
  resolveShipLocalWorldPoint,
  type DirectorVisualState,
} from '../scene/camera';
import {
  ONBOARDING_STORAGE_KEY,
  SimulationOnboardingBridge,
  shouldShowOnboardingTour,
} from '../components/simulation-onboarding-tour';
import { CameraViewSwitcher } from '../components/camera-view-switcher';
import { ModelLoadingPlaceholder } from '../components/model-loading-placeholder';
import { SimulationTopBar, SimulationAssessmentPanel, simulationUi } from '../components/simulation-ui';
import {
  SimNotice,
  SimPanelSection,
  SimPanelStack,
  SimReadout,
  SimReadoutGrid,
  SimStatusStrip,
  simToneForMagnitude,
  type SimRunState,
} from '../components/simulation-panels';
import { useSimulationSceneTheme, simulationScenePalette, type SimulationSceneTheme } from '../components/simulation-theme';
import {
  EnvironmentScene,
  MARINE_SCENE_LAYOUTS,
  MarineSceneLayoutObjects,
  SceneEnvironmentProvider,
  useEnvironmentWaterColors,
} from '../scene/environment';
import {
  SceneSoundscapeProvider,
  SoundscapeAmbienceDriver,
} from '../scene/audio';
import {
  nedHeadingToLocalYawRad,
  TeachingAnnotationsProvider,
  useTeachingAnnotations,
} from '../scene/annotations';
import {
  SceneQualityDriver,
  SceneQualityProvider,
  useSceneQuality,
  MarinePerformanceEvidenceProbe,
} from '../scene/quality';
import { ScenePostEffects } from '../scene/post';
import { lngChanghengSceneVisual } from '../profiles/lng-changheng-scene';
import { platformHeadingToSceneRad } from '../scene/heading';
import { WaterHuggingLine } from '../scene/lines';

import type {
  ControlMode,
  Vector2,
} from '../core/types';
import { lngCourseExperiment as lngExperiment, lngCourseTraceSamples } from '../experiments/lng-experiment';
import { LngCourseControls } from '../experiments/lng-course-controls';
import type { VesselSessionFrame, VesselFineStepMetrics } from '@/lib/control-engine/vessel-session';
import { vesselSampleMark } from './vessel-experiment';
import { VesselCourseEvidencePanel, VesselExperimentDocks } from './vessel-experiment-panels';
import { useVesselExperiment } from './use-vessel-experiment';
import { toRadians, LNG_CHANGHENG_PARAMS } from '../core/constants';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  getSimulationDeltaFromMilliseconds,
  planAdaptiveBatchStep,
} from '../lib/simulation-timing';

// ============ 类型定义 ============

interface LNGSimulationState {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  time: number;
  position: Vector2;
  heading: number;
  yawRate: number;
  rudder: number;
  speed: number;
  sloshHeightM: number;
  liquidWithinDomain: boolean;
  liquidDepthM: number;
  rollRad: number;
  pitchRad: number;
  heaveM: number;
  draftM: number;
  shaftRpm: number;
  referenceRpm: number;
  bowDistanceM: number | null;
  targetHeading: number;
  controlMode: ControlMode;
  smithEnabled: boolean;
  seaState: number;
  lngMetrics?: VesselFineStepMetrics['lng'];
}

// ============ LNG 船模型组件 ============

function LNGShipModel(props: {
  position: Vector2;
  heading: number;
  rollRad: number;
  pitchRad: number;
  heaveM: number;
  draftM: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  poseRef?: React.MutableRefObject<FleetShipLivePose | null>;
  resetToken: number;
}) {
  return (
    <group position={[0, 11.5 - props.draftM, 0]}>
    <VersionedFleetShip
      logicalId="lng-carrier"
      simRef={props.simRef}
      poseRef={props.poseRef}
      position={props.position}
      waterY={props.heaveM}
      headingRad={props.heading}
      extraEuler={{ x: props.pitchRad, z: props.rollRad }}
      sceneLengthMeters={299}
      resetToken={props.resetToken}
      hullXRay={props.hullXRay}
      allowTeachingInternals
      focusHighlightKey={props.focusHighlightKey}
      onMountedUrl={() => props.onModelReady?.()}
      legacyYawOffsetRad={-Math.PI / 2}
      fallbackDraftMeters={LNG_CHANGHENG_PARAMS.DRAFT}
    />
    </group>
  );
}

// ============ 航迹线组件 ============

function TrajectoryLine({ points, waterOriginSampler, }: { points: Vector2[]; waterOriginSampler?: () => { x: number; z: number } }) {
  if (points.length < 2) return null;
  return <WaterHuggingLine points={points} waterOriginSampler={waterOriginSampler} color={simulationScenePalette.headingPrimary} lineWidth={2} />;
}

// ============ 目标航向指示器 ============

function HeadingIndicator({
  livePoseRef,
  targetHeading,
}: {
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  targetHeading: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const targetRef = useRef<THREE.Group>(null);
  const currentRef = useRef<THREE.Group>(null);
  const targetHeadingRef = useRef(targetHeading);
  targetHeadingRef.current = targetHeading;

  const length = 500;
  const { targetEnd, currentEnd, targetWings, currentWings } = useMemo(() => {
    const buildWings = (start: [number, number, number], end: [number, number, number]) => {
      const dx = end[0] - start[0];
      const dz = end[2] - start[2];
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      const backX = end[0] - ux * 50;
      const backZ = end[2] - uz * 50;
      return {
        left: [backX - uz * 20, end[1], backZ + ux * 20] as [number, number, number],
        right: [backX + uz * 20, end[1], backZ - ux * 20] as [number, number, number],
      };
    };
    const tEnd: [number, number, number] = [length, 5, 0];
    const cEnd: [number, number, number] = [length * 0.8, 5, 0];
    return {
      targetEnd: tEnd,
      currentEnd: cEnd,
      targetWings: buildWings([0, 5, 0], tEnd),
      currentWings: buildWings([0, 5, 0], cEnd),
    };
  }, [length]);

  useFrame(() => {
    const pose = livePoseRef.current;
    if (rootRef.current) {
      rootRef.current.position.set(pose.position.x, 0, pose.position.z);
    }
    if (currentRef.current) {
      currentRef.current.rotation.y = nedHeadingToLocalYawRad(pose.headingRad);
    }
    if (targetRef.current) {
      targetRef.current.rotation.y = nedHeadingToLocalYawRad((targetHeadingRef.current * Math.PI) / 180);
    }
  });

  return (
    <group ref={rootRef} name="marine-annotations">
      <group ref={targetRef}>
        {/* 目标航向 (浅蓝虚线箭头) */}
        <Line name="marine-annotations"
          points={[[0, 5, 0], targetEnd]}
          color={simulationScenePalette.headingSecondary}
          lineWidth={2}
          dashed
          dashSize={20}
          gapSize={10}
        />
        <Line name="marine-annotations" points={[targetWings.left, targetEnd]} color={simulationScenePalette.headingSecondary} lineWidth={2} />
        <Line name="marine-annotations" points={[targetWings.right, targetEnd]} color={simulationScenePalette.headingSecondary} lineWidth={2} />
      </group>
      <group ref={currentRef}>
        {/* 当前航向 (深蓝实线箭头) */}
        <Line name="marine-annotations"
          points={[[0, 5, 0], currentEnd]}
          color={simulationScenePalette.headingPrimary}
          lineWidth={3}
        />
        <Line name="marine-annotations" points={[currentWings.left, currentEnd]} color={simulationScenePalette.headingPrimary} lineWidth={3} />
        <Line name="marine-annotations" points={[currentWings.right, currentEnd]} color={simulationScenePalette.headingPrimary} lineWidth={3} />
      </group>
    </group>
  );
}


// ============ 管线桥接组件 ============

const CAMERA_SHOT_VIEWS = [
  { id: SCENE_CAMERA_SHOTS.chase.id, label: '跟船', shortLabel: '跟', icon: Video, description: SCENE_CAMERA_SHOTS.chase.description },
  { id: SCENE_CAMERA_SHOTS.orbit.id, label: '环绕', shortLabel: '环', icon: Orbit, description: SCENE_CAMERA_SHOTS.orbit.description },
  { id: SCENE_CAMERA_SHOTS.tactical.id, label: '战术', shortLabel: '战', icon: Compass, description: SCENE_CAMERA_SHOTS.tactical.description },
  { id: SCENE_CAMERA_SHOTS.topDown.id, label: '顶视', shortLabel: '顶', icon: ArrowDownFromLine, description: SCENE_CAMERA_SHOTS.topDown.description },
  { id: 'closeup', label: '特写', shortLabel: '写', icon: Crosshair, description: '按当前步骤自动聚焦双桨或液舱晃荡结构' },
];

/** QA 钩子：把质量档位与派生预算暴露为 DOM 属性（性能 spec 与视觉 QA 消费）。 */
function SceneQualityAttributes() {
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

/** 海面颜色随环境预设、细分随质量档位的桥接组件。 */
function LNGWater({
  state,
  resetToken,
  livePoseRef,
  liveSpeedRef,
  directorVisualRef,
  waveCondition,
}: {
  state: LNGSimulationState;
  resetToken: number;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveSpeedRef: React.MutableRefObject<number>;
  directorVisualRef: React.MutableRefObject<DirectorVisualState>;
  waveCondition?: ExperimentWaveVisual;
}) {
  const water = useEnvironmentWaterColors();
  const { params } = useSceneQuality();
  return (
    <MarineWater
      worldSpeedSampler={() => state.isRunning && !state.isPaused ? liveSpeedRef.current : 0}
      vesselLengthMeters={299} vesselBeamMeters={46.4}
      resetToken={resetToken}
      tier={params.waterTier}
      positionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
      shipHeadingSampler={() => platformHeadingToSceneRad(livePoseRef.current.headingRad * 180 / Math.PI)}
      waterCutawaySampler={() => {
        const dv = directorVisualRef.current;
        if (!dv.waterCutaway) return { enabled: false };
        const pos = livePoseRef.current.position;
        const focus = dv.waterCutawayFocusOffset
          ? resolveShipLocalWorldPoint(
              pos,
              platformHeadingToSceneRad((livePoseRef.current.headingRad * 180) / Math.PI),
              { ...dv.waterCutawayFocusOffset, heightM: 0 },
            )
          : null;
        return {
          enabled: true,
          centerX: focus ? focus.x : pos.x,
          centerZ: focus ? focus.z : pos.z,
          radiusM: dv.waterCutawayRadiusM ?? 95,
          minAlpha: 0.18,
        };
      }}
      shoreSegments={MARINE_SCENE_LAYOUTS['harbor-entrance-channel'].shoreSegments}
      waterColor={water.waterColor}
      deepColor={water.deepColor}
      horizonColor={water.horizonColor}
      foamColor={simulationScenePalette.waterFoam}
      seaState={waveCondition?.equivalentSeaState ?? state.seaState}
      waveCondition={waveCondition}
      sunDirection={water.sunDirection}
      sunIllumination={water.sunIllumination}
    />
  );
}

/** 靠泊目标 3D 水面引导光环（纯代码只读几何指示，60Hz 同步船舶实时位姿与距离，带 marine- 前缀避开反射）。 */
function BerthTargetRing({
  berthRing,
  livePoseRef,
  liveBowDistanceRef,
}: {
  berthRing: BerthRingVisualState;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveBowDistanceRef: React.MutableRefObject<number | null>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef(berthRing);
  ringRef.current = berthRing;

  useFrame(() => {
    if (!groupRef.current || !ringRef.current.visible) return;
    const pose = livePoseRef.current;
    const dist = liveBowDistanceRef.current ?? ringRef.current.distanceM;
    const [cx, cy, cz] = resolveBerthTargetRingPosition(
      pose.position,
      (pose.headingRad * 180) / Math.PI,
      dist,
    );
    groupRef.current.position.set(cx, cy, cz);
  });

  if (!berthRing.visible) return null;
  const pose = livePoseRef.current;
  const [cx, cy, cz] = resolveBerthTargetRingPosition(
    pose.position,
    (pose.headingRad * 180) / Math.PI,
    liveBowDistanceRef.current ?? berthRing.distanceM,
  );
  const ringColor = berthRing.tone === 'danger'
    ? simulationScenePalette.danger
    : berthRing.tone === 'caution'
      ? simulationScenePalette.dredgerPrimary
      : simulationScenePalette.success;
  return (
    <group ref={groupRef} name="marine-lng-berth-target-ring" position={[cx, cy, cz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[14, 17.5, 48]} />
        <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[5.5, 7.5, 36]} />
        <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/** 教学标注开关门控：默认关闭，开启时显示当前/目标航向指示。 */
function TeachingAnnotationsGate({
  livePoseRef,
  targetHeading,
}: {
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  targetHeading: number;
}) {
  const { showAnnotations } = useTeachingAnnotations();
  if (!showAnnotations) return null;
  return (
    <HeadingIndicator
      livePoseRef={livePoseRef}
      targetHeading={targetHeading}
    />
  );
}

// ============ HUD 组件 ============

function StatusPanel({
  state,
}: {
  state: LNGSimulationState;
}) {
  const headingError = state.heading - state.targetHeading;
  const cargoAlarm = !state.liquidWithinDomain;
  return (
    <SimPanelStack>
      <SimStatusStrip state={runStateOf(state)} time={`${state.time.toFixed(1)} s`} />
      <SimPanelSection title="航向状态" icon={Compass}>
        <SimReadoutGrid>
          <SimReadout label="航向真值" value={state.heading.toFixed(1)} unit="°" size="lg" />
          <SimReadout label="目标航向" value={state.targetHeading.toFixed(1)} unit="°" size="lg" tone="accent" />
          <SimReadout label="航向误差" value={headingError.toFixed(1)} unit="°" tone={simToneForMagnitude(headingError, 5)} />
          <SimReadout label="转艏率" value={state.yawRate.toFixed(2)} unit="°/s" />
          <SimReadout label="舵角" value={state.rudder.toFixed(1)} unit="°" />
          <SimReadout label="航速" value={state.speed.toFixed(2)} unit="m/s" />
        </SimReadoutGrid>
      </SimPanelSection>
      {state.lngMetrics ? <SimPanelSection title="本次运行与液面统计" icon={Droplets}>
        <SimReadoutGrid>
          <SimReadout label="全程液面峰值" value={state.lngMetrics.maximumCornerHeightM.toFixed(3)} unit="m" />
          <SimReadout label="全程液面均方根" value={state.time > 0
            ? Math.sqrt(state.lngMetrics.cornerHeightSquaredIntegralM2S / state.time).toFixed(3) : '—'} unit="m" />
          <SimReadout label="超出小幅适用域" value={state.lngMetrics.outsideLiquidDomainDurationS.toFixed(3)} unit="s" />
          <SimReadout label="末60秒横偏峰值" value={state.lngMetrics.final60sLateralMaximumM.toFixed(2)} unit="m" />
          {state.bowDistanceM !== null ? <SimReadout label="北向对地航速" value={state.lngMetrics.physicsSamples > 0
            ? state.lngMetrics.finalNorthGroundSpeedMps.toFixed(3) : '—'} unit="m/s" /> : null}
        </SimReadoutGrid>
        <p className="text-xs leading-5 text-platform-fg-secondary">以120Hz物理细步统计各舱角点最大幅值。当前横偏窗口覆盖{state.lngMetrics.lateralWindowDurationS.toFixed(1)}秒。</p>
      </SimPanelSection> : null}
      <SimPanelSection title="液货舱" icon={Droplets} tone={cargoAlarm ? 'danger' : 'neutral'}>
        <SimReadoutGrid>
          <SimReadout label="液面幅值真值" value={state.sloshHeightM.toFixed(3)} unit="m" tone={cargoAlarm ? 'danger' : 'accent'} />
          <SimReadout label="小幅适用上限" value={(.1 * state.liquidDepthM).toFixed(3)} unit="m" />
          <SimReadout label="轴速指令" value={state.referenceRpm.toFixed(2)} unit="r/min" />
          <SimReadout label="实际轴速真值" value={state.shaftRpm.toFixed(2)} unit="r/min" />
          {state.bowDistanceM !== null ? <SimReadout label="船艏剩余距离真值" value={state.bowDistanceM.toFixed(2)} unit="m" /> : null}
        </SimReadoutGrid>
      </SimPanelSection>
      <SimNotice icon={Timer}>轴系与船速保持连续响应。液面幅值超过当前液深的10%时，线性小幅模型超出适用域，冲击未建模。</SimNotice>
    </SimPanelStack>
  );
}

function runStateOf(state: { isRunning: boolean; isPaused: boolean; isCompleted: boolean }): SimRunState {
  if (state.isCompleted) return 'completed';
  if (state.isPaused) return 'paused';
  if (!state.isRunning) return 'idle';
  return state.isPaused ? 'paused' : 'running';
}

function Scene({
  state,
  activeSeq,
  trajectory,
  showGrid,
  sceneTheme,
  cameraMode,
  onCameraModeChange,
  onHeroIntroComplete,
  controlsRef,
  resetToken,
  resetSignal,
  simRef,
  berthRing,
  livePoseRef,
  liveBowDistanceRef,
  liveSpeedRef,
  waveVisual,
}: {
  state: LNGSimulationState;
  activeSeq: number;
  trajectory: Vector2[];
  showGrid: boolean;
  sceneTheme: SimulationSceneTheme;
  cameraMode: string;
  onCameraModeChange: (mode: string) => void;
  onHeroIntroComplete: () => void;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetToken: number;
  resetSignal: number;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  berthRing: BerthRingVisualState;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveBowDistanceRef: React.MutableRefObject<number | null>;
  liveSpeedRef: React.MutableRefObject<number>;
  waveVisual?: ExperimentWaveVisual;
}) {
  const { directorEnabled, replayDirectorSignal, hullXRay: menuHullXRay } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('lng', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('lng'), []);
  const isActivelyRunning = state.isRunning && !state.isPaused;
  const activeEventId = state.shaftRpm < -5 ? 'reverse-brake' : state.sloshHeightM >= 0.9 ? 'slosh-alert' : null;

  return (
    <>
      <PerspectiveCamera makeDefault position={[-400, 300, 400]} fov={60} near={1} far={50000} />

      <Suspense fallback={null}>
        <EnvironmentScene subjectPositionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />
        <MarineSceneLayoutObjects layoutId="harbor-entrance-channel" />
      </Suspense>
      <SoundscapeAmbienceDriver />
      <SceneQualityDriver />
        <MarinePerformanceEvidenceProbe contextInput={() => ({ vesselId: 'lng', cameraView: String(cameraMode), seaState: waveVisual?.equivalentSeaState ?? 3 })} />
      <Suspense fallback={null}>
        <LNGWater
          state={state}
          livePoseRef={livePoseRef}
          liveSpeedRef={liveSpeedRef}
          directorVisualRef={directorVisualRef}
          waveCondition={waveVisual}
          resetToken={resetToken}
        />
      </Suspense>
      <UnderwaterAtmosphere
        subjectPositionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
        radiusM={115}
      />

      {showGrid ? (
        <Grid name="marine-grid"
          args={[10000, 10000]}
          cellSize={100}
          cellThickness={0.5}
          cellColor={sceneTheme.gridCellColor}
          sectionSize={500}
          sectionThickness={1}
          sectionColor={sceneTheme.gridSectionColor}
          fadeDistance={9000}
          fadeStrength={1}
          position={[0, 0.35, 0]}
        />
      ) : null}

      <Suspense
        fallback={(
          <ModelLoadingPlaceholder
            label="LNG 船模型加载中"
            sublabel="场景已就绪，可先查看海况与航向参考"
          />
        )}
      >
        <LNGShipModel
          position={state.position}
          heading={toRadians(state.heading)}
          rollRad={state.rollRad}
          pitchRad={state.pitchRad}
          heaveM={state.heaveM}
          draftM={state.draftM}
          hullXRay={directorHullXRay}
          focusHighlightKey={focusHighlightKey}
          onModelReady={() => setModelReady(true)}
          simRef={simRef}
          poseRef={livePoseRef}
          resetToken={resetToken}
        />
      </Suspense>

      <TrajectoryLine points={trajectory} waterOriginSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />

      <BerthTargetRing
        berthRing={berthRing}
        livePoseRef={livePoseRef}
        liveBowDistanceRef={liveBowDistanceRef}
      />

      <TeachingAnnotationsGate
        livePoseRef={livePoseRef}
        targetHeading={state.targetHeading}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        enableRotate
        minDistance={10}
        maxDistance={5000}
        maxPolarAngle={Math.PI * 0.78}
      />
      <RightClickFreeModeBridge onRequestFreeMode={() => onCameraModeChange('free')} />
      <StayPutCameraController
        view={cameraMode}
        positionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
        headingSampler={() => platformHeadingToSceneRad(livePoseRef.current.headingRad * 180 / Math.PI)}
        shipLength={lngChanghengSceneVisual.shipLengthMeters}
        controlsRef={controlsRef}
        resetSignal={resetSignal}
        hullCollider={hullCollider}
        allowInterior={menuHullXRay}
        director={{
          enabled: directorEnabled,
          modelReady,
          isRunning: isActivelyRunning,
          script: directorScript,
          stepKey: `lng:${activeSeq}`,
          activeEventId,
          replaySignal: replayDirectorSignal,
          onHeroIntroComplete,
          onVisualStateChange: (next) => {
            directorVisualRef.current = next;
            setDirectorHullXRay(Boolean(next.hullXRay));
            setFocusHighlightKey(next.focusHighlightKey ?? null);
          },
        }}
      />
      <ScenePostEffects />
    </>
  );
}

// ============ 主组件 ============

function lngStateFromFrame(frame: VesselSessionFrame, running: boolean, completed = false): LNGSimulationState {
  const actual = frame.truth.actuator_states;
  return {isRunning: running, isPaused: !running && frame.timeS > 0 && !completed, isCompleted: completed, time: frame.timeS,
    position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]}, heading: frame.attitudeDeg.heading,
    yawRate: frame.truth.body_velocity[5] * 180 / Math.PI, rudder: (actual.control_surface_angles_rad[0] ?? 0) * 180 / Math.PI,
    speed: frame.waterVelocityBody[0], sloshHeightM: frame.liquidObservation
      ? Math.max(0, ...frame.liquidObservation.cornerHeightsM)
      : Math.max(0, ...Array.from({length: (frame.liquidCargo?.wall_heights_m.length ?? 0) / 2}, (_, tank) =>
        Math.abs(frame.liquidCargo!.wall_heights_m[2 * tank]) + Math.abs(frame.liquidCargo!.wall_heights_m[2 * tank + 1]))),
    liquidWithinDomain: frame.liquidCargo?.within_small_amplitude ?? true,
    liquidDepthM: frame.liquidObservation?.liquidDepthM ?? frame.parameters.liquidDepthM
      ?? 26 * (frame.liquidCargo?.mass_partition ? frame.liquidCargo.mass_partition.liquid_mass_kg / (4 * 44 * 38 * 26 * 450) : .85),
    rollRad: frame.attitudeDeg.roll * Math.PI / 180, pitchRad: frame.attitudeDeg.pitch * Math.PI / 180,
    heaveM: -frame.truth.position_ned[2], draftM: frame.parameters.draftM,
    referenceRpm: (actual.shaft_reference_speed_rad_s[0] ?? 0) * 30 / Math.PI,
    shaftRpm: (actual.propeller_shaft_speed_rad_s[0] ?? 0) * 30 / Math.PI,
    bowDistanceM: frame.berth?.bowClearanceM ?? null, targetHeading: frame.headingReferenceDeg ?? frame.input.targetHeadingDeg,
    controlMode: frame.input.controlMode, smithEnabled: frame.input.longitudinal?.smithEnabled ?? false,
    seaState: frame.waveModel?.firstOrderEnabled ? 3 : 0,
    lngMetrics: frame.fineStepMetrics?.values.lng};
}

export function LNGSimulation({ ticket = '' }: { ticket?: string }) {
  const session = useVesselExperiment(lngExperiment, ticket);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const markRef = useRef(-1);
  const clockRef = useRef(new SimulationClock({dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS}));
  const batchCarryRef = useRef(0);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const speedScaleRef = useRef(8);
  const lastHudUpdateRef = useRef(0);
  const lastTrajectoryTimeRef = useRef(0);
  const bindingRef = useRef<BindingTelemetrySource>({rudderDeg: 0, speedMps: 4, attainedCount: 0, advancing: false});
  const livePoseRef = useRef<FleetShipLivePose>({
    position: {x: 0, z: 0},
    headingRad: 0,
    waterY: 0,
    pitchRad: 0,
    rollRad: 0,
  });
  const liveBowDistanceRef = useRef<number | null>(null);
  const liveSpeedRef = useRef(4);
  const [berthRing, setBerthRing] = useState<BerthRingVisualState>({visible: false, distanceM: null, tone: 'safe'});
  const [cameraMode, setCameraMode] = useState('chase');
  const [showGrid, setShowGrid] = useState(true);
  const [speedScale, setSpeedScale] = useState(8);
  const [fastComputeMode, setFastComputeMode] = useState(false);
  const [actualSpeedScale, setActualSpeedScale] = useState<number | null>(null);
  const speedSampleWindowRef = useRef<{ wallMs: number; simTimeS: number } | null>(null);
  const lowSpeedStreakRef = useRef(0);
  const fastHintShownStepsRef = useRef(new Set<number>());
  const fastComputeModeRef = useRef(fastComputeMode);
  fastComputeModeRef.current = fastComputeMode;
  const [resetCount, setResetCount] = useState(0);
  const [viewResetCount, setViewResetCount] = useState(0);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const sceneTheme = useSimulationSceneTheme();

  const handleHeroIntroComplete = useCallback(() => {
    if (typeof window === 'undefined') return;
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
  }, []);
  const [state, setState] = useState<LNGSimulationState>({isRunning: false, isPaused: false, isCompleted: false, time: 0,
    position: {x: 0, z: 0}, heading: 0, yawRate: 0, rudder: 0, speed: 4, sloshHeightM: 0,
    liquidWithinDomain: true, liquidDepthM: 22.1, rollRad: 0, pitchRad: 0, heaveM: 0, draftM: 11.5,
    shaftRpm: 0, referenceRpm: 0, bowDistanceM: null, targetHeading: 0, controlMode: 'pd', smithEnabled: false, seaState: 0});
  const [trajectory, setTrajectory] = useState<Vector2[]>([]);

  const syncLivePose = useCallback((frame: VesselSessionFrame) => {
    livePoseRef.current = {
      position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]},
      headingRad: frame.attitudeDeg.heading * Math.PI / 180,
      waterY: -frame.truth.position_ned[2],
      pitchRad: frame.attitudeDeg.pitch * Math.PI / 180,
      rollRad: frame.attitudeDeg.roll * Math.PI / 180,
    };
    liveSpeedRef.current = frame.waterVelocityBody[0];
    liveBowDistanceRef.current = frame.berth?.bowClearanceM ?? null;
  }, []);
  const syncLivePoseRef = useRef(syncLivePose);
  syncLivePoseRef.current = syncLivePose;

  useEffect(() => {
    if (!sessionRef.current.course?.ready) return;
    const frame = sessionRef.current.course.read();
    if (!frame) return;
    syncLivePose(frame);
    const nextState = lngStateFromFrame(frame, false, sessionRef.current.course?.completed);
    const linkage = resolveStepVisualLinkage('lng', sessionRef.current.activeSeq, {
      timeS: frame.timeS,
      advancing: false,
      speedMps: nextState.speed,
      rudderDeg: nextState.rudder,
      shaftRpm: nextState.shaftRpm,
      liquidDepthM: nextState.liquidDepthM,
      sloshHeightM: nextState.sloshHeightM,
      rollRad: nextState.rollRad,
      bowDistanceM: nextState.bowDistanceM,
    });
    bindingRef.current = linkage.bindingPatch;
    if (linkage.berthRing) setBerthRing(linkage.berthRing);
    setState(nextState);
    lastHudUpdateRef.current = 0;
    lastTrajectoryTimeRef.current = 0;
    markRef.current = vesselSampleMark(frame.timeS);
    clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = 0;
    setTrajectory([]); setResetCount((value) => value + 1);
  }, [session.course?.ready, session.activeSeq, syncLivePose]);

  const simulationStep = useCallback((timestamp: number) => {
    const current = sessionRef.current;
    const course = current.course;
    if (!course?.ready || !course.running) return;
    const frameDt = getSimulationDeltaFromMilliseconds(timestamp, lastTimeRef.current, speedScaleRef.current);
    lastTimeRef.current = timestamp;
    let pendingSeconds = 0;
    clockRef.current.advance(frameDt, (dt) => {
      pendingSeconds += dt;
    });
    let frame = course.read();
    const plan = frame
      ? planAdaptiveBatchStep({
          currentTimeS: frame.timeS,
          durationS: course.durationS,
          budgetS: batchCarryRef.current + pendingSeconds,
          speedScale: speedScaleRef.current,
          schedule: course.inputSchedule(),
        })
      : { stepS: 0, carryS: 0 };
    batchCarryRef.current = plan.carryS;
    if (plan.stepS > 0 && course.running) {
      const prevTraceLen = course.traceLength();
      const advanced = course.advance(plan.stepS);
      if (advanced) {
        frame = advanced;
        const newPoints = course.traceSlice(prevTraceLen);
        if (newPoints.length > 0) {
          for (const pt of newPoints) {
            const mark = vesselSampleMark(pt.timeS);
            if (mark > markRef.current) {
              markRef.current = mark;
              const sample = lngCourseTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = lngCourseTraceSamples([newPoints[newPoints.length - 1]])[0];
          if (latestSample) current.trackLatest(latestSample);
        }
      }
    }
    if (frame) {
      livePoseRef.current = {
        position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]},
        headingRad: frame.attitudeDeg.heading * Math.PI / 180,
        waterY: -frame.truth.position_ned[2],
        pitchRad: frame.attitudeDeg.pitch * Math.PI / 180,
        rollRad: frame.attitudeDeg.roll * Math.PI / 180,
      };
      liveSpeedRef.current = frame.waterVelocityBody[0];
      liveBowDistanceRef.current = frame.berth?.bowClearanceM ?? null;
      const nextState = lngStateFromFrame(frame, course.running, course.completed);
      const linkage = resolveStepVisualLinkage('lng', current.activeSeq, {
        timeS: frame.timeS,
        advancing: course.running,
        speedMps: nextState.speed,
        rudderDeg: nextState.rudder,
        shaftRpm: nextState.shaftRpm,
        liquidDepthM: nextState.liquidDepthM,
        sloshHeightM: nextState.sloshHeightM,
        rollRad: nextState.rollRad,
        bowDistanceM: nextState.bowDistanceM,
      });
      bindingRef.current = linkage.bindingPatch;
      if (linkage.berthRing) {
        setBerthRing((prev) =>
          prev.visible === linkage.berthRing!.visible && prev.tone === linkage.berthRing!.tone && prev.distanceM === linkage.berthRing!.distanceM
            ? prev
            : linkage.berthRing!,
        );
      }
      if (course.running) {
        const win = speedSampleWindowRef.current;
        if (!win) {
          speedSampleWindowRef.current = { wallMs: timestamp, simTimeS: frame.timeS };
        } else {
          const wallElapsedS = (timestamp - win.wallMs) / 1000;
          if (wallElapsedS >= 1.0) {
            const simElapsedS = Math.max(0, frame.timeS - win.simTimeS);
            const measuredScale = simElapsedS / wallElapsedS;
            speedSampleWindowRef.current = { wallMs: timestamp, simTimeS: frame.timeS };
            setActualSpeedScale(measuredScale);
            if (measuredScale < Math.min(1, speedScaleRef.current * 0.25)) {
              lowSpeedStreakRef.current += 1;
              if (
                lowSpeedStreakRef.current >= 3
                && !fastComputeModeRef.current
                && !fastHintShownStepsRef.current.has(current.activeSeq)
              ) {
                fastHintShownStepsRef.current.add(current.activeSeq);
                current.notifyFeedback?.(
                  '当前浏览器 3D 渲染较慢，可点击底部工具栏「极速计算」降低 3D 帧率以显著提升仿真速度。',
                  'info',
                );
              }
            } else {
              lowSpeedStreakRef.current = 0;
            }
          }
        }
      }
    }
    if (frame && (timestamp - lastHudUpdateRef.current >= 125 || frame.paused || !course.running)) {
      lastHudUpdateRef.current = timestamp;
      setState(lngStateFromFrame(frame, course.running, course.completed));
    }
    if (frame && (timestamp - lastTrajectoryTimeRef.current >= 350 || !course.running)) {
      lastTrajectoryTimeRef.current = timestamp;
      const position = {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]};
      setTrajectory((previous) => [...previous.slice(-600), position]);
    }
    if (course.running) animationRef.current = requestAnimationFrame(simulationStep);
  }, []);

  useEffect(() => {speedScaleRef.current = speedScale;}, [speedScale]);
  useEffect(() => {
    if (session.course?.running) {
      clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = performance.now();
      speedSampleWindowRef.current = null; lowSpeedStreakRef.current = 0;
      animationRef.current = requestAnimationFrame(simulationStep);
    } else {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      speedSampleWindowRef.current = null; lowSpeedStreakRef.current = 0;
      setActualSpeedScale(null);
      const frame = sessionRef.current.course?.read();
      if (frame) {
        syncLivePoseRef.current(frame);
        setState(lngStateFromFrame(frame, false, sessionRef.current.course?.completed));
      }
      bindingRef.current = {...bindingRef.current, advancing: false};
    }
    return () => {if (animationRef.current) cancelAnimationFrame(animationRef.current);};
  }, [session.course?.running, simulationStep]);

  const waveVisual = useMemo(
    () => resolveExperimentWaveVisual(session.course?.configuration, state.seaState),
    [session.course?.configuration, state.seaState],
  );

  return (
    <SceneEnvironmentProvider>
    <SceneSoundscapeProvider>
    <TeachingAnnotationsProvider>
    <SceneQualityProvider>
    <div className={simulationUi.root} data-sim-ui>
      <SceneQualityAttributes />
      <MarineCanvas preloadShipId="lng-carrier" shadows={{ type: THREE.PCFShadowMap }} idle={!Boolean(session.course?.running) || fastComputeMode} renderKey={`${session.activeSeq}-${cameraMode}-${viewResetCount}-${resetCount}`}>
        <Scene
          state={state}
          activeSeq={session.activeSeq}
          trajectory={trajectory}
          showGrid={showGrid}
          sceneTheme={sceneTheme}
          cameraMode={cameraMode}
          onCameraModeChange={setCameraMode}
          onHeroIntroComplete={handleHeroIntroComplete}
          controlsRef={controlsRef}
          resetToken={resetCount}
          resetSignal={viewResetCount}
          simRef={bindingRef}
          berthRing={berthRing}
          livePoseRef={livePoseRef}
          liveBowDistanceRef={liveBowDistanceRef}
          liveSpeedRef={liveSpeedRef}
          waveVisual={waveVisual}
        />
      </MarineCanvas>

      <VesselExperimentDocks
        experiment={lngExperiment}
        session={session}
        hasExternalOnboardingTour
        simTimeS={state.time}
        status={<StatusPanel state={state} />}
        controls={<LngCourseControls session={session} timeS={state.time} />}
        assessment={(
          <div className="space-y-4">
            <VesselCourseEvidencePanel
              session={session}
              courseKey="lng"
              stepSequence={session.step.seq}
              defaultChannel="shaft-reference-to-speed"
            />
            {session.step.seq >= 13 && session.step.seq <= 19 ? (
              <SimulationAssessmentPanel
                title="运行质量评估"
                pendingReview
                metrics={[
                  { id: 'heading-error', label: '航向误差', value: Math.abs(state.heading - state.targetHeading), max: 30, better: 'lower', unit: '°', precision: 1 },
                  { id: 'rudder', label: '舵角幅值', value: Math.abs(state.rudder), max: 35, better: 'lower', unit: '°', precision: 1 },
                  { id: 'sloshing', label: '液面幅值真值', value: state.sloshHeightM, max: .1 * state.liquidDepthM, better: 'lower', unit: 'm', precision: 3 },
                  { id: 'roll', label: '横摇真值', value: Math.abs(state.rollRad * 180 / Math.PI), max: 8, better: 'lower', unit: '°', precision: 2 },
                ]}
              />
            ) : null}
            <p className="text-xs leading-5 text-platform-fg-secondary">采用教学标称参数及既有零航速代表波浪数据。局部模型的速度、加载与低速外推误差随本人对照保留。</p>
          </div>
        )}
      />

      <SimulationTopBar
        title="长恒系列 LNG 大惯性操纵"
        subtitle="时滞补偿控制 · 液货晃荡耦合"
        badge="LNG / OBE"
      />

      {/* 视角切换器 */}
      <CameraViewSwitcher
        currentMode={cameraMode}
        onModeChange={setCameraMode}
        onViewReset={() => setViewResetCount((previous) => previous + 1)}
        views={CAMERA_SHOT_VIEWS}
        gridEnabled={showGrid}
        onToggleGrid={() => setShowGrid((previous) => !previous)}
        speedScale={speedScale}
        onSpeedChange={setSpeedScale}
        maxSpeedScale={8}
        actualSpeedScale={actualSpeedScale}
        fastComputeMode={fastComputeMode}
        onToggleFastCompute={() => setFastComputeMode((prev) => !prev)}
        className={simulationUi.cameraSwitcherPosition}
      />

      <SimulationOnboardingBridge
        open={onboardingOpen}
        onOpenReplay={() => setOnboardingOpen(true)}
        onClose={() => setOnboardingOpen(false)}
      />
    </div>
    </SceneQualityProvider>
    </TeachingAnnotationsProvider>
    </SceneSoundscapeProvider>
    </SceneEnvironmentProvider>
  );
}

export default LNGSimulation;
