import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import type { SimulationModelId } from '@/lib/browser-delivery/types';
import { createFocusHighlightSession } from '../components/focus-highlight';
import type { BindingTelemetrySource } from '../components/semantic-bindings-rig';
import { VESSEL_COURSES, type VesselCourseKey } from '../experiments/course-catalog';
import { createPureCodeMarinePropulsors } from '../model-packages/marine-propulsors';
import {
  PURE_SHIP_ID_BY_LOGICAL_ID,
  loadPureCodeShip,
  setTeachingInternalsVisible,
} from '../pure-code-ships/loader';
import { prepareShipForRendering, updateProjectedShipDetail } from '../pure-code-ships/ship-render-policy';
import { composeFleetShipWorldTransform } from '../scene/annotations/component-anchor';
import { frameVesselIntro } from '../scene/camera/frame-box';
import { getVesselHullCollider } from '../scene/camera/hull-collision-bounds';
import {
  getStepDirectorScript,
  resolveDirectorShotFrame,
  resolveShipLocalWorldPoint,
} from '../scene/camera/step-director';
import { createPeriodicNoise } from '../scene/periodic-noise';
import { resolveStepVisualLinkage } from '../scene/step-visual-linkage';
import { getCapillarySlopeTexture } from '../scene/water/capillary-slope';
import { createMarineFarGeometry } from '../scene/water/marine-surface-geometry';
import { MARINE_WATER_BASE_Y, vesselWaterlineY } from '../scene/water/water-datum';

