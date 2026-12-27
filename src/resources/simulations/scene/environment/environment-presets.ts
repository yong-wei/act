/**
 * 环境预设：5 套海况/天空/大气散射/云层/远景岸线/光照成套设定。
 * 场景本体与平台明暗主题脱钩，由学生在场景内手动切换（ADR 20260723）。
 * 全纯代码 TSL 程序化大气、云穹与 3D 远岸轮廓共用同一预设真源，零外部光栅贴图依赖。
 */

export type SceneEnvironmentPresetId = 'open-sea' | 'dawn-haze' | 'sunset-warm' | 'overcast' | 'storm-blue';

export interface SceneSkyAtmosphereProfile {
  readonly zenithColor: string;
  readonly midSkyColor: string;
  readonly horizonColor: string;
  readonly nadirColor: string;
  readonly rayleighPower: number;
  readonly hazeFalloff: number;
  readonly mieColor: string;
  readonly mieIntensity: number;
  readonly mieExponent: number;
  readonly sunDiskSize: number;
  readonly sunDiskIntensity: number;
}

export interface SceneCloudDeckProfile {
  readonly coverage: number;
  readonly density: number;
  readonly softness: number;
  readonly litColor: string;
  readonly shadowColor: string;
  readonly windSpeed: number;
  readonly cirrusWeight: number;
  readonly altitudeScale: number;
}

export interface SceneHorizonProfile {
  readonly silhouette: 'island-chain' | 'harbor-coast' | 'coastal-city' | 'rocky-stacks';
  readonly ridgeColor: string;
  readonly peakColor: string;
  readonly hazeBlend: number;
  readonly peakHeightMeters: number;
  readonly ridgeSeed: number;
}

export interface SceneEnvironmentPreset {
  readonly id: SceneEnvironmentPresetId;
  readonly label: string;
  /** 远岸视觉相对高度系数与透明度。 */
  readonly horizonOpacity: number;
  readonly horizonY: number;
  readonly cloudOpacity: number;
  readonly skyOpacity: number;
  /** 视觉尺度系数（大气穹顶与远岸半径倍率）。 */
  readonly scale: number;
  /** 雾色与相对平台默认雾距（4500/18000）的缩放。 */
  readonly fog: { readonly color: string; readonly nearScale: number; readonly farScale: number };
  readonly hemisphere: { readonly skyColor: string; readonly groundColor: string; readonly intensity: number };
  readonly sun: {
    readonly color: string;
    readonly intensity: number;
    readonly position: readonly [number, number, number];
  };
  readonly fill: { readonly color: string; readonly intensity: number };
  /** 海面颜色组（供共享水体着色器按预设驱动）。 */
  readonly water: {
    readonly waterColor: string;
    readonly deepColor: string;
    readonly horizonColor: string;
  };
  readonly sky: SceneSkyAtmosphereProfile;
  readonly clouds: SceneCloudDeckProfile;
  readonly horizon: SceneHorizonProfile;
  /** 音景环境声键（scene/audio 消费）。 */
  readonly ambience: 'calm-sea' | 'dawn-harbor' | 'sunset-coast' | 'overcast-wind' | 'storm';
}

