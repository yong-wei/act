import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import * as full from '@/resources/control-system/wasm/control_engine/index.js';
import * as compact from '@/resources/control-system/wasm/control_simulation/index.js';
import {
  loadBrowserVesselPackBundle,
  resolveBrowserVesselPackDescriptor,
} from '@/lib/control-engine/vessel-pack-browser';
import * as wasmBrowser from '@/lib/control-engine/wasm-browser';
import {
  browserSimulationIdentity,
  loadVesselWaveAssets,
} from '@/lib/control-engine/wasm-browser';
import { CONTROL_ENGINE_BUILD_HASH as FULL_BUILD_HASH } from '@/lib/control-engine/identity.generated';
import { CONTROL_ENGINE_BUILD_HASH as SIMULATION_BUILD_HASH } from '@/lib/control-engine/simulation-identity.generated';
import { preloadServerControlEngine } from '@/lib/control-engine/wasm-server';
import { createVesselSimulationSessionBrowser, type VesselSessionConfiguration } from '@/lib/control-engine/vessel-session';

const VESSEL_CASES: Array<{ name: string; config: VesselSessionConfiguration }> = [
  {
    name: 'destroyer-055@v6',
    config: { vessel: 'destroyer-055', parameterVersion: 'research-nominal-v6', environment: 'V1', seed: 20261106 },
  },
  {
    name: 'cruise-adora@v3',
    config: { vessel: 'cruise-adora', parameterVersion: 'research-nominal-v3', environment: 'V1', seed: 20261106 },
  },
  {
    name: 'icebreaker-xuelong2@v3',
    config: { vessel: 'icebreaker-xuelong2', parameterVersion: 'research-nominal-v3', environment: 'P0', seed: 20261106 },
  },
  {
    name: 'dredger-tianjing@v3',
    config: { vessel: 'dredger-tianjing', parameterVersion: 'research-nominal-v3', environment: 'P0', seed: 20261106 },
  },
  {
    name: 'lng-changheng@v3 (0.85, 200m)',
    config: { vessel: 'lng-changheng', parameterVersion: 'research-nominal-v3', loadingRatio: 0.85, waterDepthM: 200, environment: 'V1', seed: 20261106 },
  },
  {
    name: 'lng-changheng@v3 (0.30, 40m berth)',
    config: {
      vessel: 'lng-changheng',
      parameterVersion: 'research-nominal-v3',
      loadingRatio: 0.3,
      waterDepthM: 40,
      berth: { stopLineNorthM: 0, initialBowDistanceM: 1500 },
      environment: 'P0',
      seed: 20261106,
    },
  },
  {
    name: 'lng-changheng@v3 (0.70, 40m berth)',
    config: {
      vessel: 'lng-changheng',
      parameterVersion: 'research-nominal-v3',
      loadingRatio: 0.7,
      waterDepthM: 40,
      berth: { stopLineNorthM: 0, initialBowDistanceM: 1500 },
      environment: 'P0',
      seed: 20261106,
    },
  },
  {
    name: 'lng-changheng@v3 (0.95, 200m)',
    config: { vessel: 'lng-changheng', parameterVersion: 'research-nominal-v3', loadingRatio: 0.95, waterDepthM: 200, environment: 'V1', seed: 20261106 },
  },
  {
    name: 'container-msc@v3 (0.20, 200m)',
    config: { vessel: 'container-msc', parameterVersion: 'research-nominal-v3', loadingRatio: 0.2, waterDepthM: 200, environment: 'V1', seed: 20261106 },
  },
  {
    name: 'container-msc@v3 (0.60, 200m)',
    config: { vessel: 'container-msc', parameterVersion: 'research-nominal-v3', loadingRatio: 0.6, waterDepthM: 200, environment: 'V1', seed: 20261106 },
  },
  {
    name: 'container-msc@v3 (0.90, 200m)',
    config: { vessel: 'container-msc', parameterVersion: 'research-nominal-v3', loadingRatio: 0.9, waterDepthM: 200, environment: 'V1', seed: 20261106 },
  },
];

