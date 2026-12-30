import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '5b104d322089355769aa7e4d24e3ad4f8a5bd16932409faff401bd37b0863fdc';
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
  'index_bg.wasm': '77b6bfa88820c0fb8e7b7fb3153eb5f950efb40f831e25b74fca1c4b3db490d5',
  'index_bg.wasm.d.ts': '7ada43189a1a2fd95ab22edc63ee7692d907565c3caafa4f0d75f9261e110da4',
} as const;
