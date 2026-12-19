import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { getUnit48StepAIContext } from '@/lib/unit-4-8-ai-contexts';
import {
  UNIT_4_8_LESSON_STEPS,
  UNIT_4_8_PAGE_CONTRACTS,
  getUNIT_4_8PageContractFromManifest,
} from '@/lib/unit-4-8-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-8/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-8/design/4-8-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-8/design/4-8-handout.md');

describe('unit 4-8 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 23 modules, verified WASM curves, and exact KG edges', async () => {
    expect(isClassroom2MigratedRoute('unit-4-8-car-lab-residual-and-ai-diagnosis')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-8-car-lab-residual-and-ai-diagnosis-v1']).toBeDefined();
    expect(UNIT_4_8_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_8_PAGE_CONTRACTS)).toHaveLength(13);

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
      const aiCtx = getUnit48StepAIContext(step.id);
      expect(aiCtx?.pageType).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      const sc = UNIT_4_8_PAGE_CONTRACTS[step.id]!;
      const dc = getUNIT_4_8PageContractFromManifest(manifest!, step.id);
      expect(sc.layout.template).toBe(dc.layout.template);
      expect(sc.interactionKind).toBe(dc.interactionKind);
    }

    // Figures & dual compare
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('4-8-fig-01-carlab-sim2real-residuals.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('4-8-fig-02-ai-counterexample-diagnosis.webp');
    for (const sid of ['step-07', 'step-10']) {
      const cmp = manifest!.steps.find((s) => s.id === sid)!.modules.find((m) => m.payload?.left && m.payload?.right);
      expect(cmp).toBeDefined();
      expect(cmp?.payload?.columns).toBeUndefined();
    }

    // Handout & KG overlay exact edges
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-8', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+/);
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/4-8/graph-overlay.json'), 'utf8')) as {
      links: Array<{ sourceId: string; targetId: string; relationType: string }>;
    };
    expect(overlay.links.map((l) => `${l.sourceId}->${l.targetId}:${l.relationType}`).sort()).toEqual([
      'KP-141->KP-144:prerequisite',
      'KP-144->KP-272:prerequisite',
    ]);

    // Real WASM verification for step-08 destroyer + 0.15s rudder lag
    for (const b of [
      { k: 0.5, wc: 1.014, pm: 55.65, mp: 12.06 },
      { k: 0.8, wc: 1.510, pm: 39.77, mp: 31.50 },
      { k: 1.0, wc: 1.792, pm: 31.10, mp: 43.05 },
      { k: 1.4, wc: 2.268, pm: 17.26, mp: 63.10 },
    ]) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { gain: b.k, T: 1.5, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
        undefined,
        { plantNumerator: [2.16], plantDenominator: [0.0075, 0.1175, 0.6, 1, 0], gainRange: [0.4, 1.6, 0.1], timeHorizonSec: 25 },
      );
      const res = await computeAnalysisServer(req);
      expect(res.result.metrics.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(res.result.metrics.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 1);
      expect(res.result.metrics.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 0);
      expect(res.result.metrics.overshootPct, `k=${b.k} mp`).toBeCloseTo(b.mp, 0);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y))).toBe(true);
    }

    // Anti-spoiler check on step-01/02 & no internal step-11 leak in step-07 drawer
    for (const sid of ['step-01', 'step-02']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const pub = JSON.stringify({ title: st.title, subtitle: st.subtitle, beats: st.beats, modules: st.modules, drawer: st.handoutDrawer });
      expect(pub, `${sid} leaks quiz conclusion`).not.toMatch(/非轨迹误差|8\.25°|\+20%|2\.59×|85 ms 失稳|−ωcτd/);
    }
    expect(JSON.stringify(manifest!.steps.find((s) => s.id === 'step-07')!.handoutDrawer)).not.toMatch(/step-\d+/);

    // Student projection cleanliness
    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|RK4/);
  }, 30000);
});
