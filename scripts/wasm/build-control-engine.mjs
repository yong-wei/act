import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { prepareVesselWaveAssets } from './prepare-vessel-wave-assets.mjs';

const repoRoot = process.cwd();
const analysisOnly = process.argv.includes('--analysis-only');
const simulationOnly = process.argv.includes('--simulation-only');
if (analysisOnly && simulationOnly) {
  throw new Error('--analysis-only 与 --simulation-only 不能同时指定。');
}

const buildMode = analysisOnly ? 'analysis' : simulationOnly ? 'simulation' : 'full';
if (buildMode === 'full') await prepareVesselWaveAssets(repoRoot);

const controlEngineRoot = path.join(repoRoot, 'rust/control-engine');
const wasmOutDir = path.join(
  repoRoot,
  'src/resources/control-system/wasm',
  buildMode === 'analysis'
    ? 'control_analysis'
    : buildMode === 'simulation'
      ? 'control_simulation'
      : 'control_engine',
);
const wasmPackageFiles = ['index.js', 'index_bg.wasm', 'index.d.ts'];
const wasmIdentityFiles = ['index.js', 'index.d.ts', 'index_bg.wasm', 'index_bg.wasm.d.ts'];
const wasmBuildHashFile = path.join(wasmOutDir, '.build-hash');
const wasmIdentityFile = path.join(wasmOutDir, 'identity.json');
const identityGeneratedFile = path.join(
  repoRoot,
  'src/lib/control-engine',
  buildMode === 'analysis'
    ? 'analysis-identity.generated.ts'
    : buildMode === 'simulation'
      ? 'simulation-identity.generated.ts'
      : 'identity.generated.ts',
);
const wasmExports = buildMode === 'analysis'
  ? ['compute_analysis', 'compute_nonlinear_analysis']
  : buildMode === 'simulation'
    ? [
        'compute_rl_training',
        'compute_simulation_step',
        'replay_odyssey_run',
        'compute_virtual_simulation_step',
        'VesselSimulationSession',
      ]
    : [
        'compute_analysis',
        'compute_nonlinear_analysis',
        'compute_rl_training',
        'compute_simulation_step',
        'replay_odyssey_run',
        'compute_virtual_simulation_step',
        'VesselSimulationSession',
      ];

const ACTIVE_BROWSER_VESSEL_SPECS = [
  {
    vessel: 'destroyer-055',
    modelVersion: 'research-nominal-v6',
    dir: 'destroyer-055/v6',
    packFile: 'destroyer-055-v6.pack.bin',
    singleWave: true,
  },
  {
    vessel: 'cruise-adora',
    modelVersion: 'research-nominal-v3',
    dir: 'cruise-adora/v3',
    packFile: 'cruise-adora-v3.pack.bin',
    singleWave: true,
  },
  {
    vessel: 'icebreaker-xuelong2',
    modelVersion: 'research-nominal-v3',
    dir: 'icebreaker-xuelong2/v3',
    packFile: 'icebreaker-xuelong2-v3.pack.bin',
    singleWave: true,
  },
  {
    vessel: 'dredger-tianjing',
    modelVersion: 'research-nominal-v3',
    dir: 'dredger-tianjing/v3',
    packFile: 'dredger-tianjing-v3.pack.bin',
    singleWave: true,
  },
  {
    vessel: 'semisub-981',
    modelVersion: 'research-nominal-v5',
    dir: 'semisub-981/v5',
    packFile: 'semisub-981-v5.pack.bin',
    externalWaves: true,
  },
  {
    vessel: 'lng-changheng',
    modelVersion: 'research-nominal-v3',
    dir: 'lng-changheng/v3',
    packFile: 'lng-changheng-v3.pack.bin',
    hasLoadingTable: true,
    waveDirs: [
      'waves/0040.0/030',
      'waves/0200.0/030',
      'waves/0040.0/070',
      'waves/0200.0/070',
      'waves/0040.0/085',
      'waves/0200.0/085',
      'waves/0040.0/095',
      'waves/0200.0/095',
    ],
  },
  {
    vessel: 'container-msc',
    modelVersion: 'research-nominal-v3',
    dir: 'container-msc/v3',
    packFile: 'container-msc-v3.pack.bin',
    hasLoadingTable: true,
    waveDirs: [
      'waves/0200.0/020',
      'waves/0200.0/035',
      'waves/0200.0/060',
      'waves/0200.0/080',
      'waves/0200.0/090',
    ],
  },
];

