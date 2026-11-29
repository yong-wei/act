'use client';

import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import type { SimulationModelId } from '@/lib/browser-delivery/types';
import { createPureCodeMarinePropulsors } from '../model-packages/marine-propulsors';
import { loadPureCodeShip, type PureCodeShipAssembly } from '../pure-code-ships/loader';
import {
  ACTUATOR_NAME_RE,
  SHELL_NAME_RE,
  classifyShipMeshRenderPolicy,
  isNodeShellCandidate,
  type ShipMeshRenderPolicy,
} from '../pure-code-ships/ship-mesh-policy';
import { useOptionalTeachingAnnotations } from '../scene/annotations';
import {
  createFocusHighlightSession,
  type FocusHighlightSession,
  type SavedMaterialVisualState,
} from './focus-highlight';
import type { BindingTelemetrySource } from './semantic-bindings-rig';
import { ShipVisualMarker } from './versioned-ship-model';

export interface PureCodeShipSceneProps {
  logicalId: SimulationModelId;
  simRef: React.MutableRefObject<BindingTelemetrySource>;
  tier?: 'high' | 'medium' | 'low';
  scale?: number;
  designSpeedMps?: number;
  resetToken?: number;
  markVisualReady?: boolean;
  /** 船壳半剖透视开关（突出内部液舱与水下执行器）。 */
  hullXRay?: boolean;
  /** 当前步骤/运镜重点强调的关键部件标识（如 'stabilizers' | 'thrusters' | 'thruster-2' | 'derrick' | 'pods'）。 */
  focusHighlightKey?: string | null;
  onAssemblyReady?: (assembly: PureCodeShipAssembly | null) => void;
}

const DESTROYER_SHOWCASE_IDS = [
  'main_gun_sweep',
  'ciws_1130_fire',
  'vls_forward_ripple',
  'vls_aft_ripple',
  'hq10_sweep',
  'hangar_doors',
  'showcase_all',
] as const;

export { classifyShipMeshRenderPolicy, type ShipMeshRenderPolicy };

const _POLICY_SYMBOLS_KEEP = [ACTUATOR_NAME_RE, SHELL_NAME_RE];
void _POLICY_SYMBOLS_KEEP;

