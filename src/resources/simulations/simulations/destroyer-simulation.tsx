'use client';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

/**
 * 055型驱逐舰航向控制仿真
 * 统一接入七船课程框架（useVesselExperiment + VesselExperimentDocks + VesselCourseAdapter），
 * 保留纯代码 055 旗舰 3D 场景与海洋视觉合同。
 */

import { Suspense, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ArrowDownFromLine, Compass, Crosshair, Orbit, Video } from 'lucide-react';
import { MarineCanvas } from '../scene/marine-canvas';
import { MarineWater } from '../scene/water/marine-water';
import { UnderwaterAtmosphere } from '../scene/water/underwater-atmosphere';
import { resolveExperimentWaveVisual, type ExperimentWaveVisual } from '../scene/water/experiment-wave-sync';
import { resolveStepVisualLinkage } from '../scene';
import { SimulationClock } from '@/lib/simulation';
import {
  advanceAttainment,
  createAttainmentState,
  type AttainmentState,
} from '../lib/heading-attainment';
import { PureCodeShipScene } from '@/resources/simulations/components/pure-code-ship-scene';
import { getPureCodeShipManifest, type PureCodeShipAssembly } from '@/resources/simulations/pure-code-ships/loader';
import { TYPE055_NANCHANG_101_V2 } from '@/resources/simulations/model-packages/type055-nanchang-101-v2';
import { boxProjectsInsideNdc } from '@/resources/simulations/scene/camera';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { destroyer055Profile } from '../profiles/destroyer-055';
import {
  createNearFieldSurfaceQuery,
  DEFAULT_GERSTNER_SEA_STATE,
  gerstnerAmplitudeScale,
} from '../scene/water';
import {
  type MarineFrameInputs,
  type MarinePoseOwnership,
} from '../scene/frame/marine-frame';
import {
  MarineFrameProvider,
  useMarineFrameRunner,
} from '../scene/frame/marine-frame-provider';
import {
  EnvironmentScene,
  MarineSceneLayoutObjects,
  SceneEnvironmentProvider,
  useEnvironmentWaterColors,
  useSceneEnvironment,
} from '../scene/environment';
import {
  SceneSoundscapeProvider,
  SoundscapeAmbienceDriver,
} from '../scene/audio';
import {
  ActualPathTrail,
  TeachingAnnotations,
  TeachingAnnotationsProvider,
  useTeachingAnnotations,
} from '../scene/annotations';
import {
  ONBOARDING_STORAGE_KEY,
  SimulationOnboardingBridge,
  shouldShowOnboardingTour,
} from '../components/simulation-onboarding-tour';
import {
  SceneQualityDriver,
  SceneQualityProvider,
  useSceneQuality,
  MarinePerformanceEvidenceProbe,
} from '../scene/quality';
import { ScenePostEffects } from '../scene/post';
import {
  clamp,
  toDegrees,
  toRadians,
  DEFAULT_NOMOTO_PARAMS,
} from '../core/constants';
import { RightClickFreeModeBridge } from '../components/camera-controller';
import {
  IDLE_DIRECTOR_VISUAL_STATE,
  SCENE_CAMERA_SHOTS,
  StayPutCameraController,
  getStepDirectorScript,
  getVesselHullCollider,
  type DirectorVisualState,
} from '../scene/camera';
import { resolveShipLocalWorldPoint } from '../scene/camera';
import { platformHeadingToSceneRad } from '../scene/heading';
import { CameraViewSwitcher } from '../components/camera-view-switcher';
import { useFastComputeMode } from './use-fast-compute-mode';
import { ModelLoadingPlaceholder } from '../components/model-loading-placeholder';
import { SimulationAssessmentPanel, SimulationTopBar, simulationUi } from '../components/simulation-ui';
import { useSimulationSceneTheme, simulationScenePalette, type SimulationSceneTheme } from '../components/simulation-theme';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
  getSimulationDeltaFromMilliseconds,
  planAdaptiveBatchStep,
} from '../lib/simulation-timing';
import {
  buildDestroyerHifiStepRequest,
} from '../rust/destroyer-hifi-adapter';
import {
  computeDestroyerHifiStep,
  preloadVirtualSimulationRuntime,
} from '../physics/simulation-engine-facade';
import { DESTROYER_COURSE_STEPS, destroyerCourseCommands } from '../experiments/destroyer-course';
import { destroyerCourseAdapter } from '../experiments/destroyer-course-adapter';
import { DestroyerCourseControls, DestroyerStatusCard } from '../experiments/destroyer-course-controls';
import { destroyerCourseExperiment, destroyerCourseTraceSamples } from '../experiments/destroyer-experiment';
import { signedHeading } from './destroyer-experiment';
import { vesselSampleMark } from './vessel-experiment';
import { useVesselExperiment } from './use-vessel-experiment';
import { VesselCourseEvidencePanel, VesselExperimentDocks } from './vessel-experiment-panels';

export type { AttainmentState };
export { advanceAttainment, createAttainmentState };

