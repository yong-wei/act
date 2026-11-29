'use client';

import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import type { FleetShipLivePose } from '../../components/versioned-fleet-ship';
import { simulationScenePalette } from '../../components/simulation-theme';
import { toRadians } from '../../core/constants';
import type { ThrusterState } from '../../core/types';
import { getPureCodeShipManifest } from '../../pure-code-ships/loader';
import { composeFleetShipWorldTransform, resolveShipLocalNodeAnchor } from '../annotations/component-anchor';

export type DrillingThrusterTelemetryItem = ThrusterState & {
  readonly rpm: number;
  readonly positionBodyM: readonly [number, number, number];
};

export interface DrillingThrusterVectorsProps {
  readonly position: { readonly x: number; readonly z: number };
  readonly headingRad: number;
  readonly thrusters: ReadonlyArray<DrillingThrusterTelemetryItem>;
  readonly visible: boolean;
  readonly livePoseRef?: MutableRefObject<FleetShipLivePose>;
  readonly platformStateRef?: RefObject<{ readonly thrusters: ReadonlyArray<DrillingThrusterTelemetryItem> }>;
  readonly resetToken?: number;
  readonly sceneLengthMeters?: number;
}

const THRUSTER_IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

interface ThrusterRuntimeRefs {
  arrowGroup: THREE.Group | null;
  shaftMesh: THREE.Mesh | null;
  coneMesh: THREE.Mesh | null;
  ringMesh: THREE.Mesh | null;
}

/**
 * 海洋石油 981 水下 8 台全回转推进器 3D 推力矢量与断桨告警环：
 * - 以 60Hz 与船体相同的 6-DOF 世界矩阵同步，消除高频滞后跳动；
 * - 优先从已挂载船模实时解析 `Thruster_${id}_SpinPivot` 船体局部锚点与 `Thruster_${id}_AzimuthPivot` 方位角，
 *   未挂载前则按 `hysy981-blender` manifest 的 `propulsionAnchors` 兜底，修复重心系 -bz 导致的 19m 深度及 91m 错位；
 * - 正常推进器按真实方位角与转速缩放青蓝色推力箭头束，故障推进器显示红橙告警环，组名带 `marine-` 前缀避开平面反射。
 */
