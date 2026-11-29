import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import { loadPureCodeShip } from '../pure-code-ships/loader';
import {
  composeFleetShipWorldTransform,
  createFinLiftSmoother,
  nedDirectionXZ,
  nedHeadingToLocalYawRad,
  resolveShipLocalNodeAnchor,
  stepFinLiftSmoother,
} from '../scene/annotations/component-anchor';

const ROOT = process.cwd();

function readSimFile(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('annotation coordinate binding helpers', () => {
  it('composeFleetShipWorldTransform matches VersionedFleetShip pose and matrix composition', () => {
    const pose = {
      position: { x: 18.5, z: -42.25 },
      headingRad: Math.PI / 3,
      waterY: 1.35,
      pitchRad: 0.04,
      rollRad: -0.09,
    };
    const outPos = new THREE.Vector3();
    const outQuat = new THREE.Quaternion();
    const outMatrix = new THREE.Matrix4();

    composeFleetShipWorldTransform(pose, 2.5, 1.25, outPos, outQuat, outMatrix);

    expect(outPos.x).toBeCloseTo(18.5, 6);
    expect(outPos.y).toBeCloseTo(3.85, 6);
    expect(outPos.z).toBeCloseTo(-42.25, 6);

    const expectedEuler = new THREE.Euler(0.04, -Math.PI / 3 + Math.PI / 2, -0.09, 'XYZ');
    const expectedQuat = new THREE.Quaternion().setFromEuler(expectedEuler);
    expect(outQuat.angleTo(expectedQuat)).toBeLessThan(1e-6);

    const expectedMatrix = new THREE.Matrix4().compose(
      outPos,
      expectedQuat,
      new THREE.Vector3(1.25, 1.25, 1.25),
    );
    for (let i = 0; i < 16; i += 1) {
      expect(outMatrix.elements[i]).toBeCloseTo(expectedMatrix.elements[i], 6);
    }
  });

  it('resolves exact local node anchors on real luxury-liner and drilling-rig assemblies across ship poses', async () => {
    const cruiseScale = 1.0;
    const cruiseAssembly = await loadPureCodeShip('luxury-liner', { qualityTier: 'medium' });
    const rigAssembly = await loadPureCodeShip('drilling-rig', { qualityTier: 'medium' });
    try {
      cruiseAssembly.root.scale.setScalar(cruiseScale);

      const shipRoot = new THREE.Group();
      shipRoot.position.set(12, 3.2, -25);
      shipRoot.rotation.set(0.05, -0.8, 0.11, 'XYZ');
      shipRoot.add(cruiseAssembly.root);

      const portFinBox = new THREE.Vector3();
      const portFinOrigin = new THREE.Vector3();
      const stbdFinBox = new THREE.Vector3();
      const propPort = new THREE.Vector3();
      const propStbd = new THREE.Vector3();

      expect(resolveShipLocalNodeAnchor(shipRoot, 'FIN_PORT_FOIL', 'box-center', [0, 0, 0], portFinBox)).toBe(true);
      expect(resolveShipLocalNodeAnchor(shipRoot, 'FIN_PORT_FOIL', 'origin', [0, 0, 0], portFinOrigin)).toBe(true);
      expect(resolveShipLocalNodeAnchor(shipRoot, 'FIN_STARBOARD_FOIL', 'box-center', [0, 0, 0], stbdFinBox)).toBe(true);
      expect(resolveShipLocalNodeAnchor(shipRoot, 'AMC_OUT_PROP_P', 'origin', [0, 0, 0], propPort)).toBe(true);
      expect(resolveShipLocalNodeAnchor(shipRoot, 'AMC_OUT_PROP_S', 'origin', [0, 0, 0], propStbd)).toBe(true);

      // FIN_*_FOIL 实际包围盒中心位于半展长 ±20.19m，而非节点原点 ±18.22m
      expect(portFinBox.x).toBeCloseTo(20.19, 1);
      expect(portFinOrigin.x).toBeCloseTo(18.22, 1);
      expect(portFinBox.y).toBeCloseTo(-5.6, 1);
      expect(portFinBox.z).toBeCloseTo(-15.25, 1);
      expect(stbdFinBox.x).toBeCloseTo(-20.19, 1);
      expect(stbdFinBox.y).toBeCloseTo(-5.6, 1);
      expect(stbdFinBox.z).toBeCloseTo(-15.25, 1);
      expect(propPort.toArray()).toEqual([
        expect.closeTo(7, 1),
        expect.closeTo(-6.55, 1),
        expect.closeTo(-134.15, 1),
      ]);
      expect(propStbd.toArray()).toEqual([
        expect.closeTo(-7, 1),
        expect.closeTo(-6.55, 1),
        expect.closeTo(-134.15, 1),
      ]);

      const rigScale = 1.0;
      rigAssembly.root.scale.setScalar(rigScale);
      const rigRoot = new THREE.Group();
      rigRoot.position.set(-10, 0, 15);
      rigRoot.rotation.set(0.02, 1.1, -0.03, 'XYZ');
      rigRoot.add(rigAssembly.root);

      const t2Pos = new THREE.Vector3();
      expect(resolveShipLocalNodeAnchor(rigRoot, 'Thruster_2_SpinPivot', 'origin', [0, 0, 0], t2Pos)).toBe(true);
      expect(t2Pos.x).toBeCloseTo(-34.8, 1);
      expect(t2Pos.y).toBeCloseTo(-21.8, 1);
      expect(t2Pos.z).toBeCloseTo(46.4, 1);

      for (let i = 1; i <= 8; i += 1) {
        const p = new THREE.Vector3();
        expect(resolveShipLocalNodeAnchor(rigRoot, `Thruster_${i}_SpinPivot`, 'origin', [0, 0, 0], p)).toBe(true);
        expect(p.y).toBeCloseTo(-21.8, 1);
      }

      const fallbackOut = new THREE.Vector3();
      expect(resolveShipLocalNodeAnchor(null, 'Missing_Node', 'origin', [1.5, -2.5, 3.5], fallbackOut)).toBe(false);
      expect(fallbackOut.toArray()).toEqual([1.5, -2.5, 3.5]);
    } finally {
      cruiseAssembly.dispose();
      rigAssembly.dispose();
    }
  });

  it('stepFinLiftSmoother applies Schmitt hysteresis, continuous zero-crossing growth, snap, and stall threshold', () => {
    const state = createFinLiftSmoother();

    // 低于 activateDeg(0.35°) 保持隐藏
    const low = stepFinLiftSmoother(state, 0.25, 1 / 60, { snap: true });
    expect(low.visible).toBe(false);
    expect(low.shaftLen).toBe(0);

    // 超过 activateDeg(0.35°) 激活并从零连续生长
    const active = stepFinLiftSmoother(state, 5.0, 1 / 60, { snap: true });
    expect(active.visible).toBe(true);
    expect(active.dirSign).toBe(1);
    expect(active.coneScale).toBe(1);
    expect(active.shaftLen).toBeGreaterThan(0.35);

    // 落入迟滞带 (0.15°, 0.35°) 内维持激活不闪烁
    const band = stepFinLiftSmoother(state, 0.22, 1 / 60, { snap: true });
    expect(band.visible).toBe(true);
    expect(band.coneScale).toBeGreaterThan(0);
    expect(band.coneScale).toBeLessThan(1);

    // 低于等于 deactivateDeg(0.15°) 关闭
    const off = stepFinLiftSmoother(state, 0.14, 1 / 60, { snap: true });
    expect(off.visible).toBe(false);

    // 低通平滑跨零切换方向不发生瞬间±突跳，且稳定收敛到负向
    let prevDeg = state.smoothedDeg;
    for (let i = 0; i < 60; i += 1) {
      const step = stepFinLiftSmoother(state, -10, 1 / 60);
      expect(state.smoothedDeg).toBeLessThanOrEqual(prevDeg + 1e-9);
      prevDeg = state.smoothedDeg;
      if (i === 59) {
        expect(step.visible).toBe(true);
        expect(step.dirSign).toBe(-1);
        expect(step.stalled).toBe(false);
      }
    }

    // 达到失速角 (>= 22.5°) 标记 stalled
    const stalled = stepFinLiftSmoother(state, 23.0, 1 / 60, { snap: true });
    expect(stalled.visible).toBe(true);
    expect(stalled.stalled).toBe(true);
  });

  it('nedDirectionXZ and nedHeadingToLocalYawRad agree across cardinal headings', () => {
    const cases: Array<[number, number, number]> = [
      [0, 1, 0],
      [Math.PI / 2, 0, 1],
      [Math.PI, -1, 0],
      [(3 * Math.PI) / 2, 0, -1],
    ];
    for (const [headingRad, expectedX, expectedZ] of cases) {
      const dir = nedDirectionXZ(headingRad);
      expect(dir.x).toBeCloseTo(expectedX, 6);
      expect(dir.z).toBeCloseTo(expectedZ, 6);

      const rotated = new THREE.Vector3(1, 0, 0).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        nedHeadingToLocalYawRad(headingRad),
      );
      expect(rotated.x).toBeCloseTo(expectedX, 6);
      expect(rotated.y).toBeCloseTo(0, 6);
      expect(rotated.z).toBeCloseTo(expectedZ, 6);
    }
  });
});

