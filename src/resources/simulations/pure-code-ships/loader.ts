import type { SimulationModelId } from '@/lib/browser-delivery/types';
import type {
  ComponentEntry,
  PureCodeShipAssembly,
  PureCodeShipMetadata,
  PureShipBuildOptions,
  PureShipPropulsionAnchor,
  PureShipQualityTier,
  PureShipTelemetryPatch,
} from './v2.3.0/runtime/index';
import { optimizeMscTessaCargoShell } from './container-cargo-shell';
import { batchStaticPureCodeShipMeshes } from './static-mesh-batcher';

import adoraManifest from './v2.3.0/manifests/adora-magic-city.json';
import hysy981Manifest from './v2.3.0/manifests/hysy981-blender.json';
import lngManifest from './v2.3.0/manifests/lng-changheng.json';
import mscTessaManifest from './v2.3.0/manifests/msc-tessa.json';
import tianjingManifest from './v2.3.0/manifests/tianjing.json';
import type055Manifest from './v2.3.0/manifests/type055.json';
import xuelong2Manifest from './v2.3.0/manifests/xue-long-2.json';

import {
  PURE_SHIP_ID_BY_LOGICAL_ID,
  preloadPureCodeShipModule,
  resolvePureCodeShipId,
  type PureCodeShipId,
} from './preload';

export const PURE_CODE_SHIPS_VERSION = 'v2.3.0' as const;

export type {
  ComponentEntry,
  PureCodeShipAssembly,
  PureCodeShipId,
  PureCodeShipMetadata,
  PureShipBuildOptions,
  PureShipPropulsionAnchor,
  PureShipQualityTier,
  PureShipTelemetryPatch,
};
export { PURE_SHIP_ID_BY_LOGICAL_ID, preloadPureCodeShipModule, resolvePureCodeShipId };

export interface PureCodeShipManifest {
  schema: string;
  version: string | null;
  shipId: string;
  title: string;
  metadata: PureCodeShipMetadata;
  coordinateFrame: string;
  propulsionAnchors: readonly PureShipPropulsionAnchor[];
  rigChannels: readonly string[];
  bounds: {
    min: readonly number[];
    max: readonly number[];
    size: readonly number[];
  };
  stats: {
    uniqueTriangles: number;
    effectiveTriangles: number;
    meshCount: number;
    instancedMeshCount: number;
    instancedTotalCount: number;
    materialCount: number;
  };
}

export const PURE_CODE_SHIP_MANIFESTS: Record<PureCodeShipId, PureCodeShipManifest> = {
  type055: type055Manifest as unknown as PureCodeShipManifest,
  'adora-magic-city': adoraManifest as unknown as PureCodeShipManifest,
  'xue-long-2': xuelong2Manifest as unknown as PureCodeShipManifest,
  'lng-changheng': lngManifest as unknown as PureCodeShipManifest,
  'msc-tessa': mscTessaManifest as unknown as PureCodeShipManifest,
  tianjing: tianjingManifest as unknown as PureCodeShipManifest,
  'hysy981-blender': hysy981Manifest as unknown as PureCodeShipManifest,
};

export function getPureCodeShipManifest(logicalId: SimulationModelId): PureCodeShipManifest {
  return PURE_CODE_SHIP_MANIFESTS[resolvePureCodeShipId(logicalId)];
}

let prewarmedSlot: { key: string; promise: Promise<PureCodeShipAssembly> } | null = null;
let prewarmTimer: ReturnType<typeof setTimeout> | null = null;

function buildAssemblyKey(shipId: PureCodeShipId, opts?: PureShipBuildOptions): string {
  return `${shipId}|${opts?.qualityTier ?? 'high'}|${opts?.coatingResolution ?? ''}|${Boolean(opts?.includeTeachingInternals)}`;
}

async function buildPureCodeShipAssembly(
  shipId: PureCodeShipId,
  opts?: PureShipBuildOptions,
): Promise<PureCodeShipAssembly> {
  let assembly: PureCodeShipAssembly;
  switch (shipId) {
    case 'type055':
      assembly = (await import('./v2.3.0/runtime/type055.mjs')).createPureType055Ship(opts);
      break;
    case 'adora-magic-city':
      assembly = (await import('./v2.3.0/runtime/adora-magic-city.mjs')).createPureAdoraShip(opts);
      break;
    case 'xue-long-2':
      assembly = (await import('./v2.3.0/runtime/xue-long-2.mjs')).createPureXuelong2Ship(opts);
      break;
    case 'lng-changheng':
      assembly = (await import('./v2.3.0/runtime/lng-changheng.mjs')).createPureLngShip(opts);
      break;
    case 'msc-tessa':
      assembly = (await import('./v2.3.0/runtime/msc-tessa.mjs')).createPureMscTessaShip(opts);
      optimizeMscTessaCargoShell(assembly);
      break;
    case 'tianjing':
      assembly = (await import('./v2.3.0/runtime/tianjing.mjs')).createPureTianjingShip(opts);
      break;
    case 'hysy981-blender':
      assembly = (await import('./v2.3.0/runtime/hysy981-blender.mjs')).createPureHysy981Ship(opts);
      break;
  }
  batchStaticPureCodeShipMeshes(assembly);
  return assembly;
}

function discardPrewarmedSlot(): void {
  const prev = prewarmedSlot;
  prewarmedSlot = null;
  if (prev) {
    void prev.promise.then((assembly) => assembly.dispose()).catch(() => {});
  }
}

export function prewarmPureCodeShip(
  logicalId: SimulationModelId,
  opts?: PureShipBuildOptions,
): void {
  if (typeof window === 'undefined') return;
  const shipId = resolvePureCodeShipId(logicalId);
  const key = buildAssemblyKey(shipId, opts);
  if (prewarmedSlot?.key === key) return;
  if (prewarmTimer !== null) {
    clearTimeout(prewarmTimer);
    prewarmTimer = null;
  }
  prewarmTimer = setTimeout(() => {
    prewarmTimer = null;
    if (prewarmedSlot?.key === key) return;
    discardPrewarmedSlot();
    const promise = buildPureCodeShipAssembly(shipId, opts);
    prewarmedSlot = { key, promise };
    void promise.catch(() => {
      if (prewarmedSlot?.promise === promise) {
        prewarmedSlot = null;
      }
    });
  }, 0);
}

export async function loadPureCodeShip(
  logicalId: SimulationModelId,
  opts?: PureShipBuildOptions,
): Promise<PureCodeShipAssembly> {
  const shipId = resolvePureCodeShipId(logicalId);
  const key = buildAssemblyKey(shipId, opts);
  if (prewarmedSlot?.key === key) {
    const consumed = prewarmedSlot;
    prewarmedSlot = null;
    if (prewarmTimer !== null) {
      clearTimeout(prewarmTimer);
      prewarmTimer = null;
    }
    try {
      return await consumed.promise;
    } catch {
      return buildPureCodeShipAssembly(shipId, opts);
    }
  }
  return buildPureCodeShipAssembly(shipId, opts);
}

/**
 * 同步切换教学内部结构（`usageTag === 'teaching-internal'`）显隐，确保正常仿真关闭时不产生额外 GPU 绘制开销。
 */
export function setTeachingInternalsVisible(
  assembly: PureCodeShipAssembly,
  visible: boolean,
): number {
  let count = 0;
  for (const entry of assembly.registry.list()) {
    if (entry.usageTag !== 'teaching-internal') continue;
    assembly.registry.setVisible(entry.id, visible);
    count += 1;
  }
  return count;
}
