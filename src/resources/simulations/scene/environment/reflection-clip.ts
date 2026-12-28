import { WebGPUCoordinateSystem, type PerspectiveCamera } from 'three';

/**
 * 镜像相机位于水下。把静水面设为斜近裁面，避免球鼻艏、舵和推进器
 * 从水下投到远处的水面。保留屏幕 x/y/w，原来的投影 UV 仍然有效。
 * 调用方每次先复制主相机的透视矩阵，确保不重复裁剪。
 */
export function clipReflectionToWater(camera: PerspectiveCamera, planeY: number): boolean {
  // 相机空间中的平面方程是世界变换的 Y 行减去水面高度。
  const world = camera.matrixWorld.elements;
  const a = world[1], b = world[5], c = world[9], d = world[13] - planeY;
  if (d >= -0.001) return false;

  // 用平面正半空间中最远的视锥角点固定深度范围。允许非对称视锥。
  const p = camera.projectionMatrix.elements;
  const x = (Math.sign(a) + p[8]) / p[0];
  const y = (Math.sign(b) + p[9]) / p[5];
  const extent = a * x + b * y - c + d / camera.far;
  if (!(extent > 1e-6)) return false;

  const nearDepth = camera.coordinateSystem === WebGPUCoordinateSystem ? 0 : -1;
  const scale = (1 - nearDepth) / extent;
  p[2] = a * scale;
  p[6] = b * scale;
  p[10] = c * scale - nearDepth;
  p[14] = d * scale;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return true;
}
