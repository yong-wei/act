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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-1/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-1/design/5-1-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-1/design/5-1-handout.md');

describe('unit 5-1 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 14 steps, 10 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-5-1-linear-backbone-boundaries')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-1-linear-backbone-boundaries-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(14);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('5-1-intro-video.mp4');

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
      '5-1-boundary-roadmap',
      '5-1-boundary-overview',
      '5-1-boundary-static-characteristics',
      '5-1-local-linearization-smooth',
      '5-1-local-linearization-relay',
      '5-1-saturation-response-compare',
      '5-1-deadzone-feedback-compare',
      '5-1-relay-hysteresis-feedback-compare',
      '5-1-rate-limit-feedback-compare',
      '5-1-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const seenKeys = new Map<string, string>();
    let checkedRelay02Mag = false;
    let checkedDzFinal = false;

    for (const plotRef of [
      '5-1-local-linearization-smooth',
      '5-1-local-linearization-relay',
      '5-1-saturation-response-compare',
      '5-1-deadzone-feedback-compare',
      '5-1-rate-limit-feedback-compare',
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
            if (panel.kind === 'step') {
              const ys = (analysis.result.stepResponse?.points ?? []).map((p) => p.y);
              expect(ys.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...ys), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...ys), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              if (key === 'u51-dz-nl') {
                expect(ys[ys.length - 1]).toBeCloseTo(0.0133, 3);
                checkedDzFinal = true;
              }
            } else if (panel.kind === 'bode-mag') {
              const pts = analysis.result.magnitude?.points ?? [];
              const mags = pts.map((p) => p.y);
              expect(mags.length, `${plotRef}:${curve.id}`).toBeGreaterThan(40);
              expect(Math.max(...mags), `${plotRef}:${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
              expect(Math.min(...mags), `${plotRef}:${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
              if (key === 'u51-rel-02') {
                const ptAt01 = pts.reduce((best, p) => (Math.abs(p.x - 0.1) < Math.abs(best.x - 0.1) ? p : best), pts[0]!);
                expect(ptAt01.y).toBeCloseTo(15.91, 1);
                checkedRelay02Mag = true;
              }
              if (key === 'u51-gtanh-bode') {
                expect(Math.max(...mags)).toBeCloseTo(-2.48, 1);
              }
            }
          }
        }
      }
    }
    expect(checkedRelay02Mag).toBe(true);
    expect(checkedDzFinal).toBe(true);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-1', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('5-1-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    const modelRange = allCards.find((c) => c.id === 'model-range');
    expect(modelRange?.referenceAnswer).toBe('A');
    expect(modelRange?.options?.find((o) => o.value === 'A')?.label).toContain('不能');
    const paramReuse = allCards.find((c) => c.id === 'parameter-reuse');
    expect(paramReuse?.referenceAnswer).toBe('A');
    expect(paramReuse?.options?.find((o) => o.value === 'A')?.label).toContain('不宜');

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
