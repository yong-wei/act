'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import {
  MARINE_SCENE_LAYOUTS,
  type MarineEnvironmentObject,
  type MarineSceneLayoutId,
} from './scene-layouts';

/**
 * 全纯代码多材质 3D 布局环境物（#2102 / #2119 + 纯代码升级）：
 * - 按组件顶点着色的多材质复合轮廓（红白航标/灯塔、涂装龙门岸桥、彩色集装箱堆、
 *   多峰分形海岸岛屿、混凝土栈桥护舷码头、水上排泥浮管、海油供应船/火炬标、平顶冰山）；
 * - 严格按距 LOD（THREE.LOD + InstancedMesh 双批动态迁移滞回）；
 * - 世界静态锚定，零外部 .webp/.glb 依赖，不引入新物理力或碰撞。
 */

function paintGeometry(geometry: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  if (!uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  const color = new THREE.Color(hex);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** 单位尺度几何构造（y 向上、原点在底部；实例矩阵按 object.scale 缩放）。 */
function unitBox(w: number, h: number, d: number, x = 0, y = 0, z = 0, hex = '#6f7c85'): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  return paintGeometry(geometry, hex);
}

function unitCylinder(
  top: number,
  bottom: number,
  height: number,
  x = 0,
  y = 0,
  z = 0,
  segments = 12,
  hex = '#6f7c85',
): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(top, bottom, height, segments);
  geometry.translate(x, y, z);
  return paintGeometry(geometry, hex);
}

/** 统一为非索引几何后合并，确保顶点颜色与法线属性完整兼容。 */
function mergeAll(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = geometries.map((geometry) => {
    const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!nonIndexed.getAttribute('normal')) nonIndexed.computeVertexNormals();
    if (!nonIndexed.getAttribute('uv')) {
      const count = nonIndexed.getAttribute('position').count;
      nonIndexed.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (!nonIndexed.getAttribute('color')) {
      paintGeometry(nonIndexed, '#64727c');
    }
    return nonIndexed;
  });
  const merged = mergeGeometries(prepared, false);
  if (!merged) {
    throw new Error('marine layout composite geometry merge failed');
  }
  return merged;
}

/** 涂装岸桥（门吊）：海事橙红四腿门架 + 白机房 + 明黄前伸臂/小车 + 深灰配重。 */
function buildCraneGeometry(): THREE.BufferGeometry {
  const legOffset = 0.32;
  const legs: THREE.BufferGeometry[] = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    legs.push(unitBox(0.1, 0.95, 0.1, sx * legOffset, 0.475, sz * legOffset * 0.6, '#c63d2f'));
  }
  return mergeAll([
    ...legs,
    unitBox(0.86, 0.07, 0.5, 0, 0.99, 0, '#d84a38'),
    unitBox(0.66, 0.05, 0.08, 0.18, 1.06, 0, '#e3a62f'),
    unitBox(0.18, 0.1, 0.3, -0.36, 1.03, 0, '#36414a'),
    unitBox(0.22, 0.13, 0.24, -0.1, 1.07, 0, '#eef1f4'),
    unitBox(0.08, 0.07, 0.12, 0.28, 1.01, 0, '#f2c14e'),
  ]);
}

