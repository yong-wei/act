'use client';
import { MarineGrid as Grid, useMarineGridVisibility } from '../scene/lines/marine-grid';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

/**
 * 集装箱船仿真组件
 * MSC Tessa 超大型集装箱船 - 变质量 + 风载荷 + 增益调度
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Compass, Crosshair, Video, Orbit, ArrowDownFromLine, Gauge, Wind } from 'lucide-react';
import {
  SimChip,
  SimNotice,
  SimPanelSection,
  SimPanelStack,
  SimReadout,
  SimReadoutGrid,
  SimStatusStrip,
  simToneForMagnitude,
} from '../components/simulation-panels';
import { MarineCanvas } from '../scene/marine-canvas';
import { vesselWaterlineY } from '../scene/water/water-datum';
import { MarineWater } from '../scene/water/marine-water';
import { UnderwaterAtmosphere } from '../scene/water/underwater-atmosphere';
import { resolveExperimentWaveVisual, type ExperimentWaveVisual } from '../scene/water/experiment-wave-sync';
import { resolveStepVisualLinkage } from '../scene';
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
import { useFastComputeMode } from './use-fast-compute-mode';
import { ModelLoadingPlaceholder } from '../components/model-loading-placeholder';
import { SimulationTopBar, SimulationAssessmentPanel, simulationUi } from '../components/simulation-ui';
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
import { containerMscSceneVisual } from '../profiles/container-msc-scene';
import { platformHeadingToSceneRad } from '../scene/heading';
import { WaterHuggingLine } from '../scene/lines';

import type { ControlMode, Vector2 } from '../core/types';
import { containerCourseExperiment as containerExperiment } from '../experiments/container-experiment';
import { containerCourseAdapter, containerCourseTraceSamples } from '../experiments/container-course';
import { ContainerCourseControls } from '../experiments/container-course-controls';
import { computeContainerTradeoffMetrics } from '../experiments/container-voyage-tradeoff';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { vesselSampleMark } from './vessel-experiment';
import { VesselCourseEvidencePanel, VesselExperimentDocks } from './vessel-experiment-panels';
import { useVesselExperiment } from './use-vessel-experiment';
import { toDegrees, toRadians, CONTAINER_MSC_PARAMS } from '../core/constants';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  getSimulationDeltaFromMilliseconds,
  planAdaptiveBatchStep,
} from '../lib/simulation-timing';

// ============ 类型定义 ============

interface ContainerSimulationState {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  pitchAngle: number;
  heaveM: number;
  draftM: number;
  seaState: number;
  massKg: number;
  gmM: number | null;
  windAreas?: {frontal: number; lateral: number};
  powerW: number;
  fuelKg: number;
  voyage?: VesselSessionFrame['containerVoyage'];
  time: number;
  position: Vector2;
  heading: number;
  yawRate: number;
  rudder: number;
  speed: number;
  loadRatio: number;
  rollAngle: number;
  windSpeed: number;
  windDirection: number;
  targetHeading: number;
  controlMode: ControlMode;
  gainSchedulingEnabled: boolean;
  currentK: number;
  currentT: number;
  speedError: number;
}

// ============ 集装箱船模型组件 ============

function ContainerShipModel(props: {
  position: Vector2;
  heading: number;
  rollAngle: number;
  draftM: number;
  heaveM: number;
  pitchAngle: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  poseRef?: React.MutableRefObject<FleetShipLivePose | null>;
  resetToken: number;
}) {
  return (
    <group position={[0, 16.8 - props.draftM, 0]}><VersionedFleetShip
      logicalId="container"
      simRef={props.simRef}
      poseRef={props.poseRef}
      position={props.position}
      waterY={vesselWaterlineY(props.heaveM)}
      headingRad={props.heading}
      extraEuler={{ x: props.pitchAngle, z: props.rollAngle }}
      sceneLengthMeters={CONTAINER_MSC_PARAMS.LENGTH}
      resetToken={props.resetToken}
      hullXRay={props.hullXRay}
      allowTeachingInternals
      focusHighlightKey={props.focusHighlightKey}
      onMountedUrl={() => props.onModelReady?.()}
      legacyYawOffsetRad={0}
      fallbackDraftMeters={props.draftM}
      verticalOffsetMeters={0}
    /></group>
  );
}

// ============ 航迹线组件 ============

function TrajectoryLine({ points, waterOriginSampler, }: { points: Vector2[]; waterOriginSampler?: () => { x: number; z: number } }) {
  if (points.length < 2) return null;
  return <WaterHuggingLine points={points} waterOriginSampler={waterOriginSampler} color={simulationScenePalette.containerPrimary} lineWidth={2} />;
}

// ============ 风向指示器 ============

function WindIndicator({
  livePoseRef,
  windDirection,
  windSpeed,
}: {
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  windDirection: number;
  windSpeed: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const windDirectionRef = useRef(windDirection);
  const windSpeedRef = useRef(windSpeed);
  windDirectionRef.current = windDirection;
  windSpeedRef.current = windSpeed;

  useFrame(() => {
    if (!groupRef.current) return;
    const pos = livePoseRef.current.position;
    const lenScale = (200 + windSpeedRef.current * 10) / 200;
    groupRef.current.position.set(pos.x, 0, pos.z);
    groupRef.current.rotation.y = nedHeadingToLocalYawRad(windDirectionRef.current);
    groupRef.current.scale.set(lenScale, 1, 1);
  });

  return (
    <group ref={groupRef} name="marine-annotations">
      <Line name="marine-annotations"
        points={[[0, 100, 0], [200, 100, 0]]}
        color={simulationScenePalette.headingSecondary}
        lineWidth={3}
        dashed
        dashScale={50}
      />
    </group>
  );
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

  const length = 600;
  const buildWings = (start: [number, number, number], end: [number, number, number]) => {
    const dx = end[0] - start[0];
    const dz = end[2] - start[2];
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    const backX = end[0] - ux * 55;
    const backZ = end[2] - uz * 55;
    return {
      left: [backX - uz * 22, end[1], backZ + ux * 22] as [number, number, number],
      right: [backX + uz * 22, end[1], backZ - ux * 22] as [number, number, number],
    };
  };

  const { targetEnd, currentEnd, targetWings, currentWings } = useMemo(() => {
    const tEnd: [number, number, number] = [length, 2, 0];
    const cEnd: [number, number, number] = [length * 0.8, 2, 0];
    return {
      targetEnd: tEnd,
      currentEnd: cEnd,
      targetWings: buildWings([0, 2, 0], tEnd),
      currentWings: buildWings([0, 2, 0], cEnd),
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
      targetRef.current.rotation.y = nedHeadingToLocalYawRad(toRadians(targetHeadingRef.current));
    }
  });

  return (
    <group ref={rootRef} name="marine-annotations">
      <group ref={targetRef}>
        {/* 目标航向 - 橙色虚线箭头 */}
        <Line name="marine-annotations"
          points={[[0, 2, 0], targetEnd]}
          color={simulationScenePalette.containerTarget}
          lineWidth={2}
          dashed
          dashScale={30}
        />
        <Line name="marine-annotations" points={[targetWings.left, targetEnd]} color={simulationScenePalette.containerTarget} lineWidth={2} />
        <Line name="marine-annotations" points={[targetWings.right, targetEnd]} color={simulationScenePalette.containerTarget} lineWidth={2} />
      </group>
      <group ref={currentRef}>
        {/* 当前航向 - 深橙色实线箭头 */}
        <Line name="marine-annotations"
          points={[[0, 2, 0], currentEnd]}
          color={simulationScenePalette.containerPrimary}
          lineWidth={3}
        />
        <Line name="marine-annotations" points={[currentWings.left, currentEnd]} color={simulationScenePalette.containerPrimary} lineWidth={3} />
        <Line name="marine-annotations" points={[currentWings.right, currentEnd]} color={simulationScenePalette.containerPrimary} lineWidth={3} />
      </group>
    </group>
  );
}

