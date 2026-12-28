import { STATIC_HOSTNAME } from '@/lib/browser-delivery/types';
import {
  assertBrowserCapabilities,
  classifyBrowserCompatibilityFailure,
  createTimeoutSignal,
  isBrowserCompatibilityError,
  type TimeoutSignalHandle,
} from '@/lib/browser-compatibility';
import manifest from './semisub-wave-manifest.json';
import initControlEngine, {
  compute_rl_training,
  compute_simulation_step,
  compute_virtual_simulation_step,
  replay_odyssey_run,
  VesselSimulationSession,
} from '@/resources/control-system/wasm/control_simulation/index.js';

import { ControlEngineFailure, runtimeIdentity } from './envelope';
import {
  CONTROL_ENGINE_BUILD_HASH as SIMULATION_BUILD_HASH,
  CONTROL_ENGINE_EXPORTS as SIMULATION_EXPORTS,
} from './simulation-identity.generated';

export function browserSimulationIdentity() {
  return {
    ...runtimeIdentity(),
    packageDir: 'src/resources/control-system/wasm/control_simulation' as const,
    buildHash: SIMULATION_BUILD_HASH,
    exports: SIMULATION_EXPORTS,
  };
}

let initPromise: Promise<void> | null = null;
let ready = false;

export function isBrowserControlEngineReady(): boolean {
  return ready;
}

export function preloadBrowserControlEngine(): Promise<void> {
  if (!initPromise) {
    initPromise = Promise.resolve()
      .then(() => {
        assertBrowserCapabilities('simulation', ['wasm']);
        return initControlEngine();
      })
      .then(() => {
        ready = true;
      })
      .catch((error) => {
        ready = false;
        initPromise = null;
        if (isBrowserCompatibilityError(error)) {
          throw error;
        }
        throw new ControlEngineFailure({
          state: 'unavailable',
          category: 'wasm-init',
          message: error instanceof Error ? error.message : 'Control engine WASM could not initialize.',
          retryable: true,
        });
      });
  }
  return initPromise;
}

export async function ensureBrowserControlEngine(): Promise<void> {
  await preloadBrowserControlEngine();
  if (!ready) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'wasm-not-ready',
      message: 'Control engine WASM is not ready.',
      retryable: true,
    });
  }
}

export interface VesselWaveAssets {
  firstOrderMetadata: string;
  firstOrderData: Uint8Array;
  fullDifferenceMetadata?: string;
  fullDifferenceData?: Uint8Array;
}

export interface VesselSessionAssets extends Partial<VesselWaveAssets> {
  packBundleBytes?: Uint8Array;
  packBundleJson?: string;
}

export interface VesselWaveAsset {
  path: string;
  sha256: string;
  bytes?: number;
  localFirst?: boolean;
}

const prefix = '/model-releases/semisub-981-hydrodynamics/v5.0.0';
const pending = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

export async function fetchVesselWaveAsset(asset: VesselWaveAsset): Promise<Uint8Array<ArrayBuffer>> {
  // 校内与云端沿用既有分发策略。本机预览优先读取镜像内的同版文件，避免在环回域上等待跨域失败。
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname ?? '');
  const urls = asset.localFirst || loopback ? [`/assets${asset.path}`, `https://${STATIC_HOSTNAME}${asset.path}`]
    : [`https://${STATIC_HOSTNAME}${asset.path}`, `/assets${asset.path}`];
  for (const url of urls) {
    let timeoutSignal: TimeoutSignalHandle | null = null;
    try {
      timeoutSignal = createTimeoutSignal(30_000);
      const response = await fetch(url, { signal: timeoutSignal.signal });
      if (!response.ok) continue;
      const bytes = new Uint8Array(await response.arrayBuffer());
      await validateVesselWaveAsset(asset, bytes);
      return bytes;
    } catch (error) {
      if (isBrowserCompatibilityError(error)) throw error;
      const issue = classifyBrowserCompatibilityFailure(error, 'simulation');
      if (issue) throw new Error(issue.message);
      // 同一不可变内容可以从应用镜像副本继续读取。
    } finally {
      timeoutSignal?.cleanup();
    }
  }
  throw new Error('本实验的波浪数据尚未加载完成，请重试。');
}

export async function validateVesselWaveAsset(asset: VesselWaveAsset, bytes: Uint8Array<ArrayBuffer>) {
  if (asset.bytes !== undefined && bytes.byteLength !== asset.bytes) throw new Error('波浪数据长度不一致。');
  assertBrowserCapabilities('simulation', ['crypto-subtle']);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const actual = Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, '0')).join('');
  if (actual !== asset.sha256) throw new Error('波浪数据校验失败，请重新加载。');
}

