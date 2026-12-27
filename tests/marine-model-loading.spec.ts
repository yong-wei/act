import { expect, test } from '@playwright/test';
import { handleMarineTour, setMarineTier } from './fixtures/marine-lesson';
import type {} from '../src/resources/simulations/scene/quality/quality-state';
import type {} from '../src/resources/simulations/scene/water/shared-ocean-surface';
import type {} from '../src/resources/simulations/simulations/destroyer-simulation';

type DeviceGate = { requests: number; resume: () => void };

test('resizing while waiting for WebGPU keeps one device and the mounted vessel', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const scope = window as typeof window & {
      GPUAdapter: { prototype: { requestDevice(...args: unknown[]): Promise<unknown> } };
      marineDeviceGate: DeviceGate;
    };
    let resume!: () => void;
    const hold = new Promise<void>((resolve) => { resume = resolve; });
    const gate: DeviceGate = { requests: 0, resume };
    scope.marineDeviceGate = gate;
    const prototype = scope.GPUAdapter.prototype;
    const request = prototype.requestDevice;
    prototype.requestDevice = async function (...args: unknown[]) {
      const ordinal = ++gate.requests;
      const device = await Reflect.apply(request, this, args);
      if (ordinal === 1) await hold;
      return device;
    };
  });
  await page.goto('/simulations/container?graphics=webgpu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() =>
    (window as typeof window & { marineDeviceGate: DeviceGate }).marineDeviceGate?.requests > 0
      && document.querySelector('[data-marine-graphics] canvas'),
  );
  for (const width of [1396, 1250, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await page.evaluate(() => new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }));
  }
  await page.evaluate(() => (window as typeof window & { marineDeviceGate: DeviceGate }).marineDeviceGate.resume());
  await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached' });
  await expect(page.locator('canvas[data-marine-backend="WebGPUBackend"]')).toHaveCount(1);
  await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 4);
  expect(await page.evaluate(() => (window as typeof window & { marineDeviceGate: DeviceGate }).marineDeviceGate.requests)).toBe(1);
  expect(await page.evaluate(() => window.__marineConsumerObservation?.model()?.url)).toBe('pure-code://msc-tessa@v2.4.1');
  expect(errors).toEqual([]);
});

for (const api of ['webgl', 'webgpu'] as const) {
  test(`${api}: changing detail never replaces the mounted ship, including offline`, async ({ page, context }) => {
    test.setTimeout(90_000);
    const errors: string[] = [], requested: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (/\.glb$/i.test(new URL(request.url()).pathname)) requested.push(request.url());
    });
    await handleMarineTour(page);
    await page.goto(`/simulations/destroyer?graphics=${api}`);
    await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached' });
    await setMarineTier(page, 'low');
    const readModel = () => page.evaluate(() => window.__marineConsumerObservation!.model());
    const initial = await readModel();
    expect(initial?.url).toBe('pure-code://type055@v2.4.1');
    const visual = page.locator('[data-ship-visual="full"]');
    const changes = await visual.evaluateHandle((root) => {
      const states: string[] = [];
      new MutationObserver((records) => {
        for (const record of records) states.push(record.oldValue ?? 'missing');
      }).observe(root, { attributes: true, attributeFilter: ['data-ship-visual'], attributeOldValue: true });
      return { states, root };
    });
    await context.setOffline(true);
    try {
      for (const tier of ['high', 'medium', 'low'] as const) {
        await setMarineTier(page, tier);
        await expect(page.locator('[data-loading-progress]')).toHaveCount(0);
        expect(await readModel()).toEqual(initial);
        await expect.poll(() => page.evaluate(() => Boolean(window.__destroyerModelVisual?.propPortQuat))).toBe(true);
      }
    } finally {
      await context.setOffline(false);
    }
    expect(await changes.evaluate(({ states, root }) => root.isConnected && states.every((s) => s === 'full'))).toBe(true);
    await changes.dispose();
    expect(requested).toEqual([]);
    expect(errors).toEqual([]);
  });
}