function fnv1a64Hex(buffer) {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < buffer.length; i += 1) {
    hash ^= BigInt(buffer[i]);
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

function sha256Buffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sha256File(filePath) {
  return sha256Buffer(readFileSync(filePath));
}

function writeIfChanged(filePath, content) {
  const next = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  if (existsSync(filePath)) {
    const prev = readFileSync(filePath);
    if (prev.equals(next)) return;
  }
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, next);
}

function generateBrowserVesselPacks(root) {
  const modelDataRoot = path.join(root, 'rust/control-engine/model-data');
  const outDir = path.join(root, 'src/resources/control-system/wasm/vessel_packs');
  const manifestPath = path.join(root, 'src/lib/control-engine/vessel-pack-manifest.generated.ts');
  mkdirSync(outDir, { recursive: true });

  const writtenFiles = new Set();
  const manifestEntries = [];

  for (const spec of ACTIVE_BROWSER_VESSEL_SPECS) {
    const vesselDir = path.join(modelDataRoot, spec.dir);
    const readRaw = (name) => readFileSync(path.join(vesselDir, name), 'utf8');
    const packPayload = {
      schema: 'act.external-vessel-pack.v1',
      vessel: spec.vessel,
      modelVersion: spec.modelVersion,
      manifest: readRaw('manifest.json'),
      geometry: readRaw('geometry.json'),
      maneuvering: readRaw('maneuvering.json'),
      actuators: readRaw('actuators.json'),
      provenance: readRaw('provenance.json'),
    };

    let baselineLoadingRatio;
    let defaultWaterDepthM;
    const waves = [];

    if (spec.hasLoadingTable) {
      const loadingRaw = readRaw('loading-cases.json');
      const hydroRaw = readRaw('hydrodynamic-cases.json');
      packPayload.loadingCases = loadingRaw;
      packPayload.hydrodynamicCases = hydroRaw;

      const hydroTable = JSON.parse(hydroRaw);
      baselineLoadingRatio = hydroTable.baseline_loading_ratio;
      defaultWaterDepthM = hydroTable.default_water_depth_m;

      const waveByHash = new Map();
      for (const waveDir of spec.waveDirs) {
        const metaBytes = readFileSync(path.join(vesselDir, waveDir, 'metadata.json'));
        const metaHashHex = fnv1a64Hex(metaBytes);
        const fullHash = `fnv1a-${metaHashHex}`;
        const dataBytes = readFileSync(path.join(vesselDir, waveDir, 'excitation-f32le.bin'));
        const waveFile = `wave-${metaHashHex}.bin`;
        writeIfChanged(path.join(outDir, waveFile), dataBytes);
        writtenFiles.add(waveFile);
        waveByHash.set(fullHash, {
          firstOrderMetadataHash: fullHash,
          firstOrderMetadata: metaBytes.toString('utf8'),
          waveFile,
          dataSha256: sha256Buffer(dataBytes),
          dataBytes: dataBytes.length,
        });
      }

      for (const hydroCase of hydroTable.cases) {
        const expectedHash = hydroCase.wave_model?.first_order_metadata_fnv1a64;
        if (!expectedHash) {
          throw new Error(`${spec.vessel}@${spec.modelVersion} 缺少 wave_model.first_order_metadata_fnv1a64`);
        }
        const wave = waveByHash.get(expectedHash);
        if (!wave) {
          throw new Error(
            `${spec.vessel}@${spec.modelVersion} 工况 (${hydroCase.loading_ratio}, ${hydroCase.water_depth_m}) 未找到匹配的波浪文件: ${expectedHash}`,
          );
        }
        waves.push({
          ...wave,
          loadingRatio: hydroCase.loading_ratio,
          waterDepthM: hydroCase.water_depth_m,
        });
      }
    } else if (spec.singleWave) {
      const geometry = JSON.parse(packPayload.geometry);
      const expectedHash = geometry.wave_model?.first_order_metadata_fnv1a64;
      const metaBytes = readFileSync(path.join(vesselDir, 'first-order-wave.json'));
      const metaHashHex = fnv1a64Hex(metaBytes);
      const fullHash = `fnv1a-${metaHashHex}`;
      if (expectedHash && expectedHash !== fullHash) {
        throw new Error(
          `${spec.vessel}@${spec.modelVersion} 一阶波浪元数据哈希不一致: expected=${expectedHash}, got=${fullHash}`,
        );
      }
      const dataBytes = readFileSync(path.join(vesselDir, 'excitation-f32le.bin'));
      const waveFile = `wave-${metaHashHex}.bin`;
      writeIfChanged(path.join(outDir, waveFile), dataBytes);
      writtenFiles.add(waveFile);
      waves.push({
        firstOrderMetadataHash: fullHash,
        firstOrderMetadata: metaBytes.toString('utf8'),
        waveFile,
        dataSha256: sha256Buffer(dataBytes),
        dataBytes: dataBytes.length,
      });
    }

    const rawPackBytes = Buffer.from(JSON.stringify(packPayload), 'utf8');
    const packBytes = gzipSync(rawPackBytes, { level: 9 });
    writeIfChanged(path.join(outDir, spec.packFile), packBytes);
    writtenFiles.add(spec.packFile);

    manifestEntries.push({
      vessel: spec.vessel,
      modelVersion: spec.modelVersion,
      packFile: spec.packFile,
      packSha256: sha256Buffer(packBytes),
      packBytes: packBytes.length,
      baselineLoadingRatio,
      defaultWaterDepthM,
      waves,
    });
  }

  for (const existing of readdirSync(outDir)) {
    if (!writtenFiles.has(existing)) {
      rmSync(path.join(outDir, existing), { force: true });
    }
  }

  const lines = [
    '// Generated by scripts/wasm/build-control-engine.mjs --simulation-only. Do not edit manually.',
    'export const BROWSER_VESSEL_PACKS = [',
  ];
  for (const entry of manifestEntries) {
    lines.push('  {');
    lines.push(`    vessel: ${JSON.stringify(entry.vessel)},`);
    lines.push(`    modelVersion: ${JSON.stringify(entry.modelVersion)},`);
    lines.push(`    packUrl: new URL('../../resources/control-system/wasm/vessel_packs/${entry.packFile}', import.meta.url),`);
    lines.push(`    packSha256: ${JSON.stringify(entry.packSha256)},`);
    lines.push(`    packBytes: ${entry.packBytes},`);
    if (entry.baselineLoadingRatio !== undefined) {
      lines.push(`    baselineLoadingRatio: ${entry.baselineLoadingRatio},`);
    }
    if (entry.defaultWaterDepthM !== undefined) {
      lines.push(`    defaultWaterDepthM: ${entry.defaultWaterDepthM},`);
    }
    lines.push('    waves: [');
    for (const wave of entry.waves) {
      lines.push('      {');
      lines.push(`        firstOrderMetadataHash: ${JSON.stringify(wave.firstOrderMetadataHash)},`);
      lines.push(`        firstOrderMetadata: ${JSON.stringify(wave.firstOrderMetadata)},`);
      lines.push(`        dataUrl: new URL('../../resources/control-system/wasm/vessel_packs/${wave.waveFile}', import.meta.url),`);
      lines.push(`        dataSha256: ${JSON.stringify(wave.dataSha256)},`);
      lines.push(`        dataBytes: ${wave.dataBytes},`);
      if (wave.loadingRatio !== undefined) {
        lines.push(`        loadingRatio: ${wave.loadingRatio},`);
      }
      if (wave.waterDepthM !== undefined) {
        lines.push(`        waterDepthM: ${wave.waterDepthM},`);
      }
      lines.push('      },');
    }
    lines.push('    ],');
    lines.push('  },');
  }
  lines.push('] as const;');
  lines.push('');
  writeIfChanged(manifestPath, lines.join('\n'));
}

