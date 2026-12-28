import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '4f88c6aa6dfca1127c2c08325d2fe09cc71f7cda005ab07e2080d694d89a91e1';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_rl_training',
  'compute_simulation_step',
  'replay_odyssey_run',
  'compute_virtual_simulation_step',
  'VesselSimulationSession',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '668b79adc14e4aba4a717d1625f388b624cf3b4d188556fef2ab9192cbda38c7',
  'index.d.ts': '5a746642269cece3d72db023c06f94d7cfe9ae9ca1c46639e13d8322650c3361',
  'index_bg.wasm': 'daf32356dca1772cec9de58407cf709aa27ec0bda0c344f1b4e71b18952b43a0',
  'index_bg.wasm.d.ts': '7ada43189a1a2fd95ab22edc63ee7692d907565c3caafa4f0d75f9261e110da4',
} as const;
