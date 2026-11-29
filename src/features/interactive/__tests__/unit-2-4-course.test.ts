import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/2-4/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/2-4/design/2-4-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/2-4/design/2-4-handout.md');

describe('unit 2-4 Nyquist & margin entry course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 17 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-2-4-nyquist-margin-entry')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-2-4-nyquist-margin-entry-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(17);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-4-intro-video.mp4');

    const mountedDiagramRefs = new Set<string>();
    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      for (const mod of step.modules) {
        const ref = mod.payload?.diagramRef;
        if (typeof ref === 'string') {
          expect(getLiveDiagramSpec(ref), `${step.id} missing diagramRef ${ref}`).not.toBeNull();
          mountedDiagramRefs.add(ref);
        }
      }
    }

    for (const expectedRef of [
      '2-4-bode-nyquist-consistency',
      '2-4-first-order-nyquist',
      '2-4-pure-pole-nyquist',
      '2-4-dual-sketch-checklist',
      '2-4-nyquist-gain-scaling',
      '2-4-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
    }

    const purePoles = getLiveDiagramSpec('2-4-pure-pole-nyquist');
    expect(purePoles?.kind).toBe('live-plot');
    if (purePoles?.kind === 'live-plot') {
      expect(purePoles.panels[0]?.curves[2]?.request.plant.denominator).toEqual([0.1, 0.8, 1.7, 1]);
    }

    const overview = getLiveDiagramSpec('2-4-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards[1]?.formulaLatex).toBe('\\varphi(\\infty)=-90^\\circ(n-m)');
    }

    // Check handout & student projection hygiene (no static markdown images, no Rust/WASM, no 模块)
    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块 2', '模块 3', '下模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', '下模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', 'G_m', '左上角']) {
      expect(studentJson).not.toContain(forbidden);
    }

    // Also guard raw manifest (teacher notes/beats included) against stale boilerplate
    for (const forbidden of ['核心视角', '工程落地', '左上角', 'G_m']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    // No A/B/First/Second stub quizzes
    for (const s of studentProjection.steps) {
      for (const card of s.interactionSpec?.activityCards ?? []) {
        const labels = (card.options ?? []).map((o) => o.label);
        expect(labels).not.toEqual(['A', 'B']);
        expect(labels).not.toEqual(['A', 'B', 'C']);
        expect(labels).not.toEqual(['First', 'Second']);
        expect(labels.length, s.id).toBeGreaterThanOrEqual(4);
      }
    }

    // step-08 dual sliders (K & T, no plantDenominator) and step-10 example 2 lab config
    const step08 = studentProjection.steps.find((s) => s.id === 'step-08')!;
    expect(step08.interactionSpec?.interactionKind).toBe('parameter_slider');
    expect(step08.interactionSpec?.activityCards ?? []).toHaveLength(0);
    const lab08 = step08.modules.find((m) => m.kind === 'compute.panel')?.payload ?? {};
    expect(lab08.showNyquist).toBe(true);
    expect(lab08.plantDenominator).toBeUndefined();

    const step09 = studentProjection.steps.find((s) => s.id === 'step-09')!;
    expect(step09.interactionSpec?.interactionKind).toBe('none');
    expect(step09.interactionSpec?.activityCards ?? []).toHaveLength(0);

    const step10 = studentProjection.steps.find((s) => s.id === 'step-10')!;
    const lab10 = step10.modules.find((m) => m.kind === 'compute.panel')?.payload ?? {};
    expect(lab10.showNyquist).toBe(true);
    expect(lab10.plantNumerator).toEqual([1]);
    expect(lab10.plantDenominator).toEqual([0.1, 0.7, 1, 0]);
    expect(lab10.initialParams).toEqual({ gain: 4.0 });
    expect(lab10.gainRange).toEqual([0.5, 7.0, 0.5]);
    expect(lab10.settlingBandRatio).toBe(0.05);
    expect(lab10.timeHorizonSec).toBe(14);
    for (const beat of step10.beats ?? []) {
      const overrideGain = (beat as { plotState?: { gain?: number } }).plotState?.gain;
      if (overrideGain !== undefined) {
        expect(overrideGain).toBe(4.0);
      }
    }
  });
});
