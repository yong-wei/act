import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ENVIRONMENT_PRESET_ID,
  SCENE_ENVIRONMENT_PRESETS,
} from '../scene/environment/environment-presets';

const ENV_DIR = path.join(process.cwd(), 'src/resources/simulations/scene/environment');

const readSource = (file: string) => readFileSync(path.join(ENV_DIR, file), 'utf8');

describe('environment preset catalog', () => {
  it('offers exactly five presets sharing the video environment language', () => {
    expect(SCENE_ENVIRONMENT_PRESETS.map((preset) => preset.id)).toEqual([
      'open-sea',
      'dawn-haze',
      'sunset-warm',
      'overcast',
      'storm-blue',
    ]);
    expect(SCENE_ENVIRONMENT_PRESETS.map((preset) => preset.label)).toEqual([
      '开阔海',
      '薄雾黎明',
      '暖色日落',
      '阴云',
      '风暴蓝',
    ]);
    expect(DEFAULT_ENVIRONMENT_PRESET_ID).toBe('open-sea');
  });

  it('defines complete procedural TSL sky, cloud, and horizon profiles without .webp texture dependencies', () => {
    const presetsSrc = readSource('environment-presets.ts');
    const sceneSrc = readSource('environment-scene.tsx');
    expect(presetsSrc).not.toContain('/assets/simulation-scene/');
    expect(presetsSrc).not.toContain('.webp');
    expect(sceneSrc).not.toContain('useTexture');
    expect(sceneSrc).not.toContain('.webp');
    for (const preset of SCENE_ENVIRONMENT_PRESETS) {
      expect(preset.sky.zenithColor).toMatch(/^#/);
      expect(preset.sky.horizonColor).toMatch(/^#/);
      expect(preset.sky.mieExponent).toBeGreaterThan(0);
      expect(preset.clouds.coverage).toBeGreaterThan(0);
      expect(preset.horizon.peakHeightMeters).toBeGreaterThan(0);
    }
  });

  it('carries complete lighting, fog, and water parameters per preset', () => {
    for (const preset of SCENE_ENVIRONMENT_PRESETS) {
      expect(preset.hemisphere.intensity).toBeGreaterThan(0);
      expect(preset.sun.intensity).toBeGreaterThan(0);
      expect(preset.sun.position).toHaveLength(3);
      expect(4500 * preset.fog.nearScale).toBeLessThan(18000 * preset.fog.farScale);
      expect(preset.water.waterColor).toMatch(/^#/);
      expect(preset.water.deepColor).toMatch(/^#/);
      expect(preset.water.horizonColor).toMatch(/^#/);
    }
  });
});

describe('environment scene body is theme-decoupled', () => {
  it('drives scene body from the preset rather than the platform theme', () => {
    const scene = readSource('environment-scene.tsx');
    expect(scene).toContain('<fog attach="fog"');
    expect(scene).not.toContain('SIMULATION_SCENE_THEMES');
    expect(scene).not.toContain('sceneTheme');
  });

  it('mounts EnvironmentScene with a manual preset switcher in the sample experiment', () => {
    const destroyer = readFileSync(
      path.join(process.cwd(), 'src/resources/simulations/simulations/destroyer-simulation.tsx'), 'utf8'
    );
    expect(destroyer).toContain('<EnvironmentScene');
    const switcher = readFileSync(
      path.join(process.cwd(), 'src/resources/simulations/components/camera-view-switcher.tsx'), 'utf8'
    );
    expect(switcher).toContain('<EnvironmentPresetSwitcher');
    expect(destroyer).not.toContain('function SkyDome(');
    expect(destroyer).not.toContain('function ProceduralClouds(');
  });

  it('keeps the module free of Remotion coupling', () => {
    for (const file of ['environment-presets.ts', 'environment-scene.tsx', 'environment-state.tsx']) {
      const source = readSource(file);
      expect(source).not.toContain('remotion');
      expect(source).not.toContain('@remotion');
    }
  });
});
