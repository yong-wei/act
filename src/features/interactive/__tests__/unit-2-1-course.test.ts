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

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-1/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-1/design/2-1-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-1/design/2-1-handout.md');

describe('unit 2-1 modeling language course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 16 steps, native live diagrams, and byte-identical contract', () => {
    expect(isClassroom2MigratedRoute('unit-2-1-modeling-language')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-2-1-modeling-language-v1']).toBeDefined();

    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(16);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-1-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toMatch(/\.(?:png|svg|jpg|webp)/i);
    const step08 = manifest!.steps.find((s) => s.id === 'step-08');
    expect(JSON.stringify(step08)).not.toContain('频域裕度');
    expect(JSON.stringify(step08)).not.toContain('不能把拖拽题降级');

    // Every diagramRef in manifest resolves in registry
    for (const step of manifest!.steps) {
      for (const mod of step.modules) {
        const ref = mod.payload?.diagramRef;
        if (typeof ref === 'string') {
          expect(getLiveDiagramSpec(ref), `${step.id}:${ref}`).not.toBeNull();
        }
      }
    }

    // Align step-13 three_domain_ship with handout 2-1-ship-loop-lab
    const step13Lab = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 'step-13-lab');
    expect(step13Lab?.payload).toMatchObject({
      scene: 'three_domain_ship',
      initialParams: { gain: 2.0 },
      config: {
        plantNumerator: [1],
        plantDenominator: [1.2, 1, 0],
        gainRange: [0.5, 6, 0.5],
        settlingBandRatio: 0.02,
        timeHorizonSec: 14,
      },
    });

    // step-04 (3 questions) and step-15 (1 question) activity counts match scenario
    const step04 = manifest!.steps.find((s) => s.id === 'step-04');
    const step15 = manifest!.steps.find((s) => s.id === 'step-15');
    expect(step04?.interactionSpec.activityCards).toHaveLength(3);
    expect(step15?.interactionSpec.activityCards).toHaveLength(1);
  });

  it('hides variant extraJunctions (ps-neg) when 2-1-block-reduction-parallel folds in neg mode', () => {
    const spec = getLiveDiagramSpec('2-1-block-reduction-parallel');
    expect(spec?.kind).toBe('block-diagram');
    if (spec?.kind !== 'block-diagram') return;
    const negVariant = spec.switchVariants?.find((v) => v.id === 'neg') ?? null;
    const negFold = spec.reductionSteps?.find((r) => r.id === 'p-fold-neg') ?? null;
    expect(negVariant).not.toBeNull();
    expect(negFold).not.toBeNull();

    const expandedNeg = resolveVisibleBlockElements(spec, negVariant, null);
    expect(expandedNeg.visibleJunctions.map((j) => j.id)).toContain('ps-neg');

    const foldedNeg = resolveVisibleBlockElements(spec, negVariant, negFold);
    expect(foldedNeg.visibleJunctions).toEqual([]);
    expect(foldedNeg.visibleBlocks.map((b) => b.id)).toEqual(['p-eq-neg']);
  });

  it('keeps 2-1 authoring handout free of static images and links overview anchors cleanly', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(markdown).not.toMatch(/\b(Rust|WASM|RK4)\b/i);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-1', markdown });
    const sectionAnchors = new Set(parsed.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('2-1-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      for (const card of overview.cards) {
        expect(sectionAnchors.has(card.anchorId ?? ''), card.anchorId).toBe(true);
      }
    }
  });
});
