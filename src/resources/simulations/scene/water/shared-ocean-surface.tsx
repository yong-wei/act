'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Color, DoubleSide, FrontSide, Mesh, MeshBasicNodeMaterial, PlaneGeometry,
  RenderTarget, Scene, OrthographicCamera, FloatType, type WebGPURenderer,
} from 'three/webgpu';
import { MARINE_WATER_BASE_Y } from './water-datum';
import Color4 from 'three/src/renderers/common/Color4.js';
import { Fn, float, vec4, uv, smoothstep, min, mix } from 'three/tsl';
import {
  DEFAULT_ENVIRONMENT_PRESET_ID,
  getEnvironmentPreset,
  type SceneEnvironmentPresetId,
} from '../environment/environment-presets';
import {
  getCachedProceduralSkyTexture,
  releaseProceduralSkyTextureCache,
  retainProceduralSkyTextureCache,
} from '../environment/procedural-sky';
import { createComparisonOceanPipeline, type ComparisonOceanPipeline } from '@/resources/simulations/scene/water/comparison-ocean-pipeline';
import { createComparisonWaterMaterial } from '@/resources/simulations/scene/water/comparison-water-material';
import { SHIP_WAVE_RESOLUTION } from './ship-wave-config';
import { createMarineFarGeometry, createMarineSurfaceGeometry, SHIP_SURFACE_CELL_METERS } from './marine-surface-geometry';
import { fftOceanStaticSpectrum, fftOceanFieldAt, fftOceanSnapshot, significantWaveHeight, fftOceanRenderedHeightAt, type ComplexGrid } from '@/resources/simulations/scene/water/fft-ocean';
import { gerstnerAmplitudeScale } from '@/resources/simulations/scene/water/gerstner-water';
import { MarinePlanarReflection } from '@/resources/simulations/scene/environment/planar-reflection';
import { useMarineVisualTime } from '@/resources/simulations/scene/frame/marine-frame-provider';
import { MAIN_THREAD_POINT_QUERY_KIND } from '../quality/stage-performance';
import type { MarineShoreSegment } from '../environment/scene-layouts';
import type { HullExclusionBox } from './hull-exclusion';
import type { SurfaceHistoryPose, MarineFoamEmitter } from './comparison-surface-history';
import * as THREE from 'three';
import type { Vector3 } from 'three';
type ComparisonBackend = 'fft' | 'gerstner';
type ComparisonSceneId = 'wave-only' | 'feature-parity';
export interface SharedOceanConfig {
  spectrum: {
    domainMeters: number;
    windSpeedMps: number;
    windDirectionRad: number;
    seaState: number;
    seed: number;
    targetHsMeters?: number;
    peakPeriodSeconds?: number;
    regularWave?: boolean;
  };
  calmWater?: boolean;
  poseAt: (time: number) => SurfaceHistoryPose;
  timeSampler?: (time: number) => number;
  shore?: MarineShoreSegment;
  shores?: readonly MarineShoreSegment[];
  presetId?: SceneEnvironmentPresetId;
  skyTexture?: string;
  fogColor?: string;
  colors?: { waterColor: string; deepColor: string; horizonColor: string };
  sunDirection?: Vector3;
  sunIllumination?: number;
  production?: boolean;
  foamEmitters?: (pose: SurfaceHistoryPose) => readonly MarineFoamEmitter[];
  hullExclusions?: readonly HullExclusionBox[];
  sedimentPlume?: { x: number; z: number; radiusMeters: number; opacity: number } | null;
  sedimentPlumeSampler?: () => { x: number; z: number; radiusMeters: number; opacity: number } | null;
  lengthMeters?: number;
  beamMeters?: number;
  positionSampler?: () => { x: number; z: number };
  /** 科普教学水面局部透视窗采样（每帧更新聚焦中心、半径与开关）。 */
  waterCutawaySampler?: () => {
    enabled: boolean;
    centerX?: number;
    centerZ?: number;
    radiusM?: number;
    minAlpha?: number;
  };
}
import { createComparisonSurfaceHistory, supportsFloatHistoryFiltering, type ComparisonSurfaceHistory } from '@/resources/simulations/scene/water/comparison-surface-history';
import { marineRendererIdentity as comparisonRendererIdentity } from '../marine-renderer';

