'use client';
import { MarineGrid as Grid, useMarineGridVisibility } from '../scene/lines/marine-grid';

/** 天鲸原场景承载钢桩、锚缆、桥架和切削的常驻物理会话。 */
import {Suspense, useState, useRef, useCallback, useEffect, useMemo, type MutableRefObject, type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {OrbitControls, Html, PerspectiveCamera} from '@react-three/drei';
import type {OrbitControls as OrbitControlsImpl} from 'three-stdlib';
import * as THREE from 'three';
import {MarineCanvas} from '../scene/marine-canvas';
import {MarineWater} from '../scene/water/marine-water';
import {UnderwaterAtmosphere} from '../scene/water/underwater-atmosphere';
import {resolveExperimentWaveVisual} from '../scene/water/experiment-wave-sync';
import {resolveStepVisualLinkage} from '../scene';
import {SimulationClock} from '@/lib/simulation';
import {VersionedFleetShip, type FleetShipLivePose} from '../components/versioned-fleet-ship';
import type {BindingTelemetrySource} from '../components/semantic-bindings-rig';
import {RightClickFreeModeBridge} from '../components/camera-controller';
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
import {CameraViewSwitcher} from '../components/camera-view-switcher';
import { useFastComputeMode } from './use-fast-compute-mode';
import {ModelLoadingPlaceholder} from '../components/model-loading-placeholder';
import {SimulationTopBar, simulationUi} from '../components/simulation-ui';
import {dredgerCourseExperiment as dredgerExperiment, dredgerTraceSamples, DREDGER_MODE_LABELS} from '../experiments/dredger-experiment';
import {dredgerCourseAdapter} from '../experiments/dredger-course-adapter';
import {DredgerCourseControls} from '../experiments/dredger-course-controls';
import {vesselSampleMark} from './vessel-experiment';
import {VesselCourseEvidencePanel, VesselExperimentDocks} from './vessel-experiment-panels';
import {useVesselExperiment} from './use-vessel-experiment';
import type {VesselSessionFrame} from '@/lib/control-engine/vessel-session';
import {useSimulationSceneTheme, simulationScenePalette} from '../components/simulation-theme';
import {EnvironmentScene, MARINE_SCENE_LAYOUTS, marineLayoutSedimentPlume, MarineSceneLayoutObjects,
  SceneEnvironmentProvider, useEnvironmentWaterColors} from '../scene/environment';
import {GERSTNER_WATER_BASE_Y} from '../scene/water';
import {SceneSoundscapeProvider, SoundscapeAmbienceDriver} from '../scene/audio';
import {
  nedHeadingToLocalYawRad,
  TeachingAnnotationsProvider,
  useTeachingAnnotations,
} from '../scene/annotations';
import {SceneQualityDriver, SceneQualityProvider, useSceneQuality, MarinePerformanceEvidenceProbe} from '../scene/quality';
import {ScenePostEffects} from '../scene/post';
import {dredgerTianjingSceneVisual} from '../profiles/dredger-tianjing-scene';
import {platformHeadingToSceneRad} from '../scene/heading';
import {WaterHuggingLine} from '../scene/lines';
import {ArrowDownFromLine, Compass, Crosshair, Orbit, Video} from 'lucide-react';
import {SimNotice, SimPanelSection, SimPanelStack, SimReadout, SimReadoutGrid, SimStatusStrip} from '../components/simulation-panels';
import type {Vector2} from '../core/types';
import {toRadians, toDegrees, TIANJING_DREDGER_PARAMS} from '../core/constants';
import {SIMULATION_FIXED_STEP_SECONDS, SIMULATION_MAX_SUB_STEPS, getSimulationDeltaFromMilliseconds, planAdaptiveBatchStep} from '../lib/simulation-timing';

import type {ExperimentWaveVisual} from '../scene/water/experiment-wave-sync';

interface DredgerScenePose {x: number; y: number; psi: number; u: number; v: number}

// ============ 3D 组件 ============

/** 挖泥船模型 */
function DredgerModel(props: {
  position: Vector2;
  heading: number;
  simRef: MutableRefObject<BindingTelemetrySource>;
  poseRef?: MutableRefObject<FleetShipLivePose | null>;
  resetToken: number;
  heaveM: number;
  rollRad: number;
  pitchRad: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
}) {
  return (
    <VersionedFleetShip
      logicalId="dredger"
      simRef={props.simRef}
      poseRef={props.poseRef}
      position={props.position}
      waterY={GERSTNER_WATER_BASE_Y + props.heaveM}
      extraEuler={{x: props.pitchRad, z: props.rollRad}}
      headingRad={props.heading}
      sceneLengthMeters={120}
      resetToken={props.resetToken}
      hullXRay={props.hullXRay}
      allowTeachingInternals
      focusHighlightKey={props.focusHighlightKey}
      onMountedUrl={() => props.onModelReady?.()}
      legacyYawOffsetRad={0}
      fallbackDraftMeters={TIANJING_DREDGER_PARAMS.DRAFT}
    />
  );
}

/** 目标位置标记 */
function TargetMarker({ position, heading }: { position: Vector2; heading: number }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 2) * 2 + 5;
    }
  });

  return (
    <group name="marine-annotations" ref={groupRef} position={[position.x, 5, position.z]}>
      {/* 目标圆圈 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8, 10, 32]} />
        <meshBasicMaterial color={simulationScenePalette.success} side={THREE.DoubleSide} transparent opacity={0.6} />
      </mesh>
      {/* 航向箭头（锥体默认尖朝 +Y，先绕 Z 轴 -90° 放平至水平 +X，再按 NED 偏航旋转） */}
      <group rotation={[0, nedHeadingToLocalYawRad(toRadians(heading)), 0]}>
        <mesh rotation={[0, 0, -Math.PI / 2]} position={[0, 0, 0]}>
          <coneGeometry args={[3, 10, 8]} />
          <meshBasicMaterial color={simulationScenePalette.success} transparent opacity={0.8} />
        </mesh>
      </group>
      {/* 标签 */}
      <Html position={[0, 15, 0]} center>
        <div className="rounded bg-[hsl(var(--platform-brand-success)/0.78)] px-2 py-1 text-xs text-platform-fg-inverse">
          作业参考
        </div>
      </Html>
    </group>
  );
}

