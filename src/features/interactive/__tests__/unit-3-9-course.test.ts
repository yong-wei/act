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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-9/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-9/design/3-9-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-9/design/3-9-handout.md');

describe('unit 3-9 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 11 steps, registered live diagrams, and clean student-facing copy', async () => {
    expect(isClassroom2MigratedRoute('unit-3-9-cross-domain-mapping-lab')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-9-cross-domain-mapping-lab-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(11);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-9-intro-video.mp4');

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
      '3-9-six-schemes-map',
      '3-9-baseline-quad',
      '3-9-zero-line-quad',
      '3-9-integral-weak-quad',
      '3-9-integral-strong-quad',
      '3-9-integral-corrected-quad',
      '3-9-lag-quad',
      '3-9-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
    }

    for (const classroomRef of [
      '3-9-six-schemes-map',
      '3-9-zero-line-quad',
      '3-9-baseline-quad',
      '3-9-integral-corrected-quad',
      '3-9-lag-quad',
      '3-9-interactive-overview',
    ]) {
      expect(mountedDiagramRefs.has(classroomRef), classroomRef).toBe(true);
    }

    for (const plotRef of [
      '3-9-baseline-quad',
      '3-9-zero-line-quad',
      '3-9-integral-weak-quad',
      '3-9-integral-strong-quad',
      '3-9-integral-corrected-quad',
      '3-9-lag-quad',
    ]) {
      const spec = getLiveDiagramSpec(plotRef);
      expect(spec?.kind, plotRef).toBe('live-plot');
      if (spec?.kind === 'live-plot') {
        const seenRequests = new Map<string, string>();
        for (const panel of spec.panels) {
          for (const curve of panel.curves) {
            const key = curve.requestKey ?? curve.id;
            const serialized = JSON.stringify(curve.request);
            if (seenRequests.has(key)) {
              expect(seenRequests.get(key), `${plotRef}:${key}`).toBe(serialized);
            } else {
              seenRequests.set(key, serialized);
            }
          }
        }
        // Ramp panels (yLabel contains ramp) must cover peaks up to 10 without clipping
        const rampPanel = spec.panels.find((p) => p.yLabel?.includes('ramp'));
        if (rampPanel) {
          expect(rampPanel.yRange[1], plotRef).toBeGreaterThanOrEqual(10);
          for (const c of rampPanel.curves) {
            const analysis = await computeAnalysisServer(c.request);
            const pts = analysis.result.stepResponse?.points ?? [];
            expect(pts.length, `${plotRef}:${c.id}`).toBeGreaterThan(20);
            const ys = pts.map((pt) => pt.y);
            expect(Math.max(...ys), `${plotRef}:${c.id} peak`).toBeLessThanOrEqual(rampPanel.yRange[1]);
          }
        }
      }
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-9', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-9-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const step03Cards = manifest!.steps.find((s) => s.id === 'step-03')?.interactionSpec.activityCards ?? [];
    for (const qId of ['q1', 'q2', 'q3']) {
      expect(step03Cards.find((c) => c.id === qId)?.referenceAnswer, qId).toBe('B');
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