export function PureCodeShipScene({
  logicalId,
  simRef,
  tier = 'high',
  scale = 1,
  designSpeedMps = 15,
  resetToken = 0,
  markVisualReady = false,
  hullXRay = false,
  focusHighlightKey = null,
  onAssemblyReady,
}: PureCodeShipSceneProps) {
  const annotations = useOptionalTeachingAnnotations();
  const effectiveXRay = hullXRay || Boolean(annotations?.hullXRay);
  const savedMatStateRef = useRef(
    new WeakMap<THREE.Material, SavedMaterialVisualState>(),
  );
  const focusSessionRef = useRef<FocusHighlightSession | null>(null);
  const scene = useThree((state) => state.scene);
  const [assembly, setAssembly] = useState<PureCodeShipAssembly | null>(null);
  const tierRef = useRef(tier);
  tierRef.current = tier;
  const onAssemblyReadyRef = useRef(onAssemblyReady);
  onAssemblyReadyRef.current = onAssemblyReady;
  const elapsedRef = useRef(0);
  const lastAttainedRef = useRef(0);
  const showcaseRef = useRef<{ id: string; elapsed: number; duration: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let mounted: PureCodeShipAssembly | null = null;
    setAssembly(null);
    elapsedRef.current = 0;
    lastAttainedRef.current = 0;
    showcaseRef.current = null;

    void loadPureCodeShip(logicalId, { qualityTier: tierRef.current })
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const policy = classifyShipMeshRenderPolicy(obj);
            obj.userData.__baseCastShadow = policy.castShadow;
            obj.castShadow = policy.castShadow;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            if (policy.skipReflection) {
              obj.userData.marineSkipReflection = true;
            } else {
              delete obj.userData.marineSkipReflection;
            }
          }
        });
        loaded.rig.setQualityTier(tierRef.current);
        mounted = loaded;
        setAssembly(loaded);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(`[pure-code-ship] failed to load "${logicalId}":`, err);
        }
      });

    return () => {
      cancelled = true;
      if (mounted) {
        mounted.dispose();
        mounted = null;
      }
    };
  }, [logicalId]);

  useEffect(() => {
    assembly?.rig.setQualityTier(tier);
  }, [assembly, tier]);

  useEffect(() => {
    if (!assembly) return;
    const saved = savedMatStateRef.current;
    const touched = new Set<THREE.Material>();
    assembly.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !isNodeShellCandidate(obj)) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || touched.has(mat)) continue;
        touched.add(mat);
        if (!saved.has(mat)) {
          saved.set(mat, {
            transparent: mat.transparent,
            opacity: mat.opacity,
            depthWrite: mat.depthWrite,
          });
        }
        const orig = saved.get(mat)!;
        if (effectiveXRay) {
          mat.transparent = true;
          mat.opacity = Math.min(orig.opacity, 0.24);
          mat.depthWrite = false;
        } else {
          mat.transparent = orig.transparent;
          mat.opacity = orig.opacity;
          mat.depthWrite = orig.depthWrite;
        }
        mat.needsUpdate = true;
      }
    });
    return () => {
      for (const mat of touched) {
        const orig = saved.get(mat);
        if (!orig) continue;
        mat.transparent = orig.transparent;
        mat.opacity = orig.opacity;
        mat.depthWrite = orig.depthWrite;
        mat.needsUpdate = true;
      }
    };
  }, [assembly, effectiveXRay]);

  useEffect(() => {
    if (!assembly) return;
    elapsedRef.current = 0;
    lastAttainedRef.current = 0;
    showcaseRef.current = null;
    assembly.animator.reset();
    assembly.rig.setFaultHighlight([]);
  }, [assembly, resetToken]);

  useEffect(() => {
    if (!assembly || !focusHighlightKey) {
      focusSessionRef.current = null;
      return;
    }

    const session = createFocusHighlightSession(assembly.root, focusHighlightKey, savedMatStateRef.current);
    focusSessionRef.current = session;
    return () => {
      session.dispose();
      if (focusSessionRef.current === session) {
        focusSessionRef.current = null;
      }
    };
  }, [assembly, focusHighlightKey]);

  useEffect(() => {
    onAssemblyReadyRef.current?.(assembly);
    if (!assembly) return;
    const propulsors = createPureCodeMarinePropulsors(
      assembly.root,
      assembly.propulsionAnchors,
      designSpeedMps,
      () => simRef.current,
    );
    scene.userData.marinePropulsors = propulsors;
    return () => {
      if (scene.userData.marinePropulsors === propulsors) {
        delete scene.userData.marinePropulsors;
      }
      onAssemblyReadyRef.current?.(null);
    };
  }, [assembly, designSpeedMps, simRef, scene]);

  useFrame((state, delta) => {
    if (!assembly) return;
    // 在调用 applyTelemetry 前先还原未故障的聚焦自发光基线，确保船模 rig 捕获故障基准时不被青蓝脉冲污染
    focusSessionRef.current?.restoreBaseline();
    const sim = simRef.current;
    const dt = Math.min(Math.max(delta, 0), 0.1);
    if (sim.advancing !== false) {
      elapsedRef.current += dt;
    }

    if (logicalId === 'destroyer') {
      if (sim.attainedCount > lastAttainedRef.current) {
        lastAttainedRef.current = sim.attainedCount;
        const avail = new Set(assembly.animator.list().map((a) => a.id));
        const pool = DESTROYER_SHOWCASE_IDS.filter((id) => avail.has(id));
        if (pool.length > 0) {
          const picked = pool[Math.floor(Math.random() * pool.length)];
          const def = assembly.animator.list().find((a) => a.id === picked);
          showcaseRef.current = {
            id: picked,
            elapsed: 0,
            duration: def?.duration ?? 4,
          };
        }
      }
      if (showcaseRef.current && sim.advancing !== false) {
        showcaseRef.current.elapsed += dt;
        if (showcaseRef.current.elapsed >= showcaseRef.current.duration) {
          showcaseRef.current = null;
        }
      }
    }

    const podPort = sim.azipod?.P;
    const podStbd = sim.azipod?.S;
    const ladderDeg = typeof sim.ladderAngleRad === 'number' && Number.isFinite(sim.ladderAngleRad)
      ? THREE.MathUtils.radToDeg(sim.ladderAngleRad)
      : undefined;

    assembly.rig.applyTelemetry({
      dtSec: dt,
      elapsedSec: elapsedRef.current,
      advancing: sim.advancing,
      speedMps: sim.speedMps,
      shipSpeedNorm: designSpeedMps > 0 ? THREE.MathUtils.clamp(sim.speedMps / designSpeedMps, 0, 1.2) : 0,
      rudderDeg: sim.rudderDeg,
      rudderPortDeg: sim.rudderPortDeg,
      rudderStarboardDeg: sim.rudderStarboardDeg,
      propPortRpm: sim.propPortRpm ?? podPort?.rpm,
      propStarboardRpm: sim.propStarboardRpm ?? podStbd?.rpm,
      ambientActive: sim.ambientActive ?? true,
      faultComponentIds: sim.faultComponentIds,
      podPortDeg: podPort ? THREE.MathUtils.radToDeg(podPort.azimuthRad) : undefined,
      podStarboardDeg: podStbd ? THREE.MathUtils.radToDeg(podStbd.azimuthRad) : undefined,
      podPortRpm: podPort?.rpm,
      podStarboardRpm: podStbd?.rpm,
      thrusters: sim.thrusters?.map((t) => ({
        id: t.id,
        azimuthDeg: THREE.MathUtils.radToDeg(t.azimuthRad),
        rpm: t.rpm,
      })),
      finPortDeg: sim.finPortDeg,
      finStarboardDeg: sim.finStarboardDeg,
      finPortFault: sim.finPortFault,
      finStarboardFault: sim.finStarboardFault,
      cutterRpm: sim.cutterRpm,
      cutterPhaseRad: sim.cutterPhaseRad,
      ladderPitchDeg: ladderDeg,
      spudPortTravelM: sim.spudPortTravelM,
      spudStarboardTravelM: sim.spudStarboardTravelM,
      carriageTravelM: sim.carriageTravelM,
      winchPortRad: sim.winchPortRad,
      winchStarboardRad: sim.winchStarboardRad,
      winchCableBrokenPort: sim.winchCableBrokenPort,
      winchCableBrokenStarboard: sim.winchCableBrokenStarboard,
      heliRotorActive: sim.heliRotorActive,
      topDriveTravelM: sim.topDriveTravelM,
      edsActive: sim.edsActive,
      cargoLoadRatio: sim.cargoLoadRatio,
      tankFillRatio: sim.tankFillRatio,
      sloshHeightM: sim.sloshHeightM,
      tankSloshTiltRad: sim.tankSloshTiltRad,
      faultThrusterIds: sim.faultThrusterIds,
      weaponShowcaseId: sim.weaponShowcaseId ?? showcaseRef.current?.id ?? null,
      weaponShowcaseTimeSec: sim.weaponShowcaseId ? elapsedRef.current : showcaseRef.current?.elapsed,
    });

    focusSessionRef.current?.applyPulse(state.clock.elapsedTime, sim.faultThrusterIds);
  });

  return (
    <>
      {markVisualReady ? <ShipVisualMarker mode={assembly ? 'full' : 'loading'} /> : null}
      {assembly ? <primitive object={assembly.root} scale={scale} /> : null}
    </>
  );
}