export interface ComparisonOceanProbe {
  history(): ReturnType<ComparisonSurfaceHistory['stats']> | null;
  readHistory(): ReturnType<ComparisonSurfaceHistory['readDiagnostics']>;
  setSources(vessel: boolean, natural: boolean): void;
  injectFoam(x: number, z: number, radius?: number): void;
  identity(): { api: string; hardware: string | null; backend: string; frames: number; readbacks: number; time: number; material: string; resourceGeneration: number };
  features(): { optics: 'neutral' | 'shared'; ibl: boolean; planar: boolean; foam: boolean; shallow: boolean };
  validate(): Promise<{ ok: boolean; relativeL2: number; maxAbsError: number; displacementMaxAbsError: number }>;
  reference(): { hs: number; resolution: number };
  readonly pointQueryKind: typeof MAIN_THREAD_POINT_QUERY_KIND;
  measurePointQueryMs(samples?: number): number;
  validateCurrentField(): Promise<{ maxAbsError: number; resolution: number; samples: number }>;
  sampleSurface(points: readonly (readonly [number, number])[]): Promise<{ x: number; z: number; height: number; slopeX: number; slopeZ: number; time?: number }[]>;
}

declare global {
  interface Window { __comparisonOcean?: ComparisonOceanProbe; }
}

export function ShallowBackdrop({ enabled, shores }: { enabled: boolean; shores?: readonly MarineShoreSegment[] }) {
  const renderer = useThree(s => s.gl) as unknown as WebGPURenderer;
  const root = useThree(s => s.scene);
  const camera = useThree(s => s.camera);
  const bundle = useMemo(() => {
    if (!enabled) return null;
    const scene = new Scene();
    const bottoms = shores ? shores.map(shore => ({
      color: new Color(0.38, 0.32, 0.22), depth: shore.shoreDepthMeters,
      x: (shore.from[0] + shore.to[0]) / 2, z: (shore.from[1] + shore.to[1]) / 2,
      width: Math.hypot(shore.to[0] - shore.from[0], shore.to[1] - shore.from[1]), length: 1000,
      angle: -Math.atan2(shore.to[1] - shore.from[1], shore.to[0] - shore.from[0]),
    })) : [
      { color: new Color(0.76, 0.42, 0.18), depth: 4, x: 0, z: 0, width: 500, length: 220, angle: 0 },
      { color: new Color(0.12, 0.22, 0.34), depth: 18, x: 0, z: 260, width: 500, length: 220, angle: 0 },
    ];
    for (const { color, depth, x, z, width, length, angle } of bottoms) {
      const geometry = new PlaneGeometry(width, length);
      geometry.rotateX(-Math.PI / 2);
      geometry.rotateY(angle);
      const material = new MeshBasicNodeMaterial();
      material.toneMapped = false;
      material.fragmentNode = Fn(() => {
        const edge = min(uv(), float(1).sub(uv()));
        const interior = smoothstep(0, 0.2, min(edge.x, edge.y));
        return vec4(color.r, color.g, color.b, mix(1, depth / 30, interior));
      })();
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, shores ? MARINE_WATER_BASE_Y - depth : MARINE_WATER_BASE_Y - 7, z);
      scene.add(mesh);
    }
    return { scene, target: new RenderTarget(320, 180) };
  }, [enabled, shores]);
  const motionRef = useRef({
    lastCamPos: new THREE.Vector3(Infinity, 0, 0),
    lastCamQuat: new THREE.Quaternion(),
    lastRenderedMs: -Infinity,
  });
  useEffect(() => {
    if (!bundle) return;
    motionRef.current.lastRenderedMs = -Infinity;
    root.userData.marineShallowBackdrop = { texture: bundle.target.texture };
    return () => {
      delete root.userData.marineShallowBackdrop;
      bundle.target.dispose();
      bundle.scene.traverse(object => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          (object.material as MeshBasicNodeMaterial).dispose();
        }
      });
    };
  }, [bundle, root]);
  const savedClearColor = useMemo(() => new Color4(), []);
  useFrame(() => {
    if (!bundle) return;
    const state = motionRef.current;
    const nowMs = performance.now();
    const moved =
      camera.position.distanceTo(state.lastCamPos) > 1.0 ||
      Math.abs(camera.quaternion.angleTo(state.lastCamQuat)) > 0.005;
    if (state.lastRenderedMs > 0 && (!moved || nowMs - state.lastRenderedMs < 100)) {
      return;
    }
    state.lastCamPos.copy(camera.position);
    state.lastCamQuat.copy(camera.quaternion);
    state.lastRenderedMs = nowMs;
    const previous = renderer.getRenderTarget();
    renderer.getClearColor(savedClearColor);
    const alpha = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(bundle.target);
      renderer.setClearColor(0xffffff, 1);
      renderer.render(bundle.scene, camera);
    } finally {
      renderer.setClearColor(savedClearColor, alpha);
      renderer.setRenderTarget(previous);
    }
  });
  return null;
}

