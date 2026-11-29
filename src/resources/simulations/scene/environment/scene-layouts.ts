/**
 * 海洋场景布局（#2102 + 全纯代码拟真升级）：可信海域/港湾/作业区/极地的声明式多材质环境物与岸线数据。
 *
 * 纯模块。EnvironmentScene 管天空/云/光/雾/远岸；SceneLayout 只管世界锚定环境物位置、
 * 岸线与作者态水深/羽流渲染输入——不创建第二套 Water/Sky/Renderer，不引入数值力或碰撞。
 */

/** 环境物几何类别（全纯代码多材质程序化生成，无外部 .webp/.glb 依赖）。 */
export type MarineEnvironmentObjectKind =
  | 'buoy' // 近景红/绿发光航标浮标
  | 'breakwater' // 多层抛石混凝土防波堤
  | 'pier' // 带系缆桩/护舷木混凝土桩基码头
  | 'rock' // 岛礁/碎石簇
  | 'island' // 多峰分形海岸岛屿
  | 'tank' // LNG/油料穹顶储罐
  | 'crane' // 涂装集装箱岸桥
  | 'ice-floe' // 雪顶蓝缘多面体浮冰
  | 'lighthouse' // 红白灯塔与暖光航标灯笼
  | 'container-stack' // 港区彩色集装箱堆场阵列
  | 'pipeline-float' // 挖泥水上排泥浮管与橘红浮筒
  | 'supply-vessel' // 远海守护/供应船剪影
  | 'flare-buoy' // 水下井口标与火炬塔标识浮标
  | 'tabular-iceberg'; // 极地平顶多层冰山

export interface MarineEnvironmentObject {
  readonly id: string;
  readonly kind: MarineEnvironmentObjectKind;
  /** 世界坐标（米）。 */
  readonly x: number;
  readonly z: number;
  /** 底部高程（米，通常 0 或吃水）。 */
  readonly y?: number;
  /** 朝向（弧度）。 */
  readonly headingRad?: number;
  /** 特征尺度（米，按类别解释为半径/边长/高度）。 */
  readonly scale: number;
  /** 近景（复合多材质轮廓+接触细节）或远景（LOD 简化）。 */
  readonly detail: 'near' | 'far';
}

/** 岸线段（渲染输入：接触泡沫/浅水色/波幅衰减，非水动力网格）。 */
export interface MarineShoreSegment {
  readonly id: string;
  /** 段起点/终点（世界米）。 */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** 作者态岸边水深（米，视觉浅水色输入）。 */
  readonly shoreDepthMeters: number;
}

export type MarineSceneLayoutId =
  | 'open-sea-distant-islands'
  | 'harbor-entrance-channel'
  | 'shallow-construction-site'
  | 'offshore-operations-area'
  | 'polar-ice-field';

export interface MarineSceneLayout {
  readonly id: MarineSceneLayoutId;
  readonly label: string;
  readonly objects: readonly MarineEnvironmentObject[];
  readonly shoreSegments: readonly MarineShoreSegment[];
  readonly suggestedEnvironmentPreset?: string;
  /** 极地冰况视觉（冰块分布密度 0-1，服从既有冰况输入，不模拟破冰碰撞）。 */
  readonly iceCoverage?: number;
  /** 挖泥羽流视觉参数（有限范围低成本表示，不影响任务指标）。 */
  readonly sedimentPlume?: {
    readonly x: number;
    readonly z: number;
    readonly radiusMeters: number;
    readonly opacity: number;
  };
}