/** 多峰分形海岸岛屿：水际岩礁棕色 → 中坡植被暗青绿 → 峰顶岩灰分层着色。 */
function buildIslandGeometry(): THREE.BufferGeometry {
  const base = new THREE.ConeGeometry(0.74, 0.52, 18, 6);
  const sub1 = new THREE.ConeGeometry(0.48, 0.36, 14, 5);
  sub1.translate(0.32, 0, -0.2);
  const sub2 = new THREE.ConeGeometry(0.4, 0.28, 14, 5);
  sub2.translate(-0.3, 0, 0.26);

  const merged = mergeAll([base, sub1, sub2]);
  const pos = merged.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  const shore = new THREE.Color('#6a6254');
  const slope = new THREE.Color('#475c4a');
  const ridge = new THREE.Color('#7c878e');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 7.3 + z * 5.1) * Math.cos(z * 6.7 - x * 4.2);
    const radialScale = 1 + n * 0.11 * Math.max(0.2, 1 - y * 1.4);
    const ny = Math.max(-0.08, y + (y > 0.05 ? Math.abs(n) * 0.04 : 0));
    pos.setXYZ(i, x * radialScale, ny, z * radialScale);
    if (ny < 0.08) tmp.copy(shore);
    else if (ny < 0.24) tmp.copy(shore).lerp(slope, (ny - 0.08) / 0.16);
    else tmp.copy(slope).lerp(ridge, Math.min(1, (ny - 0.24) / 0.22));
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  merged.computeVertexNormals();
  return merged;
}

/** 码头：混凝土桥面 + 六桩 + 深色防撞护舷 + 明黄系缆柱。 */
function buildPierGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    unitBox(1, 0.12, 0.76, 0, 0.06, 0, '#9aa3aa'),
    unitBox(0.98, 0.06, 0.05, 0, 0.04, 0.39, '#2b343b'),
  ];
  for (const [sx, sz] of [[-0.36, -0.3], [0.36, -0.3], [-0.36, 0.3], [0.36, 0.3], [0, -0.3], [0, 0.3]] as const) {
    parts.push(unitCylinder(0.05, 0.05, 0.5, sx, -0.25, sz, 8, '#4e5861'));
  }
  for (const sx of [-0.35, 0, 0.35]) {
    parts.push(unitCylinder(0.03, 0.035, 0.08, sx, 0.16, 0.31, 8, '#e3a62f'));
  }
  return mergeAll(parts);
}

/** 储罐：白漆壳体 + 银灰穹顶 + 深钢基座环。 */
function buildTankGeometry(): THREE.BufferGeometry {
  const dome = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.translate(0, 0.7, 0);
  return mergeAll([
    unitCylinder(0.52, 0.52, 0.08, 0, 0.04, 0, 16, '#46525c'),
    unitCylinder(0.5, 0.5, 0.7, 0, 0.38, 0, 16, '#e2e6ea'),
    paintGeometry(dome, '#b8c2ca'),
  ]);
}

/** 航标浮标：海事红底座/桁架塔 + 白标牌 + 暖黄顶灯。 */
function buildBuoyGeometry(): THREE.BufferGeometry {
  const topMark = new THREE.SphereGeometry(0.13, 10, 8);
  topMark.translate(0, 1.8, 0);
  return mergeAll([
    unitCylinder(0.4, 0.48, 1.15, 0, 0.58, 0, 12, '#cf3e2e'),
    unitCylinder(0.28, 0.38, 0.25, 0, 1.18, 0, 10, '#eef1f4'),
    unitCylinder(0.045, 0.06, 0.72, 0, 1.5, 0, 6, '#cfd6dc'),
    paintGeometry(topMark, '#ffcf48'),
  ]);
}

/** 防波堤：堆石护面层 + 混凝土胸墙 + 抛石块点缀。 */
function buildBreakwaterGeometry(): THREE.BufferGeometry {
  const rockA = paintGeometry(new THREE.DodecahedronGeometry(0.08, 0), '#6d757c');
  rockA.translate(0.2, 1.25, 0);
  const rockB = paintGeometry(new THREE.DodecahedronGeometry(0.07, 0), '#5d656c');
  rockB.translate(-0.22, 1.22, 0.06);
  return mergeAll([
    unitBox(1, 0.7, 0.34, 0, 0.35, 0, '#5a636b'),
    unitBox(0.84, 0.45, 0.22, 0, 0.92, 0, '#9fa8af'),
    rockA,
    rockB,
  ]);
}

