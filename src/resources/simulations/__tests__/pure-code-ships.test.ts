import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import { SIMULATION_MODEL_REGISTRY } from '@/lib/browser-delivery/client';
import type { SimulationModelId } from '@/lib/browser-delivery/types';
import type { BindingTelemetrySource } from '../components/semantic-bindings-rig';
import { createPureCodeMarinePropulsors } from '../model-packages/marine-propulsors';
import {
  PURE_CODE_SHIPS_VERSION,
  PURE_CODE_SHIP_MANIFESTS,
  PURE_SHIP_ID_BY_LOGICAL_ID,
  getPureCodeShipManifest,
  pureCodeShipUrl,
  loadPureCodeShip,
  setTeachingInternalsVisible,
} from '../pure-code-ships/loader';
import {
  classifyShipMeshRenderPolicy,
  isNodeShellCandidate,
  isTeachingInternalNode,
} from '../pure-code-ships/ship-mesh-policy';

const ROOT = process.cwd();
const RELEASE_DIR = path.join(ROOT, 'src/resources/simulations/pure-code-ships/v2.4.2');

function sha256File(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

describe('vendored pure-code-ships v2.4.2 integration', () => {
  it('covers all seven SimulationModelId routes and matches v2.4.2 release checksums', () => {
    const logicalIds = Object.keys(SIMULATION_MODEL_REGISTRY).sort() as SimulationModelId[];
    expect(Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID).sort()).toEqual(logicalIds);
    expect(PURE_CODE_SHIPS_VERSION).toBe('v2.4.2');
    for (const id of logicalIds as SimulationModelId[]) {
      expect(pureCodeShipUrl(id)).toBe(`pure-code://${getPureCodeShipManifest(id).metadata.shipId}@v2.4.2`);
    }

    expect(existsSync(RELEASE_DIR)).toBe(true);
    const release = JSON.parse(readFileSync(path.join(RELEASE_DIR, 'release.json'), 'utf8'));
    expect('v' + release.version).toBe(PURE_CODE_SHIPS_VERSION);
    expect(release.ships).toHaveLength(7);

    const shaLines = readFileSync(path.join(RELEASE_DIR, 'SHA256SUMS'), 'utf8')
      .split('\n')
      .filter(Boolean);
    const listed = new Map<string, string>();
    for (const line of shaLines) {
      const m = /^([0-9a-f]{64})  (.+)$/.exec(line);
      expect(m).toBeTruthy();
      listed.set(m![2], m![1]);
    }
    for (const [rel, expectedSha] of listed.entries()) {
      const abs = path.join(RELEASE_DIR, rel);
      expect(existsSync(abs), rel).toBe(true);
      expect(sha256File(abs), rel).toBe(expectedSha);
      expect(statSync(abs).size, rel).toBeGreaterThan(0);
    }

    for (const logicalId of logicalIds) {
      const manifest = getPureCodeShipManifest(logicalId);
      expect(manifest.coordinateFrame).toBe('canonical-scene-z-bow-x-port-y-up');
      expect(manifest.propulsionAnchors.length).toBeGreaterThan(0);
      expect(PURE_CODE_SHIP_MANIFESTS[PURE_SHIP_ID_BY_LOGICAL_ID[logicalId]]).toBeDefined();
    }
    expect(readdirSync(path.join(RELEASE_DIR, 'manifests')).filter((f) => f.endsWith('.json'))).toHaveLength(7);
  });

  it('instantiates all 7 pure-code ships via static literal loader switch with canonical bounds', async () => {
    const logicalIds = Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID) as SimulationModelId[];
    for (const logicalId of logicalIds) {
      const assembly = await loadPureCodeShip(logicalId, { qualityTier: 'medium' });
      try {
        assembly.root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(assembly.root);
        const manifest = getPureCodeShipManifest(logicalId);
        for (let axis = 0; axis < 3; axis += 1) {
          expect(Number.isFinite(box.min.getComponent(axis))).toBe(true);
          expect(Number.isFinite(box.max.getComponent(axis))).toBe(true);
          expect(Math.abs(box.min.getComponent(axis) - manifest.bounds.min[axis])).toBeLessThan(0.05);
          expect(Math.abs(box.max.getComponent(axis) - manifest.bounds.max[axis])).toBeLessThan(0.05);
        }
      } finally {
        assembly.dispose();
      }
    }
  }, 15000);

  it('adapts scene-space propulsionAnchors for wake emitters and respects advancing=false', async () => {
    const assembly = await loadPureCodeShip('icebreaker', { qualityTier: 'low' });
    try {
      let sim: BindingTelemetrySource = {
        rudderDeg: 0,
        speedMps: 0,
        attainedCount: 0,
        advancing: true,
        azipod: {
          P: { azimuthRad: Math.PI / 6, rpm: 120 },
          S: { azimuthRad: 0, rpm: 120 },
        },
      };
      const propulsors = createPureCodeMarinePropulsors(
        assembly.root,
        assembly.propulsionAnchors,
        12,
        () => sim,
      );
      const emitters = propulsors.sample({ x: 10, z: 20, headingRad: 0, speedMps: 0 });
      expect(emitters).toHaveLength(2);
      expect(emitters[0].activity).toBeGreaterThan(0);

      sim = { ...sim, advancing: false };
      const stopped = propulsors.sample({ x: 10, z: 20, headingRad: 0, speedMps: 0 });
      expect(stopped[0].activity).toBe(0);
      expect(stopped[1].activity).toBe(0);
    } finally {
      assembly.dispose();
    }
  });

  it('switches VersionedFleetShip and default destroyer scene exclusively to PureCodeShipScene without GLB hooks', () => {
    const fleetShipSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/components/versioned-fleet-ship.tsx'),
      'utf8',
    );
    const destroyerSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/simulations/destroyer-simulation.tsx'),
      'utf8',
    );
    expect(fleetShipSrc).toContain('PureCodeShipScene');
    expect(fleetShipSrc).not.toContain('useGLTF');
    expect(fleetShipSrc).not.toContain('FallbackGltfModel');
    expect(fleetShipSrc).not.toContain('VersionedShipModel');

    expect(destroyerSrc).toContain('PureCodeShipScene');
    expect(destroyerSrc).not.toContain('useGLTF');
    expect(destroyerSrc).not.toContain('FallbackGltfModel');
    expect(destroyerSrc).not.toContain('VersionedShipModel');
  });

  it('builds zero teaching-internal components by default across all 7 ships', async () => {
    const logicalIds = Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID) as SimulationModelId[];
    for (const logicalId of logicalIds) {
      const assembly = await loadPureCodeShip(logicalId, { qualityTier: 'medium' });
      try {
        const internals = assembly.registry
          .list()
          .filter((entry) => entry.usageTag === 'teaching-internal');
        expect(internals, `${logicalId} default build must exclude internals`).toHaveLength(0);
      } finally {
        assembly.dispose();
      }
    }
  }, 15000);

  it('gates opt-in teaching internals behind X-ray visibility, skipReflection, no shadow, and non-shell policy', async () => {
    const logicalIds = Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID) as SimulationModelId[];
    for (const logicalId of logicalIds) {
      const assembly = await loadPureCodeShip(logicalId, {
        qualityTier: 'medium',
        includeTeachingInternals: true,
      });
      try {
        const internals = assembly.registry
          .list()
          .filter((entry) => entry.usageTag === 'teaching-internal');
        expect(internals.length, `${logicalId} should register internal components`).toBeGreaterThanOrEqual(4);

        for (const entry of internals) {
          let meshCount = 0;
          entry.object.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!(obj instanceof THREE.Mesh || mesh.isMesh === true)) return;
            meshCount += 1;
            expect(isTeachingInternalNode(mesh), `${logicalId}/${entry.id}`).toBe(true);
            expect(isNodeShellCandidate(mesh), `${logicalId}/${entry.id} must not fade as shell`).toBe(false);
            expect(classifyShipMeshRenderPolicy(mesh)).toEqual({
              castShadow: false,
              skipReflection: true,
            });
          });
          expect(meshCount, `${logicalId}/${entry.id} mesh count`).toBeGreaterThan(0);
        }

        const hiddenCount = setTeachingInternalsVisible(assembly, false);
        expect(hiddenCount).toBe(internals.length);
        for (const entry of internals) {
          expect(entry.visible).toBe(false);
          expect(entry.object.visible).toBe(false);
        }

        setTeachingInternalsVisible(assembly, true);
        for (const entry of internals) {
          expect(entry.visible).toBe(true);
          expect(entry.object.visible).toBe(true);
        }
      } finally {
        assembly.dispose();
      }
    }
  }, 15000);

  it('preserves live syncFromPivots articulation inside internal drive assemblies after static batching', async () => {
    const hasNonZeroRotation = (root: THREE.Object3D): boolean => {
      let found = false;
      root.traverse((obj) => {
        if (obj === root) return;
        const mag = Math.abs(obj.rotation.x) + Math.abs(obj.rotation.y) + Math.abs(obj.rotation.z);
        if (mag > 1e-3) found = true;
      });
      return found;
    };

    const adora = await loadPureCodeShip('luxury-liner', {
      qualityTier: 'medium',
      includeTeachingInternals: true,
    });
    try {
      adora.rig.applyTelemetry({
        dtSec: 0.016,
        elapsedSec: 1.0,
        podPortDeg: 35,
        finPortDeg: 18,
      });
      const steer = adora.registry.get('internal_steering_drive');
      const stab = adora.registry.get('internal_stabilizer_drive');
      expect(steer).toBeDefined();
      expect(stab).toBeDefined();
      expect(hasNonZeroRotation(steer!.object)).toBe(true);
      expect(hasNonZeroRotation(stab!.object)).toBe(true);
    } finally {
      adora.dispose();
    }

    const destroyer = await loadPureCodeShip('destroyer', {
      qualityTier: 'medium',
      includeTeachingInternals: true,
    });
    try {
      destroyer.rig.applyTelemetry({
        dtSec: 0.016,
        elapsedSec: 1.0,
        rudderPortDeg: 25,
      });
      const steer = destroyer.registry.get('internal_steering_drive');
      expect(steer).toBeDefined();
      expect(hasNonZeroRotation(steer!.object)).toBe(true);
    } finally {
      destroyer.dispose();
    }
  }, 15000);

  it('keeps allowTeachingInternals off by default and excluded from non-simulation preview scenes', () => {
    const pureSceneSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/components/pure-code-ship-scene.tsx'),
      'utf8',
    );
    const previewSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/ship-model-preview.tsx'),
      'utf8',
    );
    const comparisonSrc = readFileSync(
      path.join(ROOT, 'src/app/simulations/fft-ocean-comparison/comparison-client.tsx'),
      'utf8',
    );
    const candidateSrc = readFileSync(
      path.join(ROOT, 'src/app/simulations/type055-model-candidate/page.tsx'),
      'utf8',
    );

    expect(pureSceneSrc).toContain('allowTeachingInternals = false');
    expect(pureSceneSrc).toContain('setTeachingInternalsVisible');
    expect(previewSrc).not.toContain('allowTeachingInternals');
    expect(previewSrc).not.toContain('includeTeachingInternals');
    expect(comparisonSrc).not.toContain('allowTeachingInternals');
    expect(comparisonSrc).not.toContain('includeTeachingInternals');
    expect(candidateSrc).not.toContain('allowTeachingInternals');
    expect(candidateSrc).not.toContain('includeTeachingInternals');
  });
});