export async function loadVesselWaveAssets(
  configuration: { vessel?: string; parameterVersion?: string; secondOrderEnabled?: boolean; waveTableProfile?: 'teaching-v1' },
  readAsset = fetchVesselWaveAsset,
): Promise<VesselWaveAssets | undefined> {
  if (configuration.vessel !== manifest.vessel || !['research-nominal-v4', manifest.model_version].includes(configuration.parameterVersion ?? '')) return undefined;
  async function read(path: string, sha256: string, bytes?: number, localFirst = false) {
    let promise = pending.get(sha256);
    if (!promise) {
      const asset = { path, sha256, bytes, localFirst };
      promise = readAsset(asset).then(async (value) => {
        if (readAsset !== fetchVesselWaveAsset) {
          await validateVesselWaveAsset(asset, value);
        }
        return value;
      });
      pending.set(sha256, promise);
      void promise.catch(() => pending.delete(sha256));
    }
    return promise;
  }
  const first = manifest.first_order;
  const firstPath = `${prefix}/${first.data_sha256}`;
  const [firstMetadata, firstBytes] = await Promise.all([
    read(`${firstPath}/${first.metadata_file}`, first.metadata_sha256),
    read(`${firstPath}/${first.data_file}`, first.data_sha256, first.data_bytes),
  ]);
  const assets: VesselWaveAssets = { firstOrderMetadata: new TextDecoder().decode(firstMetadata), firstOrderData: firstBytes };
  if (configuration.secondOrderEnabled) {
    const teaching = configuration.waveTableProfile === 'teaching-v1';
    const second = teaching ? manifest.teaching_difference : manifest.full_difference;
    const secondPath = `${prefix}/${second.data_sha256}`;
    const [metadata, data] = await Promise.all([
      read(`${secondPath}/${second.metadata_file}`, second.metadata_sha256, undefined, teaching),
      read(`${secondPath}/${second.data_file}`, second.data_sha256, second.data_bytes, teaching),
    ]);
    assets.fullDifferenceMetadata = new TextDecoder().decode(metadata);
    assets.fullDifferenceData = data;
  }
  return assets;
}

export function createBrowserVesselSessionBinding(configurationJson: string, assets?: VesselSessionAssets): VesselSimulationSession {
  if (!ready) {
    throw new ControlEngineFailure({
      state: 'unavailable', category: 'wasm-not-ready',
      message: '仿真尚未加载完成。', retryable: true,
    });
  }
  if (!assets) {
    return new VesselSimulationSession(configurationJson);
  }
  if (assets.packBundleBytes && typeof VesselSimulationSession.withPackBytesAndWaveTables === 'function') {
    return VesselSimulationSession.withPackBytesAndWaveTables(
      configurationJson,
      assets.packBundleBytes,
      assets.firstOrderMetadata ?? '',
      assets.firstOrderData ?? new Uint8Array(),
      assets.fullDifferenceMetadata ?? '',
      assets.fullDifferenceData ?? new Uint8Array(),
    );
  }
  if (assets.packBundleJson) {
    return VesselSimulationSession.withPackAndWaveTables(
      configurationJson,
      assets.packBundleJson,
      assets.firstOrderMetadata ?? '',
      assets.firstOrderData ?? new Uint8Array(),
      assets.fullDifferenceMetadata ?? '',
      assets.fullDifferenceData ?? new Uint8Array(),
    );
  }
  return VesselSimulationSession.withWaveTables(
    configurationJson,
    assets.firstOrderMetadata ?? '',
    assets.firstOrderData ?? new Uint8Array(),
    assets.fullDifferenceMetadata ?? '',
    assets.fullDifferenceData ?? new Uint8Array(),
  );
}

export function invokeBrowserWasm(
  exportName: 'compute_rl_training' | 'compute_simulation_step' | 'replay_odyssey_run' | 'compute_virtual_simulation_step',
  requestJson: string,
): string {
  if (!ready) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'wasm-not-ready',
      message: 'Control engine WASM is not ready.',
      retryable: true,
    });
  }
  switch (exportName) {
    case 'compute_rl_training':
      return compute_rl_training(requestJson);
    case 'compute_simulation_step':
      return compute_simulation_step(requestJson);
    case 'replay_odyssey_run':
      return replay_odyssey_run(requestJson);
    case 'compute_virtual_simulation_step':
      return compute_virtual_simulation_step(requestJson);
    default: {
      const exhaustive: never = exportName;
      throw new ControlEngineFailure({
        state: 'unavailable',
        category: 'missing-export',
        message: `Control engine export is not available: ${String(exhaustive)}`,
        retryable: false,
      });
    }
  }
}
