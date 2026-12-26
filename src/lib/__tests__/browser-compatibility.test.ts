import vm from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BROWSER_COMPAT_BANNER_ID,
  BrowserCompatibilityError,
  assertBrowserCapabilities,
  buildBrowserCompatInitScript,
  checkBrowserCompatibility,
  classifyBrowserCompatibilityFailure,
  createBrowserUuid,
  createTimeoutSignal,
  isBrowserCompatibilityError,
  type BrowserCapabilityEnv,
} from '@/lib/browser-compatibility';

function makeModernEnv(overrides: Partial<BrowserCapabilityEnv> = {}): BrowserCapabilityEnv {
  return {
    fetch: () => Promise.resolve(new Response()),
    AbortController,
    Object: { hasOwn: Object.hasOwn },
    structuredClone: globalThis.structuredClone,
    URL,
    WebAssembly,
    Worker: function MockWorker() {},
    indexedDB: {},
    CompressionStream: function MockCompressionStream() {},
    DecompressionStream: function MockDecompressionStream() {},
    crypto: {
      subtle: { digest: async () => new ArrayBuffer(32) },
      randomUUID: () => '00000000-0000-4000-8000-000000000000',
      getRandomValues: (arr: Uint8Array) => arr,
    },
    WebGL2RenderingContext: function MockWebGL2() {},
    WebGLRenderingContext: function MockWebGL() {},
    isSecureContext: true,
    ...overrides,
  };
}