function updatePidEvidenceRuntimeManifest(root) {
  const attestationPath = path.join(root, 'src/lib/pid-evidence-runtime-attestation.ts');
  const manifestPath = path.join(root, 'src/lib/pid-evidence-runtime-manifest.generated.ts');
  const attestationSource = readFileSync(attestationPath, 'utf8');
  const match = attestationSource.match(/export const PID_EVIDENCE_RUNTIME_PATHS = \[([\s\S]*?)\] as const;/);
  if (!match) {
    throw new Error('未能从 pid-evidence-runtime-attestation.ts 解析 PID_EVIDENCE_RUNTIME_PATHS。');
  }
  const paths = [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]);
  if (!paths.length) {
    throw new Error('PID_EVIDENCE_RUNTIME_PATHS 为空。');
  }
  const hashLines = paths.map(
    (relativePath) => `  '${relativePath}': '${sha256File(path.join(root, relativePath))}',`,
  );
  const content = [
    '// Generated from PID_EVIDENCE_RUNTIME_PATHS. Regenerate after changing a bound runtime input.',
    'export const PID_EVIDENCE_BUILD_SOURCE_HASHES = {',
    ...hashLines,
    '} as const;',
    '',
  ].join('\n');
  writeIfChanged(manifestPath, content);
}

