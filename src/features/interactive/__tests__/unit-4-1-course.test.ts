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
import { getUnit41StepAIContext } from '@/lib/unit-4-1-ai-contexts';
import {
  UNIT_4_1_LESSON_STEPS,
  UNIT_4_1_PAGE_CONTRACTS,
  getUNIT_4_1PageContractFromManifest,
} from '@/lib/unit-4-1-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-1/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-1/design/4-1-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-1/design/4-1-handout.md');

describe('unit 4-1 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 22 modules, exact stepMap, and debiased quizzes', () => {
    expect(isClassroom2MigratedRoute('unit-4-1-design-task-expression')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-1-design-task-expression-v1']).toBeDefined();
    expect(UNIT_4_1_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_1_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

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

      const aiCtx = getUnit41StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);
      const staticContract = UNIT_4_1_PAGE_CONTRACTS[step.id]!;
      const dynamicContract = getUNIT_4_1PageContractFromManifest(manifest!, step.id);
      expect(step.aiContextSpec.deliveryMode).toBe(staticContract.aiDeliveryMode);
      expect(staticContract.layout.template, `${step.id} template`).toBe(dynamicContract.layout.template);
      expect(staticContract.layout.readingOrder, `${step.id} readingOrder`).toEqual(dynamicContract.layout.readingOrder);
      expect(staticContract.interactionKind, `${step.id} interactionKind`).toBe(dynamicContract.interactionKind);
      expect(staticContract.teacherInsightWidgets, `${step.id} widgets`).toEqual(dynamicContract.teacherInsightWidgets);
      expect(staticContract.telemetrySummaryFields, `${step.id} telemetry`).toEqual(dynamicContract.telemetrySummaryFields);
      expect(staticContract.aiDeliveryMode, `${step.id} aiDeliveryMode`).toBe(dynamicContract.aiDeliveryMode);
    }

    // Verify step-04 does not leak step-06 prediction answer
    const step04Json = JSON.stringify(manifest!.steps.find((s) => s.id === 'step-04')!.modules);
    expect(step04Json).not.toContain('对消左半闭环零点');
    expect(step04Json).not.toContain('化解零点超调');

    // Natural anti-spoiler separation: step-05 uses fig-01 only, step-09 reveals fig-02
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('4-1-fig-01-integral-criteria-and-bandwidth-cap.webp');
    expect(step09Fig.payload?.imageSrc).toBe('4-1-fig-02-topology-and-deadbeat-comparison.webp');

    // Verify stepMap bindings & quickcheck bound to step-13
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-1', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    const qcBlocks = parsedHandout.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'quickcheck'));
    expect(qcBlocks).toHaveLength(1);
    expect(qcBlocks[0]?.relatedStepId).toBe('step-13');
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/step-0\d|step-1\d/);

    // Verify handout step-05 holds fig-01, step-07 does not contain ## 四 or fig-02 or 37.055/35.272
    const s05Idx = rawHandout.indexOf('<!-- step-sync: step-05 -->');
    const s06Idx = rawHandout.indexOf('<!-- step-sync: step-06 -->');
    const s07Idx = rawHandout.indexOf('<!-- step-sync: step-07 -->');
    const s08Idx = rawHandout.indexOf('<!-- step-sync: step-08 -->');
    const s09Idx = rawHandout.indexOf('<!-- step-sync: step-09 -->');
    expect(s05Idx).toBeGreaterThan(-1);
    expect(rawHandout.slice(s05Idx, s06Idx)).toContain('4-1-fig-01');
    expect(s07Idx).toBeGreaterThan(-1);
    expect(s08Idx).toBeGreaterThan(s07Idx);
    expect(rawHandout.slice(s07Idx, s08Idx)).not.toContain('## 四');
    expect(s09Idx).toBeGreaterThan(s07Idx);
    const s07Chunk = rawHandout.slice(s07Idx, s09Idx);
    expect(s07Chunk).not.toContain('4-1-fig-02');
    expect(s07Chunk).not.toContain('37.055');
    expect(s07Chunk).not.toContain('35.272');

    // Quiz option bias & banned absolute words audit (both activityCards and handout quickcheck)
    const absWords = ['恒', '均', '完全', '一定', '全部', '任意', '恰好', '必然', '绝对', '总是', '永远', '唯一', '所有', '根本', '必须', '只能', '只要', '立即', '便严格'];
    let longestCorrect = 0;
    let shortestCorrect = 0;
    for (const step of manifest!.steps) {
      for (const card of step.interactionSpec.activityCards ?? []) {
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
    const qcMatch = rawHandout.match(/:::quickcheck[\s\S]*?:::/);
    expect(qcMatch).not.toBeNull();
    const qcRaw = qcMatch![0];
    const qcOpts = [...qcRaw.matchAll(/^option:\s*([A-D])\s*\|\s*(.+)$/gm)].map((m) => ({ value: m[1]!, label: m[2]!.trim() }));
    const qcAns = qcRaw.match(/^answer:\s*([A-D])\s*$/m)?.[1];
    expect(qcOpts).toHaveLength(4);
    expect(qcAns).toBeDefined();
    for (const o of qcOpts) {
      for (const w of absWords) {
        expect(o.label, `quickcheck banned ${w}`).not.toContain(w);
      }
    }
    const qcIdx = qcOpts.findIndex((o) => o.value === qcAns);
    for (const lens of [qcOpts.map((o) => o.label.length), qcOpts.map((o) => o.label.replace(/\s+/g, '').length)]) {
      const mx = Math.max(...lens);
      const mn = Math.min(...lens);
      if (lens[qcIdx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
      if (lens[qcIdx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
    }
    expect(longestCorrect).toBe(0);
    expect(shortestCorrect).toBe(0);

    for (const forbidden of ['饱和', '死区', '极限环', '抗积分饱和', 'Pareto', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout, forbidden).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['饱和', '死区', '极限环', '抗积分饱和', 'Pareto', 'Rust', 'WASM', 'RK4', '模块', 'qc-4-1-criteria-cap-2dof']) {
      expect(studentJson, forbidden).not.toContain(forbidden);
    }
  });

  it('computes 2nd-order feasible_region_challenge 5 presets through real buildControlStageLabRequest', async () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const labMod = manifest!.steps.find((s) => s.id === 'step-08')!.modules.find((m) => m.kind === 'compute.panel')!;
    const payload = labMod.payload as Record<string, unknown>;
    expect(payload.scene).toBe('feasible_region_challenge');

    const feasible = payload.feasibleRegion as {
      maxOvershootPercent: number;
      maxSettlingTimeSec: number;
      minZeta: number;
      minSigma: number;
    };

    const cases = [
      { zeta: 0.50, wn: 2.0, ok: false, osMin: 16.0, osMax: 16.6 },
      { zeta: 0.70, wn: 2.0, ok: true, osMin: 4.4, osMax: 4.8 },
      { zeta: 0.70, wn: 4.0, ok: true, tsMin: 1.4, tsMax: 1.6 },
      { zeta: 0.91, wn: 4.0, ok: true, osMin: 0.0, osMax: 0.3 },
      { zeta: 1.00, wn: 4.0, ok: true, tsMin: 1.35, tsMax: 1.55 },
    ];

    for (const c of cases) {
      const req = buildControlStageLabRequest('feasible_region_challenge', { K: 1, T: 1, gain: 1, zeta: c.zeta, wn: c.wn }, feasible);
      const res = await computeAnalysisServer(req);
      expect(res.result.teachingAnnotations?.feasibleRegionSatisfied, `(${c.zeta},${c.wn})`).toBe(c.ok);
      if (c.osMin !== undefined && c.osMax !== undefined) {
        expect(res.result.metrics.overshootPct).toBeGreaterThan(c.osMin);
        expect(res.result.metrics.overshootPct).toBeLessThan(c.osMax);
      }
      if (c.tsMin !== undefined && c.tsMax !== undefined) {
        expect(res.result.metrics.settlingTimeSec).toBeGreaterThan(c.tsMin);
        expect(res.result.metrics.settlingTimeSec).toBeLessThan(c.tsMax);
      }
    }
  });
});