export const SCENE_ENVIRONMENT_PRESETS: readonly SceneEnvironmentPreset[] = [
  {
    id: 'open-sea',
    label: '开阔海',
    horizonOpacity: 0.72,
    horizonY: 0.35,
    cloudOpacity: 0.93,
    skyOpacity: 1,
    scale: 1.05,
    fog: { color: '#bcd6e4', nearScale: 1, farScale: 1 },
    hemisphere: { skyColor: '#eaf8ff', groundColor: '#16323e', intensity: 0.88 },
    sun: { color: '#fff1d9', intensity: 2, position: [4, 7, 5] },
    fill: { color: '#aedbfa', intensity: 0.56 },
    water: { waterColor: '#095161', deepColor: '#082f43', horizonColor: '#9fc3d8' },
    sky: {
      zenithColor: '#1e5b96',
      midSkyColor: '#347eb9',
      horizonColor: '#bbd6e4',
      nadirColor: '#0c2739',
      rayleighPower: 0.62,
      hazeFalloff: 6.2,
      mieColor: '#fff4dc',
      mieIntensity: 0.48,
      mieExponent: 16,
      sunDiskSize: 0.009,
      sunDiskIntensity: 4.8,
    },
    clouds: {
      coverage: 0.44,
      density: 0.81,
      softness: 0.23,
      litColor: '#f6fbff',
      shadowColor: '#68859e',
      windSpeed: 0.011,
      cirrusWeight: 0.25,
      altitudeScale: 1.35,
    },
    horizon: {
      silhouette: 'island-chain',
      ridgeColor: '#566d7e',
      peakColor: '#7b92a3',
      hazeBlend: 0.43,
      peakHeightMeters: 360,
      ridgeSeed: 11,
    },
    ambience: 'calm-sea',
  },
  {
    id: 'dawn-haze',
    label: '薄雾黎明',
    horizonOpacity: 0.86,
    horizonY: 0.18,
    cloudOpacity: 0.82,
    skyOpacity: 1,
    scale: 1.18,
    fog: { color: '#7a756f', nearScale: 0.65, farScale: 0.75 },
    hemisphere: { skyColor: '#ffe3c2', groundColor: '#102833', intensity: 1.1 },
    sun: { color: '#ffc48a', intensity: 1.65, position: [-5, 1.26, 3] },
    fill: { color: '#8ddfff', intensity: 0.72 },
    water: { waterColor: '#2a5568', deepColor: '#122b38', horizonColor: '#d8b48f' },
    sky: {
      zenithColor: '#29496e',
      midSkyColor: '#697a8e',
      horizonColor: '#e4be97',
      nadirColor: '#142632',
      rayleighPower: 0.55,
      hazeFalloff: 4.5,
      mieColor: '#ffd4a3',
      mieIntensity: 0.72,
      mieExponent: 10,
      sunDiskSize: 0.012,
      sunDiskIntensity: 1.6,
    },
    clouds: {
      coverage: 0.56,
      density: 0.68,
      softness: 0.34,
      litColor: '#ffe2c0',
      shadowColor: '#5d6b7c',
      windSpeed: 0.014,
      cirrusWeight: 0.38,
      altitudeScale: 1.45,
    },
    horizon: {
      silhouette: 'harbor-coast',
      ridgeColor: '#485663',
      peakColor: '#777c80',
      hazeBlend: 0.68,
      peakHeightMeters: 280,
      ridgeSeed: 23,
    },
    ambience: 'dawn-harbor',
  },
  {
    id: 'sunset-warm',
    label: '暖色日落',
    horizonOpacity: 0.88,
    horizonY: 0.2,
    cloudOpacity: 0.86,
    skyOpacity: 1,
    scale: 1.22,
    fog: { color: '#5c5268', nearScale: 0.7, farScale: 0.8 },
    hemisphere: { skyColor: '#ffd0a0', groundColor: '#111f31', intensity: 1 },
    sun: { color: '#ff9f5c', intensity: 1.45, position: [-6, 0.87, 4] },
    fill: { color: '#8ddfff', intensity: 0.7 },
    water: { waterColor: '#33425e', deepColor: '#161f33', horizonColor: '#e8975c' },
    sky: {
      zenithColor: '#1f2e52',
      midSkyColor: '#6d4e6f',
      horizonColor: '#ef9963',
      nadirColor: '#141c2c',
      rayleighPower: 0.52,
      hazeFalloff: 4.8,
      mieColor: '#ffc180',
      mieIntensity: 1.03,
      mieExponent: 21,
      sunDiskSize: 0.011,
      sunDiskIntensity: 5.6,
    },
    clouds: {
      coverage: 0.58,
      density: 0.72,
      softness: 0.3,
      litColor: '#ffba82',
      shadowColor: '#463f5b',
      windSpeed: 0.015,
      cirrusWeight: 0.42,
      altitudeScale: 1.4,
    },
    horizon: {
      silhouette: 'coastal-city',
      ridgeColor: '#3b3c52',
      peakColor: '#756275',
      hazeBlend: 0.64,
      peakHeightMeters: 310,
      ridgeSeed: 37,
    },
    ambience: 'sunset-coast',
  },
  {
    id: 'overcast',
    label: '阴云',
    horizonOpacity: 0.68,
    horizonY: 0.3,
    cloudOpacity: 0.92,
    skyOpacity: 1,
    scale: 1.0,
    fog: { color: '#6b7c85', nearScale: 0.8, farScale: 0.9 },
    hemisphere: { skyColor: '#c7d8df', groundColor: '#10212a', intensity: 1.25 },
    sun: { color: '#cbdce4', intensity: 0.9, position: [3, 6, 4] },
    fill: { color: '#9ccae2', intensity: 0.82 },
    water: { waterColor: '#3a5563', deepColor: '#1a2c35', horizonColor: '#8aa4b0' },
    sky: {
      zenithColor: '#566b78',
      midSkyColor: '#728894',
      horizonColor: '#9fb4be',
      nadirColor: '#1b2c35',
      rayleighPower: 0.72,
      hazeFalloff: 5.5,
      mieColor: '#d9e5ea',
      mieIntensity: 0.28,
      mieExponent: 6,
      sunDiskSize: 0.04,
      sunDiskIntensity: 0.38,
    },
    clouds: {
      coverage: 0.76,
      density: 0.82,
      softness: 0.36,
      litColor: '#c8d6dd',
      shadowColor: '#4e606b',
      windSpeed: 0.018,
      cirrusWeight: 0.2,
      altitudeScale: 1.15,
    },
    horizon: {
      silhouette: 'island-chain',
      ridgeColor: '#4f616c',
      peakColor: '#6f828d',
      hazeBlend: 0.72,
      peakHeightMeters: 320,
      ridgeSeed: 53,
    },
    ambience: 'overcast-wind',
  },
  {
    id: 'storm-blue',
    label: '风暴蓝',
    horizonOpacity: 0.74,
    horizonY: 0.28,
    cloudOpacity: 0.96,
    skyOpacity: 1,
    scale: 1.12,
    fog: { color: '#243a47', nearScale: 0.6, farScale: 0.7 },
    hemisphere: { skyColor: '#c7d8df', groundColor: '#10212a', intensity: 1.25 },
    sun: { color: '#cbdce4', intensity: 0.9, position: [3, 6, 4] },
    fill: { color: '#9ccae2', intensity: 0.82 },
    water: { waterColor: '#1e3a48', deepColor: '#0c1c26', horizonColor: '#5f7d8c' },
    sky: {
      zenithColor: '#162938',
      midSkyColor: '#274355',
      horizonColor: '#526e7d',
      nadirColor: '#0c1b25',
      rayleighPower: 0.68,
      hazeFalloff: 4.9,
      mieColor: '#98b4c4',
      mieIntensity: 0.24,
      mieExponent: 7,
      sunDiskSize: 0.036,
      sunDiskIntensity: 0.32,
    },
    clouds: {
      coverage: 0.84,
      density: 0.9,
      softness: 0.32,
      litColor: '#7b95a6',
      shadowColor: '#1f313e',
      windSpeed: 0.026,
      cirrusWeight: 0.15,
      altitudeScale: 1.05,
    },
    horizon: {
      silhouette: 'rocky-stacks',
      ridgeColor: '#243844',
      peakColor: '#3f5766',
      hazeBlend: 0.75,
      peakHeightMeters: 340,
      ridgeSeed: 71,
    },
    ambience: 'storm',
  },
];

export const DEFAULT_ENVIRONMENT_PRESET_ID: SceneEnvironmentPresetId = 'open-sea';

export function getEnvironmentPreset(id: SceneEnvironmentPresetId): SceneEnvironmentPreset {
  const preset = SCENE_ENVIRONMENT_PRESETS.find((entry) => entry.id === id);
  if (!preset) throw new Error(`unknown environment preset: ${id}`);
  return preset;
}
