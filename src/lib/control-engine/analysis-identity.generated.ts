import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '24d1f03bd3bb82c3b61b7a492ce3e4ffb4eafda871a4d8c164ace5fe83e27a7c';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': 'ec6d955f1afa9ef9f5111270c98a212904d7e516f3e16d987842082bde88f6a0',
  'index.d.ts': '774218a2bf97faed5aaac847e5bd76f41a013b029760aafaa6d5f5812df2494f',
  'index_bg.wasm': '5877b783b19afb030d5c33518d1e424eead775228cb15d238d888906f0423b30',
  'index_bg.wasm.d.ts': 'c496e2143f2ff72855f7bd648c387555494301c96fa0ee45f46a7f9f6a28c250',
} as const;