function buildBrowserSubpackages() {
  if (buildMode !== 'full') return;
  execFileSync(process.execPath, [process.argv[1], '--analysis-only'], { stdio: 'inherit' });
  execFileSync(process.execPath, [process.argv[1], '--simulation-only'], { stdio: 'inherit' });
}

function assertCompactBudget() {
  if (buildMode === 'analysis') {
    const wasm = readFileSync(path.join(wasmOutDir, 'index_bg.wasm'));
    if (gzipSync(wasm).length > 512 * 1024) {
      throw new Error(`课堂分析内核 gzip 制品超过 512 KiB（实际 ${gzipSync(wasm).length} B）。`);
    }
  } else if (buildMode === 'simulation') {
    const wasm = readFileSync(path.join(wasmOutDir, 'index_bg.wasm'));
    const gzBytes = gzipSync(wasm).length;
    if (gzBytes > 1024 * 1024) {
      throw new Error(`浏览器仿真内核 gzip 制品超过 1 MiB（实际 ${gzBytes} B）。`);
    }
  }
}

function writeIdentityArtifacts(buildHash) {
  assertCompactBudget();
  const files = Object.fromEntries(
    wasmIdentityFiles
      .filter((file) => existsSync(path.join(wasmOutDir, file)))
      .map((file) => [file, sha256File(path.join(wasmOutDir, file))]),
  );
  const identity = {
    schemaVersion: 'act-control-engine-identity/v1',
    buildHash,
    wasmPack: readCommandVersion('wasm-pack --version'),
    rustc: readCommandVersion('rustc --version'),
    exports: wasmExports,
    files,
  };
  writeFileSync(wasmIdentityFile, `${JSON.stringify(identity, null, 2)}\n`);
  const fileHashLines = Object.entries(files)
    .map(([file, hash]) => `  '${file}': '${hash}',`)
    .join('\n');
  const exportLines = wasmExports.map((name) => `  '${name}',`).join('\n');
  writeFileSync(
    identityGeneratedFile,
    `import { IDENTITY_SCHEMA, type ControlEngineWasmExport } from './types';

export const CONTROL_ENGINE_IDENTITY_SCHEMA = IDENTITY_SCHEMA;
export const CONTROL_ENGINE_BUILD_HASH = '${buildHash}';
export const CONTROL_ENGINE_EXPORTS: readonly ControlEngineWasmExport[] = [
${exportLines}
] as const;
export const CONTROL_ENGINE_FILE_HASHES = {
${fileHashLines}
} as const;
`,
  );
}