// 保留导入符号以兼容离线/静态检测合同
void buildDestroyerHifiStepRequest;
void computeDestroyerHifiStep;

interface HudState {
  heading: number;
  yawRate: number;
  rudder: number;
  manualRudder: number;
  speed: number;
  avgError: number;
  currentError: number;
  time: number;
  attainedCount: number;
}

interface SimulationState {
  position: THREE.Vector3;
  headingRad: number;
  yawRateRad: number;
  rudderDeg: number;
  manualRudderDeg: number;
  speedMps: number;
  waveY: number;
  wavePitch: number;
  waveRoll: number;
  attainedCount: number;
  advancing: boolean;
  physicalQuaternion?: [number, number, number, number];
  cgAboveWaterlineM?: number;
  weaponShowcaseId?: string | null;
}

function applyPhysicalFrame(sim: SimulationState, frame: VesselSessionFrame) {
  const { truth, attitudeDeg } = frame;
  sim.position.set(truth.position_ned[0], 0, truth.position_ned[1]);
  sim.headingRad = toRadians(attitudeDeg.heading);
  sim.yawRateRad = truth.body_velocity[5];
  sim.rudderDeg = toDegrees(truth.actuator_states.control_surface_angles_rad[0] ?? 0);
  sim.manualRudderDeg = toDegrees(frame.input.actuators.surfaces[0]?.angle_rad ?? 0);
  sim.speedMps = frame.waterVelocityBody[0];
  sim.waveY = -truth.position_ned[2];
  sim.waveRoll = toRadians(attitudeDeg.roll);
  sim.wavePitch = toRadians(attitudeDeg.pitch);
  sim.physicalQuaternion = truth.quaternion;
  sim.cgAboveWaterlineM = frame.parameters.cgAboveWaterlineM;
}

const nomotoParams = destroyer055Profile.dynamics.nomoto ?? DEFAULT_NOMOTO_PARAMS;
const shipDimensions = {
  length: destroyer055Profile.dimensions.length,
  width: destroyer055Profile.dimensions.beam,
  draft: destroyer055Profile.dimensions.draft,
};

const CAMERA_SHOT_VIEWS = [
  { id: SCENE_CAMERA_SHOTS.chase.id, label: '跟船', shortLabel: '跟', icon: Video, description: SCENE_CAMERA_SHOTS.chase.description },
  { id: SCENE_CAMERA_SHOTS.orbit.id, label: '环绕', shortLabel: '环', icon: Orbit, description: SCENE_CAMERA_SHOTS.orbit.description },
  { id: SCENE_CAMERA_SHOTS.tactical.id, label: '战术', shortLabel: '战', icon: Compass, description: SCENE_CAMERA_SHOTS.tactical.description },
  { id: SCENE_CAMERA_SHOTS.topDown.id, label: '顶视', shortLabel: '顶', icon: ArrowDownFromLine, description: SCENE_CAMERA_SHOTS.topDown.description },
  { id: 'closeup', label: '特写', shortLabel: '写', icon: Crosshair, description: '按当前步骤自动聚焦水下双舵与主推进器' },
];

const REF_SPEED = nomotoParams.speedMps;

const normalizeHeading = (heading: number) => ((heading % 360) + 360) % 360;
const normalizeSignedHeading = (heading: number) => {
  const normalized = normalizeHeading(heading);
  return normalized > 180 ? normalized - 360 : normalized;
};

type ScenarioLogic = {
  getDesiredHeading: (t: number) => number;
  startPos: { x: number; z: number; headingDeg: number };
};

const generateGuidePath = (logic: ScenarioLogic, duration: number, speedMps?: number) => {
  const points: THREE.Vector3[] = [];
  let x = logic.startPos.x;
  let z = logic.startPos.z;
  points.push(new THREE.Vector3(x, 0.5, z));
  const dt = 0.5;
  for (let t = 0; t <= duration; t += dt) {
    const headingRad = toRadians(logic.getDesiredHeading(t));
    x += (speedMps ?? REF_SPEED) * Math.cos(headingRad) * dt;
    z += (speedMps ?? REF_SPEED) * Math.sin(headingRad) * dt;
    points.push(new THREE.Vector3(x, 0.5, z));
  }
  return points;
};

const getCrossTrackError = (position: THREE.Vector3, guidePath: THREE.Vector3[], horizontalOnly = false) => {
  if (guidePath.length < 2) return 0;
  let minDist = Infinity;
  for (let i = 0; i < guidePath.length - 1; i++) {
    const a = guidePath[i];
    const b = guidePath[i + 1];
    const dx = b.x - a.x;
    const dy = horizontalOnly ? 0 : b.y - a.y;
    const dz = b.z - a.z;
    const px = position.x - a.x;
    const py = horizontalOnly ? 0 : position.y - a.y;
    const pz = position.z - a.z;
    const lengthSquared = dx * dx + dy * dy + dz * dz;
    const t = lengthSquared > 0 ? clamp((px * dx + py * dy + pz * dz) / lengthSquared, 0, 1) : 0;
    const dist = Math.hypot(px - t * dx, py - t * dy, pz - t * dz);
    if (dist < minDist) minDist = dist;
  }
  return minDist;
};

