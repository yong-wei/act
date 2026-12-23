import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'f8164935f7271a65444f944a1239f346c9596c685d6687c4784e5553b015597e';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
  'compute_rl_training',
  'compute_simulation_step',
  'compute_virtual_simulation_step',
  'VesselSimulationSession',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '47b5d464f21e6d2a359ac440c2ae2b7ff8e8a8bf1cf7df3a1f00cfd74dc4d2e0',
  'index.d.ts': 'c3f6d8aff61784603327933b924dd0efa02482bd18771c149b8b5b8e477a6635',
  'index_bg.wasm': '410e6c0df82311336cb787cc39d80fa72c1af085ced7588dc72d108f8191f21f',
  'index_bg.wasm.d.ts': '5d5ca6417d55b8b05dfb4b3bc1e20e4a80f3efd195b6a512f2f05243e8ad301d',
} as const;
