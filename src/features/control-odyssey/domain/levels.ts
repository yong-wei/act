import type { TransferFunctionModel } from '@/lib/simulation';
import type {
  DisturbanceConfig,
  EnvelopeConfig,
  HardwareDimension,
  LevelTier,
  OdysseyStructureId,
  ReferenceSignalConfig,
  SignalEvent,
} from '@/lib/control-engine/odyssey-types';

export type SeaSectorId =
  | 'shallow-bay'
  | 'thermocline-shelf'
  | 'abyssal-trench'
  | 'hydrothermal-vent'
  | 'polar-ice-rift';

export interface SeaSectorMeta {
  id: SeaSectorId;
  name: string;
  subtitle: string;
  depthRangeM: readonly [number, number];
  levelIds: readonly string[];
  palette: {
    deep: string;
    mid: string;
    shallow: string;
    accent: string;
    glow: string;
  };
}

export interface TierRestriction {
  code: string;
  label: string;
  description: string;
  maxHardwareLevels?: Partial<Record<HardwareDimension, number>>;
  bannedStructures?: readonly OdysseyStructureId[];
  maxAvionicsSlots?: number;
}

export interface ModelConfigTF {
  form: 'tf';
  numerator: number[];
  denominator: number[];
  delay?: number;
}

export interface ModelConfigZPK {
  form: 'zpk';
  zeros: number[];
  poles: number[];
  gain: number;
  delay?: number;
}

export interface LevelTierConfig {
  tier: LevelTier;
  distance: number;
  reference: ReferenceSignalConfig;
  disturbance: DisturbanceConfig;
  envelope: EnvelopeConfig;
  restriction?: TierRestriction;
}

export interface RuntimeLevelTierConfig extends LevelTierConfig {
  seedVersion: 1 | 2;
}

export interface ControlOdysseyLevel {
  id: string;
  sectorId: SeaSectorId;
  name: string;
  description: string;
  plantLabel: string;
  difficulty: number;
  unlocked: boolean;
  highScore?: number;
  model: ModelConfigTF | ModelConfigZPK;
  disturbanceTau?: number;
  tiers: LevelTierConfig[];
  /** Canonical knowledge anchors consumed by the teaching projection restage (#2042). */
  relatedCanonicalIds?: string[];
}

export const SEA_SECTORS: readonly SeaSectorMeta[] = [
  {
    id: 'shallow-bay',
    name: '浅海校准湾',
    subtitle: '第一海域 · 经典积分与一阶惯性基准测试区',
    depthRangeM: [50, 300],
    levelIds: ['level-1', 'level-2', 'level-3'],
    palette: {
      deep: '#071b2e',
      mid: '#0c3554',
      shallow: '#14587d',
      accent: '#38bdf8',
      glow: '#7dd3fc',
    },
  },
  {
    id: 'thermocline-shelf',
    name: '大陆架温跃层',
    subtitle: '第二海域 · 大惯性与纯时延耦合温跃水域',
    depthRangeM: [300, 1200],
    levelIds: ['level-4', 'level-5', 'level-6'],
    palette: {
      deep: '#072227',
      mid: '#0d4447',
      shallow: '#166564',
      accent: '#2dd4bf',
      glow: '#fbbf24',
    },
  },
  {
    id: 'abyssal-trench',
    name: '深渊暗流峡谷',
    subtitle: '第三海域 · 双重积分与强欠阻尼振荡裂谷',
    depthRangeM: [1200, 3800],
    levelIds: ['level-7', 'level-8', 'level-9'],
    palette: {
      deep: '#090e26',
      mid: '#151c48',
      shallow: '#232e6e',
      accent: '#818cf8',
      glow: '#60a5fa',
    },
  },
  {
    id: 'hydrothermal-vent',
    name: '热液火山喷口带',
    subtitle: '第四海域 · 右半平面零点反向初动喷流区',
    depthRangeM: [3800, 6200],
    levelIds: ['level-10', 'level-11'],
    palette: {
      deep: '#190b0f',
      mid: '#2e141a',
      shallow: '#4b1f25',
      accent: '#fb923c',
      glow: '#f97316',
    },
  },
  {
    id: 'polar-ice-rift',
    name: '极地冰盖裂隙',
    subtitle: '第五海域 · 开环不稳定与高阶混合极限深渊',
    depthRangeM: [6200, 10800],
    levelIds: ['level-12', 'level-13', 'level-14', 'level-15'],
    palette: {
      deep: '#05141f',
      mid: '#0c293d',
      shallow: '#16455e',
      accent: '#22d3ee',
      glow: '#f43f5e',
    },
  },
] as const;

