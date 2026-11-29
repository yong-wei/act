import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_5_6_AI_PAGE_GOALS, UNIT_5_6_LESSON_STEPS } from '@/lib/unit-5-6-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-6/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-6/design/5-6-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-6/design/5-6-handout.md');

describe('unit 5-6 interactive course (Classroom 2.0)', () => {
  it('uses Classroom 2.0 Manifest v2 with 18 steps, 6 registered live diagrams, verified WASM curves, and clean student projection', async () => {
    expect(isClassroom2MigratedRoute('unit-5-6-method-comparison-cold-chain')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-6-method-comparison-cold-chain-v1']).toBeDefined();

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(18);
    expect(manifest!.steps[0]?.stageLayout).toBe('hero-media-bridge');
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('5-6-intro-video.mp4');
    expect(manifest!.steps[2]?.bopppsStage).toBe('P1');

    const mountedDiagramRefs = new Set<string>();
    for (const [idx, step] of manifest!.steps.entries()) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const courseStep = UNIT_5_6_LESSON_STEPS[idx];
      expect(courseStep?.id, step.id).toBe(step.id);
      if (step.interactionSpec.interactionKind === 'none') {
        expect(['display', 'summary']).toContain(courseStep?.pageType);
      } else {
        expect(courseStep?.pageType, step.id).toBe(step.interactionSpec.interactionKind);
      }
      expect(step.aiContextSpec.pageGoal, step.id).toBe(UNIT_5_6_AI_PAGE_GOALS[step.id]);

      if (step.stageLayout === 'split-visual-explain') {
        expect(step.layout.regions.map((r) => r.id)).toEqual(['split-visual', 'split-explain']);
      }

      for (const mod of step.modules) {
        const ref = mod.payload?.diagramRef;
        if (typeof ref === 'string') {
          expect(getLiveDiagramSpec(ref), `${step.id} missing diagramRef ${ref}`).not.toBeNull();
          mountedDiagramRefs.add(ref);
        }
      }
    }

    const allHandoutRefs = [
      '5-6-cold-chain-roadmap',
      '5-6-temperature-log',
      '5-6-two-state-thermal-model',
      '5-6-three-route-comparison',
      '5-6-risk-verification-matrix',
      '5-6-interactive-overview',
    ] as const;

    for (const ref of allHandoutRefs) {
      expect(getLiveDiagramSpec(ref), ref).not.toBeNull();
      expect(rawHandout).toContain(`ref="${ref}"`);
      expect(mountedDiagramRefs.has(ref), `${ref} must be mounted in manifest`).toBe(true);
    }

    const blk = getLiveDiagramSpec('5-6-two-state-thermal-model');
    expect(blk?.kind).toBe('block-diagram');
    if (blk?.kind === 'block-diagram') {
      const blockIds = new Set(blk.blocks.map((b) => b.id));
      const edgeIds = new Set(blk.edges.map((e) => e.id));
      const juncIds = new Set(blk.junctions.map((j) => j.id));
      for (const j of blk.junctions) {
        for (const s of j.signs ?? []) expect(['+', '-']).toContain(s.sign);
      }
      expect(blk.reductionSteps?.length ?? 0).toBeGreaterThanOrEqual(2);
      for (const rs of blk.reductionSteps ?? []) {
        for (const id of rs.hiddenBlockIds ?? []) expect(blockIds.has(id)).toBe(true);
        for (const id of rs.hiddenEdgeIds ?? []) expect(edgeIds.has(id)).toBe(true);
        for (const id of rs.hiddenJunctionIds ?? []) expect(juncIds.has(id)).toBe(true);
      }
    }

    const logPlot = getLiveDiagramSpec('5-6-temperature-log');
    expect(logPlot?.kind).toBe('live-plot');
    const seenKeys = new Map<string, string>();
    if (logPlot?.kind === 'live-plot') {
      for (const panel of logPlot.panels ?? []) {
        for (const curve of panel.curves) {
          const serialized = JSON.stringify(curve.request);
          if (seenKeys.has(curve.requestKey)) {
            expect(seenKeys.get(curve.requestKey), curve.requestKey).toBe(serialized);
          } else {
            seenKeys.set(curve.requestKey, serialized);
          }
          const analysis = await computeAnalysisServer(curve.request);
          if (panel.kind === 'bode-mag') {
            const mags = (analysis.result.magnitude?.points ?? []).map((p) => p.y);
            expect(mags.length).toBeGreaterThan(40);
            expect(Math.max(...mags), `${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
            expect(Math.min(...mags), `${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
          } else if (panel.kind === 'bode-phase') {
            const phs = (analysis.result.phase?.points ?? []).map((p) => p.y);
            expect(phs.length).toBeGreaterThan(40);
            expect(Math.max(...phs), `${curve.id}`).toBeLessThanOrEqual(panel.yRange[1] + 1e-6);
            expect(Math.min(...phs), `${curve.id}`).toBeGreaterThanOrEqual(panel.yRange[0] - 1e-6);
          }
        }
      }
    }
    expect(seenKeys.size).toBe(3);

    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-6', markdown: rawHandout });
    const parsedAnchorIds = new Set(parsedHandout.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('5-6-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      expect(overview.cards).toHaveLength(4);
      for (const card of overview.cards) {
        expect(parsedAnchorIds.has(card.anchorId!), `Missing anchorId ${card.anchorId}`).toBe(true);
      }
    }

    const allCards = manifest!.steps.flatMap((s) => s.interactionSpec.activityCards ?? []);
    for (const [id, ans] of [
      ['pre-slow-state', 'B'],
      ['pre-metric-reading', 'B'],
      ['burden-meaning', 'B'],
      ['retained-responsibility', 'A'],
      ['verification-needed', 'A'],
      ['data-responsibility', 'A'],
      ['policy-responsibility', 'A'],
      ['review-order', 'A'],
      ['post-policy-evidence', 'A'],
    ] as const) {
      expect(allCards.find((c) => c.id === id)?.referenceAnswer, id).toBe(ans);
    }

    expect(rawHandout).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout).not.toContain(forbidden);
    }
    for (const forbidden of [
      '模块',
      'Rust',
      'WASM',
      'RK4',
      '核心视角',
      '工程落地',
      '左上角',
      'First',
      'Second',
      '"plotState"',
      '.png',
      '.svg',
      '…',
      '\\\\\\\\',
    ]) {
      expect(rawManifest).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('referenceAnswer');
    expect(studentJson).not.toContain('reference_answer');
    expect(studentJson).not.toContain('"explanation"');
    for (const forbidden of ['模块', 'Rust', 'WASM', 'RK4', '核心视角', '工程落地', '左上角', 'First', 'Second', '.png', '.svg']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
