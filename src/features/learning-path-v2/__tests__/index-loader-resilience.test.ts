import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { register } from '@/instrumentation';
import { loadPathAssetIndex } from '../index-loader';

describe('learning-path startup & index-loader resilience', () => {
  const originalRuntimeDir = process.env.RUNTIME_CONTENT_DIR;
  const createdDirs: string[] = [];

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalRuntimeDir === undefined) {
      delete process.env.RUNTIME_CONTENT_DIR;
    } else {
      process.env.RUNTIME_CONTENT_DIR = originalRuntimeDir;
    }
    for (const dir of createdDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('register() warns and resolves instead of crashing when asset-index.v2.json is missing', async () => {
    const emptyRuntimeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'act-lp-missing-'));
    createdDirs.push(emptyRuntimeDir);
    process.env.RUNTIME_CONTENT_DIR = emptyRuntimeDir;

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(register()).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0]?.[0]).toContain(
      '[instrumentation] learning-path asset index warmup skipped',
    );
  });

  it('loadPathAssetIndex() recovers lazily after runtime learning-path files are added', async () => {
    const runtimeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'act-lp-recover-'));
    createdDirs.push(runtimeDir);
    process.env.RUNTIME_CONTENT_DIR = runtimeDir;

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(register()).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);

    const learningPathDir = path.join(runtimeDir, 'learning-path');
    fs.mkdirSync(learningPathDir, { recursive: true });
    fs.writeFileSync(
      path.join(learningPathDir, 'asset-index.v2.json'),
      JSON.stringify({
        schemaVersion: 'learning-path-asset-index.v2',
        assets: [],
        vesselTracks: [],
        volumes: [],
        referenceAidsBySkillUnit: {},
        stats: { totalAssets: 0 },
      }),
      'utf8',
    );

    const loaded = loadPathAssetIndex();
    expect(loaded.assets).toEqual([]);
    expect(loaded.vesselTracks).toEqual([]);
  });
});
