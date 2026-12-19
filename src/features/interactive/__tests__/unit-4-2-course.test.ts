import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { getUnit42StepAIContext } from '@/lib/unit-4-2-ai-contexts';
import {
  UNIT_4_2_LESSON_STEPS,
  UNIT_4_2_PAGE_CONTRACTS,
  getUNIT_4_2PageContractFromManifest,
} from '@/lib/unit-4-2-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-2/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-2/design/4-2-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-2/design/4-2-handout.md');

describe('unit 4-2 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 22 modules, exact stepMap, and debiased quizzes', async () => {
    expect(isClassroom2MigratedRoute('unit-4-2-controller-selection-first-start')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-2-controller-selection-first-start-v1']).toBeDefined();
    expect(UNIT_4_2_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_2_PAGE_CONTRACTS)).toHaveLength(13);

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
    expect(manifest!.steps.reduce((acc, s) => acc + s.modules.length, 0)).toBe(22);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const aiCtx = getUnit42StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.pageType, `${step.id} ai pageType`).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);

      const staticContract = UNIT_4_2_PAGE_CONTRACTS[step.id]!;
      const dynamicContract = getUNIT_4_2PageContractFromManifest(manifest!, step.id);
      expect(step.aiContextSpec.deliveryMode).toBe(staticContract.aiDeliveryMode);
      expect(staticContract.layout.template, `${step.id} template`).toBe(dynamicContract.layout.template);
      expect(staticContract.layout.readingOrder, `${step.id} readingOrder`).toEqual(dynamicContract.layout.readingOrder);
      expect(staticContract.interactionKind, `${step.id} interactionKind`).toBe(dynamicContract.interactionKind);
      expect(staticContract.teacherInsightWidgets, `${step.id} widgets`).toEqual(dynamicContract.teacherInsightWidgets);
      expect(staticContract.telemetrySummaryFields, `${step.id} telemetry`).toEqual(dynamicContract.telemetrySummaryFields);
      expect(staticContract.aiDeliveryMode, `${step.id} aiDeliveryMode`).toBe(dynamicContract.aiDeliveryMode);
    }

    // Verify step-04 does not leak step-06 LQG breach answer
    const step04Json = JSON.stringify(manifest!.steps.find((s) => s.id === 'step-04')!.modules);
    expect(step04Json).not.toContain('0.0785');
    expect(step04Json).not.toContain('1.5119');
    expect(step04Json).not.toContain('H=3');

    // Figure separation: step-05 uses fig-01 only, step-09 & step-10 reveal fig-02
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    const step10Fig = manifest!.steps.find((s) => s.id === 'step-10')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('4-2-fig-01-waterbed-and-bandwidth-squeeze.webp');
    expect(step09Fig.payload?.imageSrc).toBe('4-2-fig-02-loop-shaping-and-kalman-disk.webp');
    expect(step10Fig.payload?.imageSrc).toBe('4-2-fig-02-loop-shaping-and-kalman-disk.webp');

    // Verify stepMap bindings & quickcheck bound to step-13
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-2', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    const qcBlocks = parsedHandout.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'quickcheck'));
    expect(qcBlocks).toHaveLength(1);
    expect(qcBlocks[0]?.relatedStepId).toBe('step-13');
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/step-0\d|step-1\d/);

    // Verify handout step-05 holds fig-01, step-09 holds fig-02
    const s05Idx = rawHandout.indexOf('<!-- step-sync: step-05 -->');
    const s06Idx = rawHandout.indexOf('<!-- step-sync: step-06 -->');
    const s09Idx = rawHandout.indexOf('<!-- step-sync: step-09 -->');
    const s10Idx = rawHandout.indexOf('<!-- step-sync: step-10 -->');
    expect(rawHandout.slice(s05Idx, s06Idx)).toContain('4-2-fig-01');
    expect(rawHandout.slice(s09Idx, s10Idx)).toContain('4-2-fig-02');

    // Quiz option bias & banned absolute words audit (both 7 activityCards and 1 handout quickcheck)
    const absWords = ['恒', '均', '完全', '一定', '全部', '任意', '恰好', '必然', '绝对', '总是', '永远', '唯一', '所有', '根本', '必须', '只能', '只要', '立即', '便严格', '即可', '皆能', '都构成'];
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

    // Also audit handout quickcheck
    const qcMatch = rawHandout.match(/:::quickcheck[\s\S]*?:::/);
    expect(qcMatch).not.toBeNull();
    const qcText = qcMatch![0];
    const qcPrompt = qcText.match(/^prompt:\s*(.+)$/m)![1]!;
    const qcOpts = [...qcText.matchAll(/^option:\s*([A-D])\s*\|\s*(.+)$/gm)].map((m) => ({ value: m[1]!, label: m[2]! }));
    const qcAns = qcText.match(/^answer:\s*([A-D])$/m)![1]!;
    const qcLabels = qcOpts.map((o) => o.label);
    for (const txt of [qcPrompt, ...qcLabels]) {
      for (const w of absWords) {
        expect(txt, `qc-4-2 banned ${w}`).not.toContain(w);
      }
    }
    const qcIdx = qcOpts.findIndex((o) => o.value === qcAns);
    for (const lens of [qcLabels.map((t) => t.length), qcLabels.map((t) => t.replace(/\s+/g, '').length)]) {
      const mx = Math.max(...lens);
      const mn = Math.min(...lens);
      if (lens[qcIdx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
      if (lens[qcIdx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
    }
    expect(longestCorrect).toBe(0);
    expect(shortestCorrect).toBe(0);

    // Real WASM verification for step-08 scalar LQG (H=3) 5 beats (incl. DC |S(0)|)
    const expectedBeats: Array<{ k: number; stable: boolean; pmDeg?: number; wc?: number; ms?: number }> = [
      { k: 0.52, stable: false },
      { k: 0.6, stable: true, pmDeg: 17.18, wc: 0.3987, ms: 12.5 },
      { k: 0.8, stable: true, pmDeg: 33.64, wc: 0.9971, ms: 2.273 },
      { k: 1.0, stable: true, pmDeg: 38.94, wc: 1.4142, ms: 1.512 },
      { k: 1.3, stable: true, pmDeg: 41.52, wc: 1.9391, ms: 1.513 },
    ];
    for (const b of expectedBeats) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { gain: b.k, T: 1.0, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 2 },
        undefined,
        {
          plantNumerator: [9],
          plantDenominator: [1, 4, -5],
          gainRange: [0.4, 1.4, 0.02],
          timeHorizonSec: 12,
        },
      );
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m.closedLoopStable, `k=${b.k}`).toBe(b.stable);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y)), `k=${b.k}`).toBe(true);
      if (b.stable) {
        expect(m.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pmDeg!, 1);
        expect(m.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc!, 3);
        // Exact analytical DC-included sup|S(jw)| for L(s)=9k/[(s-1)(s+5)]
        const ws = [0, ...Array.from({ length: 2000 }, (_, i) => 10 ** (-4 + (6 * i) / 1999))];
        const msVal = Math.max(
          ...ws.map((w) => {
            const reDen = -w * w + (9 * b.k - 5);
            const imDen = 4 * w;
            const reNum = -w * w - 5;
            const imNum = 4 * w;
            return Math.hypot(reNum, imNum) / Math.hypot(reDen, imDen);
          }),
        );
        expect(msVal, `k=${b.k} Ms`).toBeCloseTo(b.ms!, 2);
      }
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
    for (const forbidden of ['Rust', 'WASM', 'RK4', 'qc-4-2', 'ext-6-1', '饱和', '死区', '极限环', '抗积分饱和', 'Pareto']) {
      expect(studentJson).not.toContain(forbidden);
    }
  }, 30000);
});
