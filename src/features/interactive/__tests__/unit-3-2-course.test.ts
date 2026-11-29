import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-2/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-2/design/3-2-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-2/design/3-2-handout.md');

describe('unit 3-2 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-2-routh-stability-boundary')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-2-routh-stability-boundary-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-2-intro-video.mp4');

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

    for (const expectedRef of [
      '3-2-pole-migration',
      '3-2-special-cases-flow',
      '3-2-step-comparison',
      '3-2-bode-magnitude',
      '3-2-parameter-range-flow',
      '3-2-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
    }

    // Overview anchorIds must resolve to parsed handout headings
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-2', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-2-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角']) {
      expect(studentJson).not.toContain(forbidden);
    }

    for (const s of studentProjection.steps) {
      for (const card of s.interactionSpec?.activityCards ?? []) {
        const labels = (card.options ?? []).map((o) => o.label);
        expect(labels.length, s.id).toBeGreaterThanOrEqual(4);
      }
    }

    // step-06 and step-09 align with unified 4th-order D(s,k)
    const step06 = studentProjection.steps.find((s) => s.id === 'step-06')!;
    const lab06 = step06.modules.find((m) => m.kind === 'compute.panel')?.payload ?? {};
    expect(lab06.plantDenominator).toEqual([1, 5, 9, 7, 2]);
    expect(lab06.initialParams).toEqual({ gain: 4.0 });

    const step09 = studentProjection.steps.find((s) => s.id === 'step-09')!;
    const lab09 = step09.modules.find((m) => m.kind === 'compute.panel')?.payload ?? {};
    expect(lab09.plantDenominator).toEqual([1, 5, 9, 7, 2]);
    expect(lab09.initialParams).toEqual({ gain: 18.0 });
  });
});
