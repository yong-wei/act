import { marineBackendName } from '../marine-backend';
/**
 * 对比页专用、GPU 常驻的节点 FFT。
 * 数学只定义一次，TSL 分别生成 WebGL GLSL / WebGPU WGSL。
 * 常规 run 不读回；独立 QA 才调用 readField。
 */
import {
  DataTexture, FloatType, HalfFloatType, LinearFilter, NearestFilter, RepeatWrapping, RGBAFormat, RenderTarget,
  MeshBasicNodeMaterial, QuadMesh, type WebGPURenderer, type Node,
} from 'three/webgpu';
import { Fn, vec2, vec3, vec4, uv, texture, uniform, cross, normalize } from 'three/tsl';
import { FFT_OCEAN_CHOP_LAMBDA, type ComplexGrid } from './fft-ocean';
import { createOceanGpuTransform } from './ocean-gpu-transform';

let resourceGeneration = 0;

export function createComparisonOceanPipeline(
  renderer: WebGPURenderer,
  spectrum: ComplexGrid,
  domain: number,
) {
  const n = spectrum.resolution;
  const transform = createOceanGpuTransform(renderer, n);
  const rgba = new Float32Array(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    rgba[i * 4] = spectrum.data[i * 2];
    rgba[i * 4 + 1] = spectrum.data[i * 2 + 1];
    rgba[i * 4 + 2] = spectrum.omegas[i];
    rgba[i * 4 + 3] = 1;
  }
  const sourceTexture = new DataTexture(rgba, n, n, RGBAFormat, FloatType);
  sourceTexture.minFilter = sourceTexture.magFilter = NearestFilter;
  sourceTexture.needsUpdate = true;
  const makeTarget = () => new RenderTarget(n, n, {
    type: FloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter,
    depthBuffer: false, stencilBuffer: false,
  });
  const ping = makeTarget();
  const evolved = makeTarget();
  const height = makeTarget();
  const dxz = makeTarget();
  const makePackedTarget = () => new RenderTarget(n, n, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false, stencilBuffer: false,
  });
  const packedSurface = makePackedTarget();
  const packedNormal = makePackedTarget();
  const sourceData = (sourceTexture as unknown as { image?: { data?: ArrayLike<number> } }).image?.data;
  let isZeroSpectrum = Boolean(sourceData && sourceData.length >= 4);
  if (sourceData) {
    for (let i = 0; i < sourceData.length; i += 4) {
      if (sourceData[i] !== 0 || sourceData[i + 1] !== 0) {
        isZeroSpectrum = false;
        break;
      }
    }
  }
  const input = texture(sourceTexture);
  const t = uniform(0);
  const sample = (at: Node) => texture(input, at, 0);
  const material = (output: Node) => {
    const result = new MeshBasicNodeMaterial();
    result.fragmentNode = output;
    result.depthTest = result.depthWrite = result.toneMapped = false;
    return result;
  };
  const clearZero = material(vec4(0, 0, 0, 1));
  const clearUp = material(vec4(0, 1, 0, 1));
  const evolve = material(Fn(() => {
    const bin = texture(sourceTexture, uv(), 0);
    const angle = bin.z.mul(t);
    return vec4(bin.x.mul(angle.cos()).sub(bin.y.mul(angle.sin())),
      bin.x.mul(angle.sin()).add(bin.y.mul(angle.cos())), 0, 1);
  })());
  const chopXZ = material(Fn(() => {
    const index = uv().mul(n).floor();
    const k = vec2(index.x.lessThanEqual(n / 2).select(index.x, index.x.sub(n)),
      index.y.lessThanEqual(n / 2).select(index.y, index.y.sub(n))).mul(2 * Math.PI / domain);
    const h = sample(uv()).xy;
    const base = vec2(h.y.negate(), h.x).mul(FFT_OCEAN_CHOP_LAMBDA).div(k.length().max(1e-6));
    return vec4(base.mul(k.x), base.mul(k.y));
  })());
  const packSurface = material(Fn(() => {
    const h = texture(height.texture, uv(), 0).r;
    const d = texture(dxz.texture, uv(), 0);
    return vec4(d.x, h, d.z, 1);
  })());
  const fftCell = domain / n;
  const fftStepUv = 1 / n;
  const sampleGridSurf = (du: number, dv: number) => {
    const u = uv().add(vec2(du, dv)).fract();
    const h = texture(height.texture, u, 0).r;
    const d = texture(dxz.texture, u, 0);
    return vec3(d.x, h, d.z);
  };
  const packNormal = material(Fn(() => {
    const sR = sampleGridSurf(fftStepUv, 0);
    const sL = sampleGridSurf(-fftStepUv, 0);
    const sF = sampleGridSurf(0, fftStepUv);
    const sB = sampleGridSurf(0, -fftStepUv);
    const dRight = vec3(sR.x.sub(sL.x).add(2 * fftCell), sR.y.sub(sL.y), sR.z.sub(sL.z));
    const dFront = vec3(sF.x.sub(sB.x), sF.y.sub(sB.y), sF.z.sub(sB.z).add(2 * fftCell));
    const rawN = normalize(cross(dFront, dRight));
    return vec4(rawN.y.lessThan(0).select(rawN.negate(), rawN), 1);
  })());
  const quad = new QuadMesh(evolve);
  let disposed = false;
  let zeroCleared = false;
  const generation = ++resourceGeneration;
  let frames = 0;
  let lastTime: number | null = null;
  let readbacks = 0;
  const pass = (mat: MeshBasicNodeMaterial, target: RenderTarget, from?: RenderTarget) => {
    if (from) input.value = from.texture;
    quad.material = mat;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  };
  const inverse = (from: RenderTarget, target: RenderTarget) => transform.run(from, target);
  return {
    heightTexture: height.texture,
    displacementXTexture: dxz.texture,
    displacementZTexture: dxz.texture,
    displacementXZTexture: dxz.texture,
    packedSurfaceTexture: packedSurface.texture,
    packedNormalTexture: packedNormal.texture,
    isZeroSpectrum,
    resolution: n,
    inverse,
    stats: () => ({ frames, readbacks, disposed, generation }),
    run(timeSeconds: number) {
      if (disposed || lastTime === timeSeconds) return;
      if (isZeroSpectrum && zeroCleared) {
        lastTime = timeSeconds;
        frames += 1;
        return;
      }
      const previous = renderer.getRenderTarget();
      try {
        if (isZeroSpectrum) {
          pass(clearZero, height);
          pass(clearZero, dxz);
          pass(clearZero, packedSurface);
          pass(clearUp, packedNormal);
          zeroCleared = true;
          lastTime = timeSeconds;
          frames += 1;
          return;
        }
        t.value = timeSeconds;
        pass(evolve, evolved);
        inverse(evolved, height);
        pass(chopXZ, ping, evolved);
        inverse(ping, dxz);
        pass(packSurface, packedSurface);
        pass(packNormal, packedNormal);
        lastTime = timeSeconds;
        frames += 1;
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
    async readField() {
      if (disposed) throw new Error('Ocean pipeline disposed');
      readbacks += 1;
      const flipRows = marineBackendName(renderer.backend) === 'WebGLBackend';
      const readPacked = async (target: RenderTarget) => {
        const packed = await renderer.readRenderTargetPixelsAsync(target, 0, 0, n, n) as Float32Array;
        // WebGPU readback 保留 256-byte 行对齐（末行无 padding）。
        const rowStride = (packed.length - n * 4) / (n - 1);
        return { packed, rowStride };
      };
      const extractChannel = (
        { packed, rowStride }: { packed: Float32Array; rowStride: number },
        channelOffset: 0 | 2,
      ) => Float32Array.from({ length: n * n }, (_, i) => {
        const row = Math.floor(i / n);
        return packed[(flipRows ? n - 1 - row : row) * rowStride + (i % n) * 4 + channelOffset];
      });
      const [heightPixels, dxzPixels] = await Promise.all([readPacked(height), readPacked(dxz)]);
      return {
        heights: extractChannel(heightPixels, 0),
        dx: extractChannel(dxzPixels, 0),
        dz: extractChannel(dxzPixels, 2),
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      sourceTexture.dispose();
      transform.dispose();
      for (const target of [ping, evolved, height, dxz, packedSurface, packedNormal]) target.dispose();
      for (const mat of [clearZero, clearUp, evolve, chopXZ, packSurface, packNormal]) mat.dispose();
    },
  };
}

export type ComparisonOceanPipeline = ReturnType<typeof createComparisonOceanPipeline>;