const SECTOR_MAP = new Map<SeaSectorId, SeaSectorMeta>(
  SEA_SECTORS.map((sector) => [sector.id, sector]),
);

const DEFAULT_DISTANCE = 3000;
const DEFAULT_ENVELOPE: EnvelopeConfig = { margin: 60 };
const DEFAULT_SAFE_DISTANCE = 500;
const DEFAULT_STEADY_DISTANCE = 500;
const MIN_V2_STEP_AMPLITUDE = 25;

const convolvePolynomials = (a: number[], b: number[]) => {
  const result = Array(a.length + b.length - 1).fill(0);
  a.forEach((av, i) => {
    b.forEach((bv, j) => {
      result[i + j] += av * bv;
    });
  });
  return result;
};

const scalePolynomial = (poly: number[], gain: number) => poly.map((value) => value * gain);

const polynomialFromRoots = (roots: number[]) =>
  roots.reduce((poly, root) => convolvePolynomials(poly, [-root, 1]), [1]);

export const getTransferFunctionModel = (
  model: ModelConfigTF | ModelConfigZPK,
): TransferFunctionModel => {
  if (model.form === 'tf') {
    return {
      type: 'transfer_function',
      numerator: model.numerator,
      denominator: model.denominator,
      delay: model.delay,
    };
  }
  const numerator = scalePolynomial(polynomialFromRoots(model.zeros), model.gain);
  const denominator = polynomialFromRoots(model.poles);
  return {
    type: 'transfer_function',
    numerator,
    denominator,
    delay: model.delay,
  };
};

const pickStepAmplitude = (
  minAmplitude: number,
  maxAmplitude: number,
  minAbsAmplitude: number,
  random: () => number,
) => {
  if (minAbsAmplitude <= 0) {
    return Math.round(minAmplitude + random() * (maxAmplitude - minAmplitude));
  }
  const negLow = Math.min(minAmplitude, -minAbsAmplitude);
  const negHigh = -minAbsAmplitude;
  const posLow = minAbsAmplitude;
  const posHigh = Math.max(maxAmplitude, minAbsAmplitude);
  const hasNeg = minAmplitude <= -minAbsAmplitude;
  const hasPos = maxAmplitude >= minAbsAmplitude;
  if (hasNeg && hasPos) {
    if (random() < 0.5) {
      return Math.round(negLow + random() * (negHigh - negLow));
    }
    return Math.round(posLow + random() * (posHigh - posLow));
  }
  const raw = Math.round(minAmplitude + random() * (maxAmplitude - minAmplitude));
  if (Math.abs(raw) < minAbsAmplitude) {
    return raw >= 0 ? minAbsAmplitude : -minAbsAmplitude;
  }
  return raw;
};

const pickBoundedStepAmplitude = (
  minAmplitude: number,
  maxAmplitude: number,
  minAbsAmplitude: number,
  cumulativeY: number,
  safeMinY: number,
  safeMaxY: number,
  random: () => number,
): number => {
  const boundMin = Math.max(minAmplitude, Math.ceil(safeMinY - cumulativeY));
  const boundMax = Math.min(maxAmplitude, Math.floor(safeMaxY - cumulativeY));

  const negLow = boundMin;
  const negHigh = Math.min(boundMax, -minAbsAmplitude);
  const posLow = Math.max(boundMin, minAbsAmplitude);
  const posHigh = boundMax;

  const hasNeg = negLow <= negHigh;
  const hasPos = posLow <= posHigh;

  if (hasNeg && hasPos) {
    if (random() < 0.5) {
      return Math.round(negLow + random() * (negHigh - negLow));
    }
    return Math.round(posLow + random() * (posHigh - posLow));
  }
  if (hasNeg) {
    return Math.round(negLow + random() * (negHigh - negLow));
  }
  if (hasPos) {
    return Math.round(posLow + random() * (posHigh - posLow));
  }
  // Fallback: step toward the center of the safe band
  const targetCenter = Math.round((safeMinY + safeMaxY) / 2);
  const delta = targetCenter - cumulativeY;
  if (Math.abs(delta) >= minAbsAmplitude) {
    return Math.max(boundMin, Math.min(boundMax, delta));
  }
  return delta >= 0 ? Math.min(boundMax, minAbsAmplitude) : Math.max(boundMin, -minAbsAmplitude);
};

