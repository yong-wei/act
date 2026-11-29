import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-2/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-2/design/4-2-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-2/design/4-2-handout.md');

describe('unit 4-2 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 20 steps, registered live diagrams, and clean student-facing copy', async () => {
    expect(isClassroom2MigratedRoute('unit-4-2-controller-selection-first-start')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-2-controller-selection-first-start-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(20);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-2-intro-video.mp4');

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
        if (mod.kind === 'content.formula') {
          const tokens = (mod.payload?.formulaLines as Array<{ tokens?: Array<{ latex?: string }> }> | undefined)?.flatMap((l) => l.tokens ?? []) ?? [];
          for (const tk of tokens) {
            expect(tk.latex ?? '').not.toMatch(/(?<!\\)\b(omega_|phi_need|deg|sim|angle|sqrt\()/);
          }
        }
      }
    }

    const allHandoutRefs = [
      '4-2-controller-frequency-characteristics',
      '4-2-controller-selection-decision-tree',
      '4-2-example-1-pi-quad',
      '4-2-example-2-lead-quad',
      '4-2-example-3-lag-quad',
      '4-2-example-4-zn-quad',
      '4-2-example-5-feedforward',
      '4-2-ship-candidates-bode',
      '4-2-ship-candidates-step-dist',
      '4-2-ship-candidates-summary',
      '4-2-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const scalarTargets: Record<string, { mp?: number; maxPeak?: number; pm?: number }> = {
      'u42-e2-ld': { mp: 6.53, pm: 63.0 },
      'u42-e4-zn': { mp: 59.17, pm: 25.2 },
      'u42-e5-on': { maxPeak: 0.04 },
      'u42-sp-ld': { mp: 4.76, pm: 63.0 },
      'u42-sp-ll': { mp: 8.26, pm: 60.83 },
      'u42-td-p': { maxPeak: 0.5865 },
      'u42-td-lag': { maxPeak: 0.5647 },
      'u42-td-pi': { maxPeak: 0.9302 },
      'u42-td-ld': { maxPeak: 0.6345 },
      'u42-td-ll': { maxPeak: 0.6511 },
    };
    const seenScalars = new Set<string>();

    for (const plotRef of [
      '4-2-controller-frequency-characteristics',
      '4-2-example-1-pi-quad',
      '4-2-example-2-lead-quad',
      '4-2-example-3-lag-quad',
      '4-2-example-4-zn-quad',
      '4-2-example-5-feedforward',
      '4-2-ship-candidates-bode',
      '4-2-ship-candidates-step-dist',
    ] as const) {
      const spec = getLiveDiagramSpec(plotRef);
      expect(spec?.kind, plotRef).toBe('live-plot');
      if (spec?.kind === 'live-plot') {
        const seen = new Map<string, string>();
        for (const panel of spec.panels) {
          for (const curve of panel.curves) {
            const key = curve.requestKey ?? curve.id;
            const serialized = JSON.stringify(curve.request);
            if (seen.has(key)) {
              expect(seen.get(key), `${plotRef}:${key}`).toBe(serialized);
            } else {
              seen.set(key, serialized);
            }
          }
          if (panel.kind === 'step' || panel.kind === 'bode-mag' || panel.kind === 'bode-phase') {
            for (const curve of panel.curves) {
              const analysis = await computeAnalysisServer(curve.request);
              if (panel.kind === 'step') {
                const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
                expect(ys.length, `${plotRef}:${curve.id}`).toBeGreaterThan(20);
                expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
                expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              } else if (panel.kind === 'bode-mag') {
                const mags = (analysis.result.magnitude?.points ?? []).map((p) => p.y);
                expect(mags.length, `${plotRef}:${curve.id}`).toBeGreaterThan(20);
                expect(Math.max(...mags), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
                expect(Math.min(...mags), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              } else {
                const phases = (analysis.result.phase?.points ?? []).map((p) => p.y);
                expect(phases.length, `${plotRef}:${curve.id}`).toBeGreaterThan(20);
              }
              const exp = scalarTargets[curve.requestKey];
              if (exp && !seenScalars.has(curve.requestKey)) {
                seenScalars.add(curve.requestKey);
                if (exp.mp !== undefined) expect(analysis.result.metrics.overshootPct).toBeCloseTo(exp.mp, 1);
                if (exp.pm !== undefined) expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(exp.pm, 0);
                if (exp.maxPeak !== undefined && panel.kind === 'step') {
                  const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
                  expect(Math.max(...ys)).toBeCloseTo(exp.maxPeak, 3);
                }
              }
            }
          }
        }
      }
    }
    expect(seenScalars.size).toBe(10);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-2', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-2-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const expectedAnswers: Record<string, string> = {
      'pre-q1': 'A',
      'pre-q2': 'A',
      'low-frequency-check': 'A',
      'low-frequency-structure': 'A',
      'mid-frequency-structure': 'A',
      'channel-compensation-structure': 'A',
      'lambda-tradeoff': 'B',
      'feedforward-value': 'A',
      'post-q1': 'A',
      'post-q2': 'A',
    };
    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    for (const [cardId, ans] of Object.entries(expectedAnswers)) {
      expect(allCards.find((c) => c.id === cardId)?.referenceAnswer, cardId).toBe(ans);
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"', '.png', '.svg', '例题 5.', '5.3']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    expect(
      studentProjection.steps.every((s) =>
        (s.interactionSpec.activityCards ?? []).every((c) => c.referenceAnswer === undefined),
      ),
    ).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
