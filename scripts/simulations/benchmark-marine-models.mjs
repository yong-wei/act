#!/usr/bin/env node
/**
 * 在本机浏览器里隔离船模。只量代码已就绪以后的装配、绘制与释放，网络走单独的实页测试。
 * rtk proxy node scripts/simulations/benchmark-marine-models.mjs --api webgpu --out .logs/ships
 * --source 只使用可信的本地 ACT 工作树。旧版使用当时组件里的设置，不能拿新策略回测旧船。
 */
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const option = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i === -1 ? d : process.argv[i + 1];
};
const root = path.resolve(option('source', '.'));
const api = option('api', 'webgl');
const tier = option('tier', 'high');
const out = path.resolve(option('out', '.logs/marine-benchmark'));
const filter = option(
  'ids',
  'destroyer,luxury-liner,icebreaker,lng-carrier,container,dredger,drilling-rig',
).split(',');
if (!['webgpu', 'webgl'].includes(api) || !['high', 'medium', 'low'].includes(tier))
  throw Error('Unsupported backend or tier');
if (
  filter.some(
    (id) =>
      ![
        'destroyer',
        'luxury-liner',
        'icebreaker',
        'lng-carrier',
        'container',
        'dredger',
        'drilling-rig',
      ].includes(id),
  )
)
  throw Error('Unsupported vessel');
fs.mkdirSync(out, { recursive: true });
const sim = path.join(root, 'src/resources/simulations');
const oldScene = fs.readFileSync(path.join(sim, 'components/pure-code-ship-scene.tsx'), 'utf8');
const legacy = oldScene.includes('const isBatchedStatic =');
const legacyPolicy = legacy
  ? oldScene.slice(
      oldScene.indexOf('loaded.root.traverse('),
      oldScene.indexOf('loaded.rig.setQualityTier(tierRef.current);'),
    )
  : '';
if (legacy && !legacyPolicy.includes('mesh.frustumCulled = false;'))
  throw Error('Cannot locate reference render settings');