const createStepSequence = (
  count: number,
  minAt: number,
  maxAt: number,
  minAmplitude: number,
  maxAmplitude: number,
  minGap: number,
  random: () => number = Math.random,
  minAbsAmplitude = 0,
  safeBounds?: { base: number; minY: number; maxY: number },
) => {
  if (safeBounds) {
    // Generate timestamps first and sort chronologically so prefix sums stay strictly within [minY, maxY]
    const timestamps: number[] = [];
    let attempts = 0;
    while (timestamps.length < count && attempts < 200) {
      attempts += 1;
      const at = Math.round(minAt + random() * (maxAt - minAt));
      if (timestamps.some((existing) => Math.abs(existing - at) < minGap)) {
        continue;
      }
      timestamps.push(at);
    }
    if (timestamps.length < count) {
      const step = Math.max(minGap, Math.floor((maxAt - minAt) / count));
      for (let i = timestamps.length; i < count; i += 1) {
        timestamps.push(Math.round(minAt + i * step));
      }
    }
    timestamps.sort((a, b) => a - b);

    let cumulativeY = safeBounds.base;
    return timestamps.map((at) => {
      const amplitude = pickBoundedStepAmplitude(
        minAmplitude,
        maxAmplitude,
        minAbsAmplitude,
        cumulativeY,
        safeBounds.minY,
        safeBounds.maxY,
        random,
      );
      cumulativeY += amplitude;
      return { at, amplitude };
    });
  }

  const events: SignalEvent[] = [];
  let attempts = 0;
  while (events.length < count && attempts < 200) {
    attempts += 1;
    const at = Math.round(minAt + random() * (maxAt - minAt));
    const amplitude = pickStepAmplitude(minAmplitude, maxAmplitude, minAbsAmplitude, random);
    if (events.some((event) => Math.abs(event.at - at) < minGap)) {
      continue;
    }
    events.push({ at, amplitude });
  }

  if (events.length < count) {
    const step = Math.max(minGap, Math.floor((maxAt - minAt) / count));
    for (let i = events.length; i < count; i += 1) {
      const at = Math.round(minAt + i * step);
      const amplitude = pickStepAmplitude(minAmplitude, maxAmplitude, minAbsAmplitude, random);
      events.push({ at, amplitude });
    }
  }

  return events.sort((a, b) => a.at - b.at);
};

