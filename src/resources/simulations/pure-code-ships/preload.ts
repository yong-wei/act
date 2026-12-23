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

export async function preloadPureCodeShipModule(logicalId: SimulationModelId): Promise<unknown> {
  const shipId = resolvePureCodeShipId(logicalId);
  switch (shipId) {
    case 'type055':
      return import('./v2.3.0/runtime/type055.mjs');
    case 'adora-magic-city':
      return import('./v2.3.0/runtime/adora-magic-city.mjs');
    case 'xue-long-2':
      return import('./v2.3.0/runtime/xue-long-2.mjs');
    case 'lng-changheng':
      return import('./v2.3.0/runtime/lng-changheng.mjs');
    case 'msc-tessa':
      return import('./v2.3.0/runtime/msc-tessa.mjs');
    case 'tianjing':
      return import('./v2.3.0/runtime/tianjing.mjs');
    case 'hysy981-blender':
      return import('./v2.3.0/runtime/hysy981-blender.mjs');
  }
}
