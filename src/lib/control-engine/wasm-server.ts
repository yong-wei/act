import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  compute_analysis,
  compute_nonlinear_analysis,
  compute_rl_training,
  compute_simulation_step,
  compute_virtual_simulation_step,
  initSync,
  replay_odyssey_run,
  VesselSimulationSession,
} from '@/resources/control-system/wasm/control_engine/index.js';

import { initSync as initSimulationSync } from '@/resources/control-system/wasm/control_simulation/index.js';

import { ControlEngineFailure } from './envelope';
import { readSimulationPackageIdentity } from './identity';
import { CONTROL_ENGINE_FILE_HASHES as SIMULATION_FILE_HASHES } from './simulation-identity.generated';
import { GENERATED_PACKAGE_DIR } from './types';
import { fetchVesselWaveAsset, loadVesselWaveAssets } from './wasm-browser';
import type { VesselSessionConfiguration } from './vessel-session';

const SIMULATION_PACKAGE_DIR = 'src/resources/control-system/wasm/control_simulation';
const nodeReaderHost = globalThis as { __ACT_NODE_READ_FILE_URL__?: (url: URL) => Promise<Uint8Array> };
if (!nodeReaderHost.__ACT_NODE_READ_FILE_URL__) {
  nodeReaderHost.__ACT_NODE_READ_FILE_URL__ = async (url: URL) => new Uint8Array(await readFile(url));
}

let ready = false;
let simulationReady = false;

export function getControlEngineWasmPath(cwd = process.cwd()): string {
  return path.join(cwd, GENERATED_PACKAGE_DIR, 'index_bg.wasm');
}

export function getControlSimulationWasmPath(cwd = process.cwd()): string {
  return path.join(cwd, SIMULATION_PACKAGE_DIR, 'index_bg.wasm');
}

export function preloadServerControlEngine(cwd = process.cwd()): void {
  if (ready && simulationReady) return;
  try {
    if (!ready) {
      initSync({ module: readFileSync(getControlEngineWasmPath(cwd)) });
      ready = true;
    }
    if (!simulationReady) {
      readSimulationPackageIdentity(cwd);
      const simBytes = readFileSync(getControlSimulationWasmPath(cwd));
      const actualSimHash = createHash('sha256').update(simBytes).digest('hex');
      if (actualSimHash !== SIMULATION_FILE_HASHES['index_bg.wasm']) {
        throw new ControlEngineFailure({
          state: 'unavailable',
          category: 'hand-edited-generated-package',
          message: 'Generated control-simulation file index_bg.wasm does not match the sealed identity.',
          retryable: false,
        });
      }
      initSimulationSync({ module: simBytes });
      simulationReady = true;
    }
  } catch (error) {
    ready = false;
    simulationReady = false;
    if (error instanceof ControlEngineFailure) {
      throw error;
    }
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'wasm-init',
      message: error instanceof Error ? error.message : 'Control engine server WASM could not initialize.',
      retryable: false,
    });
  }
}

export function createServerVesselSession(configuration: unknown): VesselSimulationSession {
  preloadServerControlEngine();
  return new VesselSimulationSession(JSON.stringify(configuration));
}

export async function createServerVesselSessionWithAssets(configuration: VesselSessionConfiguration): Promise<VesselSimulationSession> {
  preloadServerControlEngine();
  const assets = await loadVesselWaveAssets(configuration, async (asset) => {
    try {
      const localPath = path.join(process.cwd(), 'public', 'assets', asset.path);
      return new Uint8Array(await readFile(/* turbopackIgnore: true */ localPath));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      return fetchVesselWaveAsset(asset);
    }
  });
  return assets ? VesselSimulationSession.withWaveTables(JSON.stringify(configuration),
    assets.firstOrderMetadata, assets.firstOrderData, assets.fullDifferenceMetadata ?? '',
    assets.fullDifferenceData ?? new Uint8Array()) : createServerVesselSession(configuration);
}

export function invokeServerWasm(
  exportName:
    | 'compute_analysis'
    | 'compute_nonlinear_analysis'
    | 'compute_rl_training'
    | 'compute_simulation_step'
    | 'replay_odyssey_run'
    | 'compute_virtual_simulation_step',
  requestJson: string,
  cwd = process.cwd(),
): string {
  preloadServerControlEngine(cwd);
  switch (exportName) {
    case 'compute_analysis':
      return compute_analysis(requestJson);
    case 'compute_nonlinear_analysis':
      return compute_nonlinear_analysis(requestJson);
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
