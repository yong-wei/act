'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { clipReflectionToWater } from './reflection-clip';

import { marineGpuTimerBeginPass, marineGpuTimerBind, marineGpuTimerEndPass, pollMarineGpuTimer } from '../quality/gpu-frame-timer';

/**
 * 反射 pass 隐藏名单（#2118 复审扩展）：以 `marine-` 前缀约定标识一切水面
 * 自身与教学/辅助叠层——水面/尾迹（防递归）、教学标注、引导线、轨迹、网格。
 * 环境物与船体保持可见（倒影主体）。
 */
export const REFLECTION_HIDDEN_NAME_PREFIX = 'marine-';

export const MARINE_PLANAR_REFLECTION_SCENE_KEY = 'marinePlanarReflection';

export interface MarinePlanarReflectionBinding {
  readonly texture: THREE.Texture;
  readonly target: THREE.WebGLRenderTarget;
  /** 世界→反射 RT 采样的纹理矩阵（bias × projection × view）。 */
  readonly matrix: THREE.Matrix4;
  readonly strength: number;
  readonly planeY: number;
}

/** 反射目标最长复用秒数（复审）：覆盖未显式采样的姿态起伏（升沉/横摇）。 */
const MAX_REFLECTION_AGE_SECONDS = 0.5;
/** 运动状态下两次反射重画的最小时间间隔（秒），兼顾动态流畅与中端显卡负载。 */
const MIN_REFLECTION_INTERVAL_SECONDS = 0.12;

/** 裁剪偏置：NDC → 纹理 UV。 */
const BIAS_MATRIX = new THREE.Matrix4().set(
  0.5, 0, 0, 0.5,
  0, 0.5, 0, 0.5,
  0, 0, 0.5, 0.5,
  0, 0, 0, 1,
);

/**
 * 受控高档平面反射（#2118）：平均水面（y=planeY）镜像相机渲染场景（隐藏
 * `marine-` 前缀叠层防递归/防教学线泄漏），低分辨率 RT、相机/主体运动或
 * **主体转向**触发更新（静止零成本）；水面片元经纹理矩阵投影采样得到倒影。
 * 禁用（质量降档/显式关闭）时释放渲染目标并在重启用时按需重建。
 */
