// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MarineCanvas } from '../scene/marine-canvas';
import { getMarineCanvasStatus, resetMarineCanvasStatusForTest } from '../lib/marine-status-store';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  created: null as null | ((state: unknown) => void),
  glFactory: null as null | ((options: { canvas: HTMLCanvasElement }) => Promise<unknown>),
  frameloops: [] as Array<string | undefined>,
  invalidate: vi.fn(),
}));
vi.mock('@react-three/fiber', () => ({
  Canvas: ({
    onCreated,
    gl,
    frameloop,
    children,
  }: {
    onCreated: (state: unknown) => void;
    gl?: (options: { canvas: HTMLCanvasElement }) => Promise<unknown>;
    frameloop?: string;
    children?: React.ReactNode;
  }) => {
    mocks.created = onCreated;
    mocks.glFactory = gl ?? null;
    mocks.frameloops.push(frameloop);
    return <div data-canvas-fixture data-frameloop={frameloop}>{children}</div>;
  },
  useThree: (selector: (s: { invalidate: () => void }) => unknown) => selector({ invalidate: mocks.invalidate }),
}));
vi.mock('../scene/marine-renderer', () => ({ createMarineRenderer: mocks.create, marineRendererIdentity: () => ({ api: 'fixture' }) }));
vi.mock('../lib/simulation-capability', () => ({
  probeModelCapability: async () => ({ ok: true }),
  classifyGraphicsFailure: (error: Error, options?: { deviceLost?: boolean }) => {
    if (options?.deviceLost) return 'device-lost';
    if (/unavailable|timed out|WebGL|WebGPU/i.test(error.message)) return 'context-unavailable';
    return 'init-defect';
  },
}));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  resetMarineCanvasStatusForTest();
  window.history.replaceState({}, '', '/?graphics=webgl');
  mocks.create.mockReset();
  mocks.created = null;
  mocks.frameloops.length = 0;
  mocks.invalidate.mockReset();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

describe('画布实际就绪状态', () => {
  it('真实画布创建完成前保持准备状态，卸载时清除可运行状态', async () => {
    const onCreated = vi.fn();
    await act(async () => { root.render(<MarineCanvas onCreated={onCreated} />); });
    expect(getMarineCanvasStatus()).toBe('preparing-graphics');
    expect(container.querySelector('[data-marine-status="preparing-graphics"]')).not.toBeNull();
    await act(async () => { mocks.created?.({}); });
    expect(onCreated).toHaveBeenCalledOnce();
    expect(getMarineCanvasStatus()).toBe('runnable');
    await act(async () => root.unmount());
    expect(getMarineCanvasStatus()).toBeNull();
  });

  it('自动探测超时后切换回退画布，并等待实际创建回执', async () => {
    window.history.replaceState({}, '', '/');
    mocks.create.mockRejectedValue(new Error('Graphics context unavailable: initialization timed out.'));
    await act(async () => { root.render(<MarineCanvas />); });
    const canvas = container.querySelector('[data-marine-graphics="webgl"]');
    expect(canvas?.getAttribute('data-marine-fallback')).toBe('true');
    expect(getMarineCanvasStatus()).toBe('preparing-graphics');
    await act(async () => { mocks.created?.({}); });
    expect(getMarineCanvasStatus()).toBe('runnable');
  });

  it('空闲降帧模式在 paused/ended 切为 demand，指针拖拽与滚轮期间唤醒为 always', async () => {
    await act(async () => { root.render(<MarineCanvas idle />); });
    const wrapper = container.querySelector('[data-marine-frameloop]') as HTMLElement;
    expect(wrapper.getAttribute('data-marine-frameloop')).toBe('demand');
    await act(async () => {
      wrapper.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    });
    expect(wrapper.getAttribute('data-marine-frameloop')).toBe('always');
    await act(async () => {
      window.dispatchEvent(new Event('pointerup'));
    });
    expect(wrapper.getAttribute('data-marine-frameloop')).toBe('demand');
  });

  it('WebGPU 设备丢失后失效探测缓存，下次挂载可自动回退 WebGL', async () => {
    window.history.replaceState({}, '', '/');
    const mockRenderer = {
      dispose: vi.fn(),
      onDeviceLost: () => {},
      domElement: document.createElement('canvas'),
    };
    mocks.create.mockResolvedValue(mockRenderer);
    await act(async () => { root.render(<MarineCanvas />); });
    expect(container.querySelector('[data-marine-graphics="webgpu"]')).not.toBeNull();
    await act(async () => { await mocks.glFactory?.({ canvas: document.createElement('canvas') }); });
    await act(async () => { mocks.created?.({}); });
    expect(getMarineCanvasStatus()).toBe('runnable');
    await act(async () => { mockRenderer.onDeviceLost(); });
    expect(getMarineCanvasStatus()).toBe('failed');

    await act(async () => { root.unmount(); });
    root = createRoot(container);
    mocks.create.mockRejectedValue(new Error('此设备未能初始化原生 WebGPU。'));
    await act(async () => { root.render(<MarineCanvas />); });
    const fallbackCanvas = container.querySelector('[data-marine-graphics="webgl"]');
    expect(fallbackCanvas?.getAttribute('data-marine-fallback')).toBe('true');
    await act(async () => { mocks.created?.({}); });
    expect(getMarineCanvasStatus()).toBe('runnable');
  });

  it('降帧状态回到前台会立即请求新画面', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    try {
      await act(async () => { root.render(<MarineCanvas idle />); });
      expect(mocks.invalidate).not.toHaveBeenCalled();
      visibility.mockReturnValue('visible');
      window.document.dispatchEvent(new Event('visibilitychange'));
      expect(mocks.invalidate).toHaveBeenCalledOnce();
    } finally {
      visibility.mockRestore();
    }
  });
});
