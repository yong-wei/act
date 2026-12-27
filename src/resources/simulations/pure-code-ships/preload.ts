import type { PureCodeShipAssembly, PureShipBuildOptions } from './v2.4.2/runtime/index';
import type { SimulationModelId } from '@/lib/browser-delivery/types';

export type PureCodeShipId =
  | 'type055'
  | 'adora-magic-city'
  | 'xue-long-2'
  | 'lng-changheng'
  | 'msc-tessa'
  | 'tianjing'
  | 'hysy981-blender';

export const PURE_SHIP_ID_BY_LOGICAL_ID: Record<SimulationModelId, PureCodeShipId> = {
  destroyer: 'type055',
  'luxury-liner': 'adora-magic-city',
  icebreaker: 'xue-long-2',
  'lng-carrier': 'lng-changheng',
  container: 'msc-tessa',
  dredger: 'tianjing',
  'drilling-rig': 'hysy981-blender',
};

export function resolvePureCodeShipId(logicalId: SimulationModelId): PureCodeShipId {
  return PURE_SHIP_ID_BY_LOGICAL_ID[logicalId];
}

type Factory = (options?: PureShipBuildOptions) => PureCodeShipAssembly;

// All imports stay literal so a route can warm exactly one factory. Share code
// promises only. Mutable assemblies and texture lifetimes belong to each mount.
const factories: Record<PureCodeShipId, () => Promise<Factory>> = {
  type055: () => import('./v2.4.2/runtime/type055.mjs').then((m) => m.createPureType055Ship),
  'adora-magic-city': () => import('./v2.4.2/runtime/adora-magic-city.mjs').then((m) => m.createPureAdoraShip),
  'xue-long-2': () => import('./v2.4.2/runtime/xue-long-2.mjs').then((m) => m.createPureXuelong2Ship),
  'lng-changheng': () => import('./v2.4.2/runtime/lng-changheng.mjs').then((m) => m.createPureLngShip),
  'msc-tessa': () => import('./v2.4.2/runtime/msc-tessa.mjs').then((m) => m.createPureMscTessaShip),
  tianjing: () => import('./v2.4.2/runtime/tianjing.mjs').then((m) => m.createPureTianjingShip),
  'hysy981-blender': () => import('./v2.4.2/runtime/hysy981-blender.mjs').then((m) => m.createPureHysy981Ship),
};
const modules = new Map<PureCodeShipId, Promise<Factory>>();

export function preloadPureCodeShipModule(logicalId: SimulationModelId): Promise<Factory> {
  const shipId = resolvePureCodeShipId(logicalId);
  const cached = modules.get(shipId);
  if (cached) return cached;
  const pending = factories[shipId]().catch((error) => {
    modules.delete(shipId);
    throw error;
  });
  modules.set(shipId, pending);
  return pending;
}