// ============ 相机控制器 ============


// ============ 控制面板组件 ============

// ============ HUD 组件 ============

function HUD({ state, stepSequence }: { state: ContainerSimulationState; stepSequence: number }) {
  const headingError = state.targetHeading - state.heading;
  const normalizedError = headingError > 180 ? headingError - 360 : headingError < -180 ? headingError + 360 : headingError;

  const rollDeg = toDegrees(state.rollAngle);
  const windTone = state.windSpeed > 20 ? 'danger' : state.windSpeed > 15 ? 'warning' : 'success';
  return (
    <SimPanelStack>
      <SimStatusStrip
        state={state.isCompleted ? 'completed' : !state.isRunning ? state.time > 0 ? 'paused' : 'idle' : 'running'}
        time={`${state.time.toFixed(1)} s`}
      />
      <SimPanelSection title="航向状态" icon={Compass}>
        <SimReadoutGrid>
          <SimReadout label="当前航向" value={state.heading.toFixed(1)} unit="°" size="lg" />
          <SimReadout label="航向误差" value={normalizedError.toFixed(1)} unit="°" size="lg" tone={simToneForMagnitude(normalizedError, 5, 5)} />
          <SimReadout label="转艏角速度" value={state.yawRate.toFixed(2)} unit="°/s" />
          <SimReadout label="舵角" value={state.rudder.toFixed(1)} unit="°" />
        </SimReadoutGrid>
      </SimPanelSection>
      {Math.abs(rollDeg) > 8 ? (
        <SimNotice tone="danger" title={`横摇角过大：${rollDeg.toFixed(1)}°`}>有落箱风险，请减小舵角或降低航速。</SimNotice>
      ) : null}
      <SimPanelSection title="当前装载与航速" icon={Gauge}>
        <SimReadoutGrid>
          {stepSequence >= 7 && stepSequence <= 19 ? (
            <>
              <SimReadout label="当前本人模型增益" value={Number.isFinite(state.currentK) ? state.currentK.toFixed(4) : '尚未选择'} />
              <SimReadout label="当前本人模型时间常数" value={Number.isFinite(state.currentT) ? state.currentT.toFixed(1) : '尚未选择'} unit="s" />
            </>
          ) : null}
          <SimReadout label="质量" value={(state.massKg / 1e6).toFixed(3)} unit="千吨" />
          <SimReadout label="吃水" value={state.draftM.toFixed(2)} unit="m" />
          <SimReadout label="横稳心高" value={state.gmM?.toFixed(3) ?? '—'} unit="m" />
          <SimReadout label="侧向风面积" value={state.windAreas?.lateral.toFixed(1) ?? '—'} unit="m²" />
          <SimReadout label="正向风面积" value={state.windAreas?.frontal.toFixed(1) ?? '—'} unit="m²" />
          <SimReadout label="装载" value={(state.loadRatio * 100).toFixed(0)} unit="%" />
          <SimReadout label="航速" value={state.speed.toFixed(1)} unit="m/s" />
        </SimReadoutGrid>
      </SimPanelSection>
      {stepSequence >= 11 && stepSequence <= 19 ? (
        <SimPanelSection title="航程与教学估计燃油" icon={Gauge}>
          <SimReadoutGrid>
            <SimReadout label="北向实际航程" value={state.position.x.toFixed(1)} unit="m" />
            <SimReadout label="当前轴功率" value={(state.powerW / 1e6).toFixed(2)} unit="MW" />
            <SimReadout label="累计燃油" value={state.fuelKg.toFixed(2)} unit="kg" />
            <SimReadout label="累计横偏峰值" value={state.voyage?.progress.maximumCrossTrackM.toFixed(2) ?? '—'} unit="m" />
            <SimReadout label="末段航向平均误差" value={state.voyage?.meanFinalHeadingErrorDeg.toFixed(3) ?? '—'} unit="°" />
          </SimReadoutGrid>
          {state.voyage?.progress.termination ? <p className="mt-2 text-xs text-platform-fg-secondary">
            {state.voyage.progress.termination.reason === 'arrived' ? '已实际到达' : '航次达到运行时限'}，
            {state.voyage.eligibleForFuelComparison ? '满足本教学航次的燃油比较条件。' : '需结合到达时间、末速、横偏和航向约束解释结果。'}
          </p> : null}
          <p className="mt-2 text-xs text-platform-fg-secondary">燃油采用教学发动机曲线，实际轴功率积分保留推进、制动和怠速影响。</p>
        </SimPanelSection>
      ) : null}
      <SimPanelSection
        title="相对风量测"
        icon={Wind}
        tone={windTone === 'success' ? 'neutral' : windTone}
        aside={<SimChip tone={windTone}>{state.windSpeed > 20 ? '风速超限' : state.windSpeed > 15 ? '注意大风' : '正常'}</SimChip>}
      >
        <SimReadoutGrid columns={3}>
          <SimReadout label="相对风速" value={state.windSpeed.toFixed(1)} unit="m/s" />
          <SimReadout label="相对风向" value={state.windDirection.toFixed(0)} unit="°" />
          <SimReadout label="横摇" value={rollDeg.toFixed(1)} unit="°" tone={simToneForMagnitude(rollDeg, 5, 8, 'neutral')} />
        </SimReadoutGrid>
      </SimPanelSection>
    </SimPanelStack>
  );
}

