/** 数据后端边界：显式设备、真实身份、生命周期；场景和材质不按 API 分叉。 */
import { WebGPURenderer } from 'three/webgpu';
import { marineBackendName } from './marine-backend';
export type MarineGraphicsApi = 'webgl' | 'webgpu';

const identities = new WeakMap<WebGPURenderer, { api: string; hardware: string | null }>();

function initializeWithinDeadline<T>(pending: Promise<T>, releaseLate?: (value:T) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      reject(new Error('Graphics context unavailable: initialization timed out.'));
    }, 5000);
    void pending.then((value) => {
      clearTimeout(timer);
      if (expired) { releaseLate?.(value); return; }
      resolve(value);
    }, (error:unknown) => { clearTimeout(timer); reject(error); }).catch(reject);
  });
}
type RendererDevice = NonNullable<NonNullable<ConstructorParameters<typeof WebGPURenderer>[0]>['device']> & {
  destroy(): void;
};
interface ComparisonGpuHost {
  requestAdapter(): Promise<{
    info: { vendor: string; architecture: string; device: string; description: string };
    features: Iterable<string>;
    limits: { maxTextureDimension2D: number; maxColorAttachments: number };
    isFallbackAdapter?: boolean;
    requestDevice(descriptor: { requiredFeatures: string[] }): Promise<NonNullable<RendererDevice>>;
  } | null>;
}

export function marineRendererIdentity(renderer: WebGPURenderer) {
  return identities.get(renderer) ?? { api: marineBackendName(renderer.backend), hardware: null };
}

// Fiber 会在上一轮异步 configure 尚未完成时因布局变化再次 configure。
// 多个设备若先后写入同一 canvas，晚到的场景会覆盖已挂载的船体。
const canvasRenderers = new WeakMap<HTMLCanvasElement, {
  api: MarineGraphicsApi; ready: Promise<WebGPURenderer>;
}>();

export function createMarineRenderer(canvas: HTMLCanvasElement, api: MarineGraphicsApi): Promise<WebGPURenderer> {
  const active = canvasRenderers.get(canvas);
  if (active) {
    if (active.api !== api) return Promise.reject(new Error('切换图形接口需要新的画布。'));
    return active.ready;
  }
  const forget = () => {
    if (canvasRenderers.get(canvas)?.ready === ready) canvasRenderers.delete(canvas);
  };
  const ready = initializeRenderer(canvas, api, forget);
  canvasRenderers.set(canvas, { api, ready });
  void ready.catch(forget);
  return ready;
}

async function initializeRenderer(canvas: HTMLCanvasElement, api: MarineGraphicsApi, forget: () => void) {
  let device: RendererDevice | undefined;
  let hardware: string | null = null;
  if (api === 'webgpu') {
    const gpu = (navigator as Navigator & { gpu?: ComparisonGpuHost }).gpu;
    const adapter = await initializeWithinDeadline(gpu?.requestAdapter() ?? Promise.resolve(null));
    if (!adapter) throw new Error('此设备未能初始化原生 WebGPU。');
    if (adapter.isFallbackAdapter || adapter.limits.maxTextureDimension2D < 2048
      || adapter.limits.maxColorAttachments < 4) {
      throw new Error('图形设备未满足海面渲染所需能力。');
    }
    const info = adapter.info;
    hardware = [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(' / ') || null;
    device = await initializeWithinDeadline(adapter.requestDevice({ requiredFeatures: [...adapter.features] }),
      (lateDevice) => lateDevice.destroy());
  }
  let renderer: WebGPURenderer;
  try {
    renderer = new WebGPURenderer({ canvas, device, forceWebGL: api === 'webgl', antialias: true });
  } catch (error) {
    device?.destroy();
    throw error;
  }
  const release = renderer.dispose.bind(renderer);
  let disposed = false;
  renderer.dispose = () => {
    if (disposed) return;
    disposed = true;
    forget();
    renderer.onDeviceLost = () => {};
    identities.delete(renderer);
    try {
      release();
    } finally {
      // Three.js 不销毁外部传入的 device，由创建它的适配器负责释放。
      device?.destroy();
    }
  };
  // Fiber 卸载根节点时调用此可选清理入口。开发模式的模拟卸载不能销毁仍在用的画布。
  Object.assign(renderer, { forceContextLoss: () => {
    if (!canvas.isConnected) renderer.dispose();
  } });
  try {
    await initializeWithinDeadline(renderer.init(), () => release());
    const backend = marineBackendName(renderer.backend);
    if (backend !== (api === 'webgpu' ? 'WebGPUBackend' : 'WebGLBackend')) {
      throw new Error('实际图形后端与所选接口不一致。');
    }
    if (api === 'webgl') {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('WebGL设备不支持海面所需浮点纹理。');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      hardware = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    }
    identities.set(renderer, { api: backend, hardware });
    return renderer;
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}
