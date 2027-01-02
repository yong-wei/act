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
import { getUnit46StepAIContext } from '@/lib/unit-4-6-ai-contexts';
import {
  UNIT_4_6_COURSE_DESCRIPTION,
  UNIT_4_6_LESSON_STEPS,
  UNIT_4_6_PAGE_CONTRACTS,
  getUNIT_4_6PageContractFromManifest,
} from '@/lib/unit-4-6-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-6/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-6/design/4-6-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-6/design/4-6-handout.md');

describe('unit 4-6 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 23 modules, exact stepMap, and debiased quizzes', async () => {
    expect(isClassroom2MigratedRoute('unit-4-6-fixed-structure-boundary-structural-encoding')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-6-fixed-structure-boundary-structural-encoding-v1']).toBeDefined();
    expect(UNIT_4_6_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_6_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const rawContractJson = JSON.parse(rawContract) as {
      steps: Record<string, { ai_context_spec: { page_type: string } }>;
    };
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);
    expect(manifest!.steps.reduce((acc, s) => acc + s.modules.length, 0)).toBe(23);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const aiCtx = getUnit46StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.pageType, `${step.id} ai pageType`).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);

      const staticContract = UNIT_4_6_PAGE_CONTRACTS[step.id]!;
      const dynamicContract = getUNIT_4_6PageContractFromManifest(manifest!, step.id);
      expect(step.aiContextSpec.deliveryMode).toBe('hidden_page_context');
      expect(staticContract.layout.template, `${step.id} template`).toBe(dynamicContract.layout.template);
      expect(staticContract.interactionKind, `${step.id} interactionKind`).toBe(dynamicContract.interactionKind);
      expect(staticContract.teacherInsightWidgets, `${step.id} widgets`).toEqual(dynamicContract.teacherInsightWidgets);
      expect(staticContract.telemetrySummaryFields, `${step.id} telemetry`).toEqual(dynamicContract.telemetrySummaryFields);
    }

    // Figure separation: fig-01 in step-05 only, fig-02 in step-09 only
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('4-6-fig-01-pareto-multiscenario-and-opt.webp');
    expect(step09Fig.payload?.imageSrc).toBe('4-6-fig-02-ai-compliance-and-counterexamples.webp');

    // Handout stepMap & no KP- / ext-4-6 leaks
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-6', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '').replace(/:::quickcheck[\s\S]*?:::/g, '')).not.toMatch(/step-0\d|step-1\d/);
    expect(rawHandout).not.toMatch(/KP-\d+/);
    expect(rawHandout).not.toContain('ext-4-6');

    // Quiz bias & banned absolute words audit (7 activityCards)
    const absWords = ['恒', '均', '完全', '一定', '全部', '任意', '恰好', '必然', '绝对', '总是', '永远', '唯一', '所有', '根本', '必须', '只能', '只要', '立即', '便严格', '即可', '皆能', '都构成', '各个'];
    let longestCorrect = 0;
    let shortestCorrect = 0;
    let totalQuizCards = 0;
    for (const step of manifest!.steps) {
      for (const card of step.interactionSpec.activityCards ?? []) {
        totalQuizCards += 1;
        const opts = card.options ?? [];
        const labels = opts.map((o) => o.label);
        for (const txt of [card.prompt, ...labels]) {
          for (const w of absWords) {
            expect(txt, `${card.id} banned ${w}`).not.toContain(w);
          }
        }
        const idx = opts.findIndex((o) => o.value === card.referenceAnswer);
        expect(idx, card.id).toBeGreaterThanOrEqual(0);
        for (const lens of [labels.map((t) => t.length), labels.map((t) => t.replace(/\s+/g, '').length)]) {
          const mx = Math.max(...lens);
          const mn = Math.min(...lens);
          if (lens[idx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
          if (lens[idx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
        }
      }
    }
    expect(totalQuizCards).toBe(7);

    // Also audit all handout quickchecks
    const qcMatches = [...rawHandout.matchAll(/:::quickcheck[\s\S]*?:::/g)];
    expect(qcMatches).toHaveLength(2);
    for (const [qcIdxNum, qcMatch] of qcMatches.entries()) {
      const qcText = qcMatch[0];
      const qcPrompt = qcText.match(/^prompt:\s*(.+)$/m)![1]!;
      const qcOpts = [...qcText.matchAll(/^option:\s*([A-D])\s*\|\s*(.+)$/gm)].map((m) => ({ value: m[1]!, label: m[2]! }));
      const qcAns = qcText.match(/^answer:\s*([A-D])$/m)![1]!;
      const qcLabels = qcOpts.map((o) => o.label);
      for (const txt of [qcPrompt, ...qcLabels]) {
        for (const w of absWords) {
          expect(txt, `qc-4-6#${qcIdxNum + 1} banned ${w}`).not.toContain(w);
        }
      }
      const qcIdx = qcOpts.findIndex((o) => o.value === qcAns);
      for (const lens of [qcLabels.map((t) => t.length), qcLabels.map((t) => t.replace(/\s+/g, '').length)]) {
        const mx = Math.max(...lens);
        const mn = Math.min(...lens);
        if (lens[qcIdx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
        if (lens[qcIdx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
      }
    }
    expect(longestCorrect).toBe(0);
    expect(shortestCorrect).toBe(0);

    // Real WASM verification for step-08 P0(s)=k/[s(s+1)(0.2s+1)] (4 beats)
    const expectedBeats = [
      { k: 0.5, wc: 0.4535, pm: 60.42, gm: 21.58, mp: 7.71 },
      { k: 1.0, wc: 0.7793, pm: 43.21, gm: 15.56, mp: 25.37 },
      { k: 1.5, wc: 1.0257, pm: 32.68, gm: 12.04, mp: 38.39 },
      { k: 2.5, wc: 1.3996, pm: 19.91, gm: 7.6, mp: 56.99 },
    ];
    for (const b of expectedBeats) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { gain: b.k, T: 1.0, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 2 },
        undefined,
        {
          plantNumerator: [1],
          plantDenominator: [0.2, 1.2, 1, 0],
          gainRange: [0.3, 3.0, 0.1],
          timeHorizonSec: 12,
        },
      );
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(m.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 2);
      expect(m.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 1);
      expect(m.gainMarginDb, `k=${b.k} gm`).toBeCloseTo(b.gm, 1);
      expect(m.overshootPct, `k=${b.k} mp`).toBeCloseTo(b.mp, 1);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y)), `k=${b.k}`).toBe(true);
    }

    // Metadata and KG card alignment (KP-180/181/183 belong to 4-6; KP-179 migrated to 4-4)
    expect(UNIT_4_6_COURSE_DESCRIPTION).toContain('Pareto');
    expect(UNIT_4_6_COURSE_DESCRIPTION).toContain('多工况');
    const kp181 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-181.md'), 'utf8');
    expect(kp181).toContain('20.0030%');
    expect(kp181).toContain('22.90°');
    const kp183 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-183.md'), 'utf8');
    expect(kp183).toContain('0.117021');
    // Dual-compare modules MUST expose left/right objects (not columns array)
    for (const sid of ['step-07', 'step-10']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const cmp = st.modules.find((m) => m.payload?.left && m.payload?.right);
      expect(cmp, `${sid} must use payload.left/right`).toBeDefined();
    }

    // Student projection cleanliness
    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    expect(
      studentProjection.steps.every((s) =>
        (s.interactionSpec.activityCards ?? []).every((c) => c.referenceAnswer === undefined),
      ),
    ).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['Rust', 'WASM', 'RK4', 'qc-4-6', 'ext-4-6', 'ext-6-1', 'KP-']) {
      expect(studentJson).not.toContain(forbidden);
    }
  });
});