// ============ 管线桥接组件 ============

const CAMERA_SHOT_VIEWS = [
  { id: SCENE_CAMERA_SHOTS.chase.id, label: '跟船', shortLabel: '跟', icon: Video, description: SCENE_CAMERA_SHOTS.chase.description },
  { id: SCENE_CAMERA_SHOTS.orbit.id, label: '环绕', shortLabel: '环', icon: Orbit, description: SCENE_CAMERA_SHOTS.orbit.description },
  { id: SCENE_CAMERA_SHOTS.tactical.id, label: '战术', shortLabel: '战', icon: Compass, description: SCENE_CAMERA_SHOTS.tactical.description },
  { id: SCENE_CAMERA_SHOTS.topDown.id, label: '顶视', shortLabel: '顶', icon: ArrowDownFromLine, description: SCENE_CAMERA_SHOTS.topDown.description },
  { id: 'closeup', label: '特写', shortLabel: '写', icon: Crosshair, description: '按当前步骤自动聚焦主桨推进或甲板堆箱视角' },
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
function ContainerWater({
  state,
  resetToken,
  livePoseRef,
  liveSpeedRef,
  directorVisualRef,
  waveCondition,
}: {
  state: ContainerSimulationState;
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
      vesselLengthMeters={399.9} vesselBeamMeters={61.5}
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
          radiusM: dv.waterCutawayRadiusM ?? 110,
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

// ============ 3D 场景组件 ============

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
  livePoseRef,
  liveSpeedRef,
  waveVisual,
}: {
  state: ContainerSimulationState;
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
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveSpeedRef: React.MutableRefObject<number>;
  waveVisual?: ExperimentWaveVisual;
}) {
  const { directorEnabled, replayDirectorSignal, hullXRay: menuHullXRay } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('container', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('container'), []);
  const isActivelyRunning = state.isRunning && !state.isPaused;
  const activeEventId = Math.abs(toDegrees(state.rollAngle)) > 6 ? 'roll-warning' : null;

  return (
    <>
      <PerspectiveCamera makeDefault position={[-500, 200, 500]} fov={60} near={1} far={50000} />

      <Suspense fallback={null}>
        <EnvironmentScene subjectPositionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />
        <MarineSceneLayoutObjects layoutId="harbor-entrance-channel" />
      </Suspense>
      <SoundscapeAmbienceDriver />
      <SceneQualityDriver />
        <MarinePerformanceEvidenceProbe contextInput={() => ({ vesselId: 'container', cameraView: String(cameraMode), seaState: waveVisual?.equivalentSeaState ?? 3 })} />
      <Suspense fallback={null}>
        <ContainerWater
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
        radiusM={135}
      />

      {/* 参考网格 */}
      {showGrid ? (
        <Grid name="marine-grid"
          args={[20000, 20000]}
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

      {/* 航迹线 */}
      <TrajectoryLine points={trajectory} waterOriginSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />

      {/* 风向指示器（风场控制联动的实验仪器，常驻，60Hz 跟随船位） */}
      <WindIndicator
        livePoseRef={livePoseRef}
        windDirection={toRadians(state.windDirection)}
        windSpeed={state.windSpeed}
      />

      {/* 航向指示器（教学标注门控，默认关闭） */}
      <TeachingAnnotationsGate
        livePoseRef={livePoseRef}
        targetHeading={state.targetHeading}
      />

      {/* 集装箱船模型 */}
      <Suspense
        fallback={(
          <ModelLoadingPlaceholder
            label="集装箱船模型加载中"
            sublabel="场景已就绪，可先查看风场与航向参考"
          />
        )}
      >
        <ContainerShipModel
          position={state.position}
          heading={toRadians(state.heading)}
          rollAngle={state.rollAngle}
          draftM={state.draftM}
          heaveM={state.heaveM}
          pitchAngle={state.pitchAngle}
          hullXRay={directorHullXRay}
          focusHighlightKey={focusHighlightKey}
          onModelReady={() => setModelReady(true)}
          simRef={simRef}
          poseRef={livePoseRef}
          resetToken={resetToken}
        />
      </Suspense>


      {/* 相机控制 */}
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
        shipLength={containerMscSceneVisual.shipLengthMeters}
        controlsRef={controlsRef}
        resetSignal={resetSignal}
        hullCollider={hullCollider}
        allowInterior={menuHullXRay}
        director={{
          enabled: directorEnabled,
          modelReady,
          isRunning: isActivelyRunning,
          script: directorScript,
          stepKey: `container:${activeSeq}`,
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

// ============ 主仿真组件 ============

function containerStateFromFrame(frame: VesselSessionFrame, running: boolean, completed: boolean): ContainerSimulationState {
  const actual = frame.truth.actuator_states;
  const controller = frame.containerController;
  const models = frame.input.containerSpeed?.models;
  const weights = controller?.modelWeights;
  const weighted = (property: 'k' | 't_s') => models && weights ? models.reduce((sum, model, index) =>
    sum + weights[index] * (model.operatingModel.structure.kind === 'fopdt' ? model.operatingModel.structure[property] : NaN), 0) : NaN;
  const wind = frame.samples.find((sample) => sample.signal === 'WindSpeed')?.measurement.value;
  const direction = frame.samples.find((sample) => sample.signal === 'WindDirection')?.measurement.value;
  return {isRunning: running, isPaused: !running && frame.timeS > 0 && !completed, isCompleted: completed,
    time: frame.timeS, position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]},
    heading: frame.attitudeDeg.heading, yawRate: frame.truth.body_velocity[5] * 180 / Math.PI,
    rudder: (actual.control_surface_angles_rad[0] ?? 0) * 180 / Math.PI, speed: frame.waterVelocityBody[0],
    loadRatio: 0, rollAngle: toRadians(frame.attitudeDeg.roll), pitchAngle: toRadians(frame.attitudeDeg.pitch),
    heaveM: -frame.truth.position_ned[2], draftM: frame.parameters.draftM, seaState: frame.waveModel?.firstOrderEnabled ? 3 : 0,
    massKg: frame.parameters.massKg, gmM: frame.parameters.effectiveGmTransverseM, windAreas: frame.parameters.windAreasM2,
    powerW: actual.motor_torques_nm.reduce((sum, torque, index) => sum + torque * actual.propeller_shaft_speed_rad_s[index], 0),
    fuelKg: frame.teachingFuel?.state.fuel_kg ?? 0, voyage: frame.containerVoyage,
    windSpeed: wind ?? 0, windDirection: direction ?? 0, targetHeading: frame.headingReferenceDeg ?? frame.input.targetHeadingDeg,
    controlMode: frame.input.controlMode, gainSchedulingEnabled: frame.input.containerSpeed?.schedulingEnabled ?? false,
    currentK: weighted('k'), currentT: weighted('t_s'),
    speedError: controller?.errorMps ?? 0};
}

export default function ContainerSimulation({ ticket = '' }: { ticket?: string }) {
  const session = useVesselExperiment(containerExperiment, ticket, containerCourseAdapter);
  const sessionRef = useRef(session); sessionRef.current = session;
  const frameRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const lastHudUpdateRef = useRef(0);
  const lastTrajectoryRef = useRef(0);
  const markRef = useRef(-1);
  const clockRef = useRef(new SimulationClock({dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS}));
  const batchCarryRef = useRef(0);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const speedScaleRef = useRef(8);
  const bindingRef = useRef<BindingTelemetrySource>({rudderDeg: 0, speedMps: 8, attainedCount: 0, advancing: false});
  const livePoseRef = useRef<FleetShipLivePose>({
    position: {x: 0, z: 0},
    headingRad: 0,
    waterY: vesselWaterlineY(),
    pitchRad: 0,
    rollRad: 0,
  });
  const liveSpeedRef = useRef(8);
  const [cameraMode, setCameraMode] = useState('chase');
  const { showGrid, toggleGrid, finishGridIntro } = useMarineGridVisibility();
  const [speedScale, setSpeedScale] = useState(8);
  const { fastComputeMode, actualSpeedScale, recordSimProgress, toggleFastComputeMode } = useFastComputeMode({
    running: Boolean(session.course?.running),
    activeSeq: session.activeSeq,
    speedScale,
    notifyFeedback: session.notifyFeedback,
  });
  const recordSimProgressRef = useRef(recordSimProgress);
  recordSimProgressRef.current = recordSimProgress;
  const [resetCount, setResetCount] = useState(0);
  const [viewResetCount, setViewResetCount] = useState(0);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const sceneTheme = useSimulationSceneTheme();

  const handleHeroIntroComplete = useCallback(() => {
    finishGridIntro();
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
  }, [finishGridIntro]);
  const [trajectory, setTrajectory] = useState<Vector2[]>([]);
  const [simState, setSimState] = useState<ContainerSimulationState>({isRunning: false, isPaused: false, isCompleted: false,
    time: 0, position: {x: 0, z: 0}, heading: 0, yawRate: 0, rudder: 0, speed: 8, loadRatio: .6,
    rollAngle: 0, pitchAngle: 0, heaveM: 0, draftM: 16.8, seaState: 0, massKg: 216e6, gmM: 2,
    powerW: 0, fuelKg: 0, windSpeed: 0, windDirection: 0, targetHeading: 0,
    controlMode: 'pd', gainSchedulingEnabled: false, currentK: NaN, currentT: NaN, speedError: 0});

  const syncLivePose = useCallback((frame: VesselSessionFrame) => {
    livePoseRef.current = {
      position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]},
      headingRad: toRadians(frame.attitudeDeg.heading),
      waterY: vesselWaterlineY(-frame.truth.position_ned[2]),
      pitchRad: frame.attitudeDeg.pitch * Math.PI / 180,
      rollRad: frame.attitudeDeg.roll * Math.PI / 180,
    };
    liveSpeedRef.current = frame.waterVelocityBody[0];
  }, []);
  const syncLivePoseRef = useRef(syncLivePose);
  syncLivePoseRef.current = syncLivePose;

  useEffect(() => {
    const course = sessionRef.current.course;
    const frame = course?.ready ? course.read() : null;
    if (!frame || !course) return;
    syncLivePose(frame);
    const next = containerStateFromFrame(frame, false, course.completed);
    const loadingRatio = containerCourseAdapter.configuration(sessionRef.current.activeSeq, course.settings).loadingRatio;
    next.loadRatio = loadingRatio ?? .6;
    bindingRef.current = resolveStepVisualLinkage('container', sessionRef.current.activeSeq, {
      rudderDeg: (frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0) * 180 / Math.PI,
      speedMps: frame.waterVelocityBody[0],
      shaftRpm: (frame.truth.actuator_states.propeller_shaft_speed_rad_s[0] ?? 0) * 30 / Math.PI,
      loadingRatio,
      advancing: false,
    }).bindingPatch;
    setSimState(next); setTrajectory([]); setResetCount((value) => value + 1);
    clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = 0;
    lastHudUpdateRef.current = 0; lastTrajectoryRef.current = 0;
    markRef.current = vesselSampleMark(frame.timeS);
  }, [session.course?.ready, session.activeSeq, syncLivePose]);

  const simulationLoop = useCallback((timestamp: number) => {
    const current = sessionRef.current;
    const course = current.course;
    if (!course?.ready || !course.running) return;
    const elapsed = getSimulationDeltaFromMilliseconds(timestamp, lastTimeRef.current, speedScaleRef.current);
    lastTimeRef.current = timestamp;
    let pendingSeconds = 0;
    clockRef.current.advance(elapsed, (dt) => {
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
          const lastIndex = newPoints.length - 1;
          for (let i = 0; i <= lastIndex; i += 1) {
            const pt = newPoints[i];
            const mark = vesselSampleMark(pt.timeS);
            if (mark > markRef.current || (!course.running && i === lastIndex)) {
              markRef.current = Math.max(markRef.current, mark);
              const sample = containerCourseTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = containerCourseTraceSamples([newPoints[lastIndex]])[0];
          if (latestSample) current.trackLatest(latestSample);
        }
      }
    }
    if (frame) {
      livePoseRef.current = {
        position: {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]},
        headingRad: toRadians(frame.attitudeDeg.heading),
        waterY: vesselWaterlineY(-frame.truth.position_ned[2]),
        pitchRad: frame.attitudeDeg.pitch * Math.PI / 180,
        rollRad: frame.attitudeDeg.roll * Math.PI / 180,
      };
      liveSpeedRef.current = frame.waterVelocityBody[0];
      const loadingRatio = course.configuration?.loadingRatio
        ?? containerCourseAdapter.configuration(current.activeSeq, course.settings).loadingRatio;
      bindingRef.current = resolveStepVisualLinkage('container', current.activeSeq, {
        rudderDeg: (frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0) * 180 / Math.PI,
        speedMps: frame.waterVelocityBody[0],
        shaftRpm: (frame.truth.actuator_states.propeller_shaft_speed_rad_s[0] ?? 0) * 30 / Math.PI,
        loadingRatio,
        advancing: course.running,
      }).bindingPatch;
      if (course.running) recordSimProgressRef.current(timestamp, frame.timeS);
    }
    if (frame && (timestamp - lastHudUpdateRef.current >= 125 || frame.paused || !course.running)) {
      const next = containerStateFromFrame(frame, course.running, course.completed);
      next.loadRatio = course.configuration?.loadingRatio
        ?? containerCourseAdapter.configuration(current.activeSeq, course.settings).loadingRatio
        ?? .6;
      setSimState(next); lastHudUpdateRef.current = timestamp;
    }
    if (frame && (timestamp - lastTrajectoryRef.current >= 350 || !course.running)) {
      lastTrajectoryRef.current = timestamp;
      const position = {x: frame.truth.position_ned[0], z: frame.truth.position_ned[1]};
      setTrajectory((previous) => [...previous.slice(-600), position]);
    }
    if (course.running) frameRef.current = requestAnimationFrame(simulationLoop);
  }, []);

  useEffect(() => {speedScaleRef.current = speedScale;}, [speedScale]);
  useEffect(() => {
    if (session.course?.running) {
      clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = performance.now();
      frameRef.current = requestAnimationFrame(simulationLoop);
    } else {
      const course = sessionRef.current.course;
      const frame = course?.read();
      if (frame && course) {
        syncLivePoseRef.current(frame);
        const next = containerStateFromFrame(frame, false, course.completed);
        next.loadRatio = course.configuration?.loadingRatio
          ?? containerCourseAdapter.configuration(sessionRef.current.activeSeq, course.settings).loadingRatio
          ?? .6;
        setSimState(next);
      }
      bindingRef.current = {...bindingRef.current, advancing: false};
    }
    return () => {if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);};
  }, [session.course?.running, simulationLoop]);

  const assessmentTradeoff = computeContainerTradeoffMetrics({
    timeS: simState.time,
    positionX: simState.position.x,
    speedMps: simState.speed,
    powerW: simState.powerW,
    fuelKg: simState.fuelKg,
    rudderDeg: simState.rudder,
    voyage: simState.voyage,
  });

  const waveVisual = useMemo(
    () => resolveExperimentWaveVisual(session.course?.configuration, simState.seaState),
    [session.course?.configuration, simState.seaState],
  );

  return (
    <SceneEnvironmentProvider>
    <SceneSoundscapeProvider>
    <TeachingAnnotationsProvider>
    <SceneQualityProvider>
    <div className={simulationUi.root} data-sim-ui>
      <SceneQualityAttributes />
      <MarineCanvas preloadShipId="container" shadows={{ type: THREE.PCFShadowMap }} idle={!session.course?.running || fastComputeMode} renderKey={`${session.activeSeq}-${cameraMode}-${viewResetCount}-${resetCount}`}>
        <Scene
          state={simState}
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
          livePoseRef={livePoseRef}
          liveSpeedRef={liveSpeedRef}
          waveVisual={waveVisual}
        />
      </MarineCanvas>

      <VesselExperimentDocks
        experiment={containerExperiment}
        session={session}
        hasExternalOnboardingTour
        simTimeS={simState.time}
        status={<HUD state={simState} stepSequence={session.step.seq} />}
        controls={<ContainerCourseControls session={session} timeS={simState.time} />}
        assessment={(
          <div className="space-y-4">
            <VesselCourseEvidencePanel
              session={session}
              courseKey="container"
              stepSequence={session.step.seq}
              defaultChannel="shaft-reference-to-speed"
            />
            {session.step.seq >= 7 && session.step.seq <= 19 ? (
              <SimulationAssessmentPanel
                pendingReview
                title="航速与航次评估"
                metrics={[
                  { id: 'speed-error', label: '航速跟踪偏差', value: Math.abs(simState.speedError), max: 2, better: 'lower', unit: 'm/s', precision: 2 },
                  { id: 'voyage-eta', label: '6000m 进度 / ETA', value: assessmentTradeoff.projectedEtaS ?? 900, max: 1200, better: 'lower', unit: 's', precision: 1 },
                  { id: 'teaching-fuel', label: '累计教学油耗', value: simState.fuelKg, max: 6000, better: 'lower', unit: 'kg', precision: 1 },
                  { id: 'cross-track', label: '航迹横偏', value: Math.abs(simState.voyage?.progress.maximumCrossTrackM ?? simState.position.z), max: 150, better: 'lower', unit: 'm', precision: 1 },
                ]}
              />
            ) : null}
            <p className="text-xs leading-5 text-platform-fg-secondary">采用冻结教学标称参数与代表波浪工况，燃油属于教学估计。本人局部模型的残差及调度超域随证据保存。</p>
          </div>
        )}
      />

      <SimulationTopBar
        title="MSC 集装箱船航速与准点"
        subtitle="变质量模型 · 风载荷耦合 · 增益调度"
        badge="Container / OBE"
      />

      {/* 视角切换器 */}
      <CameraViewSwitcher
        currentMode={cameraMode}
        onModeChange={setCameraMode}
        onViewReset={() => setViewResetCount((previous) => previous + 1)}
        views={CAMERA_SHOT_VIEWS}
        gridEnabled={showGrid}
        onToggleGrid={toggleGrid}
        speedScale={speedScale}
        onSpeedChange={setSpeedScale}
        maxSpeedScale={8}
        actualSpeedScale={actualSpeedScale}
        fastComputeMode={fastComputeMode}
        onToggleFastCompute={toggleFastComputeMode}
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
