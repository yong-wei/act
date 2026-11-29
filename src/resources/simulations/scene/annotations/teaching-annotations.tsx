'use client';
import { MarineLine as Line } from '@/resources/simulations/scene/lines/marine-line';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { } from '@react-three/drei';

import { useMarineVisualTime } from '../frame/marine-frame-provider';
import { ANNOTATION_STYLE } from './annotation-logic';

const RIG_SAMPLE_INTERVAL_SECONDS = 1 / 15;
const NORTH_SCENE_RAD = Math.PI / 2;

export interface TeachingAnnotationsProps {
  /** 逐帧采样船舶世界位置与航向（弧度，forward = (sin h, 0, cos h)）。 */
  readonly positionSampler: () => { readonly x: number; readonly y?: number; readonly z: number };
  readonly headingSampler: () => number;
  /** 目标航向采样（弧度）；返回 undefined 时隐藏目标航线与目标弧段。 */
  readonly targetHeadingSampler?: () => number | undefined;
  readonly shipLength: number;
  /** 世界标签文本（如船名/任务标记）；缺省时隐藏标签。 */
  readonly label?: string;
}

interface AnnotationSnapshot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly headingRad: number;
  readonly targetHeadingRad?: number;
}

function HeadingArc({ snapshot, shipLength }: { readonly snapshot: AnnotationSnapshot; readonly shipLength: number }) {
  const radius = shipLength * ANNOTATION_STYLE.headingArc.radiusFactor;
  const currentPoints = useMemo(() => {
    const delta = Math.atan2(
      Math.sin(snapshot.headingRad - NORTH_SCENE_RAD),
      Math.cos(snapshot.headingRad - NORTH_SCENE_RAD),
    );
    if (Math.abs(delta) < 1e-3) return null;
    const points: THREE.Vector3[] = [];
    const segments = 24;
    for (let index = 0; index <= segments; index += 1) {
      const angle = NORTH_SCENE_RAD + (index / segments) * delta;
      points.push(new THREE.Vector3(Math.sin(angle) * radius, 1.2, Math.cos(angle) * radius));
    }
    return points;
  }, [snapshot.headingRad, radius]);

  const targetPoints = useMemo(() => {
    if (snapshot.targetHeadingRad === undefined) return null;
    const delta = Math.atan2(
      Math.sin(snapshot.targetHeadingRad - NORTH_SCENE_RAD),
      Math.cos(snapshot.targetHeadingRad - NORTH_SCENE_RAD),
    );
    if (Math.abs(delta) < 1e-3) return null;
    const points: THREE.Vector3[] = [];
    const segments = 24;
    for (let index = 0; index <= segments; index += 1) {
      const angle = NORTH_SCENE_RAD + (index / segments) * delta;
      points.push(new THREE.Vector3(Math.sin(angle) * radius * 1.15, 1.2, Math.cos(angle) * radius * 1.15));
    }
    return points;
  }, [snapshot.targetHeadingRad, radius]);

  return (
    <>
      {currentPoints ? (
        <Line name="marine-annotations"
          points={currentPoints}
          color={ANNOTATION_STYLE.headingArc.color}
          lineWidth={ANNOTATION_STYLE.headingArc.lineWidth}
          transparent
          opacity={ANNOTATION_STYLE.headingArc.opacity}
        />
      ) : null}
      {targetPoints ? (
        <Line name="marine-annotations"
          points={targetPoints}
          color={ANNOTATION_STYLE.targetCourse.color}
          lineWidth={ANNOTATION_STYLE.headingArc.lineWidth}
          transparent
          opacity={ANNOTATION_STYLE.targetCourse.opacity}
          dashed
          dashSize={6}
          gapSize={4}
        />
      ) : null}
    </>
  );
}

function TargetCourseLine({ snapshot, shipLength }: { readonly snapshot: AnnotationSnapshot; readonly shipLength: number }) {
  const points = useMemo(() => {
    if (snapshot.targetHeadingRad === undefined) return null;
    const length = shipLength * 4;
    return [
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(
        Math.sin(snapshot.targetHeadingRad) * length,
        1,
        Math.cos(snapshot.targetHeadingRad) * length
      ),
    ];
  }, [snapshot.targetHeadingRad, shipLength]);

  if (!points) return null;
  return (
    <Line name="marine-annotations"
      points={points}
      color={ANNOTATION_STYLE.targetCourse.color}
      lineWidth={2}
      transparent
      opacity={ANNOTATION_STYLE.targetCourse.opacity}
      dashed
      dashSize={ANNOTATION_STYLE.targetCourse.dashSize}
      gapSize={ANNOTATION_STYLE.targetCourse.gapSize}
    />
  );
}

