import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { createMarineSurfaceGeometry } from '../scene/water/marine-surface-geometry';
import { fftOceanStaticSpectrum } from '../scene/water/fft-ocean';
import { formatWaveDirectionLabel, resolveExperimentWaveVisual } from '../scene/water/experiment-wave-sync';
import { cruiseCourseConfiguration, cruiseCourseDefaultSettings } from '../experiments/cruise-course';
import { SCENE_QUALITY_TIERS } from '../scene/quality/quality-tiers';
import { SHIP_WAVE_RESOLUTION } from '../scene/water/ship-wave-config';
import {
  recordCruiseRunObservation,
  type CruiseRunObservation,
} from '../experiments/cruise-evidence';

const SIM_ROOT = path.resolve(process.cwd(), 'src/resources/simulations');

function readSim(relPath: string): string {
  return fs.readFileSync(path.join(SIM_ROOT, relPath), 'utf8');
}

function triangleAreaXZ(geometry: ReturnType<typeof createMarineSurfaceGeometry>) {
  const pos = geometry.getAttribute('position');
  const idx = geometry.getIndex()!;
  let area = 0;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    const b = idx.getX(i + 1);
    const c = idx.getX(i + 2);
    const ax = pos.getX(a);
    const az = pos.getZ(a);
    area += Math.abs(
      (pos.getX(b) - ax) * (pos.getZ(c) - az) -
        (pos.getX(c) - ax) * (pos.getZ(b) - az),
    ) * 0.5;
  }
  return area;
}

const SAMPLE_OBS: CruiseRunObservation = {
  rollPeakDeg: 1.2,
  rollRmsDeg: 0.45,
  msiPercent: 2.1,
  finWorkMj: 0.8,
  propulsionWorkMj: 12.4,
  wearIntegralDeg: 15,
  maxFinAbsDeg: 6.5,
  finMomentSteadyNm: 12000,
  finMomentPeakNm: 45000,
  rollSteadyDeg: 0.25,
  headingSettlingS: 48,
  pax1AccelRms: 0.08,
  pax1AccelPeak: 0.22,
  pax1JerkRms: 0.04,
  pax2AccelRms: 0.09,
  pax2AccelPeak: 0.24,
  pax2JerkRms: 0.05,
};

