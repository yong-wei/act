'use client';

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RenderPipeline, type WebGPURenderer } from 'three/webgpu';
import { dot, float, pass, screenUV, smoothstep, vec2, vec3, vec4 } from 'three/tsl';
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js';

import { useSceneQuality } from '../quality/quality-state';

/**
 * 两种图形后端都由 MarineCanvas 创建带 MSAA 的 WebGPURenderer，主场景只消除一次锯齿。
 * 用两个低分辨率的可分离卷积通道提取高亮区和局部反差，保持栏杆与舷号的原始采样。
 */
export function ScenePostEffects() {
  const renderer = useThree(state => state.gl) as unknown as WebGPURenderer;
  const scene = useThree(state => state.scene);
  const camera = useThree(state => state.camera);
  const { tier, params } = useSceneQuality();
  const bundle = useMemo(() => {
    if (!params.postEnabled) return null;
    const pipeline = new RenderPipeline(renderer);
    const scenePass = pass(scene, camera);
    const color = scenePass.getTextureNode('output');
    const blur = gaussianBlur(color, null, 1, { resolutionScale: tier === 'high' ? 0.33 : 0.25 });
    const soft = blur.rgb;
    const glow = smoothstep(0.63, 1.5, dot(soft, vec3(0.2126, 0.7152, 0.0722)));
    const contrast = color.rgb.sub(soft).clamp(-0.1, 0.1).mul(0.095);
    const radius = screenUV.sub(vec2(0.5));
    const vignette = float(1).sub(smoothstep(0.045, 0.5, dot(radius, radius)).mul(0.29));
    const result = color.rgb.add(contrast).max(0).add(soft.mul(glow.mul(0.21))).mul(vignette);
    pipeline.outputNode = vec4(result, color.a);
    return { pipeline, scenePass, blur };
  }, [renderer, scene, camera, tier, params.postEnabled]);
  useEffect(() => () => {
    bundle?.pipeline.dispose();
    bundle?.scenePass.dispose();
    bundle?.blur.dispose();
  }, [bundle]);
  useFrame(() => {
    if (bundle) bundle.pipeline.render();
    else renderer.render(scene, camera);
  }, 1);
  return null;
}