describe('seven-ship rendering contracts', () => {
  it('cancels obsolete imports without poisoning the module for the next mount', async () => {
    const pending = new AbortController();
    const cancelled = loadPureCodeShip('container', {}, pending.signal);
    pending.abort();
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });
    await expect(loadPureCodeShip('container', {}, pending.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    const current = await loadPureCodeShip('container', { qualityTier: 'low' });
    try {
      expect(current.metadata.shipId).toBe('msc-tessa');
    } finally {
      current.dispose();
    }
  });

  it.each(Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID) as SimulationModelId[])(
    '%s restores the same rigid parts and teaching state after near/far transitions',
    async (id) => {
      const assembly = await loadPureCodeShip(id, { includeTeachingInternals: true });
      try {
        prepareShipForRendering(assembly);
        const { root, registry } = assembly;
        const internal = registry.list().filter((item) => item.usageTag === 'teaching-internal');
        setTeachingInternalsVisible(assembly, false);
        const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 12000);
        camera.position.set(27, 8, -assembly.metadata.loaM / 2);
        const initial = updateProjectedShipDetail(assembly, camera, 720, 'high');
        expect(initial).toBe('high');
        const details: THREE.Object3D[] = [];
        let bounded = 0;
        root.traverseVisible((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (mesh.userData.marineDetail) details.push(mesh);
          if (mesh.userData.componentId === 'NATIONAL_FLAG' || /VLS_.*_LIDS|::swing_/.test(mesh.name)) {
            expect(mesh.frustumCulled).toBe(false);
          }
          if (!mesh.frustumCulled) return;
          const inst = mesh as THREE.InstancedMesh;
          const bound = inst.isInstancedMesh ? inst.boundingSphere : mesh.geometry.boundingSphere;
          if (
            !bound ||
            !Number.isFinite(bound.center.lengthSq()) ||
            !Number.isFinite(bound.radius) ||
            bound.radius <= 0
          ) {
            throw new Error('Invalid rigid bounds ' + mesh.name);
          }
          bounded++;
        });
        expect(bounded).toBeGreaterThan(20);
        expect(details.length).toBeGreaterThan(0);
        camera.position.z = 5000;
        const far = updateProjectedShipDetail(assembly, camera, 720, 'high', initial);
        expect(far).toBe('low');
        expect(details.every((obj) => !obj.visible)).toBe(true);
        expect(internal.every((item) => !item.object.visible)).toBe(true);
        setTeachingInternalsVisible(assembly, true);
        const inspect = updateProjectedShipDetail(assembly, camera, 720, 'high', far, true);
        expect(inspect).toBe('high');
        expect(details.every((obj) => obj.visible)).toBe(true);
        expect(internal.every((item) => item.object.visible)).toBe(true);
        camera.position.z = 0;
        expect(updateProjectedShipDetail(assembly, camera, 720, 'medium', inspect)).toBe('medium');
        expect(updateProjectedShipDetail(assembly, camera, 720, 'high', 'medium')).toBe('high');
        expect(details.every((obj) => obj.visible)).toBe(true);
      } finally {
        assembly.dispose();
      }
    },
  );

  it('preserves painted cargo, load order, marks and geometry ownership across reloads', async () => {
    const ship = await loadPureCodeShip('container');
    const disposed = new Map<THREE.BufferGeometry, number>();
    const capture = () => {
      const hash = createHash('sha256');
      let calls = 0,
        faces = 0,
        marks = 0;
      ship.root.traverseVisible((obj) => {
        if (obj.name.startsWith('Cargo.marks.')) marks += (obj as THREE.InstancedMesh).count;
        if (!obj.name.startsWith('Cargo.instances.exterior.')) return;
        const mesh = obj as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
        const geo = mesh.geometry;
        if (!disposed.has(geo)) {
          disposed.set(geo, 0);
          geo.addEventListener('dispose', () => disposed.set(geo, disposed.get(geo)! + 1));
        }
        expect(mesh.material.vertexColors).toBe(true);
        expect(mesh.material.map).toBeTruthy();
        expect(mesh.material.normalMap).toBeTruthy();
        const uv = geo.getAttribute('uv'),
          pos = geo.getAttribute('position');
        const paint = geo.getAttribute('color');
        expect(uv.count).toEqual(pos.count);
        expect(paint.count).toEqual(pos.count);
        for (const a of [pos, uv, paint])
          hash.update(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
        for (let i = 0; i < uv.count; i++) {
          const strip = (uv.getY(i) * 4) % 1;
          if (!(uv.getX(i) > 0 && uv.getX(i) < 1 && strip > 0.02 && strip < 0.98)) {
            throw new Error('Atlas bleeding into adjacent strip');
          }
        }
        calls++;
        faces += geo.getIndex()!.count / 6;
      });
      return { calls, faces, marks, digest: hash.digest('hex') };
    };
    try {
      const full = capture();
      expect(full.calls).toBe(2);
      expect(full.faces).toBeLessThan(12500);
      const focus = createFocusHighlightSession(ship.root, 'cargo-stacks');
      try {
        focus.applyPulse(0.3);
        expect(focus.entries.length).toBeGreaterThan(0);
        for (const slot of focus.entries.flatMap((entry) => entry.targets)) {
          expect(slot.mat.emissiveIntensity).toBeGreaterThan(0);
          expect(slot.mat.emissiveIntensity).toBeLessThan(0.1);
        }
      } finally {
        focus.dispose();
      }
      ship.rig.setCargoLoadRatio(0.2);
      const partial = capture();
      expect(partial.marks).toBeGreaterThan(0);
      expect(partial.marks).toBeLessThan(full.marks);
      expect(partial.faces).toBeLessThan(full.faces);
      ship.rig.setChannel('cargoLoadRatio', 1 / 3525);
      expect(capture().faces).toBe(5);
      ship.rig.applyTelemetry({ cargoLoadRatio: 0 });
      expect(capture()).toMatchObject({ calls: 0, marks: 0, faces: 0 });
      ship.setControl('cargoLoadRatio', 0.2);
      expect(capture()).toEqual(partial);
      ship.rig.applyTelemetry({ cargoLoadRatio: 1 });
      expect(capture()).toEqual(full);
      const created = disposed.size;
      ship.rig.applyTelemetry({ cargoLoadRatio: 1 });
      expect(capture()).toEqual(full);
      expect(disposed.size).toBe(created);
    } finally {
      ship.dispose();
    }
    expect([...disposed.values()].every((n) => n === 1)).toBe(true);
  });

  it('bases a loaded centreline shaft on the true water datum and preserves signed rpm at a fixed speed', async () => {
    const ship = await loadPureCodeShip('container');
    try {
      const pose = { x: 12, z: -45, headingRad: 0, speedMps: 4 };
      const input = (rpm: number): BindingTelemetrySource =>
        resolveStepVisualLinkage('container', 1, {
          speedMps: 4,
          advancing: true,
          shaftRpm: rpm,
          propPortRpm: 99,
        }).bindingPatch;
      let sim = input(60);
      ship.root.position.y = vesselWaterlineY();
      const propulsors = createPureCodeMarinePropulsors(ship.root, ship.propulsionAnchors, 15, () => sim);
      const forward = propulsors.sample(pose)[0]!;
      expect(forward.depthMeters).toBeCloseTo(9.2);
      expect(forward.activity).toBeCloseTo(0.5625);
      sim = input(0);
      expect(propulsors.sample(pose)[0]!.activity).toBe(0);
      sim = input(-60);
      const reverse = propulsors.sample(pose)[0]!;
      expect(reverse.activity).toEqual(forward.activity);
      expect(Math.abs(reverse.headingRad - forward.headingRad)).toBeCloseTo(Math.PI);
      sim = { ...sim, advancing: false };
      expect(propulsors.sample(pose)[0]!.activity).toBe(0);
      for (const heave of [-0.7, 0, 1.2]) {
        const draftOffset = 16.8 - 15.35;
        const pos = new THREE.Vector3();
        composeFleetShipWorldTransform(
          {
            position: pose,
            headingRad: Math.PI / 2,
            waterY: vesselWaterlineY(heave),
          },
          draftOffset,
          1,
          pos,
          new THREE.Quaternion(),
        );
        expect(pos.y).toBeCloseTo(MARINE_WATER_BASE_Y + heave + draftOffset);
        ship.root.position.copy(pos);
        expect(propulsors.sample(pose)[0]!.depthMeters).toBeCloseTo(9.2 - heave - draftOffset);
      }
    } finally {
      ship.dispose();
    }
  });
});

