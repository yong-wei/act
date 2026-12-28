import type * as THREE from 'three';

export type ComponentCategory =
  | 'hull'
  | 'deck'
  | 'superstructure'
  | 'weapon'
  | 'sensor'
  | 'propulsion'
  | 'decal'
  | 'detail';

export type PureShipQualityTier = 'high' | 'medium' | 'low';

export interface PureShipBuildOptions {
  qualityTier?: PureShipQualityTier;
  /** Immutable ceiling for tessellation and texture budgets. Defaults to high. */
  geometryTier?: PureShipQualityTier;
  coatingResolution?: 128 | 256 | 512;
  includeTeachingInternals?: boolean;
}

export interface PureShipPropulsionAnchor {
  id: string;
  label: string;
  side: 'port' | 'starboard' | 'center' | 'thruster';
  kind: 'propeller' | 'azipod' | 'thruster';
  nodeName: string;
  positionSceneM: [number, number, number];
  shaftAxisScene: [number, number, number];
  diameterM: number;
  immersionM: number;
  azimuthPivotSceneM?: [number, number, number];
  azimuthAxisScene?: [number, number, number];
  designRpm?: number;
  azipodSlot?: 'port' | 'starboard';
  thrusterId?: number;
}

export interface PureShipTelemetryPatch {
  dtSec?: number;
  elapsedSec?: number;
  advancing?: boolean;
  speedMps?: number;
  shipSpeedNorm?: number;
  rudderDeg?: number;
  rudderPortDeg?: number;
  rudderStarboardDeg?: number;
  propRpm?: number;
  propPortRpm?: number;
  propStarboardRpm?: number;
  ambientActive?: boolean;
  faultComponentIds?: readonly string[];
  podPortDeg?: number;
  podStarboardDeg?: number;
  podPortRpm?: number;
  podStarboardRpm?: number;
  thrusters?: ReadonlyArray<{ id: number; azimuthDeg: number; rpm: number }>;
  finPortDeg?: number;
  finStarboardDeg?: number;
  finPortFault?: boolean;
  finStarboardFault?: boolean;
  cutterRpm?: number;
  cutterPhaseRad?: number;
  ladderPitchDeg?: number;
  spudPortTravelM?: number;
  spudStarboardTravelM?: number;
  carriageTravelM?: number;
  winchPortRad?: number;
  winchStarboardRad?: number;
  winchCableBrokenPort?: boolean;
  winchCableBrokenStarboard?: boolean;
  heliRotorActive?: boolean;
  topDriveTravelM?: number;
  edsActive?: boolean;
  cargoLoadRatio?: number;
  tankFillRatio?: number;
  sloshHeightM?: number;
  tankSloshTiltRad?: number;
  faultThrusterIds?: readonly number[];
  weaponShowcaseId?: string | null;
  weaponShowcaseTimeSec?: number;
}

export interface ComponentEntry {
  id: string;
  label: string;
  category: ComponentCategory;
  object: THREE.Object3D;
  basePosition: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  pivot?: THREE.Object3D;
  triangleCount: number;
  visible: boolean;
  usageTag?: 'runtime' | 'teaching-internal';
}

export interface ShipAnimationDef {
  id: string;
  label: string;
  duration: number;
  loop: boolean;
  apply: (timeSec: number, controls: Record<string, number>) => void;
}

export interface ShipControlDef {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

export interface PureCodeShipMetadata {
  shipId: string;
  title: string;
  loaM: number;
  beamM: number;
  dwlOffsetM: number;
  originNote: string;
}

export interface ShipComponentRegistryLike {
  list(): ComponentEntry[];
  get(id: string): ComponentEntry | undefined;
  setExplode(factor: number): void;
  setVisible(id: string, visible: boolean): void;
  isolate(id: string | null): void;
  highlight(id: string | null): void;
  setFaultHighlight(ids: readonly string[]): void;
  findComponentId(object: THREE.Object3D | null): string | null;
}

export interface ProceduralShipAnimatorLike {
  list(): ShipAnimationDef[];
  currentId(): string | null;
  isPlaying(): boolean;
  getTime(): number;
  getSpeed(): number;
  play(id: string): void;
  pause(): void;
  setTime(timeSec: number): void;
  setSpeed(speed: number): void;
  update(dt: number): void;
  reset(): void;
}

export interface PureCodeShipRig {
  readonly coordinateFrame: 'canonical-scene-z-bow-x-port-y-up';
  readonly propulsionAnchors: readonly PureShipPropulsionAnchor[];
  listChannels(): string[];
  setChannel(channelId: string, value: number): boolean;
  applyTelemetry(patch: PureShipTelemetryPatch): void;
  setCargoLoadRatio(ratio: number): void;
  setQualityTier(tier: PureShipQualityTier): void;
  /** Camera LOD. Does not touch material/shadow settings or articulated controls. */
  setDetailTier(tier: PureShipQualityTier): void;
  setFaultHighlight(componentIds: readonly string[]): void;
}

export interface PureCodeShipAssembly {
  metadata: PureCodeShipMetadata;
  root: THREE.Group;
  registry: ShipComponentRegistryLike;
  animator: ProceduralShipAnimatorLike;
  rig: PureCodeShipRig;
  propulsionAnchors: PureShipPropulsionAnchor[];
  controls: ShipControlDef[];
  controlValues: Record<string, number>;
  setControl(id: string, value: number): void;
  setExplode(factor: number): void;
  exportGLB(): Promise<ArrayBuffer>;
  dispose(): void;
}

export interface PureShipFactoryEntry {
  shipId: string;
  title: string;
  create: (opts?: PureShipBuildOptions) => PureCodeShipAssembly;
}

export declare const PURE_SHIP_FACTORIES: PureShipFactoryEntry[];
export declare function createPureShipById(shipId: string, opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureType055Ship(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureAdoraShip(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureXuelong2Ship(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureLngShip(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureMscTessaShip(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureTianjingShip(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function createPureHysy981Ship(opts?: PureShipBuildOptions): PureCodeShipAssembly;
export declare function exportAssemblyToGLB(assembly: PureCodeShipAssembly): Promise<ArrayBuffer>;
