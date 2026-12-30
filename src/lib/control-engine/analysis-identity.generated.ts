import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = 'ad704e97242d4a1e58ba1468bf70f534ea13f8a177e6db8cbb552583afec9a87';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
  'compute_analysis',
  'compute_nonlinear_analysis',
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
  'index.js': '4421d9effab7d76c07f2eacc0c46150103964a59f90f0f94dd39c6cc131197e7',
  'index.d.ts': 'beeab653be0c0c5e913ec3607361370d9b9aa3beb163d5a41535b4f88a16fd41',
  'index_bg.wasm': 'ec195455cba8e78d53981a3953b84f6bb564a97bdb69eca98cbb637f9f78519e',
  'index_bg.wasm.d.ts': '98dfd2fd5ed6856e4be83d9f5542553a382933a87db921234034e02226c7d031',
} as const;
