'use client';

/**
 * 贴水折线：线状覆盖层（航迹/期望航线/实际路径）随 Gerstner 波面逐点抬升，
 * 不再固定在水平面上被涌浪淹没（ADR：贴水航迹）。与尾迹共用同一 CPU 波面采样语义。
 */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Line2NodeMaterial } from 'three/webgpu';
import { Line2 as NodeLine2 } from 'three/addons/lines/webgpu/Line2.js';
import { Line2 as LegacyLine2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

import { useMarineFrameRunner, useMarineVisualTime } from '../frame/marine-frame-provider';
import { useSceneQuality } from '../quality';
import {
  createNearFieldSurfaceQuery,
  DEFAULT_GERSTNER_SEA_STATE,
  gerstnerAmplitudeScale,
  GERSTNER_WATER_BASE_Y,
} from '../water';

export interface WaterHuggingLineProps {
  /** 世界 XZ 顶点序列（顺序即连线顺序）。 */
  readonly points: readonly { readonly x: number; readonly z: number }[];
  readonly color: string;
  readonly lineWidth?: number;
  readonly dashed?: boolean;
  readonly dashSize?: number;
  readonly gapSize?: number;
  readonly opacity?: number;
  readonly transparent?: boolean;
  /** 波面以上的抬升量（米），避免与水面共面闪烁。 */
  readonly epsilon?: number;
  /** 水面网格跟随原点（舰位）采样：提供后按与可见水面同一坐标基准抬升。 */
  readonly waterOriginSampler?: () => { readonly x: number; readonly z: number };
}

const INITIAL_LINE_SEGMENT_CAPACITY = 256;

interface PreallocatedLineGeometry {
  geometry: LineGeometry;
  capacity: number;
  positionsBuffer: THREE.InstancedInterleavedBuffer;
  distancesBuffer: THREE.InstancedInterleavedBuffer;
}

function createPreallocatedLineGeometry(capacity: number): PreallocatedLineGeometry {
  const geometry = new LineGeometry();
  const positionsBuffer = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * 6), 6, 1);
  geometry.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(positionsBuffer, 3, 0));
  geometry.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(positionsBuffer, 3, 3));
  const distancesBuffer = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * 2), 2, 1);
  geometry.setAttribute('instanceDistanceStart', new THREE.InterleavedBufferAttribute(distancesBuffer, 1, 0));
  geometry.setAttribute('instanceDistanceEnd', new THREE.InterleavedBufferAttribute(distancesBuffer, 1, 1));
  geometry.instanceCount = 0;
  return { geometry, capacity, positionsBuffer, distancesBuffer };
}

function writePreallocatedLineGeometry(
  line: NodeLine2 | LegacyLine2,
  store: PreallocatedLineGeometry,
  coords: Float32Array,
  vertexCount: number,
  recomputeDistances: boolean,
): PreallocatedLineGeometry {
  const segmentCount = vertexCount - 1;
  let activeStore = store;
  if (segmentCount > store.capacity) {
    // Three.js r184 RenderObject 依赖 geometry 替换来重新绑定扩容量后的 InterleavedBuffer。
    const nextCapacity = Math.max(segmentCount, store.capacity * 2);
    activeStore = createPreallocatedLineGeometry(nextCapacity);
    line.geometry = activeStore.geometry;
    store.geometry.dispose();
  }

  const posTarget = activeStore.positionsBuffer.array as Float32Array;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < segmentCount; i += 1) {
    const src = i * 3;
    const dst = i * 6;
    const x0 = coords[src];
    const y0 = coords[src + 1];
    const z0 = coords[src + 2];
    const x1 = coords[src + 3];
    const y1 = coords[src + 4];
    const z1 = coords[src + 5];
    posTarget[dst] = x0;
    posTarget[dst + 1] = y0;
    posTarget[dst + 2] = z0;
    posTarget[dst + 3] = x1;
    posTarget[dst + 4] = y1;
    posTarget[dst + 5] = z1;
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (z0 < minZ) minZ = z0;
    if (x0 > maxX) maxX = x0;
    if (y0 > maxY) maxY = y0;
    if (z0 > maxZ) maxZ = z0;
  }
  const lastSrc = segmentCount * 3;
  const lx = coords[lastSrc];
  const ly = coords[lastSrc + 1];
  const lz = coords[lastSrc + 2];
  if (lx < minX) minX = lx;
  if (ly < minY) minY = ly;
  if (lz < minZ) minZ = lz;
  if (lx > maxX) maxX = lx;
  if (ly > maxY) maxY = ly;
  if (lz > maxZ) maxZ = lz;

  activeStore.positionsBuffer.needsUpdate = true;
  activeStore.geometry.instanceCount = segmentCount;

  if (recomputeDistances) {
    const distTarget = activeStore.distancesBuffer.array as Float32Array;
    for (let i = 0, j = 0; i < segmentCount; i += 1, j += 2) {
      const dst = i * 6;
      const dx = posTarget[dst + 3] - posTarget[dst];
      const dy = posTarget[dst + 4] - posTarget[dst + 1];
      const dz = posTarget[dst + 5] - posTarget[dst + 2];
      distTarget[j] = j === 0 ? 0 : distTarget[j - 1];
      distTarget[j + 1] = distTarget[j] + Math.hypot(dx, dy, dz);
    }
    activeStore.distancesBuffer.needsUpdate = true;
  }

  activeStore.geometry.boundingBox ??= new THREE.Box3();
  activeStore.geometry.boundingBox.min.set(minX, minY, minZ);
  activeStore.geometry.boundingBox.max.set(maxX, maxY, maxZ);
  activeStore.geometry.boundingSphere ??= new THREE.Sphere();
  activeStore.geometry.boundingBox.getBoundingSphere(activeStore.geometry.boundingSphere);
  return activeStore;
}

