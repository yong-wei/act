import type {
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
} from '@/lib/control-engine/odyssey-types';
import type { SeaSectorId } from '@/features/control-odyssey/domain/public-api';

export type SubmersibleEvolutionStage = 1 | 2 | 3 | 4 | 5;

export interface SubmersibleEvolutionMeta {
  stage: SubmersibleEvolutionStage;
  code: string;
  name: string;
  shortName: string;
  heritage: string;
  summary: string;
  hullSprite: string;
  accentColor: string;
  badgeClass: string;
  minHardwareSum: number;
  maxHardwareSum: number;
}

export const SUBMERSIBLE_EVOLUTIONS: readonly SubmersibleEvolutionMeta[] = [
  {
    stage: 1,
    code: 'EVO-I',
    name: '江科原型 · 素壳测试艇',
    shortName: '素壳测试艇',
    heritage: '江科大仿生蛋形耐压壳 · 裸金属桁架原型',
    summary: '未涂装拉丝铝桁架与钛合金蛋形耐压试验舱，裸露铜质三叶螺旋桨与液压管路。',
    hullSprite: '/assets/control-odyssey/submersible/hull-evo-1.webp',
    accentColor: '#94a3b8',
    badgeClass: 'border-slate-400/50 bg-slate-500/15 text-slate-300',
    minHardwareSum: 3,
    maxHardwareSum: 4,
  },
  {
    stage: 2,
    code: 'EVO-II',
    name: '东海海试 · 工程试验艇',
    shortName: '工程试验艇',
    heritage: '50kN 船载布放回收框架 · 工业防锈灰底涂装',
    summary: '封闭铆接海军灰防锈导流壳，配黄黑海事警示纹、顶部重载吊耳与防护罩推进器。',
    hullSprite: '/assets/control-odyssey/submersible/hull-evo-2.webp',
    accentColor: '#f59e0b',
    badgeClass: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
    minHardwareSum: 5,
    maxHardwareSum: 7,
  },
  {
    stage: 3,
    code: 'EVO-III',
    name: '深海勇士 · 科考作业艇',
    shortName: '科考作业艇',
    heritage: '蛟龙号 / 深海勇士号经典红白科考谱系',
    summary: '经典中国深潜红白流线型鲸背外壳，配导管泵喷、双蓝宝石球窗与折叠机械臂。',
    hullSprite: '/assets/control-odyssey/submersible/hull-evo-3.webp',
    accentColor: '#ef4444',
    badgeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
    minHardwareSum: 8,
    maxHardwareSum: 10,
  },
  {
    stage: 4,
    code: 'EVO-IV',
    name: '奋斗者号 · 全海深主力艇',
    shortName: '奋斗者主力艇',
    heritage: '万米全海深载人潜水器标志性翠绿涂装',
    summary: '标志性翠绿与钛白全海深流线型耐压壳、高耸尾鳍红白科研条纹与三球窗观察舱。',
    hullSprite: '/assets/control-odyssey/submersible/hull-evo-4.webp',
    accentColor: '#10b981',
    badgeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    minHardwareSum: 11,
    maxHardwareSum: 13,
  },
  {
    stage: 5,
    code: 'EVO-V',
    name: '奋斗者·江科荣耀 旗舰艇',
    shortName: '江科荣耀旗舰',
    heritage: '奋斗者号旗舰构型 × 钛银鎏金航电荣耀涂装',
    summary: '翡翠金属漆与拉丝钛银装甲，鎏金航电饰条、顶部光学桅杆与高推力矢量泵喷。',
    hullSprite: '/assets/control-odyssey/submersible/hull-evo-5.webp',
    accentColor: '#fbbf24',
    badgeClass: 'border-yellow-400/60 bg-yellow-500/15 text-yellow-200',
    minHardwareSum: 14,
    maxHardwareSum: 15,
  },
] as const;

export const ODYSSEY_HERO_ART_SRC = '/assets/control-odyssey/sectors/hero-fendouzhe-abyss.webp';
export const ODYSSEY_HERO_LIGHT_ART_SRC = '/assets/control-odyssey/sectors/hero-fendouzhe-light.webp';
export const ODYSSEY_SEACHART_DARK_ART_SRC = '/assets/control-odyssey/sectors/seachart-campaign-dark.webp';
export const ODYSSEY_SEACHART_LIGHT_ART_SRC = '/assets/control-odyssey/sectors/seachart-campaign-light.webp';
export const ODYSSEY_DRYDOCK_TEXTURE_SRC = '/assets/control-odyssey/sectors/rock-drydock.webp';

export const SUBMERSIBLE_MODULE_SPRITES = {
  canardLead: '/assets/control-odyssey/submersible/canard-lead.webp',
  canardLag: '/assets/control-odyssey/submersible/canard-lag.webp',
  canardLeadLag: '/assets/control-odyssey/submersible/canard-lead-lag.webp',
  moduleVfb: '/assets/control-odyssey/submersible/module-vfb.webp',
  modulePumpjet: '/assets/control-odyssey/submersible/module-pumpjet.webp',
  moduleArm: '/assets/control-odyssey/submersible/module-arm.webp',
} as const;

export interface SectorArtBundle {
  sectorId: SeaSectorId;
  background: string;
  rockTexture: string;
  wallProps: readonly string[];
  creatureSprites: readonly string[];
  /** Optional ceiling-specific prop (e.g. icicles in polar ice rift) */
  ceilingProps?: readonly string[];
  /** Optional landmark prop placed near docking gate */
  landmarkProp?: string;
}

