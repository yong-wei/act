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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-5/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-5/design/4-5-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-5/design/4-5-handout.md');

describe('unit 4-5 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 7 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-4-5-constraint-aware-parameter-optimization')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-5-constraint-aware-parameter-optimization-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-5-intro-video.mp4');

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
      '4-5-constraint-roadmap',
      '4-5-ship-heading-unconstrained-failure-compare',
      '4-5-ship-heading-same-weight-constraint-compare',
      '4-5-weight-sweep-constrained-summary',
      '4-5-ship-heading-pid-vs-leadlag-compare',
      '4-5-ship-heading-constraint-closure-compare',
      '4-5-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const stepTargets: Record<string, { mp?: number; pm?: number; maxPeak?: number }> = {
      'u45-cu-u': { maxPeak: 25.0 },
      'u45-uncb-u': { maxPeak: 9.9 },
      'u45-bc-y': { mp: 1.82, pm: 67.69 },
      'u45-bc-u': { maxPeak: 7.0 },
      'u45-cc-u': { maxPeak: 4.83 },
      'u45-pid-y400': { mp: 8.39, pm: 70.61 },
      'u45-pid-u': { maxPeak: 6.73 },
    };
    const seenTargets = new Set<string>();

    for (const plotRef of [
      '4-5-ship-heading-unconstrained-failure-compare',
      '4-5-ship-heading-same-weight-constraint-compare',
      '4-5-weight-sweep-constrained-summary',
      '4-5-ship-heading-pid-vs-leadlag-compare',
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
            const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
            expect(ys.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
            expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
            expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
            if (key in stepTargets && !seenTargets.has(key)) {
              seenTargets.add(key);
              const exp = stepTargets[key];
              if (exp.mp !== undefined) expect(analysis.result.metrics.overshootPct).toBeCloseTo(exp.mp, 1);
              if (exp.pm !== undefined) expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(exp.pm, 1);
              if (exp.maxPeak !== undefined) expect(Math.max(...ys)).toBeCloseTo(exp.maxPeak, 1);
            }
          }
        }
      }
    }
    expect(seenTargets.size).toBe(7);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-5', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-5-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards.find((c) => c.id === 'post-4-5-q1')?.referenceAnswer).toBe('A');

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
