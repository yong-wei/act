import type { DestroyerSeriesId } from './destroyer-experiment';
import type { StepObservationSpec, VesselExperiment, VesselSeries, VesselStep } from './vessel-experiment';

export const ACTUAL_DATASET_DRAW_ORDER = 10;
export const PREDICTION_TARGET_DRAW_ORDER = -100;

export interface GroupedSeriesBucket<T extends Pick<VesselSeries, 'id' | 'label' | 'unit'>> {
  unitKey: string;
  unitLabel: string;
  groupTitle: string;
  series: T[];
}

const KNOWN_UNITS = [
  'MN·m',
  'N·m',
  'r/min',
  '°/s',
  'deg/s',
  'm/s',
  'rpm',
  'kN',
  'MW',
  'kW',
  'kg',
  'm³',
  'deg',
  '°',
  'm',
  '%',
] as const;

const LEGACY_SERIES_UNITS: Record<string, string> = {
  position: 'm',
  headingError: '°',
  speed: 'm/s',
  drift: 'm',
  dredging: '%',
  locating: '%',
};

const UNIT_TITLES: Record<string, string> = {
  '°': '角度 (°)',
  '°/s': '角速度 (°/s)',
  'm/s': '速度 (m/s)',
  m: '位移 / 距离 (m)',
  'r/min': '转速 (r/min)',
  'N·m': '力矩 (N·m)',
  'MN·m': '力矩 (MN·m)',
  kN: '力 / 张力 (kN)',
  MW: '功率 (MW)',
  kW: '功率 (kW)',
  kg: '质量 (kg)',
  'm³': '方量 (m³)',
  '%': '比例 (%)',
  无量纲: '无量纲信号',
};

const NON_VERTICAL_CURVE_UNITS = new Set([
  '',
  's',
  '%',
  'Hz',
  'x',
  '倍',
  '无量纲',
  'MJ',
  'm/s²',
  'm/s³',
  'MN·m·s/rad',
]);

export function normalizeUnitKey(unit?: string | null): string {
  const raw = (unit ?? '').trim();
  if (!raw) return '';
  const compact = raw.replace(/\s+/g, '');
  if (compact === 'deg' || compact === '度') return '°';
  if (compact === 'deg/s') return '°/s';
  if (compact === 'rpm' || compact === 'r/min') return 'r/min';
  if (compact === 'm3' || compact === 'm³') return 'm³';
  if (compact === 'N*m' || compact === 'Nm' || compact === 'N·m') return 'N·m';
  if (compact === 'MN*m' || compact === 'MNm' || compact === 'MN·m') return 'MN·m';
  return raw;
}

export function extractSeriesUnit(series: Pick<VesselSeries, 'id' | 'label' | 'unit'>): string {
  const explicit = normalizeUnitKey(series.unit);
  if (explicit) return explicit;

  const label = series.label.trim();
  const slashSepIdx = label.lastIndexOf(' / ');
  if (slashSepIdx > 0) {
    const afterSep = label.slice(slashSepIdx + 3).trim();
    if (afterSep) {
      return normalizeUnitKey(afterSep);
    }
  }

  for (const unit of KNOWN_UNITS) {
    const escaped = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(label) || label.endsWith(` ${unit}`)) {
      return normalizeUnitKey(unit);
    }
  }

  return LEGACY_SERIES_UNITS[series.id] ?? '无量纲';
}

export function formatUnitGroupLabel(unitKey: string): string {
  const normalized = normalizeUnitKey(unitKey) || '无量纲';
  return UNIT_TITLES[normalized] ?? `物理量 (${normalized})`;
}

export function groupSeriesByUnit<T extends Pick<VesselSeries, 'id' | 'label' | 'unit'>>(
  seriesList: readonly T[],
): Array<GroupedSeriesBucket<T>> {
  const buckets = new Map<string, T[]>();
  for (const series of seriesList) {
    const unitKey = extractSeriesUnit(series);
    const list = buckets.get(unitKey);
    if (list) {
      list.push(series);
    } else {
      buckets.set(unitKey, [series]);
    }
  }
  return Array.from(buckets.entries()).map(([unitKey, series]) => ({
    unitKey,
    unitLabel: unitKey,
    groupTitle: formatUnitGroupLabel(unitKey),
    series,
  }));
}

