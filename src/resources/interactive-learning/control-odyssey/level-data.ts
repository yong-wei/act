import {
  CONTROL_SHOP_CONFIG as DOMAIN_SHOP_CONFIG,
  type ShopConfig as DomainShopConfig,
  type ShopItem as DomainShopItem,
} from '@/features/control-odyssey/domain/public-api';
import type { ControllerId } from '@/lib/control-engine/odyssey-types';

export {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROLLER_UPGRADE_RULES,
  CONTROL_BASE_CONTROLLERS,
  CONTROL_MODULES,
  CONTROL_ODYSSEY_LEVELS,
  DEFAULT_HARDWARE_LEVELS,
  HARDWARE_DIMENSIONS,
  HARDWARE_MAX_LEVEL,
  HARDWARE_UPGRADE_PRICES,
  HARDWARE_UPGRADE_RULES,
  LEGACY_CONTROLLER_UPGRADE_RULES,
  SEA_SECTORS,
  buildRuntimeTierConfig,
  calculateOdysseyScore,
  computeLegacyRefundBreakdown,
  getEffectiveTuningBounds,
  getHardwareSpecs,
  getHardwareUpgradePrice,
  getLegacyParameterCap,
  getLevelConfigById,
  getSectorForLevel,
  getTierConfig,
  getTransferFunctionModel,
  normalizeHardwareLevels,
  resolveLevelUnlock,
  resolveTierUnlock,
  type ControlOdysseyLevel,
  type ControllerUpgradeRule,
  type HardwareSpecs,
  type HardwareUpgradeRule,
  type LegacyRefundBreakdown,
  type LevelTierConfig,
  type ModelConfigTF,
  type ModelConfigZPK,
  type RuntimeLevelTierConfig,
  type SeaSectorId,
  type SeaSectorMeta,
  type TierRestriction,
  type TuningBounds,
} from '@/features/control-odyssey/domain/public-api';

export interface ShopItem extends Omit<DomainShopItem, 'unlocks' | 'requires'> {
  unlocks: {
    controller: ControllerId;
    structure: ControllerId;
  };
  requires?: ControllerId[];
}

export interface ShopConfig extends Omit<DomainShopConfig, 'items'> {
  items: ShopItem[];
}

const LEGACY_CONTROLLER_SET = new Set<string>(['P', 'PI', 'PD', 'PID', 'VFB', 'FF', 'SMITH']);

export const CONTROL_SHOP_CONFIG: ShopConfig = {
  currency: 'credits',
  items: DOMAIN_SHOP_CONFIG.items
    .filter(
      (item): item is DomainShopItem & { unlocks: { controller: ControllerId; structure: ControllerId } } =>
        Boolean(item.unlocks.controller && LEGACY_CONTROLLER_SET.has(item.unlocks.controller)),
    )
    .map((item): ShopItem => ({
      id: item.id,
      label: item.label,
      price: item.price,
      category: item.category,
      description: item.description,
      unlocks: {
        controller: item.unlocks.controller,
        structure: item.unlocks.controller,
      },
      ...(item.requires
        ? { requires: item.requires.filter((req): req is ControllerId => LEGACY_CONTROLLER_SET.has(req)) }
        : {}),
    })),
};

export type {
  BaseControllerId,
  ControlHardwareLevels,
  ControllerId,
  DisturbanceConfig,
  DisturbanceEvent,
  DisturbanceType,
  EnvelopeConfig,
  HardwareDimension,
  LevelTier,
  ModuleControllerId,
  OdysseyStructureId,
  ReferenceSequenceRandomConfig,
  ReferenceSignalConfig,
  SignalEvent,
  SignalType,
} from '@/lib/control-engine/odyssey-types';