describe('browser-compatibility', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('createTimeoutSignal', () => {
    it('falls back cleanly when AbortSignal.any is missing (Chrome 111)', () => {
      vi.useFakeTimers();
      const OriginalAbortSignal = globalThis.AbortSignal;
      vi.stubGlobal('AbortSignal', {
        timeout: OriginalAbortSignal.timeout?.bind(OriginalAbortSignal),
      });

      const parent = new AbortController();
      const handle = createTimeoutSignal(5000, [parent.signal]);
      expect(handle.signal.aborted).toBe(false);

      parent.abort('unmounted');
      expect(handle.signal.aborted).toBe(true);
      expect(handle.signal.reason).toBe('unmounted');
      handle.cleanup();
    });

    it('aborts with TimeoutError when both AbortSignal.any and AbortSignal.timeout are missing', () => {
      vi.useFakeTimers();
      vi.stubGlobal('AbortSignal', {});

      const parent = new AbortController();
      const handle = createTimeoutSignal(1200, [parent.signal]);
      expect(handle.signal.aborted).toBe(false);

      vi.advanceTimersByTime(1199);
      expect(handle.signal.aborted).toBe(false);

      vi.advanceTimersByTime(1);
      expect(handle.signal.aborted).toBe(true);
      expect((handle.signal.reason as Error)?.name).toBe('TimeoutError');
      handle.cleanup();
    });

    it('stops the fallback timer when cleanup() is called before timeout', () => {
      vi.useFakeTimers();
      vi.stubGlobal('AbortSignal', {});

      const handle = createTimeoutSignal(1000);
      handle.cleanup();
      vi.advanceTimersByTime(5000);
      expect(handle.signal.aborted).toBe(false);
    });

    it('throws BrowserCompatibilityError when AbortController itself is missing', () => {
      vi.stubGlobal('AbortSignal', {});
      vi.stubGlobal('AbortController', undefined);

      expect(() => createTimeoutSignal(1000)).toThrow(BrowserCompatibilityError);
    });
  });

  describe('createBrowserUuid', () => {
    it('falls back to crypto.getRandomValues when crypto.randomUUID is unavailable', () => {
      vi.stubGlobal('crypto', {
        getRandomValues: (bytes: Uint8Array) => {
          for (let i = 0; i < bytes.length; i += 1) bytes[i] = (i * 17 + 3) & 0xff;
          return bytes;
        },
      });

      const id = createBrowserUuid();
      expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    });
  });

  describe('checkBrowserCompatibility & assertBrowserCapabilities', () => {
    it('passes simulation profile on a Chrome 111-like capability set', () => {
      const report = checkBrowserCompatibility('simulation', makeModernEnv());
      expect(report.supported).toBe(true);
      expect(report.missing).toEqual([]);
    });

    it('reports missing simulation capabilities in learner-friendly Chinese with Edge/Firefox/Chrome guidance', () => {
      const report = checkBrowserCompatibility(
        'simulation',
        makeModernEnv({
          DecompressionStream: undefined,
          WebGL2RenderingContext: undefined,
          WebGLRenderingContext: undefined,
        }),
      );
      expect(report.supported).toBe(false);
      expect(report.missing).toEqual(['compression', 'webgl']);
      expect(report.missingLabels).toEqual(['实验数据压缩与解压', '三维图形渲染能力']);
      expect(report.advice).toContain('Edge');
      expect(report.advice).toContain('Firefox');
      expect(report.advice).toContain('Chrome');
      expect(report.message).not.toMatch(/WASM|AbortSignal|DecompressionStream/i);
    });

    it('gives HTTPS guidance when only crypto.subtle is unavailable in an insecure context', () => {
      const report = checkBrowserCompatibility(
        'simulation',
        makeModernEnv({
          crypto: { subtle: null },
          isSecureContext: false,
        }),
      );
      expect(report.supported).toBe(false);
      expect(report.advice).toContain('HTTPS');
      expect(report.advice).toContain('Edge');
    });

    it('assertBrowserCapabilities throws BrowserCompatibilityError for missing compression', () => {
      expect(() =>
        assertBrowserCapabilities(
          'simulation',
          ['compression'],
          makeModernEnv({ CompressionStream: undefined }),
        ),
      ).toThrow(BrowserCompatibilityError);
    });
  });

  describe('classifyBrowserCompatibilityFailure', () => {
    it('classifies missing browser API TypeError/ReferenceError as upgrade guidance', () => {
      const abortErr = new TypeError('AbortSignal.any is not a function');
      const issue = classifyBrowserCompatibilityFailure(abortErr, 'simulation');
      expect(issue).not.toBeNull();
      expect(issue?.advice).toContain('Edge');
      expect(issue?.advice).toContain('Firefox');

      const refErr = new ReferenceError('CompressionStream is not defined');
      expect(classifyBrowserCompatibilityFailure(refErr, 'simulation')?.headline).toContain('虚拟仿真');

      const compatErr = new BrowserCompatibilityError('classroom', ['structured-clone']);
      expect(isBrowserCompatibilityError(compatErr)).toBe(true);
      expect(classifyBrowserCompatibilityFailure(compatErr, 'classroom')?.missingLabels).toEqual(['结构化数据处理']);
    });

    it('never misclassifies real network fetch errors or timeouts as browser incompatibility', () => {
      expect(classifyBrowserCompatibilityFailure(new TypeError('Failed to fetch'), 'simulation')).toBeNull();
      expect(classifyBrowserCompatibilityFailure(new TypeError('Load failed'), 'simulation')).toBeNull();
      expect(
        classifyBrowserCompatibilityFailure(
          new TypeError('NetworkError when attempting to fetch resource.'),
          'simulation',
        ),
      ).toBeNull();
      expect(
        classifyBrowserCompatibilityFailure(new DOMException('timed out', 'TimeoutError'), 'simulation'),
      ).toBeNull();
    });
  });

  describe('buildBrowserCompatInitScript', () => {
    it('emits safe ES5-only script without closing script tags', () => {
      const script = buildBrowserCompatInitScript();
      expect(script).not.toMatch(/<\/script/i);
      expect(script).not.toContain('innerHTML');
      expect(script).not.toContain('=>');
      expect(script).not.toContain('const ');
      expect(script).not.toContain('let ');
      expect(script).toContain('Edge');
      expect(script).toContain('Firefox');
      expect(script).toContain('Chrome');
    });

    it('injects an alert banner in legacy browsers missing required globals and stays silent in modern browsers', () => {
      const makeDom = () => {
        const children: Array<{ id?: string; textContent?: string; attributes: Record<string, string> }> = [];
        const createElement = (tag: string) => {
          const el: {
            tag: string;
            id: string;
            type: string;
            textContent: string;
            style: { cssText: string };
            attributes: Record<string, string>;
            parentNode: unknown;
            children: unknown[];
            setAttribute: (k: string, v: string) => void;
            appendChild: (c: unknown) => void;
            onclick: null | (() => void);
          } = {
            tag,
            id: '',
            type: '',
            textContent: '',
            style: { cssText: '' },
            attributes: {},
            parentNode: null,
            children: [],
            setAttribute(k, v) {
              this.attributes[k] = v;
            },
            appendChild(c) {
              this.children.push(c);
            },
            onclick: null,
          };
          return el;
        };
        const body = {
          firstChild: null,
          insertBefore(node: { id?: string; textContent?: string; attributes: Record<string, string> }) {
            children.unshift(node);
          },
          removeChild(node: unknown) {
            const idx = children.indexOf(node as never);
            if (idx >= 0) children.splice(idx, 1);
          },
        };
        const doc = {
          readyState: 'complete',
          body,
          createElement,
          getElementById: (id: string) => children.find((c) => c.id === id) ?? null,
          addEventListener: () => {},
        };
        return { doc, children };
      };

      const legacyDom = makeDom();
      const legacyWindow = { fetch: undefined, AbortController: undefined, Promise, URL };
      vm.runInNewContext(buildBrowserCompatInitScript(), {
        window: legacyWindow,
        document: legacyDom.doc,
        Object: { hasOwn: undefined },
      });
      expect(legacyDom.children).toHaveLength(1);
      expect(legacyDom.children[0].id).toBe(BROWSER_COMPAT_BANNER_ID);
      expect(legacyDom.children[0].attributes.role).toBe('alert');

      const modernDom = makeDom();
      const modernWindow = {
        fetch: () => {},
        AbortController,
        Promise,
        structuredClone: globalThis.structuredClone,
        URL,
      };
      vm.runInNewContext(buildBrowserCompatInitScript(), {
        window: modernWindow,
        document: modernDom.doc,
        Object: { hasOwn: Object.hasOwn },
      });
      expect(modernDom.children).toHaveLength(0);
    });
  });

  describe('end-to-end boundary wiring', () => {
    it('fetchVesselWaveAsset rethrows BrowserCompatibilityError instead of swallowing into load retry failure', async () => {
      const { fetchVesselWaveAsset } = await import('@/lib/control-engine/wasm-browser');
      vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 })));
      vi.stubGlobal('crypto', {});

      await expect(
        fetchVesselWaveAsset({ path: '/fixture.bin', sha256: '0'.repeat(64), bytes: 3 }),
      ).rejects.toThrow(/Edge.*Firefox.*Chrome/);
    });

    it('decodeVesselOssObject throws BrowserCompatibilityError when DecompressionStream is missing', async () => {
      const { decodeVesselOssObject } = await import('@/features/simulations/evidence-worker-format');
      const { simulationOssReference } = await import('@/features/simulations/evidence-reference');
      vi.stubGlobal('DecompressionStream', undefined);

      const ref = simulationOssReference(
        '00000000-0000-4000-8000-000000000001',
        'chunk',
        0,
        'a'.repeat(64),
        4,
      );
      await expect(decodeVesselOssObject(ref, new Blob([new Uint8Array([1, 2, 3, 4])]))).rejects.toThrow(
        BrowserCompatibilityError,
      );
    });

    it('lookupStudentClassroom falls back when AbortSignal.timeout is missing and does not retry on missing AbortController', async () => {
      const { lookupStudentClassroom } = await import('@/features/classroom/session/student-join-request');
      vi.stubGlobal('AbortSignal', {});
      const okFetch = vi.fn(async () => new Response('{}', { status: 200 }));
      vi.stubGlobal('fetch', okFetch);

      const response = await lookupStudentClassroom('123456');
      expect(response.status).toBe(200);
      expect(okFetch).toHaveBeenCalledTimes(1);

      vi.stubGlobal('AbortController', undefined);
      const failFetch = vi.fn();
      vi.stubGlobal('fetch', failFetch);
      await expect(lookupStudentClassroom('123456')).rejects.toThrow(BrowserCompatibilityError);
      expect(failFetch).not.toHaveBeenCalled();
    });
  });
});