export function parsePredictionTargetNumber(raw?: string | null): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isVerticalCurveUnit(unitKey?: string | null): boolean {
  const normalized = normalizeUnitKey(unitKey);
  if (!normalized) return false;
  return !NON_VERTICAL_CURVE_UNITS.has(normalized);
}

function collectObservationSeriesIds(spec?: StepObservationSpec): string[] {
  if (!spec) return [];
  const ids: string[] = [];
  if (spec.metrics) {
    for (const metric of spec.metrics) {
      if (metric.seriesId) ids.push(metric.seriesId);
    }
  }
  if (spec.slots) {
    for (const slot of spec.slots) {
      for (const metric of slot.metrics) {
        if (metric.seriesId) ids.push(metric.seriesId);
      }
    }
  }
  return ids;
}

const NATIVE_STEP_DEFAULTS: Record<string, Record<number, readonly string[]>> = {
  'cruise-comfort': {
    1: ['heading', 'portPod', 'starboardPod', 'portFin', 'starboardFin'],
    2: ['roll', 'actualRoll'],
    3: ['roll', 'actualRoll', 'portFin', 'starboardFin'],
    4: ['roll', 'actualRoll', 'portFin', 'starboardFin'],
    5: ['roll', 'actualRoll', 'rollRate'],
    6: ['roll', 'actualRoll'],
    7: ['roll', 'speed', 'finMoment'],
    8: ['roll', 'portFin', 'starboardFin'],
    9: ['roll', 'portFin', 'starboardFin'],
    10: ['roll', 'portFin', 'starboardFin'],
    11: ['heading', 'portPod', 'starboardPod', 'roll'],
    12: ['heading', 'portPod', 'starboardPod', 'roll'],
    13: ['roll', 'speed', 'finMoment'],
    14: ['roll', 'portFin', 'starboardFin'],
    15: ['roll', 'portFin', 'starboardFin'],
    16: ['heading', 'roll', 'portFin', 'starboardFin'],
    17: ['heading', 'roll', 'portFin', 'starboardFin'],
    18: ['heading', 'roll', 'portFin', 'starboardFin'],
    19: ['heading', 'roll', 'portFin', 'starboardFin'],
    20: ['roll', 'heading', 'speed'],
  },
  'lng-berthing': {
    1: ['speed', 'referenceRpm', 'shaftRpm'],
    2: ['speed', 'speedReference', 'filteredSpeed'],
    3: ['speed', 'filteredSpeed', 'lowFrequencySpeed'],
    4: ['speed', 'filteredSpeed'],
    5: ['speed', 'speedReference', 'shaftRpm', 'referenceRpm'],
    6: ['speed', 'speedReference', 'shaftRpm'],
    7: ['speed', 'speedReference', 'shaftRpm'],
    8: ['speed', 'filteredSpeed', 'shaftRpm'],
    9: ['speed', 'speedReference', 'distance'],
    10: ['speed', 'speedReference', 'shaftRpm'],
    11: ['distance', 'speed', 'speedReference'],
    12: ['distance', 'north', 'east', 'heading', 'slosh'],
    13: ['distance', 'north', 'east', 'heading', 'actuatorForce'],
    14: ['distance', 'speed', 'speedReference', 'slosh'],
    15: ['distance', 'speed', 'shaftRpm', 'slosh'],
    16: ['distance', 'speed', 'north', 'slosh'],
    17: ['distance', 'speed', 'filteredSpeed', 'actuatorForce'],
    18: ['distance', 'speed', 'slosh', 'actuatorForce'],
    19: ['distance', 'speed', 'north', 'east', 'slosh'],
    20: ['distance', 'speed', 'slosh'],
  },
  'container-voyage': {
    1: ['speed', 'groundSpeed', 'reference', 'shaftRpm'],
    2: ['speed', 'groundSpeed', 'reference', 'power'],
    3: ['speed', 'reference', 'shaftRpm', 'power'],
    4: ['speed', 'reference', 'shaftRpm', 'power'],
    5: ['speed', 'reference', 'shaftRpm', 'power'],
    6: ['speed', 'reference', 'shaftRpm', 'fuel'],
    7: ['speed', 'reference', 'power', 'fuel'],
    8: ['speed', 'groundSpeed', 'firstOrder', 'secondOrder'],
    9: ['speed', 'groundSpeed', 'power', 'fuel'],
    10: ['speed', 'reference', 'power', 'fuel'],
    11: ['speed', 'north', 'east', 'fuel'],
    12: ['speed', 'north', 'east', 'power'],
    13: ['speed', 'groundSpeed', 'power', 'fuel'],
    14: ['speed', 'north', 'east', 'power', 'fuel'],
    15: ['speed', 'north', 'east', 'fuel'],
    16: ['speed', 'groundSpeed', 'power', 'fuel'],
    17: ['speed', 'groundSpeed', 'power', 'fuel'],
    18: ['speed', 'heading', 'power', 'fuel'],
    19: ['speed', 'groundSpeed', 'north', 'fuel'],
    20: ['speed', 'power', 'fuel'],
  },
  'drilling-dp': {
    1: ['north', 'east', 'heading'],
    2: ['north', 'east', 'heading', 'roll', 'pitch'],
    3: ['north', 'east', 'heading', 'requestedX', 'actualX', 'requestedY', 'actualY', 'requestedYaw', 'actualYaw'],
    4: ['lfNorth', 'lfEast', 'lfHeading', 'north', 'east'],
    5: ['lfNorth', 'lfEast', 'lfHeading', 'north', 'east'],
    6: ['north', 'east', 'heading', 'lfNorth', 'lfEast'],
    7: ['north', 'east', 'heading', 'power'],
    8: ['north', 'east', 'heading', 'power'],
    9: ['north', 'east', 'heading', 'requestedX', 'actualX'],
    10: ['north', 'east', 'heading', 'lfNorth', 'lfEast'],
    11: ['north', 'east', 'heading', 'lfNorth', 'lfEast', 'power'],
    12: ['north', 'east', 'heading', 'power'],
    13: ['north', 'east', 'requestedX', 'actualX', 'power'],
    14: ['north', 'east', 'heading', 'power'],
    15: ['north', 'east', 'heading', 'power'],
    16: ['north', 'east', 'heading', 'power'],
    17: ['north', 'east', 'lfNorth', 'lfEast', 'heading', 'power'],
    18: ['north', 'east', 'heading', 'power'],
    19: ['north', 'east', 'heading', 'power'],
    20: ['north', 'east', 'heading', 'power'],
  },
  'icebreaker-course': {
    1: ['heading', 'target', 'yawRate', 'speed'],
    2: ['heading', 'target', 'equivalent'],
    3: ['heading', 'target', 'yawRate', 'equivalent'],
    4: ['heading', 'target', 'yawRate'],
    5: ['heading', 'target', 'yawRate'],
    6: ['heading', 'target', 'equivalent'],
    7: ['heading', 'target', 'equivalent', 'power'],
    8: ['heading', 'target', 'speed', 'iceForce'],
    9: ['heading', 'target', 'speed', 'iceForce', 'power'],
    10: ['heading', 'target', 'speed', 'iceForce'],
    11: ['heading', 'target', 'speed', 'iceForce', 'power'],
    12: ['heading', 'target', 'speed', 'iceForce'],
    13: ['heading', 'target', 'speed', 'iceForce', 'roll', 'pitch'],
    14: ['heading', 'target', 'speed', 'iceForce', 'power'],
    15: ['heading', 'target', 'speed', 'iceForce', 'power'],
    16: ['heading', 'target', 'speed', 'iceForce', 'roll'],
    17: ['heading', 'target', 'speed', 'iceForce', 'power'],
    18: ['heading', 'target', 'speed', 'iceForce', 'power'],
    19: ['heading', 'target', 'speed', 'iceForce', 'power'],
    20: ['heading', 'speed', 'iceForce', 'power'],
  },
  'dredger-course': {
    1: ['sway', 'target', 'depth', 'portTension', 'starboardTension'],
    2: ['sway', 'target', 'cutter'],
    3: ['sway', 'target', 'cutter'],
    4: ['sway', 'target', 'depth'],
    5: ['sway', 'target', 'portTension', 'starboardTension'],
    6: ['sway', 'target', 'portTension', 'starboardTension'],
    7: ['sway', 'target', 'production'],
    8: ['sway', 'target', 'spud', 'roll'],
    9: ['sway', 'target', 'portTension', 'starboardTension', 'production'],
    10: ['sway', 'target', 'production', 'cutPower'],
    11: ['sway', 'target', 'cutter', 'cutPower', 'production'],
    12: ['sway', 'target', 'portTension', 'starboardTension', 'spud'],
    13: ['sway', 'target', 'cutter', 'cutPower'],
    14: ['sway', 'target', 'portTension', 'starboardTension'],
    15: ['sway', 'target', 'depth', 'production', 'cutPower'],
    16: ['sway', 'target', 'spud', 'portTension', 'starboardTension'],
    17: ['sway', 'target', 'cutPower', 'production', 'spud'],
    18: ['sway', 'target', 'cutPower', 'production', 'spud'],
    19: ['sway', 'target', 'spud', 'production', 'cutPower'],
    20: ['sway', 'target', 'production', 'cutPower'],
  },
};

