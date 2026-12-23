import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { CONTROL_ENGINE_BUILD_HASH, CONTROL_ENGINE_EXPORTS, CONTROL_ENGINE_FILE_HASHES } from './identity.generated';
import {
  CONTROL_ENGINE_BUILD_HASH as SIMULATION_BUILD_HASH,
  CONTROL_ENGINE_EXPORTS as SIMULATION_EXPORTS,
  CONTROL_ENGINE_FILE_HASHES as SIMULATION_FILE_HASHES,
} from './simulation-identity.generated';
import { ControlEngineFailure } from './envelope';
import {
  GENERATED_PACKAGE_DIR,
  IDENTITY_SCHEMA,
  REQUIRED_GENERATED_FILES,
  SIMULATION_WASM_EXPORTS,
  WASM_EXPORTS,
} from './types';

export interface GeneratedPackageIdentity {
  readonly schemaVersion: typeof IDENTITY_SCHEMA;
  readonly buildHash: string;
  readonly wasmPack: string;
  readonly rustc: string;
  readonly exports: readonly string[];
  readonly files: Record<string, string>;
}

let verifiedPackage: { directory: string; fingerprint: string; identity: GeneratedPackageIdentity } | undefined;
let verifiedSimulationPackage: { directory: string; fingerprint: string; identity: GeneratedPackageIdentity } | undefined;

function packageFingerprint(directory: string): string {
  return [...REQUIRED_GENERATED_FILES, 'identity.json', '.build-hash'].map((file) => {
    const stat = statSync(path.join(directory, file), { bigint: true, throwIfNoEntry: false });
    return stat ? `${file}:${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}` : `${file}:missing`;
  }).join('|');
}

function sha256File(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

export function generatedPackageDir(cwd = process.cwd()): string {
  return path.join(cwd, GENERATED_PACKAGE_DIR);
}

export function readGeneratedPackageIdentity(cwd = process.cwd()): GeneratedPackageIdentity {
  return readSealedPackageIdentity({
    dir: generatedPackageDir(cwd),
    expectedBuildHash: CONTROL_ENGINE_BUILD_HASH,
    expectedExports: CONTROL_ENGINE_EXPORTS,
    requiredExports: WASM_EXPORTS,
    expectedFileHashes: CONTROL_ENGINE_FILE_HASHES,
    packageLabel: 'control-engine',
    cacheSlot: 'full',
  });
}

export function readSimulationPackageIdentity(cwd = process.cwd()): GeneratedPackageIdentity {
  return readSealedPackageIdentity({
    dir: path.join(cwd, 'src/resources/control-system/wasm/control_simulation'),
    expectedBuildHash: SIMULATION_BUILD_HASH,
    expectedExports: SIMULATION_EXPORTS,
    requiredExports: SIMULATION_WASM_EXPORTS,
    expectedFileHashes: SIMULATION_FILE_HASHES,
    packageLabel: 'control-simulation',
    cacheSlot: 'simulation',
  });
}

function readSealedPackageIdentity(options: {
  dir: string;
  expectedBuildHash: string;
  expectedExports: readonly string[];
  requiredExports: readonly string[];
  expectedFileHashes: Record<string, string>;
  packageLabel: string;
  cacheSlot: 'full' | 'simulation';
}): GeneratedPackageIdentity {
  const { dir, expectedBuildHash, expectedExports, requiredExports, expectedFileHashes, packageLabel, cacheSlot } = options;
  const cached = cacheSlot === 'simulation' ? verifiedSimulationPackage : verifiedPackage;
  const fingerprint = packageFingerprint(dir);
  if (cached?.directory === dir && cached.fingerprint === fingerprint) {
    return structuredClone(cached.identity);
  }
  const identityPath = path.join(dir, 'identity.json');
  const hashPath = path.join(dir, '.build-hash');
  const missing = REQUIRED_GENERATED_FILES.filter((file) => !existsSync(path.join(dir, file)));
  if (missing.length > 0) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'partial-generated-package',
      message: `Generated ${packageLabel} package is incomplete: ${missing.join(', ')}`,
      retryable: false,
    });
  }

  const parsed = existsSync(identityPath)
    ? JSON.parse(readFileSync(identityPath, 'utf8')) as GeneratedPackageIdentity
    : {
      schemaVersion: IDENTITY_SCHEMA,
      buildHash: expectedBuildHash,
      wasmPack: 'unknown',
      rustc: 'unknown',
      exports: [...expectedExports],
      files: { ...expectedFileHashes },
    };
  const buildHash = existsSync(hashPath) ? readFileSync(hashPath, 'utf8').trim() : expectedBuildHash;
  if (parsed.schemaVersion !== IDENTITY_SCHEMA) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'identity-schema',
      message: `Generated ${packageLabel} identity schema is not supported.`,
      retryable: false,
    });
  }
  if (parsed.buildHash !== buildHash || parsed.buildHash !== expectedBuildHash) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'stale-generated-package',
      message: `Generated ${packageLabel} identity does not match the build hash.`,
      retryable: false,
    });
  }
  if (requiredExports.some((name) => !parsed.exports.includes(name)) || expectedExports.some((name) => !parsed.exports.includes(name))) {
    throw new ControlEngineFailure({
      state: 'unavailable',
      category: 'missing-export',
      message: `Generated ${packageLabel} export manifest is incomplete.`,
      retryable: false,
    });
  }

  for (const file of REQUIRED_GENERATED_FILES) {
    const actual = sha256File(path.join(dir, file));
    const expected = parsed.files[file] ?? expectedFileHashes[file];
    if (!expected || expected === 'pending-build' || actual !== expected) {
      throw new ControlEngineFailure({
        state: 'unavailable',
        category: 'hand-edited-generated-package',
        message: `Generated ${packageLabel} file ${file} does not match the sealed identity.`,
        retryable: false,
      });
    }
  }

  if (packageFingerprint(dir) === fingerprint) {
    const entry = { directory: dir, fingerprint, identity: structuredClone(parsed) };
    if (cacheSlot === 'simulation') {
      verifiedSimulationPackage = entry;
    } else {
      verifiedPackage = entry;
    }
  }
  return parsed;
}
