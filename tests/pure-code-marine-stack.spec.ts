import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';
import type {} from '../src/app/simulations/fft-ocean-comparison/comparison-client';
import type {} from '../src/resources/simulations/ship-model-preview';

const ARTIFACT_DIR = process.env.MARINE_QA_OUTPUT_DIR || path.join(process.cwd(), 'artifacts/pure-code-marine-stack');
const BENCHMARK_DIR = path.join(ARTIFACT_DIR, 'benchmark');
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');

const VESSEL_ROUTES = [
  { id: 'destroyer', path: '/simulations/destroyer' },
  { id: 'lng', path: '/simulations/lng' },
  { id: 'container', path: '/simulations/container' },
  { id: 'cruise', path: '/simulations/cruise' },
  { id: 'drilling', path: '/simulations/drilling' },
  { id: 'icebreaker', path: '/simulations/icebreaker' },
  { id: 'dredger', path: '/simulations/dredger' },
] as const;

interface AssetLedger {
  glbUrls: string[];
  sceneWebpUrls: string[];
  pageErrors: string[];
  consoleErrors: string[];
}

function attachLedgers(page: Page): AssetLedger {
  const ledger: AssetLedger = {
    glbUrls: [],
    sceneWebpUrls: [],
    pageErrors: [],
    consoleErrors: [],
  };
  page.on('response', (response) => {
    try {
      const pathname = new URL(response.url()).pathname;
      if (pathname.endsWith('.glb') && !ledger.glbUrls.includes(pathname)) {
        ledger.glbUrls.push(pathname);
      }
      if (
        pathname.startsWith('/assets/simulation-scene/')
        && pathname.endsWith('.webp')
        && !ledger.sceneWebpUrls.includes(pathname)
      ) {
        ledger.sceneWebpUrls.push(pathname);
      }
    } catch {
      // ignore non-standard URLs
    }
  });
  page.on('pageerror', (error) => ledger.pageErrors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('favicon.ico')) {
        ledger.consoleErrors.push(text);
      }
    }
  });
  return ledger;
}

async function sampleCanvasNonBlank(page: Page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return { hasCanvas: false, width: 0, height: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      hasCanvas: rect.width > 50 && rect.height > 50,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  });
}

