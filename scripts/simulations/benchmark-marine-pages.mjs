#!/usr/bin/env node
/**
 * 同机冷加载、动态绘制和附加通道采样。使用临时匿名上下文。ACTIVE=1 时在第一步填写
 * 测试预测、选 1 倍速与战术视角，只运行，不提交。脚本不接受登录态或课堂票据。
 * rtk proxy env FIXED=high ACTIVE=1 DRAW_PROBE=1 node scripts/simulations/benchmark-marine-pages.mjs \
 *   http://127.0.0.1:3489 .logs/marine-live webgl container,destroyer 1
 *
 * gl.gpu 从首条绘图到本次同步绘图结束，丢弃 disjoint 与未完成的查询。WebGPU 只量
 * 从首次绘图提交到 queue 完成的墙钟耗时。二者不可混算。rAF 仅代表浏览器前台节奏。
 */
import { chromium } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
const [
  host,
  folder,
  opts = 'webgl',
  selection = 'destroyer,lng,container,cruise,drilling,icebreaker,dredger',
  throttle = '1',
] = process.argv.slice(2);
if (!host || !folder) throw Error('Run with a base URL and an output directory');
const origin = new URL(host);
if (!['http:', 'https:'].includes(origin.protocol) || host !== origin.origin)
  throw Error('Use a bare origin without user info, path, or query');
if (
  !['webgpu', 'webgl', 'auto'].includes(opts) ||
  !selection
    .split(',')
    .every((s) => /^(destroyer|lng|container|cruise|drilling|icebreaker|dredger|home|fft)$/.test(s))
)
  throw Error('Unsupported API or route');
