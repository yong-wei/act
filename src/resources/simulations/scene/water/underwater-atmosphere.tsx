'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const BUBBLE_COUNT = 96;
const UNDERWATER_FOG_COLOR = 0x0c3a50;

/**
 * 水下潜镜氛围驱动器：
 * - 当相机进入水下（camera.position.y < -0.15）时，无损切换为深青色水下雾效并显示围绕目标的气泡微流；
 * - 升出水面或组件卸载时完整恢复原环境雾并释放 GPU 资源。
 */
export function UnderwaterAtmosphere({
  subjectPositionSampler,
  radiusM = 90,
}: {
  readonly subjectPositionSampler: () => { readonly x: number; readonly z: number };
  readonly radiusM?: number;
}) {
  const { camera, scene } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const savedFogRef = useRef<THREE.Fog | THREE.FogExp2 | null>(null);
  const underwaterFogRef = useRef<THREE.Fog | null>(null);
  const underwaterActiveRef = useRef(false);
  const clockRef = useRef(0);

  const { geometry, material, seeds, dummy } = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.32, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbfefff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const list = Array.from({ length: BUBBLE_COUNT }, (_, idx) => {
      const s1 = Math.sin(idx * 12.9898) * 43758.5453;
      const s2 = Math.sin((idx + 37) * 78.233) * 19341.123;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const angle = r1 * Math.PI * 2;
      const radial = 0.2 + 0.8 * r2;
      const speed = 1.6 + (idx % 5) * 0.45;
      const scale = 0.55 + (idx % 4) * 0.25;
      const phase = (idx * 0.37) % 1;
      return { angle, radial, speed, scale, phase };
    });
    return {
      geometry: geo,
      material: mat,
      seeds: list,
      dummy: new THREE.Object3D(),
    };
  }, []);

  useEffect(() => {
    underwaterFogRef.current = new THREE.Fog(UNDERWATER_FOG_COLOR, 36, 540);
    return () => {
      if (underwaterActiveRef.current) {
        scene.fog = savedFogRef.current;
        underwaterActiveRef.current = false;
      }
      underwaterFogRef.current = null;
      geometry.dispose();
      material.dispose();
    };
  }, [scene, geometry, material]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.1);
    clockRef.current += dt;
    const isUnderwater = camera.position.y < -0.15;

    if (isUnderwater && !underwaterActiveRef.current) {
      savedFogRef.current = scene.fog;
      scene.fog = underwaterFogRef.current;
      underwaterActiveRef.current = true;
    } else if (!isUnderwater && underwaterActiveRef.current) {
      scene.fog = savedFogRef.current;
      underwaterActiveRef.current = false;
    }

    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.visible = isUnderwater;
    if (!isUnderwater) return;

    const center = subjectPositionSampler();
    const depthSpan = 34;
    for (let i = 0; i < BUBBLE_COUNT; i += 1) {
      const seed = seeds[i];
      const yCycle = ((seed.phase + (clockRef.current * seed.speed) / depthSpan) % 1) * depthSpan;
      const r = seed.radial * radiusM;
      const wobbleX = Math.sin(clockRef.current * 1.6 + i) * 0.6;
      const wobbleZ = Math.cos(clockRef.current * 1.3 + i * 0.7) * 0.6;
      dummy.position.set(
        center.x + Math.cos(seed.angle) * r + wobbleX,
        -depthSpan + yCycle - 0.6,
        center.z + Math.sin(seed.angle) * r + wobbleZ,
      );
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="marine-underwater-bubbles"
      args={[geometry, material, BUBBLE_COUNT]}
      frustumCulled={false}
      visible={false}
    />
  );
}
