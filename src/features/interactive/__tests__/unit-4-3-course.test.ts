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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-3/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-3/design/4-3-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-3/design/4-3-handout.md');

describe('unit 4-3 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 19 steps, 11 registered live diagrams, verified 6th/7th-order WASM curves, and clean student-facing copy', async () => {
    expect(isClassroom2MigratedRoute('unit-4-3-initial-scheme-practice-first-validation')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-3-initial-scheme-practice-first-validation-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(19);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('4-3-intro-video.mp4');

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
      '4-3-compound-roadmap',
      '4-3-classic-compound-structure',
      '4-3-disturbance-ff-structure',
      '4-3-disturbance-ff-compare',
      '4-3-reference-ff-structure',
      '4-3-reference-ff-compare',
      '4-3-setpoint-filter-structure',
      '4-3-setpoint-filter-compare',
      '4-3-antiwindup-structure',
      '4-3-antiwindup-compare',
      '4-3-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    for (const blockRef of [
      '4-3-classic-compound-structure',
      '4-3-disturbance-ff-structure',
      '4-3-reference-ff-structure',
      '4-3-setpoint-filter-structure',
      '4-3-antiwindup-structure',
    ] as const) {
      const spec = getLiveDiagramSpec(blockRef);
      expect(spec?.kind).toBe('block-diagram');
      if (spec?.kind === 'block-diagram') {
        const mathrmText = JSON.stringify(spec).match(/\\mathrm\{[^}]*\}/g) ?? [];
        for (const m of mathrmText) {
          expect(m).not.toMatch(/[\u4e00-\u9fff]/);
        }
        for (const j of spec.junctions) {
          for (const s of j.signs ?? []) {
            expect(['+', '-']).toContain(s.sign);
          }
        }
        if (spec.reductionSteps) {
          const bIds = new Set(spec.blocks.map((b) => b.id));
          const eIds = new Set(spec.edges.map((e) => e.id));
          const jIds = new Set(spec.junctions.map((j) => j.id));
          for (const rs of spec.reductionSteps) {
            for (const id of rs.hiddenBlockIds ?? []) expect(bIds.has(id), `${blockRef}:${id}`).toBe(true);
            for (const id of rs.hiddenEdgeIds ?? []) expect(eIds.has(id), `${blockRef}:${id}`).toBe(true);
            for (const id of rs.hiddenJunctionIds ?? []) expect(jIds.has(id), `${blockRef}:${id}`).toBe(true);
          }
        }
      }
    }

    const peakTargets: Record<string, number> = {
      'u43-dy-0': 0.3256,
      'u43-dy-75': 0.1442,
      'u43-dy-100': 0.1078,
      'u43-sf-y0': 1.2945,
      'u43-sf-y1': 1.0031,
      'u43-sf-u0': 4.3046,
      'u43-sf-u1': 1.216,
    };
    const endTargets: Record<string, number> = {
      'u43-re-0': 0.0809,
      'u43-re-75': 0.0178,
    };
    const seenPeaks = new Set<string>();
    const seenEnds = new Set<string>();

    for (const plotRef of [
      '4-3-disturbance-ff-compare',
      '4-3-reference-ff-compare',
      '4-3-setpoint-filter-compare',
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
            expect(ys.length, `${plotRef}:${curve.id}`).toBeGreaterThan(50);
            expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
            expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);

            if (key in peakTargets && !seenPeaks.has(key)) {
              seenPeaks.add(key);
              expect(Math.max(...ys), key).toBeCloseTo(peakTargets[key], 3);
            }
            if (key in endTargets && !seenEnds.has(key)) {
              seenEnds.add(key);
              expect(ys[ys.length - 1], key).toBeCloseTo(endTargets[key], 3);
            }
          }
        }
      }
    }
    expect(seenPeaks.size).toBe(7);
    expect(seenEnds.size).toBe(2);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-3', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('4-3-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const expectedAnswers: Record<string, string> = {
      'q-loop': 'A',
      'q-disturbance': 'A',
      'q-time': 'D',
      'q-order': 'A',
      'main-start': 'B',
      'gap-select': 'A',
      classify: 'B',
      'derivative-match-card': 'B',
      'post-q1': 'A',
      'post-q2': 'D',
    };
    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    expect(allCards).toHaveLength(10);
    for (const [cardId, ans] of Object.entries(expectedAnswers)) {
      expect(allCards.find((c) => c.id === cardId)?.referenceAnswer, cardId).toBe(ans);
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"', '.png', '.svg', '1.338(13.91s+1)', '…']) {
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
    expect(studentJson).not.toContain('referenceAnswer');
    expect(studentJson).not.toContain('reference_answer');
    expect(studentJson).not.toContain('"explanation"');
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
