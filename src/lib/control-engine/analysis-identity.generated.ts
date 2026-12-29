import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '8949dd70897a92ee2df60bbd9587dc7474a2a35c66851652e10f8709ff57849a';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '4421d9effab7d76c07f2eacc0c46150103964a59f90f0f94dd39c6cc131197e7',
  'index.d.ts': 'beeab653be0c0c5e913ec3607361370d9b9aa3beb163d5a41535b4f88a16fd41',
  'index_bg.wasm': '5cd232772606c5baac6e8a15dfac4b5b045201cee491f45f99af2d57a948b397',
  'index_bg.wasm.d.ts': '98dfd2fd5ed6856e4be83d9f5542553a382933a87db921234034e02226c7d031',
} as const;
