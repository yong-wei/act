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

describe('unit 2-1 LTI equivalence & Laplace course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 2026 media, and byte-identical contract', () => {
    expect(isClassroom2MigratedRoute('unit-2-1-modeling-language')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-2-1-modeling-language-v1']).toBeDefined();

    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);

    const totalSec = manifest!.steps.reduce((sum, step) => sum + (step.stageDurationSec ?? 0), 0);
    expect(totalSec).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(1);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toMatch(/\b(Rust|WASM|RK4)\b/i);
    expect(studentJson).not.toMatch(/2-1-(cover-comic|info|intro-video)/);

    const step11Lab = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.id === 's11-lab');
    expect(step11Lab?.payload).toMatchObject({
      scene: 'pole_zero_explorer',
      initialParams: { zeroLoc: 8.0, zeta: 0.45, wn: 2.24 },
    });

    const step03 = manifest!.steps.find((s) => s.id === 'step-03');
    const step12 = manifest!.steps.find((s) => s.id === 'step-12');
    expect(step03?.interactionSpec.activityCards).toHaveLength(2);
    expect(step12?.interactionSpec.activityCards).toHaveLength(2);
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

  it('parses 2-1 authoring handout cleanly with 2026 PNG figures and zero WASM/internal leaks', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).toContain('2-1-fig-01-convolution-intuition.webp');
    expect(markdown).toContain('2-1-fig-04-pole-zero-effects.webp');
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(markdown).not.toMatch(/\b(Rust|WASM|RK4)\b/i);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-1', markdown });
    expect(parsed.sections.length).toBeGreaterThanOrEqual(4);
  });
});
