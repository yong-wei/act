'use client';
import { MarineGrid as Grid, useMarineGridVisibility } from '../scene/lines/marine-grid';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

/**
 * 邮轮仿真组件
 * 爱达·魔都号 - 横摇耦合 + 减摇鳍 + 陷波滤波器
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { useSearchParams } from 'next/navigation';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ArrowDownFromLine, Compass, Crosshair, Navigation, Orbit, Timer, Video, Waves } from 'lucide-react';
import { MarineCanvas } from '../scene/marine-canvas';
import { vesselWaterlineY } from '../scene/water/water-datum';
import { MarineWater } from '../scene/water/marine-water';
import { resolveStepVisualLinkage } from '../scene';
import { SimulationClock } from '@/lib/simulation';
import { VersionedFleetShip, type FleetShipLivePose } from '@/resources/simulations/components/versioned-fleet-ship';
import type { BindingTelemetrySource } from '@/resources/simulations/components/semantic-bindings-rig';
import { RightClickFreeModeBridge } from '../components/camera-controller';
import { SCENE_CAMERA_SHOTS, StayPutCameraController, getStepDirectorScript, getVesselHullCollider, IDLE_DIRECTOR_VISUAL_STATE, resolveShipLocalWorldPoint, type DirectorVisualState } from '../scene/camera';
import { UnderwaterAtmosphere } from '../scene/water/underwater-atmosphere';
import { CameraViewSwitcher } from '../components/camera-view-switcher';
import { ModelLoadingPlaceholder } from '../components/model-loading-placeholder';
import {
  ONBOARDING_STORAGE_KEY,
  SimulationOnboardingTour,
  shouldShowOnboardingTour,
} from '../components/simulation-onboarding-tour';
import { SimulationTopBar, simulationUi } from '../components/simulation-ui';
import {
  SimChip,
  SimMeter,
  SimNotice,
  SimPanelSection,
  SimPanelStack,
  SimReadout,
  SimReadoutGrid,
  SimStatusStrip,
  SimSwitchInput,
  SimToggleRow,
} from '../components/simulation-panels';
import {
  useSimulationSceneTheme,
  simulationScenePalette,
  type SimulationSceneTheme,
} from '../components/simulation-theme';
import {
  EnvironmentScene,
  MARINE_SCENE_LAYOUTS,
  MarineSceneLayoutObjects,
  SceneEnvironmentProvider,
  useEnvironmentWaterColors,
} from '../scene/environment';
import { SceneSoundscapeProvider, SoundscapeAmbienceDriver } from '../scene/audio';
import {
  composeFleetShipWorldTransform,
  createFinLiftSmoother,
  nedHeadingToLocalYawRad,
  resolveShipLocalNodeAnchor,
  stepFinLiftSmoother,
  TeachingAnnotationsProvider,
  useTeachingAnnotations,
  type FinLiftSmootherState,
} from '../scene/annotations';
import {
  SceneQualityDriver,
  SceneQualityProvider,
  useSceneQuality,
  MarinePerformanceEvidenceProbe,
} from '../scene/quality';
import { ScenePostEffects } from '../scene/post';
import { cruiseAdoraSceneVisual } from '../profiles/cruise-adora-scene';
import { platformHeadingToSceneRad } from '../scene/heading';
import { WaterHuggingLine } from '../scene/lines';
import {
  formatWaveDirectionLabel,
  resolveExperimentWaveVisual,
  type ExperimentWaveVisual,
} from '../scene/water/experiment-wave-sync';

import type { Vector2 } from '../core/types';
import { readRunEvidence } from '@/features/simulations/local-evidence-store';
import { cruiseCourseExperiment as cruiseExperiment } from '../experiments/cruise-experiment';
import {
  cruiseCourseAdapter,
  cruiseCourseConfiguration,
  cruiseCourseTraceSamples,
  CRUISE_COURSE_STEPS,
} from '../experiments/cruise-course';
import { CruiseCourseControls } from '../experiments/cruise-course-controls';
import {
  computeCruiseMultiObjectiveMetrics,
  CruiseComfortReadout,
} from '../experiments/cruise-comfort-readout';
import {
  buildCruiseRunObservation,
  getCruiseRunObservation,
  recordCruiseRunObservation,
} from '../experiments/cruise-evidence';
import { vesselSampleMark } from './vessel-experiment';
import { VesselExperimentDocks, VesselCourseEvidencePanel } from './vessel-experiment-panels';
import { useVesselExperiment } from './use-vessel-experiment';
import type { VesselCruiseComfort, VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { toDegrees, toRadians, CRUISE_ADORA_PARAMS } from '../core/constants';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  getSimulationDeltaFromMilliseconds,
  planAdaptiveBatchStep,
} from '../lib/simulation-timing';

// ============ 类型定义 ============

interface CruiseSimulationState {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  time: number;
  position: Vector2;
  heading: number;
  yawRate: number;
  portPodDeg: number;
  starboardPodDeg: number;
  speed: number;
  rollAngle: number;
  pitchAngle: number;
  heaveM: number;
  draftM: number;
  targetHeading: number;
  seaState: number;
  comfort: VesselCruiseComfort | null;
  controller?: VesselSessionFrame['cruiseController'];
  portFinAngle: number;
  starboardFinAngle: number;
  actuatorLoads: number[] | null;
  runDurationSec: number;
}

interface CruiseLiveActuatorTelemetry {
  portFinDeg: number;
  starboardFinDeg: number;
  portPodDeg: number;
  starboardPodDeg: number;
  speedMps: number;
  draftM: number;
  finFaultLocked: boolean;
  running: boolean;
}

const CRUISE_ROUTE_START: Vector2 = { x: 0, z: 0 };
const CRUISE_ROUTE_STRAIGHT_DISTANCE = 160;
const CRUISE_ROUTE_TURN_HEADING = 20;
const CRUISE_ROUTE_EXTENSION = 5200;
const CRUISE_HEADING_PRIMARY = simulationScenePalette.cruiseHeadingPrimary;
const CRUISE_HEADING_SECONDARY = simulationScenePalette.cruiseHeadingSecondary;
function buildCruiseDesiredRoute(turning: boolean): Vector2[] {
  if (!turning) return [CRUISE_ROUTE_START, { x: CRUISE_ROUTE_EXTENSION, z: 0 }];
  const turnPoint: Vector2 = {
    x: CRUISE_ROUTE_START.x + CRUISE_ROUTE_STRAIGHT_DISTANCE,
    z: CRUISE_ROUTE_START.z,
  };
  const endPoint: Vector2 = {
    x: turnPoint.x + CRUISE_ROUTE_EXTENSION * Math.cos(toRadians(CRUISE_ROUTE_TURN_HEADING)),
    z: turnPoint.z + CRUISE_ROUTE_EXTENSION * Math.sin(toRadians(CRUISE_ROUTE_TURN_HEADING)),
  };
  return [CRUISE_ROUTE_START, turnPoint, endPoint];
}

function buildArrowWingPoints(
  start: [number, number, number],
  end: [number, number, number],
  arrowLength = 70,
  arrowWidth = 28,
): Array<[number, number, number]> {
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const bx = end[0] - ux * arrowLength;
  const bz = end[2] - uz * arrowLength;
  const lx = bx - uz * arrowWidth;
  const lz = bz + ux * arrowWidth;
  const rx = bx + uz * arrowWidth;
  const rz = bz - ux * arrowWidth;
  return [
    [lx, end[1], lz],
    [rx, end[1], rz],
  ];
}

function DirectionArrow({
  start,
  end,
  color,
  dashed = false,
  lineWidth = 2.6,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  dashed?: boolean;
  lineWidth?: number;
}) {
  const [leftWing, rightWing] = useMemo(() => buildArrowWingPoints(start, end), [start, end]);

  return (
    <>
      <Line
        name="marine-annotations"
        points={[start, end]}
        color={color}
        lineWidth={lineWidth}
        dashed={dashed}
        dashScale={28}
        dashSize={28}
        gapSize={14}
      />
      <Line name="marine-annotations" points={[leftWing, end]} color={color} lineWidth={lineWidth} />
      <Line name="marine-annotations" points={[rightWing, end]} color={color} lineWidth={lineWidth} />
    </>
  );
}

// ============ 邮轮模型组件 ============

function CruiseShipModel(props: {
  poseRef?: React.MutableRefObject<FleetShipLivePose>;
  position: Vector2;
  heading: number;
  rollAngle: number;
  pitchAngle: number;
  heaveM: number;
  draftM: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  resetToken: number;
}) {
  const scene = useThree((state) => state.scene);
  useFrame(() => {
    scene.userData.marineShipTelemetry = { roll: props.poseRef?.current.rollRad ?? props.rollAngle };
  });
  return (
    <group position={[0, 8.26 - props.draftM, 0]}>
      <VersionedFleetShip
        logicalId="luxury-liner"
        simRef={props.simRef}
        poseRef={props.poseRef}
        position={props.position}
        waterY={vesselWaterlineY(props.heaveM)}
        headingRad={props.heading}
        extraEuler={{ x: props.pitchAngle, z: props.rollAngle }}
        sceneLengthMeters={CRUISE_ADORA_PARAMS.LENGTH}
        resetToken={props.resetToken}
        hullXRay={props.hullXRay}
        allowTeachingInternals
        focusHighlightKey={props.focusHighlightKey}
        onMountedUrl={() => props.onModelReady?.()}
        legacyYawOffsetRad={0}
        fallbackDraftMeters={CRUISE_ADORA_PARAMS.DRAFT}
      />
    </group>
  );
}

// ============ 航迹线组件 ============

function TrajectoryLine({
  points,
  waterOriginSampler,
}: {
  points: Vector2[];
  waterOriginSampler?: () => { x: number; z: number };
}) {
  if (points.length < 2) return null;
  return (
    <WaterHuggingLine
      points={points}
      waterOriginSampler={waterOriginSampler}
      color={CRUISE_HEADING_PRIMARY}
      lineWidth={2.4}
    />
  );
}

function DesiredRouteLine({
  points,
  waterOriginSampler,
}: {
  points: Vector2[];
  waterOriginSampler?: () => { x: number; z: number };
}) {
  const arrowStart = points.length > 1 ? points[points.length - 2] : null;
  const arrowEnd = points.length > 1 ? points[points.length - 1] : null;
  if (points.length < 2) {
    return null;
  }

  return (
    <>
      <WaterHuggingLine
        points={points}
        waterOriginSampler={waterOriginSampler}
        color={CRUISE_HEADING_SECONDARY}
        lineWidth={2.2}
        dashed
        dashSize={36}
        gapSize={16}
      />
      {arrowStart && arrowEnd ? (
        <DirectionArrow
          start={[arrowStart.x, 1.2, arrowStart.z]}
          end={[arrowEnd.x, 1.2, arrowEnd.z]}
          color={CRUISE_HEADING_SECONDARY}
          dashed={false}
          lineWidth={2.2}
        />
      ) : null}
    </>
  );
}

// ============ 航向指示器 ============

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

  const targetEnd: [number, number, number] = [600, 2, 0];
  const currentEnd: [number, number, number] = [480, 2, 0];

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
        <DirectionArrow
          start={[0, 2, 0]}
          end={targetEnd}
          color={CRUISE_HEADING_SECONDARY}
          dashed
          lineWidth={2.2}
        />
      </group>
      <group ref={currentRef}>
        <DirectionArrow
          start={[0, 2, 0]}
          end={currentEnd}
          color={CRUISE_HEADING_PRIMARY}
          lineWidth={2.8}
        />
      </group>
    </group>
  );
}

// ============ 相机控制器 ============

// ============ 舒适度仪表盘 ============

function CruiseActuatorDiagram({ state }: { state: CruiseSimulationState }) {
  const [selection, setSelection] = useState(0);
  const devices = [
    {
      label: '左吊舱',
      position: '(-137.25，8.184，3)m',
      angle: state.portPodDeg,
      action: '水平推力改变纵荡、横荡与艏摇，安装高度同时产生横摇和纵摇力矩。',
    },
    {
      label: '右吊舱',
      position: '(-137.25，-8.184，3)m',
      angle: state.starboardPodDeg,
      action: '水平推力改变纵荡、横荡与艏摇，安装高度同时产生横摇和纵摇力矩。',
    },
    {
      label: '左减摇鳍',
      position: '(-15.25，15，2)m',
      angle: state.portFinAngle,
      action: '局部来流产生有限升力，差动鳍主要控制横摇，纵向安装点同时影响升沉和纵摇。',
    },
    {
      label: '右减摇鳍',
      position: '(-15.25，-15，2)m',
      angle: state.starboardFinAngle,
      action: '局部来流产生有限升力，差动鳍主要控制横摇，纵向安装点同时影响升沉和纵摇。',
    },
  ];
  const selected = devices[selection];
  return (
    <SimPanelSection title="执行器与六自由度" icon={Navigation}>
      <div
        className="relative mx-auto grid max-w-60 grid-cols-2 gap-x-12 gap-y-9 rounded-t-[45%] rounded-b-xl border border-platform-border px-2 pb-3 pt-9"
        role="group"
        aria-label="邮轮俯视执行器示意图"
      >
        <span className="absolute inset-x-0 top-2 text-center text-xs text-platform-fg-muted">船艏</span>
        {[2, 3, 0, 1].map((index) => (
          <button
            key={index}
            type="button"
            aria-pressed={selection === index}
            className={`rounded border px-1 py-2 text-xs ${selection === index ? 'border-platform-accent text-platform-accent' : 'border-platform-border text-platform-fg-secondary'}`}
            onClick={() => setSelection(index)}
          >
            {devices[index].label}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-platform-fg-secondary">
        {selected.label}，实际角度{selected.angle.toFixed(2)}°，船体安装坐标{selected.position}。
        {selected.action}
      </p>
      <p className="text-xs text-platform-fg-muted">
        全部执行器合力与合力矩，船体坐标顺序为纵向、横向、垂向、横摇、纵摇、艏摇。
      </p>
      <SimReadoutGrid>
        {['纵向力', '横向力', '垂向力', '横摇力矩', '纵摇力矩', '艏摇力矩'].map((label, index) => (
          <SimReadout
            key={label}
            label={label}
            value={state.actuatorLoads ? (state.actuatorLoads[index] / 1e6).toFixed(4) : '—'}
            unit={index < 3 ? 'MN' : 'MN·m'}
          />
        ))}
      </SimReadoutGrid>
    </SimPanelSection>
  );
}

function CruiseForceVectors({
  livePoseRef,
  liveActuatorRef,
  visible,
  finFaultLocked,
  resetToken,
}: {
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveActuatorRef: React.MutableRefObject<CruiseLiveActuatorTelemetry>;
  visible: boolean;
  finFaultLocked: boolean;
  resetToken: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const finPortGroupRef = useRef<THREE.Group>(null);
  const finStbdGroupRef = useRef<THREE.Group>(null);
  const finPortRingRef = useRef<THREE.Mesh>(null);
  const finStbdRingRef = useRef<THREE.Mesh>(null);
  const finPortArrowGroupRef = useRef<THREE.Group>(null);
  const finStbdArrowGroupRef = useRef<THREE.Group>(null);
  const finPortShaftRef = useRef<THREE.Mesh>(null);
  const finStbdShaftRef = useRef<THREE.Mesh>(null);
  const finPortConeRef = useRef<THREE.Mesh>(null);
  const finStbdConeRef = useRef<THREE.Mesh>(null);
  const finFaultBadgeRef = useRef<THREE.Group>(null);

  const podPortGroupRef = useRef<THREE.Group>(null);
  const podStbdGroupRef = useRef<THREE.Group>(null);
  const podPortShaftRef = useRef<THREE.Mesh>(null);
  const podStbdShaftRef = useRef<THREE.Mesh>(null);
  const podPortConeRef = useRef<THREE.Mesh>(null);
  const podStbdConeRef = useRef<THREE.Mesh>(null);

  const smoothersRef = useRef<{
    port: FinLiftSmootherState;
    starboard: FinLiftSmootherState;
    snapPending: boolean;
  }>({
    port: createFinLiftSmoother(),
    starboard: createFinLiftSmoother(),
    snapPending: true,
  });

  const anchorCacheRef = useRef<{
    resolved: boolean;
    portFinLocal: THREE.Vector3;
    stbdFinLocal: THREE.Vector3;
    portPodLocal: THREE.Vector3;
    stbdPodLocal: THREE.Vector3;
    portPodNode: THREE.Object3D | null;
    stbdPodNode: THREE.Object3D | null;
  }>({
    resolved: false,
    portFinLocal: new THREE.Vector3(20.19, -5.6, -15.25),
    stbdFinLocal: new THREE.Vector3(-20.19, -5.6, -15.25),
    portPodLocal: new THREE.Vector3(7, -6.55, -134.15),
    stbdPodLocal: new THREE.Vector3(-7, -6.55, -134.15),
    portPodNode: null,
    stbdPodNode: null,
  });

  useEffect(() => {
    anchorCacheRef.current.resolved = false;
    anchorCacheRef.current.portPodNode = null;
    anchorCacheRef.current.stbdPodNode = null;
    smoothersRef.current.port = createFinLiftSmoother();
    smoothersRef.current.starboard = createFinLiftSmoother();
    smoothersRef.current.snapPending = true;
  }, [resetToken, visible]);

  const {
    finShaftGeo,
    finConeGeo,
    podShaftGeo,
    podConeGeo,
    ringGeo,
    activeMat,
    alertMat,
    podMat,
    idleRingMat,
    alertRingMat,
  } = useMemo(() => {
    const finShaft = new THREE.CylinderGeometry(0.18, 0.18, 1, 10);
    const finCone = new THREE.ConeGeometry(0.65, 1.8, 12);
    const podShaft = new THREE.CylinderGeometry(0.24, 0.24, 1, 10);
    podShaft.rotateX(Math.PI / 2);
    const podCone = new THREE.ConeGeometry(0.85, 2.2, 12);
    podCone.rotateX(Math.PI / 2);
    // 内径 2.30m > 鳍叶半展 2.225m，配合 polygonOffset 彻底避免与 FIN_*_FOIL 共面闪烁。
    const ring = new THREE.RingGeometry(2.30, 2.75, 32);
    ring.rotateX(-Math.PI / 2);
    const active = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.success,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const alert = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.danger,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const pod = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.cruiseHeadingPrimary,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const idleRing = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.success,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const alertRing = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.danger,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    return {
      finShaftGeo: finShaft,
      finConeGeo: finCone,
      podShaftGeo: podShaft,
      podConeGeo: podCone,
      ringGeo: ring,
      activeMat: active,
      alertMat: alert,
      podMat: pod,
      idleRingMat: idleRing,
      alertRingMat: alertRing,
    };
  }, []);

  useEffect(() => {
    return () => {
      finShaftGeo.dispose();
      finConeGeo.dispose();
      podShaftGeo.dispose();
      podConeGeo.dispose();
      ringGeo.dispose();
      activeMat.dispose();
      alertMat.dispose();
      podMat.dispose();
      idleRingMat.dispose();
      alertRingMat.dispose();
    };
  }, [finShaftGeo, finConeGeo, podShaftGeo, podConeGeo, ringGeo, activeMat, alertMat, podMat, idleRingMat, alertRingMat]);

  useFrame(({ scene }, delta) => {
    if (!visible || !rootRef.current) return;
    const pose = livePoseRef.current;
    const act = liveActuatorRef.current;
    composeFleetShipWorldTransform(pose, 8.26 - act.draftM, 1, rootRef.current.position, rootRef.current.quaternion);

    const cache = anchorCacheRef.current;
    if (!cache.resolved) {
      const shipRoot = scene.getObjectByName('fleet-ship-root');
      const shipScale = CRUISE_ADORA_PARAMS.LENGTH / 323.6;
      const okPortFin = resolveShipLocalNodeAnchor(
        shipRoot,
        'FIN_PORT_FOIL',
        'box-center',
        [20.19 * shipScale, -5.6 * shipScale, -15.25 * shipScale],
        cache.portFinLocal,
      );
      const okStbdFin = resolveShipLocalNodeAnchor(
        shipRoot,
        'FIN_STARBOARD_FOIL',
        'box-center',
        [-20.19 * shipScale, -5.6 * shipScale, -15.25 * shipScale],
        cache.stbdFinLocal,
      );
      const okPortPod = resolveShipLocalNodeAnchor(
        shipRoot,
        'AMC_OUT_PROP_P',
        'origin',
        [7 * shipScale, -6.55 * shipScale, -134.15 * shipScale],
        cache.portPodLocal,
      );
      const okStbdPod = resolveShipLocalNodeAnchor(
        shipRoot,
        'AMC_OUT_PROP_S',
        'origin',
        [-7 * shipScale, -6.55 * shipScale, -134.15 * shipScale],
        cache.stbdPodLocal,
      );
      if (shipRoot && okPortFin && okStbdFin && okPortPod && okStbdPod) {
        cache.portPodNode = shipRoot.getObjectByName('AMC_OUT_POD_P') ?? null;
        cache.stbdPodNode = shipRoot.getObjectByName('AMC_OUT_POD_S') ?? null;
        cache.resolved = true;
      }
    }

    const smoothers = smoothersRef.current;
    const snap = !act.running || smoothers.snapPending;
    smoothers.snapPending = false;
    const dtSec = Math.min(Math.max(delta, 0), 0.1);
    const faultedPort = finFaultLocked || act.finFaultLocked;

    const updateFin = (
      group: THREE.Group | null,
      ring: THREE.Mesh | null,
      arrowGroup: THREE.Group | null,
      shaft: THREE.Mesh | null,
      cone: THREE.Mesh | null,
      localPos: THREE.Vector3,
      angleDeg: number,
      smoother: FinLiftSmootherState,
      faulted: boolean,
    ) => {
      if (group) group.position.copy(localPos);
      if (ring) {
        ring.material = faulted ? alertRingMat : idleRingMat;
        ring.renderOrder = 2;
      }
      const lift = stepFinLiftSmoother(smoother, angleDeg, dtSec, { snap });
      if (arrowGroup) {
        arrowGroup.visible = !faulted && lift.visible;
        arrowGroup.rotation.set(lift.dirSign > 0 ? 0 : Math.PI, 0, 0);
      }
      if (!faulted && lift.visible) {
        const mat = lift.stalled ? alertMat : activeMat;
        if (shaft) {
          shaft.material = mat;
          shaft.position.set(0, lift.shaftLen * 0.5, 0);
          shaft.scale.set(1, lift.shaftLen, 1);
        }
        if (cone) {
          cone.material = mat;
          cone.position.set(0, lift.shaftLen + 0.9 * lift.coneScale, 0);
          cone.scale.setScalar(lift.coneScale);
        }
      }
    };

    updateFin(
      finPortGroupRef.current,
      finPortRingRef.current,
      finPortArrowGroupRef.current,
      finPortShaftRef.current,
      finPortConeRef.current,
      cache.portFinLocal,
      act.portFinDeg,
      smoothers.port,
      faultedPort,
    );
    updateFin(
      finStbdGroupRef.current,
      finStbdRingRef.current,
      finStbdArrowGroupRef.current,
      finStbdShaftRef.current,
      finStbdConeRef.current,
      cache.stbdFinLocal,
      act.starboardFinDeg,
      smoothers.starboard,
      false,
    );

    if (finFaultBadgeRef.current) {
      finFaultBadgeRef.current.position.set(
        cache.portFinLocal.x,
        cache.portFinLocal.y + 3.2,
        cache.portFinLocal.z,
      );
    }

    const podArrowLen = Math.max(12, Math.min(36, 12 + Math.abs(act.speedMps) * 2.2));
    const updatePod = (
      group: THREE.Group | null,
      shaft: THREE.Mesh | null,
      cone: THREE.Mesh | null,
      localPos: THREE.Vector3,
      podNode: THREE.Object3D | null,
      podDeg: number,
    ) => {
      if (group) {
        group.position.copy(localPos);
        group.rotation.set(0, podNode ? podNode.rotation.y : toRadians(podDeg), 0);
      }
      if (shaft) {
        shaft.position.set(0, 0, podArrowLen * 0.5);
        shaft.scale.set(1, 1, podArrowLen);
      }
      if (cone) {
        cone.position.set(0, 0, podArrowLen + 1.1);
      }
    };

    updatePod(
      podPortGroupRef.current,
      podPortShaftRef.current,
      podPortConeRef.current,
      cache.portPodLocal,
      cache.portPodNode,
      act.portPodDeg,
    );
    updatePod(
      podStbdGroupRef.current,
      podStbdShaftRef.current,
      podStbdConeRef.current,
      cache.stbdPodLocal,
      cache.stbdPodNode,
      act.starboardPodDeg,
    );
  });

  if (!visible) return null;

  return (
    <group ref={rootRef} name="marine-cruise-force-vectors">
      <group ref={podPortGroupRef}>
        <mesh ref={podPortShaftRef} geometry={podShaftGeo} material={podMat} />
        <mesh ref={podPortConeRef} geometry={podConeGeo} material={podMat} />
      </group>
      <group ref={podStbdGroupRef}>
        <mesh ref={podStbdShaftRef} geometry={podShaftGeo} material={podMat} />
        <mesh ref={podStbdConeRef} geometry={podConeGeo} material={podMat} />
      </group>
      <group ref={finPortGroupRef}>
        <mesh ref={finPortRingRef} geometry={ringGeo} material={finFaultLocked ? alertRingMat : idleRingMat} renderOrder={2} />
        <group ref={finPortArrowGroupRef} visible={false}>
          <mesh ref={finPortShaftRef} geometry={finShaftGeo} material={activeMat} />
          <mesh ref={finPortConeRef} geometry={finConeGeo} material={activeMat} />
        </group>
      </group>
      <group ref={finStbdGroupRef}>
        <mesh ref={finStbdRingRef} geometry={ringGeo} material={idleRingMat} renderOrder={2} />
        <group ref={finStbdArrowGroupRef} visible={false}>
          <mesh ref={finStbdShaftRef} geometry={finShaftGeo} material={activeMat} />
          <mesh ref={finStbdConeRef} geometry={finConeGeo} material={activeMat} />
        </group>
      </group>
      {finFaultLocked ? (
        <group ref={finFaultBadgeRef}>
          <Html position={[0, 0, 0]} center>
            <div className="rounded border border-[hsl(var(--platform-brand-danger)/0.6)] bg-[hsl(var(--platform-brand-danger)/0.92)] px-2 py-0.5 text-[11px] font-medium text-platform-fg-inverse whitespace-nowrap shadow">
              左减摇鳍冻结（t≥180s）
            </div>
          </Html>
        </group>
      ) : null}
    </group>
  );
}

function HUD({
  state,
  activeSeq,
  finsEnabled,
  finWearIntegralDeg,
  finFaultLocked,
  showForceVectors,
  onToggleForceVectors,
  waveVisual,
}: {
  state: CruiseSimulationState;
  activeSeq: number;
  finsEnabled: boolean;
  finWearIntegralDeg: number;
  finFaultLocked: boolean;
  showForceVectors: boolean;
  onToggleForceVectors: () => void;
  waveVisual?: ExperimentWaveVisual;
}) {
  const error = ((state.targetHeading - state.heading + 540) % 360) - 180;
  const roll = toDegrees(state.rollAngle);
  const showComfortFocus = (activeSeq >= 6 && activeSeq <= 19) || finsEnabled;
  return (
    <SimPanelStack>
      <SimStatusStrip
        state={
          state.isCompleted ? 'completed' : state.isRunning ? 'running' : state.time > 0 ? 'paused' : 'idle'
        }
        time={`${state.time.toFixed(1)} s`}
      >
        <SimChip icon={Timer}>剩余{Math.max(0, state.runDurationSec - state.time).toFixed(1)}s</SimChip>
        {activeSeq === 1 ? <SimChip tone="accent">第1步聚焦：执行器与六维力矩</SimChip> : null}
      </SimStatusStrip>
      <SimPanelSection title="3D 执行器推力与鳍升力矢量" icon={Navigation}>
        <SimToggleRow
          label="显示吊舱推力与减摇鳍升力矢量"
          htmlFor="cruise-force-vectors-toggle"
          control={
            <SimSwitchInput
              id="cruise-force-vectors-toggle"
              checked={showForceVectors}
              onChange={onToggleForceVectors}
            />
          }
        />
      </SimPanelSection>
      <CruiseActuatorDiagram state={state} />
      <SimPanelSection title="航向与双吊舱" icon={Compass}>
        <SimReadoutGrid>
          <SimReadout label="航向真值" value={state.heading.toFixed(2)} unit="°" />
          <SimReadout label="目标航向" value={state.targetHeading.toFixed(2)} unit="°" />
          <SimReadout label="航向误差" value={error.toFixed(2)} unit="°" />
          <SimReadout label="转艏角速度" value={state.yawRate.toFixed(3)} unit="°/s" />
          <SimReadout label="左吊舱实际方位" value={state.portPodDeg.toFixed(2)} unit="°" />
          <SimReadout label="右吊舱实际方位" value={state.starboardPodDeg.toFixed(2)} unit="°" />
          <SimReadout label="对水航速真值" value={state.speed.toFixed(2)} unit="m/s" />
        </SimReadoutGrid>
      </SimPanelSection>
      <SimPanelSection title="横摇与减摇鳍" icon={Waves}>
        <SimMeter
          label="横摇真值"
          valueLabel={`${roll.toFixed(3)}°`}
          value={Math.abs(roll) / 6}
          tone={Math.abs(roll) > 6 ? 'danger' : 'neutral'}
        />
        <SimReadoutGrid>
          <SimReadout label="左鳍实际角度" value={state.portFinAngle.toFixed(2)} unit="°" />
          <SimReadout label="右鳍实际角度" value={state.starboardFinAngle.toFixed(2)} unit="°" />
          <SimReadout
            label="请求横摇力矩"
            value={state.controller ? (state.controller.requestedMomentNm / 1e6).toFixed(3) : '—'}
            unit="MN·m"
          />
          <SimReadout
            label="可用横摇力矩"
            value={state.controller ? (state.controller.availableMomentNm / 1e6).toFixed(3) : '—'}
            unit="MN·m"
          />
        </SimReadoutGrid>
        {state.controller?.lowSpeedAuthority ? (
          <SimNotice tone="warning">当前来流下鳍控制能力下降，请结合实际力矩评价。</SimNotice>
        ) : null}
      </SimPanelSection>
      {waveVisual ? (
        <SimPanelSection title="海浪工况对照" icon={Waves}>
          <div data-cruise-wave-reference>
            <SimReadoutGrid>
              <SimReadout label="设定海况" value={waveVisual.summary} />
              <SimReadout label="有效波高 Hs" value={waveVisual.waveEnabled ? waveVisual.hsMeters.toFixed(2) : '0.00'} unit="m" />
              <SimReadout
                label="谱峰周期 Tp"
                value={waveVisual.waveEnabled && waveVisual.tpSeconds > 0 ? waveVisual.tpSeconds.toFixed(1) : '—'}
                unit={waveVisual.waveEnabled && waveVisual.tpSeconds > 0 ? 's' : undefined}
              />
              <SimReadout label="传播浪向" value={waveVisual.waveEnabled ? formatWaveDirectionLabel(waveVisual.directionToDeg) : '无来浪'} />
            </SimReadoutGrid>
          </div>
        </SimPanelSection>
      ) : null}
      {showComfortFocus ? (
        <SimNotice tone={finFaultLocked ? 'danger' : finsEnabled ? 'accent' : 'warning'} data-cruise-hud-focus>
          {finFaultLocked
            ? '左减摇鳍已于 t=180s 卡阻冻结，请重点对比左右鳍饱和、稳态横倾与乘客点不适度变化。'
            : finsEnabled
              ? '减摇鳍闭环已激活：重点关注限幅告警、鳍高频磨损积分与稳态统计窗舒适度代理。'
              : `第 ${activeSeq} 步舒适性与共振对照期：减摇鳍当前关闭，可重点观察稳态横摇峰值与均方根。`}
        </SimNotice>
      ) : null}
      {activeSeq >= 16 && activeSeq <= 19 && (state.comfort?.rollPeakDeg ?? 0) > 6 ? (
        <SimNotice tone="danger" data-cruise-roll-envelope>
          实测横摇峰值 {state.comfort!.rollPeakDeg.toFixed(2)}°，已超过 6° 警戒线。请保留这次运行，说明方案的适用边界。
        </SimNotice>
      ) : null}
      <CruiseComfortReadout comfort={state.comfort}
        finAnglesDeg={[state.portFinAngle, state.starboardFinAngle]}
        timeS={state.time}
        finWearIntegralDeg={finWearIntegralDeg}
        finFaultLocked={finFaultLocked}
        rollAuthority={state.controller}
      />
    </SimPanelStack>
  );
}

function SceneShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={simulationUi.root} data-sim-ui data-scene-shell="cruise">
      {children}
    </div>
  );
}

// ============ 管线桥接组件 ============

const CAMERA_SHOT_VIEWS = [
  {
    id: SCENE_CAMERA_SHOTS.chase.id,
    label: '跟船',
    shortLabel: '跟',
    icon: Video,
    description: SCENE_CAMERA_SHOTS.chase.description,
  },
  {
    id: SCENE_CAMERA_SHOTS.orbit.id,
    label: '环绕',
    shortLabel: '环',
    icon: Orbit,
    description: SCENE_CAMERA_SHOTS.orbit.description,
  },
  {
    id: SCENE_CAMERA_SHOTS.tactical.id,
    label: '战术',
    shortLabel: '战',
    icon: Compass,
    description: SCENE_CAMERA_SHOTS.tactical.description,
  },
  {
    id: SCENE_CAMERA_SHOTS.topDown.id,
    label: '顶视',
    shortLabel: '顶',
    icon: ArrowDownFromLine,
    description: SCENE_CAMERA_SHOTS.topDown.description,
  },
  {
    id: 'closeup',
    label: '特写',
    shortLabel: '写',
    icon: Crosshair,
    description: '按当前步骤自动聚焦核心运动部件',
  },
];

function CruiseOnboardingBridge({
  open,
  onOpenReplay,
  onClose,
}: {
  open: boolean;
  onOpenReplay: () => void;
  onClose: () => void;
}) {
  const { replayOnboardingSignal } = useTeachingAnnotations();
  const prevSignalRef = useRef(replayOnboardingSignal);
  useEffect(() => {
    if (replayOnboardingSignal !== prevSignalRef.current) {
      prevSignalRef.current = replayOnboardingSignal;
      onOpenReplay();
    }
  }, [replayOnboardingSignal, onOpenReplay]);
  return <SimulationOnboardingTour open={open} onClose={onClose} />;
}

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

/** 海面颜色随环境预设、细分随质量档位及科普水面透视窗的桥接组件。 */
function CruiseWater({
  state,
  livePoseRef,
  liveSpeedRef,
  resetToken,
  directorVisualRef,
  waveCondition,
}: {
  state: CruiseSimulationState;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveSpeedRef: React.MutableRefObject<number>;
  resetToken: number;
  directorVisualRef: React.MutableRefObject<DirectorVisualState>;
  waveCondition?: ExperimentWaveVisual;
}) {
  const water = useEnvironmentWaterColors();
  const { params } = useSceneQuality();
  return (
    <MarineWater
      worldSpeedSampler={() => (state.isRunning && !state.isPaused ? liveSpeedRef.current : 0)}
      vesselLengthMeters={323.6}
      vesselBeamMeters={37.2}
      resetToken={resetToken}
      tier={params.waterTier}
      positionSampler={() => livePoseRef.current.position}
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
          radiusM: dv.waterCutawayRadiusM ?? 125,
          minAlpha: 0.18,
        };
      }}
      shoreSegments={MARINE_SCENE_LAYOUTS['harbor-entrance-channel'].shoreSegments}
      waterColor={water.waterColor}
      deepColor={water.deepColor}
      horizonColor={water.horizonColor}
      foamColor={simulationScenePalette.waterFoam}
      seaState={state.seaState}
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
  return <HeadingIndicator livePoseRef={livePoseRef} targetHeading={targetHeading} />;
}

