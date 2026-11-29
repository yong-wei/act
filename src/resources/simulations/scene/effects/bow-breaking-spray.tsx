'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useSceneEnvironment } from '../environment/environment-state';
import { useMarineVisualTime } from '../frame/marine-frame-provider';
import type { QualityTierId } from '../quality/quality-tiers';

interface SprayParticleSeed {
  readonly phaseOffset: number;
  readonly sideSign: 1 | -1;
  readonly bowSpreadZ: number;
  readonly speedRatio: number;
  readonly outwardAngle: number;
  readonly verticalLift: number;
  readonly baseScale: number;
  readonly spin: number;
}

const COUNT_BY_TIER: Record<QualityTierId, number> = {
  high: 160,
  medium: 96,
  low: 48,
};

function deterministicHash(index: number, salt: number): number {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createBowSheetGeometry(sideSign: 1 | -1, lengthMeters: number, beamMeters: number): THREE.BufferGeometry {
  const cols = 14;
  const rows = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const bowTipZ = lengthMeters * 0.46;
  const aftSpan = Math.min(34, lengthMeters * 0.19);
  const hullOffset = Math.max(0.7, beamMeters * 0.08);
  const flareOut = Math.max(3.4, beamMeters * 0.24);

  for (let r = 0; r <= rows; r += 1) {
    const v = r / rows;
    // 从水线跃起成拱，向外侧翻卷后再落回水面
    const archHeight = Math.sin(v * Math.PI) * 1.15 - Math.pow(v, 2.2) * 0.32;
    const latStep = Math.pow(v, 0.82) * flareOut;
    for (let c = 0; c <= cols; c += 1) {
      const u = c / cols;
      const z = bowTipZ - u * aftSpan;
      const hullFlare = Math.pow(u, 0.72) * (beamMeters * 0.34);
      const x = sideSign * (hullOffset + hullFlare + latStep * (0.45 + u * 0.75));
      const crestTaper = Math.sin(u * Math.PI * 0.92 + 0.14);
      const y = Math.max(-0.25, archHeight * crestTaper);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createFoamSheetTexture(): THREE.DataTexture {
  const width = 128;
  const height = 64;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const vFade = Math.sin(v * Math.PI);
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const uFade = Math.sin(u * Math.PI);
      const ripple =
        0.55 +
        0.25 * Math.sin(u * Math.PI * 10 + v * 6.0) +
        0.2 * Math.cos(u * Math.PI * 18 - v * 11.0);
      const alpha = Math.max(0, Math.min(255, Math.round(vFade * uFade * ripple * 235)));
      const idx = (y * width + x) * 4;
      data[idx] = 242;
      data[idx + 1] = 250;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * 船首 3D 立体破浪白浪：
 * - 左右舷船首肩部弧形跃起翻卷水幕（纯代码 BufferGeometry + 程序化纹理，兼容 WebGPU/WebGL2）
 * - 抛物线飞溅白浪粒子群（单 InstancedMesh、零每帧堆分配、随航速与波高跃出水面）
 * 挂载在 `marine-bow-spray` 组下，自动避开平面反射递归，且在停泊/关闭尾迹时零开销隐藏。
 */
export function BowBreakingSpray({
  tier,
  vesselLengthMeters,
  vesselBeamMeters,
  positionSampler,
  shipHeadingSampler,
  worldSpeedSampler,
  advancingSampler,
  waveHsMeters = 0,
  sunIllumination = 1,
}: {
  readonly tier: QualityTierId;
  readonly vesselLengthMeters: number;
  readonly vesselBeamMeters: number;
  readonly positionSampler: () => { readonly x: number; readonly z: number };
  readonly shipHeadingSampler: () => number;
  readonly worldSpeedSampler: () => number;
  readonly advancingSampler?: () => boolean;
  readonly waveHsMeters?: number;
  readonly sunIllumination?: number;
}) {
  const { wakeVisible } = useSceneEnvironment();
  const scene = useThree((state) => state.scene);
  const visualTime = useMarineVisualTime();
  const groupRef = useRef<THREE.Group>(null);
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const portSheetRef = useRef<THREE.Mesh>(null);
  const stbdSheetRef = useRef<THREE.Mesh>(null);

  const count = COUNT_BY_TIER[tier];
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const seeds = useMemo<readonly SprayParticleSeed[]>(() => {
    return Array.from({ length: count }, (_, i) => ({
      phaseOffset: deterministicHash(i, 1),
      sideSign: i % 2 === 0 ? 1 : -1,
      bowSpreadZ: (deterministicHash(i, 2) - 0.18) * Math.min(28, vesselLengthMeters * 0.13),
      speedRatio: 0.72 + deterministicHash(i, 3) * 0.58,
      outwardAngle: 0.25 + deterministicHash(i, 4) * 0.55,
      verticalLift: 0.7 + deterministicHash(i, 5) * 0.85,
      baseScale: 0.52 + deterministicHash(i, 6) * 0.88,
      spin: deterministicHash(i, 7) * Math.PI * 2,
    }));
  }, [count, vesselLengthMeters]);

  const {
    sprayGeometry,
    sprayMaterial,
    portSheetGeometry,
    stbdSheetGeometry,
    sheetTexture,
    sheetMaterial,
  } = useMemo(() => {
    const sGeo = new THREE.IcosahedronGeometry(0.58, 1);
    const sMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    const pGeo = createBowSheetGeometry(1, vesselLengthMeters, vesselBeamMeters);
    const bGeo = createBowSheetGeometry(-1, vesselLengthMeters, vesselBeamMeters);
    const tex = createFoamSheetTexture();
    const shMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    return {
      sprayGeometry: sGeo,
      sprayMaterial: sMat,
      portSheetGeometry: pGeo,
      stbdSheetGeometry: bGeo,
      sheetTexture: tex,
      sheetMaterial: shMat,
    };
  }, [vesselLengthMeters, vesselBeamMeters]);

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    tmpColor.setRGB(0.92, 0.97, 1.0);
    for (let i = 0; i < count; i += 1) {
      dummy.position.set(0, -100, 0);
      dummy.scale.set(0.01, 0.01, 0.01);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, dummy, tmpColor]);

  useEffect(() => {
    return () => {
      sprayGeometry.dispose();
      sprayMaterial.dispose();
      portSheetGeometry.dispose();
      stbdSheetGeometry.dispose();
      sheetTexture.dispose();
      sheetMaterial.dispose();
    };
  }, [sprayGeometry, sprayMaterial, portSheetGeometry, stbdSheetGeometry, sheetTexture, sheetMaterial]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = instancedRef.current;
    if (!group || !mesh) return;

    const advancing = advancingSampler ? advancingSampler() : true;
    const speed = advancing ? Math.abs(worldSpeedSampler()) : 0;
    if (!wakeVisible || speed < 0.45) {
      group.visible = false;
      return;
    }
    group.visible = true;

    const time = visualTime(state, delta);
    const pos = positionSampler();
    const headingSceneRad = shipHeadingSampler();
    const bowTipZ = vesselLengthMeters * 0.46;
    const bowWorldX = pos.x + Math.sin(headingSceneRad) * bowTipZ;
    const bowWorldZ = pos.z + Math.cos(headingSceneRad) * bowTipZ;
    const waterY = waveHsMeters <= 0.05
      ? -1.0
      : (scene.userData.marineSurfaceSampling?.heightAt(bowWorldX, bowWorldZ) ?? -1.0);

    group.position.set(pos.x, waterY, pos.z);
    group.rotation.set(0, headingSceneRad, 0);

    const speedFactor = Math.min(1.65, Math.max(0.15, (speed - 0.35) / 7.5));
    const waveBoost = 1 + Math.min(0.85, Math.max(0, waveHsMeters) * 0.32);
    const crestLiftScale = speedFactor * waveBoost;
    const sheetScaleY = 0.7 + crestLiftScale * 1.95;

    if (portSheetRef.current && stbdSheetRef.current) {
      portSheetRef.current.scale.set(1, sheetScaleY, 1);
      stbdSheetRef.current.scale.set(1, sheetScaleY, 1);
      sheetMaterial.opacity = Math.min(0.78, 0.22 + speedFactor * 0.44) * Math.min(1.15, Math.max(0.55, sunIllumination));
      sheetTexture.offset.x = (time * (0.35 + speedFactor * 0.45)) % 1;
    }

    const cycleRate = 0.85 + speedFactor * 0.55;
    const lightTint = Math.min(1.05, Math.max(0.45, sunIllumination));
    const beamHalf = Math.max(2.5, vesselBeamMeters * 0.16);

    for (let i = 0; i < count; i += 1) {
      const seed = seeds[i];
      const life = (time * cycleRate + seed.phaseOffset) % 1;
      const age = life * 1.12;
      const vUp = (3.4 + speed * 0.48) * seed.verticalLift * waveBoost;
      const y = vUp * age - 0.5 * 9.81 * age * age;

      if (y < -0.45) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const spreadSpeed = (3.2 + speed * 0.55) * seed.speedRatio;
      const x =
        seed.sideSign * (beamHalf * 0.45 + Math.abs(seed.bowSpreadZ) * 0.22 + spreadSpeed * Math.sin(seed.outwardAngle) * age);
      const z = bowTipZ - seed.bowSpreadZ - spreadSpeed * Math.cos(seed.outwardAngle) * age * 1.45;

      const envelope = Math.sin(Math.min(1, life) * Math.PI);
      const size = seed.baseScale * (0.45 + 0.95 * envelope) * (0.65 + crestLiftScale * 0.52);

      dummy.position.set(x, y + 0.15, z);
      dummy.rotation.set(seed.spin + life * 2.1, seed.spin * 0.7, life * 1.4);
      dummy.scale.set(size * 1.15, size * 0.82, size * 1.25);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    sprayMaterial.color.setRGB(0.98 * lightTint, 0.99 * lightTint, 1.0 * lightTint);
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef} name="marine-bow-spray" visible={false}>
      <mesh ref={portSheetRef} geometry={portSheetGeometry} material={sheetMaterial} frustumCulled={false} />
      <mesh ref={stbdSheetRef} geometry={stbdSheetGeometry} material={sheetMaterial} frustumCulled={false} />
      <instancedMesh
        key={count}
        ref={instancedRef}
        args={[sprayGeometry, sprayMaterial, count]}
        frustumCulled={false}
      />
    </group>
  );
}