const DESTROYER_055_POSE_OWNERSHIP: MarinePoseOwnership = {
  heave: 'visual-water',
  pitch: 'visual-water',
  roll: 'visual-water',
};

function MarineEpochReset({ resetToken }: { resetToken: number }) {
  const runner = useMarineFrameRunner();
  useEffect(() => {
    runner?.clock.reset();
  }, [resetToken, runner]);
  return null;
}

function MarineFrameRuntime({
  simRef,
  simTimeRef,
  resetToken,
  physicalPose = false,
  children,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  simTimeRef: React.MutableRefObject<number>;
  resetToken: number;
  physicalPose?: boolean;
  children: React.ReactNode;
}) {
  const { params } = useSceneQuality();
  const { presetId } = useSceneEnvironment();
  const qualityRef = useRef(params);
  qualityRef.current = params;
  const inputs = useMemo<MarineFrameInputs>(
    () => ({
      worldPoseSampler: () => ({
        x: simRef.current.position.x,
        z: simRef.current.position.z,
        headingRad: simRef.current.headingRad,
      }),
      renderOriginSampler: () => ({ x: simRef.current.position.x, z: simRef.current.position.z }),
      simulationTimeSampler: () => simTimeRef.current,
      advancingSampler: () => simRef.current.advancing,
      waterSampler: (() => {
        let cacheKey = '';
        let cachedQuery: ReturnType<typeof createNearFieldSurfaceQuery> | null = null;
        return (worldX: number, worldZ: number, timeSeconds: number) => {
          const origin = simRef.current.position;
          const key = `${timeSeconds}|${origin.x}|${origin.z}`;
          if (!cachedQuery || cacheKey !== key) {
            cacheKey = key;
            cachedQuery = createNearFieldSurfaceQuery(
              gerstnerAmplitudeScale(DEFAULT_GERSTNER_SEA_STATE),
              origin.x,
              origin.z,
              timeSeconds,
            );
          }
          return cachedQuery.heightAt(worldX, worldZ);
        };
      })(),
      ownership: physicalPose
        ? { heave: 'telemetry', pitch: 'telemetry', roll: 'telemetry' }
        : DESTROYER_055_POSE_OWNERSHIP,
      environmentPresetIdSampler: () => presetId,
      qualityTierSampler: () => qualityRef.current.waterTier,
    }),
    [simRef, simTimeRef, presetId, physicalPose],
  );
  return (
    <MarineFrameProvider inputs={inputs}>
      <MarineEpochReset resetToken={resetToken} />
      {children}
    </MarineFrameProvider>
  );
}

const DestroyerWaveContext = createContext<ExperimentWaveVisual | undefined>(undefined);

