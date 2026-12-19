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
import { UNIT_5_2_COURSE_META, getUnit52StepAIContext } from '@/lib/unit-5-2-ai-contexts';
import {
  UNIT_5_2_LESSON_STEPS,
  getUNIT_5_2Step,
  isUNIT_5_2InteractivePageType,
} from '@/lib/unit-5-2-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-2/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-2/design/5-2-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-2/design/5-2-handout.md');

describe('unit 5-2 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, verified WASM G4 curves, anti-spoiler lock, and exact 16-node KG', async () => {
    expect(isClassroom2MigratedRoute('unit-5-2-nonlinear-analysis-entry')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-2-nonlinear-analysis-entry-v1']).toBeDefined();
    expect(UNIT_5_2_LESSON_STEPS).toHaveLength(13);
    expect(getUNIT_5_2Step('step-01').id).toBe('step-01');
    expect(isUNIT_5_2InteractivePageType('parameter_slider')).toBe(true);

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
      const aiCtx = getUnit52StepAIContext(step.id);
      expect(aiCtx?.pageType, step.id).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
    }

    // Approved figures
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-2-fig-01-phase-plane-singularities-and-relay.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-07')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-2-fig-02-describing-function-verification.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-2-fig-03-circle-popov-and-switching.webp');

    // Handout & KG overlay (16 nodes KP-222..237, 15 edges, roots ['KP-222','KP-229','KP-235'])
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-2', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+|rk4|Rust|WASM/i);
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-2/graph-overlay.json'), 'utf8')) as {
      nodes: Array<{ id: string; bloomLevel?: string }>;
      links: Array<{ sourceId: string; targetId: string }>;
      entry_nodes?: string[];
      groups?: Array<{ group_id: string; step_ids: string[]; node_ids: string[] }>;
    };
    expect(overlay.nodes).toHaveLength(16);
    expect(overlay.links).toHaveLength(15);
    expect(overlay.entry_nodes?.sort()).toEqual(['KP-222', 'KP-229', 'KP-235']);
    const bloomById = Object.fromEntries(overlay.nodes.map((n) => [n.id, n.bloomLevel]));
    for (const id of ['KP-224', 'KP-225', 'KP-226', 'KP-227', 'KP-228', 'KP-232', 'KP-234']) {
      expect(bloomById[id], id).toBe('ANALYZE');
    }
    expect(bloomById['KP-236']).toBe('CREATE');
    expect(overlay.groups?.find((g) => g.node_ids.includes('KP-228'))?.step_ids).toEqual(['step-09']);
    expect(overlay.groups?.find((g) => g.node_ids.includes('KP-237'))?.step_ids).toEqual(['step-10']);

    // Real WASM verification & submit config extracted directly from manifest s08-lab
    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labMod = step08.modules.find((m) => m.id === 's08-lab')!;
    const labCfg = extractLabConfig(labMod);
    expect(labCfg.allowSubmit).toBe(true);
    expect(labCfg.plantTemplate).toBeUndefined();
    expect(labCfg.initialParams?.T).toBe(1);
    expect(step08.teacherControls.releaseActivity).toBe('teacher_toggle');
    expect(step08.interactionSpec.activityCards).toHaveLength(1);
    expect(step08.interactionSpec.activityCards?.[0]).toMatchObject({
      id: 'lab-5-2-g4-bound',
      responseKind: 'parameter.set',
    });
    expect(String(manifest!.steps.find((s) => s.id === 'step-11')!.modules.find((m) => m.id === 's11-code')!.payload?.source).split('\n')).toHaveLength(10);

    for (const b of [
      { k: 0.5, wc: 1.4081, pm: 65.09 },
      { k: 1.0, wc: 2.2594, pm: 28.4 },
      { k: 1.5, wc: 2.8006, pm: 12.15 },
      { k: 2.0, wc: 3.2135, pm: 2.22 },
    ]) {
      const req = buildControlStageLabRequest(
        labCfg.scene,
        { K: 1, gain: b.k, T: 1, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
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
    }

    // Anti-spoiler check across step-01..06 & step-12 real handout projection
    const preRe = /0\.54213|4\.04332|0\.060757|4\.07355|低通滤波特性足以|闭合椭圆簇|垂直正交穿过/;
    const midRe = /0\.54213|4\.04332|0\.060757|4\.07355/;
    const postRe = /0\.54213|4\.04332|0\.060757|第三象限水平射线|ω\\?·?\\?mathrm?Im|大偏差弱阻尼/;
    const runtimeHandout = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-2/interactive-handout.json'), 'utf8'));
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
      const re = sid === 'step-12' ? postRe : (sid === 'step-04' || sid === 'step-05' || sid === 'step-06') ? midRe : preRe;
      expect(JSON.stringify(sections), `${sid} handout leaks answer`).not.toMatch(re);
      expect(JSON.stringify(sections), `${sid} handout forbidden token`).not.toMatch(/KP-\d+|Rust|WASM|rk4/i);
      if (sid === 'step-01' || sid === 'step-02' || sid === 'step-03' || sid === 'step-06' || sid === 'step-12') {
        const studentStageMeta = JSON.stringify({
          title: st.title,
          subtitle: st.subtitle,
          beats: st.beats?.map((b) => ({ label: b.label, cue: b.cue })),
          modules: st.modules.map((m) => m.payload),
          handoutDrawer: st.handoutDrawer,
        });
        expect(studentStageMeta, `${sid} stage meta leaks answer`).not.toMatch(/低通性|低通滤波|低通前提|闭轨簇|自恢复|被包围区对应发散/);
      }
    }
    expect(JSON.stringify(UNIT_5_2_COURSE_META.keyConcepts)).not.toMatch(midRe);

    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|rk4/i);
  }, 30000);
});