export function SharedOceanSurface({ config, backend, scene: sceneId, tier, resolution, waveResolution, shallowEnabled, resetToken, surfaceRef }: {
  config: SharedOceanConfig; backend: ComparisonBackend; scene: ComparisonSceneId; tier: 'high' | 'medium' | 'low';
  resolution: 128 | 256 | 512; waveResolution?: 128 | 256 | 512; shallowEnabled: boolean; resetToken: number;
  surfaceRef: React.MutableRefObject<ComparisonOceanProbe | null>;
}) {
  const effectiveWaveResolution = waveResolution ?? SHIP_WAVE_RESOLUTION;
  const renderer = useThree(s => s.gl) as unknown as WebGPURenderer;
  const scene = useThree(s => s.scene);
  const camera = useThree(s => s.camera);
  const visualTime = useMarineVisualTime();
  const lastSeeThroughRef = useRef<boolean | null>(null);
  const sky = useMemo(() => {
    const preset = getEnvironmentPreset(config.presetId ?? DEFAULT_ENVIRONMENT_PRESET_ID);
    return getCachedProceduralSkyTexture(preset);
  }, [config.presetId]);
  const [resources, setResources] = useState<{
    pipeline: ComparisonOceanPipeline;
    bundle: ReturnType<typeof createComparisonWaterMaterial>;
    history: ComparisonSurfaceHistory;
    active: boolean;
  } | null>(null);
  const pipeline = resources?.pipeline ?? null;
  const history = resources?.history ?? null;
  const bundle = resources?.bundle ?? null;
  const { spectrum: input, poseAt, shore, shores, production, hullExclusions, lengthMeters, beamMeters, foamEmitters } = config;
  const spectrum = useMemo(() => fftOceanStaticSpectrum({ ...input, resolution }), [resolution, input]);
  const [initialTier] = useState(tier);
  const foamResolution = initialTier === 'high' ? 512 : initialTier === 'medium' ? 256 : 128;
  const nearCellMeters = tier === 'high' ? SHIP_SURFACE_CELL_METERS : tier === 'medium' ? 4 : 8;
  const lastBgFftTimeRef = useRef(-Infinity);
  const resetRef = useRef(resetToken);
  useEffect(() => {
    retainProceduralSkyTextureCache();
    return releaseProceduralSkyTextureCache;
  }, []);
  useEffect(() => {
    if (production || sceneId !== 'feature-parity') return;
    scene.environment = sky;
    return () => {
      if (scene.environment === sky) scene.environment = null;
    };
  }, [scene, sceneId, sky, production]);

  // 频谱、材质和历史缓冲共享一代资源，整体创建与回收，避免在新材质上重置已经释放的历史帧。
  useEffect(() => {
    const pipeline = createComparisonOceanPipeline(renderer, spectrum, input.domainMeters);
    const bundle = createComparisonWaterMaterial({
      linearHistory: supportsFloatHistoryFiltering(renderer),
      wakeResolution: effectiveWaveResolution, foamResolution, pipeline: backend === 'fft' ? pipeline : null,
      domain: input.domainMeters, neutral: sceneId === 'wave-only', tier: initialTier,
      environment: scene.environment ?? getCachedProceduralSkyTexture(getEnvironmentPreset(DEFAULT_ENVIRONMENT_PRESET_ID)),
      amplitudeScale: gerstnerAmplitudeScale(input.seaState), windDirectionRad: input.windDirectionRad,
      shore, shores, worldSpace: production, hullExclusions,
    });
    const history = createComparisonSurfaceHistory(
      renderer, pipeline, bundle, input.domainMeters, poseAt,
      seconds => { if (backend === 'fft') pipeline.run(seconds); },
      {
        followFoam: production, lengthMeters, beamMeters, waveResolution: effectiveWaveResolution, foamResolution,
        foamEmitters: pose => {
          const anchors: readonly MarineFoamEmitter[] = scene.userData.marinePropulsors?.sample(pose) ?? [];
          if (!foamEmitters) return anchors;
          // DP 推力和故障来自实时指令，位置、桨径与浸深从当前可见模型读取。
          return foamEmitters(pose).map(source => {
            const anchor = source.id ? anchors.find(anchor => anchor.id === source.id) : undefined;
            return anchor ? { ...anchor, headingRad: source.headingRad, activity: source.activity } : source;
          });
        },
      },
    );
    const next = { pipeline, bundle, history, active: true };
    lastBgFftTimeRef.current = -Infinity;
    lastSeeThroughRef.current = null;
    scene.userData.marineFoamField = history;
    setResources(next);
    return () => {
      next.active = false;
      if (scene.userData.marineFoamField === history) delete scene.userData.marineFoamField;
      history.dispose();
      bundle.dispose();
      pipeline.dispose();
    };
  }, [renderer, scene, backend, sceneId, input, spectrum, initialTier, effectiveWaveResolution, foamResolution,
    poseAt, shore, shores, production, hullExclusions, lengthMeters, beamMeters, foamEmitters]);

  useEffect(() => {
    if (!bundle) return;
    const shared = scene.userData.marineEnvRadiance;
    const environment = production && shared?.presetId === config.presetId && shared?.texture
      ? shared.texture : sky;
    bundle.setLighting({
      environment, colors: config.colors, fogColor: config.fogColor, sunDirection: config.sunDirection,
      sunColor: getEnvironmentPreset(config.presetId ?? DEFAULT_ENVIRONMENT_PRESET_ID).sun.color,
      sunIllumination: config.sunIllumination,
    });
  }, [bundle, config, production, scene, sky]);
  useEffect(() => {
    if (resetRef.current === resetToken) return;
    resetRef.current = resetToken;
    history?.reset();
    lastBgFftTimeRef.current = -Infinity;
  }, [history, resetToken]);
  const geometry = useMemo(() => {
    // 周期 FFT 的 N 个样本对应 N 个间隔；闭合端点复用第 0 个样本。
    const intervals = backend === 'fft' ? resolution : 256;
    const domain = config.spectrum.domainMeters;
    return createMarineSurfaceGeometry(domain, intervals, nearCellMeters);
  }, [backend, resolution, nearCellMeters, config.spectrum.domainMeters]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const farGeometry = useMemo(() => {
    if (!config.production) return null;
    const domain = config.spectrum.domainMeters;
    const intervals = backend === 'fft' ? resolution : 256;
    const cell = Math.max(8, domain / intervals, nearCellMeters * 4);
    return createMarineFarGeometry(domain, domain / cell);
  }, [config.production, config.spectrum.domainMeters, backend, resolution, nearCellMeters]);
  const farMaterial = useMemo(() => config.production ? bundle?.createFarMaterial() : null, [config.production, bundle]);
  useEffect(() => () => { farGeometry?.dispose(); }, [farGeometry]);
  useEffect(() => () => { farMaterial?.dispose(); }, [farMaterial]);
  const farRef = useRef<Mesh>(null);
  const meshRef = useRef<Mesh>(null);
  const metrics = useRef({ frames: 0, time: 0, validating: false });
  const advance = (seconds: number, deltaSec = 1 / 60) => {
    if (!bundle || !resources?.active || metrics.current.validating) return;
    bundle.rippleBands.value = tier === 'high' ? 3 : tier === 'medium' ? 2 : 1;
    bundle.opticalOctaves.value = config.calmWater ? 0 : (tier === 'high' ? 8 : tier === 'medium' ? 3 : 0);
    const pose = config.poseAt(seconds);
    if (!history || history.stats().steps === 0) {
      bundle.wakeOrigin.value.set(Math.round(pose.x / 48) * 48, Math.round(pose.z / 48) * 48);
    }
    bundle.shipPose.value.set(pose.x, pose.z, pose.headingRad);
    bundle.shipDynamics.value.set(
      pose.speedMps,
      config.lengthMeters ?? 180,
      config.beamMeters ?? 20,
      history?.stats().vesselSource === false ? 0 : 1,
    );
    const plume = config.sedimentPlumeSampler?.() ?? config.sedimentPlume;
    if (plume) {
      bundle.plumeParams.value.set(plume.x, plume.z, plume.radiusMeters, plume.opacity);
    } else {
      bundle.plumeParams.value.set(0, 0, 0, 0);
    }
    const cutaway = config.waterCutawaySampler?.();
    const targetStrength = cutaway?.enabled ? 1 : 0;
    const blendAlpha = Math.min(1, Math.max(0.02, deltaSec * 3.5));
    bundle.cutawayStrength.value += (targetStrength - bundle.cutawayStrength.value) * blendAlpha;
    bundle.cutawayCenter.value.set(cutaway?.centerX ?? pose.x, cutaway?.centerZ ?? pose.z);
    bundle.cutawayRadius.value = cutaway?.radiusM ?? 120;
    bundle.cutawayMinAlpha.value = cutaway?.minAlpha ?? 0.2;
    const seeThrough = sceneId !== 'wave-only' && (bundle.cutawayStrength.value > 0.005 || camera.position.y < MARINE_WATER_BASE_Y + 0.15);
    if (lastSeeThroughRef.current !== seeThrough) {
      lastSeeThroughRef.current = seeThrough;
      bundle.material.transparent = seeThrough;
      bundle.material.depthWrite = !seeThrough;
      bundle.material.forceSinglePass = seeThrough;
      bundle.material.side = seeThrough ? DoubleSide : FrontSide;
      bundle.material.needsUpdate = true;
    }
    history?.advance(seconds);
    // 整个局部波域必须落在细网格内；网格与波域同原点，背景相位仍锚定世界。
    bundle.origin.value.copy(bundle.wakeOrigin.value);
    meshRef.current?.position.set(bundle.origin.value.x, MARINE_WATER_BASE_Y, bundle.origin.value.y);
    farRef.current?.position.set(bundle.origin.value.x, MARINE_WATER_BASE_Y, bundle.origin.value.y);
    const renderedTime = history?.stats().time ?? seconds;
    if (backend === 'fft' && pipeline) {
      const throttleBg = Boolean(config.production && tier !== 'high');
      if (!throttleBg || renderedTime - lastBgFftTimeRef.current >= 1 / 30 || renderedTime < lastBgFftTimeRef.current) {
        pipeline.run(renderedTime);
        lastBgFftTimeRef.current = renderedTime;
      }
    }
    bundle.time.value = renderedTime;
    bundle.shallowEnabled.value = shallowEnabled ? 1 : 0;
    const backdrop = scene.userData.marineShallowBackdrop;
    bundle.shallowTexture.value = backdrop?.texture ?? bundle.emptyTexture;
    const planar = scene.userData.marinePlanarReflection;
    bundle.planarStrength.value = planar?.strength ?? 0;
    bundle.planarTexture.value = planar?.texture ?? bundle.emptyTexture;
    if (planar) {
      bundle.planarMatrix.value.copy(planar.matrix);
    }
    metrics.current.frames += 1;
    metrics.current.time = renderedTime;
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useFrame((state, delta) => {
    const seconds = visualTime(state, delta);
    advanceRef.current(config.timeSampler?.(seconds) ?? seconds, Math.min(0.05, Math.max(0, delta)));
  });
  useEffect(() => {
    const metricsState = metrics.current;
    const step = (seconds: number) => advanceRef.current(seconds);
    window.__marineStageAdvance = step;
    let active = true;
    const waiting: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const lock = async () => {
      if (!active) throw new Error('Surface sampler disposed');
      if (metrics.current.validating) await new Promise<void>((resolve, reject) => waiting.push({ resolve, reject }));
      else metrics.current.validating = true;
    };
    const unlock = () => {
      if (!active) return;
      const next = waiting.shift();
      if (next) next.resolve();
      else metrics.current.validating = false;
    };
    const sampleMaterial = bundle?.createSurfaceProbeMaterial();
    const sampleScene = new Scene();
    if (sampleMaterial) {
      const mesh = new Mesh(geometry, sampleMaterial);
      mesh.position.y = MARINE_WATER_BASE_Y;
      sampleScene.add(mesh);
    }
    const sampleCamera = new OrthographicCamera(-0.05, 0.05, 0.05, -0.05, 0.1, 200);
    sampleCamera.coordinateSystem = renderer.coordinateSystem;
    sampleCamera.updateProjectionMatrix();
    sampleCamera.up.set(0, 0, -1);
    const sampleTarget = new RenderTarget(8, 1, { type: FloatType });
    const probe: ComparisonOceanProbe = {
      history: () => history?.stats() ?? null,
      readHistory: async () => {
        if (!history) throw new Error('Surface history not ready');
        await lock();
        try { return await history.readDiagnostics(); }
        finally { unlock(); }
      },
      setSources: (vessel, natural) => history?.setSources(vessel, natural),
      injectFoam: (x, z, radius) => history?.injectFoam(x, z, radius),
      sampleSurface: async points => {
        if (!sampleMaterial) throw new Error('Ocean is not ready for sampling');
        // 普通 useFrame 消费者先完成本帧推进；小批命令提交后不占用 GPU 等待锁。
        await Promise.resolve();
        const camera = sampleCamera;
        const target = sampleTarget;
        const result: Awaited<ReturnType<ComparisonOceanProbe['sampleSurface']>> = [];
        for (let start = 0; start < points.length; start += 8) {
          await lock();
          const batch = points.slice(start, start + 8), outside: boolean[] = [];
          const time = metrics.current.time, previous = renderer.getRenderTarget(), autoClear = renderer.autoClear;
          let copy: ReturnType<WebGPURenderer['readRenderTargetPixelsAsync']>;
          try {
            if (!active) throw new Error('Surface sampler disposed');
            target.viewport.set(0, 0, 8, 1); target.scissorTest = false;
            renderer.setRenderTarget(target); renderer.clear(); renderer.autoClear = false;
            for (const object of sampleScene.children) object.position.set(bundle?.origin.value.x ?? 0, MARINE_WATER_BASE_Y, bundle?.origin.value.y ?? 0);
            batch.forEach(([x, z], index) => {
              const isOutside = Boolean(config.production && bundle && Math.max(Math.abs(x - bundle.origin.value.x), Math.abs(z - bundle.origin.value.y)) > config.spectrum.domainMeters / 2);
              outside.push(isOutside);
              if (isOutside) return;
              camera.position.set(x, 100, z); camera.lookAt(x, MARINE_WATER_BASE_Y, z);
              target.viewport.set(index, 0, 1, 1); target.scissor.set(index, 0, 1, 1); target.scissorTest = true;
              renderer.setRenderTarget(target); renderer.render(sampleScene, camera);
            });
            // 两种 backend 均在首个 await 前把纹理拷贝提交到独立读回缓冲。
            copy = renderer.readRenderTargetPixelsAsync(target, 0, 0, batch.length, 1);
          } finally {
            target.viewport.set(0, 0, 8, 1); target.scissorTest = false;
            renderer.autoClear = autoClear; renderer.setRenderTarget(previous); unlock();
          }
          const pixels = await copy;
          if (!active) throw new Error('Surface sampler disposed');
          batch.forEach(([x, z], index) => result.push(outside[index]
            ? { x, z, height: MARINE_WATER_BASE_Y, slopeX: 0, slopeZ: 0, time }
            : { x, z, height: pixels[index * 4], slopeX: pixels[index * 4 + 1], slopeZ: pixels[index * 4 + 2], time }));
        }
        return result;
      },
      reference: () => ({
        hs: significantWaveHeight(fftOceanSnapshot(spectrum, config.spectrum.domainMeters, 0).heights),
        resolution,
      }),
      pointQueryKind: MAIN_THREAD_POINT_QUERY_KIND,
      measurePointQueryMs: (samples = 60) => {
        const start = performance.now();
        for (let i = 0; i < samples; i += 1) {
          fftOceanRenderedHeightAt(spectrum, config.spectrum.domainMeters, i * 0.1, 12.3, -45.6);
        }
        return (performance.now() - start) / samples;
      },
      validateCurrentField: async () => {
        if (!pipeline) throw new Error('The current algorithm is not FFT');
        await lock();
        const seconds = metrics.current.time;
        try {
          const actual = await pipeline.readField();
          const n = spectrum.resolution;
          const domain = config.spectrum.domainMeters;
          let maxAbsError = 0;
          for (let sample = 0; sample < 12; sample += 1) {
            const x = (sample * 31) % n;
            const z = (sample * 47) % n;
            const expected = fftOceanFieldAt(spectrum, domain, seconds, x * domain / n, z * domain / n);
            const i = z * n + x;
            maxAbsError = Math.max(maxAbsError, Math.abs(actual.heights[i] - expected.height),
              Math.abs(actual.dx[i] - expected.displacementX), Math.abs(actual.dz[i] - expected.displacementZ));
          }
          return { maxAbsError, resolution: n, samples: 12 };
        } finally { unlock(); }
      },
      identity: () => ({
        ...comparisonRendererIdentity(renderer), backend, frames: metrics.current.frames,
        readbacks: pipeline?.stats().readbacks ?? 0, time: metrics.current.time,
        material: 'shared-comparison-water', resourceGeneration: pipeline?.stats().generation ?? 0,
      }),
      features: () => ({
        optics: sceneId === 'feature-parity' ? 'shared' : 'neutral',
        ibl: sceneId === 'feature-parity' && (config.production ? scene.environment === bundle?.environment : scene.environment === sky),
        planar: Boolean(scene.userData.marinePlanarReflection?.texture),
        foam: Boolean(history && sceneId === 'feature-parity' && scene.userData.marineFoamField === history),
        shallow: Boolean(shallowEnabled && scene.userData.marineShallowBackdrop),
      }),
      validate: async () => {
        await lock();
        let err2 = 0; let ref2 = 0; let maxAbsError = 0; let displacementMaxAbsError = 0;
        try {
          for (const n of [8, 16, 32]) {
            const data = new Float32Array(n * n * 2);
            const omegas = new Float32Array(n * n);
            data[(n + 2) * 2] = n * n;
            data[(n + 2) * 2 + 1] = n * n * 0.2;
            omegas[n + 2] = Math.sqrt(9.81 * 2 * Math.PI * Math.sqrt(5) / 512);
            const known: ComplexGrid = { data, omegas, resolution: n };
            const check = createComparisonOceanPipeline(renderer, known, 512);
            try {
              for (const seconds of [0, 1.25]) {
                check.run(seconds);
                const actual = await check.readField();
                for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
                  const expected = fftOceanFieldAt(known, 512, seconds, i * 512 / n, j * 512 / n);
                  const index = j * n + i;
                  const delta = actual.heights[index] - expected.height;
                  err2 += delta * delta; ref2 += expected.height ** 2;
                  maxAbsError = Math.max(maxAbsError, Math.abs(delta));
                  displacementMaxAbsError = Math.max(displacementMaxAbsError,
                    Math.abs(actual.dx[index] - expected.displacementX), Math.abs(actual.dz[index] - expected.displacementZ));
                }
              }
            } finally { check.dispose(); }
          }
          const relativeL2 = Math.sqrt(err2 / Math.max(ref2, 1e-20));
          return { ok: relativeL2 < 2e-4 && displacementMaxAbsError < 1e-3, relativeL2, maxAbsError, displacementMaxAbsError };
        } finally { unlock(); }
      },
    };
    window.__comparisonOcean = probe;
    surfaceRef.current = probe;
    if (config.production) scene.userData.marineOcean = probe;
    return () => {
      active = false;
      for (const task of waiting.splice(0)) task.reject(new Error('Surface sampler disposed'));
      metricsState.validating = false;
      if (scene.userData.marineOcean === probe) delete scene.userData.marineOcean;
      sampleMaterial?.dispose(); sampleTarget.dispose();
      if (surfaceRef.current === probe) surfaceRef.current = null;
      if (window.__comparisonOcean === probe) delete window.__comparisonOcean;
      if (window.__marineStageAdvance === step) delete window.__marineStageAdvance;
    };
  }, [backend, bundle, geometry, history, pipeline, renderer, resolution, scene, sceneId, shallowEnabled, sky, spectrum, surfaceRef, config]);
  if (!bundle) return null;
  return <>
    {farGeometry && farMaterial ? <mesh ref={farRef} name="marine-far-ocean" geometry={farGeometry} material={farMaterial} position={[0, MARINE_WATER_BASE_Y, 0]} /> : null}
    <mesh ref={meshRef} name="marine-comparison-water" geometry={geometry} material={bundle.material} position={[0, MARINE_WATER_BASE_Y, 0]} />
  </>;
}

export function ComparisonWater(props: {
  config: SharedOceanConfig; backend: ComparisonBackend; scene: ComparisonSceneId; tier: 'high' | 'medium' | 'low';
  resolution: 128 | 256 | 512; shallowEnabled: boolean; reflectionEnabled: boolean; resetToken: number;
  surfaceRef: React.MutableRefObject<ComparisonOceanProbe | null>;
}) {
  const full = props.scene === 'feature-parity';
  return (
    <>
      <ShallowBackdrop enabled={full && props.shallowEnabled} />
      {full ? <MarinePlanarReflection planeY={MARINE_WATER_BASE_Y} enabled={props.reflectionEnabled && props.tier === 'high'} /> : null}
      <SharedOceanSurface {...props} shallowEnabled={full && props.shallowEnabled} />
    </>
  );
}