/** 海岸岩礁簇：暖灰褐色海蚀玄武岩与伴岩。 */
function buildRockGeometry(): THREE.BufferGeometry {
  const main = paintGeometry(new THREE.DodecahedronGeometry(1, 0), '#67645e');
  const companion = paintGeometry(new THREE.DodecahedronGeometry(0.58, 0), '#56544f');
  companion.translate(0.62, -0.1, 0.3);
  companion.scale(1, 0.72, 1);
  return mergeAll([main, companion]);
}

/** 极地多面体碎裂冰盘：雪白顶层 + 冰蓝下缘。 */
function buildIceFloeGeometry(): THREE.BufferGeometry {
  return mergeAll([
    unitCylinder(0.5, 0.56, 0.08, 0, 0.02, 0, 7, '#6eaed0'),
    unitCylinder(0.41, 0.49, 0.055, 0.08, 0.075, -0.04, 7, '#eef6fa'),
  ]);
}

/** 防波堤灯塔：深钢基础 + 红白分段塔身 + 深色灯笼栏 + 暖金发光灯室。 */
function buildLighthouseGeometry(): THREE.BufferGeometry {
  const lantern = new THREE.SphereGeometry(0.11, 10, 8);
  lantern.translate(0, 0.92, 0);
  return mergeAll([
    unitCylinder(0.26, 0.3, 0.14, 0, 0.07, 0, 12, '#4f5a63'),
    unitCylinder(0.16, 0.22, 0.28, 0, 0.26, 0, 12, '#e9edf0'),
    unitCylinder(0.13, 0.16, 0.26, 0, 0.52, 0, 12, '#cc3a2b'),
    unitCylinder(0.11, 0.13, 0.2, 0, 0.74, 0, 12, '#e9edf0'),
    unitCylinder(0.15, 0.15, 0.04, 0, 0.85, 0, 12, '#2d3740'),
    paintGeometry(lantern, '#ffd666'),
    unitCylinder(0.01, 0.14, 0.1, 0, 1.04, 0, 10, '#2d3740'),
  ]);
}

/** 港区彩色集装箱堆场阵列。 */
function buildContainerStackGeometry(): THREE.BufferGeometry {
  const palette = ['#c94032', '#26689e', '#327b56', '#d48b28', '#566470'];
  const boxes: THREE.BufferGeometry[] = [];
  let idx = 0;
  for (let row = -1; row <= 1; row += 1) {
    for (let bay = -1; bay <= 1; bay += 1) {
      const tiers = row === 0 ? 3 : 2;
      for (let tier = 0; tier < tiers; tier += 1) {
        boxes.push(unitBox(0.28, 0.07, 0.14, bay * 0.31, 0.035 + tier * 0.075, row * 0.17, palette[idx % palette.length]));
        idx += 1;
      }
    }
  }
  return mergeAll(boxes);
}

/** 挖泥排泥水上浮管：深钢主输泥管 + 等距高能见度橘红浮筒。 */
function buildPipelineFloatGeometry(): THREE.BufferGeometry {
  const pipe = new THREE.CylinderGeometry(0.035, 0.035, 1, 10);
  pipe.rotateZ(Math.PI / 2);
  pipe.translate(0, 0.02, 0);
  const parts: THREE.BufferGeometry[] = [paintGeometry(pipe, '#3d4750')];
  for (let i = -2; i <= 2; i += 1) {
    const pontoon = new THREE.CylinderGeometry(0.068, 0.068, 0.08, 10);
    pontoon.rotateZ(Math.PI / 2);
    pontoon.translate(i * 0.21, 0.02, 0);
    parts.push(paintGeometry(pontoon, '#ea5e24'));
  }
  return mergeAll(parts);
}

