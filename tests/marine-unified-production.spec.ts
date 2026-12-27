import { expect, test } from '@playwright/test';
import { handleMarineTour, startMarineLesson } from './fixtures/marine-lesson';
import type {} from '../src/resources/simulations/scene/water/shared-ocean-surface';

test.beforeEach(async ({ page }) => handleMarineTour(page));

const routes = ['destroyer', 'lng', 'container', 'icebreaker', 'cruise', 'drilling', 'dredger'] as const;
for (const graphics of ['webgl', 'auto'] as const) for (const route of routes) {
  test(`${route}: shared FFT with ${graphics}`, async ({ page }, testInfo) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`/simulations/${route}${graphics === 'webgl' ? '?graphics=webgl' : ''}`);
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 5);
    const identity = await page.evaluate(() => window.__comparisonOcean!.identity());
    expect(identity.backend).toBe('fft');
    expect(identity.api).toBe(graphics === 'webgl' ? 'WebGLBackend' : 'WebGPUBackend');
    await startMarineLesson(page);
    await page.waitForFunction(time => window.__comparisonOcean!.identity().time > time + 1, identity.time);
    expect(await page.evaluate(() => window.__comparisonOcean!.identity().readbacks)).toBe(0);
    expect(await page.evaluate(() => window.__comparisonOcean!.history()?.steps)).toBeGreaterThan(30);
    for (const name of ['收起实验状态', '收起控制与探究']) {
      const button = page.getByRole('button', { name, exact: true });
      if (await button.count()) await button.click();
    }
    await page.getByRole('button', { name: '视图', exact: true }).click();
    await page.getByText('战术', { exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: testInfo.outputPath(`${route}-${graphics}.png`) });
    expect(errors).toEqual([]);
  });
}

for (const manual of [true, false]) {
  test(`intro hands the grid back to the course and honours manual selection: ${manual}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/simulations/destroyer?graphics=webgl');
    await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached' });
    const trigger = page.locator('[data-chrome-popover-trigger="annotations"]');
    const grid = page.locator('[data-grid-toggle="true"]');
    await trigger.click();
    await expect(grid).toHaveAttribute('aria-checked', 'false');
    if (manual) {
      await grid.click();
      await expect(grid).toHaveAttribute('aria-checked', 'true');
      await grid.click();
    }
    await trigger.click();
    await page.getByRole('button', { name: '视图', exact: true }).click();
    await page.getByText('战术', { exact: true }).click();
    await trigger.click();
    await expect(grid).toHaveAttribute('aria-checked', String(!manual));
  });
}

for (const failure of ['missing', 'adapter', 'device'] as const) {
  test(`automatic WebGL fallback: ${failure}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(failure => {
      Object.defineProperty(navigator, 'gpu', { configurable: true, value: failure === 'missing' ? undefined : {
        requestAdapter: async () => {
          if (failure === 'adapter') throw new Error('test adapter unavailable');
          return { info: {}, features: [], limits: { maxTextureDimension2D: 8192, maxColorAttachments: 8 },
            requestDevice: async () => { throw new Error('test device unavailable'); } };
        },
      } });
    }, failure);
    await page.goto('/simulations/destroyer');
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 5);
    expect(await page.evaluate(() => window.__comparisonOcean!.identity().api)).toBe('WebGLBackend');
    await expect(page.locator('[data-marine-fallback]')).toHaveAttribute('data-marine-fallback', 'true');
    expect(await page.evaluate(() => window.__comparisonOcean!.features().foam)).toBe(true);
  });
}

for (const graphics of ['webgl', 'webgpu'] as const) {
  test(`preset switches retain the live wave history and GPU attribution: ${graphics}`, async ({page}) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 120)); });
    await page.goto(`/simulations/destroyer?graphics=${graphics}&qa=marine-performance`);
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 5);
    await startMarineLesson(page);
    await page.waitForFunction(() => (window.__comparisonOcean?.history()?.steps ?? 0) > 30);
    const metrics = await page.evaluate(() => window.__marinePerformanceEvidence!.read().context);
    expect(metrics.drawingBufferWidth).toBeGreaterThan(200);
    expect(metrics.drawingBufferHeight).toBeGreaterThan(100);
    const initial = await page.evaluate(() => window.__comparisonOcean!.identity());
    for (const preset of ['dawn-haze', 'sunset-warm', 'overcast', 'storm-blue', 'open-sea']) {
      const old = await page.evaluate(() => window.__comparisonOcean!.history()!.steps);
      await page.locator('[data-chrome-popover-trigger="environment"]').click();
      await page.locator(`[data-environment-preset="${preset}"]`).click();
      await page.waitForFunction(old => (window.__comparisonOcean?.history()?.steps ?? 0) > old, old);
      const result = await page.evaluate(() => {
        const ocean = window.__comparisonOcean!;
        return { generation: ocean.identity().resourceGeneration, ibl: ocean.features().ibl };
      });
      expect(result).toEqual({ generation: initial.resourceGeneration, ibl: true });
    }
    expect(errors).toEqual([]);
  });

  test(`quality changes preserve surface history: ${graphics}`, async ({ page }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`/simulations/destroyer?graphics=${graphics}`);
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 5);
    await startMarineLesson(page);
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().time ?? 0) > 2);
    const before = await page.evaluate(() => window.__comparisonOcean!.identity());
    const histories = await page.evaluate(async () => Promise.all([
      window.__comparisonOcean!.readHistory(), window.__comparisonOcean!.readHistory(),
    ]));
    expect(histories).toHaveLength(2);
    for (const tier of ['low', 'medium', 'high']) {
      await page.getByRole('button', { name: '画质档位', exact: true }).click();
      await page.locator(`[data-quality-tier="${tier}"]`).click();
      await expect(page.locator('[data-scene-quality-tier]').first()).toHaveAttribute('data-scene-quality-tier', tier);
      await page.waitForFunction(({ time, generation }) => {
        const current = window.__comparisonOcean?.identity();
        return current && current.time > time && current.resourceGeneration === generation;
      }, { time: before.time, generation: before.resourceGeneration });
    }
    expect(await page.evaluate(() => window.__comparisonOcean!.identity().resourceGeneration)).toBe(before.resourceGeneration);
    expect(errors).toEqual([]);
  });
}
