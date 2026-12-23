import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '50b017907487c7f23e2123d8cb0442a3d72229ac979d3cf1a944e15f6339278d';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_rl_training',
  'compute_simulation_step',
  'compute_virtual_simulation_step',
  'VesselSimulationSession',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '68e3a48d79798677f1af6868d0a0a0018f725eb3474f70889b0131ea0c49b9a2',
  'index.d.ts': '6d8133e6962e49ba7a042db2147dfed3e6c9acae19f8014861a1343c7a73e743',
  'index_bg.wasm': '5ca6b6c727e88c5d3096ae2978c4446666fa0ab8762f9133845c95762977b077',
  'index_bg.wasm.d.ts': '2ca15b0efa1d3ce7606ebfd0e4df13ee823b0ad7a51641e374ae53f5f09b9549',
} as const;
