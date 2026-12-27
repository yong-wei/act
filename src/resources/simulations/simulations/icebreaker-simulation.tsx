'use client';
import { MarineGrid as Grid, useMarineGridVisibility } from '../scene/lines/marine-grid';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

/**
 * 雪龙2号极地科考破冰船仿真
 * 保留既有场景和面板，投影六自由度接触、有限浮冰与受限双吊舱会话。
 */

import { Suspense, useState, useRef, useCallback, useEffect, useMemo, type MutableRefObject, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { MarineCanvas } from '../scene/marine-canvas';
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
import { SimulationTopBar, simulationUi } from '../components/simulation-ui';
import { icebreakerCourseExperiment as iceExperiment, icebreakerTraceSamples } from '../experiments/icebreaker-experiment';
import { icebreakerCourseAdapter } from '../experiments/icebreaker-course-adapter';
import { IcebreakerCourseControls } from '../experiments/icebreaker-course-controls';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { IceContactField } from '../scene/ice-contact-field';
import { vesselSampleMark } from './vessel-experiment';
import { VesselCourseEvidencePanel, VesselExperimentDocks } from './vessel-experiment-panels';
import { useVesselExperiment } from './use-vessel-experiment';
import { useSimulationSceneTheme, simulationScenePalette, type SimulationSceneTheme } from '../components/simulation-theme';
import {
  EnvironmentScene,
  MarineSceneLayoutObjects,
  SceneEnvironmentProvider,
  useEnvironmentWaterColors,
} from '../scene/environment';
import { GERSTNER_WATER_BASE_Y } from '../scene/water';
import { SceneSoundscapeProvider, SoundscapeAmbienceDriver } from '../scene/audio';
import { nedHeadingToLocalYawRad, TeachingAnnotationsProvider, useTeachingAnnotations } from '../scene/annotations';
import { SceneQualityDriver, SceneQualityProvider, useSceneQuality, MarinePerformanceEvidenceProbe } from '../scene/quality';
import { ScenePostEffects } from '../scene/post';
import { icebreakerXuelongSceneVisual } from '../profiles/icebreaker-xuelong-scene';
import { platformHeadingToSceneRad } from '../scene/heading';
import { WaterHuggingLine } from '../scene/lines';
import { ArrowDownFromLine, Compass, Crosshair, Gauge, Orbit, Snowflake, Video } from 'lucide-react';

import {
  SimPanelSection, SimPanelStack, SimReadout, SimReadoutGrid, SimStatusStrip, SimNotice,
} from '../components/simulation-panels';
import { icebreakerXuelongProfile } from '../profiles/icebreaker-xuelong';
import type { Vector2 } from '../core/types';
import { toRadians, toDegrees, XUELONG_ICEBREAKER_PARAMS } from '../core/constants';
import { SIMULATION_FIXED_STEP_SECONDS, SIMULATION_MAX_SUB_STEPS, getSimulationDeltaFromMilliseconds, planAdaptiveBatchStep } from '../lib/simulation-timing';

// ============ 着色器材质 ============

/** 破冰船模型 */
function IcebreakerModel(props: {
  position: Vector2;
  heading: number;
  azimuth1: number;
  azimuth2: number;
  simRef: MutableRefObject<BindingTelemetrySource>;
  poseRef?: MutableRefObject<FleetShipLivePose | null>;
  resetToken: number;
  rollRad: number;
  pitchRad: number;
  heaveM: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
}) {
  return (
    <VersionedFleetShip
      logicalId="icebreaker"
      simRef={props.simRef}
      poseRef={props.poseRef}
      position={props.position}
      waterY={GERSTNER_WATER_BASE_Y + props.heaveM}
      extraEuler={{ x: props.pitchRad, z: props.rollRad }}
      headingRad={props.heading}
      sceneLengthMeters={XUELONG_ICEBREAKER_PARAMS.LENGTH}
      resetToken={props.resetToken}
      hullXRay={props.hullXRay}
      allowTeachingInternals
      focusHighlightKey={props.focusHighlightKey}
      onMountedUrl={() => props.onModelReady?.()}
      legacyYawOffsetRad={Math.PI / 2}
      fallbackDraftMeters={XUELONG_ICEBREAKER_PARAMS.DRAFT}
    />
  );
}

/** 航向指示器（按平台 NED 约定 forward = (cos h, 0, sin h) 与 60Hz 船位同步）。 */
function HeadingIndicator({
  livePoseRef,
  targetHeading,
}: {
  livePoseRef: MutableRefObject<FleetShipLivePose>;
  targetHeading: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const targetHeadingRef = useRef(targetHeading);
  targetHeadingRef.current = targetHeading;

  useFrame(() => {
    if (!groupRef.current) return;
    const pos = livePoseRef.current.position;
    groupRef.current.position.set(pos.x, 0, pos.z);
    groupRef.current.rotation.y = nedHeadingToLocalYawRad(toRadians(targetHeadingRef.current));
  });

  return (
    <group ref={groupRef} name="marine-annotations">
      <Line name="marine-annotations"
        points={[
          [0, 5, 0],
          [100, 5, 0],
        ]}
        color={simulationScenePalette.icebreakerPrimary}
        lineWidth={2}
        dashed
        dashSize={10}
        gapSize={5}
      />
    </group>
  );
}

/** 航迹线 */
function TrailLine({ points, waterOriginSampler, }: { points: Vector2[]; waterOriginSampler?: () => { x: number; z: number } }) {
  if (points.length < 2) return null;
  return <WaterHuggingLine points={points} waterOriginSampler={waterOriginSampler} color={simulationScenePalette.icebreakerPrimary} lineWidth={1} opacity={0.5} transparent />;
}

/** 3D 场景 */
// ============ 管线桥接组件 ============

const CAMERA_SHOT_VIEWS = [
  { id: SCENE_CAMERA_SHOTS.chase.id, label: '跟船', shortLabel: '跟', icon: Video, description: SCENE_CAMERA_SHOTS.chase.description },
  { id: SCENE_CAMERA_SHOTS.orbit.id, label: '环绕', shortLabel: '环', icon: Orbit, description: SCENE_CAMERA_SHOTS.orbit.description },
  { id: SCENE_CAMERA_SHOTS.tactical.id, label: '战术', shortLabel: '战', icon: Compass, description: SCENE_CAMERA_SHOTS.tactical.description },
  { id: SCENE_CAMERA_SHOTS.topDown.id, label: '顶视', shortLabel: '顶', icon: ArrowDownFromLine, description: SCENE_CAMERA_SHOTS.topDown.description },
  { id: 'closeup', label: '特写', shortLabel: '写', icon: Crosshair, description: '按当前步骤自动聚焦水下双吊舱与破冰船艏' },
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
function IcebreakerWater({
  playing,
  resetToken,
  inIce,
  livePoseRef,
  liveSpeedRef,
  directorVisualRef,
  waveCondition,
}: {
  playing: boolean;
  resetToken: number;
  inIce: boolean;
  livePoseRef: MutableRefObject<FleetShipLivePose>;
  liveSpeedRef: MutableRefObject<number>;
  directorVisualRef: MutableRefObject<DirectorVisualState>;
  waveCondition?: ExperimentWaveVisual;
}) {
  const water = useEnvironmentWaterColors();
  const { params } = useSceneQuality();
  const effectiveWave: ExperimentWaveVisual | undefined = inIce
    ? {
        ...(waveCondition ?? {
          presetCode: 'P0',
          windSpeedMps: 0,
          directionToDeg: 90,
          regularWave: false,
        }),
        summary: '极地浮冰海域',
        waveEnabled: false,
        hsMeters: 0,
        tpSeconds: 0,
        equivalentSeaState: 0,
      }
    : waveCondition;
  return (
    <MarineWater
      worldSpeedSampler={() => playing ? liveSpeedRef.current : 0}
      vesselLengthMeters={122.5} vesselBeamMeters={22.3}
      resetToken={resetToken}
      tier={params.waterTier}
      positionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
      shipHeadingSampler={() => platformHeadingToSceneRad(toDegrees(livePoseRef.current.headingRad))}
      waterCutawaySampler={() => {
        const dv = directorVisualRef.current;
        if (!dv.waterCutaway) return { enabled: false };
        const pos = livePoseRef.current.position;
        const focus = dv.waterCutawayFocusOffset
          ? resolveShipLocalWorldPoint(
              pos,
              platformHeadingToSceneRad(toDegrees(livePoseRef.current.headingRad)),
              { ...dv.waterCutawayFocusOffset, heightM: 0 },
            )
          : null;
        return {
          enabled: true,
          centerX: focus ? focus.x : pos.x,
          centerZ: focus ? focus.z : pos.z,
          radiusM: dv.waterCutawayRadiusM ?? 65,
          minAlpha: 0.18,
        };
      }}
      waterColor={water.waterColor}
      deepColor={water.deepColor}
      horizonColor={water.horizonColor}
      foamColor={simulationScenePalette.waterFoam}
      seaState={inIce ? 0 : (waveCondition?.equivalentSeaState ?? 3)}
      waveCondition={effectiveWave}
      sunDirection={water.sunDirection}
      sunIllumination={water.sunIllumination}
    />
  );
}

/** 教学标注开关门控：默认关闭，开启时显示目标航向指示。 */
function TeachingAnnotationsGate({
  livePoseRef,
  targetHeading,
}: {
  livePoseRef: MutableRefObject<FleetShipLivePose>;
  targetHeading: number;
}) {
  const { showAnnotations } = useTeachingAnnotations();
  if (!showAnnotations) return null;
  return <HeadingIndicator livePoseRef={livePoseRef} targetHeading={targetHeading} />;
}

function Scene({
  position,
  heading,
  targetHeading,
  azimuth1,
  azimuth2,
  trail,
  speed: _speed,
  playing,
  activeSeq,
  showGrid,
  sceneTheme,
  controlsRef,
  cameraMode,
  onCameraModeChange,
  onHeroIntroComplete,
  resetToken,
  resetSignal,
  simRef,
  livePoseRef,
  liveSpeedRef,
  frame,
  iceCoverageRef,
  waveVisual,
}: {
  position: Vector2;
  heading: number;
  targetHeading: number;
  azimuth1: number;
  azimuth2: number;
  trail: Vector2[];
  speed: number;
  playing: boolean;
  activeSeq: number;
  showGrid: boolean;
  sceneTheme: SimulationSceneTheme;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  cameraMode: string;
  onCameraModeChange: (mode: string) => void;
  onHeroIntroComplete: () => void;
  resetToken: number;
  resetSignal: number;
  simRef: MutableRefObject<BindingTelemetrySource>;
  livePoseRef: MutableRefObject<FleetShipLivePose>;
  liveSpeedRef: MutableRefObject<number>;
  frame: VesselSessionFrame | null;
  iceCoverageRef: MutableRefObject<number>;
  waveVisual?: ExperimentWaveVisual;
}) {
  const { directorEnabled, replayDirectorSignal, hullXRay: menuHullXRay } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('icebreaker', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('icebreaker'), []);
  const activeEventId = (frame?.iceContact?.contactCount ?? 0) > 0 ? 'ice-contact' : null;

  return (
    <>
      <PerspectiveCamera makeDefault position={[200, 150, 200]} fov={60} near={1} far={50000} />
      <OrbitControls
        ref={controlsRef}
        maxPolarAngle={Math.PI * 0.78}
        minDistance={10}
        maxDistance={2500}
        enablePan
        enableZoom
        enableRotate
      />
      <RightClickFreeModeBridge onRequestFreeMode={() => onCameraModeChange('free')} />
      <StayPutCameraController
        view={cameraMode}
        positionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
        headingSampler={() => platformHeadingToSceneRad(toDegrees(livePoseRef.current.headingRad))}
        shipLength={icebreakerXuelongSceneVisual.shipLengthMeters}
        controlsRef={controlsRef}
        resetSignal={resetSignal}
        hullCollider={hullCollider}
        allowInterior={menuHullXRay}
        director={{
          enabled: directorEnabled,
          modelReady,
          isRunning: playing,
          script: directorScript,
          stepKey: `icebreaker:${activeSeq}`,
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

      <Suspense fallback={null}>
        <EnvironmentScene subjectPositionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />
        <MarineSceneLayoutObjects
          layoutId="polar-ice-field"
          iceCoverageOverride={() => iceCoverageRef.current}
        />
      </Suspense>
      <IceContactField scene={frame?.iceScene} />
      <SoundscapeAmbienceDriver />
      <SceneQualityDriver />
        <MarinePerformanceEvidenceProbe contextInput={() => ({ vesselId: 'icebreaker', cameraView: String(cameraMode), seaState: waveVisual?.equivalentSeaState ?? 3 })} />
      <Suspense fallback={null}>
        <IcebreakerWater
          playing={playing}
          inIce={Boolean(frame?.iceScene)}
          livePoseRef={livePoseRef}
          liveSpeedRef={liveSpeedRef}
          directorVisualRef={directorVisualRef}
          waveCondition={waveVisual}
          resetToken={resetToken}
        />
      </Suspense>
      <UnderwaterAtmosphere
        subjectPositionSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })}
        radiusM={95}
      />

      <Suspense
        fallback={(
          <ModelLoadingPlaceholder
            label="破冰船模型加载中"
            sublabel="场景已就绪，可先查看冰区与航向目标"
          />
        )}
      >
        <IcebreakerModel
          position={position}
          heading={heading}
          azimuth1={azimuth1}
          azimuth2={azimuth2}
          rollRad={toRadians(frame?.attitudeDeg.roll ?? 0)}
          pitchRad={toRadians(frame?.attitudeDeg.pitch ?? 0)}
          heaveM={-(frame?.truth.position_ned[2] ?? 0)}
          hullXRay={directorHullXRay}
          focusHighlightKey={focusHighlightKey}
          onModelReady={() => setModelReady(true)}
          simRef={simRef}
          poseRef={livePoseRef}
          resetToken={resetToken}
        />
      </Suspense>

      <TeachingAnnotationsGate livePoseRef={livePoseRef} targetHeading={targetHeading} />
      <TrailLine points={trail} waterOriginSampler={() => ({ x: livePoseRef.current.position.x, z: livePoseRef.current.position.z })} />


      {showGrid ? (
        <Grid name="marine-grid"
          position={[0, 0.35, 0]}
          args={[20000, 20000]}
          cellSize={100}
          cellThickness={0.5}
          cellColor={sceneTheme.gridCellColor}
          sectionSize={500}
          sectionThickness={1}
          sectionColor={sceneTheme.gridSectionColor}
          fadeDistance={9000}
          fadeStrength={1}
          infiniteGrid
        />
      ) : null}
      <ScenePostEffects />
    </>
  );
}

// ============ UI 组件 ============

function IceStatusPanel({ frame }: { frame: VesselSessionFrame | null }) {
  const ice = frame?.iceContact;
  return <SimPanelSection title="冰区状态" icon={Snowflake}>
    <SimReadoutGrid>
      <SimReadout label="接触点" value={String(ice?.contactCount ?? 0)} />
      <SimReadout label="破碎面积" value={(ice?.brokenAreaM2 ?? 0).toFixed(1)} unit="m²" />
      <SimReadout label="冰接触纵向阻力" value={(-(ice?.loadBody[0] ?? 0) / 1000).toFixed(1)} unit="kN" />
      <SimReadout label="有限浮冰" value={String(ice?.floeCount ?? 0)} unit="块" />
      <SimReadout label="压碎耗散" value={((ice?.crushingWorkJ ?? 0) / 1e6).toFixed(3)} unit="MJ" />
      <SimReadout label="弯折破坏" value={((ice?.fractureWorkJ ?? 0) / 1e6).toFixed(3)} unit="MJ" />
      <SimReadout label="摩擦耗散" value={((ice?.frictionWorkJ ?? 0) / 1e6).toFixed(3)} unit="MJ" />
      <SimReadout label="浮冰水阻耗散" value={((ice?.waterDissipationJ ?? 0) / 1e6).toFixed(3)} unit="MJ" />
    </SimReadoutGrid>
    <p className="mt-2 text-xs leading-5 text-platform-fg-secondary">冰载荷与能量为模型真值。辨识只使用实际吊舱角与转艏速率量测。</p>
  </SimPanelSection>;
}

function AzipodStatusPanel({ frame }: { frame: VesselSessionFrame | null }) {
  const actual = frame?.truth.actuator_states;
  return <SimPanelSection title="Azipod 推进器" icon={Gauge}>
    <div className="space-y-2.5">
      {['左舷', '右舷'].map((side, index) => <SimReadoutGrid key={side}>
        <SimReadout label={`${side}实际偏转`} value={toDegrees(actual?.azimuth_angles_rad[index] ?? 0).toFixed(1)} unit="°" />
        <SimReadout label={`${side}实际轴速`} value={((actual?.propeller_shaft_speed_rad_s[index] ?? 0) * 30 / Math.PI).toFixed(1)} unit="rpm" />
        <SimReadout label={`${side}推力`} value={((frame?.propulsorThrustN?.[index] ?? 0) / 1000).toFixed(1)} unit="kN" />
        <SimReadout label={`${side}机械功率`} value={((actual?.motor_torques_nm[index] ?? 0)
          * (actual?.propeller_shaft_speed_rad_s[index] ?? 0) / 1e6).toFixed(2)} unit="MW" />
      </SimReadoutGrid>)}
    </div>
  </SimPanelSection>;
}

// ============ 主组件 ============

export default function IcebreakerSimulation({ ticket = '' }: { ticket?: string }) {
  const session = useVesselExperiment(iceExperiment, ticket, icebreakerCourseAdapter);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const lastHudRef = useRef(0);
  const lastTrailRef = useRef(0);
  const markRef = useRef(-1);
  const clockRef = useRef(new SimulationClock({ dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS }));
  const batchCarryRef = useRef(0);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const bindingRef = useRef<BindingTelemetrySource>({ rudderDeg: 0, speedMps: 0, attainedCount: 0, advancing: false });
  const livePoseRef = useRef<FleetShipLivePose>({
    position: { x: 0, z: 0 },
    headingRad: 0,
    waterY: GERSTNER_WATER_BASE_Y,
    pitchRad: 0,
    rollRad: 0,
  });
  const liveSpeedRef = useRef(0);
  const iceCoverageRef = useRef(0);
  const speedScaleRef = useRef(8);
  const [frame, setFrame] = useState<VesselSessionFrame | null>(null);
  const [trail, setTrail] = useState<Vector2[]>([]);
  const [cameraMode, setCameraMode] = useState('chase');
  const { showGrid, toggleGrid, finishGridIntro } = useMarineGridVisibility();
  const [resetCount, setResetCount] = useState(0);
  const [viewResetCount, setViewResetCount] = useState(0);
  const [speedScale, setSpeedScale] = useState(8);
  const { fastComputeMode, actualSpeedScale, recordSimProgress, toggleFastComputeMode } = useFastComputeMode({
    running: Boolean(session.course?.running),
    activeSeq: session.activeSeq,
    speedScale,
    notifyFeedback: session.notifyFeedback,
  });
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

  const syncLivePose = useCallback((next: VesselSessionFrame) => {
    livePoseRef.current = {
      position: { x: next.truth.position_ned[0], z: next.truth.position_ned[1] },
      headingRad: toRadians(next.attitudeDeg.heading),
      waterY: GERSTNER_WATER_BASE_Y - next.truth.position_ned[2],
      pitchRad: toRadians(next.attitudeDeg.pitch),
      rollRad: toRadians(next.attitudeDeg.roll),
    };
    liveSpeedRef.current = next.waterVelocityBody[0];
  }, []);

  useEffect(() => {
    const course = sessionRef.current.course;
    const initial = course?.ready ? course.read() : null;
    if (!initial) return;
    syncLivePose(initial);
    const actual = initial.truth.actuator_states;
    const initLinkage = resolveStepVisualLinkage('icebreaker', sessionRef.current.activeSeq, {
      advancing: false,
      speedMps: initial.waterVelocityBody[0],
      iceModeEnabled: Boolean(initial.iceScene),
      iceThicknessM: initial.iceScene?.thicknessM,
      azipod: {
        P: { azimuthRad: actual.azimuth_angles_rad[0] ?? 0, rpm: (actual.propeller_shaft_speed_rad_s[0] ?? 0) * 30 / Math.PI },
        S: { azimuthRad: actual.azimuth_angles_rad[1] ?? 0, rpm: (actual.propeller_shaft_speed_rad_s[1] ?? 0) * 30 / Math.PI },
      },
    });
    bindingRef.current = initLinkage.bindingPatch;
    iceCoverageRef.current = initLinkage.iceCoverage ?? 0;
    setFrame(initial);
    setTrail([]);
    setResetCount((value) => value + 1);
    clockRef.current.reset();
    batchCarryRef.current = 0;
    lastTimeRef.current = 0;
    lastHudRef.current = 0;
    lastTrailRef.current = 0;
    markRef.current = vesselSampleMark(initial.timeS);
  }, [session.course?.ready, session.activeSeq, syncLivePose]);

  const loop = useCallback((timestamp: number) => {
    const current = sessionRef.current;
    const course = current.course;
    if (!course?.ready || !course.running) return;
    const elapsed = getSimulationDeltaFromMilliseconds(timestamp, lastTimeRef.current, speedScaleRef.current);
    lastTimeRef.current = timestamp;
    let pendingSeconds = 0;
    clockRef.current.advance(elapsed, (dt) => {
      pendingSeconds += dt;
    });
    let next = course.read();
    const plan = next
      ? planAdaptiveBatchStep({
          currentTimeS: next.timeS,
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
        next = advanced;
        const newPoints = course.traceSlice(prevTraceLen);
        if (newPoints.length > 0) {
          for (const pt of newPoints) {
            const mark = vesselSampleMark(pt.timeS);
            if (mark > markRef.current) {
              markRef.current = mark;
              const sample = icebreakerTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = icebreakerTraceSamples([newPoints[newPoints.length - 1]])[0];
          if (latestSample) current.trackLatest(latestSample);
        }
      }
    }
    if (next) {
      syncLivePose(next);
      const actual = next.truth.actuator_states;
      const linkage = resolveStepVisualLinkage('icebreaker', current.activeSeq, {
        advancing: course.running,
        speedMps: next.waterVelocityBody[0],
        iceModeEnabled: Boolean(next.iceScene),
        iceThicknessM: next.iceScene?.thicknessM,
        azipod: {
          P: { azimuthRad: actual.azimuth_angles_rad[0] ?? 0, rpm: (actual.propeller_shaft_speed_rad_s[0] ?? 0) * 30 / Math.PI },
          S: { azimuthRad: actual.azimuth_angles_rad[1] ?? 0, rpm: (actual.propeller_shaft_speed_rad_s[1] ?? 0) * 30 / Math.PI },
        },
      });
      bindingRef.current = linkage.bindingPatch;
      iceCoverageRef.current = linkage.iceCoverage ?? 0;
      if (course.running) recordSimProgress(timestamp, next.timeS);
    }
    if (next && (timestamp - lastHudRef.current >= 125 || next.paused || !course.running)) {
      setFrame(next);
      lastHudRef.current = timestamp;
    }
    if (next && (timestamp - lastTrailRef.current >= 350 || !course.running)) {
      lastTrailRef.current = timestamp;
      const point = { x: next.truth.position_ned[0], z: next.truth.position_ned[1] };
      setTrail((previous) => [...previous.slice(-600), point]);
    }
    if (course.running) animationRef.current = requestAnimationFrame(loop);
  }, [syncLivePose, recordSimProgress]);

  useEffect(() => { speedScaleRef.current = speedScale; }, [speedScale]);
  useEffect(() => {
    if (session.course?.running) {
      clockRef.current.reset();
      batchCarryRef.current = 0;
      lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(loop);
    } else {
      const next = sessionRef.current.course?.read();
      if (next) {
        syncLivePose(next);
        setFrame(next);
      }
      bindingRef.current = { ...bindingRef.current, advancing: false };
    }
    return () => { if (animationRef.current !== null) cancelAnimationFrame(animationRef.current); };
  }, [session.course?.running, loop, syncLivePose]);

  const position = { x: frame?.truth.position_ned[0] ?? 0, z: frame?.truth.position_ned[1] ?? 0 };
  const heading = toRadians(frame?.attitudeDeg.heading ?? 0);
  const time = frame?.timeS ?? 0;
  const running = session.course?.running ?? false;
  const waveVisual = useMemo(
    () => resolveExperimentWaveVisual(session.course?.configuration, frame?.waveModel?.firstOrderEnabled ? 3 : 0),
    [session.course?.configuration, frame?.waveModel?.firstOrderEnabled],
  );
  return (
    <SceneEnvironmentProvider><SceneSoundscapeProvider><TeachingAnnotationsProvider><SceneQualityProvider>
      <div className={simulationUi.root} data-sim-ui>
        <SceneQualityAttributes />
        <MarineCanvas preloadShipId="icebreaker" shadows={{ type: THREE.PCFShadowMap }} idle={!running || fastComputeMode} renderKey={`${session.activeSeq}-${cameraMode}-${viewResetCount}-${resetCount}`}>
          <Scene position={position} heading={heading} targetHeading={frame?.input.targetHeadingDeg ?? 0}
            azimuth1={frame?.truth.actuator_states.azimuth_angles_rad[0] ?? 0}
            azimuth2={frame?.truth.actuator_states.azimuth_angles_rad[1] ?? 0}
            trail={trail} speed={frame?.waterVelocityBody[0] ?? 0} playing={running} activeSeq={session.activeSeq} showGrid={showGrid}
            sceneTheme={sceneTheme} controlsRef={controlsRef} cameraMode={cameraMode} onCameraModeChange={setCameraMode}
            onHeroIntroComplete={handleHeroIntroComplete}
            resetToken={resetCount} resetSignal={viewResetCount} simRef={bindingRef} livePoseRef={livePoseRef}
            liveSpeedRef={liveSpeedRef} frame={frame} iceCoverageRef={iceCoverageRef} waveVisual={waveVisual} />
        </MarineCanvas>
        <VesselExperimentDocks experiment={iceExperiment} session={session} hasExternalOnboardingTour simTimeS={time}
          status={<SimPanelStack>
            <SimStatusStrip state={running ? 'running' : time > 0 ? 'paused' : 'idle'} time={`${time.toFixed(1)}s`} />
            <SimPanelSection title="航行状态" icon={Compass}><SimReadoutGrid>
              <SimReadout label="航向" value={toDegrees(heading).toFixed(1)} unit="°" size="lg" />
              <SimReadout label="北向 / 东向" value={`${position.x.toFixed(1)} / ${position.z.toFixed(1)}`} unit="m" />
              <SimReadout label="对水航速" value={(frame?.waterVelocityBody[0] ?? 0).toFixed(2)} unit="m/s" />
              <SimReadout label="横摇 / 纵摇" value={`${(frame?.attitudeDeg.roll ?? 0).toFixed(2)} / ${(frame?.attitudeDeg.pitch ?? 0).toFixed(2)}`} unit="°" />
            </SimReadoutGrid></SimPanelSection>
            <IceStatusPanel frame={frame} /><AzipodStatusPanel frame={frame} />
          </SimPanelStack>}
          controls={<IcebreakerCourseControls session={session} timeS={time} />}
          assessment={(
            <div className="space-y-3">
              {Math.abs(position.z) > 25 ? <SimNotice tone="warning">实际横偏超过25m通道边界，本次结果继续保存。</SimNotice> : null}
              <VesselCourseEvidencePanel
                session={session}
                courseKey="icebreaker"
                stepSequence={session.step.seq}
                defaultChannel="azimuth-to-yaw"
              />
            </div>
          )} />
        <CameraViewSwitcher currentMode={cameraMode} onModeChange={setCameraMode}
          onViewReset={() => setViewResetCount((value) => value + 1)} views={CAMERA_SHOT_VIEWS}
          gridEnabled={showGrid} onToggleGrid={toggleGrid} speedScale={speedScale}
          onSpeedChange={setSpeedScale} maxSpeedScale={8} actualSpeedScale={actualSpeedScale}
          fastComputeMode={fastComputeMode} onToggleFastCompute={toggleFastComputeMode}
          className={simulationUi.cameraSwitcherPosition} />
        <SimulationTopBar title="雪龙2号吊舱与冰区控制" subtitle="双吊舱约束 · 六自由度冰接触 · 本人局部模型"
          badge={icebreakerXuelongProfile.name} />
        <SimulationOnboardingBridge
          open={onboardingOpen}
          onOpenReplay={() => setOnboardingOpen(true)}
          onClose={() => setOnboardingOpen(false)}
        />
      </div>
    </SceneQualityProvider></TeachingAnnotationsProvider></SceneSoundscapeProvider></SceneEnvironmentProvider>
  );
}
