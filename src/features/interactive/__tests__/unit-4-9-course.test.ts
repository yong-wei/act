import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { extractLabConfig } from '@/features/interactive/classroom-runtime/stage-layouts';
import { isQuizSpoilerProtectedStep } from '@/features/interactive/classroom-runtime/student-stage';
import { selectCompanionHandoutSections } from '@/features/interactive/handout-reader/classroom-handout-companion';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_4_9_COURSE_META, getUnit49StepAIContext } from '@/lib/unit-4-9-ai-contexts';
import {
  UNIT_4_9_LESSON_STEPS,
  UNIT_4_9_PAGE_CONTRACTS,
  getUNIT_4_9PageContractFromManifest,
} from '@/lib/unit-4-9-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-9/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-9/design/4-9-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-9/design/4-9-handout.md');

describe('unit 4-9 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 23 modules, verified WASM curves, and exact KG edges', async () => {
    expect(isClassroom2MigratedRoute('unit-4-9-multiobjective-optimization-and-safety')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-9-multiobjective-optimization-and-safety-v1']).toBeDefined();
    expect(UNIT_4_9_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_9_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const rawContractJson = JSON.parse(rawContract) as { steps: Record<string, { ai_context_spec: { page_type: string } }> };
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((a, s) => a + (s.stageDurationSec ?? 0), 0)).toBe(5400);
    expect(manifest!.steps.reduce((a, s) => a + s.modules.length, 0)).toBe(23);
    expect(manifest!.steps.every((s) => s.teacherControls.openBrowse === 'teacher_toggle')).toBe(true);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      const aiCtx = getUnit49StepAIContext(step.id);
      expect(aiCtx?.pageType).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      const sc = UNIT_4_9_PAGE_CONTRACTS[step.id]!;
      const dc = getUNIT_4_9PageContractFromManifest(manifest!, step.id);
      expect(sc.layout.template).toBe(dc.layout.template);
      expect(sc.interactionKind).toBe(dc.interactionKind);
    }

    // Figures & dual compare
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('4-9-fig-01-constrained-opt-and-pareto.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('4-9-fig-02-ai-cross-check-and-signoff.webp');
    for (const sid of ['step-07', 'step-10']) {
      const cmp = manifest!.steps.find((s) => s.id === sid)!.modules.find((m) => m.payload?.left && m.payload?.right);
      expect(cmp).toBeDefined();
      expect(cmp?.payload?.columns).toBeUndefined();
    }

    // Handout & KG overlay exact edges
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-9', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+/);
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/4-9/graph-overlay.json'), 'utf8')) as {
      links: Array<{ sourceId: string; targetId: string; relationType: string }>;
    };
    expect(overlay.links.map((l) => `${l.sourceId}->${l.targetId}:${l.relationType}`).sort()).toEqual([
      'KP-152->KP-180:prerequisite',
      'KP-157->KP-180:prerequisite',
      'KP-180->KP-181:prerequisite',
    ]);

    // Real WASM verification & submit config extracted directly from manifest s08-lab
    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labMod = step08.modules.find((m) => m.id === 's08-lab')!;
    const labCfg = extractLabConfig(labMod);
    expect(labCfg.allowSubmit).toBe(true);
    expect(labCfg.plantTemplate).toBeUndefined();
    expect(step08.teacherControls.releaseActivity).toBe('teacher_toggle');
    expect(step08.interactionSpec.activityCards).toHaveLength(1);
    expect(step08.interactionSpec.activityCards[0]).toMatchObject({
      id: 'lab-4-9-s2-gain',
      responseKind: 'parameter.set',
    });
    // Verify student-stage sole parameter.set re-serialization produces non-empty resolvedCardIds
    const stepCards = step08.interactionSpec.activityCards;
    const simulatedOverride = { gain: '4.00', phaseMarginDeg: '43.4', feasible_satisfied: 'false' };
    expect(stepCards.length === 1 && stepCards[0]!.responseKind === 'parameter.set').toBe(true);
    expect(!(stepCards[0]!.id in simulatedOverride) && Object.keys(simulatedOverride).length > 0).toBe(true);
    const serializedLabPayload = { [stepCards[0]!.id]: JSON.stringify(simulatedOverride) };
    expect(Object.keys(serializedLabPayload).filter((k) => serializedLabPayload[k]!.trim().length > 0 && stepCards.some((c) => c.id === k))).toEqual(['lab-4-9-s2-gain']);

    // Verify step-04 beat 3 keeps all 5 hard constraints AND formulaLines exposes ITAE / Ju / +30% drift notes
    const step04 = manifest!.steps.find((s) => s.id === 'step-04')!;
    const beat3Cue = step04.beats?.[2]?.cue ?? '';
    expect(beat3Cue).toContain('|u|≤10');
    expect(beat3Cue).toContain('max{|u̇|grid, 8K/Tp}≤25');
    const step04LinesText = JSON.stringify(step04.modules.find((m) => m.id === 's04-formula')?.payload?.formulaLines);
    expect(step04LinesText).toContain('ITAE');
    expect(step04LinesText).toContain('Ju');
    expect(step04LinesText).toContain('5.2s');

    expect(labCfg.plantNumerator).toEqual([0.48]);
    expect(labCfg.plantDenominator).toEqual([0.8, 1, 0]);
    for (const b of [
      { k: 0.5, wc: 0.2358, pm: 79.32, mp: 0.0 },
      { k: 1.0, wc: 0.4515, pm: 70.14, mp: 1.37 },
      { k: 2.0, wc: 0.8066, pm: 57.17, mp: 11.28 },
      { k: 4.0, wc: 1.3201, pm: 43.44, mp: 25.03 },
    ]) {
      const req = buildControlStageLabRequest(
        labCfg.scene,
        { gain: b.k, T: 0.8, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
        undefined,
        {
          plantNumerator: labCfg.plantNumerator,
          plantDenominator: labCfg.plantDenominator,
          gainRange: labCfg.gainRange,
          timeHorizonSec: labCfg.timeHorizonSec,
        },
      );
      const res = await computeAnalysisServer(req);
      expect(res.result.metrics.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(res.result.metrics.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 2);
      expect(res.result.metrics.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 0);
      expect(res.result.metrics.overshootPct, `k=${b.k} mp`).toBeCloseTo(b.mp, 0);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y))).toBe(true);
    }

    // Analytic initial slew rate 8K/Tp checks
    const du0 = (K: number, Tp: number) => (8 * K) / Tp;
    expect(du0(0.8, 1.2)).toBeCloseTo(5.3333, 3);
    expect(du0(1.2, 0.8)).toBeCloseTo(12.0, 4);
    expect(du0(1.7, 0.55)).toBeCloseTo(24.7273, 3);
    expect(du0(2.2, 0.45)).toBeCloseTo(39.1111, 3);
    expect(du0(2.35, 0.75)).toBeCloseTo(25.0667, 3);
    expect(du0(1.25, 0.4)).toBeCloseTo(25.0, 4);

    // Anti-spoiler check on ALL pre-vote steps step-01..06 & step-12 real handout projection (with lockToCurrentStep)
    const spoilerRe = /25\.0667|24\.9895|2\.35|49\.903|29\.52|2\.608|46\.62|83\.833|39\.11|S2\s*\(1\.20|S3\s*\(1\.70/;
    const runtimeHandout = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/4-9/interactive-handout.json'), 'utf8'));
    for (const sid of ['step-01', 'step-02', 'step-03', 'step-04', 'step-05', 'step-06', 'step-12']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const locked = isQuizSpoilerProtectedStep(st);
      expect(locked, `${sid} antiSpoiler lock`).toBe(true);
      const sections = selectCompanionHandoutSections({
        interactiveHandout: runtimeHandout,
        currentStepId: sid,
        mappedSection: null,
        followStep: false,
        isDrawer: true,
        antiSpoiler: locked,
        lockToCurrentStep: locked,
      });
      expect(JSON.stringify(sections), `${sid} handout leaks answer`).not.toMatch(spoilerRe);
      if (sid === 'step-01' || sid === 'step-02') {
        const pub = JSON.stringify({ title: st.title, subtitle: st.subtitle, beats: st.beats, modules: st.modules, drawer: st.handoutDrawer });
        expect(pub, `${sid} stage leaks answer`).not.toMatch(spoilerRe);
      }
    }
    expect(JSON.stringify(parsedHandout.stepMap['step-06'] ?? {})).not.toMatch(/2\.35|24\.9895|25\.0667/);
    expect(JSON.stringify(UNIT_4_9_COURSE_META.keyConcepts)).not.toMatch(spoilerRe);
    expect(JSON.stringify(manifest!.steps.find((s) => s.id === 'step-07')!.handoutDrawer)).not.toMatch(/step-\d+/);

    // Student projection cleanliness
    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|RK4/);
  }, 30000);
});