export const MARINE_SCENE_LAYOUTS: Record<MarineSceneLayoutId, MarineSceneLayout> = {
  'open-sea-distant-islands': {
    id: 'open-sea-distant-islands',
    label: '开阔海·远岛',
    suggestedEnvironmentPreset: 'open-sea',
    objects: [
      { id: 'island-north', kind: 'island', x: -9000, z: -14000, scale: 1250, detail: 'far' },
      { id: 'island-east', kind: 'island', x: 16000, z: -4000, scale: 940, detail: 'far' },
      { id: 'island-west-ridge', kind: 'island', x: -14500, z: 9500, scale: 820, detail: 'far' },
      { id: 'buoy-1', kind: 'buoy', x: -600, z: 900, scale: 2.3, detail: 'near' },
      { id: 'buoy-2', kind: 'buoy', x: 1200, z: -1500, scale: 2.3, detail: 'near' },
      { id: 'buoy-3', kind: 'buoy', x: -1450, z: -1800, scale: 2.2, detail: 'near' },
    ],
    shoreSegments: [],
  },
  'harbor-entrance-channel': {
    id: 'harbor-entrance-channel',
    label: '港口入口·航道',
    suggestedEnvironmentPreset: 'dawn-haze',
    objects: [
      { id: 'breakwater-west', kind: 'breakwater', x: -1500, z: -2200, headingRad: 0.35, scale: 1400, detail: 'near' },
      { id: 'breakwater-east', kind: 'breakwater', x: 1500, z: -2200, headingRad: -0.35, scale: 1400, detail: 'near' },
      { id: 'lighthouse-west', kind: 'lighthouse', x: -460, z: -1460, scale: 34, detail: 'near' },
      { id: 'lighthouse-east', kind: 'lighthouse', x: 460, z: -1460, scale: 30, detail: 'near' },
      { id: 'pier-cluster', kind: 'pier', x: 600, z: -5200, scale: 340, detail: 'far' },
      { id: 'pier-west-berth', kind: 'pier', x: -320, z: -5200, scale: 300, detail: 'far' },
      { id: 'crane-1', kind: 'crane', x: 400, z: -5560, scale: 62, detail: 'far' },
      { id: 'crane-2', kind: 'crane', x: 800, z: -5560, scale: 62, detail: 'far' },
      { id: 'crane-3', kind: 'crane', x: -240, z: -5560, scale: 58, detail: 'far' },
      { id: 'container-stack-1', kind: 'container-stack', x: 520, z: -5820, headingRad: 0, scale: 85, detail: 'far' },
      { id: 'container-stack-2', kind: 'container-stack', x: -180, z: -5820, headingRad: 0.06, scale: 85, detail: 'far' },
      { id: 'tank-1', kind: 'tank', x: 1320, z: -5400, scale: 42, detail: 'far' },
      { id: 'tank-2', kind: 'tank', x: 1520, z: -5450, scale: 38, detail: 'far' },
      { id: 'buoy-channel-1', kind: 'buoy', x: -120, z: -1000, scale: 2.3, detail: 'near' },
      { id: 'buoy-channel-2', kind: 'buoy', x: 120, z: -980, scale: 2.3, detail: 'near' },
      { id: 'buoy-channel-3', kind: 'buoy', x: -120, z: 300, scale: 2.3, detail: 'near' },
      { id: 'buoy-channel-4', kind: 'buoy', x: 120, z: 320, scale: 2.3, detail: 'near' },
    ],
    shoreSegments: [
      { id: 'shore-west', from: [-2600, -2600], to: [-400, -1400], shoreDepthMeters: 6 },
      { id: 'shore-east', from: [400, -1400], to: [2600, -2600], shoreDepthMeters: 6 },
    ],
  },
  'shallow-construction-site': {
    id: 'shallow-construction-site',
    label: '浅水施工区',
    suggestedEnvironmentPreset: 'overcast',
    objects: [
      { id: 'rock-1', kind: 'rock', x: -800, z: -600, scale: 14, detail: 'near' },
      { id: 'rock-2', kind: 'rock', x: 950, z: 400, scale: 9, detail: 'near' },
      { id: 'buoy-site-1', kind: 'buoy', x: -300, z: 500, scale: 2.1, detail: 'near' },
      { id: 'buoy-site-2', kind: 'buoy', x: 350, z: -450, scale: 2.1, detail: 'near' },
      { id: 'pipeline-float-1', kind: 'pipeline-float', x: -180, z: -180, headingRad: 0.72, scale: 44, detail: 'near' },
      { id: 'pipeline-float-2', kind: 'pipeline-float', x: -420, z: -440, headingRad: 0.75, scale: 44, detail: 'near' },
      { id: 'pipeline-float-3', kind: 'pipeline-float', x: -660, z: -700, headingRad: 0.78, scale: 44, detail: 'near' },
      { id: 'shore-staging-pier', kind: 'pier', x: -1150, z: -1580, headingRad: 0.15, scale: 240, detail: 'far' },
    ],
    shoreSegments: [
      { id: 'shore-shallow-north', from: [-2200, 1800], to: [2200, 1800], shoreDepthMeters: 4 },
      { id: 'shore-shallow-south', from: [-2200, -1800], to: [2200, -1800], shoreDepthMeters: 4 },
    ],
    sedimentPlume: { x: 0, z: 0, radiusMeters: 260, opacity: 0.35 },
  },
  'offshore-operations-area': {
    id: 'offshore-operations-area',
    label: '远海作业区',
    suggestedEnvironmentPreset: 'storm-blue',
    objects: [
      { id: 'island-far', kind: 'island', x: -18000, z: 22000, scale: 1500, detail: 'far' },
      { id: 'supply-vessel-1', kind: 'supply-vessel', x: 640, z: 620, headingRad: -0.65, scale: 68, detail: 'near' },
      { id: 'supply-vessel-2', kind: 'supply-vessel', x: -920, z: -780, headingRad: 1.05, scale: 56, detail: 'far' },
      { id: 'flare-buoy-1', kind: 'flare-buoy', x: -420, z: 460, scale: 4.5, detail: 'near' },
      { id: 'buoy-ops-1', kind: 'buoy', x: -400, z: 1200, scale: 2.5, detail: 'near' },
      { id: 'buoy-ops-2', kind: 'buoy', x: 500, z: 1000, scale: 2.5, detail: 'near' },
    ],
    shoreSegments: [],
  },
  'polar-ice-field': {
    id: 'polar-ice-field',
    label: '极地冰区',
    suggestedEnvironmentPreset: 'overcast',
    iceCoverage: 0.45,
    objects: [
      { id: 'ice-1', kind: 'ice-floe', x: -900, z: -700, scale: 42, detail: 'near' },
      { id: 'ice-2', kind: 'ice-floe', x: 1100, z: -300, scale: 30, detail: 'near' },
      { id: 'ice-3', kind: 'ice-floe', x: 300, z: 1400, scale: 55, detail: 'near' },
      { id: 'ice-4', kind: 'ice-floe', x: -1500, z: 900, scale: 26, detail: 'far' },
      { id: 'ice-5', kind: 'ice-floe', x: 2200, z: -1600, scale: 38, detail: 'far' },
      { id: 'iceberg-1', kind: 'tabular-iceberg', x: -2600, z: -2400, headingRad: 0.4, scale: 180, detail: 'far' },
      { id: 'iceberg-2', kind: 'tabular-iceberg', x: 2900, z: 2100, headingRad: -0.7, scale: 220, detail: 'far' },
      { id: 'island-polar', kind: 'island', x: 24000, z: -20000, scale: 2200, detail: 'far' },
    ],
    shoreSegments: [],
  },
};