function CruiseCanvasContent({
  state,
  livePoseRef,
  liveActuatorRef,
  liveSpeedRef,
  activeSeq,
  showGrid,
  showForceVectors,
  finFaultLocked,
  sceneTheme,
  desiredRoutePoints,
  trajectoryPoints,
  cameraMode,
  controlsRef,
  onRequestFreeMode,
  onHeroIntroComplete,
  resetToken,
  resetSignal,
  simRef,
  waveVisual,
}: {
  state: CruiseSimulationState;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveActuatorRef: React.MutableRefObject<CruiseLiveActuatorTelemetry>;
  liveSpeedRef: React.MutableRefObject<number>;
  activeSeq: number;
  showGrid: boolean;
  showForceVectors: boolean;
  finFaultLocked: boolean;
  sceneTheme: SimulationSceneTheme;
  desiredRoutePoints: Vector2[];
  trajectoryPoints: Vector2[];
  cameraMode: string;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onRequestFreeMode: () => void;
  onHeroIntroComplete: () => void;
  resetToken: number;
  resetSignal: number;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  waveVisual?: ExperimentWaveVisual;
}) {
  const {
    directorEnabled,
    replayDirectorSignal,
    showForceVectors: menuForceVectors,
    hullXRay: menuHullXRay,
  } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('cruise', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('cruise'), []);
  const effectiveForceVectors = showForceVectors && menuForceVectors;
  const isActivelyRunning = state.isRunning && !state.isPaused;

  return (
    <>
      <Suspense fallback={null}>
        <EnvironmentScene subjectPositionSampler={() => livePoseRef.current.position} />
        <MarineSceneLayoutObjects layoutId="harbor-entrance-channel" />
      </Suspense>
      <SoundscapeAmbienceDriver />
      <SceneQualityDriver />
      <MarinePerformanceEvidenceProbe
        contextInput={() => ({
          vesselId: 'cruise',
          cameraView: String(cameraMode),
          seaState: waveVisual?.equivalentSeaState ?? state.seaState,
        })}
      />
      <Suspense fallback={null}>
        <CruiseWater state={state} livePoseRef={livePoseRef} liveSpeedRef={liveSpeedRef} directorVisualRef={directorVisualRef} waveCondition={waveVisual} resetToken={resetToken} />
      </Suspense>
      <UnderwaterAtmosphere
        subjectPositionSampler={() => livePoseRef.current.position}
        radiusM={115}
      />
      {showGrid ? (
        <Grid
          name="marine-grid"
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
      <Suspense
        fallback={
          <ModelLoadingPlaceholder label="邮轮模型加载中" sublabel="场景已就绪，可先查看海况与参考航迹" />
        }
      >
        <CruiseShipModel
          poseRef={livePoseRef}
          position={state.position}
          pitchAngle={state.pitchAngle}
          heaveM={state.heaveM}
          draftM={state.draftM}
          heading={toRadians(state.heading)}
          rollAngle={state.rollAngle}
          hullXRay={directorHullXRay}
          focusHighlightKey={focusHighlightKey}
          onModelReady={() => setModelReady(true)}
          simRef={simRef}
          resetToken={resetToken}
        />
      </Suspense>
      <DesiredRouteLine
        points={desiredRoutePoints}
        waterOriginSampler={() => livePoseRef.current.position}
      />
      <TrajectoryLine
        points={trajectoryPoints}
        waterOriginSampler={() => livePoseRef.current.position}
      />
      <CruiseForceVectors
        livePoseRef={livePoseRef}
        liveActuatorRef={liveActuatorRef}
        visible={effectiveForceVectors}
        finFaultLocked={finFaultLocked}
        resetToken={resetToken}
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
        maxPolarAngle={Math.PI * 0.78}
        minDistance={10}
        maxDistance={3000}
      />
      <RightClickFreeModeBridge onRequestFreeMode={onRequestFreeMode} />
      <StayPutCameraController
        view={cameraMode}
        positionSampler={() => livePoseRef.current.position}
        headingSampler={() => platformHeadingToSceneRad(toDegrees(livePoseRef.current.headingRad))}
        shipLength={cruiseAdoraSceneVisual.shipLengthMeters}
        controlsRef={controlsRef}
        resetSignal={resetSignal}
        hullCollider={hullCollider}
        allowInterior={menuHullXRay}
        director={{
          enabled: directorEnabled && (!isActivelyRunning || finFaultLocked),
          modelReady,
          isRunning: isActivelyRunning,
          script: directorScript,
          stepKey: `cruise:${activeSeq}`,
          activeEventId: finFaultLocked ? 'fin-fault' : null,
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

function VisualizationLayer({
  idle = false,
  ...props
}: {
  state: CruiseSimulationState;
  livePoseRef: React.MutableRefObject<FleetShipLivePose>;
  liveActuatorRef: React.MutableRefObject<CruiseLiveActuatorTelemetry>;
  liveSpeedRef: React.MutableRefObject<number>;
  activeSeq: number;
  showGrid: boolean;
  showForceVectors: boolean;
  finFaultLocked: boolean;
  sceneTheme: SimulationSceneTheme;
  desiredRoutePoints: Vector2[];
  trajectoryPoints: Vector2[];
  cameraMode: string;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onRequestFreeMode: () => void;
  onHeroIntroComplete: () => void;
  resetToken: number;
  resetSignal: number;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  waveVisual?: ExperimentWaveVisual;
  idle?: boolean;
}) {
  return (
    <MarineCanvas
      preloadShipId="luxury-liner"
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ position: [-500, 300, 800], fov: 60, near: 1, far: 50000 }}
      idle={idle}
      renderKey={`${props.activeSeq}-${props.cameraMode}-${props.resetSignal}-${props.resetToken}`}
    >
      <CruiseCanvasContent {...props} />
    </MarineCanvas>
  );
}

function cruiseStateFromFrame(
  frame: VesselSessionFrame,
  running: boolean,
  completed: boolean,
  durationS: number,
): CruiseSimulationState {
  const actual = frame.truth.actuator_states;
  return {
    isRunning: running,
    isPaused: !running && frame.timeS > 0 && !completed,
    isCompleted: completed,
    time: frame.timeS,
    position: { x: frame.truth.position_ned[0], z: frame.truth.position_ned[1] },
    heading: frame.attitudeDeg.heading,
    yawRate: (frame.truth.body_velocity[5] * 180) / Math.PI,
    portPodDeg: ((actual.azimuth_angles_rad[0] ?? 0) * 180) / Math.PI,
    starboardPodDeg: ((actual.azimuth_angles_rad[1] ?? 0) * 180) / Math.PI,
    speed: frame.waterVelocityBody[0],
    rollAngle: toRadians(frame.attitudeDeg.roll),
    pitchAngle: toRadians(frame.attitudeDeg.pitch),
    heaveM: -frame.truth.position_ned[2],
    draftM: frame.parameters.draftM,
    targetHeading: frame.headingReferenceDeg ?? frame.input.targetHeadingDeg,
    seaState: frame.waveModel?.firstOrderEnabled ? 3 : 0,
    comfort: frame.cruiseComfort ?? null,
    controller: frame.cruiseController,
    portFinAngle: ((actual.control_surface_angles_rad[0] ?? 0) * 180) / Math.PI,
    starboardFinAngle: ((actual.control_surface_angles_rad[1] ?? 0) * 180) / Math.PI,
    actuatorLoads: frame.dynamics?.external_components?.tau_actuator ?? null,
    runDurationSec: durationS,
  };
}

export default function CruiseSimulation({ ticket = '' }: { ticket?: string }) {
  const session = useVesselExperiment(cruiseExperiment, ticket, cruiseCourseAdapter);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const lastHudUpdateRef = useRef(0);
  const lastTrajectoryTime = useRef(0);
  const markRef = useRef(-1);
  const clockRef = useRef(
    new SimulationClock({ dt: SIMULATION_FIXED_STEP_SECONDS, maxSubSteps: SIMULATION_MAX_SUB_STEPS }),
  );
  const batchCarryRef = useRef(0);
  const speedWindowRef = useRef<{ timestamp: number; simTime: number; slowWindows: number } | null>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const speedScaleRef = useRef(8);
  const bindingRef = useRef<BindingTelemetrySource>({
    speedMps: 8,
    rudderDeg: 0,
    attainedCount: 0,
    advancing: false,
  });
  const livePoseRef = useRef<FleetShipLivePose>({
    position: { x: 0, z: 0 },
    headingRad: 0,
    waterY: vesselWaterlineY(),
    pitchRad: 0,
    rollRad: 0,
  });
  const liveActuatorRef = useRef<CruiseLiveActuatorTelemetry>({
    portFinDeg: 0,
    starboardFinDeg: 0,
    portPodDeg: 0,
    starboardPodDeg: 0,
    speedMps: 8,
    draftM: 8.26,
    finFaultLocked: false,
    running: false,
  });
  const liveSpeedRef = useRef(8);
  const [cameraMode, setCameraMode] = useState('chase');
  const { showGrid, toggleGrid, finishGridIntro } = useMarineGridVisibility();
  const [showForceVectors, setShowForceVectors] = useState(true);
  const [finWearIntegralDeg, setFinWearIntegralDeg] = useState(0);
  const finWearRef = useRef({ lastPort: 0, lastStbd: 0, total: 0 });
  const [speedScale, setSpeedScale] = useState(8);
  const [actualSpeedScale, setActualSpeedScale] = useState<number | null>(null);
  const [autoLightScene, setAutoLightScene] = useState(false);
  const [lightSceneOverride, setLightSceneOverride] = useState<boolean | null>(null);
  const lightScene = lightSceneOverride ?? autoLightScene;
  const [resetCount, setResetCount] = useState(0);
  const [viewResetCount, setViewResetCount] = useState(0);
  const [trajectory, setTrajectory] = useState<Vector2[]>([]);
  const sceneTheme = useSimulationSceneTheme();
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const searchParams = useSearchParams();
  const isEmbedded = searchParams.get('embed') === '1';

  const handleHeroIntroComplete = useCallback(() => {
    finishGridIntro();
    if (isEmbedded || typeof window === 'undefined') return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (shouldShowOnboardingTour({ storageValue: stored, search: window.location.search })) {
      setOnboardingOpen(true);
    }
  }, [isEmbedded, finishGridIntro]);
  const desiredRoutePoints = useMemo(
    () => buildCruiseDesiredRoute([11, 12, 16, 17, 18, 19].includes(session.activeSeq)),
    [session.activeSeq],
  );
  const [state, setState] = useState<CruiseSimulationState>({
    isRunning: false,
    isPaused: false,
    isCompleted: false,
    time: 0,
    position: { x: 0, z: 0 },
    heading: 0,
    yawRate: 0,
    portPodDeg: 0,
    starboardPodDeg: 0,
    speed: 8,
    rollAngle: 0,
    pitchAngle: 0,
    heaveM: 0,
    draftM: 8.26,
    targetHeading: 0,
    seaState: 0,
    comfort: null,
    portFinAngle: 0,
    starboardFinAngle: 0,
    actuatorLoads: null,
    runDurationSec: 60,
  });

  useEffect(() => {
    const current = sessionRef.current;
    const course = current.course;
    const frame = course?.ready ? course.read() : null;
    if (!frame || !course) return;
    const initialNext = cruiseStateFromFrame(
      frame,
      false,
      course.completed,
      CRUISE_COURSE_STEPS[current.activeSeq - 1].runDurationS ?? 600,
    );
    livePoseRef.current = {
      position: initialNext.position,
      headingRad: toRadians(initialNext.heading),
      waterY: vesselWaterlineY(initialNext.heaveM),
      pitchRad: initialNext.pitchAngle,
      rollRad: initialNext.rollAngle,
    };
    liveActuatorRef.current = {
      portFinDeg: initialNext.portFinAngle,
      starboardFinDeg: initialNext.starboardFinAngle,
      portPodDeg: initialNext.portPodDeg,
      starboardPodDeg: initialNext.starboardPodDeg,
      speedMps: initialNext.speed,
      draftM: initialNext.draftM,
      finFaultLocked: Boolean(frame.timeS >= 180 && current.activeSeq === 19),
      running: false,
    };
    liveSpeedRef.current = initialNext.speed;
    setState(initialNext);
    clockRef.current.reset();
    batchCarryRef.current = 0;
    lastTimeRef.current = 0;
    lastHudUpdateRef.current = 0;
    lastTrajectoryTime.current = 0;
    markRef.current = vesselSampleMark(frame.timeS);
    finWearRef.current = {
      lastPort: ((frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0) * 180) / Math.PI,
      lastStbd: ((frame.truth.actuator_states.control_surface_angles_rad[1] ?? 0) * 180) / Math.PI,
      total: 0,
    };
    bindingRef.current = resolveStepVisualLinkage('cruise', current.activeSeq, {
      timeS: frame.timeS,
      advancing: false,
      speedMps: frame.waterVelocityBody[0],
      finPortDeg: finWearRef.current.lastPort,
      finStarboardDeg: finWearRef.current.lastStbd,
      azipod: {
        P: {
          azimuthRad: frame.truth.actuator_states.azimuth_angles_rad[0] ?? 0,
          rpm: ((frame.truth.actuator_states.propeller_shaft_speed_rad_s[0] ?? 0) * 30) / Math.PI,
        },
        S: {
          azimuthRad: frame.truth.actuator_states.azimuth_angles_rad[1] ?? 0,
          rpm: ((frame.truth.actuator_states.propeller_shaft_speed_rad_s[1] ?? 0) * 30) / Math.PI,
        },
      },
    }).bindingPatch;
    setFinWearIntegralDeg(0);
    setTrajectory([]);
    setResetCount((value) => value + 1);
  }, [session.course?.ready, session.activeSeq]);

  const simulate = useCallback((timestamp: number) => {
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
          for (const pt of newPoints) {
            const p = pt.truth.surfaceDeg[0] ?? 0;
            const s = pt.truth.surfaceDeg[1] ?? 0;
            finWearRef.current.total +=
              Math.abs(p - finWearRef.current.lastPort) +
              Math.abs(s - finWearRef.current.lastStbd);
            finWearRef.current.lastPort = p;
            finWearRef.current.lastStbd = s;
            const mark = vesselSampleMark(pt.timeS);
            if (mark > markRef.current) {
              markRef.current = mark;
              const sample = cruiseCourseTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = cruiseCourseTraceSamples([newPoints[newPoints.length - 1]])[0];
          if (latestSample) current.trackLatest(latestSample);
        }
      }
    }
    if (frame) {
      if (document.visibilityState === 'visible') {
        const speedWindow = speedWindowRef.current;
        if (!speedWindow) {
          speedWindowRef.current = { timestamp, simTime: frame.timeS, slowWindows: 0 };
        } else if (timestamp - speedWindow.timestamp >= 1000) {
          const actual = 1000 * Math.max(0, frame.timeS - speedWindow.simTime) / (timestamp - speedWindow.timestamp);
          const slowWindows = actual < Math.min(1, speedScaleRef.current / 4) ? speedWindow.slowWindows + 1 : 0;
          speedWindowRef.current = { timestamp, simTime: frame.timeS, slowWindows };
          setActualSpeedScale(actual);
          if (slowWindows === 3) setAutoLightScene(true);
        }
      } else {
        speedWindowRef.current = null;
      }
      const portDeg = ((frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0) * 180) / Math.PI;
      const stbdDeg = ((frame.truth.actuator_states.control_surface_angles_rad[1] ?? 0) * 180) / Math.PI;
      bindingRef.current = resolveStepVisualLinkage('cruise', current.activeSeq, {
        timeS: frame.timeS,
        speedMps: frame.waterVelocityBody[0],
        advancing: course.running,
        finPortDeg: portDeg,
        finStarboardDeg: stbdDeg,
        azipod: {
          P: {
            azimuthRad: frame.truth.actuator_states.azimuth_angles_rad[0] ?? 0,
            rpm: ((frame.truth.actuator_states.propeller_shaft_speed_rad_s[0] ?? 0) * 30) / Math.PI,
          },
          S: {
            azimuthRad: frame.truth.actuator_states.azimuth_angles_rad[1] ?? 0,
            rpm: ((frame.truth.actuator_states.propeller_shaft_speed_rad_s[1] ?? 0) * 30) / Math.PI,
          },
        },
      }).bindingPatch;
      livePoseRef.current = {
        position: { x: frame.truth.position_ned[0], z: frame.truth.position_ned[1] },
        headingRad: toRadians(frame.attitudeDeg.heading),
        waterY: vesselWaterlineY(-frame.truth.position_ned[2]),
        pitchRad: toRadians(frame.attitudeDeg.pitch),
        rollRad: toRadians(frame.attitudeDeg.roll),
      };
      liveActuatorRef.current = {
        portFinDeg: portDeg,
        starboardFinDeg: stbdDeg,
        portPodDeg: ((frame.truth.actuator_states.azimuth_angles_rad[0] ?? 0) * 180) / Math.PI,
        starboardPodDeg: ((frame.truth.actuator_states.azimuth_angles_rad[1] ?? 0) * 180) / Math.PI,
        speedMps: frame.waterVelocityBody[0],
        draftM: frame.parameters.draftM,
        finFaultLocked: Boolean(frame.timeS >= 180 && current.activeSeq === 19),
        running: course.running,
      };
      liveSpeedRef.current = frame.waterVelocityBody[0];
    }
    if (frame && (timestamp - lastHudUpdateRef.current >= 125 || frame.paused || !course.running)) {
      setFinWearIntegralDeg(finWearRef.current.total);
      setState(
        cruiseStateFromFrame(
          frame,
          course.running,
          course.completed,
          CRUISE_COURSE_STEPS[current.activeSeq - 1].runDurationS ?? 600,
        ),
      );
      lastHudUpdateRef.current = timestamp;
    }
    if (frame && (timestamp - lastTrajectoryTime.current >= 350 || !course.running)) {
      lastTrajectoryTime.current = timestamp;
      const position = { x: frame.truth.position_ned[0], z: frame.truth.position_ned[1] };
      setTrajectory((previous) => [...previous.slice(-600), position]);
    }
    if (course.running) animationRef.current = requestAnimationFrame(simulate);
  }, []);

  useEffect(() => {
    speedScaleRef.current = speedScale;
  }, [speedScale]);
  useEffect(() => {
    speedWindowRef.current = null;
    setActualSpeedScale(null);
    setAutoLightScene(false);
    if (session.course?.running) {
      setState((previous) =>
        previous.isRunning && !previous.isPaused ? previous : { ...previous, isRunning: true, isPaused: false },
      );
      clockRef.current.reset();
      batchCarryRef.current = 0;
      lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(simulate);
    } else {
      const current = sessionRef.current,
        frame = current.course?.read();
      if (frame) {
        const pausedNext = cruiseStateFromFrame(
          frame,
          false,
          Boolean(current.course?.completed),
          CRUISE_COURSE_STEPS[current.activeSeq - 1].runDurationS ?? 600,
        );
        livePoseRef.current = {
          position: pausedNext.position,
          headingRad: toRadians(pausedNext.heading),
          waterY: vesselWaterlineY(pausedNext.heaveM),
          pitchRad: pausedNext.pitchAngle,
          rollRad: pausedNext.rollAngle,
        };
        liveActuatorRef.current = {
          portFinDeg: pausedNext.portFinAngle,
          starboardFinDeg: pausedNext.starboardFinAngle,
          portPodDeg: pausedNext.portPodDeg,
          starboardPodDeg: pausedNext.starboardPodDeg,
          speedMps: pausedNext.speed,
          draftM: pausedNext.draftM,
          finFaultLocked: Boolean(frame.timeS >= 180 && current.activeSeq === 19),
          running: false,
        };
        setState(pausedNext);
      } else {
        liveActuatorRef.current.running = false;
      }
      bindingRef.current = { ...bindingRef.current, advancing: false };
    }
    return () => {
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, [session.course?.running, simulate]);

  const finFaultLocked = Boolean(state.time >= 180 && session.activeSeq === 19);
  const finsEnabled = Boolean(session.course?.settings.finsEnabled);

  const lastObservedBucketRef = useRef<string>('');
  useEffect(() => {
    const runId = session.course?.plannedRunId;
    if (!runId || state.time <= 0) return;
    const terminalOrPaused = Boolean(state.isCompleted || state.isPaused);
    const bucketKey = `${runId}|${terminalOrPaused ? 'final' : Math.floor(state.time)}|${session.shownSamples.length}|${finFaultLocked ? 1 : 0}`;
    if (!terminalOrPaused && lastObservedBucketRef.current === bucketKey) return;
    lastObservedBucketRef.current = bucketKey;
    const finAnglesDeg: [number, number] = [state.portFinAngle, state.starboardFinAngle];
    const msiPercent = computeCruiseMultiObjectiveMetrics({
      comfort: state.comfort,
      finAnglesDeg,
      timeS: state.time,
      finWearIntegralDeg,
      finFaultLocked,
    }).msiPercent;
    recordCruiseRunObservation(
      runId,
      buildCruiseRunObservation({
        comfort: state.comfort,
        samples: session.shownSamples,
        finAnglesDeg,
        msiPercent,
        finWearIntegralDeg,
      }),
      terminalOrPaused,
    );
  }, [
    session.course?.plannedRunId,
    state.time,
    state.comfort,
    state.isCompleted,
    state.isPaused,
    state.portFinAngle,
    state.starboardFinAngle,
    session.shownSamples,
    finWearIntegralDeg,
    finFaultLocked,
  ]);

  useEffect(() => {
    const runs = session.course?.runs ?? [];
    const targetRuns = runs.filter(
      (run) =>
        run.stoppedAtMs !== null &&
        (run.stepSequence === session.activeSeq || run.stepSequence === 6) &&
        !getCruiseRunObservation(run.id),
    );
    if (targetRuns.length === 0) return;
    let cancelled = false;
    for (const summary of targetRuns) {
      void readRunEvidence(summary.id)
        .then((evidence) => {
          if (cancelled || !evidence) return;
          const samples = cruiseCourseTraceSamples(evidence.trace);
          const lastSample = samples.at(-1);
          const finAnglesDeg: [number, number] = [
            lastSample?.values.portFin ?? 0,
            lastSample?.values.starboardFin ?? 0,
          ];
          const wear = evidence.trace.reduce(
            (acc, pt, idx) => {
              const p = pt.truth.surfaceDeg[0] ?? 0;
              const s = pt.truth.surfaceDeg[1] ?? 0;
              if (idx === 0) return { lastP: p, lastS: s, total: 0 };
              return {
                lastP: p,
                lastS: s,
                total: acc.total + Math.abs(p - acc.lastP) + Math.abs(s - acc.lastS),
              };
            },
            { lastP: 0, lastS: 0, total: 0 },
          ).total;
          const msiPercent = computeCruiseMultiObjectiveMetrics({
            comfort: evidence.cruiseComfort ?? null,
            finAnglesDeg,
            timeS: evidence.lastTimeS,
            finWearIntegralDeg: wear,
            finFaultLocked: summary.stepSequence === 19 && evidence.lastTimeS >= 180,
          }).msiPercent;
          recordCruiseRunObservation(
            summary.id,
            buildCruiseRunObservation({
              comfort: evidence.cruiseComfort ?? null,
              samples,
              finAnglesDeg,
              msiPercent,
              finWearIntegralDeg: wear,
            }),
          );
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [session.course?.runs, session.activeSeq]);

  const waveVisual = useMemo(() => {
    let resolvedConfiguration = session.course?.configuration;
    if (!resolvedConfiguration) {
      try {
        resolvedConfiguration = cruiseCourseConfiguration(session.activeSeq, session.course?.settings);
      } catch {
        resolvedConfiguration = undefined;
      }
    }
    return resolveExperimentWaveVisual(resolvedConfiguration, state.seaState);
  }, [session.course?.configuration, session.activeSeq, session.course?.settings, state.seaState]);

  return (
    <SceneEnvironmentProvider>
      <SceneSoundscapeProvider>
        <TeachingAnnotationsProvider>
          <SceneQualityProvider>
            <SceneShell>
              <SceneQualityAttributes />
              <VisualizationLayer
                idle={!Boolean(session.course?.running) || lightScene}
                state={state}
                livePoseRef={livePoseRef}
                liveActuatorRef={liveActuatorRef}
                liveSpeedRef={liveSpeedRef}
                activeSeq={session.activeSeq}
                showGrid={showGrid}
                showForceVectors={showForceVectors}
                finFaultLocked={finFaultLocked}
                sceneTheme={sceneTheme}
                desiredRoutePoints={desiredRoutePoints}
                trajectoryPoints={trajectory}
                cameraMode={cameraMode}
                controlsRef={controlsRef}
                onRequestFreeMode={() => setCameraMode('free')}
                onHeroIntroComplete={handleHeroIntroComplete}
                resetToken={resetCount}
                resetSignal={viewResetCount}
                simRef={bindingRef}
                waveVisual={waveVisual}
              />
              <CameraViewSwitcher
                currentMode={cameraMode}
                onModeChange={setCameraMode}
                onViewReset={() => setViewResetCount((value) => value + 1)}
                views={CAMERA_SHOT_VIEWS}
                gridEnabled={showGrid}
                onToggleGrid={toggleGrid}
                speedScale={speedScale}
                actualSpeedScale={actualSpeedScale}
                fastComputeMode={lightScene}
                onToggleFastCompute={() => setLightSceneOverride(!lightScene)}
                onSpeedChange={setSpeedScale}
                maxSpeedScale={8}
                className={simulationUi.cameraSwitcherPosition}
              />
              {lightScene && session.course?.running ? (
                <div role="status" className="pointer-events-none absolute inset-x-0 bottom-14 z-10 mx-auto w-fit rounded border border-platform-fg-primary/15 bg-platform-canvas/80 px-2 py-1 text-xs text-platform-fg-secondary">
                  画面降低刷新频率，仿真时间和读数仍实时更新。
                </div>
              ) : null}
              <VesselExperimentDocks
                experiment={cruiseExperiment}
                session={session}
                hasExternalOnboardingTour
                simTimeS={state.time}
                simDurationS={state.runDurationSec}
                status={
                  <HUD
                    state={state}
                    activeSeq={session.activeSeq}
                    finsEnabled={finsEnabled}
                    finWearIntegralDeg={finWearIntegralDeg}
                    finFaultLocked={finFaultLocked}
                    showForceVectors={showForceVectors}
                    onToggleForceVectors={() => setShowForceVectors((v) => !v)}
                    waveVisual={waveVisual}
                  />
                }
                controls={<CruiseCourseControls session={session} timeS={state.time} />}
                assessment={
                  <VesselCourseEvidencePanel
                    session={session}
                    courseKey="cruise"
                    stepSequence={session.step.seq}
                    defaultChannel="fin-to-roll"
                  />
                }
              />
              {!isEmbedded ? (
                <SimulationTopBar
                  title="爱达·魔都号邮轮横摇控制"
                  subtitle="双吊舱操纵 · 有限减摇鳍 · 教学舒适性代理"
                  badge="Cruise / OBE"
                />
              ) : null}
              <div
                className={`${simulationUi.panel} absolute bottom-4 left-4 z-10 hidden max-w-[calc(50%-12rem)] truncate px-3 py-2 text-[11px] text-platform-fg-secondary xl:block`}
              >
                拖拽旋转 · 滚轮缩放 · 右键平移 · 浅蓝为期望航线，深蓝为实际航迹
              </div>
              <CruiseOnboardingBridge
                open={onboardingOpen}
                onOpenReplay={() => setOnboardingOpen(true)}
                onClose={() => setOnboardingOpen(false)}
              />
            </SceneShell>
          </SceneQualityProvider>
        </TeachingAnnotationsProvider>
      </SceneSoundscapeProvider>
    </SceneEnvironmentProvider>
  );
}
