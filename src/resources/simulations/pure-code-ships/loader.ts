import type { SimulationModelId } from '@/lib/browser-delivery/types';
import type {
  ComponentEntry,
  PureCodeShipAssembly,
  PureCodeShipMetadata,
  PureShipBuildOptions,
  PureShipPropulsionAnchor,
  PureShipQualityTier,
  PureShipTelemetryPatch,
} from './v2.4.1/runtime/index';
import { optimizeMscTessaCargoShell } from './container-cargo-shell';
import { batchStaticPureCodeShipMeshes } from './static-mesh-batcher';

import adoraManifest from './v2.4.1/manifests/adora-magic-city.json';
import hysy981Manifest from './v2.4.1/manifests/hysy981-blender.json';
import lngManifest from './v2.4.1/manifests/lng-changheng.json';
import mscTessaManifest from './v2.4.1/manifests/msc-tessa.json';
import tianjingManifest from './v2.4.1/manifests/tianjing.json';
import type055Manifest from './v2.4.1/manifests/type055.json';
import xuelong2Manifest from './v2.4.1/manifests/xue-long-2.json';

import {
  PURE_SHIP_ID_BY_LOGICAL_ID,
  preloadPureCodeShipModule,
  resolvePureCodeShipId,
  type PureCodeShipId,
} from './preload';

export const PURE_CODE_SHIPS_VERSION = 'v2.4.1' as const;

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

export function pureCodeShipUrl(logicalId: SimulationModelId): string {
  return `pure-code://${resolvePureCodeShipId(logicalId)}@${PURE_CODE_SHIPS_VERSION}`;
}

export async function loadPureCodeShip(
  logicalId: SimulationModelId,
  options: PureShipBuildOptions = {},
  signal?: AbortSignal,
): Promise<PureCodeShipAssembly> {
  signal?.throwIfAborted();
  const factory = await preloadPureCodeShipModule(logicalId);
  // React strict-mode cleanup and rapid navigation can both happen while this
  // module is in flight. Do not start a synchronous build for a retired view.
  signal?.throwIfAborted();
  const assembly = factory({
    ...options,
    geometryTier: options.geometryTier ?? options.qualityTier ?? 'high',
  });
  try {
    if (logicalId === 'container') optimizeMscTessaCargoShell(assembly);
    batchStaticPureCodeShipMeshes(assembly);
    return assembly;
  } catch (error) {
    assembly.dispose();
    throw error;
  }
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