/**
 * 岸线波幅衰减（渲染输入）：距岸线越近波幅越小（浅水耗散的视觉近似）。
 * 返回 [0,1] 衰减因子（1 = 无岸线影响），非新水动力——只用于显示海面的振幅调制。
 */
export function shorelineAmplitudeAttenuation(
  shoreSegments: readonly MarineShoreSegment[],
  worldX: number,
  worldZ: number,
  fadeBandMeters: number,
): number {
  if (shoreSegments.length === 0 || fadeBandMeters <= 0) return 1;
  let minDistance = Infinity;
  for (const segment of shoreSegments) {
    const [ax, az] = segment.from;
    const [bx, bz] = segment.to;
    const abx = bx - ax;
    const abz = bz - az;
    const lengthSquared = abx * abx + abz * abz;
    const t = lengthSquared > 0
      ? Math.min(Math.max(((worldX - ax) * abx + (worldZ - az) * abz) / lengthSquared, 0), 1)
      : 0;
    const cx = ax + abx * t;
    const cz = az + abz * t;
    minDistance = Math.min(minDistance, Math.hypot(worldX - cx, worldZ - cz));
  }
  if (minDistance >= fadeBandMeters) return 1;
  const t = minDistance / fadeBandMeters;
  // 平滑衰减到岸边 0.15（保留少量残余波纹）。
  return 0.15 + 0.85 * t * t * (3 - 2 * t);
}
