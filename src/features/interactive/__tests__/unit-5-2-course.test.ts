import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-2/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-2/design/5-2-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-2/design/5-2-handout.md');

describe('unit 5-2 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 18 steps, 12 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-5-2-nonlinear-analysis-entry')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-2-nonlinear-analysis-entry-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(18);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('5-2-intro-video.mp4');
    expect(manifest!.steps[2]?.bopppsStage).toBe('P1');

    const rudderBlk = getLiveDiagramSpec('5-2-ship-rudder-actuator-case');
    expect(rudderBlk?.kind).toBe('block-diagram');
    if (rudderBlk?.kind === 'block-diagram') {
      const nlX = rudderBlk.blocks.find((b) => b.id === 'b52s-nl')?.x ?? 0;
      const kX = rudderBlk.blocks.find((b) => b.id === 'b52s-k')?.x ?? 0;
      const gX = rudderBlk.blocks.find((b) => b.id === 'b52s-g')?.x ?? 0;
      expect(nlX).toBeLessThan(kX);
      expect(kX).toBeLessThan(gX);
    }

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

    const allHandoutRefs = [
      '5-2-nonlinear-roadmap',
      '5-2-nonlinear-tool-comparison',
      '5-2-phase-plane-limit-cycle',
      '5-2-static-nonlinearity-characteristics',
      '5-2-nonlinear-feedback-block',
      '5-2-small-perturbation-method',
      '5-2-negative-inverse-summary',
      '5-2-example-relay-limit-cycle',
      '5-2-example-saturation-gain-compare',
      '5-2-ship-rudder-actuator-case',
      '5-2-ship-rudder-actuator-case-sim',
      '5-2-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    for (const blkId of ['5-2-nonlinear-feedback-block', '5-2-ship-rudder-actuator-case'] as const) {
      const spec = getLiveDiagramSpec(blkId);
      expect(spec?.kind, blkId).toBe('block-diagram');
      if (spec?.kind === 'block-diagram') {
        const blockIds = new Set(spec.blocks.map((b) => b.id));
        const edgeIds = new Set(spec.edges.map((e) => e.id));
        const juncIds = new Set(spec.junctions.map((j) => j.id));
        for (const j of spec.junctions) {
          for (const s of j.signs ?? []) expect(['+', '-']).toContain(s.sign);
        }
        for (const rs of spec.reductionSteps ?? []) {
          for (const id of rs.hiddenBlockIds ?? []) expect(blockIds.has(id)).toBe(true);
          for (const id of rs.hiddenEdgeIds ?? []) expect(edgeIds.has(id)).toBe(true);
          for (const id of rs.hiddenJunctionIds ?? []) expect(juncIds.has(id)).toBe(true);
        }
      }
    }

    const seenKeys = new Map<string, string>();
    const wcgChecked = new Set<string>();
    for (const plotRef of [
      '5-2-example-relay-limit-cycle',
      '5-2-example-saturation-gain-compare',
      '5-2-ship-rudder-actuator-case-sim',
    ] as const) {
      const spec = getLiveDiagramSpec(plotRef);
      expect(spec?.kind, plotRef).toBe('live-plot');
      if (spec?.kind === 'live-plot') {
        for (const panel of spec.panels ?? []) {
          for (const curve of panel.curves) {
            const key = curve.requestKey;
            const serialized = JSON.stringify(curve.request);
            if (seenKeys.has(key)) {
              expect(seenKeys.get(key), `${plotRef}:${key}`).toBe(serialized);
            } else {
              seenKeys.set(key, serialized);
            }
            const analysis = await computeAnalysisServer(curve.request);
            if (panel.kind === 'bode-mag') {
              const mags = (analysis.result.magnitude?.points ?? []).map((p) => p.y);
              expect(mags.length).toBeGreaterThan(40);
              expect(Math.max(...mags), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...mags), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
            } else if (panel.kind === 'bode-phase') {
              const phs = (analysis.result.phase?.points ?? []).map((p) => p.y);
              expect(phs.length).toBeGreaterThan(40);
              expect(Math.max(...phs), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...phs), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              if (key === 'u52-ex1' && !wcgChecked.has(key)) {
                expect(analysis.result.metrics.phaseCrossoverRadPerSec).toBeCloseTo(2.0, 2);
                wcgChecked.add(key);
              }
            } else if (panel.kind === 'nyquist') {
              const pts = (analysis.result.nyquist?.positivePoints ?? analysis.result.nyquist?.points ?? []).filter(
                (p) => Number.isFinite(p.re) && Number.isFinite(p.im),
              );
              expect(pts.length, `${plotRef}:${curve.id}`).toBeGreaterThan(20);
              if ((key === 'u52-sat-k4' || key === 'u52-sat-k9' || key === 'u52-dz-k5' || key === 'u52-dz-k10') && !wcgChecked.has(key)) {
                expect(analysis.result.metrics.phaseCrossoverRadPerSec).toBeCloseTo(Math.sqrt(5), 2);
                wcgChecked.add(key);
              }
            }
          }
        }
      }
    }
    expect(wcgChecked.size).toBe(5);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-2', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('5-2-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards.find((c) => c.id === 'state-point')?.referenceAnswer).toBe('A');
    expect(allCards.find((c) => c.id === 'intersection-check')?.referenceAnswer).toBe('A');

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"', '.png', '.svg', '…', 'RK4']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('referenceAnswer');
    expect(studentJson).not.toContain('reference_answer');
    expect(studentJson).not.toContain('"explanation"');
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