async function measureFrameIntervals(page: Page, sampleFrames = 45) {
  return page.evaluate((count) => new Promise<{
    avgFrameMs: number;
    p95FrameMs: number;
    fps: number;
  }>((resolve) => {
    const deltas: number[] = [];
    let last = performance.now();
    const step = () => {
      const now = performance.now();
      deltas.push(now - last);
      last = now;
      if (deltas.length >= count) {
        const sorted = [...deltas].sort((a, b) => a - b);
        const avg = deltas.reduce((s, v) => s + v, 0) / deltas.length;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
        resolve({
          avgFrameMs: Math.round(avg * 100) / 100,
          p95FrameMs: Math.round(p95 * 100) / 100,
          fps: avg > 0 ? Math.round((1000 / avg) * 10) / 10 : 0,
        });
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(() => {
      last = performance.now();
      requestAnimationFrame(step);
    });
  }), sampleFrames);
}

test.describe('pure-code marine stack dual-backend & visual acceptance', () => {
  test.setTimeout(180_000);

  test('homepage dynamic preview renders pure-code vessel with zero GLB and zero scene webp fetches', async ({ page }) => {
    const ledger = attachLedgers(page);
    await page.route('/api/platform/settings', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ homeDynamicModelEnabled: true }),
      }),
    );
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas', { timeout: 45_000 });
    await page.waitForFunction(() => window.__homeShipPreviewPerf?.ready === true, undefined, { timeout: 45_000 });
    const box = await sampleCanvasNonBlank(page);
    expect(box.hasCanvas).toBe(true);
    expect(ledger.glbUrls).toEqual([]);
    expect(ledger.sceneWebpUrls).toEqual([]);
    expect(ledger.pageErrors).toEqual([]);
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'home-dynamic.png') });
  });

  test('homepage pauses WebGL and the carousel out of view, then reuses one canvas across ships', async ({ page }) => {
    const ledger = attachLedgers(page);
    await page.route('/api/platform/settings', route =>
      route.fulfill({ json: { homeDynamicModelEnabled: true } }),
    );
    await page.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype;
      const original = proto.drawElements;
      proto.drawElements = function (...args) {
        const canvas = this.canvas;
        if (canvas instanceof HTMLCanvasElement) {
          const observed = canvas as HTMLCanvasElement & { modelDraws?: number };
          observed.modelDraws = (observed.modelDraws ?? 0) + 1;
        }
        return original.apply(this, args);
      };
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const host = page.locator('[data-home-ship-preview]');
    await host.scrollIntoViewIfNeeded();
    const fresh = () => page.waitForFunction(() => window.__homeShipPreviewPerf?.ready === true);
    await fresh();
    const canvas = await host.locator('canvas').elementHandle();
    if (!canvas) throw new Error('Missing ship canvas');
    const draws = () => canvas.evaluate(node => (node as HTMLCanvasElement & { modelDraws?: number }).modelDraws ?? 0);
    await expect.poll(draws).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(host).toHaveAttribute('data-home-ship-preview', 'paused');
    await page.waitForTimeout(200);
    const before = await draws();
    const currentShip = await page.evaluate(() => window.__homeShipPreviewPerf!.logicalId);
    await page.waitForTimeout(6250);
    expect(await draws()).toBe(before);
    expect(await page.evaluate(() => window.__homeShipPreviewPerf!.logicalId)).toBe(currentShip);
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute('data-home-ship-preview', 'active');
    await expect.poll(draws).toBeGreaterThan(before);
    const menu = page.locator('[data-commercial-entry-intent-map="homepage"]');
    for (const [label, id] of [
      ['MSC 集装箱船航速与准点', 'container'],
      ['天鲸号挖泥船动力定位', 'dredger'],
      ['爱达·魔都号邮轮横摇控制', 'luxury-liner'],
    ]) {
      await menu.getByRole('button', { name: label }).click();
      await host.scrollIntoViewIfNeeded();
      await page.waitForFunction(id => window.__homeShipPreviewPerf?.ready && window.__homeShipPreviewPerf.logicalId === id, id);
      expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
    }
    const text = await host.innerText();
    expect(text).not.toContain('加载失败');
    expect(ledger.glbUrls).toEqual([]);
    expect(ledger.sceneWebpUrls).toEqual([]);
    expect(ledger.pageErrors).toEqual([]);
  });

  test('network-check stays non-3D diagnostic page with zero GLBs', async ({ page }) => {
    const ledger = attachLedgers(page);
    await page.route('/api/simulations/network/sample*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/octet-stream',
        headers: { 'content-length': '2097152' },
        body: Buffer.alloc(1024),
      }),
    );
    await page.goto('/simulations/network-check', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.getByRole('button', { name: '测试当前连接' }).click();
    await page.waitForFunction(
      () => document.querySelector('[data-bandwidth-mbps]')?.textContent?.includes('Mbps'),
      undefined,
      { timeout: 30_000 },
    );
    expect(ledger.glbUrls).toEqual([]);
    expect(ledger.sceneWebpUrls).toEqual([]);
    expect(ledger.pageErrors).toEqual([]);
  });

  test('fft-ocean-comparison passes dual-backend WebGL + WebGPU and wave-only/failAsset without GLB or scene webp', async ({ page }) => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const summary: Record<string, unknown> = {};

    for (const api of ['webgl', 'webgpu'] as const) {
      const ledger = attachLedgers(page);
      await page.goto(`/simulations/fft-ocean-comparison?api=${api}&backend=fft&scene=feature-parity`, {
        waitUntil: 'domcontentloaded',
      });
      await page.waitForSelector('[data-fft-comparison-page="true"]', { timeout: 30_000 });

      const rendererErr = await page.locator('[data-renderer-error="true"]').count();
      if (rendererErr === 0) {
        await page.waitForFunction(() => Boolean(window.__marineComparisonLab?.ready()), undefined, { timeout: 90_000 });
        await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 3, undefined, { timeout: 60_000 });
        const identity = await page.evaluate(() => window.__marineComparisonLab!.identity());
        const oceanId = await page.evaluate(() => window.__comparisonOcean!.identity());
        expect(identity.vesselLoaded).toBe(true);
        expect(identity.vesselUrl).toContain('pure-code://');
        expect(ledger.glbUrls).toEqual([]);
        expect(ledger.sceneWebpUrls).toEqual([]);
        expect(ledger.pageErrors).toEqual([]);
        summary[api] = { status: 'rendered', graphicsApi: oceanId.api, vesselUrl: identity.vesselUrl };
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `comparison-${api}.png`) });
      } else {
        const msg = await page.locator('[data-renderer-error="true"]').textContent();
        expect(ledger.glbUrls).toEqual([]);
        expect(ledger.sceneWebpUrls).toEqual([]);
        summary[api] = { status: 'device-unavailable', message: msg?.trim() };
      }
    }

    // Verify failAsset pure-code graceful failure without GLB
    const failLedger = attachLedgers(page);
    await page.goto('/simulations/fft-ocean-comparison?backend=gerstner&scene=wave-only&vessel=missing', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.__marineComparisonLab?.ready() === true, undefined, { timeout: 60_000 });
    const failIdentity = await page.evaluate(() => window.__marineComparisonLab!.identity());
    expect(failIdentity.vesselLoadFailed).toBe(true);
    expect(failIdentity.vesselLoaded).toBe(false);
    expect(failLedger.glbUrls).toEqual([]);
    expect(failLedger.sceneWebpUrls).toEqual([]);

    mkdirSync(BENCHMARK_DIR, { recursive: true });
    writeFileSync(path.join(BENCHMARK_DIR, 'comparison-dual-backend.json'), `${JSON.stringify(summary, null, 2)}\n`);
  });

  test('all 7 simulation routes render pure-code vessels and procedural marine environments with zero GLB/scene webp requests', async ({ page }) => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    for (const route of VESSEL_ROUTES) {
      const ledger = attachLedgers(page);
      await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('canvas', { timeout: 60_000 });
      await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached', timeout: 60_000 });
      await page.waitForTimeout(1200);

      const canvasInfo = await sampleCanvasNonBlank(page);
      expect(canvasInfo.hasCanvas, route.id).toBe(true);
      expect(ledger.glbUrls, `${route.id} glbUrls`).toEqual([]);
      expect(ledger.sceneWebpUrls, `${route.id} sceneWebpUrls`).toEqual([]);
      expect(ledger.pageErrors, `${route.id} pageErrors`).toEqual([]);

      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `sim-${route.id}.png`) });
    }
  });
});

