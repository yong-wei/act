'use client';
import { useEffect, useMemo } from 'react';
import { useThree, type ThreeElements } from '@react-three/fiber';
import { Line as LegacyLine, type LineProps } from '@react-three/drei';
import { Line2NodeMaterial } from 'three/webgpu';
import { Line2 } from 'three/addons/lines/webgpu/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineSegments2 } from 'three/addons/lines/webgpu/LineSegments2.js';

function flattenLinePoints(points: LineProps['points']): number[] {
  return points.flatMap((point) =>
    typeof point === 'number'
      ? [point]
      : 'x' in point
        ? [point.x, point.y, 'z' in point ? point.z : 0]
        : [point[0], point[1], point[2] ?? 0],
  );
}

function NodeLine({ points, segments = false, color = 'white', lineWidth = 1, dashed = false, dashSize = 1, gapSize = 1, opacity = 1, transparent = false, ...props }: LineProps) {
  const material = useMemo(() => new Line2NodeMaterial({
    color,
    linewidth: lineWidth,
    dashed,
    dashSize,
    gapSize,
    opacity,
    transparent,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  useEffect(() => {
    material.color.set(color as string | number);
    material.linewidth = lineWidth;
    material.dashed = dashed;
    material.dashSize = dashSize;
    material.gapSize = gapSize;
    material.opacity = opacity;
    material.transparent = transparent;
  }, [material, color, lineWidth, dashed, dashSize, gapSize, opacity, transparent]);
  useEffect(() => () => { material.dispose(); }, [material]);

  const line = useMemo(() => {
    const coordinates = flattenLinePoints(points);
    if (coordinates.length < 6 || !coordinates.every(Number.isFinite)) return null;
    if (segments) {
      if (coordinates.length % 6 !== 0) return null;
      const geometry = new LineSegmentsGeometry();
      geometry.setPositions(coordinates);
      const next = new LineSegments2(geometry, material);
      if (dashed) next.computeLineDistances();
      return next;
    }
    const geometry = new LineGeometry();
    geometry.setPositions(coordinates);
    const next = new Line2(geometry, material);
    next.computeLineDistances();
    return next;
  }, [points, material, segments, dashed]);
  useEffect(() => () => { line?.geometry.dispose(); }, [line]);

  if (!line) return null;
  return <primitive object={line} {...props as Omit<ThreeElements['primitive'], 'object'>} />;
}
export function MarineLine(props: LineProps) {
  const renderer = useThree(state => state.gl);
  return 'isWebGPURenderer' in renderer ? <NodeLine {...props} /> : <LegacyLine {...props} />;
}