export const SECTOR_ART_BUNDLES: Record<SeaSectorId, SectorArtBundle> = {
  'shallow-bay': {
    sectorId: 'shallow-bay',
    background: '/assets/control-odyssey/sectors/bg-shallow-bay.webp',
    rockTexture: '/assets/control-odyssey/sectors/rock-shallow-bay.webp',
    wallProps: [
      '/assets/control-odyssey/props/shallow-staghorn.webp',
      '/assets/control-odyssey/props/shallow-seafan.webp',
      '/assets/control-odyssey/props/shallow-kelp.webp',
    ],
    creatureSprites: ['/assets/control-odyssey/props/shallow-turtle.webp'],
  },
  'thermocline-shelf': {
    sectorId: 'thermocline-shelf',
    background: '/assets/control-odyssey/sectors/bg-thermocline-shelf.webp',
    rockTexture: '/assets/control-odyssey/sectors/rock-thermocline-shelf.webp',
    wallProps: [
      '/assets/control-odyssey/props/thermocline-sponge.webp',
      '/assets/control-odyssey/props/thermocline-crinoid.webp',
      '/assets/control-odyssey/props/thermocline-shipwreck.webp',
    ],
    creatureSprites: ['/assets/control-odyssey/props/thermocline-jellyfish.webp'],
  },
  'abyssal-trench': {
    sectorId: 'abyssal-trench',
    background: '/assets/control-odyssey/sectors/bg-abyssal-trench.webp',
    rockTexture: '/assets/control-odyssey/sectors/rock-abyssal-trench.webp',
    wallProps: [
      '/assets/control-odyssey/props/abyssal-seapen.webp',
      '/assets/control-odyssey/props/abyssal-basaltspire.webp',
    ],
    creatureSprites: [
      '/assets/control-odyssey/props/abyssal-combjelly.webp',
      '/assets/control-odyssey/props/abyssal-anglerfish.webp',
    ],
  },
  'hydrothermal-vent': {
    sectorId: 'hydrothermal-vent',
    background: '/assets/control-odyssey/sectors/bg-hydrothermal-vent.webp',
    rockTexture: '/assets/control-odyssey/sectors/rock-hydrothermal-vent.webp',
    wallProps: [
      '/assets/control-odyssey/props/hydrothermal-smoker.webp',
      '/assets/control-odyssey/props/hydrothermal-tubeworm.webp',
      '/assets/control-odyssey/props/hydrothermal-ventrock.webp',
    ],
    creatureSprites: ['/assets/control-odyssey/props/hydrothermal-shrimp.webp'],
  },
  'polar-ice-rift': {
    sectorId: 'polar-ice-rift',
    background: '/assets/control-odyssey/sectors/bg-polar-ice-rift.webp',
    rockTexture: '/assets/control-odyssey/sectors/rock-polar-ice-rift.webp',
    wallProps: [
      '/assets/control-odyssey/props/polar-crystal.webp',
      '/assets/control-odyssey/props/polar-icicle.webp',
    ],
    ceilingProps: ['/assets/control-odyssey/props/polar-icicle.webp'],
    creatureSprites: ['/assets/control-odyssey/props/polar-seaangel.webp'],
    landmarkProp: '/assets/control-odyssey/props/polar-beacon.webp',
  },
};

const clampHw = (value: unknown): number => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 1;
  return Math.min(5, Math.max(1, n));
};

export function resolveNormalizedHardwareLevels(
  hardwareLevels?: Partial<ControlHardwareLevels>,
  controllerLevels?: Partial<Record<ControllerId, number>>,
): ControlHardwareLevels {
  return {
    actuator: clampHw(
      hardwareLevels?.actuator ?? (controllerLevels?.P ? Math.min(5, Math.ceil(controllerLevels.P / 2)) : 1),
    ),
    sensor: clampHw(
      hardwareLevels?.sensor ?? (controllerLevels?.VFB ? Math.min(5, Math.ceil(controllerLevels.VFB / 2)) : 1),
    ),
    avionics: clampHw(
      hardwareLevels?.avionics ?? (controllerLevels?.PID ? Math.min(5, Math.ceil(controllerLevels.PID / 2)) : 1),
    ),
  };
}

export function resolveSubmersibleEvolution(
  hardwareLevels?: Partial<ControlHardwareLevels>,
  controllerLevels?: Partial<Record<ControllerId, number>>,
): SubmersibleEvolutionMeta {
  const hw = resolveNormalizedHardwareLevels(hardwareLevels, controllerLevels);
  const sum = hw.actuator + hw.sensor + hw.avionics;
  if (sum <= 4) return SUBMERSIBLE_EVOLUTIONS[0];
  if (sum <= 7) return SUBMERSIBLE_EVOLUTIONS[1];
  if (sum <= 10) return SUBMERSIBLE_EVOLUTIONS[2];
  if (sum <= 13) return SUBMERSIBLE_EVOLUTIONS[3];
  return SUBMERSIBLE_EVOLUTIONS[4];
}

export function getCompensatorCanardSprite(kind: CompensatorKind): string | null {
  if (kind === 'lead') return SUBMERSIBLE_MODULE_SPRITES.canardLead;
  if (kind === 'lag') return SUBMERSIBLE_MODULE_SPRITES.canardLag;
  if (kind === 'lead_lag') return SUBMERSIBLE_MODULE_SPRITES.canardLeadLag;
  return null;
}

export function getEvolutionStageMeta(stage: SubmersibleEvolutionStage): SubmersibleEvolutionMeta {
  return SUBMERSIBLE_EVOLUTIONS[stage - 1] ?? SUBMERSIBLE_EVOLUTIONS[0];
}
