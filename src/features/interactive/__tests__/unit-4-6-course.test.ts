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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-6/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-6/design/4-6-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-6/design/4-6-handout.md');

describe('unit 4-6 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 11 steps, 9 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-4-6-fixed-structure-boundary-structural-encoding')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-6-fixed-structure-boundary-structural-encoding-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(11);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-6-intro-video.mp4');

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
      '4-6-migration-roadmap',
      '4-6-destroyer-mismatch-evidence',
      '4-6-hybrid-search-comparison',
      '4-6-hybrid-search-convergence',
      '4-6-combo-control-effects',
      '4-6-feedforward-probe',
      '4-6-ga-mechanism',
      '4-6-pso-mechanism',
      '4-6-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const matYLabels = (() => {
      const s = getLiveDiagramSpec('4-6-hybrid-search-comparison');
      return s?.kind === 'live-plot' ? (s.panels?.[0]?.curves ?? []).map((c) => c.label) : [];
    })();
    expect(matYLabels.every((lbl) => !lbl.includes('506.1') && !lbl.includes('595.6'))).toBe(true);

    const step6Refs = manifest!.steps[5]!.modules.map((m) => m.payload?.diagramRef).filter(Boolean);
    const step7Refs = manifest!.steps[6]!.modules.map((m) => m.payload?.diagramRef).filter(Boolean);
    expect(step6Refs).toContain('4-6-hybrid-search-comparison');
    expect(step7Refs).toEqual(expect.arrayContaining(['4-6-ga-mechanism', '4-6-pso-mechanism']));

    const stepTargets: Record<string, { pm?: number; maxPeak?: number }> = {
      'u46-c1-u': { maxPeak: 7.7 },
      'u46-c1-y': { pm: 60.68 },
      'u46-c2-y': { pm: 59.5 },
      'u46-c3-y': { pm: 66.19 },
      'u46-c4-y': { pm: 66.43 },
      'u46-c4-u': { maxPeak: 6.98 },
    };
    const magTargets: Record<string, number> = {
      'u46-c4-t': 0.89,
    };
    const seenSteps = new Set<string>();
    const seenMags = new Set<string>();

    for (const plotRef of ['4-6-destroyer-mismatch-evidence', '4-6-hybrid-search-comparison'] as const) {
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
                if (exp.pm !== undefined) expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(exp.pm, 1);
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
    expect(seenSteps.size).toBe(6);
    expect(seenMags.size).toBe(1);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-6', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-6-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards.find((c) => c.id === 'pre-4-6-q1')?.referenceAnswer).toBe('A');
    expect(allCards.find((c) => c.id === 'post-4-6-q1')?.referenceAnswer).toBe('A');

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
