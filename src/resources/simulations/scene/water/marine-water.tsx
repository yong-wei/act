'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useOptionalTeachingAnnotations } from '../annotations';
import { useSceneEnvironment } from '../environment/environment-state';
import { MarinePlanarReflection } from '../environment/planar-reflection';
import { MARINE_WATER_BASE_Y } from './water-datum';
import { BowBreakingSpray } from '../effects/bow-breaking-spray';
import { SharedOceanSurface, ShallowBackdrop, type ComparisonOceanProbe, type SharedOceanConfig } from './shared-ocean-surface';
import type { GerstnerWaterProps } from './gerstner-water';
import { createMarineSurfaceSampling } from './marine-surface-sampling';
import type { SurfaceHistoryPose, MarineFoamEmitter } from './comparison-surface-history';
import type { ExperimentWaveVisual } from './experiment-wave-sync';

export interface MarineWaterCutawayState {
  readonly enabled: boolean;
  readonly centerX?: number;
  readonly centerZ?: number;
  readonly radiusM?: number;
  readonly minAlpha?: number;
}

export function MarineWater(
  props: GerstnerWaterProps & {
    vesselLengthMeters?: number;
    vesselBeamMeters?: number;
    worldSpeedSampler: () => number;
    advancingSampler?: () => boolean;
    foamEmittersSampler?: () => readonly MarineFoamEmitter[];
    waterCutawaySampler?: () => MarineWaterCutawayState;
    sedimentPlumeSampler?: () => { x: number; z: number; radiusMeters: number; opacity: number } | null;
    waveCondition?: ExperimentWaveVisual;
  },
) {
  const { preset, wakeVisible } = useSceneEnvironment();
  const annotations = useOptionalTeachingAnnotations();
  const cutawayModeRef = useRef(annotations?.waterCutawayMode ?? 'auto');
  cutawayModeRef.current = annotations?.waterCutawayMode ?? 'auto';
  const scene = useThree(state => state.scene);
  const latest = useRef(props); latest.current = props;
  const hasFoamEmitters = Boolean(props.foamEmittersSampler);
  const surface = useRef<ComparisonOceanProbe | null>(null);
  const sampling = useMemo(() => createMarineSurfaceSampling(), []);
  const lastSurfaceSampleMsRef = useRef(0);
  const timing = useRef({ start: NaN, lastRawSeconds: NaN, time: 0, previousTime: 0,
    previous: { x: 0, z: 0, headingRad: 0, speedMps: 0 } as SurfaceHistoryPose,
    current: { x: 0, z: 0, headingRad: 0, speedMps: 0 } as SurfaceHistoryPose });
  const hasSunDirection = Boolean(props.sunDirection);
  const sunX = props.sunDirection?.x ?? 0;
  const sunY = props.sunDirection?.y ?? 1;
  const sunZ = props.sunDirection?.z ?? 0;
  const effectiveTier = props.tier ?? 'medium';
  // 波场离散化只在创建时确定。运行中调档仅切换显示网格、风纹、反射和喷雾。
  const [oceanResolution] = useState<128 | 256>(() => effectiveTier === 'high' ? 256 : 128);
  const reflectionResolution = effectiveTier === 'high' ? 384 : 256;
  const wc = props.waveCondition;
  const hasWaveCondition = Boolean(wc);
  const wcEnabled = wc?.waveEnabled ?? false;
  const wcHsMeters = wcEnabled ? (wc?.hsMeters ?? 0) : 0;
  const wcTpSeconds = wcEnabled ? (wc?.tpSeconds ?? 0) : 0;
  const wcDirectionDeg = wc?.directionToDeg ?? 90;
  const wcWindSpeedMps = wc?.windSpeedMps ?? 0;
  const wcRegularWave = wc?.regularWave ?? false;
  const wcSeaState = wc?.equivalentSeaState ?? props.seaState ?? 4;
  const ocean = useMemo<SharedOceanConfig>(() => {
    // 无显式波谱的 0 级海况也应走零谱。FFT 的自然海况换算会把 0 上调为 1。
    const targetHsMeters = hasWaveCondition ? wcHsMeters : props.seaState === 0 ? 0 : undefined;
    const peakPeriodSeconds = hasWaveCondition && wcEnabled && wcTpSeconds > 0 ? wcTpSeconds : undefined;
    const windDirectionRad = hasWaveCondition ? (wcDirectionDeg * Math.PI) / 180 : 0.2;
    const windSpeedMps = hasWaveCondition
      ? (wcWindSpeedMps > 0 ? wcWindSpeedMps : Math.max(6, Math.min(18, (wcTpSeconds || 7) * 1.3)))
      : 12;
    return {
      waterCutawaySampler: () => {
        const mode = cutawayModeRef.current;
        const sample = latest.current.waterCutawaySampler?.();
        const ship = latest.current.positionSampler?.() ?? latest.current.shipPosition ?? { x: 0, z: 0 };
        const enabled = mode === 'on' ? true : mode === 'off' ? false : Boolean(sample?.enabled);
        return {
          enabled,
          centerX: sample?.centerX ?? ship.x,
          centerZ: sample?.centerZ ?? ship.z,
          radiusM: sample?.radiusM ?? Math.max(95, (latest.current.vesselLengthMeters ?? 140) * 0.65),
          minAlpha: sample?.minAlpha ?? 0.2,
        };
      },
      foamEmitters: hasFoamEmitters ? pose => {
        const current = timing.current.current;
        const delta = pose.headingRad - current.headingRad;
        return (latest.current.foamEmittersSampler?.() ?? []).map(source => {
          const x = source.x - current.x, z = source.z - current.z;
          return { ...source, x: pose.x + x * Math.cos(delta) + z * Math.sin(delta),
            z: pose.z - x * Math.sin(delta) + z * Math.cos(delta), headingRad: source.headingRad + delta };
        });
      } : undefined,
      production: true, hullExclusions: latest.current.hullExclusionSampler?.() ?? undefined,
      sedimentPlumeSampler: () => latest.current.sedimentPlumeSampler?.() ?? latest.current.sedimentPlume ?? null,
      calmWater: hasWaveCondition ? !wcEnabled : (props.seaState ?? 4) <= 0,
      spectrum: {
        domainMeters: 2048,
        windSpeedMps,
        windDirectionRad,
        seaState: wcSeaState,
        seed: 17,
        targetHsMeters,
        peakPeriodSeconds,
        regularWave: wcRegularWave,
      },
      shores: props.shoreSegments,
      lengthMeters: props.vesselLengthMeters, beamMeters: props.vesselBeamMeters,
      positionSampler: () => latest.current.positionSampler?.() ?? latest.current.shipPosition ?? { x: 0, z: 0 },
      timeSampler: seconds => {
        const state = timing.current;
        const position = latest.current.positionSampler?.() ?? latest.current.shipPosition ?? { x: 0, z: 0 };
        if (!Number.isFinite(state.start)) {
          state.start = seconds;
          state.lastRawSeconds = seconds;
          state.time = 0;
          state.previousTime = 0;
          state.current = { ...position, headingRad: latest.current.shipHeadingSampler?.() ?? 0, speedMps: 0 };
          state.previous = state.current;
          return 0;
        }
        const rawStep = Math.max(0, seconds - state.lastRawSeconds);
        state.lastRawSeconds = seconds;
        const clampedStep = Math.min(0.1, rawStep);
        const time = state.time + clampedStep;
        if (time > state.time) {
          state.previous = state.current; state.previousTime = state.time;
          const speed = latest.current.advancingSampler?.() === false ? 0 : latest.current.worldSpeedSampler();
          state.current = { ...position, headingRad: latest.current.shipHeadingSampler?.() ?? 0, speedMps: speed };
          state.time = time;
        }
        return time;
      },
      poseAt: time => {
        const { previous: a, current: b, previousTime, time: end } = timing.current;
        const t = Math.max(0, Math.min(1, (time - previousTime) / Math.max(end - previousTime, 1e-6)));
        const headingDelta = Math.atan2(Math.sin(b.headingRad - a.headingRad), Math.cos(b.headingRad - a.headingRad));
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, headingRad: a.headingRad + headingDelta * t, speedMps: b.speedMps };
      },
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFoamEmitters, props.seaState, hasWaveCondition, wcEnabled, wcHsMeters, wcTpSeconds, wcDirectionDeg, wcWindSpeedMps, wcRegularWave, wcSeaState, props.shoreSegments, props.vesselLengthMeters, props.vesselBeamMeters]);
  // 天气是视觉输入。切换天空不能重建波谱、清空尾迹或把已推进的求值时钟重置。
  const config = useMemo<SharedOceanConfig>(() => ({
    ...ocean, presetId: preset.id, colors: preset.water, fogColor: preset.fog.color,
    sunDirection: latest.current.sunDirection, sunIllumination: props.sunIllumination,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [ocean, preset, hasSunDirection, sunX, sunY, sunZ, props.sunIllumination]);
  useEffect(() => {
    timing.current.start = NaN; timing.current.lastRawSeconds = NaN;
    timing.current.time = timing.current.previousTime = 0;
    sampling.reset();
  }, [props.resetToken, ocean, sampling]);
  useEffect(() => {
    scene.userData.marineSurfaceSampling = sampling;
    return () => {
      if (scene.userData.marineSurfaceSampling === sampling) delete scene.userData.marineSurfaceSampling;
      sampling.reset();
    };
  }, [scene, sampling]);
  useFrame(() => {
    if (!surface.current) return;
    surface.current.setSources(wakeVisible, true);
    if (config.calmWater) return;
    if (latest.current.advancingSampler?.() === false || Math.abs(latest.current.worldSpeedSampler()) < 0.45) {
      return;
    }
    const nowMs = performance.now();
    if (nowMs - lastSurfaceSampleMsRef.current < 500) return;
    lastSurfaceSampleMsRef.current = nowMs;
    const p = config.positionSampler!();
    void sampling.update(surface.current, p.x, p.z).catch(() => {});
  });
  const effectiveWaveHsMeters = hasWaveCondition ? wcHsMeters : Math.max(0, (props.seaState ?? 0) * 0.5);
  return <>
    <ShallowBackdrop enabled={props.shallowEnabled !== false && !!props.shoreSegments?.length} shores={props.shoreSegments} />
    <MarinePlanarReflection
      planeY={MARINE_WATER_BASE_Y}
      enabled={effectiveTier === 'high'}
      resolution={reflectionResolution}
      subjectPositionSampler={props.positionSampler}
      subjectHeadingSampler={props.shipHeadingSampler}
    />
    <SharedOceanSurface
      config={config}
      backend="fft"
      scene="feature-parity"
      tier={effectiveTier}
      resolution={oceanResolution}
      waveResolution={oceanResolution}
      shallowEnabled={props.shallowEnabled !== false && !!props.shoreSegments?.length}
      resetToken={props.resetToken ?? 0}
      surfaceRef={surface}
    />
    <BowBreakingSpray
      tier={effectiveTier}
      vesselLengthMeters={props.vesselLengthMeters ?? 160}
      vesselBeamMeters={props.vesselBeamMeters ?? 24}
      positionSampler={() => latest.current.positionSampler?.() ?? latest.current.shipPosition ?? { x: 0, z: 0 }}
      shipHeadingSampler={() => latest.current.shipHeadingSampler?.() ?? 0}
      worldSpeedSampler={() => latest.current.worldSpeedSampler()}
      advancingSampler={props.advancingSampler}
      waveHsMeters={effectiveWaveHsMeters}
      sunIllumination={props.sunIllumination}
    />
  </>;
}
