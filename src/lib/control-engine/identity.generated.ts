import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'e1a9faedb2ddfba0a72c978c49ddfa3a3c96865a5cc3932bad4e945d2f4a366d';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
  'compute_rl_training',
  'compute_simulation_step',
  'replay_odyssey_run',
  'compute_virtual_simulation_step',
  'VesselSimulationSession',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '45174a68843df343164fe453140717fae51d318e073572e925b900b8da4a1507',
  'index.d.ts': 'ddc06b7aebf86917c0f2d273ac7d6bb141c499e514a9a5b0f3603b1a5279dd5e',
  'index_bg.wasm': '1fe0c675bc27c59ed7c071214a4efb84f253a56c89613538fbce5066975c8a38',
  'index_bg.wasm.d.ts': '4c22500041289229daac6515fe36fe9eafc55644941b5845a6a19432dae90640',
} as const;
