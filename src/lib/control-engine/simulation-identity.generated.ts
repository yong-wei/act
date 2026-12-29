import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '233576cabe05beb714d8004ce6fe1343b1edec743715656f300afc5b0966b1d5';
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
  'index_bg.wasm': 'f2eaa09fe17579e9ef0e7e8ffc5c28865ec3e210e27674b3ea6217381fe319f0',
  'index_bg.wasm.d.ts': '7ada43189a1a2fd95ab22edc63ee7692d907565c3caafa4f0d75f9261e110da4',
} as const;
