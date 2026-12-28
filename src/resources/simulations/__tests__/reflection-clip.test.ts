import { PerspectiveCamera, Vector3, WebGLCoordinateSystem, WebGPUCoordinateSystem } from 'three';
import { describe, expect, it } from 'vitest';
import { clipReflectionToWater } from '../scene/environment/reflection-clip';

const water = -1;
const makeMirror = (gpu: boolean, height: number, lookY: number) => {
  const mirror = new PerspectiveCamera(38, 16 / 9, 0.16, 34000);
  mirror.coordinateSystem = gpu ? WebGPUCoordinateSystem : WebGLCoordinateSystem;
  mirror.position.set(58, 2 * water - height, 192);
  mirror.up.set(0, -1, 0);
  mirror.lookAt(8, 2 * water - lookY, 112);
  mirror.setViewOffset(1440, 810, 22, 13, 1400, 790);
  mirror.updateMatrixWorld();
  return mirror;
};

describe.each([false, true])('waterline clip, WebGPU = %s', gpu => {
  it.each([[6, 12], [90, 21]])('clips submerged hull at eye height %i, target %i', (height, target) => {
    const mirror = makeMirror(gpu, height, target);
    const near = gpu ? 0 : -1;
    const waterline = new Vector3(8, water, 112);
    const above = new Vector3(8, water + 1, 112);
    const below = new Vector3(8, water - 1, 112);
    const original = above.clone().project(mirror);
    expect(below.clone().project(mirror).z).toBeGreaterThan(near);
    expect(clipReflectionToWater(mirror, water)).toBe(true);
    const clipped = above.clone().project(mirror);
    expect(below.project(mirror).z).toBeLessThan(near);
    expect(waterline.project(mirror).z).toBeCloseTo(near, 10);
    expect(clipped.z).toBeGreaterThan(near);
    expect(clipped.z).toBeLessThan(1);
    expect(clipped.x).toBeCloseTo(original.x, 10);
    expect(clipped.y).toBeCloseTo(original.y, 10);
    expect(clipped.unproject(mirror).distanceTo(above)).toBeLessThan(1e-7);
  });

  it('rejects an eye on the plane or a view away from the water without corrupting the projection', () => {
    for (const mirror of [makeMirror(gpu, water, 0), makeMirror(gpu, 10, 200)]) {
      const original = mirror.projectionMatrix.clone();
      expect(clipReflectionToWater(mirror, water)).toBe(false);
      expect(mirror.projectionMatrix.equals(original)).toBe(true);
    }
  });
});
