import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'fe99c402c82818bc8a362aa1e12bf52e36f75938921caa28a2d7daf1df3724af';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
  'compute_rl_training',
  'compute_simulation_step',
  'compute_virtual_simulation_step',
  'VesselSimulationSession',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': 'fced6c93ea696d4150dcca6c2a5cebe3c9b0e43c5fb439f1534fb8523c9c54fb',
  'index.d.ts': 'a2bf3d01c0f9170bec2db45d804bf91e8008a03d09354228b8b1aba9c03a9719',
  'index_bg.wasm': '2156143f187137c2ff4dcead94a72caf903c7114d061fe5d4ca36bf3682c8bc2',
  'index_bg.wasm.d.ts': 'e29bf540b2013d4b41ad3e2409bfd455231d2f143be2e896e87367e01a250cb6',
} as const;
