import { expect, test } from '@playwright/test';
import { handleMarineTour, setMarineTier, startDrillingThrust, startMarineLesson } from './fixtures/marine-lesson';
import type {} from '../src/resources/simulations/scene/water/shared-ocean-surface';
import type {} from '../src/resources/simulations/scene/quality/quality-state';

const fleet = [
  ['destroyer', 'type055', 2], ['lng', 'lng-changheng', 2], ['container', 'msc-tessa', 1],
  ['icebreaker', 'xue-long-2', 2], ['cruise', 'adora-magic-city', 2],
  ['drilling', 'hysy981-blender', 8], ['dredger', 'tianjing', 2],
] as const;

// 生产课页不再挂载 GLB 代理。首次完整装配就是调档、教学动作和桨流锚点的唯一来源。
for (const api of ['webgl', 'webgpu']) for (const [vessel, ship, propulsors] of fleet) {
  test(`${vessel}/${api}: first mounted ship keeps propulsion anchors across quality changes`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [], requested: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (/\.glb$/i.test(new URL(request.url()).pathname)) requested.push(request.url());
    });
    await handleMarineTour(page);
    await page.goto(`/simulations/${vessel}?graphics=${api}${vessel === 'drilling' ? '&step=3' : ''}`);
    await page.waitForSelector('[data-ship-visual="full"]', { state: 'attached' });
    await page.waitForFunction(() => (window.__comparisonOcean?.identity().frames ?? 0) > 3);
    const model = () => page.evaluate(() => window.__marineConsumerObservation!.model());
    const mounted = await model();
    expect(mounted?.url).toBe(`pure-code://${ship}@v2.4.2`);
    expect(mounted?.scale).toBeGreaterThan(0);
    if (vessel === 'drilling') await startDrillingThrust(page, 34);
    else await startMarineLesson(page);
    const emitters = async () => (await page.evaluate(() => window.__comparisonOcean!.readHistory())).emitters;
    let ids: string[] | undefined;
    for (const tier of ['low', 'high'] as const) {
      const previous = await page.evaluate(() => window.__comparisonOcean!.history()!.steps);
      await setMarineTier(page, tier);
      await page.waitForFunction((n) => window.__comparisonOcean!.history()!.steps > n + 4, previous);
      await expect(page.locator('[data-loading-progress]')).toHaveCount(0);
      const sources = await emitters();
      expect(sources).toHaveLength(propulsors);
      expect(sources.every(({ x, z, diameterMeters }) => Number.isFinite(x) && Number.isFinite(z) && diameterMeters! > 0)).toBe(true);
      const current = sources.map((source) => String(source.id)).sort();
      expect(new Set(current).size).toBe(propulsors);
      if (ids) expect(current).toEqual(ids);
      ids = current;
      expect(await model()).toEqual(mounted);
    }
    expect(requested).toEqual([]);
    expect(errors).toEqual([]);
  });
}
