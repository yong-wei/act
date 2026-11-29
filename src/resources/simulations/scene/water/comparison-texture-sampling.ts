import type { Node } from 'three/webgpu';
import { If, float, texture, textureLevel, vec2, mix, vec4 } from 'three/tsl';

/** 同源单次硬件线性插值（显式 LOD 0）：在 WebGPU 非一致 If 控制流中安全跳过域外采样。域外历史为零。 */
export function sampleLinearHistory(source: ReturnType<typeof texture>, at: Node<'vec2'>): Node<'vec4'> {
  const out = vec4(0).toVar();
  const inside = at.x.greaterThan(0).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1));
  If(inside, () => {
    out.assign(textureLevel(source, at, float(0)) as Node<'vec4'>);
  });
  return out;
}

/** 背景 FFT 的硬件周期线性采样（显式 LOD 0，HalfFloatType + LinearFilter + RepeatWrapping）。 */
export function sampleLinearPeriodic(source: ReturnType<typeof texture>, at: Node<'vec2'>): Node<'vec4'> {
  return textureLevel(source, at.fract(), float(0)) as Node<'vec4'>;
}

/** 同源四点插值（显式 LOD 0）：在 WebGPU 非一致 If 控制流中安全跳过域外采样。域外历史为零。 */
export function sampleBilinearHistory(source: ReturnType<typeof texture>, at: Node<'vec2'>, size: number): Node<'vec4'> {
  const out = vec4(0).toVar();
  const inside = at.x.greaterThan(0).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1));
  If(inside, () => {
    const grid = at.mul(size).sub(0.5);
    const base = grid.floor().add(0.5).div(size);
    const f = grid.fract();
    const cell = 1 / size;
    const lod = float(0);
    out.assign(
      mix(
        mix(textureLevel(source, base, lod), textureLevel(source, base.add(vec2(cell, 0)), lod), f.x),
        mix(textureLevel(source, base.add(vec2(0, cell)), lod), textureLevel(source, base.add(vec2(cell)), lod), f.x),
        f.y,
      ) as Node<'vec4'>,
    );
  });
  return out;
}

/** 背景 FFT 的周期采样（显式 LOD 0）；细网格不能继续使用最近邻阶梯高度。 */
export function sampleBilinearPeriodic(source: ReturnType<typeof texture>, at: Node<'vec2'>, size: number): Node<'vec4'> {
  const grid = at.mul(size).sub(0.5), base = grid.floor().add(0.5).div(size), f = grid.fract();
  const cell = 1 / size;
  const lod = float(0);
  return mix(
    mix(textureLevel(source, base.fract(), lod), textureLevel(source, base.add(vec2(cell, 0)).fract(), lod), f.x),
    mix(textureLevel(source, base.add(vec2(0, cell)).fract(), lod), textureLevel(source, base.add(vec2(cell)).fract(), lod), f.x),
    f.y,
  ) as Node<'vec4'>;
}