describe('Marine visual quality & performance upgrade', () => {
  it('adds vertex bow-wave breaking elevation and fragment spray/skirt foam', () => {
    const waterMat = readSim('scene/water/comparison-water-material.ts');
    const foamHist = readSim('scene/water/comparison-surface-history.ts');
    const waveCfg = readSim('scene/water/ship-wave-config.ts');

    expect(waterMat).toContain('bowWaveElevation');
    expect(waterMat).toContain('bowSprayMask');
    expect(waterMat).toContain('hullSkirtMask');
    expect(waterMat).toContain('bowFoam');
    expect(waterMat).toContain('bowFoamHighlight');
    expect(foamHist).toContain('bowPeak');
    expect(waveCfg).toContain('0.18');
    expect(SHIP_WAVE_RESOLUTION).toBe(512);
  });

  it('distorts planar reflection with wave normal and animated micro-ripples on medium & high tiers', () => {
    const waterMat = readSim('scene/water/comparison-water-material.ts');
    const gerstnerMat = readSim('scene/water/gerstner-water-material.ts');
    const marineWater = readSim('scene/water/marine-water.tsx');
    const planar = readSim('scene/environment/planar-reflection.tsx');

    expect(waterMat).toContain('distortScale');
    expect(waterMat).toContain('rippleN');
    expect(waterMat).toContain('distortedUv');
    expect(waterMat).toContain('foamSuppress');
    expect(waterMat).toContain('normal.xz.mul(distortScale)');
    expect(waterMat).toContain('.clamp(0.002, 0.998)');
    expect(gerstnerMat).toContain('normal.xz * planarUv.w');
    expect(marineWater).toContain("enabled={effectiveTier === 'high'}");
    expect(planar).toContain('MIN_REFLECTION_INTERVAL_SECONDS = 0.12');
    expect(planar).toContain('gl.shadowMap.autoUpdate = false');
  });

  it('memoizes water environment colors and enforces medium-PC quality budgets', () => {
    const envScene = readSim('scene/environment/environment-scene.tsx');
    const postEffects = readSim('scene/post/scene-post-effects.tsx');
    const sharedOcean = readSim('scene/water/shared-ocean-surface.tsx');

    expect(envScene).toContain('useMemo');
    expect(readSim('scene/marine-renderer.ts')).toContain('antialias: true');
    expect(postEffects).not.toMatch(/\bsmaa\(|<SMAA\b/i);
    expect(postEffects).toContain('gaussianBlur(color, null, 1');
    expect(sharedOcean).toContain('bundle.opticalOctaves.value');
    expect(sharedOcean).toContain('bundle.rippleBands.value');
    expect(SCENE_QUALITY_TIERS.high.dprCap).toBe(1.5);
    expect(SCENE_QUALITY_TIERS.medium.dprCap).toBe(1.25);
    expect(SCENE_QUALITY_TIERS.low.dprCap).toBe(1);
  });

  it('scales marine surface mesh vertex count cleanly across quality tiers without gaps', () => {
    const domain = 4096;
    const highGeo = createMarineSurfaceGeometry(domain, 128, 2);
    const mediumGeo = createMarineSurfaceGeometry(domain, 128, 4);
    const lowGeo = createMarineSurfaceGeometry(domain, 96, 8);

    const highVerts = highGeo.getAttribute('position').count;
    const mediumVerts = mediumGeo.getAttribute('position').count;
    const lowVerts = lowGeo.getAttribute('position').count;

    expect(mediumVerts).toBeLessThan(highVerts * 0.5);
    expect(lowVerts).toBeLessThan(mediumVerts * 0.5);
    expect(triangleAreaXZ(mediumGeo)).toBeCloseTo(domain * domain, 1);
    expect(triangleAreaXZ(lowGeo)).toBeCloseTo(domain * domain, 1);

    highGeo.dispose();
    mediumGeo.dispose();
    lowGeo.dispose();
  });

  it('uses wall-clock HUD throttling and ref-driven poses across all seven vessel hosts', () => {
    const hosts = [
      'simulations/cruise-simulation.tsx',
      'simulations/lng-simulation.tsx',
      'simulations/container-simulation.tsx',
      'simulations/drilling-simulation.tsx',
      'simulations/icebreaker-simulation.tsx',
      'simulations/dredger-simulation.tsx',
      'simulations/destroyer-simulation.tsx',
    ];

    for (const host of hosts) {
      const src = readSim(host);
      expect(src, `${host} should throttle HUD by wall-clock 125ms`).toContain('>= 125');
    }

    for (const refHost of hosts.slice(0, 5)) {
      const src = readSim(refHost);
      expect(src, `${refHost} should use FleetShipLivePose`).toContain('FleetShipLivePose');
    }
  });

  it('clears and flushes pending chart sample queue across reset, finish, and step transitions', () => {
    const hook = readSim('simulations/use-vessel-experiment.ts');
    expect(hook).toContain('pendingSamplesRef.current = []; lastSampleFlushMsRef.current = 0;');
    const clearMatches = hook.match(/pendingSamplesRef\.current = \[\]/g) ?? [];
    const flushCalls = hook.match(/flushPendingSamples\(\)/g) ?? [];
    expect(clearMatches.length).toBeGreaterThanOrEqual(5);
    expect(flushCalls.length).toBeGreaterThanOrEqual(4);
  });

  describe('recordCruiseRunObservation persistence throttling', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-28T10:00:00Z'));
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    });

    it('throttles sessionStorage serialization to 2000 ms unless persistNow is true', () => {
      const setItem = vi.fn();
      vi.stubGlobal('window', {
        sessionStorage: {
          getItem: vi.fn(() => null),
          setItem,
        },
      });

      recordCruiseRunObservation('run-throttle-a', SAMPLE_OBS, false);
      expect(setItem).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(500);
      recordCruiseRunObservation('run-throttle-b', SAMPLE_OBS, false);
      expect(setItem).toHaveBeenCalledTimes(1);

      recordCruiseRunObservation('run-throttle-c', SAMPLE_OBS, true);
      expect(setItem).toHaveBeenCalledTimes(2);

      vi.advanceTimersByTime(2100);
      recordCruiseRunObservation('run-throttle-d', SAMPLE_OBS, false);
      expect(setItem).toHaveBeenCalledTimes(3);
    });
  });

  it('synchronously populates LineGeometry to avoid WebGPU infinite instanceCount drawIndexed errors', () => {
    const emptyGeo = new LineGeometry();
    expect(emptyGeo.instanceCount).toBe(Infinity);
    emptyGeo.dispose();

    const populatedGeo = new LineGeometry();
    populatedGeo.setPositions([0, 0, 0, 10, 0, 0]);
    expect(populatedGeo.instanceCount).toBe(1);
    expect(populatedGeo.getAttribute('instanceStart')).toBeDefined();
    expect(populatedGeo.getAttribute('instanceEnd')).toBeDefined();
    populatedGeo.dispose();

    const marineLineSrc = readSim('scene/lines/marine-line.tsx');
    expect(marineLineSrc).toContain('!coordinates.every(Number.isFinite)');
    expect(marineLineSrc).toContain('const geometry = new LineGeometry();');
    expect(marineLineSrc).toContain('geometry.setPositions(coordinates);');
    expect(marineLineSrc).toContain('next.computeLineDistances();');
  });

  it('highlights left status dock and top mission tracker in distinct onboarding steps without overlap', () => {
    const tourSrc = readSim('components/simulation-onboarding-tour.tsx');
    const uiSrc = readSim('components/simulation-ui.tsx');
    const panelsSrc = readSim('simulations/vessel-experiment-panels.tsx');
    const destroyerSrc = readSim('simulations/destroyer-simulation.tsx');

    expect(tourSrc).toContain('[data-sim-ui] [data-simulation-local-panel="left"]');
    expect(tourSrc).toContain('[data-sim-ui] [data-simulation-mission-tracker]');
    expect(tourSrc).toContain("id: 'mission-tracker'");
    expect(tourSrc).toContain('return {\n        left,');
    expect(tourSrc).not.toContain('boxes.push(rect)');
    expect(uiSrc).toContain('xl:w-[min(28rem,calc(100%-50rem))]');
    expect(panelsSrc).toContain('data-step1-replay-onboarding="true"');
    expect(destroyerSrc).toContain('<VesselExperimentDocks');
    expect(destroyerSrc).toContain('<SimulationOnboardingBridge');
    expect(destroyerSrc).toContain('onOpenReplay={() => setOnboardingOpen(true)}');
  });

  it('maps experiment wave presets and Cruise step configurations directly to visual wave parameters', () => {
    const calmP0 = resolveExperimentWaveVisual(
      { vessel: 'cruise', environment: 'P0', initialState: {}, input: {}, stepSettings: {} } as never,
      3,
    );
    expect(calmP0.waveEnabled).toBe(false);
    expect(calmP0.hsMeters).toBe(0);

    const windOnlyW2 = resolveExperimentWaveVisual(
      { vessel: 'destroyer', environment: 'W2', initialState: {}, input: {}, stepSettings: {} } as never,
      3,
    );
    expect(windOnlyW2.waveEnabled).toBe(false);
    expect(windOnlyW2.windSpeedMps).toBe(12);

    const v1 = resolveExperimentWaveVisual(
      { vessel: 'cruise', environment: 'V1', initialState: {}, input: {}, stepSettings: {} } as never,
      0,
    );
    expect(v1).toMatchObject({
      waveEnabled: true,
      hsMeters: 0.75,
      tpSeconds: 7,
      directionToDeg: 90,
      regularWave: false,
    });

    const v3 = resolveExperimentWaveVisual(
      { vessel: 'destroyer', environment: 'V3', initialState: {}, input: {}, stepSettings: {} } as never,
      0,
    );
    expect(v3).toMatchObject({
      waveEnabled: true,
      hsMeters: 2.5,
      tpSeconds: 10,
      directionToDeg: 135,
    });

    const step1Wave = resolveExperimentWaveVisual(cruiseCourseConfiguration(1), 0);
    expect(step1Wave.waveEnabled).toBe(false);
    expect(step1Wave.hsMeters).toBe(0);

    const step5Wave = resolveExperimentWaveVisual(cruiseCourseConfiguration(5), 0);
    expect(step5Wave).toMatchObject({ waveEnabled: true, hsMeters: 0.75, tpSeconds: 7, directionToDeg: 90 });

    const step6Wave = resolveExperimentWaveVisual(
      cruiseCourseConfiguration(6, {
        ...cruiseCourseDefaultSettings(6),
        identifiedPeriodS: 18.5,
        resonanceRatio: 1.0,
      }),
      0,
    );
    expect(step6Wave.waveEnabled).toBe(true);
    expect(step6Wave.regularWave).toBe(true);
    expect(step6Wave.hsMeters).toBeCloseTo(Math.SQRT2 * 0.5, 4);
    expect(step6Wave.tpSeconds).toBeCloseTo(18.5, 2);

    const step18Wave = resolveExperimentWaveVisual(cruiseCourseConfiguration(18), 0);
    expect(step18Wave).toMatchObject({
      waveEnabled: true,
      hsMeters: 1.5,
      tpSeconds: 10,
      directionToDeg: 90,
    });

    const fallbackDredger = resolveExperimentWaveVisual(undefined, 3);
    expect(fallbackDredger.waveEnabled).toBe(true);
    expect(fallbackDredger.hsMeters).toBeGreaterThan(0);
    expect(formatWaveDirectionLabel(90)).toContain('90°');
  });

  it('scales fftOceanStaticSpectrum energy by targetHsMeters and peakPeriodSeconds including flat calm sea', () => {
    const calmSpec = fftOceanStaticSpectrum({
      resolution: 32,
      domainMeters: 2048,
      windSpeedMps: 10,
      windDirectionRad: Math.PI / 2,
      seaState: 3,
      seed: 17,
      targetHsMeters: 0,
    });
    const calmEnergy = calmSpec.data.reduce((acc, v) => acc + v * v, 0);
    expect(calmEnergy).toBe(0);

    const v1Spec = fftOceanStaticSpectrum({
      resolution: 32,
      domainMeters: 2048,
      windSpeedMps: 10,
      windDirectionRad: Math.PI / 2,
      seaState: 2,
      seed: 17,
      targetHsMeters: 0.75,
      peakPeriodSeconds: 7,
    });
    const v2Spec = fftOceanStaticSpectrum({
      resolution: 32,
      domainMeters: 2048,
      windSpeedMps: 10,
      windDirectionRad: Math.PI / 2,
      seaState: 3,
      seed: 17,
      targetHsMeters: 1.5,
      peakPeriodSeconds: 8,
    });
    const v1Energy = v1Spec.data.reduce((acc, v) => acc + v * v, 0);
    const v2Energy = v2Spec.data.reduce((acc, v) => acc + v * v, 0);
    expect(v1Energy).toBeGreaterThan(0);
    expect(v2Energy).toBeGreaterThan(v1Energy * 2);

    const regularSpec = fftOceanStaticSpectrum({
      resolution: 32,
      domainMeters: 2048,
      windSpeedMps: 10,
      windDirectionRad: Math.PI / 2,
      seaState: 2,
      seed: 17,
      targetHsMeters: Math.SQRT2 * 0.5,
      peakPeriodSeconds: 18.5,
      regularWave: true,
    });
    let regularNonZeroBins = 0;
    for (let i = 0; i < regularSpec.omegas.length; i += 1) {
      const re = regularSpec.data[i * 2] ?? 0;
      const im = regularSpec.data[i * 2 + 1] ?? 0;
      if (regularSpec.omegas[i] > 0 && (re !== 0 || im !== 0)) {
        regularNonZeroBins += 1;
      }
    }
    expect(regularNonZeroBins).toBeGreaterThan(0);
  });

  it('guards quality switches against wave fast-forward, renders bow spray particles, and exposes mission sim progress', () => {
    const waterSrc = readSim('scene/water/marine-water.tsx');
    expect(waterSrc).toContain('lastRawSeconds: NaN');
    expect(waterSrc).toContain('Math.min(0.1, rawStep)');
    expect(waterSrc).toContain('const [oceanResolution] = useState<128 | 256>');
    expect(waterSrc).not.toContain('sampling, effectiveTier, oceanResolution');
    expect(waterSrc).toContain('BowBreakingSpray');

    const spraySrc = readSim('scene/effects/bow-breaking-spray.tsx');
    expect(spraySrc).toContain('name="marine-bow-spray"');
    expect(spraySrc).toContain('InstancedMesh');
    expect(spraySrc).toContain('key={count}');
    expect(spraySrc).toContain('}, [count, dummy, tmpColor]);');
    expect(spraySrc).toContain('}, [sprayGeometry, sprayMaterial, portSheetGeometry, stbdSheetGeometry, sheetTexture, sheetMaterial]);');
    expect(spraySrc).not.toContain('ShaderMaterial');

    const uiSrc = readSim('components/simulation-ui.tsx');
    const panelsSrc = readSim('simulations/vessel-experiment-panels.tsx');
    const cruiseSrc = readSim('simulations/cruise-simulation.tsx');
    const destroyerSrc = readSim('simulations/destroyer-simulation.tsx');

    expect(uiSrc).toContain('data-mission-sim-progress="true"');
    expect(panelsSrc).toContain('simTimeS');
    expect(panelsSrc).toContain('simDurationS');
    expect(cruiseSrc).toContain('data-cruise-wave-reference');
    expect(cruiseSrc).toContain('simTimeS={state.time}');
    expect(destroyerSrc).toContain('simTimeS={hudState.time}');
  });

  it('Stage 1 perf: classifies tiny ship props out of shadows/reflection, packs ocean XZ IFFT, and trims calm-water overhead', async () => {
    const { classifyShipMeshRenderPolicy } = await import('../components/pure-code-ship-scene');

    const smallBoxGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const largeGeo = new THREE.SphereGeometry(2, 16, 12);

    const chairMesh = new THREE.Mesh(smallBoxGeo);
    chairMesh.name = 'balcony_chair_01';
    expect(classifyShipMeshRenderPolicy(chairMesh)).toEqual({ castShadow: false, skipReflection: true });

    const microBracket = new THREE.Mesh(smallBoxGeo);
    microBracket.name = 'deck_bracket';
    expect(classifyShipMeshRenderPolicy(microBracket)).toEqual({ castShadow: true, skipReflection: false });

    const microUnrelated = new THREE.Mesh(smallBoxGeo);
    microUnrelated.name = 'small_fitting';
    expect(classifyShipMeshRenderPolicy(microUnrelated)).toEqual({ castShadow: false, skipReflection: true });

    const hullMesh = new THREE.Mesh(smallBoxGeo);
    hullMesh.name = 'main_hull_shell';
    expect(classifyShipMeshRenderPolicy(hullMesh)).toEqual({ castShadow: true, skipReflection: false });

    const radarMesh = new THREE.Mesh(largeGeo);
    radarMesh.name = 'mast_radar_dome';
    expect(classifyShipMeshRenderPolicy(radarMesh)).toEqual({ castShadow: true, skipReflection: false });

    const instancedFurniture = new THREE.InstancedMesh(smallBoxGeo, new THREE.MeshBasicMaterial(), 120);
    instancedFurniture.name = 'pool_lounger';
    expect(classifyShipMeshRenderPolicy(instancedFurniture)).toEqual({ castShadow: false, skipReflection: true });

    const { resolve } = await import('node:path');
    const { readFileSync } = await import('node:fs');
    const rootDir = resolve(__dirname, '../scene');
    const pipelineSrc = readFileSync(resolve(rootDir, 'water/comparison-ocean-pipeline.ts'), 'utf8');
    const waterMatSrc = readFileSync(resolve(rootDir, 'water/comparison-water-material.ts'), 'utf8');
    const marineWaterSrc = readFileSync(resolve(rootDir, 'water/marine-water.tsx'), 'utf8');
    const planarSrc = readFileSync(resolve(rootDir, 'environment/planar-reflection.tsx'), 'utf8');
    const spraySrc = readFileSync(resolve(rootDir, 'effects/bow-breaking-spray.tsx'), 'utf8');
    const pureSceneSrc = readFileSync(resolve(__dirname, '../components/pure-code-ship-scene.tsx'), 'utf8');

    expect(pureSceneSrc).toContain('prepareShipForRendering(loaded)');
    expect(readSim('pure-code-ships/ship-render-policy.ts')).toContain('obj.userData.marineSkipReflection = true');
    expect(pipelineSrc).toContain('chopXZ');
    expect(pipelineSrc).toContain('isZeroSpectrum');
    expect(pipelineSrc).toContain('displacementXZTexture: dxz.texture');
    expect(pipelineSrc).toContain('extractChannel(dxzPixels, 2)');
    expect(waterMatSrc).toContain('packedXZ && pipeline.displacementXTexture === packedXZ && pipeline.displacementZTexture === packedXZ');
    expect(marineWaterSrc).toContain('if (config.calmWater) return;');
    expect(marineWaterSrc).toContain('< 500');
    expect(planarSrc).toContain('cachedHideCandidates');
    expect(planarSrc).toContain('marineSkipReflection');
    expect(spraySrc).toContain('waveHsMeters <= 0.05');
    expect(spraySrc).toContain('sprayMaterial.color.setRGB');
  });

  it('Stage 2 perf: culls occluded container interior faces while preserving bay aisles & bounds, batches static ship meshes, and trims IceContactField', async () => {
    const { resolve } = await import('node:path');
    const { readFileSync } = await import('node:fs');
    const { loadPureCodeShip, getPureCodeShipManifest } = await import('../pure-code-ships/loader');
    const { isNodeShellCandidate } = await import('../pure-code-ships/ship-mesh-policy');
    const { FOCUS_NODE_PATTERNS } = await import('../components/focus-highlight');

    const countShellTriangles = (meshes: readonly THREE.Mesh[]): number => {
      let tris = 0;
      for (const obj of meshes) {
        if (!obj.visible) continue;
        const geo = obj.geometry;
        if (!geo) continue;
        tris += geo.index ? geo.index.count / 3 : (geo.attributes.position?.count ?? 0) / 3;
      }
      return tris;
    };

    const countMeshes = (root: THREE.Object3D): number => {
      let count = 0;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) count += 1;
      });
      return count;
    };

    // 1. MSC Tessa container exterior-face culling + dynamic loadRatio updates + isolated Cargo.marks.*
    const containerShip = await loadPureCodeShip('container', { qualityTier: 'high' });
    try {
      const cargoGroup = containerShip.registry.get('cargo')!.object;
      const shellMeshes: THREE.Mesh[] = [];
      const markMeshes: THREE.InstancedMesh[] = [];
      cargoGroup.traverse((obj) => {
        if (obj instanceof THREE.InstancedMesh && obj.name.startsWith('Cargo.marks.')) {
          markMeshes.push(obj);
        } else if (obj instanceof THREE.Mesh && obj.name.startsWith('Cargo.instances.exterior.')) {
          shellMeshes.push(obj);
        }
      });
      expect(shellMeshes.length).toBeGreaterThan(0);
      for (const m of shellMeshes) {
        expect(FOCUS_NODE_PATTERNS['cargo-stacks'].test(m.name)).toBe(true);
        expect(isNodeShellCandidate(m)).toBe(false);
      }

      const assertVisibleMarksIntact = () => {
        const mat = new THREE.Matrix4();
        const basis = new THREE.Vector3();
        let totalVisibleMarks = 0;
        for (const m of markMeshes) {
          totalVisibleMarks += m.count;
          for (let i = 0; i < m.count; i += 1) {
            m.getMatrixAt(i, mat);
            basis.setFromMatrixColumn(mat, 0);
            expect(basis.length()).toBeGreaterThan(0.5);
          }
        }
        return totalVisibleMarks;
      };

      const fullTris = countShellTriangles(shellMeshes);
      expect(fullTris).toBeGreaterThan(0);
      expect(fullTris).toBeLessThan(25_000);
      const fullMarks = assertVisibleMarksIntact();
      expect(fullMarks).toBeGreaterThan(0);

      containerShip.root.updateMatrixWorld(true);
      const fullBox = new THREE.Box3().setFromObject(containerShip.root);
      const cManifest = getPureCodeShipManifest('container');
      for (let axis = 0; axis < 3; axis += 1) {
        expect(Math.abs(fullBox.min.getComponent(axis) - cManifest.bounds.min[axis])).toBeLessThan(0.05);
        expect(Math.abs(fullBox.max.getComponent(axis) - cManifest.bounds.max[axis])).toBeLessThan(0.05);
      }

      containerShip.setControl('cargoLoadRatio', 0.6);
      containerShip.setControl('rudderDeg', 15);
      const midTris = countShellTriangles(shellMeshes);
      expect(midTris).toBeLessThan(25_000);
      const midMarks = assertVisibleMarksIntact();
      expect(midMarks).toBeGreaterThan(0);
      expect(midMarks).toBeLessThan(fullMarks);

      containerShip.rig.setChannel('cargoLoadRatio', 0.2);
      const lowTris = countShellTriangles(shellMeshes);
      expect(lowTris).toBeLessThan(midTris);
      const lowMarks = assertVisibleMarksIntact();
      expect(lowMarks).toBeGreaterThan(0);
      expect(lowMarks).toBeLessThan(midMarks);

      containerShip.rig.setCargoLoadRatio(0.4);
      expect(assertVisibleMarksIntact()).toBeGreaterThan(lowMarks);

      containerShip.animator.reset();
      expect(assertVisibleMarksIntact()).toBeGreaterThan(lowMarks);

      containerShip.rig.applyTelemetry({ cargoLoadRatio: 0.0 });
      const zeroShellTris = shellMeshes.filter((m) => m.visible).length;
      expect(zeroShellTris).toBe(0);
      expect(markMeshes.every((m) => m.count === 0)).toBe(true);

      containerShip.rig.setCargoLoadRatio(1.0);
      expect(assertVisibleMarksIntact()).toBe(fullMarks);
    } finally {
      containerShip.dispose();
    }

    // 2. Static mesh batching + strict preservation of all animated / fault-toggle nodes
    const countChildMeshes = (obj: THREE.Object3D): number => {
      let c = 0;
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) c += 1;
      });
      return c;
    };

    const icebreaker = await loadPureCodeShip('icebreaker', { qualityTier: 'high' });
    try {
      expect(countMeshes(icebreaker.root)).toBeLessThan(250);
      icebreaker.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(icebreaker.root);
      const manifest = getPureCodeShipManifest('icebreaker');
      for (let axis = 0; axis < 3; axis += 1) {
        expect(Math.abs(box.min.getComponent(axis) - manifest.bounds.min[axis])).toBeLessThan(0.05);
        expect(Math.abs(box.max.getComponent(axis) - manifest.bounds.max[axis])).toBeLessThan(0.05);
      }
      expect(icebreaker.propulsionAnchors.length).toBeGreaterThan(0);
    } finally {
      icebreaker.dispose();
    }

    const destroyer = await loadPureCodeShip('destroyer', { qualityTier: 'high' });
    try {
      expect(countMeshes(destroyer.root)).toBeLessThan(520);
      let fanRotors = 0;
      let flagMeshes = 0;
      let antennaComp: THREE.Object3D | null = null;
      destroyer.root.traverse((obj) => {
        if (obj.name === 'VENT_FAN_ROTOR') {
          fanRotors += 1;
          expect(countChildMeshes(obj)).toBeGreaterThan(0);
        }
        if (obj.name === 'NATIONAL_FLAG') flagMeshes += countChildMeshes(obj);
        if (obj.name === 'COMM_ANTENNA_GROUP') antennaComp = obj;
      });
      expect(fanRotors).toBe(4);
      expect(flagMeshes).toBeGreaterThan(0);
      expect(antennaComp).not.toBeNull();
      expect((antennaComp as unknown as THREE.Object3D).children.length).toBeGreaterThanOrEqual(11);
      expect(countChildMeshes(antennaComp!)).toBeGreaterThanOrEqual(22);
    } finally {
      destroyer.dispose();
    }

    const dredger = await loadPureCodeShip('dredger', { qualityTier: 'high' });
    try {
      let portSwing: THREE.Object3D | null = null;
      dredger.root.traverse((obj) => {
        if (!portSwing && /TJ-SWING-CABLE-PORT::swing_PORT_0/i.test(obj.name)) portSwing = obj;
      });
      expect(portSwing).not.toBeNull();
      expect(countChildMeshes(portSwing!)).toBeGreaterThan(0);
      dredger.rig.applyTelemetry({ winchCableBrokenPort: true });
      expect((portSwing as unknown as THREE.Object3D).visible).toBe(false);
    } finally {
      dredger.dispose();
    }

    const rigShip = await loadPureCodeShip('drilling-rig', { qualityTier: 'high' });
    try {
      let door1: THREE.Object3D | null = null;
      let door2: THREE.Object3D | null = null;
      rigShip.root.traverse((obj) => {
        if (obj.name === 'Door_1_Hinge') door1 = obj;
        if (obj.name === 'Door_2_Hinge') door2 = obj;
      });
      expect(door1).not.toBeNull();
      expect(door2).not.toBeNull();
      expect(countChildMeshes(door1!)).toBeGreaterThan(0);
      expect(countChildMeshes(door2!)).toBeGreaterThan(0);
      const prevRot = (door1 as unknown as THREE.Object3D).rotation.y;
      rigShip.setControl('doorOpenDeg', 60);
      expect((door1 as unknown as THREE.Object3D).rotation.y).not.toBe(prevRot);
    } finally {
      rigShip.dispose();
    }

    // 3. IceContactField & pure-code-ship-scene __baseCastShadow source contracts
    const iceSrc = readFileSync(resolve(__dirname, '../scene/ice-contact-field.tsx'), 'utf8');
    const pureSceneSrc = readFileSync(resolve(__dirname, '../components/pure-code-ship-scene.tsx'), 'utf8');
    expect(iceSrc).toContain('const ICE_TRANSFORM = new THREE.Object3D()');
    expect(iceSrc).toContain('memo(function IceContactField');
    expect(iceSrc).not.toContain('computeBoundingSphere()');
    expect(iceSrc).not.toContain('castShadow');
    expect(pureSceneSrc).toContain('prepareShipForRendering(loaded)');
    const { prepareShipForRendering } = await import('../pure-code-ships/ship-render-policy');
    const prepared = await loadPureCodeShip('destroyer', {qualityTier:'high'});
    try {
      prepareShipForRendering(prepared);
      prepared.root.traverse(obj=>{
        if (obj instanceof THREE.Mesh) expect(obj.userData.__baseCastShadow).toBe(obj.castShadow);
      });
    } finally { prepared.dispose(); }
  }, 20_000);

  it('Stage 3 perf: gates history sampling inside explicit-LOD If blocks, skips calm foam passes, and adds shader early-outs', async () => {
    const { resolve } = await import('node:path');
    const { readFileSync } = await import('node:fs');
    const waterDir = resolve(__dirname, '../scene/water');

    const samplingSrc = readFileSync(resolve(waterDir, 'comparison-texture-sampling.ts'), 'utf8');
    const pipelineSrc = readFileSync(resolve(waterDir, 'comparison-ocean-pipeline.ts'), 'utf8');
    const historySrc = readFileSync(resolve(waterDir, 'comparison-surface-history.ts'), 'utf8');
    const waterMatSrc = readFileSync(resolve(waterDir, 'comparison-water-material.ts'), 'utf8');

    expect(samplingSrc).toContain('If(inside,');
    expect(samplingSrc).toContain('textureLevel(');
    expect(pipelineSrc).toContain('isZeroSpectrum,');
    expect(historySrc).toContain('backgroundIsZeroSpectrum');
    expect(historySrc).toContain('foamStarted ||= naturalSource.value > 0 && !backgroundIsZeroSpectrum');
    expect(historySrc).toContain('if (foamStarted)');
    expect(waterMatSrc).toContain('inBowEnvelope');
    expect(waterMatSrc).toContain('If(historyEnabled.greaterThan(0.5)');
    expect(historySrc).toContain('foamStarted || waveStarted || washStarted');
    expect(waterMatSrc).toContain('foamSignal.greaterThan(0.002)');
    expect(waterMatSrc).toContain('textureLevel(planarTexture, clampedUv, float(0))');
  });

  it('Waves P0/P1/P2 perf: verifies packed water pipeline, v2.4.1 ship reductions & instancing, and sky/readback/preload optimizations', async () => {
    const { resolve } = await import('node:path');
    const { readFileSync } = await import('node:fs');
    const { loadPureCodeShip } = await import('../pure-code-ships/loader');
    const { getWaterTileNoiseTexture } = await import('../scene/water/procedural-foam-noise');
    const {
      SCENE_ENVIRONMENT_PRESETS,
    } = await import('../scene/environment/environment-presets');
    const {
      createProceduralCloudMaterial,
      createProceduralSkyRadianceTexture,
      disposeProceduralSkyTextureCache,
      getProceduralCloudNoiseTexture,
    } = await import('../scene/environment/procedural-sky');

    // Wave P0 contracts
    const waterDir = resolve(__dirname, '../scene/water');
    const pipelineSrc = readFileSync(resolve(waterDir, 'comparison-ocean-pipeline.ts'), 'utf8');
    const historySrc = readFileSync(resolve(waterDir, 'comparison-surface-history.ts'), 'utf8');
    const waterMatSrc = readFileSync(resolve(waterDir, 'comparison-water-material.ts'), 'utf8');
    const sharedSurfaceSrc = readFileSync(resolve(waterDir, 'shared-ocean-surface.tsx'), 'utf8');
    expect(pipelineSrc).toContain('packedSurfaceTexture');
    expect(pipelineSrc).toContain('packedNormalTexture');
    expect(historySrc).toContain('foamResolution');
    expect(historySrc).toContain('HalfFloatType');
    expect(historySrc).toContain('sampleLinearHistory');
    expect(waterMatSrc).toContain('packedSurfaceTex');
    expect(waterMatSrc).toContain('packedNormalTex');
    expect(waterMatSrc).toContain('farColorNode');
    expect(waterMatSrc).toContain('getWaterTileNoiseTexture');
    expect(sharedSurfaceSrc).toContain('getCachedProceduralSkyTexture');

    const tileNoise = getWaterTileNoiseTexture();
    expect(getWaterTileNoiseTexture()).toBe(tileNoise);
    expect(tileNoise.image.width).toBe(256);
    expect(tileNoise.image.height).toBe(256);

    // Wave P1 runtime verification on v2.4.1 pure-code ships
    const countTris = (root: THREE.Object3D): number => {
      let total = 0;
      root.traverse((obj) => {
        const inst = obj as THREE.InstancedMesh;
        const mesh = obj as THREE.Mesh;
        if (obj instanceof THREE.InstancedMesh || inst.isInstancedMesh === true) {
          const base = inst.geometry.index
            ? inst.geometry.index.count / 3
            : (inst.geometry.getAttribute('position')?.count ?? 0) / 3;
          total += base * inst.count;
        } else if (obj instanceof THREE.Mesh || mesh.isMesh === true) {
          total += mesh.geometry.index
            ? mesh.geometry.index.count / 3
            : (mesh.geometry.getAttribute('position')?.count ?? 0) / 3;
        }
      });
      return total;
    };

    const destroyer = await loadPureCodeShip('destroyer', { qualityTier: 'high' });
    try {
      let instancedCount = 0;
      let batchedCount = 0;
      destroyer.root.traverse((obj) => {
        const inst = obj as THREE.InstancedMesh;
        const mesh = obj as THREE.Mesh;
        if (obj instanceof THREE.InstancedMesh || inst.isInstancedMesh === true) instancedCount += 1;
        if ((obj instanceof THREE.Mesh || mesh.isMesh === true) && /^Batched(?:Static|Shell)\./.test(mesh.name)) {
          batchedCount += 1;
          expect(mesh.frustumCulled).toBe(true);
          expect(mesh.geometry.boundingSphere).not.toBeNull();
          expect(mesh.geometry.boundingSphere!.radius).toBeGreaterThan(0);
        }
      });
      expect(instancedCount).toBeGreaterThanOrEqual(5);
      expect(batchedCount).toBeGreaterThan(0);
      expect(() => destroyer.rig.applyTelemetry({
        dtSec: 0.016,
        elapsedSec: 1.0,
        weaponShowcaseId: 'vls_forward_ripple',
        weaponShowcaseTimeSec: 0.4,
      })).not.toThrow();
    } finally {
      destroyer.dispose();
    }

    const adora = await loadPureCodeShip('luxury-liner', { qualityTier: 'high' });
    try {
      expect(countTris(adora.root)).toBeLessThan(950_000);
    } finally {
      adora.dispose();
    }

    const container = await loadPureCodeShip('container', { qualityTier: 'high' });
    try {
      expect(countTris(container.root)).toBeLessThan(350_000);
    } finally {
      container.dispose();
    }

    const lng = await loadPureCodeShip('lng-carrier', { qualityTier: 'high' });
    try {
      expect(countTris(lng.root)).toBeLessThan(360_000);
    } finally {
      lng.dispose();
    }

    const policySrc = readFileSync(resolve(__dirname, '../pure-code-ships/ship-mesh-policy.ts'), 'utf8');
    const envSrc = readFileSync(resolve(__dirname, '../scene/environment/environment-scene.tsx'), 'utf8');
    expect(policySrc).toContain('FINE_OUTFITTING_NAME_RE');
    expect(envSrc).toContain('shadowMap.autoUpdate = false');

    // Wave P2 contracts & runtime verification
    const skySrc = readFileSync(resolve(__dirname, '../scene/environment/procedural-sky.ts'), 'utf8');
    const marineWaterSrc = readFileSync(resolve(waterDir, 'marine-water.tsx'), 'utf8');
    const qualitySrc = readFileSync(resolve(__dirname, '../scene/quality/quality-state.tsx'), 'utf8');
    const canvasSrc = readFileSync(resolve(__dirname, '../scene/marine-canvas.tsx'), 'utf8');

    expect(skySrc).not.toContain('mx_fractal_noise_float');
    expect(skySrc).not.toContain('mx_noise_float');
    expect(skySrc).toContain('getProceduralCloudNoiseTexture');
    expect(marineWaterSrc).toContain('advancingSampler?.() === false');
    expect(qualitySrc).toContain('WEBGL_lose_context');
    expect(canvasSrc).toContain('preloadShipId');
    expect(canvasSrc).toContain('preloadPureCodeShipModule');

    const cloudNoise1 = getProceduralCloudNoiseTexture();
    expect(cloudNoise1.image.width).toBe(256);
    expect(cloudNoise1.image.height).toBe(256);
    expect(getProceduralCloudNoiseTexture()).toBe(cloudNoise1);

    const skyTex = createProceduralSkyRadianceTexture(SCENE_ENVIRONMENT_PRESETS[0]!, 32, 16);
    expect(skyTex.image.data).toHaveLength(32 * 16 * 4);
    skyTex.dispose();

    const cloudMat = createProceduralCloudMaterial(SCENE_ENVIRONMENT_PRESETS[0]!);
    expect(cloudMat.material.transparent).toBe(true);
    cloudMat.material.dispose();

    disposeProceduralSkyTextureCache();
    const cloudNoise2 = getProceduralCloudNoiseTexture();
    expect(cloudNoise2).not.toBe(cloudNoise1);
    disposeProceduralSkyTextureCache();
  }, 30_000);
});