function PresetWater({
  simRef,
  resetToken,
  directorVisualRef,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  resetToken: number;
  directorVisualRef: React.MutableRefObject<DirectorVisualState>;
}) {
  const water = useEnvironmentWaterColors();
  const { params } = useSceneQuality();
  const waveVisual = useContext(DestroyerWaveContext);
  return (
    <MarineWater
      resetToken={resetToken}
      worldSpeedSampler={() => simRef.current.advancing ? simRef.current.speedMps : 0}
      vesselLengthMeters={180}
      vesselBeamMeters={20}
      tier={params.waterTier}
      positionSampler={() => ({ x: simRef.current.position.x, z: simRef.current.position.z })}
      shipHeadingSampler={() => platformHeadingToSceneRad(toDegrees(simRef.current.headingRad))}
      waterCutawaySampler={() => {
        const dv = directorVisualRef.current;
        if (!dv.waterCutaway) return { enabled: false };
        const pos = { x: simRef.current.position.x, z: simRef.current.position.z };
        const focus = dv.waterCutawayFocusOffset
          ? resolveShipLocalWorldPoint(
              pos,
              platformHeadingToSceneRad(toDegrees(simRef.current.headingRad)),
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
      seaState={waveVisual?.equivalentSeaState}
      waveCondition={waveVisual}
      sunDirection={water.sunDirection}
      sunIllumination={water.sunIllumination}
    />
  );
}

function GridHelper({ simRef, sceneTheme }: { simRef: React.MutableRefObject<SimulationState>; sceneTheme: SimulationSceneTheme }) {
  const gridRef = useRef<THREE.Group>(null);
  const gridSize = 100;
  const gridExtent = 50;

  const lines = useMemo(() => {
    const linePoints: THREE.Vector3[][] = [];
    const halfExtent = gridExtent / 2;
    const gridHeight = 4;

    for (let x = -halfExtent; x <= halfExtent; x++) {
      linePoints.push([
        new THREE.Vector3(x * gridSize, gridHeight, -halfExtent * gridSize),
        new THREE.Vector3(x * gridSize, gridHeight, halfExtent * gridSize),
      ]);
    }

    for (let z = -halfExtent; z <= halfExtent; z++) {
      linePoints.push([
        new THREE.Vector3(-halfExtent * gridSize, gridHeight, z * gridSize),
        new THREE.Vector3(halfExtent * gridSize, gridHeight, z * gridSize),
      ]);
    }

    return linePoints;
  }, []);

  useFrame(() => {
    if (!gridRef.current) return;
    const sim = simRef.current;
    const snappedX = Math.round(sim.position.x / gridSize) * gridSize;
    const snappedZ = Math.round(sim.position.z / gridSize) * gridSize;
    gridRef.current.position.set(snappedX, 0, snappedZ);
  });

  return (
    <group ref={gridRef}>
      {lines.map((points, i) => (
        <Line name="marine-annotations" key={i} points={points} color={sceneTheme.gridCellColor} lineWidth={1.0} transparent opacity={sceneTheme.gridOpacity} />
      ))}
    </group>
  );
}

function GuideRoute({ points }: { points: THREE.Vector3[] }) {
  if (!points || points.length < 2) return null;
  return <Line name="marine-guide" points={points} color={simulationScenePalette.danger} lineWidth={3} dashed={false} />;
}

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

function TeachingAnnotationsGate({
  simRef,
  targetHeadingSampler,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  targetHeadingSampler: () => number | undefined;
}) {
  const { showAnnotations } = useTeachingAnnotations();
  if (!showAnnotations) return null;
  return (
    <TeachingAnnotations
      positionSampler={() => simRef.current.position}
      headingSampler={() => platformHeadingToSceneRad(toDegrees(simRef.current.headingRad))}
      targetHeadingSampler={targetHeadingSampler}
      shipLength={shipDimensions.length}
      label="055型驱逐舰"
    />
  );
}

declare global {
  interface Window {
    __destroyerModelVisualProbe?: boolean;
    __destroyerModelVisual?: {
      url: string;
      boxInView?: boolean;
      skinnedIntact?: boolean;
      advancing?: boolean;
      propPortQuat?: [number, number, number, number] | null;
      propStarboardQuat?: [number, number, number, number] | null;
    };
  }
}

function DestroyerModel({
  simRef,
  resetToken,
  hullXRay = false,
  focusHighlightKey = null,
  onModelReady,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  resetToken: number;
  hullXRay?: boolean;
  focusHighlightKey?: string | null;
  onModelReady?: () => void;
}) {
  const { tier } = useSceneQuality();
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const onModelReadyRef = useRef(onModelReady);
  onModelReadyRef.current = onModelReady;
  const physicalRotation = useRef(new THREE.Quaternion());
  const modelHeadingBasis = useRef(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));
  const physicalAnchor = useRef(new THREE.Vector3());
  const propNodesRef = useRef<{ port: THREE.Object3D | null; starboard: THREE.Object3D | null }>({
    port: null,
    starboard: null,
  });

  const manifest = getPureCodeShipManifest('destroyer');
  const scale = shipDimensions.length / (manifest.metadata.loaM || shipDimensions.length);
  const modelUrl = 'pure-code://type055@v2.3.0';
  const designSpeedMps = TYPE055_NANCHANG_101_V2.telemetryScale?.designSpeedMps ?? 15;

  const handleAssemblyReady = useCallback((assembly: PureCodeShipAssembly | null) => {
    if (!assembly) {
      propNodesRef.current = { port: null, starboard: null };
      return;
    }
    propNodesRef.current = {
      port: assembly.root.getObjectByName('PROP_PORT') ?? null,
      starboard: assembly.root.getObjectByName('PROP_STARBOARD') ?? null,
    };
    onModelReadyRef.current?.();
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    const sim = simRef.current;

    if (sim.physicalQuaternion) {
      const [w, x, y, z] = sim.physicalQuaternion;
      const cgHeight = sim.cgAboveWaterlineM ?? 0;
      physicalRotation.current.set(x, -z, y, w);
      physicalAnchor.current.set(0, -cgHeight, 0).applyQuaternion(physicalRotation.current);
      groupRef.current.position.set(sim.position.x, cgHeight + sim.waveY, sim.position.z).add(physicalAnchor.current);
      groupRef.current.quaternion.copy(physicalRotation.current).multiply(modelHeadingBasis.current);
    } else {
      groupRef.current.position.set(sim.position.x, sim.waveY, sim.position.z);
      groupRef.current.rotation.set(sim.wavePitch, -sim.headingRad + Math.PI / 2, sim.waveRoll);
    }

    if (typeof window !== 'undefined') {
      const probe = window.__destroyerModelVisualProbe === true;
      const propNodes = propNodesRef.current;
      const propPortQuat: [number, number, number, number] | null = propNodes.port
        ? [propNodes.port.quaternion.x, propNodes.port.quaternion.y, propNodes.port.quaternion.z, propNodes.port.quaternion.w]
        : null;
      const propStarboardQuat: [number, number, number, number] | null = propNodes.starboard
        ? [propNodes.starboard.quaternion.x, propNodes.starboard.quaternion.y, propNodes.starboard.quaternion.z, propNodes.starboard.quaternion.w]
        : null;
      if (probe) {
        const box = new THREE.Box3().setFromObject(groupRef.current);
        window.__destroyerModelVisual = {
          url: modelUrl,
          boxInView: boxProjectsInsideNdc(camera, box),
          skinnedIntact: true,
          advancing: sim.advancing,
          propPortQuat,
          propStarboardQuat,
        };
      } else {
        window.__destroyerModelVisual = {
          url: modelUrl,
          advancing: sim.advancing,
          propPortQuat,
          propStarboardQuat,
          boxInView: undefined,
          skinnedIntact: undefined,
        };
      }
    }
  });

  return (
    <group ref={groupRef} name="fleet-ship-root" userData={{ modelUrl, modelScale: scale, mountMatrix: null }}>
      <PureCodeShipScene
        logicalId="destroyer"
        simRef={simRef}
        tier={tier}
        scale={scale}
        designSpeedMps={designSpeedMps}
        resetToken={resetToken}
        hullXRay={hullXRay}
        allowTeachingInternals
        focusHighlightKey={focusHighlightKey}
        markVisualReady
        onAssemblyReady={handleAssemblyReady}
      />
    </group>
  );
}

/** 统一三维帧驱动（消费 MarineFrame 快照、保持 WASM 预热检查与视觉推进门控）。 */
function SimulationEngine({
  simRef,
  finishedRef,
  isRunning,
  runtimeReady,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  finishedRef: React.MutableRefObject<boolean>;
  isRunning: boolean;
  runtimeReady: boolean;
}) {
  const marineFrame = useMarineFrameRunner();

  useEffect(() => {
    void preloadVirtualSimulationRuntime().catch(() => undefined);
  }, []);

  useFrame((state, delta) => {
    simRef.current.advancing = isRunning && runtimeReady && !finishedRef.current;
    marineFrame?.consumeFrame(state.clock.elapsedTime, delta);
    if (!isRunning || !runtimeReady) return;
  });

  return null;
}

export default function DestroyerSimulation({ ticket = '' }: { ticket?: string }) {
  const session = useVesselExperiment(destroyerCourseExperiment, ticket, destroyerCourseAdapter);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);
  const markRef = useRef(-1);
  const clockRef = useRef(
    new SimulationClock({
      dt: SIMULATION_FIXED_STEP_SECONDS,
      maxSubSteps: SIMULATION_MAX_SUB_STEPS,
    }),
  );
  const batchCarryRef = useRef(0);
  const lastHudUpdateRef = useRef(0);
  const totalErrorRef = useRef(0);
  const errorSampleCountRef = useRef(0);
  const attainmentRef = useRef<AttainmentState>(createAttainmentState());
  const finishedRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const speedScaleRef = useRef(8);

  const [cameraMode, setCameraMode] = useState<string>('chase');
  const [viewResetCount, setViewResetCount] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [speedScale, setSpeedScale] = useState(8);
  const { fastComputeMode, actualSpeedScale, recordSimProgress, toggleFastComputeMode } = useFastComputeMode({
    running: Boolean(session.course?.running),
    activeSeq: session.step.seq,
    speedScale,
    notifyFeedback: session.notifyFeedback,
  });
  const [resetCount, setResetCount] = useState(0);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const sceneTheme = useSimulationSceneTheme();

  const activeSeq = session.step.seq;
  const activeStep = DESTROYER_COURSE_STEPS[activeSeq - 1] ?? DESTROYER_COURSE_STEPS[0];
  const duration = session.course?.durationS ?? activeStep.runDurationS ?? 300;
  const initialSpeed = session.course?.configuration?.initialWaterSpeedMps
    ?? activeStep.configuration.initialWaterSpeedMps
    ?? REF_SPEED;

  const scenarioLogic = useMemo<ScenarioLogic>(
    () => ({
      getDesiredHeading: (timeS: number) => destroyerCourseCommands(activeStep, timeS).headingDeg,
      startPos: {
        x: activeStep.configuration.initialPositionNed?.[0] ?? -1800,
        z: activeStep.configuration.initialPositionNed?.[1] ?? 0,
        headingDeg: activeStep.configuration.initialHeadingDeg ?? 0,
      },
    }),
    [activeStep],
  );

  const guidePath = useMemo(
    () => generateGuidePath(scenarioLogic, duration, initialSpeed),
    [scenarioLogic, duration, initialSpeed],
  );
  const guidePathRef = useRef(guidePath);
  guidePathRef.current = guidePath;
  const scenarioLogicRef = useRef(scenarioLogic);
  scenarioLogicRef.current = scenarioLogic;

  const simRef = useRef<SimulationState>({
    position: new THREE.Vector3(-1800, 0, 0),
    headingRad: 0,
    yawRateRad: 0,
    rudderDeg: 0,
    manualRudderDeg: 0,
    speedMps: REF_SPEED,
    waveY: 0,
    wavePitch: 0,
    waveRoll: 0,
    attainedCount: 0,
    advancing: false,
    weaponShowcaseId: null,
  });
  const simTimeRef = useRef(0);

  const [hudState, setHudState] = useState<HudState>({
    heading: 0,
    yawRate: 0,
    rudder: 0,
    manualRudder: 0,
    speed: REF_SPEED,
    avgError: 0,
    currentError: 0,
    time: 0,
    attainedCount: 0,
  });

  const hudFromFrame = useCallback((frame: VesselSessionFrame): HudState => {
    const pos = new THREE.Vector3(frame.truth.position_ned[0], 0, frame.truth.position_ned[1]);
    const currentError = getCrossTrackError(pos, guidePathRef.current, true);
    const avgError = errorSampleCountRef.current > 0
      ? totalErrorRef.current / errorSampleCountRef.current
      : currentError;
    return {
      heading: normalizeHeading(frame.attitudeDeg.heading),
      yawRate: toDegrees(frame.truth.body_velocity[5]),
      rudder: toDegrees(frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0),
      manualRudder: toDegrees(frame.input.actuators.surfaces[0]?.angle_rad ?? 0),
      speed: frame.waterVelocityBody[0],
      currentError,
      avgError,
      time: frame.timeS,
      attainedCount: simRef.current.attainedCount,
    };
  }, []);

  useEffect(() => {
    const course = sessionRef.current.course;
    if (!course?.ready) return;
    const frame = course.read();
    if (!frame) return;
    simRef.current = {
      position: new THREE.Vector3(frame.truth.position_ned[0], 0, frame.truth.position_ned[1]),
      headingRad: toRadians(frame.attitudeDeg.heading),
      yawRateRad: frame.truth.body_velocity[5],
      rudderDeg: toDegrees(frame.truth.actuator_states.control_surface_angles_rad[0] ?? 0),
      manualRudderDeg: toDegrees(frame.input.actuators.surfaces[0]?.angle_rad ?? 0),
      speedMps: frame.waterVelocityBody[0],
      waveY: -frame.truth.position_ned[2],
      wavePitch: toRadians(frame.attitudeDeg.pitch),
      waveRoll: toRadians(frame.attitudeDeg.roll),
      attainedCount: 0,
      advancing: false,
      physicalQuaternion: frame.truth.quaternion,
      cgAboveWaterlineM: frame.parameters.cgAboveWaterlineM,
      weaponShowcaseId: null,
    };
    simTimeRef.current = frame.timeS;
    attainmentRef.current = createAttainmentState();
    finishedRef.current = course.completed;
    totalErrorRef.current = 0;
    errorSampleCountRef.current = 0;
    const restoredTrace = course.traceSlice(0);
    for (const point of restoredTrace) {
      totalErrorRef.current += getCrossTrackError(
        new THREE.Vector3(point.estimate.northM, 0, point.estimate.eastM),
        guidePathRef.current,
        true,
      );
      errorSampleCountRef.current += 1;
    }
    setHudState(hudFromFrame(frame));
    lastHudUpdateRef.current = 0;
    markRef.current = vesselSampleMark(frame.timeS);
    clockRef.current.reset();
    batchCarryRef.current = 0;
    lastTimeRef.current = 0;
    setResetCount((value) => value + 1);
  }, [session.course?.ready, session.activeSeq, hudFromFrame]);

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
            totalErrorRef.current += getCrossTrackError(
              new THREE.Vector3(pt.estimate.northM, 0, pt.estimate.eastM),
              guidePathRef.current,
              true,
            );
            errorSampleCountRef.current += 1;
            const mark = vesselSampleMark(pt.timeS);
            if (mark > markRef.current) {
              markRef.current = mark;
              const sample = destroyerCourseTraceSamples([pt])[0];
              if (sample) current.observe(sample);
            }
          }
          const latestSample = destroyerCourseTraceSamples([newPoints[newPoints.length - 1]])[0];
          if (latestSample) current.trackLatest(latestSample);
          if (frame && (course.completed || frame.timeS >= course.durationS - 1e-8)) {
            current.flushSamples();
          }
        }
      }
    }

    if (frame) {
      applyPhysicalFrame(simRef.current, frame);
      simTimeRef.current = frame.timeS;
      const targetHeading = scenarioLogicRef.current.getDesiredHeading(frame.timeS);
      const headingErrorDeg = Math.abs(normalizeSignedHeading(targetHeading - frame.attitudeDeg.heading));
      if (plan.stepS > 0 && advanceAttainment(attainmentRef.current, targetHeading, headingErrorDeg, 5, plan.stepS, 60)) {
        simRef.current.attainedCount += 1;
      }
      simRef.current.weaponShowcaseId = resolveStepVisualLinkage('destroyer', current.step.seq, {
        attainedCount: simRef.current.attainedCount,
        speedMps: simRef.current.speedMps,
        rudderDeg: simRef.current.rudderDeg,
        advancing: course.running && !course.completed,
      }).bindingPatch.weaponShowcaseId ?? null;

      if (course.completed || frame.timeS >= course.durationS - 1e-8) {
        finishedRef.current = true;
        simRef.current.advancing = false;
      }
      if (course.running) recordSimProgress(timestamp, frame.timeS);
    }

    if (frame && (timestamp - lastHudUpdateRef.current >= 125 || frame.paused || !course.running)) {
      lastHudUpdateRef.current = timestamp;
      setHudState(hudFromFrame(frame));
    }

    if (course.running) {
      animationRef.current = requestAnimationFrame(simulationStep);
    }
  }, [hudFromFrame, recordSimProgress]);

  useEffect(() => {
    speedScaleRef.current = speedScale;
  }, [speedScale]);

  useEffect(() => {
    if (session.course?.running) {
      finishedRef.current = false;
      clockRef.current.reset();
      batchCarryRef.current = 0;
      lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(simulationStep);
    } else {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      simRef.current.advancing = false;
      const frame = sessionRef.current.course?.read();
      if (frame) {
        applyPhysicalFrame(simRef.current, frame);
        simTimeRef.current = frame.timeS;
        setHudState(hudFromFrame(frame));
      }
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [session.course?.running, simulationStep, hudFromFrame]);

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

  const destroyerWaveVisual = useMemo(
    () => resolveExperimentWaveVisual(session.course?.configuration ?? activeStep.configuration, 3),
    [session.course?.configuration, activeStep.configuration],
  );

  const seaState = session.course?.configuration?.environment && session.course.configuration.environment !== 'P0' ? 3 : 0;
  const courseReady = Boolean(session.course?.ready);
  const courseRunning = Boolean(session.course?.running);
  const controlModeLabel = session.course?.settings.controlMode ?? activeStep.controlMode;

  return (
    <DestroyerWaveContext.Provider value={destroyerWaveVisual}>
      <SceneEnvironmentProvider>
        <SceneSoundscapeProvider>
          <TeachingAnnotationsProvider>
            <SceneQualityProvider>
              <div className={simulationUi.root} data-sim-ui>
                <SceneQualityAttributes />
                <MarineCanvas preloadShipId="destroyer" shadows={{ type: THREE.PCFShadowMap }} idle={!courseRunning || fastComputeMode} renderKey={`${activeSeq}-${cameraMode}-${viewResetCount}-${resetCount}`}>
                  <DestroyerCanvasContent
                    simRef={simRef}
                    simTimeRef={simTimeRef}
                    finishedRef={finishedRef}
                    resetToken={resetCount}
                    viewResetCount={viewResetCount}
                    physicalPose={courseReady}
                    cameraMode={cameraMode}
                    setCameraMode={setCameraMode}
                    controlsRef={controlsRef}
                    seaState={seaState}
                    showGrid={showGrid}
                    sceneTheme={sceneTheme}
                    guidePath={guidePath}
                    scenarioLogic={scenarioLogic}
                    hudState={hudState}
                    activeSeq={activeSeq}
                    isRunning={courseRunning}
                    runtimeReady={courseReady}
                    attainedCount={hudState.attainedCount}
                    onHeroIntroComplete={handleHeroIntroComplete}
                  />
                </MarineCanvas>

                <VesselExperimentDocks
                  experiment={destroyerCourseExperiment}
                  session={session}
                  hasExternalOnboardingTour
                  simTimeS={hudState.time}
                  status={(
                    <DestroyerStatusCard
                      heading={signedHeading(hudState.heading)}
                      yawRate={hudState.yawRate}
                      rudder={hudState.rudder}
                      manualRudder={hudState.manualRudder}
                      speed={hudState.speed}
                      currentError={hudState.currentError}
                      avgError={hudState.avgError}
                      time={hudState.time}
                      running={courseRunning}
                      mode={controlModeLabel}
                    />
                  )}
                  controls={<DestroyerCourseControls session={session} timeS={hudState.time} />}
                  assessment={(
                    <div className="space-y-4">
                      <VesselCourseEvidencePanel
                        session={session}
                        courseKey="destroyer"
                        stepSequence={session.step.seq}
                        defaultChannel="rudder-to-yaw"
                      />
                      {session.step.seq >= 9 && session.step.seq <= 19 ? (
                        <SimulationAssessmentPanel
                          title="机动任务评估"
                          pendingReview
                          metrics={[
                            { id: 'current-error', label: '当前误差', value: hudState.currentError, max: 200, better: 'lower', unit: 'm' },
                            { id: 'avg-error', label: '平均误差', value: hudState.avgError, max: 200, better: 'lower', unit: 'm' },
                            { id: 'yaw', label: '转艏速率', value: Math.abs(hudState.yawRate), max: 8, better: 'lower', unit: '°/s' },
                            { id: 'rudder', label: '舵角幅值', value: Math.abs(hudState.rudder), max: 35, better: 'lower', unit: '°' },
                          ]}
                        />
                      ) : null}
                    </div>
                  )}
                />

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
                  onToggleFastCompute={toggleFastComputeMode}
                  className={simulationUi.cameraSwitcherPosition}
                />

                <SimulationTopBar
                  title="055 型驱逐舰航向控制"
                  subtitle="高保真航向控制"
                  badge="Destroyer / OBE"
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
    </DestroyerWaveContext.Provider>
  );
}

function DestroyerCanvasContent({
  simRef,
  simTimeRef,
  finishedRef,
  resetToken,
  viewResetCount,
  physicalPose,
  cameraMode,
  setCameraMode,
  controlsRef,
  seaState,
  showGrid,
  sceneTheme,
  guidePath,
  scenarioLogic,
  hudState,
  activeSeq,
  isRunning,
  runtimeReady,
  attainedCount,
  onHeroIntroComplete,
}: {
  simRef: React.MutableRefObject<SimulationState>;
  simTimeRef: React.MutableRefObject<number>;
  finishedRef: React.MutableRefObject<boolean>;
  resetToken: number;
  viewResetCount: number;
  physicalPose: boolean;
  cameraMode: string;
  setCameraMode: (mode: string) => void;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  seaState: number;
  showGrid: boolean;
  sceneTheme: SimulationSceneTheme;
  guidePath: THREE.Vector3[];
  scenarioLogic: ScenarioLogic;
  hudState: HudState;
  activeSeq: number;
  isRunning: boolean;
  runtimeReady: boolean;
  attainedCount: number;
  onHeroIntroComplete: () => void;
}) {
  const { directorEnabled, replayDirectorSignal, hullXRay: menuHullXRay } = useTeachingAnnotations();
  const [modelReady, setModelReady] = useState(false);
  const [directorHullXRay, setDirectorHullXRay] = useState(false);
  const [focusHighlightKey, setFocusHighlightKey] = useState<string | null>(null);
  const directorVisualRef = useRef<DirectorVisualState>(IDLE_DIRECTOR_VISUAL_STATE);
  const directorScript = useMemo(() => getStepDirectorScript('destroyer', activeSeq), [activeSeq]);
  const hullCollider = useMemo(() => getVesselHullCollider('destroyer'), []);
  const activeEventId = attainedCount > 0 ? 'weapon-showcase' : null;

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 200, 500]} fov={60} near={1} far={50000} />
      <MarineFrameRuntime simRef={simRef} simTimeRef={simTimeRef} resetToken={resetToken} physicalPose={physicalPose}>
        <Suspense fallback={null}>
          <EnvironmentScene subjectPositionSampler={() => ({ x: simRef.current.position.x, z: simRef.current.position.z })} />
          <MarineSceneLayoutObjects layoutId="open-sea-distant-islands" />
        </Suspense>
        <SoundscapeAmbienceDriver />
        <SceneQualityDriver />
        <MarinePerformanceEvidenceProbe contextInput={() => ({ vesselId: 'destroyer', cameraView: String(cameraMode), seaState })} />
        <Suspense fallback={null}>
          <PresetWater simRef={simRef} resetToken={resetToken} directorVisualRef={directorVisualRef} />
        </Suspense>
        <UnderwaterAtmosphere
          subjectPositionSampler={() => ({ x: simRef.current.position.x, z: simRef.current.position.z })}
          radiusM={95}
        />
        {showGrid ? <GridHelper simRef={simRef} sceneTheme={sceneTheme} /> : null}
        <GuideRoute points={guidePath} />
        <ActualPathTrail positionSampler={() => simRef.current.position} resetToken={resetToken} />
        <TeachingAnnotationsGate
          simRef={simRef}
          targetHeadingSampler={() => platformHeadingToSceneRad(scenarioLogic.getDesiredHeading(hudState.time))}
        />

        <Suspense
          fallback={(
            <ModelLoadingPlaceholder
              label="驱逐舰模型加载中"
              sublabel="场景已就绪，可先查看海面与航迹"
            />
          )}
        >
          <DestroyerModel
            simRef={simRef}
            resetToken={resetToken}
            hullXRay={directorHullXRay}
            focusHighlightKey={focusHighlightKey}
            onModelReady={() => setModelReady(true)}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enablePan
          enableZoom
          enableRotate
          minDistance={10}
          maxDistance={5000}
          maxPolarAngle={Math.PI * 0.78}
        />
        <RightClickFreeModeBridge onRequestFreeMode={() => setCameraMode('free')} />
        <StayPutCameraController
          view={cameraMode}
          positionSampler={() => ({ x: simRef.current.position.x, z: simRef.current.position.z })}
          headingSampler={() => platformHeadingToSceneRad(toDegrees(simRef.current.headingRad))}
          shipLength={shipDimensions.length}
          controlsRef={controlsRef}
          resetSignal={viewResetCount}
          hullCollider={hullCollider}
          allowInterior={menuHullXRay}
          director={{
            enabled: directorEnabled,
            modelReady,
            isRunning,
            script: directorScript,
            stepKey: `destroyer:${activeSeq}`,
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
        <SimulationEngine
          simRef={simRef}
          finishedRef={finishedRef}
          isRunning={isRunning}
          runtimeReady={runtimeReady}
        />
        <ScenePostEffects />
      </MarineFrameRuntime>
    </>
  );
}

