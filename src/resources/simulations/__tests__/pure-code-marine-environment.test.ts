import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import { SCENE_ENVIRONMENT_PRESETS } from '../scene/environment/environment-presets';
import {
  createProceduralCloudMaterial,
  createProceduralHorizonRing,
  createProceduralSkyMaterial,
  createProceduralSkyRadianceTexture,
  disposeProceduralSkyTextureCache,
} from '../scene/environment/procedural-sky';
import { MARINE_SCENE_LAYOUTS, type MarineEnvironmentObjectKind } from '../scene/environment/scene-layouts';
import { marineLayoutLevelTriangles } from '../scene/environment/scene-layout-objects';
import { getProceduralFoamNoiseTexture } from '../scene/water/procedural-foam-noise';

const ROOT = process.cwd();
const SCENE_DIR = path.join(ROOT, 'src/resources/simulations/scene');
const COMPARISON_DIR = path.join(ROOT, 'src/app/simulations/fft-ocean-comparison');

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('Phase 2 pure-code marine sky, clouds, water, and scenery contracts', () => {
  it('eliminates all /assets/simulation-scene/*.webp runtime references across scene & comparison modules', () => {
    const tslPureCodeModules = new Set([
      'procedural-sky.ts',
      'environment-scene.tsx',
      'environment-presets.ts',
      'scene-layout-objects.tsx',
      'ice-contact-field.tsx',
      'comparison-water-material.ts',
      'shared-ocean-surface.tsx',
      'marine-water.tsx',
      'comparison-water.tsx',
    ]);
    const files = [...walkTsFiles(SCENE_DIR), ...walkTsFiles(COMPARISON_DIR)];
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toMatch(/\/assets\/simulation-scene\/(?:environment|textures)\/[^\s'"]+\.webp/);
      if (tslPureCodeModules.has(path.basename(file))) {
        expect(src, file).not.toMatch(/\bnew\s+(?:THREE\.)?ShaderMaterial\b/);
      }
    }
  });

  it('synthesizes finite equirectangular sky textures, TSL sky/cloud materials, and 3D horizon rings for all 5 presets', () => {
    try {
      for (const preset of SCENE_ENVIRONMENT_PRESETS) {
        const tex = createProceduralSkyRadianceTexture(preset, 64, 32);
        const bytes = tex.image.data as Uint8Array;
        expect(bytes.length).toBe(64 * 32 * 4);
        let minLum = Infinity;
        let maxLum = -Infinity;
        for (let i = 0; i < bytes.length; i += 4) {
          const lum = bytes[i] + bytes[i + 1] + bytes[i + 2];
          minLum = Math.min(minLum, lum);
          maxLum = Math.max(maxLum, lum);
        }
        expect(maxLum).toBeGreaterThan(minLum);
        tex.dispose();

        const skyMat = createProceduralSkyMaterial(preset);
        expect(skyMat.side).toBe(THREE.BackSide);
        expect(skyMat.depthWrite).toBe(false);
        skyMat.dispose();

        const cloud = createProceduralCloudMaterial(preset);
        expect(cloud.material.transparent).toBe(true);
        expect(cloud.uTime.value).toBe(0);
        cloud.material.dispose();

        const horizon = createProceduralHorizonRing(preset);
        const pos = horizon.geometry.getAttribute('position');
        expect(pos.count).toBeGreaterThan(100);
        for (let i = 0; i < pos.count; i += 1) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
        horizon.dispose();
      }
    } finally {
      disposeProceduralSkyTextureCache();
    }
  });

  it('generates unified WebGPU/WebGL2 PMREM in EnvironmentScene without bypassing WebGPURenderer', () => {
    const envSceneSrc = readFileSync(path.join(SCENE_DIR, 'environment/environment-scene.tsx'), 'utf8');
    expect(envSceneSrc).toContain("PMREMGenerator as WebGPUPMREMGenerator");
    expect(envSceneSrc).toContain("from 'three/webgpu'");
    expect(envSceneSrc).toContain('pmremGeneratorFor(gl).fromEquirectangular(sky)');
    expect(envSceneSrc).not.toContain('environment.mapping = THREE.EquirectangularReflectionMapping;');
  });

  it('builds vertex-colored composite and simplified LOD geometries for all 14 layout object kinds', () => {
    const allKinds = new Set<MarineEnvironmentObjectKind>();
    for (const layout of Object.values(MARINE_SCENE_LAYOUTS)) {
      for (const obj of layout.objects) allKinds.add(obj.kind);
    }
    expect(allKinds.size).toBe(14);
    for (const kind of allKinds) {
      expect(marineLayoutLevelTriangles(kind, 'composite'), kind).toBeGreaterThan(0);
      expect(marineLayoutLevelTriangles(kind, 'simplified'), kind).toBeGreaterThan(0);
    }
  });

  it('synthesizes TSL procedural foam, crest translucency, animated plume, and horizon fog in comparison-water-material', () => {
    const matSrc = readFileSync(path.join(SCENE_DIR, 'water/comparison-water-material.ts'), 'utf8');
    expect(matSrc).toContain('getCapillarySlopeTexture');
    expect(matSrc).not.toContain('mx_noise_float');
    expect(matSrc).toContain('crestFactor');
    expect(matSrc).toContain('farFog');
    expect(matSrc).toContain('plumeCoverage');

    const foamTex = getProceduralFoamNoiseTexture();
    expect(foamTex.image.width).toBe(128);
    expect(foamTex.wrapS).toBe(THREE.RepeatWrapping);
  });
});