const content = `
import * as THREE from 'three';
import {createMarineRenderer, marineRendererIdentity} from './scene/marine-renderer';
import {loadPureCodeShip, PURE_CODE_SHIPS_VERSION, setTeachingInternalsVisible} from './pure-code-ships/loader';
${legacy ? "import {isTeachingInternalNode, classifyShipMeshRenderPolicy} from './pure-code-ships/ship-mesh-policy'" : "import {prepareShipForRendering, updateProjectedShipDetail} from './pure-code-ships/ship-render-policy'"}
async function init(id,tier) {
  const loaded=await loadPureCodeShip(id,{qualityTier:tier,geometryTier:tier,includeTeachingInternals:true});
  ${legacy ? legacyPolicy : 'prepareShipForRendering(loaded);'}
  loaded.rig.setQualityTier(tier);
  setTeachingInternalsVisible(loaded,false);
  return loaded;
}
const setDetail=${legacy ? '()=>undefined' : 'updateProjectedShipDetail'};
window.bench={THREE,init,setDetail,createMarineRenderer,marineRendererIdentity,version:PURE_CODE_SHIPS_VERSION};
`;
const bundle = await build({
  stdin: { contents: content, loader: 'ts', resolveDir: sim },
  nodePaths: [path.resolve('node_modules')],
  platform: 'browser',
  write: false,
  bundle: true,
  format: 'iife',
  target: 'es2022',
  logLevel: 'error',
  minify: true,
});
const code = bundle.outputFiles[0].text;
const report = {
  sourceHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourceChanged: !!execFileSync('git', ['status', '--porcelain', '--', 'src/resources/simulations'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  bundleSha256: createHash('sha256').update(code).digest('hex'),
  api,
  tier,
  legacy,
  viewport: [1280, 720],
  pixelRatio: 1,
  inputs:
    'isolated mounted fleet assembly, hidden teaching internals, fixed lights, no sea, default cargo, motion paused',
  buildMethod: 'module code already in memory, factory + ACT preparation (ms), warm median excludes first',
  samples: [],
  errors: [],
};
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : [],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => report.errors.push(e.message.slice(0, 220)));
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text().slice(0, 220));
  });
  await page.route('https://localhost/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas></canvas></body>' }),
  );
  await page.goto('https://localhost/marine-test');
  await page.addScriptTag({ content: code });
  report.device = await page.evaluate(async (api) => {
    const b = window.bench,
      T = b.THREE;
    const r = await b.createMarineRenderer(document.querySelector('canvas'), api);
    r.setSize(1280, 720);
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    const gl = api === 'webgl' ? r.getContext() : null;
    const ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2');
    const pixel = new Uint8Array(4);
    const complete = async () => {
      if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      else await r.backend.device.queue.onSubmittedWorkDone();
    };
    const sc = new T.Scene();
    sc.background = new T.Color(0xa5bfcf);
    const sun = new T.DirectionalLight(0xffeece, 2.8);
    sun.position.set(90, 160, 60);
    sc.add(sun, new T.HemisphereLight(0xe6f3ff, 0x6a7c8f, 1.33));
    const cam = new T.PerspectiveCamera(39, 1280 / 720, 0.5, 4200);
    Object.assign(b, { r, gl, ext, sc, cam, complete });
    return {
      ...b.marineRendererIdentity(r),
      browser: navigator.userAgent,
      revision: T.REVISION,
      pack: b.version,
      completedMethod: gl
        ? 'one synchronous pixel read per 10 draws'
        : 'queue.onSubmittedWorkDone per 10 draws',
      timer: ext ? 'EXT_disjoint_timer_query_webgl2' : null,
    };
  }, api);
  if (/swiftshader|llvmpipe/i.test(report.device.hardware ?? ''))
    throw Error('Software renderer is not eligible for timings');
  for (const id of filter) {
    const v = await page.evaluate(
      async ({ id, tier }) => {
        const { init, r, cam, sc, complete, ext, gl, setDetail } = window.bench;
        const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
        const durations = [];
        let ship;
        for (let run = 0; run < 4; run++) {
          const t = performance.now();
          ship = await init(id, tier);
          durations.push(performance.now() - t);
          if (run < 3) ship.dispose();
        }
        const L = ship.metadata.loaM;
        const h = {
          destroyer: 11,
          'luxury-liner': 26,
          icebreaker: 15,
          'lng-carrier': 12,
          container: 24,
          dredger: 9,
          'drilling-rig': 42,
        }[id];
        sc.add(ship.root);
        const sample = { id, first: durations[0], warm: median(durations.slice(1)), durations, views: [] };
        try {
          let detail;
          for (const camera of ['overview', 'stern', 'far']) {
            const d =
              camera === 'overview'
                ? id === 'drilling-rig'
                  ? L * 2.35
                  : L * 1.04
                : camera === 'stern'
                  ? L * 0.25
                  : L * 2.9;
            const anchor = camera === 'stern' ? -L * 0.33 : 0;
            const y = camera === 'stern' ? h * 0.64 : h;
            cam.position.set(d, y + d * 0.23, anchor + (camera === 'stern' ? -d * 0.13 : d * 0.48));
            cam.lookAt(0, y, anchor);
            cam.updateMatrixWorld();
            ship.root.updateMatrixWorld(true);
            detail = setDetail(ship, cam, 720, tier, detail, false);
            const draw = () => {
              r.info.reset();
              r.render(sc, cam);
            };
            for (let k = 0; k < 6; k++) draw();
            await complete();
            await new Promise(requestAnimationFrame);
            const rounds = [],
              queries = [];
            const frames = 10;
            for (let round = 0; round < 7; round++) {
              const q = ext ? gl.createQuery() : null;
              if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
              const start = performance.now();
              for (let n = 0; n < frames; n++) draw();
              const cpu = (performance.now() - start) / frames;
              if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
              await complete();
              const done = (performance.now() - start) / frames;
              rounds.push({ cpu, done, gpu: null });
              if (q) queries.push(q);
              await new Promise(requestAnimationFrame);
            }
            for (let i = 0; i < queries.length; i++) {
              const q = queries[i];
              if (
                gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) &&
                !gl.getParameter(ext.GPU_DISJOINT_EXT)
              ) {
                const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
                if (ns > 0) rounds[i].gpu = ns / 1e6 / frames;
              }
              gl.deleteQuery(q);
            }
            draw();
            const { drawCalls, triangles } = r.info.render;
            if (!drawCalls || !triangles) throw Error('Empty draw: ' + id);
            const img = r.domElement.toDataURL('image/png').split(',')[1];
            const gpu = rounds.map((v) => v.gpu).filter((v) => v != null);
            sample.views.push({
              camera,
              detail: detail ?? tier,
              position: cam.position.toArray(),
              target: [0, y, anchor],
              drawCalls,
              triangles,
              cpu: median(rounds.map((v) => v.cpu)),
              done: median(rounds.map((v) => v.done)),
              gpu: gpu.length ? median(gpu) : null,
              frames,
              rounds,
              img,
            });
          }
        } finally {
          sc.remove(ship.root);
          ship.dispose();
          r.render(sc, cam);
          await complete();
          sample.afterRelease = { geometries: r.info.memory.geometries, textures: r.info.memory.textures };
        }
        return sample;
      },
      { id, tier },
    );
    for (const view of v.views) {
      const filename = id + '-' + view.camera + '.png';
      const data = Buffer.from(view.img, 'base64');
      delete view.img;
      view.pngSha256 = createHash('sha256').update(data).digest('hex');
      fs.writeFileSync(path.join(out, filename), data);
    }
    report.samples.push(v);
    console.log(
      id,
      Math.round(v.warm),
      v.views.map((x) => [x.drawCalls, x.triangles, +x.done.toFixed(3), x.gpu?.toFixed(3)].join('/')).join(' '),
      v.afterRelease,
    );
    fs.writeFileSync(path.join(out, 'metrics.json'), JSON.stringify(report, null, 2));
  }
  await page.evaluate(() => window.bench.r.dispose());
  if (report.errors.length) throw Error(JSON.stringify(report.errors.slice(0, 3)));
} finally {
  await browser.close();
  fs.writeFileSync(path.join(out, 'metrics.json'), JSON.stringify(report, null, 2));
}
