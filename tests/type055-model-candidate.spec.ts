import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    __type055Qa?: {
      ready: boolean;
      shipUrl: string | null;
      __destroyerModelVisualProbe?: boolean;
      boxInView: boolean;
      skinnedIntact: boolean;
      playAnimation: (name: string) => string;
      sampleNode: (name: string) => { position: number[]; rotation: number[] } | null;
      decalMaterials: () => { name: string; transparent: boolean; alphaTest: number }[];
      demo: { loaded: boolean; load: () => void; play: (name: string) => string };
      payload: {
        loaded: boolean;
        load: () => void;
        templates: () => string[];
        spawn: (template: string) => string;
        spawned: () => string[];
        destroyAll: () => number;
      };
    };
    __destroyerModelVisual?: {
      url: string;
      __destroyerModelVisualProbe?: boolean;
      boxInView?: boolean;
      skinnedIntact?: boolean;
    };
  }
}

/**
 * 纯代码 055 型驱逐舰浏览器验收：
 * - QA 页首屏零 `.glb`、零 `/assets/simulation-scene/*.webp` 请求；
 * - 整舰取景与关节驱动可观测；
 * - 程序化透明标识材质与按需演示/弹药模板均无外部 GLB 请求。
 */

const EVIDENCE_DIR = path.join(process.cwd(), 'artifacts/pure-code-marine-stack/type055-qa');

interface NetworkLedger {
  glbUrls: string[];
  sceneWebpUrls: string[];
}

function trackAssetRequests(page: Page): NetworkLedger {
  const ledger: NetworkLedger = { glbUrls: [], sceneWebpUrls: [] };
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.endsWith('.glb') && !ledger.glbUrls.includes(pathname)) {
      ledger.glbUrls.push(pathname);
    }
    if (pathname.startsWith('/assets/simulation-scene/') && pathname.endsWith('.webp') && !ledger.sceneWebpUrls.includes(pathname)) {
      ledger.sceneWebpUrls.push(pathname);
    }
  });
  return ledger;
}

