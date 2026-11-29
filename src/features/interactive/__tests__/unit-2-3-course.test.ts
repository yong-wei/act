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

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-3/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-3/design/2-3-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-3/design/2-3-handout.md');

describe('unit 2-3 frequency response & Bode intro course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 17 steps, live diagrams, real quiz options, and byte-identical contract', () => {
    expect(isClassroom2MigratedRoute('unit-2-3-frequency-response-bode-intro')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-2-3-frequency-response-bode-intro-v1']).toBeDefined();

    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(17);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-3-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
      for (const mod of step.modules) {
        const ref = mod.payload?.diagramRef;
        if (typeof ref === 'string') {
          expect(getLiveDiagramSpec(ref), `${step.id}:${ref}`).not.toBeNull();
        }
      }
      for (const card of step.interactionSpec.activityCards) {
        const labels = card.options?.map((o) => o.label) ?? [];
        expect(labels).not.toEqual(['A', 'B']);
        expect(labels).not.toEqual(['A', 'B', 'C']);
        expect(labels).not.toContain('First');
        expect(labels).not.toContain('Second');
        expect(labels.length, `${step.id}:${card.id}`).toBeGreaterThanOrEqual(2);
        for (const label of labels) {
          expect(label.trim().length, `${step.id}:${card.id}`).toBeGreaterThan(2);
        }
      }
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/\.(?:png|svg|jpg|webp)/i);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toMatch(/\b(Rust|WASM|RK4)\b/i);
    expect(studentJson).not.toContain('Nyquist 判据');

    // Align step-12 & step-15 Bode labs with handout labs
    const step12Lab = manifest!.steps.find((s) => s.id === 'step-12')?.modules.find((m) => m.id === 'step-12-lab');
    expect(step12Lab?.payload).toMatchObject({
      scene: 'bode_nyquist_lab',
      initialParams: { gain: 1.0, T: 1.0 },
      config: { gainRange: [0.5, 5.0, 0.5], settlingBandRatio: 0.05, timeHorizonSec: 14 },
    });

    const step12 = manifest!.steps.find((s) => s.id === 'step-12');
    expect(step12?.interactionSpec.activityCards).toHaveLength(0);

    const step15 = manifest!.steps.find((s) => s.id === 'step-15');
    expect(step15?.interactionSpec.studentTask).not.toContain('-40');
    expect(step15?.interactionSpec.studentTask).not.toContain('-60');
    const step15Lab = step15?.modules.find((m) => m.id === 'step-15-lab');
    expect(step15Lab?.payload).toMatchObject({
      scene: 'bode_nyquist_lab',
      initialParams: { gain: 1.0 },
      config: {
        plantNumerator: [1],
        plantDenominator: [1, 1],
        gainRange: [0.5, 4.0, 0.5],
        settlingBandRatio: 0.05,
        timeHorizonSec: 8,
      },
    });
  });

  it('keeps 2-3 authoring handout free of static images and validates overview anchors', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(markdown).not.toMatch(/\b(Rust|WASM|RK4)\b/i);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-3', markdown });
    const sectionAnchors = new Set(parsed.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('2-3-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      for (const card of overview.cards) {
        expect(sectionAnchors.has(card.anchorId ?? ''), card.anchorId).toBe(true);
      }
    }
  });
});
