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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-4/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-4/design/3-4-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-4/design/3-4-handout.md');

describe('unit 3-4 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 16 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-4-root-locus-reading-validation')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-4-root-locus-reading-validation-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(16);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-4-intro-video.mp4');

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
      '3-4-root-locus-summary',
      '3-4-root-locus-keynodes',
      '3-4-reference-b-window',
      '3-4-gain-conversion-flow',
      '3-4-step-compare',
      '3-4-bode-compare',
      '3-4-turning-track-compare',
      '3-4-local-feedback-block',
      '3-4-generalized-root-locus',
      '3-4-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-4', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-4-interactive-overview');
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
    for (const forbidden of ['模块', '核心视角', '工程落地', '左上角', 'First', 'Second']) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }

    // Dual-review regression checks
    const summaryPlot = getLiveDiagramSpec('3-4-root-locus-summary');
    expect(summaryPlot?.kind).toBe('live-plot');
    if (summaryPlot?.kind === 'live-plot' && summaryPlot.engine === 'wasm-control') {
      const gains = summaryPlot.panels[0].curves.map((c) => c.request.rootLocus?.currentGain);
      expect(gains).toEqual([0.2, 0.6064, 20]);
    }
    const convFlow = getLiveDiagramSpec('3-4-gain-conversion-flow');
    expect(JSON.stringify(convFlow)).not.toContain('k=0.48');

    const step03 = manifest!.steps.find((s) => s.id === 'step-03');
    const step03OptA = step03?.interactionSpec?.activityCards[0]?.options?.[0]?.label ?? '';
    expect(step03OptA).toContain('88.4%');
    expect(step03OptA).not.toContain('89.2%');

    const fbBlock = getLiveDiagramSpec('3-4-local-feedback-block');
    expect(fbBlock?.kind).toBe('block-diagram');
    if (fbBlock?.kind === 'block-diagram') {
      const folded = resolveVisibleBlockElements(fbBlock, null, fbBlock.reductionSteps![1]!);
      expect(folded.visibleBlocks.map((b) => b.id)).toContain('g1eq');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('g1');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('fb-a');
    }
  });
});