async function waitForQaReady(page: Page, lod: 0 | 1 | 2 = 0) {
  await page.goto(`/simulations/type055-model-candidate?lod=${lod}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__type055Qa?.ready === true, undefined, { timeout: 60_000 });
}

test.describe.configure({ mode: 'serial' });

test('first screen loads pure-code Type 055 with zero GLB and scene webp requests', async ({ page }) => {
  const ledger = trackAssetRequests(page);
  await waitForQaReady(page, 0);

  const shipUrl = await page.evaluate(() => window.__type055Qa?.shipUrl ?? null);
  expect(shipUrl).toBe('pure-code://type055@v2.1.0?tier=high');
  expect(ledger.glbUrls).toEqual([]);
  expect(ledger.sceneWebpUrls).toEqual([]);
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('QA page frames the full ship and keeps procedural decals', async ({ page }) => {
  await waitForQaReady(page, 0);
  await page.waitForFunction(() => window.__type055Qa?.boxInView === true, undefined, { timeout: 20_000 });
  const visual = await page.evaluate(() => ({
    boxInView: window.__type055Qa?.boxInView === true,
    skinnedIntact: window.__type055Qa?.skinnedIntact === true,
    decals: window.__type055Qa?.decalMaterials() ?? [],
  }));
  expect(visual.boxInView).toBe(true);
  expect(visual.skinnedIntact).toBe(true);
  expect(visual.decals.length).toBeGreaterThanOrEqual(2);
  expect(visual.decals.some((decal) => decal.transparent)).toBe(true);
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, 'qa-lod0.png'), fullPage: true });
  writeEvidence('qa-visual.json', visual);
});

test('plays representative ship animations and activates pure-code demo & payloads with zero GLBs', async ({ page }) => {
  const ledger = trackAssetRequests(page);
  await waitForQaReady(page, 0);

  const cases: { clip: string; node: string }[] = [
    { clip: 'rudder_port', node: 'RUDDER_PORT' },
    { clip: 'prop_port_spin', node: 'PROP_PORT' },
    { clip: 'main_gun_yaw', node: 'MAIN_GUN_TURRET' },
    { clip: 'hangar_port_open', node: 'G05_HANGAR_PANEL_01' },
  ];
  const results: Record<string, unknown> = {};
  for (const { clip, node } of cases) {
    const moved = await page.evaluate(async ({ clipName, nodeName }) => {
      const api = window.__type055Qa!;
      const before = api.sampleNode(nodeName);
      if (!before) return { status: 'node-not-found', clip: clipName, node: nodeName };
      const played = api.playAnimation(clipName);
      if (played !== `playing:${clipName}`) return { status: played, clip: clipName, node: nodeName };
      await new Promise((resolve) => setTimeout(resolve, 450));
      const after = api.sampleNode(nodeName);
      const delta = after
        ? Math.abs(after.rotation[0] - before.rotation[0])
          + Math.abs(after.rotation[1] - before.rotation[1])
          + Math.abs(after.rotation[2] - before.rotation[2])
          + Math.abs(after.position[0] - before.position[0])
          + Math.abs(after.position[1] - before.position[1])
          + Math.abs(after.position[2] - before.position[2])
        : 0;
      return { status: delta > 1e-4 ? 'moved' : 'no-observable-transform', delta, clip: clipName, node: nodeName };
    }, { clipName: clip, nodeName: node });
    results[clip] = moved;
    expect(moved.status, `${clip} on ${node}`).toBe('moved');
  }

  await page.evaluate(() => window.__type055Qa!.demo.load());
  await page.waitForFunction(() => window.__type055Qa?.demo.loaded === true, undefined, { timeout: 15_000 });
  const demoResult = await page.evaluate(() => window.__type055Qa!.demo.play('demo_main_gun_fire'));
  expect(demoResult).toBe('playing:demo_main_gun_fire');

  await page.evaluate(() => window.__type055Qa!.payload.load());
  await page.waitForFunction(() => window.__type055Qa?.payload.loaded === true, undefined, { timeout: 15_000 });
  const lifecycle = await page.evaluate(() => {
    const api = window.__type055Qa!;
    const templates = api.payload.templates();
    const spawnResult = api.payload.spawn(templates[0] ?? '');
    const spawnedCount = api.payload.spawned().length;
    const destroyed = api.payload.destroyAll();
    const remainingCount = api.payload.spawned().length;
    return { templates, spawnResult, spawnedCount, destroyed, remainingCount };
  });
  expect(lifecycle.templates.length).toBeGreaterThan(0);
  expect(lifecycle.spawnResult).toMatch(/^spawned:/);
  expect(lifecycle.spawnedCount).toBe(1);
  expect(lifecycle.destroyed).toBe(1);
  expect(lifecycle.remainingCount).toBe(0);
  expect(ledger.glbUrls).toEqual([]);
  writeEvidence('qa-actions.json', { results, lifecycle });
});

test('destroyer default path renders pure-code Type 055 with zero GLBs', async ({ page }) => {
  test.setTimeout(120_000);
  const ledger = trackAssetRequests(page);
  await page.addInitScript(() => {
    window.__destroyerModelVisualProbe = true;
  });
  await page.goto('/simulations/destroyer', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('canvas', { timeout: 60_000 });
  await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached', timeout: 60_000 });
  await page.waitForFunction(() => window.__destroyerModelVisual?.boxInView === true, undefined, { timeout: 30_000 });

  const visual = await page.evaluate(() => window.__destroyerModelVisual);
  expect(visual?.url).toBe('pure-code://type055@v2.1.0');
  expect(visual?.boxInView).toBe(true);
  expect(visual?.skinnedIntact).toBe(true);
  expect(ledger.glbUrls).toEqual([]);
  expect(ledger.sceneWebpUrls).toEqual([]);
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, 'destroyer-default.png') });
  writeEvidence('destroyer-default.json', { ...visual, ledger });
});

function writeEvidence(file: string, payload: unknown) {
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  writeFileSync(path.join(EVIDENCE_DIR, file), `${JSON.stringify(payload, null, 2)}\n`);
}