export function DrillingThrusterVectors({
  position,
  headingRad,
  thrusters,
  visible,
  livePoseRef,
  platformStateRef,
  resetToken = 0,
  sceneLengthMeters,
}: DrillingThrusterVectorsProps) {
  const rootRef = useRef<THREE.Group>(null);
  const refsById = useRef<Record<number, ThrusterRuntimeRefs>>({});
  const fallbackPoseRef = useRef<FleetShipLivePose>({
    position: { x: position.x, z: position.z },
    headingRad,
    waterY: 0,
    pitchRad: 0,
    rollRad: 0,
  });
  fallbackPoseRef.current.position = position;
  fallbackPoseRef.current.headingRad = headingRad;

  const fallbackThrustersRef = useRef(thrusters);
  fallbackThrustersRef.current = thrusters;

  const fallbackAnchors = useMemo(() => {
    const manifest = getPureCodeShipManifest('drilling-rig');
    const loaM = manifest.metadata.loaM || 114.07;
    const scale = (sceneLengthMeters ?? loaM) / loaM;
    const map = new Map<number, readonly [number, number, number]>();
    for (const anchor of manifest.propulsionAnchors) {
      if (anchor.thrusterId !== undefined) {
        map.set(anchor.thrusterId, [
          anchor.positionSceneM[0] * scale,
          anchor.positionSceneM[1] * scale,
          anchor.positionSceneM[2] * scale,
        ]);
      }
    }
    return map;
  }, [sceneLengthMeters]);

  const cacheRef = useRef<{
    resolved: boolean;
    localPosById: Record<number, THREE.Vector3>;
    azimuthNodeById: Record<number, THREE.Object3D | null>;
  }>({
    resolved: false,
    localPosById: Object.fromEntries(THRUSTER_IDS.map((id) => [id, new THREE.Vector3()])),
    azimuthNodeById: {},
  });

  useEffect(() => {
    cacheRef.current.resolved = false;
    cacheRef.current.azimuthNodeById = {};
  }, [resetToken, visible, fallbackAnchors]);

  const { shaftGeo, coneGeo, ringGeo, shaftMat, ringMat } = useMemo(() => {
    const shaft = new THREE.CylinderGeometry(0.42, 0.42, 1, 10);
    shaft.rotateX(Math.PI / 2);
    const cone = new THREE.ConeGeometry(1.45, 3.6, 12);
    cone.rotateX(Math.PI / 2);
    const ring = new THREE.RingGeometry(3.2, 4.4, 32);
    ring.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.headingPrimary,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const rMat = new THREE.MeshBasicMaterial({
      color: simulationScenePalette.danger,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    return { shaftGeo: shaft, coneGeo: cone, ringGeo: ring, shaftMat: mat, ringMat: rMat };
  }, []);

  useEffect(() => {
    return () => {
      shaftGeo.dispose();
      coneGeo.dispose();
      ringGeo.dispose();
      shaftMat.dispose();
      ringMat.dispose();
    };
  }, [shaftGeo, coneGeo, ringGeo, shaftMat, ringMat]);

  useFrame(({ scene }) => {
    if (!visible || !rootRef.current) return;
    const pose = livePoseRef?.current ?? fallbackPoseRef.current;
    composeFleetShipWorldTransform(pose, 0, 1, rootRef.current.position, rootRef.current.quaternion);

    const cache = cacheRef.current;
    if (!cache.resolved) {
      const shipRoot = scene.getObjectByName('fleet-ship-root');
      let allResolved = Boolean(shipRoot);
      for (const id of THRUSTER_IDS) {
        const fallback = fallbackAnchors.get(id) ?? [0, -21.8, 0];
        const ok = resolveShipLocalNodeAnchor(
          shipRoot,
          `Thruster_${id}_SpinPivot`,
          'origin',
          fallback,
          cache.localPosById[id]!,
        );
        if (!ok) allResolved = false;
        cache.azimuthNodeById[id] = shipRoot?.getObjectByName(`Thruster_${id}_AzimuthPivot`) ?? null;
      }
      if (allResolved) cache.resolved = true;
    }

    const list = platformStateRef?.current?.thrusters ?? fallbackThrustersRef.current;
    const byId = new Map<number, DrillingThrusterTelemetryItem>();
    for (const item of list) byId.set(item.id, item);

    for (const id of THRUSTER_IDS) {
      const refs = refsById.current[id];
      if (!refs) continue;
      const item = byId.get(id);
      const localPos = cache.localPosById[id]!;
      if (!item) {
        if (refs.arrowGroup) refs.arrowGroup.visible = false;
        if (refs.ringMesh) refs.ringMesh.visible = false;
        continue;
      }

      if (item.failed) {
        if (refs.arrowGroup) refs.arrowGroup.visible = false;
        if (refs.ringMesh) {
          refs.ringMesh.visible = true;
          refs.ringMesh.position.set(localPos.x, localPos.y - 0.6, localPos.z);
        }
        continue;
      }

      if (refs.ringMesh) refs.ringMesh.visible = false;
      if (refs.arrowGroup) {
        refs.arrowGroup.visible = true;
        refs.arrowGroup.position.set(localPos.x, localPos.y - 0.5, localPos.z);
        const azNode = cache.azimuthNodeById[id];
        refs.arrowGroup.rotation.set(0, azNode ? azNode.rotation.y : toRadians(item.azimuth), 0);
      }

      const speedNorm = Math.min(1.4, Math.max(0.2, Math.abs(item.rpm) / 280));
      const arrowLen = 8 + speedNorm * 22;
      if (refs.shaftMesh) {
        refs.shaftMesh.position.set(0, 0, arrowLen * 0.5);
        refs.shaftMesh.scale.set(1, 1, arrowLen);
      }
      if (refs.coneMesh) {
        refs.coneMesh.position.set(0, 0, arrowLen + 1.8);
      }
    }
  });

  if (!visible) return null;

  const ensureRef = (id: number): ThrusterRuntimeRefs => {
    let entry = refsById.current[id];
    if (!entry) {
      entry = { arrowGroup: null, shaftMesh: null, coneMesh: null, ringMesh: null };
      refsById.current[id] = entry;
    }
    return entry;
  };

  return (
    <group ref={rootRef} name="marine-drilling-thruster-vectors">
      {THRUSTER_IDS.map((id) => {
        const entry = ensureRef(id);
        return (
          <group key={id}>
            <group
              ref={(node) => {
                entry.arrowGroup = node;
              }}
              visible={false}
            >
              <mesh
                ref={(node) => {
                  entry.shaftMesh = node;
                }}
                geometry={shaftGeo}
                material={shaftMat}
              />
              <mesh
                ref={(node) => {
                  entry.coneMesh = node;
                }}
                geometry={coneGeo}
                material={shaftMat}
              />
            </group>
            <mesh
              ref={(node) => {
                entry.ringMesh = node;
              }}
              geometry={ringGeo}
              material={ringMat}
              renderOrder={2}
              visible={false}
            />
          </group>
        );
      })}
    </group>
  );
}
