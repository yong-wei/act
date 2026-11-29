import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { resolveVisibleBlockElements } from '@/features/interactive/live-diagrams/block-diagram-studio';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-7/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-7/design/3-7-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-7/design/3-7-handout.md');

describe('unit 3-7 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 17 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-7-steady-error-low-frequency-compensation')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-7-steady-error-low-frequency-compensation-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(17);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-7-intro-video.mp4');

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
      '3-7-error-dual-channel',
      '3-7-example2-structure',
      '3-7-low-frequency-compensators',
      '3-7-pi-time-domain-design',
      '3-7-lag-time-domain-design',
      '3-7-pi-frequency-design',
      '3-7-pi-pd-comparison',
      '3-7-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-7', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-7-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const ex2Block = getLiveDiagramSpec('3-7-example2-structure');
    expect(ex2Block?.kind).toBe('block-diagram');
    if (ex2Block?.kind === 'block-diagram') {
      const folded = resolveVisibleBlockElements(ex2Block, null, ex2Block.reductionSteps![1]!);
      expect(folded.visibleBlocks.map((b) => b.id)).toEqual(['ex-eq']);
      expect(folded.visibleEdges.map((e) => e.id)).toEqual(['ex-eq-r', 'ex-eq-d', 'ex-eq-out']);
      expect(folded.visibleJunctions).toHaveLength(0);
    }

    for (const plotRef of ['3-7-pi-time-domain-design', '3-7-lag-time-domain-design']) {
      const spec = getLiveDiagramSpec(plotRef);
      expect(spec?.kind).toBe('live-plot');
      if (spec?.kind === 'live-plot' && spec.engine === 'wasm-control') {
        const keys = spec.panels.flatMap((p) => p.curves.map((c) => c.requestKey));
        expect(new Set(keys).size).toBe(keys.length);
      }
    }

    const dualBlock = getLiveDiagramSpec('3-7-error-dual-channel');
    expect(dualBlock?.kind).toBe('block-diagram');
    if (dualBlock?.kind === 'block-diagram') {
      const refView = resolveVisibleBlockElements(dualBlock, null, dualBlock.reductionSteps![0]!);
      expect(refView.visibleEdges.map((e) => e.id)).not.toContain('e-d');
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second', '"plotState"']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  });
});