/** 远海守护/三用工作船剪影：深蓝船壳 + 红色水线 + 白色前倾驾驶楼 + 橙色后工作甲板。 */
function buildSupplyVesselGeometry(): THREE.BufferGeometry {
  return mergeAll([
    unitBox(0.92, 0.09, 0.24, 0, 0.02, 0, '#1f364d'),
    unitBox(0.94, 0.03, 0.24, 0, -0.02, 0, '#962f28'),
    unitBox(0.56, 0.02, 0.21, -0.14, 0.075, 0, '#cf6732'),
    unitBox(0.28, 0.14, 0.2, 0.24, 0.12, 0, '#eef1f4'),
    unitBox(0.2, 0.07, 0.18, 0.28, 0.22, 0, '#dce4ec'),
    unitBox(0.04, 0.1, 0.04, 0.26, 0.3, 0, '#5a6672'),
  ]);
}

/** 远海火炬标/水下井口标浮标。 */
function buildFlareBuoyGeometry(): THREE.BufferGeometry {
  const flame = new THREE.ConeGeometry(0.16, 0.38, 8);
  flame.translate(0, 1.92, 0);
  return mergeAll([
    unitCylinder(0.45, 0.55, 0.7, 0, 0.35, 0, 12, '#e2a32b'),
    unitCylinder(0.12, 0.22, 0.95, 0, 1.15, 0, 8, '#3f4a54'),
    unitCylinder(0.18, 0.18, 0.08, 0, 1.65, 0, 10, '#cf3e2e'),
    paintGeometry(flame, '#ff9838'),
  ]);
}

/** 极地平顶多层冰山：水线冰蓝陡壁 + 平缓雪白冰冠。 */
function buildTabularIcebergGeometry(): THREE.BufferGeometry {
  return mergeAll([
    unitCylinder(0.68, 0.78, 0.22, 0, 0.08, 0, 9, '#69acd0'),
    unitCylinder(0.56, 0.66, 0.12, -0.03, 0.24, 0.02, 9, '#c6e4f2'),
    unitCylinder(0.48, 0.54, 0.06, 0.02, 0.32, -0.02, 8, '#f2f8fc'),
  ]);
}

const COMPOSITE_GEOMETRY_BY_KIND: Record<MarineEnvironmentObject['kind'], () => THREE.BufferGeometry> = {
  buoy: buildBuoyGeometry,
  breakwater: buildBreakwaterGeometry,
  pier: buildPierGeometry,
  rock: buildRockGeometry,
  island: buildIslandGeometry,
  tank: buildTankGeometry,
  crane: buildCraneGeometry,
  'ice-floe': buildIceFloeGeometry,
  lighthouse: buildLighthouseGeometry,
  'container-stack': buildContainerStackGeometry,
  'pipeline-float': buildPipelineFloatGeometry,
  'supply-vessel': buildSupplyVesselGeometry,
  'flare-buoy': buildFlareBuoyGeometry,
  'tabular-iceberg': buildTabularIcebergGeometry,
};

const COMPOSITE_CACHE = new Map<string, THREE.BufferGeometry>();

function compositeGeometryFor(kind: MarineEnvironmentObject['kind']): THREE.BufferGeometry {
  let geometry = COMPOSITE_CACHE.get(kind);
  if (!geometry) {
    geometry = COMPOSITE_GEOMETRY_BY_KIND[kind]();
    COMPOSITE_CACHE.set(kind, geometry);
  }
  return geometry;
}

const NEAR_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.78,
  metalness: 0.08,
});
const FAR_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.9,
  metalness: 0.02,
});
const ICE_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.44,
  metalness: 0.04,
});

function materialFor(object: MarineEnvironmentObject): THREE.Material {
  if (object.kind === 'ice-floe' || object.kind === 'tabular-iceberg') return ICE_MATERIAL;
  return object.detail === 'near' ? NEAR_MATERIAL : FAR_MATERIAL;
}

/** 类别尺度映射：防波堤/码头沿用横向特征尺度约定，其余实体按比例尺缩放。 */
function instanceScaleFor(object: MarineEnvironmentObject): THREE.Vector3 {
  if (object.kind === 'breakwater') {
    return new THREE.Vector3(object.scale, 14, Math.max(24, object.scale * 0.18));
  }
  if (object.kind === 'pier') {
    return new THREE.Vector3(object.scale, 10, Math.max(8, object.scale * 0.3));
  }
  return new THREE.Vector3(object.scale, object.scale, object.scale);
}

