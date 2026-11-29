import type { VesselSessionConfiguration } from '@/lib/control-engine/vessel-session';

export interface ExperimentWaveVisual {
  readonly presetCode: string;
  readonly summary: string;
  readonly waveEnabled: boolean;
  readonly hsMeters: number;
  readonly tpSeconds: number;
  readonly directionToDeg: number;
  readonly windSpeedMps: number;
  readonly regularWave: boolean;
  readonly equivalentSeaState: number;
}

const PRESET_WIND_MPS: Record<string, number> = {
  P0: 0,
  W1: 8,
  W2: 12,
  C1: 0,
  C2: 0,
  V1: 0,
  V2: 0,
  V3: 0,
  E1: 8,
  E2: 12,
};

function resolvePresetWaveBase(environment?: VesselSessionConfiguration['environment']): {
  waveEnabled: boolean;
  hsMeters: number;
  tpSeconds: number;
  directionToDeg: number;
  equivalentSeaState: number;
  summary: string;
} {
  switch (environment) {
    case 'V1':
      return {
        waveEnabled: true,
        hsMeters: 0.75,
        tpSeconds: 7.0,
        directionToDeg: 90,
        equivalentSeaState: 2,
        summary: 'V1 中低横浪',
      };
    case 'V2':
      return {
        waveEnabled: true,
        hsMeters: 1.5,
        tpSeconds: 8.0,
        directionToDeg: 90,
        equivalentSeaState: 3,
        summary: 'V2 中高横浪',
      };
    case 'V3':
      return {
        waveEnabled: true,
        hsMeters: 2.5,
        tpSeconds: 10.0,
        directionToDeg: 135,
        equivalentSeaState: 5,
        summary: 'V3 大浪斜浪',
      };
    case 'E1':
      return {
        waveEnabled: true,
        hsMeters: 0.75,
        tpSeconds: 7.0,
        directionToDeg: 90,
        equivalentSeaState: 2,
        summary: 'E1 风浪流组合（中低横浪）',
      };
    case 'E2':
      return {
        waveEnabled: true,
        hsMeters: 1.5,
        tpSeconds: 8.0,
        directionToDeg: 90,
        equivalentSeaState: 3,
        summary: 'E2 风浪流组合（中高横浪）',
      };
    default:
      return {
        waveEnabled: false,
        hsMeters: 0,
        tpSeconds: 0,
        directionToDeg: 90,
        equivalentSeaState: 0,
        summary: 'P0 静水（无波浪）',
      };
  }
}

export function formatWaveDirectionLabel(directionToDeg: number): string {
  const norm = ((directionToDeg % 360) + 360) % 360;
  if (Math.abs(norm - 90) < 5 || Math.abs(norm - 270) < 5) {
    return `${Math.round(norm)}° 正横浪（东向）`;
  }
  if (Math.abs(norm) < 5 || Math.abs(norm - 180) < 5) {
    return `${Math.round(norm)}° 纵浪`;
  }
  return `${Math.round(norm)}° 斜浪`;
}

export function resolveExperimentWaveVisual(
  configuration?: VesselSessionConfiguration | null,
  fallbackSeaState = 0,
): ExperimentWaveVisual {
  if (!configuration) {
    const sea = Math.max(0, fallbackSeaState);
    if (sea <= 0) {
      return {
        presetCode: 'P0',
        summary: '静水（无波浪）',
        waveEnabled: false,
        hsMeters: 0,
        tpSeconds: 0,
        directionToDeg: 90,
        windSpeedMps: 0,
        regularWave: false,
        equivalentSeaState: 0,
      };
    }
    return {
      presetCode: 'V1',
      summary: `海况 ${sea} 级`,
      waveEnabled: true,
      hsMeters: sea >= 4 ? 2.0 : sea >= 3 ? 1.5 : 0.75,
      tpSeconds: sea >= 4 ? 9.0 : sea >= 3 ? 8.0 : 7.0,
      directionToDeg: 90,
      windSpeedMps: 8,
      regularWave: false,
      equivalentSeaState: sea,
    };
  }

  const preset = configuration.environment ?? 'P0';
  const base = resolvePresetWaveBase(preset);
  let waveEnabled = base.waveEnabled;
  let hsMeters = base.hsMeters;
  let tpSeconds = base.tpSeconds;
  let directionToDeg = base.directionToDeg;
  let regularWave = false;
  let summary = preset === 'W1' ? 'W1 纯风（静水无浪）'
    : preset === 'W2' ? 'W2 强风（静水无浪）'
      : preset === 'C1' || preset === 'C2' ? `${preset} 纯流（静水无浪）`
        : base.summary;

  const waveOverride = configuration.environmentOverrides?.wave;
  if (waveOverride) {
    hsMeters = waveOverride.hs_m;
    tpSeconds = waveOverride.tp_s;
    directionToDeg = waveOverride.direction_to_deg;
    waveEnabled = hsMeters > 0;
    summary = `${preset} 定制海浪`;
  }

  if (typeof configuration.regularWaveHeightM === 'number' && configuration.regularWaveHeightM > 0) {
    regularWave = true;
    hsMeters = Math.SQRT2 * configuration.regularWaveHeightM;
    waveEnabled = true;
    if (tpSeconds <= 0) tpSeconds = 7.0;
    summary = '单频规则横浪';
  }

  if (configuration.environmentSwitches?.wave_enabled === false) {
    waveEnabled = false;
    hsMeters = 0;
    tpSeconds = 0;
    regularWave = false;
    summary = '静水（已关闭波浪）';
  }

  const windSpeedMps = configuration.environmentOverrides?.windSpeedMps ?? PRESET_WIND_MPS[preset] ?? 0;
  const equivalentSeaState = !waveEnabled || hsMeters <= 0.05
    ? 0
    : hsMeters < 1.1
      ? 2
      : hsMeters < 2.0
        ? 3
        : 5;

  return {
    presetCode: preset,
    summary,
    waveEnabled,
    hsMeters: waveEnabled ? hsMeters : 0,
    tpSeconds: waveEnabled ? tpSeconds : 0,
    directionToDeg,
    windSpeedMps,
    regularWave,
    equivalentSeaState,
  };
}