export function resolveStepDefaultVisibleSeries(
  experiment: VesselExperiment,
  step?: VesselStep,
): Record<string, boolean> {
  const seriesIds = experiment.series.map((item) => item.id);
  const validSet = new Set(seriesIds);
  const selected = new Set<string>();

  const stepDefaults = NATIVE_STEP_DEFAULTS[experiment.key]?.[step?.seq ?? 1];
  if (stepDefaults) {
    for (const id of stepDefaults) {
      if (validSet.has(id)) selected.add(id);
    }
  }

  for (const obsId of collectObservationSeriesIds(step?.observationSpec)) {
    if (validSet.has(obsId)) selected.add(obsId);
  }

  if (
    step?.predictionSpec &&
    step.predictionSpec.targetChartable !== false &&
    step.predictionSpec.unit &&
    isVerticalCurveUnit(step.predictionSpec.unit)
  ) {
    const targetUnit = normalizeUnitKey(step.predictionSpec.unit);
    const hasUnitChannel = [...selected].some((id) => {
      const series = experiment.series.find((item) => item.id === id);
      return series ? extractSeriesUnit(series) === targetUnit : false;
    });
    if (!hasUnitChannel) {
      const firstMatch = experiment.series.find((item) => extractSeriesUnit(item) === targetUnit);
      if (firstMatch) selected.add(firstMatch.id);
    }
  }

  if (selected.size === 0) {
    if (experiment.series.length <= 3) {
      for (const id of seriesIds) selected.add(id);
    } else {
      const groups = groupSeriesByUnit(experiment.series);
      for (const item of groups[0]?.series ?? experiment.series.slice(0, 3)) {
        selected.add(item.id);
      }
    }
  }

  return Object.fromEntries(experiment.series.map((item) => [item.id, selected.has(item.id)]));
}

export function resolveDestroyerDefaultVisibleSeries(step?: {
  seq?: number;
  mode?: string;
}): Record<DestroyerSeriesId, boolean> {
  const seq = step?.seq ?? 1;
  let picked: DestroyerSeriesId[];
  if (seq >= 1 && seq <= 4) {
    picked = ['desiredHeading', 'actualHeading', 'yawRate', 'rudder', 'manualRudder'];
  } else if (seq >= 5 && seq <= 13) {
    picked = ['desiredHeading', 'actualHeading', 'rudder'];
  } else if (seq >= 14 && seq <= 19) {
    picked = ['desiredHeading', 'actualHeading', 'rudder', 'crossTrackError'];
  } else {
    picked = ['desiredHeading', 'actualHeading', 'crossTrackError'];
  }

  const set = new Set<DestroyerSeriesId>(picked);
  return {
    desiredHeading: set.has('desiredHeading'),
    actualHeading: set.has('actualHeading'),
    yawRate: set.has('yawRate'),
    rudder: set.has('rudder'),
    manualRudder: set.has('manualRudder'),
    speed: set.has('speed'),
    crossTrackError: set.has('crossTrackError'),
  };
}
