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
  PURE_CODE_SHIP_MANIFESTS,
  PURE_SHIP_ID_BY_LOGICAL_ID,
  getPureCodeShipManifest,
  loadPureCodeShip,
} from '../pure-code-ships/loader';

const ROOT = process.cwd();
const RELEASE_DIR = path.join(ROOT, 'src/resources/simulations/pure-code-ships/v2.0.0');

function sha256File(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

describe('vendored pure-code-ships v2.0.0 integration', () => {
  it('covers all seven SimulationModelId routes and matches v2.0.0 release checksums', () => {
    const logicalIds = Object.keys(SIMULATION_MODEL_REGISTRY).sort() as SimulationModelId[];
    expect(Object.keys(PURE_SHIP_ID_BY_LOGICAL_ID).sort()).toEqual(logicalIds);

    expect(existsSync(RELEASE_DIR)).toBe(true);
    const release = JSON.parse(readFileSync(path.join(RELEASE_DIR, 'release.json'), 'utf8'));
    expect(release.version).toBe('2.0.0');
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
});