if (process.env.ACTIVE === '1' && !process.env.FIXED) throw Error('Active tests require a fixed quality tier');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
  headless: true,
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : [],
});
async function sampleMarineCanvas({ count }) {
  const canvas = document.querySelector('canvas[data-marine-backend]');
  if (!canvas) return null;
  const webgpu = canvas.dataset.marineBackend === 'WebGPUBackend';
  const gl = webgpu ? null : canvas.getContext('webgl2');
  const ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2');
  const promises = [];
  let queue = null;
  const pending = [],
    results = [],
    restorers = [];
  let frame = null,
    disjoint = 0;
  function resolveCompleted() {
    if (!ext || !pending.length) return;
    const invalid = gl.getParameter(ext.GPU_DISJOINT_EXT);
    if (invalid) disjoint++;
    while (pending.length) {
      const [query, sample] = pending[0];
      if (!invalid && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
      if (!invalid) sample.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) * 1e-6;
      gl.deleteQuery(query);
      pending.shift();
    }
  }
  function beginBatch() {
    if (frame) return;
    resolveCompleted();
    const query = ext && !gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY) ? gl.createQuery() : null;
    if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
    const t = performance.now();
    frame = { calls: 0, tris: 0, submit: 0, gpu: null, t };
    queueMicrotask(() => {
      if (query) gl.endQuery(ext.TIME_ELAPSED_EXT);
      const sample = frame;
      sample.submit = performance.now() - t;
      if (webgpu && queue)
        promises.push(
          queue.onSubmittedWorkDone().then(() => {
            sample.completed = performance.now() - t;
          }),
        );
      if (query) pending.push([query, sample]);
      if (sample.calls) results.push(sample);
      frame = null;
    });
  }
  const width = canvas.width,
    height = canvas.height;
  if (webgpu) {
    const commands = GPURenderPassEncoder.prototype;
    const queues = GPUQueue.prototype;
    const submit = queues.submit;
    queues.submit = function (...args) {
      queue = this;
      return Reflect.apply(submit, this, args);
    };
    restorers.push(() => {
      queues.submit = submit;
    });
    for (const method of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect']) {
      const original = commands[method];
      commands[method] = function (...args) {
        beginBatch();
        frame.calls++;
        return Reflect.apply(original, this, args);
      };
      restorers.push(() => {
        commands[method] = original;
      });
    }
  } else
    for (const [method, num, instances] of [
      ['drawElements', 1],
      ['drawArrays', 2],
      ['drawElementsInstanced', 1, 4],
      ['drawArraysInstanced', 2, 3],
    ]) {
      const real = gl[method];
      gl[method] = function (...args) {
        beginBatch();
        frame.calls++;
        if (args[0] === gl.TRIANGLES) frame.tris += (args[num] / 3) * (instances ? args[instances] : 1);
        return Reflect.apply(real, this, args);
      };
      restorers.push(() => {
        gl[method] = real;
      });
    }
  try {
    for (let i = 0; i < count; ++i) await new Promise(requestAnimationFrame);
  } finally {
    for (const restore of restorers) restore();
    for (let i = 0; pending.length && i < 30; i++) {
      await new Promise(requestAnimationFrame);
      resolveCompleted();
    }
    for (const [query] of pending) gl.deleteQuery(query);
    await Promise.all(promises);
  }
  const values = results.slice(4);
  for (let i = 1; i < values.length; i++) values[i].interval = values[i].t - values[i - 1].t;
  function distribution(key) {
    const sorted = values
      .map((x) => x[key])
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    if (!sorted.length) return null;
    const pct = (n) => sorted[Math.floor(n * sorted.length)];
    return {
      n: sorted.length,
      mean: sorted.reduce((a, b) => a + b, 0) / sorted.length,
      median: pct(0.5),
      p95: pct(0.95),
      min: sorted[0],
      max: sorted.at(-1),
    };
  }
  return {
    width,
    height,
    disjoint,
    asyncBatches: results.length,
    unresolved: pending.length,
    renderInterval: distribution('interval'),
    completed: distribution('completed'),
    submitted: distribution('submit'),
    gpu: distribution('gpu'),
    calls: distribution('calls'),
    triangles: webgpu ? null : distribution('tris'),
  };
}
const report = {
  host,
  api: opts,
  throttle: Number(throttle),
  version: browser.version(),
  viewport: [1280, 720],
  runs: [],
};
const verifyRelease = async () => {
  if (!process.env.EXPECTED_VERSION) return;
  const context = await browser.newContext();
  try {
    const response = await context.request.get(host + '/api/readyz', { timeout: 20000, maxRedirects: 0 });
    if (!response.ok()) throw Error('Readiness check failed');
    const result = await response.json();
    if (result.version !== process.env.EXPECTED_VERSION || !result.app || !result.runtime?.ready)
      throw Error('Release changed or is not ready');
    if (report.runtime && report.runtime !== result.runtime.identity?.releaseId)
      throw Error('Course runtime changed during benchmark');
    report.release = result.version;
    report.runtime = result.runtime.identity?.releaseId;
  } finally {
    await context.close();
  }
};
try {
  await verifyRelease();
  for (const id of selection.split(',')) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    const skipTour = page.locator('button[aria-label="跳过引导"]').first();
    await page.addLocatorHandler(skipTour, async () => {
      await skipTour.click({ timeout: 4000 });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (Number(throttle) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) });
    const issues = [],
      errors = [],
      rejected = [];
    let glb = 0,
      webp = 0,
      bytes = 0,
      requests = 0;
    cdp.on('Network.loadingFinished', (e) => {
      bytes += Math.max(0, e.encodedDataLength);
      requests++;
    });
    page.on('request', (r) => {
      const p = new URL(r.url()).pathname;
      if (/\.glb$/i.test(p)) glb++;
      if (/\/assets\/simulation-scene\/.*\.webp$/i.test(p)) webp++;
    });
    page.on('pageerror', (e) => issues.push(e.message.split('\n')[0].slice(0, 128)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().split('\n')[0].slice(0, 128));
    });
    page.on('response', (r) => {
      if (r.status() >= 400) rejected.push([r.status(), new URL(r.url()).pathname.slice(0, 100)]);
    });
    await page.addInitScript(() => {
      globalThis.qaShip = { marks: {}, long: [] };
      const scan = () => {
        const c = document.querySelector('canvas[data-marine-backend]'),
          f = document.querySelector('[data-ship-visual="full"]');
        if (c && !window.qaShip.marks.canvas) window.qaShip.marks.canvas = performance.now();
        if (f && !window.qaShip.marks.full) {
          window.qaShip.marks.full = performance.now();
          requestAnimationFrame(() =>
            requestAnimationFrame(() => (window.qaShip.marks.present = performance.now())),
          );
        }
      };
      const mo = new MutationObserver(scan);
      mo.observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-ship-visual', 'data-marine-backend'],
      });
      if (PerformanceObserver.supportedEntryTypes?.includes('longtask'))
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.qaShip.long.push([e.startTime, e.duration]);
        }).observe({ type: 'longtask', buffered: true });
    });
    const label = id + '-' + (1 + report.runs.filter((r) => r.id === id).length);
    const record = { id, label };
    try {
      const url =
        id === 'home'
          ? '/'
          : id === 'fft'
            ? '/simulations/fft-ocean-comparison?api=' + opts + '&backend=fft&scene=feature-parity'
            : '/simulations/' +
              id +
              '?graphics=' +
              opts +
              (process.env.QA_STAGE === '1' ? '&qa=marine-performance' : '');
      if (id === 'home')
        await page.route('**/api/platform/settings', (route) =>
          route.fulfill({ json: { homeDynamicModelEnabled: true } }),
        );
      const response = await page.goto(host + url, { waitUntil: 'domcontentloaded', timeout: 65000 });
      record.http = response.status();
      record.path = new URL(page.url()).pathname;
      const normal = id !== 'home' && id !== 'fft';
      await page.waitForFunction(
        (id) =>
          id === 'home'
            ? window.__homeShipPreviewPerf?.ready === true
            : id === 'fft'
              ? window.__marineComparisonLab?.ready()
              : Boolean(window.qaShip.marks.present),
        id,
        { timeout: process.env.QA_TIMEOUT ? Number(process.env.QA_TIMEOUT) : 55000 },
      );
      record.delivery = { bytes, requests };
      if (id === 'home') record.preview = await page.evaluate(() => window.__homeShipPreviewPerf);
      if (normal && process.env.FIXED) {
        if (process.env.ACTIVE === '1') {
          const dismiss = page.getByRole('button', { name: '关闭提示', exact: true }).first();
          if (await dismiss.isVisible()) await dismiss.click({ timeout: 4000 });
          const restore = page.locator('[data-simulation-panel-restore-handle="right"]').first();
          if (await restore.isVisible()) await restore.click({ timeout: 4000 });
          const rate = page.locator('[data-chrome-popover-trigger="rate"]').first();
          await rate.click({ timeout: 6000 });
          const stepDown = page.getByRole('button', { name: '减速', exact: true });
          for (let i = 0; i < 4; ++i) {
            const value = Number.parseFloat((await rate.innerText()).replace(/[^0-9.]/g, ''));
            if (!Number.isFinite(value) || value <= 1) break;
            await stepDown.click({ timeout: 4500 });
          }
          await rate.click({ timeout: 6000 });
          record.rate = (await rate.innerText()).replace(/\s+/g, '');
          if (Number.parseFloat(record.rate.replace(/[^0-9.]/g, '')) !== 1) throw Error('Unexpected time scale');
          const forecast = page.locator('[data-step-prediction]').first();
          if (await forecast.isVisible()) {
            const choice = forecast.locator('button[aria-pressed]').first();
            if (await choice.isVisible()) await choice.click({ timeout: 5000 });
            const number = forecast.locator('input[inputmode="decimal"]').first();
            if (await number.isVisible()) await number.fill('1');
            const rationale = forecast.locator('textarea,input[aria-label="预估物理依据"]').first();
            if (await rationale.isVisible())
              await rationale.fill('测试用预测，按初始条件比较同一时间段船速和姿态的变化。');
          }
          const start = page.locator('[data-sound-start]').first();
          await start.click({ timeout: 6500 });
          await page.waitForFunction(
            () =>
              document.querySelector('[data-marine-frameloop]')?.getAttribute('data-marine-frameloop') ===
              'always',
            null,
            { timeout: 7000 },
          );
        }
        for (const label of ['关闭提示', '收起实验状态', '收起控制与探究']) {
          const b = page.getByRole('button', { name: label, exact: true }).first();
          if (await b.isVisible()) await b.click({ timeout: 4000 });
        }
        const click = (sel) => page.locator(sel).first().click({ timeout: 6000 });
        await click('[data-chrome-popover-trigger="quality"]');
        await click('[data-quality-tier="' + process.env.FIXED + '"]');
        if (process.env.WEATHER) {
          await click('[data-chrome-popover-trigger="environment"]');
          await click('[data-environment-preset="' + process.env.WEATHER + '"]');
        }
        if (process.env.ACTIVE === '1') {
          await page.getByRole('button', { name: '视图', exact: true }).click({ timeout: 6000 });
          await page.getByText('战术', { exact: true }).first().click({ timeout: 6000 });
          record.camera = 'tactical';
        }
        // 切到战术视角会结束开场。此后关网格，确保旧版与新版使用同一组教学叠层。
        await click('[data-chrome-popover-trigger="annotations"]');
        const grid = page.locator('[data-grid-toggle]').first();
        if ((await grid.getAttribute('aria-checked')) === 'true') await grid.click();
        if ((await grid.getAttribute('aria-checked')) !== 'false') throw Error('Grid is still visible');
        await click('[data-chrome-popover-trigger="annotations"]');
        record.fixed = process.env.FIXED;
        record.weather = process.env.WEATHER || 'default';
      }
      await page.waitForTimeout(1300);
      if (process.env.ACTIVE === '1')
        record.start = await page.evaluate(() => ({
          water: window.__comparisonOcean.identity(),
          history: window.__comparisonOcean.history(),
        }));
      record.view = await page.evaluate(
        async ({ normal, count }) => {
          const canvas =
            document.querySelector('canvas[data-marine-backend]') ??
            (!normal ? document.querySelector('canvas') : null);
          const env = window.__marinePerformanceEvidence,
            button = document.querySelector('[data-scene-quality-tier]');
          const frameDeltas = [];
          const getTier = () => button?.getAttribute('data-scene-quality-tier');
          const tier = getTier();
          let last = 0;
          for (let i = 0; i <= count; i++) {
            const t = await new Promise(requestAnimationFrame);
            if (last) frameDeltas.push(t - last);
            last = t;
          }
          const a = frameDeltas.sort((a, b) => a - b);
          const mean = a.reduce((x, y) => x + y, 0) / a.length;
          return {
            marks: window.qaShip.marks,
            width: canvas?.width,
            height: canvas?.height,
            api: canvas?.dataset.marineBackend,
            tier,
            tierEnd: getTier(),
            consumer: document.querySelector('[data-sim-ui]')?.getAttribute('data-vessel'),
            evidence: !!env,
            model: window.__marineConsumerObservation?.model?.()?.url?.slice(0, 100),
            longCount: window.qaShip.long.length,
            worstLongTask: Math.max(0, ...window.qaShip.long.map((x) => x[1])),
            sampleCount: count,
            mean,
            p50: a[Math.floor(count * 0.5)],
            p95: a[Math.floor(count * 0.95)],
            max: a.at(-1),
            calls: window.__marineLayoutStats?.rendererDrawCalls,
            resolution: window.devicePixelRatio,
            visible: document.visibilityState,
          };
        },
        { normal, count: Number(process.env.FRAMES || 90) },
      );
      if (normal) {
        if (record.view.visible !== 'visible') throw Error('Page was hidden');
        if (!record.view.model?.startsWith('pure-code://')) throw Error('No vessel mounted in the live scene');
        if (opts !== 'auto' && record.view.api !== (opts === 'webgpu' ? 'WebGPUBackend' : 'WebGLBackend'))
          throw Error('Wrong graphics backend');
        if (record.fixed && (record.view.tier !== record.fixed || record.view.tierEnd !== record.fixed))
          throw Error('Quality tier changed');
        if (process.env.DRAW_PROBE === '1') {
          record.draw = await page.evaluate(sampleMarineCanvas, {
            count: Number(process.env.DRAW_FRAMES || 150),
          });
          if (!record.draw?.calls?.n) throw Error('No measured draw batch');
        }
      }
      if (process.env.ACTIVE === '1') {
        record.finish = await page.evaluate(() => ({
          water: window.__comparisonOcean.identity(),
          history: window.__comparisonOcean.history(),
          mode: document.querySelector('[data-marine-frameloop]')?.getAttribute('data-marine-frameloop'),
        }));
        if (record.finish.mode !== 'always' || record.finish.history.steps <= record.start.history.steps)
          throw Error('Scene did not advance during the capture');
      }
      const canvas = page.locator('canvas[data-marine-backend]');
      if ((await canvas.count()) === 1)
        await canvas.screenshot({ path: path.join(folder, label + '.png'), timeout: 9000 });
      else await page.screenshot({ path: path.join(folder, label + '.png') });
      if (process.env.QA_STAGE === '1' && record.view.evidence && process.env.ACTIVE !== '1') {
        record.stage = await page.evaluate(
          async ({ legacy }) => {
            const probe = window.__marinePerformanceEvidence;
            probe.start();
            try {
              await new Promise((resolve) => setTimeout(resolve, 2400));
              const r = legacy ? null : probe.read();
              return {
                context: r?.context,
                stage: probe.stageTimer(),
                stats: {
                  frames: probe.sampleCount(),
                  gpuSamples: r?.gpuTimerResolvedCount,
                  gpuTimerAvgMs: r?.gpuTimerAvgMs,
                  frame: r?.frame,
                  disjoint: r?.gpuTimerDisjointDrops,
                },
              };
            } finally {
              probe.stop();
            }
          },
          { legacy: process.env.LEGACY_GPU === '1' && record.view.api === 'WebGPUBackend' },
        );
      }
    } catch (e) {
      record.failure = e.message.split('\n')[0].slice(0, 115);
      record.info = await page
        .evaluate(() => ({
          route: location.pathname,
          canvases: [...document.querySelectorAll('canvas')].map((c) => [
            c.width,
            c.height,
            c.dataset.marineBackend,
          ]),
          ready: window.qaShip.marks,
          ui: !!document.querySelector('[data-sim-ui]'),
        }))
        .catch(() => null);
      if (record.info?.ui)
        await page.screenshot({ path: path.join(folder, label + '-issue.png') }).catch(() => {});
    } finally {
      Object.assign(record, {
        glb,
        webp,
        issues: issues.length,
        consoleErrors: errors.length,
        failed: rejected.length,
      });
      if (issues.length || errors.length || rejected.length)
        console.log(
          'quality',
          id,
          issues.length,
          errors.length,
          rejected.map((e) => e[0]),
        );
      await context.close();
      report.runs.push(record);
      fs.writeFileSync(path.join(folder, 'metrics.json'), JSON.stringify(report, null, 2));
      console.log(
        id,
        record.http,
        record.view?.api,
        record.view?.tier,
        record.view?.width,
        record.view?.height,
        'full',
        Math.round(record.view?.marks.full),
        'p95',
        record.view?.p95?.toFixed(2),
        'glb',
        glb,
        'stage',
        record.view?.evidence,
        JSON.stringify(record.info ?? null),
        record.failure || '',
      );
    }
  }
  await verifyRelease();
} finally {
  await browser.close();
}
if (
  report.runs.some(
    (r) => r.failure || r.glb || r.webp || r.issues || r.consoleErrors || r.failed || r.http !== 200,
  )
)
  process.exitCode = 1;
