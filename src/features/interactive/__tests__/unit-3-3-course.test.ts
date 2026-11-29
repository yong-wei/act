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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-3/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-3/design/3-3-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-3/design/3-3-handout.md');

describe('unit 3-3 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 15 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-3-root-locus-rules')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-3-root-locus-rules-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(15);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-3-intro-video.mp4');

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
      '3-3-angle-mag-geometry',
      '3-3-real-axis-parity',
      '3-3-example-01-skeleton',
      '3-3-example-02-breakaway',
      '3-3-departure-arrival-flow',
      '3-3-example-03-departure-sum',
      '3-3-nine-rules-workflow',
      '3-3-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
    }

    for (const stageRef of [
      '3-3-angle-mag-geometry',
      '3-3-example-01-skeleton',
      '3-3-example-02-breakaway',
      '3-3-departure-arrival-flow',
      '3-3-example-03-departure-sum',
      '3-3-interactive-overview',
    ]) {
      expect(mountedDiagramRefs.has(stageRef), stageRef).toBe(true);
    }

    // Overview anchorIds must resolve to parsed handout headings
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-3', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-3-interactive-overview');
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
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second']) {
      expect(studentJson).not.toContain(forbidden);
    }

    for (const s of studentProjection.steps) {
      for (const card of s.interactionSpec?.activityCards ?? []) {
        const labels = (card.options ?? []).map((o) => o.label);
        expect(labels.length, s.id).toBeGreaterThanOrEqual(4);
      }
    }
  });
});