function verifySealedIdentity() {
  if (!existsSync(identityGeneratedFile)) {
    throw new Error(`SKIP_WASM_BUILD=1 但缺少密封身份清单：${identityGeneratedFile}`);
  }
  const source = readFileSync(identityGeneratedFile, 'utf8');
  const fileHashesMatch = source.match(/export const CONTROL_ENGINE_FILE_HASHES = \{([\s\S]*?)\} as const;/);
  if (!fileHashesMatch) {
    throw new Error(`无法解析密封身份文件哈希表：${identityGeneratedFile}`);
  }
  const rawEntryLines = fileHashesMatch[1]
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const expectedMap = new Map();
  for (const line of rawEntryLines) {
    const entryMatch = line.match(/^'([^']+)':\s*'([a-f0-9]{64})',?$/);
    if (!entryMatch) {
      throw new Error(`SKIP_WASM_BUILD=1 校验失败：密封身份哈希条目格式无效（${line}）。`);
    }
    const [, fileName, expectedHash] = entryMatch;
    if (expectedMap.has(fileName)) {
      throw new Error(`SKIP_WASM_BUILD=1 校验失败：密封身份存在重复条目 ${fileName}。`);
    }
    expectedMap.set(fileName, expectedHash);
  }
  const missingIdentityEntries = wasmIdentityFiles.filter((file) => !expectedMap.has(file));
  if (missingIdentityEntries.length > 0 || expectedMap.size !== wasmIdentityFiles.length) {
    throw new Error(
      `SKIP_WASM_BUILD=1 校验失败：密封身份文件集合不完整（missing=${missingIdentityEntries.join(',') || 'none'}, count=${expectedMap.size}）。`,
    );
  }
  for (const [fileName, expectedHash] of expectedMap.entries()) {
    const filePath = path.join(wasmOutDir, fileName);
    if (!existsSync(filePath)) {
      throw new Error(`SKIP_WASM_BUILD=1 但缺少受控 Wasm 产物：${filePath}`);
    }
    const actualHash = sha256File(filePath);
    if (actualHash !== expectedHash) {
      throw new Error(
        `SKIP_WASM_BUILD=1 校验失败：${path.relative(repoRoot, filePath)} 摘要不匹配（expected=${expectedHash}, got=${actualHash}）。`,
      );
    }
  }
  const jsSource = readFileSync(path.join(wasmOutDir, 'index.js'), 'utf8');
  for (const name of wasmExports) {
    if (!new RegExp(`\\b${name}\\b`).test(jsSource)) {
      throw new Error(`SKIP_WASM_BUILD=1 校验失败：${wasmOutDir}/index.js 缺少导出 ${name}。`);
    }
  }
  const wasmBytes = readFileSync(path.join(wasmOutDir, 'index_bg.wasm'));
  const wasmModule = new WebAssembly.Module(wasmBytes);
  const actualWasmExports = new Set(WebAssembly.Module.exports(wasmModule).map((entry) => entry.name));
  const requiredWasmExports = buildMode === 'simulation'
    ? []
    : ['compute_analysis', 'compute_nonlinear_analysis'];
  if (buildMode !== 'analysis') {
    requiredWasmExports.push(
      'compute_rl_training',
      'compute_simulation_step',
      'replay_odyssey_run',
      'compute_virtual_simulation_step',
      'vesselsimulationsession_new',
    );
  }
  if (buildMode === 'simulation') {
    requiredWasmExports.push(
      'vesselsimulationsession_withPackAndWaveTables',
      'vesselsimulationsession_withPackBytesAndWaveTables',
      'vesselsimulationsession_advanceCompact',
    );
  }
  for (const exportName of requiredWasmExports) {
    if (!actualWasmExports.has(exportName)) {
      throw new Error(`SKIP_WASM_BUILD=1 校验失败：${path.relative(repoRoot, wasmOutDir)}/index_bg.wasm 缺少 WASM 导出 ${exportName}。`);
    }
  }
  if (buildMode === 'simulation') {
    for (const removedExport of ['compute_analysis', 'compute_nonlinear_analysis']) {
      if (actualWasmExports.has(removedExport)) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：control_simulation 不应导出非仿真接口 ${removedExport}。`);
      }
    }
    if (!jsSource.includes('withPackBytesAndWaveTables') || !jsSource.includes('advanceCompact')) {
      throw new Error('SKIP_WASM_BUILD=1 校验失败：control_simulation/index.js 缺少 withPackBytesAndWaveTables 或 advanceCompact。');
    }
    const manifestPath = path.join(repoRoot, 'src/lib/control-engine/vessel-pack-manifest.generated.ts');
    if (!existsSync(manifestPath)) {
      throw new Error('SKIP_WASM_BUILD=1 但缺少 vessel-pack-manifest.generated.ts。');
    }
    const manifestSource = readFileSync(manifestPath, 'utf8');
    const packDir = path.join(repoRoot, 'src/resources/control-system/wasm/vessel_packs');
    for (const spec of ACTIVE_BROWSER_VESSEL_SPECS) {
      if (!existsSync(path.join(packDir, spec.packFile))) {
        throw new Error(`SKIP_WASM_BUILD=1 但缺少浏览器船舶参数包：${spec.packFile}`);
      }
    }
    const allUrlRefs = [...manifestSource.matchAll(/vessel_packs\/([^'",\s]+)/g)].map((m) => m[1]);
    const packEntries = [...manifestSource.matchAll(/vessel_packs\/([^'",\s]+)',\s*import\.meta\.url\),\s*(?:packSha256|dataSha256):\s*"([a-f0-9]{64})",\s*(?:packBytes|dataBytes):\s*(\d+)/g)];
    if (!allUrlRefs.length || packEntries.length !== allUrlRefs.length) {
      throw new Error(
        `SKIP_WASM_BUILD=1 校验失败：vessel-pack-manifest.generated.ts 存在缺失或非法摘要条目（refs=${allUrlRefs.length}, valid=${packEntries.length}）。`,
      );
    }
    const seenAssetFiles = new Map();
    for (const [, fileName, expectedSha, expectedBytesStr] of packEntries) {
      const expectedBytes = Number(expectedBytesStr);
      if (!Number.isSafeInteger(expectedBytes) || expectedBytes <= 0) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：${fileName} 字节长度无效。`);
      }
      const prev = seenAssetFiles.get(fileName);
      if (prev && (prev.sha !== expectedSha || prev.bytes !== expectedBytes)) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：${fileName} 在清单中存在冲突摘要。`);
      }
      seenAssetFiles.set(fileName, { sha: expectedSha, bytes: expectedBytes });
      const filePath = path.join(packDir, fileName);
      if (!existsSync(filePath)) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：缺少船舶参数包资产 ${fileName}。`);
      }
      const bytes = readFileSync(filePath);
      if (bytes.length !== expectedBytes || sha256Buffer(bytes) !== expectedSha) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：${fileName} 大小或摘要与清单不一致。`);
      }
    }
    const diskPackFiles = readdirSync(packDir).filter((name) => name.endsWith('.bin')).sort();
    for (const spec of ACTIVE_BROWSER_VESSEL_SPECS) {
      if (!seenAssetFiles.has(spec.packFile)) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：清单缺少必备船包 ${spec.packFile}。`);
      }
    }
    for (const diskFile of diskPackFiles) {
      if (!seenAssetFiles.has(diskFile)) {
        throw new Error(`SKIP_WASM_BUILD=1 校验失败：磁盘存在未登记的参数包资产 ${diskFile}。`);
      }
    }
  }
}

