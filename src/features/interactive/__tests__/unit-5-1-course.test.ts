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
import { UNIT_5_1_COURSE_META, getUnit51StepAIContext } from '@/lib/unit-5-1-ai-contexts';
import {
  UNIT_5_1_LESSON_STEPS,
  getUNIT_5_1Step,
  isUNIT_5_1InteractivePageType,
} from '@/lib/unit-5-1-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-1/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-1/design/5-1-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-1/design/5-1-handout.md');

describe('unit 5-1 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, verified WASM curves, anti-spoiler lock, and exact KG edges', async () => {
    expect(isClassroom2MigratedRoute('unit-5-1-linear-backbone-boundaries')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-1-linear-backbone-boundaries-v1']).toBeDefined();
    expect(UNIT_5_1_LESSON_STEPS).toHaveLength(13);
    expect(getUNIT_5_1Step('step-01').id).toBe('step-01');
    expect(isUNIT_5_1InteractivePageType('parameter_slider')).toBe(true);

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
    expect(manifest!.steps.every((s) => s.teacherControls.openBrowse === 'teacher_toggle')).toBe(true);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      const aiCtx = getUnit51StepAIContext(step.id);
      expect(aiCtx?.pageType, step.id).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
    }

    // Approved figures
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-1-fig-01-nonlinear-taxonomy.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-07')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-1-fig-02-saturation-conditional-loss.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-1-fig-03-windup-vs-antiwindup.webp');

    // Handout & KG overlay exact edges (8 nodes KP-214..221, 7 direct prereq edges)
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-1', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+/);
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-1/graph-overlay.json'), 'utf8')) as {
      nodes: Array<{ id: string }>;
      links: Array<{ sourceId: string; targetId: string; relationType: string }>;
    };
    expect(overlay.nodes.map((n) => n.id).sort()).toEqual([
      'KP-214', 'KP-215', 'KP-216', 'KP-217', 'KP-218', 'KP-219', 'KP-220', 'KP-221',
    ]);
    expect(overlay.links.map((l) => `${l.sourceId}->${l.targetId}`).sort()).toEqual([
      'KP-214->KP-215', 'KP-214->KP-216', 'KP-214->KP-217', 'KP-214->KP-218',
      'KP-215->KP-219', 'KP-219->KP-220', 'KP-219->KP-221',
    ]);

    // Real WASM verification & submit config extracted directly from manifest s08-lab
    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labMod = step08.modules.find((m) => m.id === 's08-lab')!;
    const labCfg = extractLabConfig(labMod);
    expect(labCfg.allowSubmit).toBe(true);
    expect(labCfg.plantTemplate).toBeUndefined();
    expect(labCfg.initialParams?.T).toBe(2);
    expect(step08.teacherControls.releaseActivity).toBe('teacher_toggle');
    expect(step08.interactionSpec.activityCards).toHaveLength(1);
    expect(step08.interactionSpec.activityCards[0]).toMatchObject({
      id: 'lab-5-1-gain-margin',
      responseKind: 'parameter.set',
    });
    expect(manifest!.steps.find((s) => s.id === 'step-11')!.modules.find((m) => m.id === 's11-code')!.payload?.source).toBeTypeOf('string');
    expect(String(manifest!.steps.find((s) => s.id === 'step-11')!.modules.find((m) => m.id === 's11-code')!.payload?.source).split('\n')).toHaveLength(10);
    for (const b of [
      { k: 0.5, wc: 0.3931, pm: 51.83, mp: 16.3 },
      { k: 1.0, wc: 0.6248, pm: 38.67, mp: 30.5 },
      { k: 2.0, wc: 0.9396, pm: 28.02, mp: 44.43 },
      { k: 4.0, wc: 1.3707, pm: 20.04, mp: 56.88 },
    ]) {
      const req = buildControlStageLabRequest(
        labCfg.scene,
        { gain: b.k, T: 2, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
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
    }

    // Anti-spoiler check across step-01..06 & step-12 real handout projection (numbers + concept answers)
    const preTestSpoilerRe = /85\.29|22\.02|7\.95|54\.22|3\.10|−55\.37|孤立周期自振|幅值比.*下降|稳态静差带|Tt\s*>\s*0|e·u_cmd\s*>\s*0/;
    const midSpoilerRe = /85\.29|22\.02|7\.95|54\.22|3\.10|−55\.37|e·u_cmd\s*>\s*0/;
    const postSpoilerRe = /85\.29|22\.02|7\.95|54\.22|3\.10|−55\.37|Tt\s*>\s*0|饱和降增益|附加相位滞后/;
    const runtimeHandout = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-1/interactive-handout.json'), 'utf8'));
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
      const re = sid === 'step-12' ? postSpoilerRe : (sid === 'step-04' || sid === 'step-05' || sid === 'step-06') ? midSpoilerRe : preTestSpoilerRe;
      expect(JSON.stringify(sections), `${sid} handout leaks answer`).not.toMatch(re);
    }
    // Neutral beat cues on quiz/vote steps
    expect(manifest!.steps.find((s) => s.id === 'step-06')!.beats?.[1]?.cue).not.toMatch(/e·u_cmd\s*>\s*0/);
    expect(manifest!.steps.find((s) => s.id === 'step-12')!.beats?.[0]?.cue).not.toMatch(/饱和降增益/);
    expect(JSON.stringify(UNIT_5_1_COURSE_META.keyConcepts)).not.toMatch(midSpoilerRe);

    // Student projection cleanliness
    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|RK4/);
  }, 30000);
});
