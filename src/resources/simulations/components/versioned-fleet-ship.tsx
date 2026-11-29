'use client';

/**
 * 船队纯代码模型共享挂载：规范坐标系（+Z 艏、+X 左舷、+Y 上、DWL Y=0）、
 * 质量档位分级、推进器尾迹对接与教学遥测联动。
 */

import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import type { SimulationModelId } from '@/lib/browser-delivery/types';
import { FLEET_ACTIVE_PACKAGES } from '../model-packages/fleet-packages';
import {
  getPureCodeShipManifest,
  resolvePureCodeShipId,
  type PureCodeShipAssembly,
} from '../pure-code-ships/loader';
import { PureCodeShipScene } from './pure-code-ship-scene';
import type { BindingTelemetrySource } from './semantic-bindings-rig';
import { useSceneQuality } from '../scene/quality';

export interface FleetShipLivePose {
  position: { x: number; z: number };
  headingRad: number;
  waterY?: number;
  pitchRad?: number;
  rollRad?: number;
}

export function VersionedFleetShip({
  logicalId,
  simRef,
  poseRef,
  position,
  headingRad,
  extraEuler,
  waterY = 0,
  waterYSampler,
  sceneLengthMeters,
  resetToken = 0,
  hullXRay = false,
  allowTeachingInternals = false,
  focusHighlightKey = null,
  onMountedUrl,
}: {
  logicalId: SimulationModelId;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  poseRef?: React.MutableRefObject<FleetShipLivePose | null>;
  position: { x: number; z: number };
  headingRad: number;
  extraEuler?: { x?: number; z?: number };
  waterY?: number;
  /** 逐帧水线采样（#2117）：提供时覆盖固定 waterY（共享波面参考，替代隐含 0）。 */
  waterYSampler?: () => number;
  sceneLengthMeters: number;
  resetToken?: number;
  hullXRay?: boolean;
  allowTeachingInternals?: boolean;
  focusHighlightKey?: string | null;
  legacyYawOffsetRad?: number;
  fallbackDraftMeters?: number;
  verticalOffsetMeters?: number;
  legacyOverlay?: (scale: number) => React.ReactNode;
  onMountedUrl?: (url: string) => void;
}) {
  const { tier } = useSceneQuality();
  const groupRef = useRef<THREE.Group>(null);
  const pureShipId = resolvePureCodeShipId(logicalId);
  const manifest = getPureCodeShipManifest(logicalId);
  const scale = sceneLengthMeters / (manifest.metadata.loaM || sceneLengthMeters);
  const designSpeedMps = FLEET_ACTIVE_PACKAGES[logicalId]?.telemetryScale?.designSpeedMps ?? 15;
  const modelUrl = `pure-code://${pureShipId}@v2.3.0`;

  const handleAssemblyReady = useCallback(
    (assembly: PureCodeShipAssembly | null) => {
      if (assembly) {
        onMountedUrl?.(modelUrl);
      }
    },
    [modelUrl, onMountedUrl],
  );

  useFrame(() => {
    if (!groupRef.current) return;
    const live = poseRef?.current;
    const px = live ? live.position.x : position.x;
    const pz = live ? live.position.z : position.z;
    const psi = live ? live.headingRad : headingRad;
    const pitch = live?.pitchRad ?? extraEuler?.x ?? 0;
    const roll = live?.rollRad ?? extraEuler?.z ?? 0;
    const resolvedWaterY = waterYSampler ? waterYSampler() : (live?.waterY ?? waterY);
    groupRef.current.position.set(px, resolvedWaterY, pz);
    groupRef.current.rotation.set(pitch, -psi + Math.PI / 2, roll);
  });

  return (
    <group ref={groupRef} name="fleet-ship-root" userData={{ modelUrl, modelScale: scale, mountMatrix: null }}>
      <PureCodeShipScene
        logicalId={logicalId}
        simRef={simRef}
        tier={tier}
        scale={scale}
        designSpeedMps={designSpeedMps}
        resetToken={resetToken}
        hullXRay={hullXRay}
        allowTeachingInternals={allowTeachingInternals}
        focusHighlightKey={focusHighlightKey}
        markVisualReady
        onAssemblyReady={handleAssemblyReady}
      />
    </group>
  );
}
