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
import { getUnit39StepAIContext } from '@/lib/unit-3-9-ai-contexts';
import {
  UNIT_3_9_LESSON_STEPS,
  UNIT_3_9_PAGE_CONTRACTS,
  buildUNIT_3_9SubmissionTelemetry,
} from '@/lib/unit-3-9-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/3-9/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/3-9/design/3-9-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/3-9/design/3-9-handout.md');

describe('unit 3-9 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, and clean student-facing copy', () => {
    expect(isClassroom2MigratedRoute('unit-3-9-cross-domain-mapping-lab')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-3-9-cross-domain-mapping-lab-v1']).toBeDefined();
    expect(UNIT_3_9_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_3_9_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);

    const totalSec = manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0);
    expect(totalSec).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const aiCtx = getUnit39StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);
      expect(step.aiContextSpec.deliveryMode).toBe(UNIT_3_9_PAGE_CONTRACTS[step.id]!.aiDeliveryMode);
    }

    // Verify P1-02 blind figure isolation: step-05 MUST use blind preview, step-07 reveals full annotated figure
    const step05Fig = manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')!;
    const step07Fig = manifest!.steps.find((s) => s.id === 'step-07')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step05Fig.payload?.imageSrc).toBe('3-9-fig-01-four-version-blind.webp');
    expect(step07Fig.payload?.imageSrc).toBe('3-9-fig-01-four-version-comparison.webp');

    // Verify P1-01 real handout parsing: 13 stepMap entries, quickcheck bound to step-13, zero raw :::step-sync
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '3-9', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    for (let i = 1; i <= 13; i++) {
      expect(parsedHandout.stepMap[`step-${String(i).padStart(2, '0')}`]).toBeTruthy();
    }
    expect(parsedHandout.stepMap['step-03']?.sectionTitle).toContain('0.3');
    expect(parsedHandout.stepMap['step-04']?.sectionTitle).toContain('实验一');
    expect(parsedHandout.stepMap['step-04']?.anchorId).not.toBe(parsedHandout.stepMap['step-03']?.anchorId);
    expect(parsedHandout.stepMap['step-13']?.sectionTitle).toContain('验收产出');
    expect(rawHandout).not.toContain(':::step-sync');
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '')).not.toContain('step-08');
    const qcBlocks = parsedHandout.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'quickcheck'));
    expect(qcBlocks).toHaveLength(1);
    expect(qcBlocks[0]?.relatedStepId).toBe('step-13');
    expect(rawHandout).toContain('id="qc-3-9-four-version-and-car"');

    // Verify option length balance & zero banned absolute words across all 6 classroom quiz cards
    const absWords = ['恒', '均', '完全', '一定', '全部', '任意', '恰好', '必然', '绝对', '总是', '永远', '唯一', '所有', '根本', '必须', '只能'];
    let longestCorrect = 0;
    let shortestCorrect = 0;
    for (const step of manifest!.steps) {
      for (const card of step.interactionSpec.activityCards ?? []) {
        const opts = card.options ?? [];
        const ans = card.referenceAnswer;
        const labels = opts.map((o) => o.label);
        for (const txt of [card.prompt, ...labels]) {
          for (const w of absWords) {
            expect(txt, `${card.id} banned ${w}`).not.toContain(w);
          }
        }
        const idx = opts.findIndex((o) => o.value === ans);
        expect(idx, card.id).toBeGreaterThanOrEqual(0);
        for (const lens of [labels.map((t) => t.length), labels.map((t) => t.replace(/\s+/g, '').length)]) {
          const mx = Math.max(...lens);
          const mn = Math.min(...lens);
          if (lens[idx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
          if (lens[idx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
        }
      }
    }
    expect(longestCorrect).toBe(0);
    expect(shortestCorrect).toBe(0);

    for (const forbidden of ['三频段', '饱和', '死区', '极限环', 'Rust', 'WASM', 'RK4']) {
      expect(rawHandout, forbidden).not.toContain(forbidden);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    expect(
      studentProjection.steps.every((s) =>
        (s.interactionSpec.activityCards ?? []).every((c) => c.referenceAnswer === undefined),
      ),
    ).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    for (const forbidden of ['三频段', '饱和', '死区', '极限环', 'Rust', 'WASM', 'RK4', '模块', 'qc-3-9-four-version-and-car']) {
      expect(studentJson, forbidden).not.toContain(forbidden);
    }
  });

  it('computes Car Lab bode_nyquist_lab presets through the real buildControlStageLabRequest builder', async () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const labMod = manifest!.steps.find((s) => s.id === 'step-08')!.modules.find((m) => m.kind === 'compute.panel')!;
    const payload = labMod.payload as Record<string, unknown>;
    expect(payload.scene).toBe('bode_nyquist_lab');
    expect(payload.gainRange).toEqual([0.2, 2.5, 0.05]);

    const cfg = {
      plantNumerator: payload.plantNumerator as number[],
      plantDenominator: payload.plantDenominator as number[],
      gainRange: payload.gainRange as [number, number, number],
      settlingBandRatio: payload.settlingBandRatio as number,
      timeHorizonSec: payload.timeHorizonSec as number,
    };

    const cases = [
      { gain: 0.3, stable: false },
      { gain: 0.5, stable: true, pmMin: 29.0, pmMax: 30.0 },
      { gain: 1.0, stable: true, pmMin: 52.8, pmMax: 53.5, wcMin: 1.98, wcMax: 2.02 },
      { gain: 1.5, stable: true, pmMin: 63.0, pmMax: 64.2 },
      { gain: 2.0, stable: true, pmMin: 69.0, pmMax: 70.1 },
    ];

    for (const c of cases) {
      const req = buildControlStageLabRequest('bode_nyquist_lab', { K: 1, gain: c.gain, T: 1, zeta: 0.7, wn: 1 }, undefined, cfg);
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m?.closedLoopStable, `gain=${c.gain}`).toBe(c.stable);
      if (c.pmMin !== undefined && c.pmMax !== undefined) {
        expect(m?.phaseMarginDeg, `PM gain=${c.gain}`).toBeGreaterThan(c.pmMin);
        expect(m?.phaseMarginDeg, `PM gain=${c.gain}`).toBeLessThan(c.pmMax);
      }
      if (c.wcMin !== undefined && c.wcMax !== undefined) {
        expect(m?.gainCrossoverRadPerSec, `wc gain=${c.gain}`).toBeGreaterThan(c.wcMin);
        expect(m?.gainCrossoverRadPerSec, `wc gain=${c.gain}`).toBeLessThan(c.wcMax);
      }
      const pts = res.result.nyquist?.points ?? [];
      expect(pts.length, `nyquist gain=${c.gain}`).toBeGreaterThan(100);
    }
  });

  it('preserves submission telemetry assessmentKind mapping for 13-step pretest/posttest', () => {
    expect(
      buildUNIT_3_9SubmissionTelemetry({ stepId: 'step-03', submittedAt: 100, answers: { q1: 'B' } }).assessmentKind,
    ).toBe('pretest');
    expect(
      buildUNIT_3_9SubmissionTelemetry({ stepId: 'step-12', submittedAt: 200, answers: { q1: 'A' } }).assessmentKind,
    ).toBe('posttest');
    expect(
      buildUNIT_3_9SubmissionTelemetry({ stepId: 'step-08', submittedAt: 300, answers: { gain: '1.0' } }).assessmentKind,
    ).toBe('activity');
  });
});
