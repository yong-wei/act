'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DirectionalLight, HemisphereLight, PMREMGenerator as WebGPUPMREMGenerator, type WebGPURenderer } from 'three/webgpu';
import { useFrame, useThree } from '@react-three/fiber';

import { useSceneEnvironment } from './environment-state';
import { marineSceneResourceLedger } from '../quality/resource-ledger';
import {
  disposeMarineEnvironmentRadiance,
  MARINE_ENVIRONMENT_IBL_INTENSITY,
  MARINE_SHADOW_BOUNDS_METERS,
  marineRendererKey,
  marineSunFrameForSubject,
  resolveMarineEnvironmentRadiance,
  worldSunDirection,
  type MarinePmremSource,
} from './environment-radiance';
import {
  createProceduralCloudMaterial,
  createProceduralHorizonRing,
  createProceduralSkyMaterial,
  getCachedProceduralSkyTexture,
  releaseProceduralSkyTextureCache,
  retainProceduralSkyTextureCache,
} from './procedural-sky';
import { useMarineVisualTime } from '../frame/marine-frame-provider';
import { useSceneQuality } from '../quality/quality-state';

export interface EnvironmentSceneProps {
  /**
   * 主体（船）位置采样器（#2099）：方向光与阴影 target 围绕主体拟合并逐帧跟随，
   * 主体远离原点时阴影保持稳定；缺省退回世界原点（旧语义）。
   */
  readonly subjectPositionSampler?: () => { readonly x: number; readonly z: number };
}

interface PmremGeneratorLike {
  fromScene(scene: THREE.Scene, sigma?: number, near?: number, far?: number): { texture: THREE.Texture; dispose(): void };
  dispose(): void;
}

/** PMREMGenerator 按 renderer 复用（WebGPU 与 WebGL2 同源生成，Canvas 卸载统一释放）。 */
const rendererPmremGenerators = new WeakMap<object, PmremGeneratorLike>();

function pmremGeneratorFor(gl: THREE.WebGLRenderer): PmremGeneratorLike {
  let generator = rendererPmremGenerators.get(gl);
  if (!generator) {
    generator = 'isWebGPURenderer' in gl
      ? (new WebGPUPMREMGenerator(gl as unknown as WebGPURenderer) as unknown as PmremGeneratorLike)
      : (new THREE.PMREMGenerator(gl) as unknown as PmremGeneratorLike);
    rendererPmremGenerators.set(gl, generator);
    marineSceneResourceLedger.register({ id: `pmrem-generator:${marineRendererKey(gl)}`, kind: 'pmrem-generator' });
  }
  return generator;
}

/**
 * 全纯代码平台尺度环境（TSL 大气散射天穹、双层 FBM 云穹、3D 远岸山脉与同源光照/雾）。
 */
