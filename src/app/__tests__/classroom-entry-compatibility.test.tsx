// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassroomEntry } from '../simulations/_components/classroom-entry';
import { StudentClassroomAdmission } from '@/features/interactive/shared/student-classroom-admission';

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function stubSimulationBrowserGlobals(overrides: Record<string, unknown> = {}) {
  const defaults: Record<string, unknown> = {
    Worker: function MockWorker() {},
    indexedDB: {},
    CompressionStream: function MockCompressionStream() {},
    DecompressionStream: function MockDecompressionStream() {},
    WebGL2RenderingContext: function MockWebGL2() {},
    WebGLRenderingContext: function MockWebGL() {},
    isSecureContext: true,
    crypto: {
      subtle: { digest: async () => new ArrayBuffer(32) },
      randomUUID: () => '00000000-0000-4000-8000-000000000001',
      getRandomValues: (arr: Uint8Array) => arr,
    },
  };
  for (const [key, value] of Object.entries({ ...defaults, ...overrides })) {
    vi.stubGlobal(key, value);
  }
}

describe('入场排队与浏览器兼容性提示', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.clearAllMocks();
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('Chrome 111 缺少 AbortSignal.any 时仍可通过轻量兼容正常入场', async () => {
    const OriginalAbortSignal = globalThis.AbortSignal;
    stubSimulationBrowserGlobals({
      AbortSignal: { timeout: OriginalAbortSignal.timeout?.bind(OriginalAbortSignal) },
    });
    const fetchMock = vi.fn().mockResolvedValueOnce(
      Response.json({ admitted: true, retryAfterMs: 0 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const onAdmitted = vi.fn();

    await act(async () => {
      root.render(
        <ClassroomEntry onAdmitted={onAdmitted}>
          {() => <div data-simulation-ready>已进入仿真</div>}
        </ClassroomEntry>,
      );
      await vi.advanceTimersByTimeAsync(10);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onAdmitted).toHaveBeenCalledOnce();
    expect(host.querySelector('[data-simulation-ready]')).not.toBeNull();
    expect(host.querySelector('[data-browser-compatibility-notice]')).toBeNull();
  });

  it('缺少虚拟仿真必要能力时直接提示升级浏览器，不发排队请求且不显示误导重试文案', async () => {
    stubSimulationBrowserGlobals({
      DecompressionStream: undefined,
      WebGL2RenderingContext: undefined,
      WebGLRenderingContext: undefined,
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(
        <ClassroomEntry>
          {() => <div>已进入仿真</div>}
        </ClassroomEntry>,
      );
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(host.querySelector('[data-browser-compatibility-notice="card"]')).not.toBeNull();
    expect(host.textContent).toContain('请升级当前浏览器');
    expect(host.textContent).toContain('Edge');
    expect(host.textContent).toContain('Firefox');
    expect(host.textContent).not.toContain('入场连接暂未就绪');
  });

  it('真实网络失败仍显示入场重试提示，不会误报浏览器版本过低', async () => {
    stubSimulationBrowserGlobals();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(
        <ClassroomEntry>
          {() => <div>已进入仿真</div>}
        </ClassroomEntry>,
      );
      await vi.advanceTimersByTimeAsync(10);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-browser-compatibility-notice]')).toBeNull();
    expect(host.textContent).toContain('入场连接暂未就绪，正在重试。');
  });

  it('互动课堂候场在缺少基础运行能力时直接停止轮询并提示升级浏览器', async () => {
    vi.stubGlobal('structuredClone', undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(
        <StudentClassroomAdmission
          sessionId="test-session"
          entryHref="/interactive-learning"
          retryAfterMs={0}
          readyHref="/interactive-learning/courses/unit-1-2/student/test-session"
        />,
      );
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(host.querySelector('[data-classroom-admission="incompatible"]')).not.toBeNull();
    expect(host.textContent).toContain('Edge');
    expect(host.textContent).toContain('Firefox');
    expect(host.textContent).not.toContain('正在连接课堂');
  });
});