function lodDistanceFor(object: MarineEnvironmentObject): number {
  return (object.detail === 'near' ? 900 : 4200) * Math.max(1, object.scale * 0.02);
}

function triangleCount(geometry: THREE.BufferGeometry): number {
  const position = geometry.getAttribute('position');
  if (!position) return 0;
  return (geometry.index ? geometry.index.count : position.count) / 3;
}

/** 近景复合轮廓与远景简化基元的三角形数（同一几何缓存）。 */
export function marineLayoutLevelTriangles(
  kind: MarineEnvironmentObject['kind'],
  level: 'composite' | 'simplified',
): number {
  const geometry = level === 'composite' ? compositeGeometryFor(kind) : simplifiedGeometryFor(kind);
  return triangleCount(geometry);
}

function EnvironmentObjectLod({ object }: { readonly object: MarineEnvironmentObject }) {
  const lod = useMemo(() => {
    const node = new THREE.LOD();
    const scale = instanceScaleFor(object);
    const composite = compositeGeometryFor(object.kind);
    const simplified = new THREE.Mesh(
      simplifiedGeometryFor(object.kind),
      materialFor(object),
    );
    simplified.scale.copy(scale);
    const detailed = new THREE.Mesh(composite, materialFor(object));
    detailed.scale.copy(scale);
    node.addLevel(detailed, 0);
    node.addLevel(simplified, lodDistanceFor(object));
    return node;
  }, [object]);
  useEffect(() => () => {
    // 复合几何共享缓存不释放；简化级基元随对象释放。
    lod.levels.slice(1).forEach((level) => (level.object as THREE.Mesh).geometry.dispose());
  }, [lod]);
  return (
    <primitive
      object={lod}
      position={[object.x, (object.y ?? 0) + (object.kind === 'ice-floe' ? 0.2 : 0), object.z]}
      rotation={[0, object.headingRad ?? 0, 0]}
      castShadow={object.detail === 'near'}
      receiveShadow={object.detail === 'near'}
    />
  );
}

/** 简化级几何（远景基元——LOD 第二级，同样附带顶点着色）。 */
function simplifiedGeometryFor(kind: MarineEnvironmentObject['kind']): THREE.BufferGeometry {
  switch (kind) {
    case 'buoy':
      return paintGeometry(new THREE.CylinderGeometry(0.4, 0.45, 1.6, 8), '#cf3e2e');
    case 'crane':
      return paintGeometry(new THREE.BoxGeometry(0.8, 1.1, 0.5), '#c63d2f');
    case 'island':
      return paintGeometry(new THREE.ConeGeometry(0.7, 0.5, 7), '#59685d');
    case 'pier':
      return paintGeometry(new THREE.BoxGeometry(1, 0.6, 0.76), '#8b959e');
    case 'tank':
      return paintGeometry(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), '#d6dde3');
    case 'rock':
      return paintGeometry(new THREE.DodecahedronGeometry(1, 0), '#625f59');
    case 'ice-floe':
      return paintGeometry(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 7), '#dbeff8');
    case 'breakwater':
      return paintGeometry(new THREE.BoxGeometry(1, 1.2, 0.3), '#69727a');
    case 'lighthouse':
      return paintGeometry(new THREE.CylinderGeometry(0.14, 0.24, 1.0, 8), '#d94d3a');
    case 'container-stack':
      return paintGeometry(new THREE.BoxGeometry(0.95, 0.22, 0.52), '#3b6a94');
    case 'pipeline-float':
      return paintGeometry(new THREE.BoxGeometry(1.0, 0.1, 0.12), '#ea5e24');
    case 'supply-vessel':
      return paintGeometry(new THREE.BoxGeometry(0.92, 0.18, 0.24), '#2c4863');
    case 'flare-buoy':
      return paintGeometry(new THREE.CylinderGeometry(0.25, 0.48, 1.6, 8), '#e2a32b');
    case 'tabular-iceberg':
      return paintGeometry(new THREE.CylinderGeometry(0.62, 0.76, 0.32, 8), '#a7d7ec');
    default:
      return paintGeometry(new THREE.BoxGeometry(1, 1, 1), '#64727c');
  }
}

