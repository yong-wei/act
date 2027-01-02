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
import { getUnit44StepAIContext } from '@/lib/unit-4-4-ai-contexts';
import {
  UNIT_4_4_COURSE_DESCRIPTION,
  UNIT_4_4_LESSON_STEPS,
  UNIT_4_4_PAGE_CONTRACTS,
  getUNIT_4_4PageContractFromManifest,
} from '@/lib/unit-4-4-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-4/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-4/design/4-4-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-4/design/4-4-handout.md');

describe('unit 4-4 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 23 modules, exact stepMap, and debiased quizzes', async () => {
    expect(isClassroom2MigratedRoute('unit-4-4-fixed-structure-optimization-modeling')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-4-fixed-structure-optimization-modeling-v1']).toBeDefined();
    expect(UNIT_4_4_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_4_PAGE_CONTRACTS)).toHaveLength(13);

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

      const aiCtx = getUnit44StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.pageType, `${step.id} ai pageType`).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);

      const staticContract = UNIT_4_4_PAGE_CONTRACTS[step.id]!;
      const dynamicContract = getUNIT_4_4PageContractFromManifest(manifest!, step.id);
      expect(step.aiContextSpec.deliveryMode).toBe('hidden_page_context');
      expect(staticContract.layout.template, `${step.id} template`).toBe(dynamicContract.layout.template);
      expect(staticContract.interactionKind, `${step.id} interactionKind`).toBe(dynamicContract.interactionKind);
      expect(staticContract.teacherInsightWidgets, `${step.id} widgets`).toEqual(dynamicContract.teacherInsightWidgets);
      expect(staticContract.telemetrySummaryFields, `${step.id} telemetry`).toEqual(dynamicContract.telemetrySummaryFields);
    }

    // Figure separation: fig-01 in step-05 only, fig-02 in step-09 only
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('4-4-fig-01-series-networks-and-root-locus.webp');
    expect(step09Fig.payload?.imageSrc).toBe('4-4-fig-02-bode-desired-and-notch.webp');

    // Handout stepMap & quickchecks bound cleanly
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-4', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    const qcBlocks = parsedHandout.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'quickcheck'));
    expect(qcBlocks).toHaveLength(2);
    expect(qcBlocks.some((b) => b.relatedStepId === 'step-13')).toBe(true);
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '').replace(/:::quickcheck[\s\S]*?:::/g, '')).not.toMatch(/step-0\d|step-1\d/);

    const s05Idx = rawHandout.indexOf('<!-- step-sync: step-05 -->');
    const s06Idx = rawHandout.indexOf('<!-- step-sync: step-06 -->');
    const s09Idx = rawHandout.indexOf('<!-- step-sync: step-09 -->');
    const s10Idx = rawHandout.indexOf('<!-- step-sync: step-10 -->');
    expect(rawHandout.slice(s05Idx, s06Idx)).toContain('4-4-fig-01');
    expect(rawHandout.slice(s09Idx, s10Idx)).toContain('4-4-fig-02');

    // Quiz bias & banned absolute words audit (7 activityCards + 1 quickcheck)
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
          const clean = txt.replaceAll('不完全微分', '');
          for (const w of absWords) {
            expect(clean, `${card.id} banned ${w}`).not.toContain(w);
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
          expect(txt, `qc-4-4#${qcIdxNum + 1} banned ${w}`).not.toContain(w);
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

    // Real WASM verification for step-08 G0(s)=10k/[s(0.5s+1)] (4 beats)
    const expectedBeats = [
      { k: 0.35, wc: 2.3, pm: 41.04, mp: 27.73 },
      { k: 0.55, wc: 3.03, pm: 33.43, mp: 37.02 },
      { k: 1.0, wc: 4.25, pm: 25.18, mp: 48.61 },
      { k: 1.8, wc: 5.84, pm: 18.92, mp: 58.68 },
    ];
    for (const b of expectedBeats) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { gain: b.k, T: 1.0, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 2 },
        undefined,
        {
          plantNumerator: [10],
          plantDenominator: [0.5, 1, 0],
          plantTemplate: 'integrator_first_order',
          gainRange: [0.2, 2.5, 0.05],
          timeHorizonSec: 6,
        },
      );
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(m.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 1);
      expect(m.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 1);
      expect(m.overshootPct, `k=${b.k} mp`).toBeCloseTo(b.mp, 1);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y)), `k=${b.k}`).toBe(true);
    }

    // Scientific refinements persisted across course metadata and KG cards (incl. KP-179 moved to 4-4)
    expect(UNIT_4_4_COURSE_DESCRIPTION).toContain('期望对数特性');
    const kp179 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-179.md'), 'utf8');
    expect(kp179).toContain('4-4');
    expect(kp179).toContain('h=τ/T');
    const kp172 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-172.md'), 'utf8');
    expect(kp172).toContain('φ=-180°-∠G0(sd)');
    expect(kp172).toContain('category: 程序性');
    const kp170 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-170.md'), 'utf8');
    expect(kp170).toContain('5.7106°');
    const kp169 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-169.md'), 'utf8');
    expect(kp169).toContain('5°~10°');
    expect(rawHandout).not.toMatch(/KP-\d+/);

    // Student projection cleanliness
    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    expect(
      studentProjection.steps.every((s) =>
        (s.interactionSpec.activityCards ?? []).every((c) => c.referenceAnswer === undefined),
      ),
    ).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['Rust', 'WASM', 'RK4', 'qc-4-4', 'ext-6-1']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