if (process.env.SKIP_WASM_BUILD === '1') {
  const missing = wasmPackageFiles.filter((file) => !existsSync(path.join(wasmOutDir, file)));
  if (missing.length) {
    throw new Error(`SKIP_WASM_BUILD=1 但缺少已生成的控制分析 Wasm 文件：${missing.join(', ')}`);
  }
  verifySealedIdentity();
  assertCompactBudget();
  console.log(`[wasm] SKIP_WASM_BUILD=1，复用已生成的控制分析 Wasm 包：${wasmOutDir}`);
  buildBrowserSubpackages();
  process.exit(0);
}

const rustupBin = '/opt/homebrew/opt/rustup/bin';
const basePath = [rustupBin, process.env.PATH].filter(Boolean).join(path.delimiter);

const resolveRustToolchainBin = () => {
  const candidates = [
    process.env.RUSTUP_BIN,
    '/opt/homebrew/bin/rustup',
    '/opt/homebrew/opt/rustup/bin/rustup',
    'rustup',
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const rustcPath = execFileSync(candidate, ['which', 'rustc'], {
        cwd: repoRoot,
        env: { ...process.env, PATH: basePath },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      return path.dirname(rustcPath);
    } catch {
      // Try the next rustup candidate.
    }
  }
  return null;
};

const resolveWasmOptBin = () => {
  const exeName = process.platform === 'win32' ? 'wasm-opt.exe' : 'wasm-opt';
  const cacheDirs = [
    process.env.XDG_CACHE_HOME ? path.join(process.env.XDG_CACHE_HOME, '.wasm-pack') : null,
    path.join(homedir(), 'Library/Caches/.wasm-pack'),
    path.join(homedir(), '.cache/.wasm-pack'),
  ].filter(Boolean);

  for (const cacheDir of cacheDirs) {
    if (!existsSync(cacheDir)) continue;
    let entries = [];
    try {
      entries = readdirSync(cacheDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory() || !entry.name.startsWith('wasm-opt-')) continue;
      const binDir = path.join(cacheDir, entry.name, 'bin');
      if (existsSync(path.join(binDir, exeName))) {
        return binDir;
      }
    }
  }
  return null;
};

const rustToolchainBin = resolveRustToolchainBin();
const preWasmOptPath = [rustToolchainBin, rustupBin, process.env.PATH].filter(Boolean).join(path.delimiter);
const hasWasmOptOnPath = (() => {
  try {
    execFileSync('wasm-opt --version', {
      cwd: repoRoot,
      env: { ...process.env, PATH: preWasmOptPath },
      shell: true,
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
})();
const wasmOptBin = hasWasmOptOnPath ? null : resolveWasmOptBin();
const env = {
  ...process.env,
  PATH: [rustToolchainBin, rustupBin, wasmOptBin, process.env.PATH].filter(Boolean).join(path.delimiter),
};

if (!existsSync(path.join(controlEngineRoot, 'Cargo.toml'))) {
  throw new Error('缺少 rust/control-engine/Cargo.toml，无法构建控制分析 Wasm。');
}

if (buildMode === 'simulation') {
  generateBrowserVesselPacks(repoRoot);
}

function collectFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const fullPath = path.join(dir, entry.name);
      return entry.isDirectory() ? collectFiles(fullPath) : [fullPath];
    })
    .sort();
}

function readCommandVersion(command) {
  try {
    return execFileSync(command, {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
      shell: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unknown';
  }
}

function hashFile(hash, filePath) {
  const relativePath = path.relative(repoRoot, filePath);
  hash.update(`${relativePath}\0`);
  hash.update(String(statSync(filePath).size));
  hash.update('\0');
  hash.update(readFileSync(filePath));
  hash.update('\0');
}

function computeBuildHash() {
  const hash = createHash('sha256');
  hash.update(`wasm-pack:${readCommandVersion('wasm-pack --version')}\n`);
  hash.update(`rustc:${readCommandVersion('rustc --version')}\n`);
  hash.update(`wasm-opt:${readCommandVersion('wasm-opt --version')}\n`);
  hash.update(
    buildMode === 'analysis'
      ? 'analysis-only\n'
      : buildMode === 'simulation'
        ? 'simulation-only\n'
        : 'full\n',
  );
  const inputFiles = [
    path.join(repoRoot, 'scripts/wasm/build-control-engine.mjs'),
    path.join(repoRoot, 'rust/control-engine/Cargo.toml'),
    path.join(repoRoot, 'rust/control-engine/Cargo.lock'),
    ...collectFiles(path.join(repoRoot, 'rust/control-engine/src')),
    ...collectFiles(path.join(repoRoot, 'rust/control-engine/model-data')),
  ].filter((filePath) => existsSync(filePath));

  for (const filePath of inputFiles) {
    hashFile(hash, filePath);
  }
  return hash.digest('hex');
}

function hasCompleteWasmPackage() {
  return wasmPackageFiles.every((file) => existsSync(path.join(wasmOutDir, file)));
}

const buildHash = computeBuildHash();
const previousBuildHash = existsSync(wasmBuildHashFile)
  ? readFileSync(wasmBuildHashFile, 'utf8').trim()
  : null;

if (process.env.FORCE_WASM_BUILD !== '1' && hasCompleteWasmPackage() && previousBuildHash === buildHash) {
  writeIdentityArtifacts(buildHash);
  if (buildMode === 'full') updatePidEvidenceRuntimeManifest(repoRoot);
  console.log(`[wasm] 控制分析 Wasm 输入未变化，复用已生成包：${wasmOutDir}`);
  buildBrowserSubpackages();
  process.exit(0);
}

const wasmBuildOutDir = mkdtempSync(path.join(controlEngineRoot, '.wasm-pack-'));
const wasmPackArgs = [
  'build',
  'rust/control-engine',
  '--target',
  'web',
  '--release',
  '--out-dir',
  path.relative(controlEngineRoot, wasmBuildOutDir),
  '--out-name',
  'index',
];

if (buildMode === 'analysis') {
  wasmPackArgs.push('--', '--no-default-features');
} else if (buildMode === 'simulation') {
  wasmPackArgs.push('--', '--no-default-features', '--features', 'browser-simulation');
}

const hasWasmOpt = readCommandVersion('wasm-opt --version') !== 'unknown';
if (!hasWasmOpt) {
  console.warn('[wasm] wasm-opt 不可用，跳过额外二进制优化。');
}
wasmPackArgs.splice(1, 0, '--no-opt');

execFileSync(
  'wasm-pack',
  wasmPackArgs,
  {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
  },
);

if (hasWasmOpt) {
  const builtWasmFile = path.join(wasmBuildOutDir, 'index_bg.wasm');
  const optWasmFile = `${builtWasmFile}.opt`;
  execFileSync(
    'wasm-opt',
    [
      builtWasmFile,
      '-o',
      optWasmFile,
      '-O',
      '--enable-bulk-memory',
      '--enable-nontrapping-float-to-int',
      '--enable-sign-ext',
      '--enable-mutable-globals',
    ],
    {
      cwd: repoRoot,
      env,
      stdio: 'inherit',
    },
  );
  rmSync(builtWasmFile, { force: true });
  cpSync(optWasmFile, builtWasmFile);
  rmSync(optWasmFile, { force: true });
}

if (existsSync(wasmOutDir)) {
  if (lstatSync(wasmOutDir).isSymbolicLink()) {
    unlinkSync(wasmOutDir);
  } else {
    rmSync(wasmOutDir, { recursive: true, force: true });
  }
}

mkdirSync(wasmOutDir, { recursive: true });
cpSync(wasmBuildOutDir, wasmOutDir, { recursive: true });
rmSync(wasmBuildOutDir, { recursive: true, force: true });
writeFileSync(wasmBuildHashFile, `${buildHash}\n`);

const missing = wasmPackageFiles.filter((file) => !existsSync(path.join(wasmOutDir, file)));
if (missing.length) {
  throw new Error(`控制分析 Wasm 构建完成后缺少输出文件：${missing.join(', ')}`);
}

writeIdentityArtifacts(buildHash);
if (buildMode === 'full') updatePidEvidenceRuntimeManifest(repoRoot);
buildBrowserSubpackages();