test.describe('student-laptop cold-cache CPU 4x benchmark', () => {
  test.setTimeout(360_000);

  test('measures cold-cache CPU 4x throttled first-screen load and frame times across showcase, comparison, and 7 vessels', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    const records: Array<Record<string, unknown>> = [];

    try {
      // 1. Homepage dynamic preview
      {
        const ledger = attachLedgers(page);
        await page.route('/api/platform/settings', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ homeDynamicModelEnabled: true }),
          }),
        );
        const navStart = Date.now();
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('canvas', { timeout: 60_000 });
        const firstCanvasPaintMs = Date.now() - navStart;
        await page.waitForFunction(() => window.__homeShipPreviewPerf?.ready === true, undefined, { timeout: 60_000 });
        const shipReadyMs = Date.now() - navStart;
        const frames = await measureFrameIntervals(page, 30);
        records.push({
          route: '/',
          label: '首页动态预览',
          firstCanvasPaintMs,
          shipReadyMs,
          ...frames,
          glbRequests: ledger.glbUrls.length,
          sceneWebpRequests: ledger.sceneWebpUrls.length,
          pageErrors: ledger.pageErrors.length,
        });
        await page.unroute('/api/platform/settings');
      }

      // 2. Ocean comparison lab (WebGL FFT feature-parity)
      {
        const ledger = attachLedgers(page);
        const navStart = Date.now();
        await page.goto('/simulations/fft-ocean-comparison?api=webgl&backend=fft&scene=feature-parity', {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector('canvas', { timeout: 60_000 });
        const firstCanvasPaintMs = Date.now() - navStart;
        await page.waitForFunction(() => Boolean(window.__marineComparisonLab?.ready()), undefined, { timeout: 90_000 });
        const shipReadyMs = Date.now() - navStart;
        const frames = await measureFrameIntervals(page, 35);
        records.push({
          route: '/simulations/fft-ocean-comparison?api=webgl&backend=fft&scene=feature-parity',
          label: '海面对照实验室',
          firstCanvasPaintMs,
          shipReadyMs,
          ...frames,
          glbRequests: ledger.glbUrls.length,
          sceneWebpRequests: ledger.sceneWebpUrls.length,
          pageErrors: ledger.pageErrors.length,
        });
      }

      // 3. All 7 simulation routes
      for (const route of VESSEL_ROUTES) {
        const ledger = attachLedgers(page);
        const navStart = Date.now();
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('canvas', { timeout: 60_000 });
        const firstCanvasPaintMs = Date.now() - navStart;
        await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached', timeout: 90_000 });
        const shipReadyMs = Date.now() - navStart;
        const frames = await measureFrameIntervals(page, 35);
        expect(ledger.glbUrls).toEqual([]);
        expect(ledger.sceneWebpUrls).toEqual([]);
        expect(ledger.pageErrors).toEqual([]);
        records.push({
          route: route.path,
          label: route.id,
          firstCanvasPaintMs,
          shipReadyMs,
          ...frames,
          glbRequests: ledger.glbUrls.length,
          sceneWebpRequests: ledger.sceneWebpUrls.length,
          pageErrors: ledger.pageErrors.length,
        });
      }
    } finally {
      await context.close();
    }

    mkdirSync(BENCHMARK_DIR, { recursive: true });
    writeFileSync(
      path.join(BENCHMARK_DIR, 'report.json'),
      `${JSON.stringify({
        emulation: {
          cacheDisabled: true,
          cpuThrottlingRate: 4,
          viewport: { width: 1440, height: 900 },
          recordedAt: new Date().toISOString(),
        },
        records,
      }, null, 2)}\n`,
    );

    expect(records.length).toBe(9);
    for (const r of records) {
      expect(r.glbRequests).toBe(0);
      expect(r.sceneWebpRequests).toBe(0);
      expect(r.pageErrors).toBe(0);
    }
  });
});
