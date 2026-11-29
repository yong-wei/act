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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-4/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-4/design/4-4-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-4/design/4-4-handout.md');

describe('unit 4-4 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 14 steps, 9 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-4-4-fixed-structure-optimization-modeling')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-4-fixed-structure-optimization-modeling-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(14);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-4-intro-video.mp4');

    const step11 = manifest!.steps.find((s) => s.id === 'step-11');
    expect(step11?.stageLayout).toBe('split-visual-explain');
    expect(step11?.layout.template).toBe('split-visual-explain');
    expect(step11?.telemetrySpec?.summaryFields ?? []).not.toContain('selectedOptions');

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
      '4-4-optimization-roadmap',
      '4-4-ship-heading-diagnosis-compare',
      '4-4-gradient-descent-path',
      '4-4-ship-heading-unconstrained-weight-compare',
      '4-4-pareto-front',
      '4-4-pareto-response-compare',
      '4-4-roll-fin-compensation-structure',
      '4-4-roll-optimization-compare',
      '4-4-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const blockSpec = getLiveDiagramSpec('4-4-roll-fin-compensation-structure');
    expect(blockSpec?.kind).toBe('block-diagram');
    if (blockSpec?.kind === 'block-diagram') {
      const mathrmText = JSON.stringify(blockSpec).match(/\\mathrm\{[^}]*\}/g) ?? [];
      for (const m of mathrmText) expect(m).not.toMatch(/[\u4e00-\u9fff]/);
      for (const j of blockSpec.junctions) {
        for (const s of j.signs ?? []) expect(['+', '-']).toContain(s.sign);
      }
      const bIds = new Set(blockSpec.blocks.map((b) => b.id));
      const eIds = new Set(blockSpec.edges.map((e) => e.id));
      for (const rs of blockSpec.reductionSteps ?? []) {
        for (const id of rs.hiddenBlockIds ?? []) expect(bIds.has(id)).toBe(true);
        for (const id of rs.hiddenEdgeIds ?? []) expect(eIds.has(id)).toBe(true);
      }
    }

    const stepTargets: Record<string, { mp?: number; maxPeak?: number }> = {
      'u44-tru-ag': { maxPeak: 25.0 },
      'u44-uy-b': { mp: 1.99 },
      'u44-uu-b': { maxPeak: 11.66 },
      'u44-pu-p1': { maxPeak: 15.36 },
      'u44-pu-p2': { maxPeak: 5.98 },
      'u44-roll-k1': { maxPeak: 0.824 },
      'u44-roll-k35': { maxPeak: 0.366 },
    };
    const magTargets: Record<string, number> = {
      'u44-roll-k1': 5.3,
      'u44-roll-k35': -1.75,
    };
    const seenSteps = new Set<string>();
    const seenMags = new Set<string>();

    for (const plotRef of [
      '4-4-ship-heading-diagnosis-compare',
      '4-4-ship-heading-unconstrained-weight-compare',
      '4-4-pareto-response-compare',
      '4-4-roll-optimization-compare',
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
              if (key in stepTargets && !seenSteps.has(key)) {
                seenSteps.add(key);
                const exp = stepTargets[key];
                if (exp.mp !== undefined) expect(analysis.result.metrics.overshootPct).toBeCloseTo(exp.mp, 1);
                if (exp.maxPeak !== undefined) expect(Math.max(...ys)).toBeCloseTo(exp.maxPeak, 1);
              }
            } else if (panel.kind === 'bode-mag') {
              const mags = (analysis.result.magnitude?.points ?? []).map((p) => p.y);
              expect(mags.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...mags), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...mags), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              if (key in magTargets && !seenMags.has(key)) {
                seenMags.add(key);
                expect(Math.max(...mags)).toBeCloseTo(magTargets[key], 1);
              }
            }
          }
        }
      }
    }
    expect(seenSteps.size).toBe(7);
    expect(seenMags.size).toBe(2);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-4', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-4-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const expectedAnswers: Record<string, string> = {
      'weight-preference': 'C',
      'pareto-meaning': 'A',
      'post-quiz-1': 'A',
      'post-quiz-2': 'A',
      'post-quiz-3': 'A',
    };
    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards).toHaveLength(5);
    for (const [cardId, ans] of Object.entries(expectedAnswers)) {
      expect(allCards.find((c) => c.id === cardId)?.referenceAnswer, cardId).toBe(ans);
    }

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
