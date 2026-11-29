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

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-8/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-8/design/3-8-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-8/design/3-8-handout.md');

describe('unit 3-8 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 22 steps, registered live diagrams, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-8-frequency-domain-translation-judgment')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-8-frequency-domain-translation-judgment-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(22);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('3-8-intro-video.mp4');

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
      '3-8-gain-effect',
      '3-8-zero-effect',
      '3-8-pole-effect',
      '3-8-rhp-zero-effect',
      '3-8-nyquist-quickcheck',
      '3-8-nyquist-example',
      '3-8-bode-example',
      '3-8-three-band-overview',
      '3-8-heading-baseline',
      '3-8-heading-case',
      '3-8-platform-block-diagram',
      '3-8-platform-case',
      '3-8-interactive-overview',
    ]) {
      expect(getLiveDiagramSpec(expectedRef), expectedRef).not.toBeNull();
      expect(rawHandout).toContain(`ref="${expectedRef}"`);
      expect(mountedDiagramRefs.has(expectedRef), expectedRef).toBe(true);
    }

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-8', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('3-8-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const platformBlock = getLiveDiagramSpec('3-8-platform-block-diagram');
    expect(platformBlock?.kind).toBe('block-diagram');
    if (platformBlock?.kind === 'block-diagram') {
      const folded = resolveVisibleBlockElements(platformBlock, null, platformBlock.reductionSteps![1]!);
      expect(folded.visibleBlocks.map((b) => b.id)).toEqual(['pl-sen', 'pl-eq']);
      expect(folded.visibleEdges.map((e) => e.id)).toEqual(['epl-r', 'epl-y', 'epl-fb', 'epl-eq1', 'epl-eq2']);
    }

    const gainDiag = getLiveDiagramSpec('3-8-gain-effect');
    expect(gainDiag?.kind).toBe('live-plot');
    if (gainDiag?.kind === 'live-plot') {
      expect(gainDiag.takeawayLatex).toContain('1.88');
      expect(gainDiag.takeawayLatex).toContain('28.0');
    }
    const bodeDiag = getLiveDiagramSpec('3-8-bode-example');
    expect(bodeDiag?.kind).toBe('live-plot');
    if (bodeDiag?.kind === 'live-plot') {
      expect(bodeDiag.panels[0]?.curves[0]?.label).toContain('0.749');
    }

    const step12Lab = manifest!.steps.find((s) => s.id === 'step-12')?.modules.find((m) => m.id === 'step-12-lab');
    expect(step12Lab?.payload).toMatchObject({
      scene: 'bode_nyquist_lab',
      plantDenominator: [1, 7, 14, 8],
      gainRange: [20, 120, 5],
      initialParams: { gain: 80 },
    });

    const expectedAnswers: Record<string, string> = {
      'card-06-a': 'C',
      'card-06-b': 'B',
      'card-10-a': 'A',
      'card-11-a': 'A',
      'card-11-b': 'C',
      'card-14-a': 'B',
      'card-14-b': 'A',
      'card-17-a': 'B',
      'card-18-a': 'C',
    };
    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    for (const [cardId, ans] of Object.entries(expectedAnswers)) {
      expect(allCards.find((c) => c.id === cardId)?.referenceAnswer, cardId).toBe(ans);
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
    expect(
      studentProjection.steps.every((s) =>
        (s.interactionSpec.activityCards ?? []).every((c) => c.referenceAnswer === undefined),
      ),
    ).toBe(true);

    for (const ref of [
      '3-8-gain-effect',
      '3-8-zero-effect',
      '3-8-pole-effect',
      '3-8-rhp-zero-effect',
      '3-8-nyquist-quickcheck',
      '3-8-nyquist-example',
      '3-8-bode-example',
      '3-8-heading-baseline',
      '3-8-heading-case',
      '3-8-platform-case',
    ]) {
      const spec = getLiveDiagramSpec(ref);
      expect(spec?.kind, ref).toBe('live-plot');
      if (spec?.kind === 'live-plot') {
        const seenRequests = new Map<string, string>();
        for (const panel of spec.panels) {
          for (const curve of panel.curves) {
            const key = curve.requestKey ?? curve.id;
            const serialized = JSON.stringify(curve.request);
            if (seenRequests.has(key)) {
              expect(seenRequests.get(key), `${ref}:${key}`).toBe(serialized);
            } else {
              seenRequests.set(key, serialized);
            }
          }
        }
      }
    }
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  });
});