const hashSeed = (source: string) => {
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const createSeededRandom = (seed: number) => {
  let state = seed || 1;
  return () => {
    state = Math.imul(1664525, state) + 1013904223;
    return (state >>> 0) / 4294967296;
  };
};

const getSectorTierRestrictions = (
  sectorId: SeaSectorId,
): { silver?: TierRestriction; gold?: TierRestriction } => {
  switch (sectorId) {
    case 'shallow-bay':
      return {};
    case 'thermocline-shelf':
      return {
        silver: {
          code: 'shallow-sonar-clutter',
          label: '浅层声呐杂波',
          description: '温跃层折射回波干扰，姿态传感器性能上限锁定 Lv3。',
          maxHardwareLevels: { sensor: 3 },
        },
        gold: {
          code: 'thruster-eco-limit',
          label: '推力节能限流',
          description: '深海节能巡航限制，推进执行器上限锁定 Lv2。',
          maxHardwareLevels: { actuator: 2 },
        },
      };
    case 'abyssal-trench':
      return {
        silver: {
          code: 'multipath-hydro-interference',
          label: '多径水声干扰',
          description: '海沟岩壁多次反射干扰，姿态传感器上限锁定 Lv2。',
          maxHardwareLevels: { sensor: 2 },
        },
        gold: {
          code: 'silent-navigation',
          label: '静默导航',
          description: '深渊声学静默工况禁用前馈通道（FF），请采用反馈、校正或预估回路。',
          bannedStructures: ['FF'],
        },
      };
    case 'hydrothermal-vent':
      return {
        silver: {
          code: 'hydrothermal-pulse',
          label: '热液脉动干扰',
          description: '热液羽流导致深度观测脉动，姿态传感器上限锁定 Lv2。',
          maxHardwareLevels: { sensor: 2 },
        },
        gold: {
          code: 'single-avionics-slot',
          label: '单辅助槽限载',
          description: '高温高压舱体限载，复合辅助模块同时最多启用 1 个槽位。',
          maxAvionicsSlots: 1,
        },
      };
    case 'polar-ice-rift':
      return {
        silver: {
          code: 'polar-magnetic-storm',
          label: '极地磁暴',
          description: '极地磁暴削弱姿态观测精度，姿态传感器上限锁定 Lv2。',
          maxHardwareLevels: { sensor: 2 },
        },
        gold: {
          code: 'abyss-extreme-regime',
          label: '深渊极限工况',
          description: '高压极寒叠加电磁屏蔽：执行器上限 Lv3、传感器上限 Lv2 且禁用前馈（FF）。',
          maxHardwareLevels: { actuator: 3, sensor: 2 },
          bannedStructures: ['FF'],
        },
      };
  }
};

const buildTierConfigs = (sectorId: SeaSectorId): LevelTierConfig[] => {
  const restrictions = getSectorTierRestrictions(sectorId);

  const bronzeReference: ReferenceSignalConfig = {
    type: 'step',
    startSafeDistance: DEFAULT_SAFE_DISTANCE,
    events: [{ at: 700, amplitude: 60 }],
  };

  const silverReference: ReferenceSignalConfig = {
    type: 'sequence',
    startSafeDistance: DEFAULT_SAFE_DISTANCE,
    events: [],
    random: {
      count: 4,
      minAt: 600,
      maxAt: DEFAULT_DISTANCE - DEFAULT_STEADY_DISTANCE,
      minGap: 250,
      minAmplitude: -90,
      maxAmplitude: 90,
    },
  };

  const goldReference: ReferenceSignalConfig = {
    type: 'sequence',
    startSafeDistance: DEFAULT_SAFE_DISTANCE,
    events: [],
    random: {
      count: 4,
      minAt: 600,
      maxAt: DEFAULT_DISTANCE - DEFAULT_STEADY_DISTANCE,
      minGap: 250,
      minAmplitude: -90,
      maxAmplitude: 90,
    },
  };

  const goldDisturbance: DisturbanceConfig = {
    type: 'output-step',
    visual: { style: 'dark-current', intensity: 'mid' },
    events: [
      { at: 900, amplitude: 24, duration: 140 },
      { at: 1700, amplitude: -30, duration: 160 },
      { at: 2400, amplitude: 20, duration: 120 },
    ],
  };

  return [
    {
      tier: 'bronze',
      distance: DEFAULT_DISTANCE,
      reference: bronzeReference,
      disturbance: { type: 'none', events: [] },
      envelope: { ...DEFAULT_ENVELOPE, margin: 70 },
    },
    {
      tier: 'silver',
      distance: DEFAULT_DISTANCE,
      reference: silverReference,
      disturbance: { type: 'none', events: [] },
      envelope: { ...DEFAULT_ENVELOPE, margin: 60 },
      ...(restrictions.silver ? { restriction: restrictions.silver } : {}),
    },
    {
      tier: 'gold',
      distance: DEFAULT_DISTANCE,
      reference: goldReference,
      disturbance: goldDisturbance,
      envelope: { ...DEFAULT_ENVELOPE, margin: 55 },
      ...(restrictions.gold ? { restriction: restrictions.gold } : {}),
    },
  ];
};

const tf = (numerator: number[], denominator: number[], delay?: number): ModelConfigTF => ({
  form: 'tf',
  numerator,
  denominator,
  delay,
});

const integratorModel = (gain: number, delay?: number) =>
  tf([gain], [0, 1], delay);

const inertialModel = (gain: number, timeConstant: number, delay?: number) =>
  tf([gain], [1, timeConstant], delay);

const integratorInertiaModel = (gain: number, timeConstant: number, delay?: number) =>
  tf([gain], convolvePolynomials([0, 1], [1, timeConstant]), delay);

const doubleIntegratorModel = (gain: number, delay?: number) =>
  tf([gain], [0, 0, 1], delay);

const secondOrderModel = (gain: number, zeta: number, omega: number, delay?: number) =>
  tf([gain * omega * omega], [omega * omega, 2 * zeta * omega, 1], delay);

const nonMinimumPhaseModel = (gain: number, zeroTime: number, timeConstant: number, delay?: number) =>
  tf(
    scalePolynomial([1, -zeroTime], gain),
    convolvePolynomials([1, timeConstant], [1, timeConstant * 0.35]),
    delay,
  );

const nonMinimumPhaseIntegratorModel = (
  gain: number,
  zeroTime: number,
  timeConstant: number,
  delay?: number,
) =>
  tf(
    scalePolynomial([1, -zeroTime], gain),
    convolvePolynomials([0, 1], [1, timeConstant]),
    delay,
  );

const unstablePoleModel = (gain: number, timeConstant: number, delay?: number) =>
  tf([gain], [-1, timeConstant], delay);

const nonMinimumPhaseUnstableModel = (
  gain: number,
  zeroTime: number,
  timeConstant: number,
  inertia: number,
  delay?: number,
) =>
  tf(
    scalePolynomial([1, -zeroTime], gain),
    convolvePolynomials([-1, timeConstant], [1, inertia]),
    delay,
  );

const highOrderInertiaModel = (gain: number, t1: number, t2: number, t3: number, delay?: number) => {
  const denominator = convolvePolynomials(
    convolvePolynomials([1, t1], [1, t2]),
    [1, t3],
  );
  return tf([gain], denominator, delay);
};

export const CONTROL_ODYSSEY_LEVELS: ControlOdysseyLevel[] = [
  {
    id: 'level-1',
    sectorId: 'shallow-bay',
    name: 'Level 01: 积分环节',
    description: '积分对象，理解累积响应与稳态误差。',
    plantLabel: '积分环节',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-8d214840417a4c3b5780c715',
    ],
    difficulty: 1,
    unlocked: true,
    highScore: 0,
    model: integratorModel(120),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('shallow-bay'),
  },
  {
    id: 'level-2',
    sectorId: 'shallow-bay',
    name: 'Level 02: 一阶惯性',
    description: '一阶惯性对象，响应滞后。',
    plantLabel: '一阶惯性',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-8d825b96ea1a50aab0eb7e6c',
    ],
    difficulty: 2,
    unlocked: false,
    model: inertialModel(120, 0.6),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('shallow-bay'),
  },
  {
    id: 'level-3',
    sectorId: 'shallow-bay',
    name: 'Level 03: 积分 + 小惯性',
    description: '积分与惯性耦合，容易超调。',
    plantLabel: '积分 + 小惯性',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-3311578f3f7796d3b9ff0830',
    ],
    difficulty: 3,
    unlocked: false,
    model: integratorInertiaModel(120, 0.6),
    disturbanceTau: 0.8,
    tiers: buildTierConfigs('shallow-bay'),
  },
  {
    id: 'level-4',
    sectorId: 'thermocline-shelf',
    name: 'Level 04: 积分 + 大惯性',
    description: '大惯性对象，需要提前预判。',
    plantLabel: '积分 + 大惯性',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-5feb0e2f507966e1ca9ac627',
    ],
    difficulty: 4,
    unlocked: false,
    model: integratorInertiaModel(120, 1.8),
    disturbanceTau: 1.2,
    tiers: buildTierConfigs('thermocline-shelf'),
  },
  {
    id: 'level-5',
    sectorId: 'thermocline-shelf',
    name: 'Level 05: 积分 + 纯延时',
    description: '控制延时带来的相位滞后。',
    plantLabel: '积分 + 延时',
    relatedCanonicalIds: [
      'ctkg:v3e-object-b0cbf122498bca9269e55406',
    ],
    difficulty: 5,
    unlocked: false,
    model: integratorModel(120, 0.5),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('thermocline-shelf'),
  },
  {
    id: 'level-6',
    sectorId: 'thermocline-shelf',
    name: 'Level 06: 惯性 + 延时',
    description: '惯性与延时叠加，响应更慢。',
    plantLabel: '惯性 + 延时',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-3311578f3f7796d3b9ff0830',
      'ctkg:v3e-object-b0cbf122498bca9269e55406',
    ],
    difficulty: 6,
    unlocked: false,
    model: integratorInertiaModel(120, 1.2, 0.6),
    disturbanceTau: 1.0,
    tiers: buildTierConfigs('thermocline-shelf'),
  },
  {
    id: 'level-7',
    sectorId: 'abyssal-trench',
    name: 'Level 07: 双重积分',
    description: '加速度控制，必须引入阻尼。',
    plantLabel: '双重积分',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-772065f42947b660c72584f3',
    ],
    difficulty: 7,
    unlocked: false,
    model: doubleIntegratorModel(80),
    disturbanceTau: 0.8,
    tiers: buildTierConfigs('abyssal-trench'),
  },
  {
    id: 'level-8',
    sectorId: 'abyssal-trench',
    name: 'Level 08: 欠阻尼二阶',
    description: '低阻尼振荡特性。',
    plantLabel: '欠阻尼二阶',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-ad988c74286cfcad2c3fdf98',
    ],
    difficulty: 8,
    unlocked: false,
    model: secondOrderModel(100, 0.35, 2.2),
    disturbanceTau: 0.7,
    tiers: buildTierConfigs('abyssal-trench'),
  },
  {
    id: 'level-9',
    sectorId: 'abyssal-trench',
    name: 'Level 09: 欠阻尼 + 延时',
    description: '振荡系统叠加延时。',
    plantLabel: '欠阻尼 + 延时',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-ad988c74286cfcad2c3fdf98',
      'ctkg:v3e-object-b0cbf122498bca9269e55406',
    ],
    difficulty: 9,
    unlocked: false,
    model: secondOrderModel(100, 0.25, 2.0, 0.4),
    disturbanceTau: 0.7,
    tiers: buildTierConfigs('abyssal-trench'),
  },
  {
    id: 'level-10',
    sectorId: 'hydrothermal-vent',
    name: 'Level 10: 非最小相位零点',
    description: '反向响应的非最小相位对象。',
    plantLabel: '非最小相位零点',
    relatedCanonicalIds: [
      'ctkg:v3e-object-5a7582dcb72b1d33d09ca641',
    ],
    difficulty: 10,
    unlocked: false,
    model: nonMinimumPhaseModel(100, 0.8, 1.2),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('hydrothermal-vent'),
  },
  {
    id: 'level-11',
    sectorId: 'hydrothermal-vent',
    name: 'Level 11: 非最小相位 + 积分',
    description: '反向响应伴随累积环节。',
    plantLabel: '非最小相位 + 积分',
    relatedCanonicalIds: [
      'ctkg:v3e-object-5a7582dcb72b1d33d09ca641',
      'ctkg:v3e-canonical-8d214840417a4c3b5780c715',
    ],
    difficulty: 11,
    unlocked: false,
    model: nonMinimumPhaseIntegratorModel(80, 0.9, 1.0),
    disturbanceTau: 0.8,
    tiers: buildTierConfigs('hydrothermal-vent'),
  },
  {
    id: 'level-12',
    sectorId: 'polar-ice-rift',
    name: 'Level 12: 开环不稳定',
    description: '右半平面极点导致发散。',
    plantLabel: '开环不稳定',
    relatedCanonicalIds: [
      'ctkg:v3e-object-d09d1eba56a786a96d39d085',
    ],
    difficulty: 12,
    unlocked: false,
    model: unstablePoleModel(60, 1.8),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('polar-ice-rift'),
  },
  {
    id: 'level-13',
    sectorId: 'polar-ice-rift',
    name: 'Level 13: 不稳定 + 延时',
    description: '不稳定对象叠加延时。',
    plantLabel: '不稳定 + 延时',
    relatedCanonicalIds: [
      'ctkg:v3e-object-d09d1eba56a786a96d39d085',
      'ctkg:v3e-object-b0cbf122498bca9269e55406',
    ],
    difficulty: 13,
    unlocked: false,
    model: unstablePoleModel(60, 1.8, 0.3),
    disturbanceTau: 0.6,
    tiers: buildTierConfigs('polar-ice-rift'),
  },
  {
    id: 'level-14',
    sectorId: 'polar-ice-rift',
    name: 'Level 14: 三阶惯性链',
    description: '多极点慢动态。',
    plantLabel: '三阶惯性链',
    relatedCanonicalIds: [
      'ctkg:m3-v2h:source-object:552dae0908d9e549e2e5603d',
    ],
    difficulty: 14,
    unlocked: false,
    model: highOrderInertiaModel(100, 0.4, 0.9, 1.6),
    disturbanceTau: 1.0,
    tiers: buildTierConfigs('polar-ice-rift'),
  },
  {
    id: 'level-15',
    sectorId: 'polar-ice-rift',
    name: 'Level 15: 终极混合',
    description: '非最小相位 + 不稳定 + 延时。',
    plantLabel: '终极混合',
    relatedCanonicalIds: [
      'ctkg:v3e-canonical-772065f42947b660c72584f3',
      'ctkg:v3e-object-d09d1eba56a786a96d39d085',
    ],
    difficulty: 15,
    unlocked: false,
    model: nonMinimumPhaseUnstableModel(60, 0.6, 1.5, 0.8, 0.3),
    disturbanceTau: 0.9,
    tiers: buildTierConfigs('polar-ice-rift'),
  },
];