/** 顶点经 Gerstner 采样贴波面的折线；低档抽稀采样，预分配 GPU 缓冲原地更新避免 React 重渲染与绑定失效。 */
export function WaterHuggingLine({
  points,
  color,
  lineWidth = 2,
  dashed = false,
  dashSize = 1,
  gapSize = 1,
  opacity = 1,
  transparent = false,
  epsilon = 0.3,
  waterOriginSampler,
}: WaterHuggingLineProps) {
  const { params } = useSceneQuality();
  const renderer = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const isNodeRenderer = 'isWebGPURenderer' in renderer;
  const frameCountRef = useRef(0);
  const lastPointsRef = useRef<readonly { readonly x: number; readonly z: number }[] | null>(null);
  const lastVertexCountRef = useRef(0);
  const lastDashedRef = useRef(dashed);
  const coordsRef = useRef<Float32Array>(new Float32Array(0));
  const marineVisualTime = useMarineVisualTime();
  // 水面原点（二轮复审）：显式采样器 > 海洋帧 renderOrigin（跟船水面网格）> 世界原点。
  const marineFrame = useMarineFrameRunner();

  const nodeBundle = useMemo(() => {
    if (!isNodeRenderer) return null;
    const store = createPreallocatedLineGeometry(INITIAL_LINE_SEGMENT_CAPACITY);
    const material = new Line2NodeMaterial({
      color,
      linewidth: lineWidth,
      dashed,
      dashSize,
      gapSize,
      opacity,
      transparent,
    });
    const line = new NodeLine2(store.geometry, material);
    line.name = 'marine-trail';
    line.visible = false;
    return { line, store, material };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNodeRenderer]);

  const legacyBundle = useMemo(() => {
    if (isNodeRenderer) return null;
    const store = createPreallocatedLineGeometry(INITIAL_LINE_SEGMENT_CAPACITY);
    const material = new LineMaterial({
      color,
      linewidth: lineWidth,
      dashed,
      dashSize,
      gapSize,
      opacity,
      transparent,
      resolution: new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
    });
    const line = new LegacyLine2(store.geometry, material);
    line.name = 'marine-trail';
    line.visible = false;
    return { line, store, material };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNodeRenderer]);

  useEffect(() => {
    if (nodeBundle) {
      nodeBundle.material.color.set(color);
      nodeBundle.material.linewidth = lineWidth;
      nodeBundle.material.dashed = dashed;
      nodeBundle.material.dashSize = dashSize;
      nodeBundle.material.gapSize = gapSize;
      nodeBundle.material.opacity = opacity;
      nodeBundle.material.transparent = transparent;
    }
    if (legacyBundle) {
      legacyBundle.material.color.set(color);
      legacyBundle.material.linewidth = lineWidth;
      legacyBundle.material.dashed = dashed;
      legacyBundle.material.dashSize = dashSize;
      legacyBundle.material.gapSize = gapSize;
      legacyBundle.material.opacity = opacity;
      legacyBundle.material.transparent = transparent;
      legacyBundle.material.resolution.set(Math.max(1, size.width), Math.max(1, size.height));
      if (dashed) {
        legacyBundle.material.defines.USE_DASH = '';
      } else {
        delete legacyBundle.material.defines.USE_DASH;
      }
      legacyBundle.material.needsUpdate = true;
    }
  }, [nodeBundle, legacyBundle, color, lineWidth, dashed, dashSize, gapSize, opacity, transparent, size.width, size.height]);

  useEffect(() => () => {
    nodeBundle?.store.geometry.dispose();
    nodeBundle?.material.dispose();
    legacyBundle?.store.geometry.dispose();
    legacyBundle?.material.dispose();
  }, [nodeBundle, legacyBundle]);

  useFrame((frameState, delta) => {
    const activeLine = nodeBundle?.line ?? legacyBundle?.line;
    if (!activeLine) return;
    if (points.length < 2) {
      activeLine.visible = false;
      lastPointsRef.current = points;
      return;
    }
    frameCountRef.current += 1;
    const pointsChanged = lastPointsRef.current !== points;
    if (!pointsChanged && frameCountRef.current % 10 !== 0) return;
    lastPointsRef.current = points;

    const time = marineVisualTime(frameState, delta);
    const origin = waterOriginSampler?.() ?? marineFrame?.latest()?.renderOrigin ?? { x: 0, z: 0 };
    const amplitudeScale = gerstnerAmplitudeScale(DEFAULT_GERSTNER_SEA_STATE);
    const stride = params.waterTier === 'low' ? 2 : 1;
    // 贴水线取近场可见曲面（#2098）：零 GPU 读回解析波高，长轨迹自动抽稀控顶点数。
    const query = createNearFieldSurfaceQuery(amplitudeScale, origin.x, origin.z, time);
    const decimateStep = points.length > 240 ? Math.ceil(points.length / 200) : 1;

    let vertexCount = 0;
    for (let idx = 0; idx < points.length; idx += 1) {
      if (decimateStep > 1 && idx !== 0 && idx !== points.length - 1 && idx % decimateStep !== 0) continue;
      vertexCount += 1;
    }
    if (vertexCount < 2) {
      activeLine.visible = false;
      return;
    }

    const neededLength = vertexCount * 3;
    if (coordsRef.current.length < neededLength) {
      coordsRef.current = new Float32Array(Math.max(neededLength, 256 * 3));
    }
    const coords = coordsRef.current;

    let lastY = GERSTNER_WATER_BASE_Y + epsilon;
    let outIdx = 0;
    for (let idx = 0; idx < points.length; idx += 1) {
      if (decimateStep > 1 && idx !== 0 && idx !== points.length - 1 && idx % decimateStep !== 0) continue;
      const point = points[idx]!;
      if (outIdx % stride === 0) {
        lastY = query.heightAt(point.x, point.z) + epsilon;
      }
      const dst = outIdx * 3;
      coords[dst] = point.x;
      coords[dst + 1] = lastY;
      coords[dst + 2] = point.z;
      outIdx += 1;
    }

    const countChanged = vertexCount !== lastVertexCountRef.current;
    const dashedToggled = dashed && !lastDashedRef.current;
    const recomputeDistances = dashed && (pointsChanged || countChanged || dashedToggled);
    lastVertexCountRef.current = vertexCount;
    lastDashedRef.current = dashed;

    if (nodeBundle) {
      nodeBundle.store = writePreallocatedLineGeometry(
        nodeBundle.line,
        nodeBundle.store,
        coords,
        vertexCount,
        recomputeDistances,
      );
      nodeBundle.line.visible = true;
    } else if (legacyBundle) {
      legacyBundle.store = writePreallocatedLineGeometry(
        legacyBundle.line,
        legacyBundle.store,
        coords,
        vertexCount,
        recomputeDistances,
      );
      legacyBundle.line.visible = true;
    }
  });

  const activeLine = nodeBundle?.line ?? legacyBundle?.line;
  if (!activeLine) return null;
  return <primitive object={activeLine} />;
}
