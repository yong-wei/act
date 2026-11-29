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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-7/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-7/design/4-7-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-7/design/4-7-handout.md');

describe('unit 4-7 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 12 steps, 14 registered live diagrams, verified WASM curves, and anti-spoiler projection', async () => {
    expect(isClassroom2MigratedRoute('unit-4-7-destroyer-hifi-design-closure')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-7-destroyer-hifi-design-closure-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(12);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-7-intro-video.mp4');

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
      '4-7-hifi-roadmap',
      '4-7-segmented-identification-block',
      '4-7-rudder-actuator-step-id',
      '4-7-hull-yaw-step-id',
      '4-7-disturbance-step-id',
      '4-7-traditional-diagnosis-four-panel',
      '4-7-traditional-design-four-panel',
      '4-7-opt-convergence-identified',
      '4-7-opt-convergence-hifi',
      '4-7-nominal-optimized-zigzag45',
      '4-7-nominal-optimized-turning-ramp',
      '4-7-disturbance-controller-turning-ramp',
      '4-7-noise-controller-zigzag45',
      '4-7-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    // Validate segmented identification BlockDiagramSpec
    const blkSpec = getLiveDiagramSpec('4-7-segmented-identification-block');
    expect(blkSpec?.kind).toBe('block-diagram');
    if (blkSpec?.kind === 'block-diagram') {
      const blockIds = new Set(blkSpec.blocks.map((b) => b.id));
      const edgeIds = new Set(blkSpec.edges.map((e) => e.id));
      const juncIds = new Set(blkSpec.junctions.map((j) => j.id));
      for (const j of blkSpec.junctions) {
        for (const s of j.signs ?? []) {
          expect(['+', '-']).toContain(s.sign);
        }
      }
      for (const rs of blkSpec.reductionSteps ?? []) {
        for (const id of rs.hiddenBlockIds ?? []) expect(blockIds.has(id)).toBe(true);
        for (const id of rs.hiddenEdgeIds ?? []) expect(edgeIds.has(id)).toBe(true);
        for (const id of rs.hiddenJunctionIds ?? []) expect(juncIds.has(id)).toBe(true);
      }
    }

    // Validate all 5 live-plot specs with authoritative WASM server
    const verifiedSteps = new Set<string>();
    const verifiedMags = new Set<string>();
    const verifiedPhases = new Set<string>();

    for (const plotRef of [
      '4-7-rudder-actuator-step-id',
      '4-7-hull-yaw-step-id',
      '4-7-disturbance-step-id',
      '4-7-traditional-diagnosis-four-panel',
      '4-7-traditional-design-four-panel',
    ] as const) {
      const spec = getLiveDiagramSpec(plotRef);
      expect(spec?.kind, plotRef).toBe('live-plot');
      if (spec?.kind === 'live-plot') {
        const seen = new Map<string, string>();
        for (const panel of spec.panels ?? []) {
          for (const curve of panel.curves) {
            const key = curve.requestKey;
            const serialized = JSON.stringify(curve.request);
            if (seen.has(key)) {
              expect(seen.get(key), `${plotRef}:${key}`).toBe(serialized);
            } else {
              seen.set(key, serialized);
            }
            const analysis = await computeAnalysisServer(curve.request);
            if (panel.kind === 'step') {
              const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
              expect(ys.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              if (key === 'u47-pid-diag' && !verifiedSteps.has(key)) {
                verifiedSteps.add(key);
                expect(analysis.result.metrics.overshootPct).toBeCloseTo(41.55, 1);
                expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(30.06, 1);
              }
              if (key === 'u47-ltrad-step' && !verifiedSteps.has(key)) {
                verifiedSteps.add(key);
                expect(analysis.result.metrics.gainCrossoverRadPerSec).toBeCloseTo(0.04, 3);
                expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(32.48, 1);
                expect(analysis.result.metrics.gainMarginDb).toBeCloseTo(24.81, 1);
                expect(analysis.result.metrics.overshootPct).toBeCloseTo(49.5, 1);
              }
            } else if (panel.kind === 'bode-mag') {
              const mags = (analysis.result.magnitude?.points ?? []).map((p) => p.y);
              expect(mags.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...mags), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...mags), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              verifiedMags.add(key);
            } else if (panel.kind === 'bode-phase') {
              const phs = (analysis.result.phase?.points ?? []).map((p) => p.y);
              expect(phs.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...phs), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...phs), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              verifiedPhases.add(key);
            } else if (panel.kind === 'nyquist') {
              const nyqs = (analysis.result.nyquist?.positivePoints ?? analysis.result.nyquist?.points ?? []).filter(
                (p) => Number.isFinite(p.re) && Number.isFinite(p.im),
              );
              expect(nyqs.length, `${plotRef}:${curve.id}`).toBeGreaterThan(20);
            }
          }
        }
      }
    }
    expect(verifiedSteps.size).toBe(2);
    expect(verifiedMags.size).toBeGreaterThanOrEqual(2);
    expect(verifiedPhases.size).toBeGreaterThanOrEqual(2);
    expect((getLiveDiagramSpec('4-7-traditional-diagnosis-four-panel') as { panels?: unknown[] })?.panels).toHaveLength(4);
    expect((getLiveDiagramSpec('4-7-traditional-design-four-panel') as { panels?: unknown[] })?.panels).toHaveLength(4);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-7', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-7-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards.find((c) => c.id === 'time-constant-review')?.referenceAnswer).toBe('A');
    expect(allCards.find((c) => c.id === 'rudder-question')?.referenceAnswer).toBe('A');
    const hullCard = allCards.find((c) => c.id === 'hull-question');
    expect(hullCard?.referenceAnswer).toBe('A');
    expect(hullCard?.options?.[0]?.label).toContain('任务可靠');

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"', '.png', '.svg', '…']) {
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