function DirectionArrow({ snapshot, shipLength }: { readonly snapshot: AnnotationSnapshot; readonly shipLength: number }) {
  const forward = useMemo(
    () => new THREE.Vector3(Math.sin(snapshot.headingRad), 0, Math.cos(snapshot.headingRad)),
    [snapshot.headingRad]
  );
  return (
    <arrowHelper name="marine-annotations"
      args={[
        forward,
        new THREE.Vector3(0, 2, 0),
        shipLength * 0.8,
        ANNOTATION_STYLE.directionArrow.color,
        shipLength * 0.18,
        shipLength * 0.1,
      ]}
    />
  );
}

function WorldLabel({ label, shipLength }: { readonly label?: string; readonly shipLength: number }) {
  const texture = useMemo(() => {
    if (!label) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = ANNOTATION_STYLE.worldLabel.background;
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 24);
    ctx.fill();
    ctx.fillStyle = ANNOTATION_STYLE.worldLabel.color;
    ctx.font = `600 ${ANNOTATION_STYLE.worldLabel.fontSizePx}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [label]);

  if (!texture) return null;
  return (
    <sprite position={[0, shipLength * 0.5, 0]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}

/** 教学标注组合件：根组每帧 60Hz 直接跟随船位；航向角度变更按 15Hz 节拍更新。 */
export function TeachingAnnotations({
  positionSampler,
  headingSampler,
  targetHeadingSampler,
  shipLength,
  label,
}: TeachingAnnotationsProps) {
  const [snapshot, setSnapshot] = useState<AnnotationSnapshot | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const lastSampleRef = useRef(0);
  const lastAnglesRef = useRef<{ headingRad: number; targetHeadingRad?: number }>({
    headingRad: NaN,
    targetHeadingRad: undefined,
  });

  const marineVisualTime = useMarineVisualTime();

  useFrame((state, delta) => {
    const position = positionSampler();
    if (rootGroupRef.current) {
      rootGroupRef.current.position.set(position.x, position.y ?? 0, position.z);
    }
    const now = marineVisualTime(state, delta);
    // 共享视觉时钟回退（epoch 重置/QA seek）时同步归零采样节拍。
    if (now < lastSampleRef.current) lastSampleRef.current = 0;
    const shouldSampleAngles = lastAnglesRef.current.headingRad !== lastAnglesRef.current.headingRad
      || now - lastSampleRef.current >= RIG_SAMPLE_INTERVAL_SECONDS;
    if (!shouldSampleAngles) return;
    lastSampleRef.current = now;
    const nextHeadingRad = headingSampler();
    const nextTargetRad = targetHeadingSampler?.();
    if (
      Number.isNaN(lastAnglesRef.current.headingRad) ||
      Math.abs(nextHeadingRad - lastAnglesRef.current.headingRad) > 1e-4 ||
      nextTargetRad !== lastAnglesRef.current.targetHeadingRad
    ) {
      lastAnglesRef.current = { headingRad: nextHeadingRad, targetHeadingRad: nextTargetRad };
      setSnapshot({
        x: position.x,
        y: position.y ?? 0,
        z: position.z,
        headingRad: nextHeadingRad,
        targetHeadingRad: nextTargetRad,
      });
    }
  });

  if (!snapshot) return null;

  return (
    // marine- 前缀命名（#2118 复审）：整个教学标注组（含 WorldLabel sprite）
    // 一起从平面反射 pass 隐藏——逐子件命名会漏掉新增子件。
    <group ref={rootGroupRef} name="marine-annotations" position={[snapshot.x, snapshot.y, snapshot.z]}>
      <HeadingArc snapshot={snapshot} shipLength={shipLength} />
      <TargetCourseLine snapshot={snapshot} shipLength={shipLength} />
      <DirectionArrow snapshot={snapshot} shipLength={shipLength} />
      <WorldLabel label={label} shipLength={shipLength} />
    </group>
  );
}
