// @vitest-environment jsdom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import NetworkCheckPage from '../simulations/network-check/page';
import { GET, BANDWIDTH_SAMPLE_BYTES } from '../api/simulations/network/sample/route';

vi.mock('@/components/platform/app-shell', () => ({ AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function clickAndRead(label: string, expected: string) {
  await act(async () => root.render(<NetworkCheckPage />));
  const button = [...host.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
  expect(button).toBeTruthy();
  await act(async () => {
    button!.click();
    for (let attempt = 0; attempt < 10; attempt++) await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(host.textContent).toContain(expected);
}

describe('仿真网络检查的实际传输口径（零 .glb / 非 3D 页面）', () => {
  it('同时读取平台与纯代码模块双通道样本，零 canvas 且零 .glb 请求', async () => {
    const fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      expect(url).not.toContain('.glb');
      const isRuntime = url.includes('channel=runtime');
      return new Response(new Uint8Array(1000), {
        status: 200,
        headers: { 'content-length': isRuntime ? '300' : '200' },
      });
    });
    vi.stubGlobal('fetch', fetch);
    await clickAndRead('测试当前连接', '本次合计读取 500 字节，仿真模块来源为本站');
    expect(host.querySelectorAll('canvas')).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(8);
    expect(host.textContent).toContain('综合下载');
    expect(fetch.mock.calls.filter(([url]) => String(url) === '/api/simulations/network/sample')).toHaveLength(4);
    expect(fetch.mock.calls.filter(([url]) => String(url) === '/api/simulations/network/sample?channel=runtime')).toHaveLength(4);
  });

  it('八路应用连接与一次完整依赖核验分别计数', async () => {
    let calls = 0;
    const fetch = vi.fn(async (input: RequestInfo | URL) => {
      if (input === '/api/readyz') return Response.json({ app: true, db: true, redis: true });
      calls++;
      return Response.json({ status: calls > 2 ? 'ok' : 'unavailable' });
    });
    vi.stubGlobal('fetch', fetch);
    await clickAndRead('检查八路连接', '8 路连接中 6 路就绪');
    expect(fetch).toHaveBeenCalledTimes(9);
    expect(fetch.mock.calls.filter(([url]) => url === '/api/readyz')).toHaveLength(1);
    expect(fetch.mock.calls.filter(([url]) => url === '/api/health')).toHaveLength(8);
    expect(host.textContent).toContain('数据库、缓存与课程内容就绪');
  });

  it('依赖核验超时仍显示应用连接的实际结果', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      if (input === '/api/readyz') throw new DOMException('timeout', 'TimeoutError');
      return Response.json({ status: 'ok' });
    }));
    await clickAndRead('检查八路连接', '8 路连接中 8 路就绪');
    expect(host.textContent).toContain('依赖就绪检查未通过');
  });

  it('带宽样本保留真实体积并要求传输层保留原始表示', async () => {
    const response = GET();
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.length).toBe(BANDWIDTH_SAMPLE_BYTES);
    expect(response.headers.get('content-length')).toBe(String(bytes.length));
    expect(response.headers.get('cache-control')).toBe('no-store, no-transform');
    expect(gzipSync(bytes).length).toBeGreaterThan(bytes.length * 0.9);
  });
});
