import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  buildControlStageLabRequest,
  dampingRegimeLabel,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { buildClassroomStepKonlingContext } from '@/features/interactive/classroom-runtime/konling-context';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
  type InteractiveTeacherControlMode,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_2_3_STEP_AI_CONTEXTS } from '@/lib/unit-2-3-ai-contexts';
import { UNIT_2_3_LESSON_STEPS } from '@/lib/unit-2-3-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-3/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-3/design/2-3-interactive-contract.yaml');
const runtimeHandoutJsonPath = join(repoRoot, 'course-content/runtime/lessons/2-3/interactive-handout.json');

describe('unit 2-3 time-domain benchmark & second-order response course (Classroom 2.0)', () => {
  it('registers the 2-3 AI context registry entry and Classroom 2.0 migration route', () => {
    expect(isClassroom2MigratedRoute('unit-2-3-frequency-response-bode-intro')).toBe(true);
    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-3-frequency-response-bode-intro-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('一阶 3T');
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, second_order_spectrum, code walkthrough, and byte-identical contract', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);

    const totalSec = manifest!.steps.reduce((sum, s) => sum + (s.stageDurationSec ?? 0), 0);
    expect(totalSec).toBe(5400);

    const validTeacherModes = new Set<InteractiveTeacherControlMode>([
      'not_applicable',
      'page_load_open',
      'teacher_toggle',
      'teacher_only',
      'teacher_direct',
    ]);

    expect(UNIT_2_3_LESSON_STEPS).toHaveLength(13);
    manifest!.steps.forEach((step, idx) => {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      const beats = step.beats ?? [];
      expect(beats.length, step.id).toBeGreaterThanOrEqual(1);
      expect(new Set(beats.map((b) => b.id)).size, `${step.id} unique beats`).toBe(beats.length);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const tsStep = UNIT_2_3_LESSON_STEPS[idx];
      expect(step.id).toBe(tsStep.id);
      expect(step.title).toBe(tsStep.title);
      expect(`${Math.round((step.stageDurationSec ?? 0) / 60)} 分钟`).toBe(tsStep.duration);
      expect(validTeacherModes.has(step.teacherControls.releaseActivity), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.openBrowse), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.teacherStepReveal), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.revealReferenceAnswer), step.id).toBe(true);
    });

    for (const qStepId of ['step-03', 'step-12']) {
      const qStep = manifest!.steps.find((s) => s.id === qStepId)!;
      expect(qStep.beats?.length).toBe(qStep.interactionSpec.activityCards?.length);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toMatch(/\b(Rust|WASM|RK4)\b/i);
    expect(studentJson).not.toMatch(/2-3-(fr-|cover-comic|info|intro-video)/);

    const step07Lab = manifest!.steps.find((s) => s.id === 'step-07')?.modules.find((m) => m.id === 's07-lab');
    expect(step07Lab?.payload).toMatchObject({
      capabilityRef: 'control-stage-lab',
      scene: 'second_order_spectrum',
      initialParams: { zeta: 0.25, wn: 2.0 },
    });

    const step11Code = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.id === 's11-code');
    expect(step11Code?.kind).toBe('content.rich');
    const step11Source = String(step11Code?.payload?.source ?? '');
    expect(step11Source.split('\n')).toHaveLength(12);
    expect(step11Source).toContain('Phi_pd');
    expect(step11Source).toContain('fprintf(');
    expect(step11Source).not.toMatch(/(?<![a-zA-Z_])printf\(/);

    const step10Fig = manifest!.steps.find((s) => s.id === 'step-10')?.modules.find((m) => m.id === 's10-fig');
    expect(step10Fig?.payload?.badge).toBe('辨识与阻尼改善对比');

    const quizStepIds = ['step-03', 'step-05', 'step-09', 'step-12'];
    let longestIsCorrectCount = 0;
    let totalQuizCards = 0;
    for (const qId of quizStepIds) {
      const step = manifest!.steps.find((s) => s.id === qId)!;
      expect(step.aiContextSpec?.antiSpoiler, qId).toBe(true);
      const rawTools = (JSON.parse(manifestRaw).steps[qId]?.ai_context_spec?.tools ?? []) as string[];
      expect(rawTools).not.toContain('check_answer');
      for (const card of step.interactionSpec.activityCards ?? []) {
        totalQuizCards += 1;
        const maxLen = Math.max(...card.options.map((o) => o.label.length));
        const ansOpt = card.options.find((o) => o.value === card.referenceAnswer);
        if (ansOpt && ansOpt.label.length === maxLen) {
          longestIsCorrectCount += 1;
        }
      }
    }
    expect(totalQuizCards).toBe(7);
    expect(longestIsCorrectCount).toBeLessThan(2);

    const validTones = new Set(['accent', 'amber', 'stable', 'unstable', 'violet']);
    const step01Pipe = manifest!.steps.find((s) => s.id === 'step-01')?.modules.find((m) => m.id === 'hero-diagram');
    const pipeSpec = step01Pipe?.payload?.diagramSpec as { kind: string; rows: Array<{ id: string; tone: string }> };
    expect(pipeSpec?.kind).toBe('pipeline');
    for (const row of pipeSpec.rows) {
      expect(row.id.length).toBeGreaterThan(0);
      expect(validTones.has(row.tone)).toBe(true);
    }

    const step02 = manifest!.steps.find((s) => s.id === 'step-02')!;
    const step02Road = step02.modules.find((m) => m.id === 's02-roadmap');
    const roadSpec = step02Road?.payload?.diagramSpec as {
      kind: string;
      stages: Array<{ group: number; tone: string }>;
      pillars?: Array<{ group: number; tone: string }>;
    };
    expect(roadSpec?.kind).toBe('roadmap');
    expect(roadSpec.pillars?.length ?? 0).toBeLessThanOrEqual(3);
    const maxRoadmapGroup = (step02.beats?.length ?? 1) - 1;
    for (const stage of roadSpec.stages) {
      expect(typeof stage.group).toBe('number');
      expect(stage.group).toBeLessThanOrEqual(maxRoadmapGroup);
      expect(validTones.has(stage.tone)).toBe(true);
    }
    for (const pillar of roadSpec.pillars ?? []) {
      expect(typeof pillar.group).toBe('number');
      expect(pillar.group).toBeLessThanOrEqual(maxRoadmapGroup);
      expect(validTones.has(pillar.tone)).toBe(true);
    }

    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    expect(step08.beats?.map((b) => b.formulaActiveLineId)).toEqual(['f1', 'f2', 'f3']);
    const step08Form = step08.modules.find((m) => m.id === 's08-formula');
    expect(step08Form?.kind).toBe('content.formula');
    expect(typeof step08Form?.payload?.formula).toBe('string');
    const step10Cmp = manifest!.steps.find((s) => s.id === 'step-10')?.modules.find((m) => m.id === 's10-compare');
    expect(step10Cmp?.payload).toMatchObject({ left: { id: 'compare-left' }, right: { id: 'compare-right' } });
    const step13Info = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    const infoSpec = step13Info?.payload?.diagramSpec as { kind: string; quadrants: Array<{ tone: string }> };
    expect(infoSpec?.kind).toBe('infograph');
    for (const q of infoSpec.quadrants) {
      expect(validTones.has(q.tone)).toBe(true);
    }

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      const expected = UNIT_2_3_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
      expect(ctx.tools).not.toContain('check_answer');
    }
  });

  it('computes second_order_spectrum overshoot (~44.4%) and peak time (~1.62s) for zeta=0.25, wn=2.0 and tight regime boundaries', () => {
    const req = buildControlStageLabRequest(
      'second_order_spectrum',
      { K: 1.0, T: 1.0, zeta: 0.25, wn: 2.0, gain: 1.0 },
    );
    const result = computeControlAnalysisServer(req);
    expect(result.metrics.overshootPct).toBeCloseTo(44.43, 0);
    expect(result.metrics.peakTimeSec).toBeCloseTo(1.62, 1);

    expect(dampingRegimeLabel(0.004).tone).toBe('unstable');
    expect(dampingRegimeLabel(0.01).tone).toBe('accent');
    expect(dampingRegimeLabel(0.99).tone).toBe('accent');
    expect(dampingRegimeLabel(1.0).tone).toBe('stable');
    expect(dampingRegimeLabel(1.01).tone).toBe('amber');
  });

  it('parses 2-3 authoring handout and compiled runtime interactive-handout.json with stepMap & debiased quickchecks', () => {
    const authoringHandoutPath = join(repoRoot, 'course-content/authoring/lessons/2-3/design/2-3-handout.md');
    const markdown = readFileSync(authoringHandoutPath, 'utf8');
    expect(markdown).toContain('2-3-fig-01-first-order-isomorphism.webp');
    expect(markdown).toContain('2-3-fig-02-second-order-zeta.webp');
    expect(markdown).toContain('2-3-fig-03-fopdt-and-damping.webp');
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-3', markdown });
    expect(parsed.sections.length).toBeGreaterThanOrEqual(5);
    expect(Object.keys(parsed.stepMap).sort()).toEqual(
      Array.from({ length: 13 }, (_, idx) => `step-${String(idx + 1).padStart(2, '0')}`),
    );

    const compiled = JSON.parse(readFileSync(runtimeHandoutJsonPath, 'utf8')) as {
      stepMap: Record<string, { anchorId: string; sectionTitle: string }>;
      sections: Array<{
        blocks: Array<{
          type: string;
          cardId?: string;
          blockKey?: string;
          title?: string;
          prompt?: string;
          options?: Array<{ value: string; label: string }>;
          referenceAnswer?: string;
          markdown?: string;
        }>;
      }>;
    };
    expect(Object.keys(compiled.stepMap).sort()).toEqual(Object.keys(parsed.stepMap).sort());
    for (const qId of ['step-03', 'step-05', 'step-09', 'step-12']) {
      expect(compiled.stepMap[qId]?.sectionTitle ?? '', qId).not.toMatch(/3T\/4T|0\.25/);
    }

    const compiledBlocks = compiled.sections.flatMap((sec) => sec.blocks);
    const quickchecks = compiledBlocks.filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(3);
    for (const qc of quickchecks) {
      expect(qc.title ?? '').not.toContain('3T/4T');
      expect(qc.prompt ?? '').not.toContain('0.25');
      const opts = qc.options ?? [];
      expect(opts).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      expect(ansIdx).toBeGreaterThanOrEqual(0);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) =>
        o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\pm|\\approx|\\frac|\\omega_n|\\zeta|\\sigma\\%|\\,/g, '').length,
      );
      expect(rawLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...strippedLens));
      for (const opt of opts) {
        expect(opt.label).not.toMatch(/一定|任取/);
      }
    }

    const octaveDeepDive = compiledBlocks.find((b) => b.blockKey === 'dd-2-3-pd-octave');
    expect(octaveDeepDive?.markdown ?? '').toContain('fprintf(');
    expect(octaveDeepDive?.markdown ?? '').not.toMatch(/(?<![a-zA-Z_])printf\(/);
  });
});