const LEVEL_MAP = new Map(CONTROL_ODYSSEY_LEVELS.map((level) => [level.id, level]));

export const getLevelConfigById = (levelId: string) =>
  LEVEL_MAP.get(levelId) ?? CONTROL_ODYSSEY_LEVELS[0];

export const getSectorForLevel = (levelId: string): SeaSectorMeta => {
  const level = getLevelConfigById(levelId);
  return SECTOR_MAP.get(level.sectorId) ?? SEA_SECTORS[0];
};

export const getTierConfig = (levelId: string, tier: LevelTier) => {
  const level = getLevelConfigById(levelId);
  return level.tiers.find((item) => item.tier === tier) ?? level.tiers[0];
};

export const buildRuntimeTierConfig = (
  tierConfig: LevelTierConfig,
  levelId: string = 'level-1',
  seedVersion: 1 | 2 = 2,
): RuntimeLevelTierConfig => {
  const reference = tierConfig.reference;
  if (reference.type !== 'sequence' || !reference.random) {
    return { ...tierConfig, seedVersion };
  }

  const { count, minAt, maxAt, minAmplitude, maxAmplitude, minGap = 200 } = reference.random;
  const seed = reference.seed ?? (
    seedVersion === 1
      ? hashSeed(`${tierConfig.tier}:${count}:${minAt}:${maxAt}:${minAmplitude}:${maxAmplitude}:${minGap}`)
      : hashSeed(`${levelId}:${tierConfig.tier}:v2:${count}:${minAt}:${maxAt}:${minAmplitude}:${maxAmplitude}:${minGap}`)
  );

  // seedVersion=1 is frozen for historical v1 replay compatibility.
  // seedVersion=2 is introduced and frozen in v1.2.5 (first production release of Control Odyssey v2,
  // with zero pre-existing v2 production runs) using bounded safe step amplitudes inside [95, 305].
  const safeBounds = seedVersion === 2
    ? {
        base: reference.base ?? 200,
        minY: Math.max(95, Math.ceil(tierConfig.envelope.margin + 35)),
        maxY: Math.min(305, Math.floor(400 - tierConfig.envelope.margin - 35)),
      }
    : undefined;

  return {
    ...tierConfig,
    seedVersion,
    reference: {
      ...reference,
      seed,
      events: createStepSequence(
        count,
        minAt,
        maxAt,
        minAmplitude,
        maxAmplitude,
        minGap,
        createSeededRandom(seed),
        seedVersion === 2 ? MIN_V2_STEP_AMPLITUDE : 0,
        safeBounds,
      ),
    },
  };
};
