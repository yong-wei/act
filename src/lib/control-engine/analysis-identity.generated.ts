import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '7203d16653778683ec97a3ae7cc01782e2d31a2bc0d4b4f0103e969485d2818b';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': 'ec6d955f1afa9ef9f5111270c98a212904d7e516f3e16d987842082bde88f6a0',
  'index.d.ts': '774218a2bf97faed5aaac847e5bd76f41a013b029760aafaa6d5f5812df2494f',
  'index_bg.wasm': 'be1c7b5defa00b03068257885669ddf74becc1869a85d7fe0164d5e6f0bc5974',
  'index_bg.wasm.d.ts': 'c496e2143f2ff72855f7bd648c387555494301c96fa0ee45f46a7f9f6a28c250',
} as const;