export function EnvironmentScene({ subjectPositionSampler }: EnvironmentSceneProps = {}) {
  const { preset } = useSceneEnvironment();
  const { params } = useSceneQuality();
  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const nodeLights = useMemo(() => {
    const sun = new DirectionalLight();
    sun.castShadow = params.shadowsEnabled;
    sun.shadow.mapSize.set(params.shadowMapSize, params.shadowMapSize);
    return { sun, fill: new DirectionalLight(), hemisphere: new HemisphereLight() };
  }, [params.shadowMapSize, params.shadowsEnabled]);
  useEffect(() => () => { nodeLights.sun.shadow.dispose(); }, [nodeLights]);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const sunTargetRef = useRef<THREE.Object3D>(null);
  const subjectPositionSamplerRef = useRef(subjectPositionSampler);
  useLayoutEffect(() => {
    subjectPositionSamplerRef.current = subjectPositionSampler;
  }, [subjectPositionSampler]);

  const skyMaterial = useMemo(() => createProceduralSkyMaterial(preset), [preset]);
  const cloudBundle = useMemo(() => createProceduralCloudMaterial(preset), [preset]);
  const horizonRing = useMemo(() => createProceduralHorizonRing(preset), [preset]);

  useEffect(() => () => { skyMaterial.dispose(); }, [skyMaterial]);
  useEffect(() => () => { cloudBundle.material.dispose(); }, [cloudBundle]);
  useEffect(() => () => { horizonRing.dispose(); }, [horizonRing]);

  const marineVisualTime = useMarineVisualTime();
  const skyGroupRef = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera);
  const shadowStateRef = useRef({ lastX: Number.NaN, lastZ: Number.NaN, lastUpdateMs: -Infinity });

  // 环境辐射（#2099 + 纯代码天空）：WebGPU 与 WebGL2 统一走 PMREMGenerator.fromScene(skyScene)，
  // 按 (renderer, preset) 缓存，不逐帧重生成，切换与卸载严格释放资源。
  useEffect(() => {
    const proceduralSkyTex = getCachedProceduralSkyTexture(preset);
    const source: MarinePmremSource = {
      fromSkyScene: (skyScene) => {
        try {
          const target = pmremGeneratorFor(gl).fromScene(skyScene, 0, 1, 10000);
          return target;
        } catch {
          const fallback = proceduralSkyTex.clone();
          fallback.mapping = THREE.EquirectangularReflectionMapping;
          fallback.needsUpdate = true;
          return { texture: fallback, dispose: () => fallback.dispose() };
        } finally {
          (skyScene.userData.disposeSkyScene as (() => void) | undefined)?.();
        }
      },
    };
    const skySceneFactory = () => {
      const skyScene = new THREE.Scene();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(100, 32, 16),
        new THREE.MeshBasicMaterial({ map: proceduralSkyTex, side: THREE.BackSide, toneMapped: false }),
      );
      skyScene.add(sphere);
      skyScene.userData.disposeSkyScene = () => {
        sphere.geometry.dispose();
        (sphere.material as THREE.Material).dispose();
      };
      return skyScene;
    };

    const rendererKey = marineRendererKey(gl);
    const entry = resolveMarineEnvironmentRadiance(source, skySceneFactory, preset.id, rendererKey);
    scene.environment = entry.texture;
    scene.environmentIntensity = MARINE_ENVIRONMENT_IBL_INTENSITY;
    scene.userData.marineEnvRadiance = {
      texture: entry.texture,
      cubeUVHeight: entry.cubeUVHeight,
      intensity: MARINE_ENVIRONMENT_IBL_INTENSITY,
    };
    return () => {
      if (scene.environment === entry.texture) scene.environment = null;
      if (scene.userData.marineEnvRadiance?.texture === entry.texture) {
        delete scene.userData.marineEnvRadiance;
      }
    };
  }, [gl, scene, preset]);

  // Canvas 卸载：释放本 renderer 的全部环境辐射缓存、PMREMGenerator 与引用计数的程序化天空纹理缓存。
  useEffect(() => {
    const rendererKey = marineRendererKey(gl);
    retainProceduralSkyTextureCache();
    return () => {
      disposeMarineEnvironmentRadiance(rendererKey);
      releaseProceduralSkyTextureCache();
      const generator = rendererPmremGenerators.get(gl);
      generator?.dispose();
      marineSceneResourceLedger.release(`pmrem-generator:${marineRendererKey(gl)}`);
      rendererPmremGenerators.delete(gl);
    };
  }, [gl]);

  useEffect(() => {
    shadowStateRef.current.lastX = Number.NaN;
    shadowStateRef.current.lastZ = Number.NaN;
    shadowStateRef.current.lastUpdateMs = -Infinity;
    if (params.shadowsEnabled) {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
    } else {
      gl.shadowMap.autoUpdate = true;
    }
    return () => {
      gl.shadowMap.autoUpdate = true;
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, preset, params.shadowsEnabled, params.shadowMapSize]);

  useFrame((state, delta) => {
    if (skyGroupRef.current) {
      skyGroupRef.current.position.set(camera.position.x, 0, camera.position.z);
    }
    cloudBundle.uTime.value = marineVisualTime(state, delta);
    const sunLight = sunLightRef.current;
    const sunTarget = sunTargetRef.current;
    const subject = subjectPositionSamplerRef.current?.() ?? { x: 0, z: 0 };
    if (sunLight && sunTarget) {
      const frame = marineSunFrameForSubject(preset, subject, {
        shadowMapSize: params.shadowsEnabled ? params.shadowMapSize : undefined,
      });
      sunLight.position.copy(frame.lightPosition);
      sunTarget.position.copy(frame.targetPosition);
      sunLight.target = sunTarget;
    }
    if (params.shadowsEnabled && gl.shadowMap.enabled) {
      if (gl.shadowMap.autoUpdate) gl.shadowMap.autoUpdate = false;
      const shadowState = shadowStateRef.current;
      const movedDist = Number.isNaN(shadowState.lastX)
        ? Infinity
        : Math.hypot(subject.x - shadowState.lastX, subject.z - shadowState.lastZ);
      const nowMs = performance.now();
      if (movedDist > 0.35 || nowMs - shadowState.lastUpdateMs >= 120) {
        gl.shadowMap.needsUpdate = true;
        shadowState.lastX = subject.x;
        shadowState.lastZ = subject.z;
        shadowState.lastUpdateMs = nowMs;
      }
    }
  });

  const fillPosition = useMemo(
    () => new THREE.Vector3(...preset.sun.position).multiplyScalar(-1000),
    [preset.sun.position],
  );

  useLayoutEffect(() => {
    const subject = subjectPositionSamplerRef.current?.() ?? { x: 0, z: 0 };
    const frame = marineSunFrameForSubject(preset, subject, {
      shadowMapSize: params.shadowsEnabled ? params.shadowMapSize : undefined,
    });
    nodeLights.hemisphere.color.set(preset.hemisphere.skyColor);
    nodeLights.hemisphere.groundColor.set(preset.hemisphere.groundColor);
    nodeLights.hemisphere.intensity = preset.hemisphere.intensity;
    nodeLights.sun.color.set(preset.sun.color);
    nodeLights.sun.intensity = preset.sun.intensity;
    nodeLights.sun.position.copy(frame.lightPosition);
    nodeLights.sun.castShadow = params.shadowsEnabled;
    nodeLights.sun.shadow.mapSize.set(params.shadowMapSize, params.shadowMapSize);
    Object.assign(nodeLights.sun.shadow.camera, {
      near: 100,
      far: 2200,
      left: -MARINE_SHADOW_BOUNDS_METERS,
      right: MARINE_SHADOW_BOUNDS_METERS,
      top: MARINE_SHADOW_BOUNDS_METERS,
      bottom: -MARINE_SHADOW_BOUNDS_METERS,
    });
    nodeLights.sun.shadow.camera.updateProjectionMatrix();
    nodeLights.sun.shadow.bias = -0.0004;
    nodeLights.sun.shadow.normalBias = 0.6;
    if (sunTargetRef.current) {
      sunTargetRef.current.position.copy(frame.targetPosition);
      nodeLights.sun.target = sunTargetRef.current;
    }
    nodeLights.fill.color.set(preset.fill.color);
    nodeLights.fill.intensity = preset.fill.intensity;
    nodeLights.fill.position.copy(fillPosition);
  }, [nodeLights, preset, params.shadowsEnabled, params.shadowMapSize, fillPosition]);

  return (
    <>
      <fog attach="fog" args={[preset.fog.color, 4500 * preset.fog.nearScale, 18000 * preset.fog.farScale]} />

      <primitive object={nodeLights.hemisphere} />
      <object3D ref={sunTargetRef} />
      <primitive object={nodeLights.sun} ref={sunLightRef} />
      <primitive object={nodeLights.fill} />

      {/* 相机相对纯代码天穹/云穹/远岸环：零静态贴图、天顶全连续无空洞 */}
      <group ref={skyGroupRef} renderOrder={-30}>
        <mesh name="procedural-sky-dome" position={[0, 0, 0]} renderOrder={-30} material={skyMaterial}>
          <sphereGeometry args={[11000 * preset.scale, 48, 28]} />
        </mesh>

        <mesh name="procedural-cloud-dome" position={[0, 0, 0]} renderOrder={-20} material={cloudBundle.material}>
          <sphereGeometry args={[9800 * preset.scale, 64, 28, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        </mesh>

        <mesh
          name="procedural-horizon-ring"
          position={[0, 0, 0]}
          renderOrder={-15}
          geometry={horizonRing.geometry}
          material={horizonRing.material}
        />
      </group>
    </>
  );
}

/** 预设最大太阳强度（归一基准）：开阔海 2.0。 */
const MAX_PRESET_SUN_INTENSITY = 2;

export function useEnvironmentWaterColors() {
  const { preset } = useSceneEnvironment();
  return useMemo(
    () => ({
      ...preset.water,
      sunDirection: worldSunDirection(preset),
      sunIllumination: preset.sun.intensity / MAX_PRESET_SUN_INTENSITY,
    }),
    [preset],
  );
}
