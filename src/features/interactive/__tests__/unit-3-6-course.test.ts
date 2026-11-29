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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-6/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-6/design/3-6-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-6/design/3-6-handout.md');

describe('unit 3-6 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 15 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-6-zero-design-workshop')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-6-zero-design-workshop-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(15);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-6-intro-video.mp4');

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
      '3-6-design-map',
      '3-6-pd-design',
      '3-6-pd-rate-structure',
      '3-6-rate-feedback-design',
      '3-6-lead-design',
      '3-6-pd-frequency-design',
      '3-6-rhp-boundary',
      '3-6-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-6', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-6-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const pdRateBlock = getLiveDiagramSpec('3-6-pd-rate-structure');
    expect(pdRateBlock?.kind).toBe('block-diagram');
    if (pdRateBlock?.kind === 'block-diagram') {
      const folded = resolveVisibleBlockElements(pdRateBlock, null, pdRateBlock.reductionSteps![1]!);
      expect(folded.visibleBlocks.map((b) => b.id)).toContain('b-eq');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('b-p2');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('b-kt');
    }

    const step07Lab = manifest!.steps.find((s) => s.id === 'step-07')?.modules.find((m) => m.kind === 'compute.panel');
    expect(step07Lab?.payload?.plantNumerator).toEqual([4]);
    expect(step07Lab?.payload?.plantDenominator).toEqual([1, 0.8, 0]);
    expect(step07Lab?.payload?.initialParams).toEqual({ kp: 1.0, ki: 0.0, kd: 0.35 });

    const step11Lab = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.kind === 'compute.panel');
    expect(step11Lab?.payload?.plantNumerator).toEqual([4]);
    expect(step11Lab?.payload?.plantDenominator).toEqual([1, 0.8, 0]);
    expect(step11Lab?.payload?.initialParams).toEqual({ gain: 1.0, tau: 0.75, alpha: 0.20 });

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

    // Dual-review regression checks: step-04 pretest & step-15 posttest activity cards + clean beats
    const step04 = manifest!.steps.find((s) => s.id === 'step-04');
    expect(step04?.interactionSpec.activityCards.length).toBeGreaterThanOrEqual(3);
    expect(step04?.interactionSpec.activityCards.some((c) => c.referenceAnswer === 'root-region')).toBe(true);

    const step15 = manifest!.steps.find((s) => s.id === 'step-15');
    expect(step15?.interactionSpec.activityCards.length).toBeGreaterThanOrEqual(3);
    expect(step15?.interactionSpec.activityCards.some((c) => c.referenceAnswer === 'same-goal')).toBe(true);

    expect(rawManifest).not.toContain('"plotState"');
  });
});
