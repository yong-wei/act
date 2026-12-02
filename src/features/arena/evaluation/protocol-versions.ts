// Unified Rust Control Engine official evaluation protocols (v2) + legacy v1 isolation set.
export const ANALYSIS_WHITEBOX_PROTOCOL_VERSION = 'analysis-whitebox-v2';
export const TEMPLATE_WHITEBOX_PROTOCOL_VERSION = 'template-whitebox-v1';
export const BLACKBOX_PROTOCOL_VERSION = 'blackbox-v1';
export const BLACKBOX_OFFICIAL_PROTOCOL_VERSION = 'blackbox-official-v2';
export const CODE_SANDBOX_DISABLED_PROTOCOL_VERSION = 'code-sandbox-disabled-v1';

export const LEGACY_ARENA_PROTOCOL_VERSIONS = new Set<string>([
  'whitebox-v1',
  'template-whitebox-v1',
  'analysis-whitebox-v1',
  'blackbox-v1',
  'blackbox-official-v1',
]);
