import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/1-5/interactive-manifest.json');

describe('unit 1-5 three-domain gain sweep course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 14 steps, native SVGs, and K=42 critical-crossing Rust/WASM labs', () => {
    expect(isClassroom2MigratedRoute('unit-1-5-three-domain-gain-sweep')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-1-5-three-domain-gain-sweep-v1']).toBeDefined();

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(14);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('1-5-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);
    expect(labScenes).toEqual(expect.arrayContaining(['three_domain_ship', 'routh_stability_lab']));

    const step04Topo = manifest!.steps.find((s) => s.id === 'step-04')?.modules.find((m) => m.id === 'topo-1-5');
    expect(step04Topo?.payload.diagramRef).toBe('1-5-three-order-protocol');

    const step14Fig = manifest!.steps.find((s) => s.id === 'step-14')?.modules.find((m) => m.id === 'sum-1-5-svg');
    expect(step14Fig?.payload.diagramRef).toBe('1-5-interactive-overview');

    const labPayloads = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload);
    expect(labPayloads).toHaveLength(5);
    for (const p of labPayloads) {
      expect(p.plantDenominator).toEqual([1, 7, 6, 0]);
      expect(p.settlingBandRatio).toBe(0.05);
      expect(p.timeHorizonSec).toBe(24);
    }

    const contractRaw = readFileSync(
      join(process.cwd(), 'course-content/authoring/lessons/1-5/design/1-5-interactive-contract.yaml'),
      'utf8',
    );
    expect(contractRaw).toBe(readFileSync(manifestPath, 'utf8'));

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
  });
});