/** 航迹线 */
function TrajectoryLine({ points, waterOriginSampler, }: { points: Vector2[]; waterOriginSampler?: () => { x: number; z: number } }) {
  if (points.length < 2) return null;
  return <WaterHuggingLine points={points} waterOriginSampler={waterOriginSampler} color={simulationScenePalette.dredgerPrimary} lineWidth={2} />;
}

/** 相机控制器 */

// ============ UI 组件 ============

/** HUD 显示 */
function HUD({frame, isRunning}: {frame: VesselSessionFrame | null; isRunning: boolean}) {
  const point = frame?.dredger;
  const observation = point?.observation;
  const reading = (name: string, scale = 1, digits = 3) => {
    const sample = point?.samples.find((sample) => {
      const signal = typeof sample.signal === 'string' ? sample.signal
        : Object.entries(sample.signal).map(([key, index]) => `${key}${index}`)[0];
      return signal === name;
    })?.measurement;
    return sample?.quality === 'Good' && sample.value !== null ? (sample.value / scale).toFixed(digits) : '待量测';
  };
  const propulsionPower = frame?.truth.actuator_states.motor_torques_nm.reduce((sum, torque, index) =>
    sum + Math.max(0, torque * frame.truth.actuator_states.propeller_shaft_speed_rad_s[index]), 0) ?? 0;
  const power = propulsionPower + Math.max(0, observation?.cutterPowerW ?? 0)
    + (observation?.winchPowerW.reduce((sum, value) => sum + Math.max(0, value), 0) ?? 0);
  return <SimPanelStack>
    <SimStatusStrip state={isRunning ? 'running' : (frame?.timeS ?? 0) > 0 ? 'paused' : 'idle'}
      time={`${(frame?.timeS ?? 0).toFixed(1)}s`} />
    <SimPanelSection title="作业状态" icon={Crosshair} tone={frame?.dredgerController?.tripLatched ? 'warning' : 'neutral'}>
      <SimReadoutGrid>
        <SimReadout label="当前模式" value={point ? DREDGER_MODE_LABELS[point.mode] : '准备中'} span />
        <SimReadout label="横移速度量测" value={reading('SwaySpeed')} unit="m/s" />
        <SimReadout label="横移参考" value={(point?.referenceMps ?? 0).toFixed(3)} unit="m/s" />
        <SimReadout label="刀位深度量测" value={reading('Depth')} unit="m" />
        <SimReadout label="绞刀转速量测" value={reading('CutterRpm', 1, 2)} unit="rpm" />
        <SimReadout label="左缆张力量测" value={reading('CableTension0', 1000, 1)} unit="kN" />
        <SimReadout label="右缆张力量测" value={reading('CableTension1', 1000, 1)} unit="kN" />
        <SimReadout label="钢桩反力量测" value={reading('SpudForce', 1000, 1)} unit="kN" />
        <SimReadout label="台车行程" value={(observation?.carriageM ?? 0).toFixed(2)} unit="m" />
        <SimReadout label="实际移除体积" value={(observation?.productionM3 ?? 0).toFixed(3)} unit="m³" />
        <SimReadout label="正机械功率" value={(power / 1e6).toFixed(3)} unit="MW" />
      </SimReadoutGrid>
    </SimPanelSection>
    {frame?.dredgerController?.tripLatched ? <SimNotice tone="warning" title="作业保护已触发">
      已执行停止切削与抬刀保护，请根据实际张力、刀位和事件记录解释后续安全保持。
    </SimNotice> : null}
  </SimPanelStack>;
}

