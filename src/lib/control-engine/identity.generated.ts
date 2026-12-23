import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'ee3d94aaa78f3bcc0c12cb15b199341c2b1c36185c7cf8cc0fdb5325267343fa';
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
  'index_bg.wasm': 'c55f867e5c0120853e03d1de76cdb47f33be225341290af3e4ba88221372001f',
  'index_bg.wasm.d.ts': '5d5ca6417d55b8b05dfb4b3bc1e20e4a80f3efd195b6a512f2f05243e8ad301d',
} as const;