export function MarinePlanarReflection({
  planeY,
  enabled,
  subjectPositionSampler,
  subjectHeadingSampler,
  resolution = 512,
  strength = 0.85,
}: {
  readonly planeY: number;
  readonly enabled: boolean;
  readonly subjectPositionSampler?: () => { readonly x: number; readonly z: number } | undefined;
  /** 主体航向采样（#2118 复审）：原地转向使反射缓存失效。 */
  readonly subjectHeadingSampler?: () => number | undefined;
  readonly resolution?: number;
  readonly strength?: number;
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const mirrorCamera = useMemo(() => new THREE.PerspectiveCamera(), []);
  const lookAtVecRef = useRef(new THREE.Vector3());
  const publishedBindingRef = useRef<{
    texture: THREE.Texture | null;
    target: THREE.WebGLRenderTarget | null;
    matrix: THREE.Matrix4;
    strength: number;
    planeY: number;
  }>({
    texture: null,
    target: null,
    matrix: new THREE.Matrix4(),
    strength: 0,
    planeY,
  });
  // RT 按需创建/释放：禁用即 dispose（降档不滞留 GPU 资源），重启用重建。
  const renderTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const stateRef = useRef({
    lastCameraPosition: new THREE.Vector3(Infinity, 0, 0),
    lastCameraQuaternion: new THREE.Quaternion(),
    lastProjection: new THREE.Matrix4(),
    lastSubject: new THREE.Vector2(Infinity, 0),
    lastSubjectHeading: Number.NaN,
    textureMatrix: new THREE.Matrix4(),
    hasRendered: false,
    lastRenderTimeSeconds: Number.NaN,
    cachedHideCandidates: [] as THREE.Object3D[],
    hiddenBuffer: [] as THREE.Object3D[],
    lastHideScanMs: -Infinity,
    lastSceneChildrenCount: -1,
    lastPropulsorsRef: undefined as unknown,
  });

  useEffect(() => {
    const reflectionState = stateRef.current;
    return () => {
      renderTargetRef.current?.dispose();
      renderTargetRef.current = null;
      reflectionState.cachedHideCandidates.length = 0;
      reflectionState.hiddenBuffer.length = 0;
      reflectionState.lastHideScanMs = -Infinity;
      reflectionState.lastSceneChildrenCount = -1;
      reflectionState.lastPropulsorsRef = undefined;
      if (scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY]) {
        delete scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY];
      }
    };
  }, [scene]);

  const releaseBinding = () => {
    if (scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY]) {
      delete scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY];
    }
    renderTargetRef.current?.dispose();
    renderTargetRef.current = null;
    stateRef.current.hasRendered = false;
    stateRef.current.cachedHideCandidates.length = 0;
    stateRef.current.hiddenBuffer.length = 0;
    stateRef.current.lastHideScanMs = -Infinity;
    stateRef.current.lastSceneChildrenCount = -1;
    stateRef.current.lastPropulsorsRef = undefined;
  };

  useFrame(() => {
    if (!enabled || scene.userData.marinePlanarReflectionSuspended === true) {
      releaseBinding();
      return;
    }
    const state = stateRef.current;
    const subject = subjectPositionSampler?.();
    const subjectHeading = subjectHeadingSampler?.();
    const subjectMoved =
      subject === undefined ||
      Math.hypot(subject.x - state.lastSubject.x, subject.z - state.lastSubject.y) > 3;
    // 原地转向（位置/相机都不动）同样使旧倒影失效（复审修复）。
    const subjectTurned =
      subjectHeading === undefined
        ? false
        : Number.isNaN(state.lastSubjectHeading) ||
          Math.abs(subjectHeading - state.lastSubjectHeading) > 0.02;
    const cameraMoved =
      !camera.projectionMatrix.equals(state.lastProjection) ||
      camera.position.distanceTo(state.lastCameraPosition) > 1.5 ||
      Math.abs(camera.quaternion.angleTo(state.lastCameraQuaternion)) > 0.004;
    // 有界时效刷新（复审修复）：主体升沉/横摇等姿态变化不经显式采样——
    // 最长 MAX_REFLECTION_AGE_SECONDS 强制重画一次，倒影不冻结。
    const nowSeconds = performance.now() / 1000;
    const stale =
      Number.isNaN(state.lastRenderTimeSeconds) ||
      nowSeconds - state.lastRenderTimeSeconds > MAX_REFLECTION_AGE_SECONDS;
    if (state.hasRendered && !cameraMoved && !subjectMoved && !subjectTurned && !stale) {
      return; // 静止场景不重画（默认无每帧反射成本）。
    }
    if (state.hasRendered && !stale && nowSeconds - state.lastRenderTimeSeconds < MIN_REFLECTION_INTERVAL_SECONDS) {
      return;
    }
    state.lastRenderTimeSeconds = nowSeconds;
    state.lastCameraPosition.copy(camera.position);
    state.lastCameraQuaternion.copy(camera.quaternion);
    state.lastProjection.copy(camera.projectionMatrix);
    if (subject) state.lastSubject.set(subject.x, subject.z);
    if (subjectHeading !== undefined) state.lastSubjectHeading = subjectHeading;

    if (
      renderTargetRef.current &&
      (renderTargetRef.current.width !== resolution || renderTargetRef.current.height !== resolution)
    ) {
      renderTargetRef.current.dispose();
      renderTargetRef.current = null;
    }
    if (!renderTargetRef.current) {
      renderTargetRef.current = new THREE.WebGLRenderTarget(resolution, resolution, {
        depthBuffer: true,
      });
    }
    const renderTarget = renderTargetRef.current;

    // 镜像相机：位置/朝向/上向量按水平面 y=planeY 反射，投影复制主相机。
    const source = camera as THREE.PerspectiveCamera;
    mirrorCamera.fov = source.fov;
    mirrorCamera.aspect = source.aspect;
    mirrorCamera.near = source.near;
    mirrorCamera.far = source.far;
    mirrorCamera.position.set(source.position.x, 2 * planeY - source.position.y, source.position.z);
    const lookAt = lookAtVecRef.current;
    source.getWorldDirection(lookAt).multiplyScalar(1000).add(source.position);
    mirrorCamera.up.set(source.up.x, -source.up.y, source.up.z);
    mirrorCamera.lookAt(lookAt.x, 2 * planeY - lookAt.y, lookAt.z);
    mirrorCamera.updateMatrixWorld();
    mirrorCamera.coordinateSystem = gl.coordinateSystem;
    mirrorCamera.projectionMatrix.copy(source.projectionMatrix);
    if (!clipReflectionToWater(mirrorCamera, planeY)) {
      // 无有效镜面时继续使用环境反射，不能采样上一帧的船影。
      delete scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY];
      state.hasRendered = false;
      return;
    }

    state.textureMatrix
      .copy(BIAS_MATRIX)
      .multiply(mirrorCamera.projectionMatrix)
      .multiply(mirrorCamera.matrixWorldInverse);

    const reflectionState = stateRef.current;
    const hideNowMs = performance.now();
    const sceneChildrenCount = scene.children.length;
    const propulsorsRef = scene.userData.marinePropulsors;
    if (
      hideNowMs - reflectionState.lastHideScanMs >= 750
      || reflectionState.lastSceneChildrenCount !== sceneChildrenCount
      || reflectionState.lastPropulsorsRef !== propulsorsRef
    ) {
      reflectionState.cachedHideCandidates.length = 0;
      scene.traverse((object) => {
        if (object.name.startsWith(REFLECTION_HIDDEN_NAME_PREFIX) || object.userData?.marineSkipReflection === true) {
          reflectionState.cachedHideCandidates.push(object);
        }
      });
      reflectionState.lastHideScanMs = hideNowMs;
      reflectionState.lastSceneChildrenCount = sceneChildrenCount;
      reflectionState.lastPropulsorsRef = propulsorsRef;
    }
    const hidden = reflectionState.hiddenBuffer;
    hidden.length = 0;
    for (let i = 0; i < reflectionState.cachedHideCandidates.length; i += 1) {
      const object = reflectionState.cachedHideCandidates[i]!;
      if (object.visible) {
        hidden.push(object);
        object.visible = false;
      }
    }
    const previousTarget = gl.getRenderTarget();
    const previousShadowAutoUpdate = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(renderTarget);
    gl.clear(true, true, true);
    // 真实 GPU 计时（#2120）：绑定**本组件的 R3F renderer**（查询与渲染同一
    // 上下文——多 canvas 页面不取别人的），对受控反射 pass 非阻塞测量；
    // 无扩展时空操作，结果由证据探针如实报告。
    const legacyTimer = (gl as unknown as { isWebGLRenderer?: boolean }).isWebGLRenderer === true;
    if (legacyTimer) {
      marineGpuTimerBind(gl);
      marineGpuTimerBeginPass();
    }
    try {
      gl.render(scene, mirrorCamera);
    } finally {
      gl.shadowMap.autoUpdate = previousShadowAutoUpdate;
      if (legacyTimer) {
        marineGpuTimerEndPass();
        pollMarineGpuTimer();
      }
      gl.setRenderTarget(previousTarget);
      for (const object of hidden) object.visible = true;
      hidden.length = 0;
    }

    const published = publishedBindingRef.current;
    published.texture = renderTarget.texture;
    published.target = renderTarget;
    published.matrix.copy(state.textureMatrix);
    published.strength = strength;
    published.planeY = planeY;
    scene.userData[MARINE_PLANAR_REFLECTION_SCENE_KEY] = published as MarinePlanarReflectionBinding;
    state.hasRendered = true;
  });

  return null;
}
