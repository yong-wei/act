import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { resolveVisibleBlockElements } from '@/features/interactive/live-diagrams/block-diagram-studio';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-1/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-1/design/4-1-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-1/design/4-1-handout.md');

describe('unit 4-1 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, registered live diagrams, and clean student-facing copy', async () => {
    expect(isClassroom2MigratedRoute('unit-4-1-design-task-expression')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-1-design-task-expression-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-1-intro-video.mp4');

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
      '4-1-design-bridge',
      '4-1-ship-heading-block',
      '4-1-ship-heading-quad',
      '4-1-platform-pitch-block',
      '4-1-platform-pitch-quad',
      '4-1-case-compare-summary',
      '4-1-indicator-role-matrix',
      '4-1-task-card-template',
      '4-1-region-layering',
      '4-1-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    for (const ref of ['4-1-ship-heading-block', '4-1-platform-pitch-block'] as const) {
      const spec = getLiveDiagramSpec(ref);
      expect(spec?.kind, ref).toBe('block-diagram');
      if (spec?.kind === 'block-diagram') {
        expect(JSON.stringify(spec.junctions ?? [])).not.toContain('−');
        for (const red of spec.reductionSteps ?? []) {
          const res = resolveVisibleBlockElements(spec, null, red);
          expect(res.visibleBlocks.length).toBeGreaterThan(0);
          if (ref === '4-1-platform-pitch-block' && red.id === 'pb-eq') {
            expect(res.visibleBlocks.map((b) => b.id)).toEqual(['pb-eq-blk']);
            expect(res.visibleEdges.map((e) => e.id)).toEqual(['epb-r', 'epb-fb', 'epb-eq1', 'epb-eq2']);
          }
        }
      }
    }

    const expectedScalars: Record<string, { mp: number; ts: number; pm: number }> = {
      'u41-lh-160': { mp: 31.95, ts: 83.29, pm: 37.43 },
      'u41-5pp-2': { mp: 37.49, ts: 0.174, pm: 39.68 },
      'u41-02pp-2': { mp: 20.03, ts: 1.918, pm: 49.0 },
    };
    const checkedKeys = new Set<string>();

    for (const plotRef of ['4-1-ship-heading-quad', '4-1-platform-pitch-quad'] as const) {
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
          if (panel.kind === 'step') {
            for (const curve of panel.curves) {
              const analysis = await computeAnalysisServer(curve.request);
              const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
              expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1]);
              expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0]);
              const exp = expectedScalars[curve.requestKey];
              if (exp && !checkedKeys.has(curve.requestKey)) {
                checkedKeys.add(curve.requestKey);
                expect(analysis.result.metrics.overshootPct).toBeCloseTo(exp.mp, 1);
                expect(analysis.result.metrics.settlingTimeSec).toBeCloseTo(exp.ts, 1);
                expect(analysis.result.metrics.phaseMarginDeg).toBeCloseTo(exp.pm, 1);
              }
            }
          }
        }
      }
    }
    expect(checkedKeys.size).toBe(3);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-1', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-1-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const expectedAnswers: Record<string, string> = {
      'pretest-q1': 'B',
      'pretest-q2': 'B',
      'pretest-q3': 'B',
      'layer-judgement': 'B',
      'misconception-judge': 'C',
      'post-q1': 'B',
      'post-q2': 'B',
      'post-q3': 'B',
    };
    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    for (const [cardId, ans] of Object.entries(expectedAnswers)) {
      expect(allCards.find((c) => c.id === cardId)?.referenceAnswer, cardId).toBe(ans);
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"', '.png', '.svg']) {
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
  });
});