describe('marine view and surface coverage', () => {
  it('fits the intro extrema inside the live camera in portrait and landscape', () => {
    const ship = { x: 23, z: -41 };
    for (const key of Object.keys(VESSEL_COURSES) as VesselCourseKey[]) {
      const collider = getVesselHullCollider(key)!;
      for (const shot of getStepDirectorScript(key, 1)!.heroIntroShots) {
        for (const [aspect, left, right, top, bottomInset] of [
          [9 / 16, 0, 0, 0, 0.28], [412 / 560, 0, 0, 0, 0.35], [0.5, 0, 0, 0, 0.4], [16 / 9, 0, 0, 0, 0], [16 / 9, 0.3, 0.33, 0.2, 0.29],
          [16 / 9, 0, 0.33, 0.18, 0.11], [16 / 9, 0.3, 0, 0.18, 0.24],
        ] as const) {
          const heading = 1.337;
          const fov = shot.fovDeg ?? 60;
          const raw = resolveDirectorShotFrame(shot, ship, heading);
          const docks = { left, right, top, bottom: bottomInset };
          const frame = frameVesselIntro(raw, collider, ship, heading, fov, aspect, shot.waterCutaway, 1, docks);
          expect(frame.position.y, key).toBeGreaterThan(MARINE_WATER_BASE_Y);
          expect(frame.position.y, key).toBeGreaterThanOrEqual(raw.position.y - 1e-6);
          expect(frameVesselIntro(raw, collider, ship, heading, fov, aspect, shot.waterCutaway, 0, docks)).toBe(raw);
          const camera = new THREE.PerspectiveCamera(fov, aspect, 1, 50000);
          camera.position.copy(frame.position);
          camera.lookAt(frame.target);
          camera.updateMatrixWorld();
          let edge = 0;
          for (const body of collider.primitives) {
            const span =
              body.kind === 'box' ? [body.acrossMin, body.acrossMax] : [-body.halfBeamMax, body.halfBeamMax];
            for (const alongM of [body.alongMin, body.alongMax])
              for (const acrossM of span) {
                const bottom = shot.waterCutaway
                  ? body.heightMin
                  : Math.max(body.heightMin, MARINE_WATER_BASE_Y);
                for (const heightM of [bottom, body.heightMax]) {
                  const p = resolveShipLocalWorldPoint(ship, heading, { alongM, acrossM, heightM }).project(
                    camera,
                  );
                  const xInVisibleArea = (p.x - (left - right)) / (1 - left - right);
                  const yInVisibleArea = (p.y - (bottomInset - top)) / (1 - top - bottomInset);
                  edge = Math.max(edge, Math.abs(xInVisibleArea), Math.abs(yInVisibleArea));
                }
              }
          }
          expect(edge, key).toBeLessThan(0.86);
        }
      }
    }
  });

  it('tiles wind noise without seams and provides independent zero-centred optical slopes', () => {
    const sample = createPeriodicNoise(16, 17, 53.3);
    expect(sample(0.25, 0.125)).toBe(sample(-0.75, 2.125));
    expect(sample(1 - 1e-6, 0.4)).toBeCloseTo(sample(1e-6, 0.4), 7);
    const texture = getCapillarySlopeTexture();
    expect(texture).toBe(getCapillarySlopeTexture());
    expect(texture.generateMipmaps).toBe(true);
    const bytes = texture.image.data as Uint8Array;
    for (let i = 0; i < 4; i++) {
      let sum = 0,
        square = 0;
      for (let p = i; p < bytes.length; p += 4) {
        const delta = bytes[p] - 127.5;
        sum += delta;
        square += delta * delta;
      }
      expect(Math.abs(sum / (bytes.length / 4))).toBeLessThan(0.15);
      expect(Math.sqrt(square / (bytes.length / 4))).toBeGreaterThan(8);
    }
  });

  it.each([64, 128, 256])('draws the far ring once, leaving the central water domain open (%i)', (segments) => {
    const ring = createMarineFarGeometry(2048, segments);
    try {
      const pos = ring.getAttribute('position');
      const indices = ring.getIndex()!;
      const a = new THREE.Vector3(),
        b = new THREE.Vector3(),
        c = new THREE.Vector3();
      let area = 0;
      for (let i = 0; i < indices.count; i += 3) {
        a.fromBufferAttribute(pos, indices.getX(i));
        b.fromBufferAttribute(pos, indices.getX(i + 1));
        c.fromBufferAttribute(pos, indices.getX(i + 2));
        const outside = [1, -1].some((sign) =>
          ['x', 'z'].some((k) => {
            const axis = k as 'x' | 'z';
            return Math.min(sign * a[axis], sign * b[axis], sign * c[axis]) >= 1024;
          }),
        );
        if (!outside) throw Error('Triangle overlaps near sea');
        const up = b.sub(a).cross(c.sub(a)).y;
        if (up <= 0) throw Error('Reversed far sea normal');
        area += up / 2;
      }
      expect(area).toBeCloseTo(60000 ** 2 - 2048 ** 2, 0);
    } finally {
      ring.dispose();
    }
  });
});
