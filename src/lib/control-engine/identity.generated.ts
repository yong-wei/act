import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '61f571dc69896ca7255301a568318c5250d884a790e33b723463959586e8832b';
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
  'index_bg.wasm': '6b6f8bb521b6dbd86c71ab0f603b1426985791c5e1b5661649eae48078c0ae08',
  'index_bg.wasm.d.ts': '4c22500041289229daac6515fe36fe9eafc55644941b5845a6a19432dae90640',
} as const;