describe('7-vessel 3D annotation coordinate binding invariants', () => {
  it('enforces marine- prefix, 60Hz pose binding, and component-anchor usage across all 7 vessels and TeachingAnnotations', () => {
    const cruise = readSimFile('src/resources/simulations/simulations/cruise-simulation.tsx');
    expect(cruise).toContain("name=\"marine-cruise-force-vectors\"");
    expect(cruise).toContain("FIN_PORT_FOIL");
    expect(cruise).toContain("FIN_STARBOARD_FOIL");
    expect(cruise).toContain("AMC_OUT_PROP_P");
    expect(cruise).toContain("AMC_OUT_PROP_S");
    expect(cruise).toContain("composeFleetShipWorldTransform");
    expect(cruise).toContain("stepFinLiftSmoother");
    expect(cruise).toContain("polygonOffset");

    const drillingVectors = readSimFile('src/resources/simulations/scene/effects/drilling-thruster-vectors.tsx');
    expect(drillingVectors).toContain("name=\"marine-drilling-thruster-vectors\"");
    expect(drillingVectors).toContain("Thruster_");
    expect(drillingVectors).toContain("AzimuthPivot");
    expect(drillingVectors).toContain("composeFleetShipWorldTransform");
    expect(drillingVectors).toContain("resolveShipLocalNodeAnchor");

    const icebreaker = readSimFile('src/resources/simulations/simulations/icebreaker-simulation.tsx');
    expect(icebreaker).toContain("nedHeadingToLocalYawRad");
    expect(icebreaker).not.toContain("legacyOverlay");
    expect(icebreaker).not.toMatch(/x:\s*pos\.x\s*\+\s*Math\.sin\s*\(\s*headingRad\s*\)/);

    const lng = readSimFile('src/resources/simulations/simulations/lng-simulation.tsx');
    expect(lng).toContain("name=\"marine-lng-berth-target-ring\"");
    expect(lng).toContain("nedHeadingToLocalYawRad");
    expect(lng).toContain("liveBowDistanceRef");
    expect(lng).toContain("useFrame");

    const container = readSimFile('src/resources/simulations/simulations/container-simulation.tsx');
    expect(container).toContain("nedHeadingToLocalYawRad");
    expect(container).toContain("livePoseRef");
    expect(container).toContain("useFrame");

    const dredger = readSimFile('src/resources/simulations/simulations/dredger-simulation.tsx');
    expect(dredger).toContain("nedHeadingToLocalYawRad");
    expect(dredger).toContain("-Math.PI / 2");

    const teaching = readSimFile('src/resources/simulations/scene/annotations/teaching-annotations.tsx');
    expect(teaching).toContain("NORTH_SCENE_RAD");
    expect(teaching).toContain("name=\"marine-annotations\"");
    expect(teaching).toContain("rootGroupRef");
    expect(teaching).toContain("useFrame");
  });
});