describe('compact browser simulation WASM parity & budget', () => {
  beforeAll(() => {
    preloadServerControlEngine();
  });

  it('keeps control_simulation gzipped artifact within 1 MiB, strips analysis exports, and preserves simulation exports', () => {
    const compactBytes = readFileSync('src/resources/control-system/wasm/control_simulation/index_bg.wasm');
    const gzBytes = gzipSync(compactBytes).length;
    expect(gzBytes).toBeLessThanOrEqual(1024 * 1024);
    expect('compute_analysis' in compact).toBe(false);
    expect('compute_nonlinear_analysis' in compact).toBe(false);
    expect(typeof compact.compute_rl_training).toBe('function');
    expect(typeof compact.compute_simulation_step).toBe('function');
    expect(typeof compact.compute_virtual_simulation_step).toBe('function');
    expect(typeof compact.VesselSimulationSession).toBe('function');
    expect(typeof compact.VesselSimulationSession.withPackAndWaveTables).toBe('function');
    expect(typeof compact.VesselSimulationSession.withPackBytesAndWaveTables).toBe('function');
  });

  it.each(VESSEL_CASES)('matches full control_engine bit-for-bit for $name', async ({ config }) => {
    const json = JSON.stringify(config);
    const bundle = await loadBrowserVesselPackBundle(config);
    expect(bundle).toBeDefined();
    expect(bundle?.firstOrderMetadata).toBeTruthy();
    expect(bundle?.firstOrderData).toBeInstanceOf(Uint8Array);
    expect(bundle?.packBundleBytes).toBeInstanceOf(Uint8Array);

    const refSession = new full.VesselSimulationSession(json);
    const simSession = compact.VesselSimulationSession.withPackBytesAndWaveTables(
      json,
      bundle!.packBundleBytes!,
      bundle!.firstOrderMetadata!,
      bundle!.firstOrderData!,
      '',
      new Uint8Array(),
    );
    try {
      expect(simSession.read()).toBe(refSession.read());
      const refFrame = refSession.advance(0.5, '');
      const simFrame = simSession.advance(0.5, '');
      expect(simFrame).toBe(refFrame);
      const simCompact = simSession.advanceCompact(0.5, '');
      const refNext = refSession.advance(0.5, '');
      const refNextNoParams = JSON.parse(refNext) as Record<string, unknown>;
      delete refNextNoParams.parameters;
      expect(JSON.parse(simCompact)).toEqual(refNextNoParams);

      const snapshot = simSession.snapshot();
      expect(snapshot).toBe(refSession.snapshot());
      const refAfter = refSession.advance(0.5, '');
      simSession.advance(0.5, '');
      simSession.restore(snapshot);
      expect(simSession.advance(0.5, '')).toBe(refAfter);

      refSession.reset();
      simSession.reset();
      expect(simSession.read()).toBe(refSession.read());
    } finally {
      refSession.free();
      simSession.free();
    }
  });

  it('matches full control_engine bit-for-bit for semisub-981@v5 with external wave tables', async () => {
    const config: VesselSessionConfiguration = {
      vessel: 'semisub-981',
      parameterVersion: 'research-nominal-v5',
      environment: 'V1',
      secondOrderEnabled: true,
      waveTableProfile: 'teaching-v1',
      seed: 20261106,
    };
    const json = JSON.stringify(config);
    const [bundle, waveAssets] = await Promise.all([
      loadBrowserVesselPackBundle(config),
      loadVesselWaveAssets(config, async (asset) => {
        return new Uint8Array(await readFile(path.join(process.cwd(), 'public', 'assets', asset.path)));
      }),
    ]);
    expect(bundle).toBeDefined();
    expect(waveAssets?.fullDifferenceMetadata).toBeTruthy();

    const refSession = full.VesselSimulationSession.withWaveTables(
      json,
      waveAssets!.firstOrderMetadata,
      waveAssets!.firstOrderData,
      waveAssets!.fullDifferenceMetadata!,
      waveAssets!.fullDifferenceData!,
    );
    const simSession = compact.VesselSimulationSession.withPackAndWaveTables(
      json,
      bundle!.packBundleJson,
      waveAssets!.firstOrderMetadata,
      waveAssets!.firstOrderData,
      waveAssets!.fullDifferenceMetadata!,
      waveAssets!.fullDifferenceData!,
    );
    try {
      expect(simSession.read()).toBe(refSession.read());
      expect(simSession.advance(0.5, '')).toBe(refSession.advance(0.5, ''));
      simSession.reset();
      refSession.reset();
      expect(simSession.read()).toBe(refSession.read());
    } finally {
      refSession.free();
      simSession.free();
    }
  });

  it('fails closed when restoring a snapshot from a different LNG loading condition', async () => {
    const cfg85: VesselSessionConfiguration = {
      vessel: 'lng-changheng',
      parameterVersion: 'research-nominal-v3',
      loadingRatio: 0.85,
      waterDepthM: 200,
      environment: 'V1',
      seed: 20261106,
    };
    const cfg30: VesselSessionConfiguration = {
      vessel: 'lng-changheng',
      parameterVersion: 'research-nominal-v3',
      loadingRatio: 0.3,
      waterDepthM: 200,
      environment: 'V1',
      seed: 20261106,
    };
    const [bundle85, bundle30] = await Promise.all([
      loadBrowserVesselPackBundle(cfg85),
      loadBrowserVesselPackBundle(cfg30),
    ]);
    const session85 = compact.VesselSimulationSession.withPackAndWaveTables(
      JSON.stringify(cfg85),
      bundle85!.packBundleJson,
      bundle85!.firstOrderMetadata!,
      bundle85!.firstOrderData!,
      '',
      new Uint8Array(),
    );
    const session30 = compact.VesselSimulationSession.withPackAndWaveTables(
      JSON.stringify(cfg30),
      bundle30!.packBundleJson,
      bundle30!.firstOrderMetadata!,
      bundle30!.firstOrderData!,
      '',
      new Uint8Array(),
    );
    try {
      const snap30 = session30.snapshot();
      expect(() => session85.restore(snap30)).toThrow(/波浪数据尚未加载|身份不符/);
    } finally {
      session85.free();
      session30.free();
    }
  });

  it('retains single-arg destroyer-055@v3 default fallback in control_simulation', () => {
    const refSession = new full.VesselSimulationSession(JSON.stringify({}));
    const simSession = new compact.VesselSimulationSession(JSON.stringify({}));
    try {
      expect(simSession.read()).toBe(refSession.read());
    } finally {
      refSession.free();
      simSession.free();
    }
  });

  it('reports control_simulation runtime identity separately from full control_engine', () => {
    const simIdentity = browserSimulationIdentity();
    expect(simIdentity.packageDir).toBe('src/resources/control-system/wasm/control_simulation');
    expect(simIdentity.buildHash).toBe(SIMULATION_BUILD_HASH);
    expect(simIdentity.buildHash).not.toBe(FULL_BUILD_HASH);
  });

  it('fills Rust SessionConfiguration defaults when resolving omitted vessel or parameterVersion', async () => {
    const lngDefault = resolveBrowserVesselPackDescriptor({ vessel: 'lng-changheng' });
    expect(lngDefault?.entry.vessel).toBe('lng-changheng');
    expect(lngDefault?.entry.modelVersion).toBe('research-nominal-v3');
    expect(lngDefault?.wave).toBeDefined();

    const destroyerV6Default = resolveBrowserVesselPackDescriptor({ parameterVersion: 'research-nominal-v6' });
    expect(destroyerV6Default?.entry.vessel).toBe('destroyer-055');
    expect(destroyerV6Default?.entry.modelVersion).toBe('research-nominal-v6');
    expect(destroyerV6Default?.wave).toBeDefined();

    for (const cfg of [
      { vessel: 'lng-changheng', environment: 'V1' } satisfies VesselSessionConfiguration,
      { parameterVersion: 'research-nominal-v6', environment: 'V1' } satisfies VesselSessionConfiguration,
    ]) {
      const json = JSON.stringify(cfg);
      const bundle = await loadBrowserVesselPackBundle(cfg);
      expect(bundle?.firstOrderMetadata).toBeTruthy();
      expect(bundle?.firstOrderData).toBeInstanceOf(Uint8Array);
      const refSession = new full.VesselSimulationSession(json);
      const simSession = compact.VesselSimulationSession.withPackAndWaveTables(
        json,
        bundle!.packBundleJson,
        bundle!.firstOrderMetadata!,
        bundle!.firstOrderData!,
        '',
        new Uint8Array(),
      );
      try {
        expect(simSession.read()).toBe(refSession.read());
      } finally {
        refSession.free();
        simSession.free();
      }
    }
  });

  it('does not poison input cache when native advance rejects NaN or invalid actuators', async () => {
    const ensureSpy = vi.spyOn(wasmBrowser, 'ensureBrowserControlEngine').mockResolvedValue(undefined);
    const bindingSpy = vi.spyOn(wasmBrowser, 'createBrowserVesselSessionBinding').mockImplementation((cfgJson, assets) =>
      compact.VesselSimulationSession.withPackBytesAndWaveTables(
        cfgJson,
        assets!.packBundleBytes!,
        assets!.firstOrderMetadata ?? '',
        assets!.firstOrderData ?? new Uint8Array(),
        assets!.fullDifferenceMetadata ?? '',
        assets!.fullDifferenceData ?? new Uint8Array(),
      ),
    );
    try {
      const session = await createVesselSimulationSessionBrowser({
        vessel: 'destroyer-055',
        parameterVersion: 'research-nominal-v6',
        environment: 'P0',
        seed: 20261106,
      });
      try {
        const initial = session.read();
        const target42 = { ...initial.input, targetHeadingDeg: 42 };
        expect(() => session.advance(Number.NaN, target42)).toThrow();
        const retried = session.advance(0.1, target42);
        expect(retried.input.targetHeadingDeg).toBe(42);

        const invalidActuators = {
          ...retried.input,
          actuators: {
            ...retried.input.actuators,
            surfaces: [],
          },
        };
        expect(() => session.advance(0.1, invalidActuators)).toThrow();
        expect(() => session.advance(0.1, invalidActuators)).toThrow();
      } finally {
        session.dispose();
      }
    } finally {
      ensureSpy.mockRestore();
      bindingSpy.mockRestore();
    }
  });
});
