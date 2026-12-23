import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'cbb9bf6d6dda38aaa37d1ac248a324cfa918dccb7d98b21fedc008cfca474dce';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '4421d9effab7d76c07f2eacc0c46150103964a59f90f0f94dd39c6cc131197e7',
  'index.d.ts': 'beeab653be0c0c5e913ec3607361370d9b9aa3beb163d5a41535b4f88a16fd41',
  'index_bg.wasm': 'e8fd8b7dc4e819f2899a920ac292272dfa1d303faedacece6bbd88f055f82d7a',
  'index_bg.wasm.d.ts': '98dfd2fd5ed6856e4be83d9f5542553a382933a87db921234034e02226c7d031',
} as const;
