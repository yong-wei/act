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
import { getUnit310StepAIContext } from '@/lib/unit-3-10-ai-contexts';
import {
  UNIT_3_10_LESSON_STEPS,
  UNIT_3_10_PAGE_CONTRACTS,
  buildUNIT_3_10SubmissionTelemetry,
} from '@/lib/unit-3-10-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-10/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-10/design/3-10-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-10/design/3-10-handout.md');

describe('unit 3-10 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, exact stepMap, and debiased quizzes', () => {
    expect(isClassroom2MigratedRoute('unit-3-10-three-domain-synthesis-and-co2')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-10-three-domain-synthesis-and-co2-v1']).toBeDefined();
    expect(UNIT_3_10_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_3_10_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const aiCtx = getUnit310StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);
      expect(step.aiContextSpec.deliveryMode).toBe(UNIT_3_10_PAGE_CONTRACTS[step.id]!.aiDeliveryMode);
    }

    // Verify natural anti-spoiler separation: step-05 uses fig-01 only, step-09 reveals fig-02
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('3-10-fig-01-closed-loop-specs-and-three-bands.webp');
    expect(step09Fig.payload?.imageSrc).toBe('3-10-fig-02-three-domain-and-co2-perturbation.webp');

    // Verify exact stepMap bindings and quickcheck bound to step-13
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-10', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(parsedHandout.stepMap['step-03']?.sectionTitle).toContain('0.3');
    expect(parsedHandout.stepMap['step-04']?.sectionTitle).toContain('闭环频域指标');
    expect(parsedHandout.stepMap['step-08']?.sectionTitle).toContain('实时频域实验台');
    expect(parsedHandout.stepMap['step-13']?.sectionTitle).toContain('验收产出');
    const qcBlocks = parsedHandout.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'quickcheck'));
    expect(qcBlocks).toHaveLength(1);
    expect(qcBlocks[0]?.relatedStepId).toBe('step-13');
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/step-0\d|step-1\d/);

    // Verify handout step-07 section does not leak fig-02 or CO2 first-fail answer (9.06%)
    const step07Start = rawHandout.indexOf('<!-- step-sync: step-07 -->');
    const step09Start = rawHandout.indexOf('<!-- step-sync: step-09 -->');
    expect(step07Start).toBeGreaterThan(-1);
    expect(step09Start).toBeGreaterThan(step07Start);
    const step07Chunk = rawHandout.slice(step07Start, step09Start);
    expect(step07Chunk).not.toContain('3-10-fig-02');
    expect(step07Chunk).not.toMatch(/9\.06\\?%/);

    // Quiz option bias & banned absolute words audit (both classroom activity_cards and handout quickcheck)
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

    // Verify step-11 terminal display matches exact Octave maxRe (-0.5094)
    const step11Out = JSON.stringify(manifest!.steps.find((s) => s.id === 'step-11')!.modules);
    expect(step11Out).toContain('K*=14.625(-0.5094)');
    expect(step11Out).not.toContain('-0.5091');

    for (const forbidden of ['饱和', '死区', '极限环', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout, forbidden).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['饱和', '死区', '极限环', 'Rust', 'WASM', 'RK4', '模块', 'qc-3-10-bands-and-flex']) {
      expect(studentJson, forbidden).not.toContain(forbidden);
    }
  });

  it('computes 5th-order flex mode bode_nyquist_lab presets through real buildControlStageLabRequest', async () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const labMod = manifest!.steps.find((s) => s.id === 'step-08')!.modules.find((m) => m.kind === 'compute.panel')!;
    const payload = labMod.payload as Record<string, unknown>;
    expect(payload.scene).toBe('bode_nyquist_lab');
    expect(payload.gainRange).toEqual([5, 40, 0.5]);

    const cfg = {
      plantNumerator: payload.plantNumerator as number[],
      plantDenominator: payload.plantDenominator as number[],
      gainRange: payload.gainRange as [number, number, number],
      settlingBandRatio: payload.settlingBandRatio as number,
      timeHorizonSec: payload.timeHorizonSec as number,
    };

    const cases = [
      { gain: 10, stable: true, pmMin: 58.1, pmMax: 58.5 },
      { gain: 14.625, stable: true, pmMin: 46.2, pmMax: 46.5, wcMin: 1.128, wcMax: 1.134 },
      { gain: 24, stable: true, pmMin: 25.4, pmMax: 25.8 },
      { gain: 30, stable: true, pmMin: 11.7, pmMax: 12.1 },
      { gain: 36, stable: false },
    ];

    for (const c of cases) {
      const req = buildControlStageLabRequest('bode_nyquist_lab', { K: 1, gain: c.gain, T: 1, zeta: 0.7, wn: 1 }, undefined, cfg);
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m?.closedLoopStable, `K*=${c.gain}`).toBe(c.stable);
      if (c.pmMin !== undefined && c.pmMax !== undefined) {
        expect(m?.phaseMarginDeg, `PM K*=${c.gain}`).toBeGreaterThan(c.pmMin);
        expect(m?.phaseMarginDeg, `PM K*=${c.gain}`).toBeLessThan(c.pmMax);
      }
      if (c.wcMin !== undefined && c.wcMax !== undefined) {
        expect(m?.gainCrossoverRadPerSec, `wc K*=${c.gain}`).toBeGreaterThan(c.wcMin);
        expect(m?.gainCrossoverRadPerSec, `wc K*=${c.gain}`).toBeLessThan(c.wcMax);
      }
    }
  });

  it('preserves submission telemetry assessmentKind mapping for 13-step pretest/posttest', () => {
    expect(buildUNIT_3_10SubmissionTelemetry({ stepId: 'step-03', submittedAt: 100, answers: { q1: 'A' } }).assessmentKind).toBe('pretest');
    expect(buildUNIT_3_10SubmissionTelemetry({ stepId: 'step-12', submittedAt: 200, answers: { q1: 'B' } }).assessmentKind).toBe('posttest');
    expect(buildUNIT_3_10SubmissionTelemetry({ stepId: 'step-08', submittedAt: 300, answers: { gain: '14.625' } }).assessmentKind).toBe('activity');
  });
});