function writeInstanceMatrices(
  mesh: THREE.InstancedMesh,
  objects: readonly MarineEnvironmentObject[],
  kind: MarineEnvironmentObject['kind'],
): void {
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  objects.forEach((object, index) => {
    rotation.setFromAxisAngle(up, object.headingRad ?? 0);
    matrix.compose(
      new THREE.Vector3(object.x, (object.y ?? 0) + (kind === 'ice-floe' ? 0.2 : 0), object.z),
      rotation,
      instanceScaleFor(object),
    );
    mesh.setMatrixAt(index, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

export function instanceLodDistanceMeters(object: MarineEnvironmentObject): number {
  return Math.max(600, object.scale * 30);
}

export function instanceKeepsCompositeDetail(
  distance: number,
  lodDistance: number,
  currentlySimplified: boolean,
): boolean {
  return currentlySimplified
    ? distance <= lodDistance * 0.85
    : distance <= lodDistance * 1.15;
}

const INSTANCE_REBUCKET_INTERVAL_SECONDS = 0.25;

function EnvironmentObjectInstances({
  objects,
  kind,
}: {
  readonly objects: readonly MarineEnvironmentObject[];
  readonly kind: MarineEnvironmentObject['kind'];
}) {
  const material = useMemo(() => materialFor(objects[0]), [objects]);
  const compositeRef = useRef<THREE.InstancedMesh>(null);
  const simplifiedRef = useRef<THREE.InstancedMesh>(null);
  const camera = useThree((state) => state.camera);
  const stateRef = useRef({
    lastRebucketSeconds: Number.NaN,
    simplifiedIds: new Set<string>(),
  });

  useFrame(() => {
    const composite = compositeRef.current;
    const simplified = simplifiedRef.current;
    if (!composite && !simplified) return;
    const now = performance.now() / 1000;
    const state = stateRef.current;
    if (
      !Number.isNaN(state.lastRebucketSeconds) &&
      now - state.lastRebucketSeconds < INSTANCE_REBUCKET_INTERVAL_SECONDS
    ) {
      return;
    }
    state.lastRebucketSeconds = now;
    const compositeObjects: MarineEnvironmentObject[] = [];
    const simplifiedObjects: MarineEnvironmentObject[] = [];
    for (const object of objects) {
      const distance = Math.hypot(object.x - camera.position.x, object.z - camera.position.z);
      const lodDistance = instanceLodDistanceMeters(object);
      const isComposite = instanceKeepsCompositeDetail(
        distance,
        lodDistance,
        state.simplifiedIds.has(object.id),
      );
      if (isComposite) state.simplifiedIds.delete(object.id);
      else state.simplifiedIds.add(object.id);
      (isComposite ? compositeObjects : simplifiedObjects).push(object);
    }
    const writeBatch = (mesh: THREE.InstancedMesh | null, batch: MarineEnvironmentObject[]) => {
      if (!mesh) return;
      if (batch.length === 0) {
        mesh.count = 0;
        return;
      }
      writeInstanceMatrices(mesh, batch, kind);
      mesh.count = batch.length;
      mesh.computeBoundingSphere();
    };
    writeBatch(composite, compositeObjects);
    writeBatch(simplified, simplifiedObjects);
  });

  const compositeGeometry = useMemo(() => compositeGeometryFor(kind), [kind]);
  const simplifiedGeometry = useMemo(() => simplifiedGeometryFor(kind), [kind]);
  useEffect(() => () => { simplifiedGeometry.dispose(); }, [simplifiedGeometry]);

  return (
    <>
      <instancedMesh
        ref={compositeRef}
        args={[compositeGeometry, material, objects.length]}
        castShadow={objects[0].detail === 'near'}
        receiveShadow={objects[0].detail === 'near'}
      />
      <instancedMesh
        ref={simplifiedRef}
        args={[simplifiedGeometry, material, objects.length]}
        castShadow={false}
        receiveShadow={false}
      />
    </>
  );
}

export interface MarineSceneLayoutProps {
  readonly layoutId?: MarineSceneLayoutId;
  readonly iceCoverageOverride?: () => number;
}

export function marineLayoutSedimentPlume(layoutId?: MarineSceneLayoutId) {
  return layoutId ? MARINE_SCENE_LAYOUTS[layoutId].sedimentPlume ?? null : null;
}

const INSTANCING_THRESHOLD = 2;

export function MarineSceneLayoutObjects({ layoutId, iceCoverageOverride }: MarineSceneLayoutProps) {
  const layout = layoutId ? MARINE_SCENE_LAYOUTS[layoutId] : null;
  const gl = useThree((state) => state.gl);
  const grouped = useMemo(() => {
    if (!layout) return null;
    const coverage = iceCoverageOverride?.() ?? layout.iceCoverage ?? 1;
    const objects = layout.objects.filter((object) => {
      if (object.kind !== 'ice-floe') return true;
      const index = layout.objects.filter((item) => item.kind === 'ice-floe').indexOf(object);
      const visibleCount = Math.ceil(
        layout.objects.filter((item) => item.kind === 'ice-floe').length * Math.min(Math.max(coverage, 0), 1),
      );
      return index < visibleCount;
    });
    const byKind = new Map<MarineEnvironmentObject['kind'], MarineEnvironmentObject[]>();
    for (const object of objects) {
      const bucket = byKind.get(object.kind) ?? [];
      bucket.push(object);
      byKind.set(object.kind, bucket);
    }
    const instanced: Array<[MarineEnvironmentObject['kind'], MarineEnvironmentObject[]]> = [];
    const individual: MarineEnvironmentObject[] = [];
    for (const [kind, bucket] of byKind) {
      if (bucket.length >= INSTANCING_THRESHOLD) instanced.push([kind, bucket]);
      else individual.push(...bucket);
    }
    return { instanced, individual };
  }, [layout, iceCoverageOverride]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!new URLSearchParams(window.location.search).has('qa', 'marine-layout')) return;
    window.__marineLayoutStats = {
      layoutId: layoutId ?? null,
      instancedKinds: grouped ? grouped.instanced.map(([kind, bucket]) => ({ kind, count: bucket.length })) : [],
      individualObjects: grouped ? grouped.individual.length : 0,
      rendererDrawCalls: 0,
    };
    return () => {
      delete window.__marineLayoutStats;
    };
  }, [layoutId, grouped]);
  useFrame(() => {
    if (typeof window === 'undefined' || !window.__marineLayoutStats) return;
    window.__marineLayoutStats.rendererDrawCalls = gl.info.render.calls;
  });

  if (!layout || !grouped) return null;
  return (
    <group name="marine-layout">
      {grouped.instanced.map(([kind, bucket]) => (
        <EnvironmentObjectInstances key={kind} kind={kind} objects={bucket} />
      ))}
      {grouped.individual.map((object) => (
        <EnvironmentObjectLod key={object.id} object={object} />
      ))}
    </group>
  );
}

declare global {
  interface Window {
    __marineLayoutStats?: {
      readonly layoutId: MarineSceneLayoutId | null;
      readonly instancedKinds: ReadonlyArray<{ readonly kind: string; readonly count: number }>;
      readonly individualObjects: number;
      rendererDrawCalls: number;
    };
  }
}
