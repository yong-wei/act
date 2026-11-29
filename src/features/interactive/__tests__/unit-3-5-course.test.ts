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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-5/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-5/design/3-5-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-5/design/3-5-handout.md');

describe('unit 3-5 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 15 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-5-zero-dynamic-improvement')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-5-zero-dynamic-improvement-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(15);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-5-intro-video.mp4');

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

    for (const handoutRef of [
      '3-5-low-order-zero-compare',
      '3-5-high-order-zero-compare',
      '3-5-pd-rate-structure',
      '3-5-pd-rate-compare',
      '3-5-pd-lead-compare',
      '3-5-nmp-compare',
      '3-5-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(handoutRef), handoutRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${handoutRef}"`);
      expect(mountedDiagramRefs.has(handoutRef), handoutRef).toBe(true);
    }

    for (const stageOnlyRef of ['3-5-four-versions-flow', '3-5-lead-freq-fingerprint']) {
      expect(getLiveDiagramSpec(stageOnlyRef), stageOnlyRef).not.toBeNull();
      expect(mountedDiagramRefs.has(stageOnlyRef), stageOnlyRef).toBe(true);
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-5', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-5-interactive-overview');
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
    const pdRateBlock = getLiveDiagramSpec('3-5-pd-rate-structure');
    expect(pdRateBlock?.kind).toBe('block-diagram');
    if (pdRateBlock?.kind === 'block-diagram') {
      const folded = resolveVisibleBlockElements(pdRateBlock, null, pdRateBlock.reductionSteps![1]!);
      expect(folded.visibleBlocks.map((b) => b.id)).toContain('rv-eq');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('p-rv');
      expect(folded.visibleBlocks.map((b) => b.id)).not.toContain('fb-kt');
    }

    const step06Lab = manifest!.steps.find((s) => s.id === 'step-06')?.modules.find((m) => m.kind === 'compute.panel');
    expect(step06Lab?.payload?.timeHorizonSec).toBe(20);

    const step10Section = parsedHandout.sections.find((s) => s.stepIds.includes('step-10'));
    expect(step10Section?.title).toContain('闭环分子零点位置');
    expect(JSON.stringify(manifest!.steps.find((s) => s.id === 'step-10'))).not.toContain('0.8');
  });
});