// ============ 管线桥接组件 ============

const CAMERA_SHOT_VIEWS = [
  { id: SCENE_CAMERA_SHOTS.chase.id, label: '跟船', shortLabel: '跟', icon: Video, description: SCENE_CAMERA_SHOTS.chase.description },
  { id: SCENE_CAMERA_SHOTS.orbit.id, label: '环绕', shortLabel: '环', icon: Orbit, description: SCENE_CAMERA_SHOTS.orbit.description },
  { id: SCENE_CAMERA_SHOTS.tactical.id, label: '战术', shortLabel: '战', icon: Compass, description: SCENE_CAMERA_SHOTS.tactical.description },
  { id: SCENE_CAMERA_SHOTS.topDown.id, label: '顶视', shortLabel: '顶', icon: ArrowDownFromLine, description: SCENE_CAMERA_SHOTS.topDown.description },
  { id: 'closeup', label: '特写', shortLabel: '写', icon: Crosshair, description: '按当前步骤自动聚焦绞刀桥架、绞车或定位钢桩' },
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

/** 海面颜色随环境预设、细分随质量档位的桥接组件（船位直读 ref）。 */
function DredgerWater({
  poseRef,
  resetToken,
  playing,
  plumeIntensityRef,
  directorVisualRef,
  waveCondition,
}: {
  poseRef: RefObject<DredgerScenePose>;
  resetToken: number;
  playing: boolean;
  plumeIntensityRef: RefObject<number>;
  directorVisualRef: MutableRefObject<DirectorVisualState>;
  waveCondition?: ExperimentWaveVisual;
}) {
  const water = useEnvironmentWaterColors();
  const { params } = useSceneQuality();
  const basePlume = marineLayoutSedimentPlume('shallow-construction-site');
  return (
    <MarineWater
      worldSpeedSampler={() => playing ? Math.hypot(poseRef.current.u, poseRef.current.v) : 0}
      vesselLengthMeters={127.5} vesselBeamMeters={23}
      resetToken={resetToken}
      tier={params.waterTier}
      positionSampler={() => ({ x: poseRef.current.x, z: poseRef.current.y })}
      shipHeadingSampler={() => platformHeadingToSceneRad(toDegrees(poseRef.current.psi))}
      waterCutawaySampler={() => {
        const dv = directorVisualRef.current;
        if (!dv.waterCutaway) return { enabled: false };
        const pos = { x: poseRef.current.x, z: poseRef.current.y };
        const focus = dv.waterCutawayFocusOffset
          ? resolveShipLocalWorldPoint(
              pos,
              platformHeadingToSceneRad(toDegrees(poseRef.current.psi)),
              { ...dv.waterCutawayFocusOffset, heightM: 0 },
            )
          : null;
        return {
          enabled: true,
          centerX: focus ? focus.x : pos.x,
          centerZ: focus ? focus.z : pos.z,
          radiusM: dv.waterCutawayRadiusM ?? 68,
          minAlpha: 0.18,
        };
      }}
      shoreSegments={MARINE_SCENE_LAYOUTS['shallow-construction-site'].shoreSegments}
      sedimentPlumeSampler={() => {
        if (!basePlume) return null;
        const intensity = plumeIntensityRef.current;
        return {
          ...basePlume,
          radiusMeters: basePlume.radiusMeters * (0.45 + intensity * 0.75),
          opacity: Math.min(1, Math.max(0.08, basePlume.opacity * (0.3 + intensity * 0.9))),
        };
      }}
      waterColor={water.waterColor}
      deepColor={water.deepColor}
      horizonColor={water.horizonColor}
      foamColor={simulationScenePalette.waterFoam}
      seaState={waveCondition?.equivalentSeaState ?? 3}
      waveCondition={waveCondition}
      sunDirection={water.sunDirection}
      sunIllumination={water.sunIllumination}
    />
  );
}

/** 教学标注开关门控：默认关闭，开启时显示目标点标记。 */
function TeachingAnnotationsGate({
  position,
  heading,
}: {
  position: Vector2;
  heading: number;
}) {
  const { showAnnotations } = useTeachingAnnotations();
  if (!showAnnotations) return null;
  return <TargetMarker position={position} heading={heading} />;
}

function DredgerCanvasContent({
  controlsRef,
  poseRef,
  livePoseRef,
  plumeIntensityRef,
  bindingRef,
  frame,
  trajectory,
  showGrid,
  sceneTheme,
  cameraMode,
  onRequestFreeMode,
  onHeroIntroComplete,
  activeSeq,
  resetCount,
  viewResetCount,
  isRunning,
  waveVisual,
}: {
  controlsRef: RefObject<OrbitControlsImpl | null>;
  poseRef: MutableRefObject<DredgerScenePose>;
  livePoseRef: MutableRefObject<FleetShipLivePose>;
  plumeIntensityRef: MutableRefObject<number>;
  bindingRef: MutableRefObject<BindingTelemetrySource>;
  frame: VesselSessionFrame | null;
  trajectory: Vector2[];
  showGrid: boolean;
  sceneTheme: ReturnType<typeof useSimulationSceneTheme>;
  cameraMode: string;
  onRequestFreeMode: () => void;
  onHeroIntroComplete: () => void;
  activeSeq: number;
  resetCount: number;
  viewResetCount: number;
  isRunning: boolean;
  waveVisual: ExperimentWaveVisual;
}) {
  const { directorEnabled, replayDirectorSignal, hullXRay: menuHullXRay } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('dredger', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('dredger'), []);
  const activeEventId =
    Boolean(frame?.dredgerController?.tripLatched) || (activeSeq === 18 && (frame?.timeS ?? 0) >= 180)
      ? 'cable-snap'
      : null;
  const shipPosition = { x: poseRef.current.x, z: poseRef.current.y };
  const shipHeading = poseRef.current.psi;

  return (
    <>
      <PerspectiveCamera makeDefault position={[300, 200, 300]} fov={60} near={1} far={50000} />
      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        enableRotate
        minDistance={10}
        maxDistance={2500}
        maxPolarAngle={Math.PI * 0.78}
      />
      <RightClickFreeModeBridge onRequestFreeMode={onRequestFreeMode} />

      <Suspense fallback={null}>
        <EnvironmentScene subjectPositionSampler={() => ({ x: poseRef.current.x, z: poseRef.current.y })} />
        <MarineSceneLayoutObjects layoutId="shallow-construction-site" />
      </Suspense>
      <SoundscapeAmbienceDriver />
      <SceneQualityDriver />
      <MarinePerformanceEvidenceProbe contextInput={() => ({ vesselId: 'dredger', cameraView: String(cameraMode), seaState: waveVisual.equivalentSeaState })} />
      <Suspense fallback={null}>
        <DredgerWater
          playing={isRunning}
          poseRef={poseRef}
          resetToken={resetCount}
          plumeIntensityRef={plumeIntensityRef}
          directorVisualRef={directorVisualRef}
          waveCondition={waveVisual}
        />
      </Suspense>
      <UnderwaterAtmosphere
        subjectPositionSampler={() => ({ x: poseRef.current.x, z: poseRef.current.y })}
        radiusM={95}
      />

      {/* 网格 */}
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
        />
      ) : null}

      {/* 目标标记（教学标注门控，默认关闭；坐标在控制面板数值可读） */}
      <TeachingAnnotationsGate position={{x: 0, z: 0}} heading={0} />

      {/* 挖泥船 */}
      <Suspense
        fallback={(
          <ModelLoadingPlaceholder
            label="挖泥船模型加载中"
            sublabel="场景已就绪，可先查看施工环境"
          />
        )}
      >
        <DredgerModel
          position={shipPosition}
          heading={shipHeading}
          simRef={bindingRef}
          poseRef={livePoseRef}
          resetToken={resetCount}
          heaveM={-(frame?.truth.position_ned[2] ?? 0)}
          rollRad={(frame?.attitudeDeg.roll ?? 0) * Math.PI / 180}
          pitchRad={(frame?.attitudeDeg.pitch ?? 0) * Math.PI / 180}
          hullXRay={directorHullXRay}
          focusHighlightKey={focusHighlightKey}
          onModelReady={() => setModelReady(true)}
        />
      </Suspense>

      {/* 航迹 */}
      {trajectory.length > 1 && <TrajectoryLine points={trajectory} waterOriginSampler={() => ({ x: poseRef.current.x, z: poseRef.current.y })} />}

      <StayPutCameraController
        view={cameraMode}
        positionSampler={() => ({ x: poseRef.current.x, z: poseRef.current.y })}
        headingSampler={() => platformHeadingToSceneRad(toDegrees(poseRef.current.psi))}
        shipLength={dredgerTianjingSceneVisual.shipLengthMeters}
        controlsRef={controlsRef}
        resetSignal={viewResetCount}
        hullCollider={hullCollider}
        allowInterior={menuHullXRay}
        director={{
          enabled: directorEnabled,
          modelReady,
          isRunning,
          script: directorScript,
          stepKey: `dredger:${activeSeq}`,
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

export function DredgerSimulation({ticket = ''}: {ticket?: string}) {
  const session = useVesselExperiment(dredgerExperiment, ticket, dredgerCourseAdapter);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const poseRef = useRef<DredgerScenePose>({x: 0, y: 0, psi: 0, u: 0, v: 0});
  const livePoseRef = useRef<FleetShipLivePose>({
    position: {x: 0, z: 0},
    headingRad: 0,
    waterY: GERSTNER_WATER_BASE_Y,
    pitchRad: 0,
    rollRad: 0,
  });
  const plumeIntensityRef = useRef(0.25);
  const bindingRef = useRef<BindingTelemetrySource>({rudderDeg: 0, speedMps: 0, attainedCount: 0, advancing: false, cutterRpm: 0});
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const lastHudRef = useRef(0);
  const lastTrailRef = useRef(0);
  const markRef = useRef(-1);
  const speedScaleRef = useRef(8);
  const clockRef = useRef(new SimulationClock({dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS}));
  const batchCarryRef = useRef(0);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [frame, setFrame] = useState<VesselSessionFrame | null>(null);
  const [trajectory, setTrajectory] = useState<Vector2[]>([]);
  const [cameraMode, setCameraMode] = useState('chase');
  const { showGrid, toggleGrid, finishGridIntro } = useMarineGridVisibility();
  const [speedScale, setSpeedScale] = useState(8);
  const { fastComputeMode, actualSpeedScale, recordSimProgress, toggleFastComputeMode } = useFastComputeMode({
    running: Boolean(session.course?.running),
    activeSeq: session.activeSeq,
    speedScale,
    notifyFeedback: session.notifyFeedback,
  });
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

  const projectFrame = useCallback((next: VesselSessionFrame) => {
    const actual = next.truth.actuator_states;
    const psi = (next.attitudeDeg.heading * Math.PI) / 180;
    poseRef.current = {x: next.truth.position_ned[0], y: next.truth.position_ned[1],
      psi, u: next.waterVelocityBody[0], v: next.waterVelocityBody[1]};
    livePoseRef.current = {
      position: {x: next.truth.position_ned[0], z: next.truth.position_ned[1]},
      headingRad: psi,
      waterY: GERSTNER_WATER_BASE_Y - next.truth.position_ned[2],
      pitchRad: (next.attitudeDeg.pitch * Math.PI) / 180,
      rollRad: (next.attitudeDeg.roll * Math.PI) / 180,
    };
    const linkage = resolveStepVisualLinkage('dredger', sessionRef.current.activeSeq, {
      timeS: next.timeS,
      advancing: sessionRef.current.course?.running ?? false,
      speedMps: Math.hypot(next.waterVelocityBody[0], next.waterVelocityBody[1]),
      swaySpeedMps: next.waterVelocityBody[1],
      rudderDeg: (actual.control_surface_angles_rad[0] ?? 0) * 180 / Math.PI,
      cutterRpm: next.dredger?.observation.cutterRpm ?? 0,
      cutterPhaseRad: next.truth.specialist_states[2] ?? 0,
      ladderAngleRad: next.truth.specialist_states[0] ?? 0,
      dredgerMode: next.dredger?.mode,
      carriageM: next.dredger?.observation.carriageM,
      tripLatched: Boolean(next.dredgerController?.tripLatched),
    });
    bindingRef.current = linkage.bindingPatch;
    plumeIntensityRef.current = linkage.sedimentPlumeIntensity ?? 0.25;
  }, []);
  useEffect(() => {
    const initial = sessionRef.current.course?.ready ? sessionRef.current.course.read() : null;
    if (!initial) return;
    projectFrame(initial); setFrame(initial); setTrajectory([]); setResetCount((value) => value + 1);
    clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = 0; lastHudRef.current = 0;
    lastTrailRef.current = 0; markRef.current = vesselSampleMark(initial.timeS);
  }, [session.course?.ready, session.activeSeq, projectFrame]);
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
              const sample = dredgerTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = dredgerTraceSamples([newPoints[newPoints.length - 1]])[0];
          if (latestSample) current.trackLatest(latestSample);
        }
      }
    }
    if (next) {
      projectFrame(next);
      if (course.running) recordSimProgress(timestamp, next.timeS);
    }
    if (next && (timestamp - lastHudRef.current >= 125 || next.paused || !course.running)) {
      setFrame(next);
      lastHudRef.current = timestamp;
    }
    if (next && (timestamp - lastTrailRef.current >= 350 || !course.running)) {
      lastTrailRef.current = timestamp;
      const point = {x: next.truth.position_ned[0], z: next.truth.position_ned[1]};
      setTrajectory((previous) => [...previous.slice(-600), point]);
    }
    if (course.running) animationRef.current = requestAnimationFrame(loop);
  }, [projectFrame, recordSimProgress]);
  useEffect(() => { speedScaleRef.current = speedScale; }, [speedScale]);
  useEffect(() => {
    if (session.course?.running) {
      clockRef.current.reset(); batchCarryRef.current = 0; lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(loop);
    } else {
      const next = sessionRef.current.course?.read();
      if (next) { projectFrame(next); setFrame(next); }
      bindingRef.current = {...bindingRef.current, advancing: false};
    }
    return () => { if (animationRef.current !== null) cancelAnimationFrame(animationRef.current); };
  }, [session.course?.running, loop, projectFrame]);
  const isRunning = session.course?.running ?? false;
  const waveVisual = useMemo(
    () => resolveExperimentWaveVisual(session.course?.configuration, 3),
    [session.course?.configuration],
  );

  return (
    <SceneEnvironmentProvider>
    <SceneSoundscapeProvider>
    <TeachingAnnotationsProvider>
    <SceneQualityProvider>
    <div className={simulationUi.root} data-sim-ui>
      <SceneQualityAttributes />
      {/* 3D 场景 */}
      <MarineCanvas preloadShipId="dredger" shadows={{ type: THREE.PCFShadowMap }} idle={!isRunning || fastComputeMode} renderKey={`${session.activeSeq}-${cameraMode}-${viewResetCount}-${resetCount}`}>
        <DredgerCanvasContent
          controlsRef={controlsRef}
          poseRef={poseRef}
          livePoseRef={livePoseRef}
          plumeIntensityRef={plumeIntensityRef}
          bindingRef={bindingRef}
          frame={frame}
          trajectory={trajectory}
          showGrid={showGrid}
          sceneTheme={sceneTheme}
          cameraMode={cameraMode}
          onRequestFreeMode={() => setCameraMode('free')}
          onHeroIntroComplete={handleHeroIntroComplete}
          activeSeq={session.activeSeq}
          resetCount={resetCount}
          viewResetCount={viewResetCount}
          isRunning={isRunning}
          waveVisual={waveVisual}
        />
      </MarineCanvas>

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

      <VesselExperimentDocks
        experiment={dredgerExperiment}
        session={session}
        hasExternalOnboardingTour
        simTimeS={frame?.timeS ?? 0}
        status={<HUD frame={frame} isRunning={isRunning} />}
        controls={<DredgerCourseControls session={session} timeS={frame?.timeS ?? 0} />}
        assessment={
          <VesselCourseEvidencePanel
            session={session}
            courseKey="dredger"
            stepSequence={session.step.seq}
            defaultChannel="winch-reference-to-sway"
          />
        }
      />

      <SimulationTopBar
        title="天鲸号工况切换与作业定位"
        subtitle="钢桩与弹性锚缆 · 桥架、绞刀及六自由度耦合"
        badge="天鲸号"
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

export default DredgerSimulation;
