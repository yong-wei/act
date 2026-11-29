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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-1/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-1/design/3-1-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-1/design/3-1-handout.md');

describe('unit 3-1 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 15 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-1-pure-pole-stability-and-dynamics')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-1-pure-pole-stability-and-dynamics-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(15);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-1-intro-video.mp4');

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
      '3-1-stability-half-plane',
      '3-1-poles-and-modes',
      '3-1-dominant-pole-step',
      '3-1-bode-model-reduction',
      '3-1-convolution-step-impulse',
      '3-1-modal-superposition',
      '3-1-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
    }

    // Classroom manifest mounts the core visual sequence + interactive overview
    for (const stageRef of [
      '3-1-stability-half-plane',
      '3-1-poles-and-modes',
      '3-1-dominant-pole-step',
      '3-1-bode-model-reduction',
      '3-1-convolution-step-impulse',
      '3-1-interactive-overview',
    ]) {
      expect(mountedDiagramRefs.has(stageRef), stageRef).toBe(true);
    }

    // Overview anchorIds must resolve to parsed handout headings
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-1', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-1-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    // Verify handout & student projection hygiene
    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块 2', '模块 3', '模块', 'Rust', 'WASM', 'RK4']) {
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

    // No A/B/First/Second stub quizzes
    for (const s of studentProjection.steps) {
      for (const card of s.interactionSpec?.activityCards ?? []) {
        const labels = (card.options ?? []).map((o) => o.label);
        expect(labels.length, s.id).toBeGreaterThanOrEqual(4);
      }
    }

    // step-08 matches 3-1-handout prototype defaults (zeta=0.45, wn=1.79)
    const step08 = studentProjection.steps.find((s) => s.id === 'step-08')!;
    const lab08 = step08.modules.find((m) => m.kind === 'compute.panel')?.payload ?? {};
    expect(lab08.initialParams).toEqual({ zeta: 0.45, wn: 1.79 });
  });
});
