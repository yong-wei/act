'use client';

import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';

const ICE_TRANSFORM = new THREE.Object3D();
const ICE_BASIS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const ICE_INVERSE_BASIS = ICE_BASIS.clone().invert();

function applySnowBlueVertexColors(geometry: THREE.BufferGeometry, topYThreshold: number): THREE.BufferGeometry {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const snow = new THREE.Color('#f0f7fc');
  const iceMid = new THREE.Color('#9cd0e6');
  const iceEdge = new THREE.Color('#4a92b8');
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const ny = nor ? nor.getY(i) : 0;
    if (ny > 0.55 || y > topYThreshold) {
      tmp.copy(snow).lerp(iceMid, ny > 0.55 ? 0.08 : 0.35);
    } else if (y > -topYThreshold * 0.25) {
      tmp.copy(iceMid).lerp(iceEdge, 0.45);
    } else {
      tmp.copy(iceEdge);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建雪顶蓝缘斜切棱柱冰盘几何（归一化单位 [-0.5..0.5]，通过实例矩阵缩放）。
 */
function buildFracturedIceFloeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const sides = 7;
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const r = 0.52 * (0.86 + 0.14 * Math.sin(i * 2.3 + 0.7));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.06,
    bevelSegments: 2,
    steps: 1,
  });
  extrude.rotateX(-Math.PI / 2);
  extrude.translate(0, -0.36, 0);
  return applySnowBlueVertexColors(extrude, 0.28);
}

/**
 * 构建平整海冰前沿带（保留雪白顶盖与冰蓝色碎裂侧面斜面）。
 */
function buildIceSheetBandGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1, 2, 1, 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  const pos = nonIndexed.getAttribute('position');
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    if (y > 0.4) {
      // 顶面轻微收缩形成冰脊斜肩
      pos.setX(i, pos.getX(i) * 0.96);
      pos.setZ(i, pos.getZ(i) * 0.96);
    }
  }
  return applySnowBlueVertexColors(nonIndexed, 0.3);
}

type IceSceneSnapshot = {
  thicknessM: number;
  fronts: number[];
  floeData: number[];
};

function isIceSceneUnchanged(
  prev: IceSceneSnapshot | null,
  scene: NonNullable<VesselSessionFrame['iceScene']>,
): boolean {
  if (!prev) return false;
  if (prev.thicknessM !== scene.thicknessM) return false;
  if (prev.fronts.length !== scene.frontsNorthM.length) return false;
  if (prev.floeData.length !== scene.floes.length * 9) return false;
  for (let i = 0; i < prev.fronts.length; i += 1) {
    if (prev.fronts[i] !== scene.frontsNorthM[i]) return false;
  }
  for (let i = 0; i < scene.floes.length; i += 1) {
    const f = scene.floes[i]!;
    const base = i * 9;
    if (
      prev.floeData[base] !== f.positionNed[0] ||
      prev.floeData[base + 1] !== f.positionNed[1] ||
      prev.floeData[base + 2] !== f.positionNed[2] ||
      prev.floeData[base + 3] !== f.quaternion[0] ||
      prev.floeData[base + 4] !== f.quaternion[1] ||
      prev.floeData[base + 5] !== f.quaternion[2] ||
      prev.floeData[base + 6] !== f.quaternion[3] ||
      prev.floeData[base + 7] !== f.lengthM ||
      prev.floeData[base + 8] !== f.widthM
    ) {
      return false;
    }
  }
  return true;
}

/** 场景只投影原生冰缘和浮冰位姿（纯视觉碎裂海冰升级，零物理力副作用）。 */
export const IceContactField = memo(function IceContactField({ scene }: { scene: VesselSessionFrame['iceScene'] }) {
  const sheet = useRef<THREE.InstancedMesh>(null);
  const floes = useRef<THREE.InstancedMesh>(null);
  const lastSnapshotRef = useRef<IceSceneSnapshot | null>(null);
  const sheetGeometry = useMemo(() => buildIceSheetBandGeometry(), []);
  const floeGeometry = useMemo(() => buildFracturedIceFloeGeometry(), []);

  useEffect(() => () => {
    sheetGeometry.dispose();
    floeGeometry.dispose();
  }, [sheetGeometry, floeGeometry]);

  useEffect(() => {
    if (!scene) {
      lastSnapshotRef.current = null;
      return;
    }
    if (!sheet.current || !floes.current) return;
    if (isIceSceneUnchanged(lastSnapshotRef.current, scene)) return;

    const frontsCount = Math.min(scene.frontsNorthM.length, 128);
    const bandWidth = frontsCount > 0 ? 120 / scene.frontsNorthM.length : 120;
    for (let index = 0; index < frontsCount; index += 1) {
      const front = scene.frontsNorthM[index]!;
      const length = Math.max(0, 700 - front);
      ICE_TRANSFORM.position.set(front + length / 2, .1 - scene.thicknessM / 2, -60 + (index + .5) * bandWidth);
      ICE_TRANSFORM.quaternion.identity();
      ICE_TRANSFORM.scale.set(length, scene.thicknessM, bandWidth * .99);
      ICE_TRANSFORM.updateMatrix();
      sheet.current.setMatrixAt(index, ICE_TRANSFORM.matrix);
    }
    sheet.current.count = frontsCount;
    sheet.current.instanceMatrix.needsUpdate = true;

    const floesCount = Math.min(scene.floes.length, 128);
    for (let index = 0; index < floesCount; index += 1) {
      const floe = scene.floes[index]!;
      ICE_TRANSFORM.position.set(floe.positionNed[0], -floe.positionNed[2], floe.positionNed[1]);
      ICE_TRANSFORM.quaternion.set(floe.quaternion[1], floe.quaternion[2], floe.quaternion[3], floe.quaternion[0]);
      ICE_TRANSFORM.quaternion.premultiply(ICE_BASIS).multiply(ICE_INVERSE_BASIS);
      ICE_TRANSFORM.scale.set(floe.lengthM, scene.thicknessM, floe.widthM);
      ICE_TRANSFORM.updateMatrix();
      floes.current.setMatrixAt(index, ICE_TRANSFORM.matrix);
    }
    floes.current.count = floesCount;
    floes.current.instanceMatrix.needsUpdate = true;

    const floeData = new Array<number>(scene.floes.length * 9);
    for (let i = 0; i < scene.floes.length; i += 1) {
      const f = scene.floes[i]!;
      const base = i * 9;
      floeData[base] = f.positionNed[0];
      floeData[base + 1] = f.positionNed[1];
      floeData[base + 2] = f.positionNed[2];
      floeData[base + 3] = f.quaternion[0];
      floeData[base + 4] = f.quaternion[1];
      floeData[base + 5] = f.quaternion[2];
      floeData[base + 6] = f.quaternion[3];
      floeData[base + 7] = f.lengthM;
      floeData[base + 8] = f.widthM;
    }
    lastSnapshotRef.current = {
      thicknessM: scene.thicknessM,
      fronts: scene.frontsNorthM.slice(),
      floeData,
    };
  }, [scene]);

  if (!scene) return null;
  return (
    <group name="physical-ice-field">
      <instancedMesh ref={sheet} args={[sheetGeometry, undefined, 128]} frustumCulled={false} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.48} metalness={0.03} />
      </instancedMesh>
      <instancedMesh ref={floes} args={[floeGeometry, undefined, 128]} frustumCulled={false} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.05} />
      </instancedMesh>
    </group>
  );
});
