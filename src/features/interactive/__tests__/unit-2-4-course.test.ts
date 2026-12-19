import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import {
  buildControlStageLabMetrics,
  buildControlStageLabRequest,
  NyquistMiniSvg,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import { buildNonShipLabTelemetryPayload } from '@/features/interactive/classroom-runtime/student-stage';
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
import { UNIT_2_4_STEP_AI_CONTEXTS } from '@/lib/unit-2-4-ai-contexts';
import { UNIT_2_4_LESSON_STEPS, UNIT_2_4_PAGE_CONTRACTS } from '@/lib/unit-2-4-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-4/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-4/design/2-4-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-4/design/2-4-handout.md');
const runtimeHandoutJsonPath = join(repoRoot, 'course-content/runtime/lessons/2-4/interactive-handout.json');

describe('unit 2-4 frequency response physical premise & polar plots (Classroom 2.0)', () => {
  it('registers the 2-4 AI context registry entry and Classroom 2.0 migration route', () => {
    expect(isClassroom2MigratedRoute('unit-2-4-nyquist-margin-entry')).toBe(true);
    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-4-nyquist-margin-entry-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('1/(jω)');
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, Nyquist polar lab, formula theater, and byte-identical contract', () => {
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

    expect(UNIT_2_4_LESSON_STEPS).toHaveLength(13);
    manifest!.steps.forEach((step, idx) => {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      const beats = step.beats ?? [];
      expect(beats.length, step.id).toBeGreaterThanOrEqual(1);
      expect(new Set(beats.map((b) => b.id)).size, `${step.id} unique beats`).toBe(beats.length);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const tsStep = UNIT_2_4_LESSON_STEPS[idx];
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
    expect(studentJson).not.toMatch(/2-4-(fd-|cover-comic|info|intro-video)/);
    expect(studentJson).not.toMatch(/相角裕度|幅值裕度|伯德图|Bode/);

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

    const step04 = manifest!.steps.find((s) => s.id === 'step-04')!;
    expect(step04.beats?.map((b) => b.formulaActiveLineId)).toEqual(['f1', 'f2', 'f3']);
    const step07Fig = manifest!.steps.find((s) => s.id === 'step-07')?.modules.find((m) => m.id === 's07-fig');
    expect(step07Fig?.payload?.badge).toBe('镜像对称与典型极坐标轨迹');

    const step09Lab = manifest!.steps.find((s) => s.id === 'step-09')?.modules.find((m) => m.id === 's09-lab');
    expect(step09Lab?.payload).toMatchObject({
      capabilityRef: 'control-stage-lab',
      scene: 'bode_nyquist_lab',
      lockFreqView: 'nyquist',
      hideMargins: true,
      plantTemplate: 'integrator_first_order',
      initialParams: { gain: 1.0, T: 0.5 },
    });

    const step11Code = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.id === 's11-code');
    const step11Source = String(step11Code?.payload?.source ?? '');
    expect(step11Source.split('\n')).toHaveLength(11);
    expect(step11Source).toContain('fprintf(');
    expect(step11Source).not.toMatch(/(?<![a-zA-Z_])printf\(/);

    const quizStepIds = ['step-03', 'step-06', 'step-10', 'step-12'];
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
    expect(longestIsCorrectCount).toBe(0);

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
      const expected = UNIT_2_4_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
      expect(ctx.tools).not.toContain('check_answer');
    }
  });

  it('computes integrator_first_order Nyquist points for K=1.0, T=0.5 with Q3 vertical asymptote U=-0.5', () => {
    const req = buildControlStageLabRequest(
      'bode_nyquist_lab',
      { K: 1.0, T: 0.5, zeta: 0.5, wn: 2.0, gain: 1.0 },
      undefined,
      { plantTemplate: 'integrator_first_order' },
    );
    expect(req.plant.denominator).toEqual([0.5, 1, 0]);
    const result = computeControlAnalysisServer(req);
    const pts = result.nyquist?.positivePoints ?? result.nyquist?.points ?? [];
    expect(pts.length).toBeGreaterThan(20);
    expect(pts.every((p) => p.re <= 0.01 && p.re >= -0.52 && p.im <= 0.01)).toBe(true);
  });

  it('parses 2-4 authoring handout and compiled runtime interactive-handout.json cleanly', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).toContain('2-4-fig-01-sinusoidal-stability-premise.webp');
    expect(markdown).toContain('2-4-fig-02-polar-symmetry-and-elements.webp');
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-4', markdown });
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
          title?: string;
          prompt?: string;
          options?: Array<{ value: string; label: string }>;
          referenceAnswer?: string;
        }>;
      }>;
    };
    expect(Object.keys(compiled.stepMap).sort()).toEqual(Object.keys(parsed.stepMap).sort());
    for (const qId of ['step-03', 'step-06', 'step-10', 'step-12']) {
      expect(compiled.stepMap[qId]?.sectionTitle ?? '', qId).not.toMatch(/偏置|负实轴|U=-KT/);
    }

    const quickchecks = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(2);
    for (const qc of quickchecks) {
      const opts = qc.options ?? [];
      expect(opts).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      expect(ansIdx).toBeGreaterThanOrEqual(0);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) =>
        o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,/g, '').length,
      );
      expect(rawLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...strippedLens));
      for (const opt of opts) {
        expect(opt.label).not.toMatch(/一定|必然|完全|永不|绝不/);
      }
    }
  });

  it('keeps unrevealed student projections, compiled step-sync sections, AI context, and Nyquist asymptotes compliant (R1 closure)', () => {
    const raw = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    const manifest = normalizeInteractiveRuntimeManifest(raw, {
      lessonId: '2-4',
      expectedRouteSegment: 'unit-2-4-nyquist-margin-entry',
    });
    expect(manifest).not.toBeNull();

    // 1. Student unrevealed projection for all quiz steps must contain zero answer spoilers
    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    const studentSpoilerPattern = /\(-1,\s*j0\)|重极点归零|U\s*=\s*-KT|纯延迟.*单位圆/;
    for (const qId of ['step-03', 'step-06', 'step-10', 'step-12']) {
      const step = studentProjection.steps.find((s) => s.id === qId);
      expect(step, qId).toBeDefined();
      const serialized = JSON.stringify({
        title: step!.title,
        subtitle: step!.subtitle,
        beats: step!.beats,
        modules: step!.modules.map((m) => ({
          id: m.id,
          title: m.title,
          payload: m.payload,
        })),
        activityCards: step!.interactionSpec?.activityCards?.map((c) => ({
          id: c.id,
          title: c.title,
          prompt: c.prompt,
        })),
      });
      expect(serialized, qId).not.toMatch(studentSpoilerPattern);
    }

    // 2. Compiled runtime handout maps every step-01..step-13 via real anchorId to non-empty sections and keeps quiz drawers spoiler-free
    const compiledHandout = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/2-4/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; title: string; blocks: unknown[]; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string; sectionTitle: string }>;
    };
    const allStepIds = Array.from({ length: 13 }, (_, idx) => `step-${String(idx + 1).padStart(2, '0')}`);
    for (const stepId of allStepIds) {
      const mapping = compiledHandout.stepMap[stepId];
      expect(mapping, `${stepId} stepMap`).toBeDefined();
      expect(mapping.anchorId, `${stepId} anchorId`).toBeTruthy();
      const matched = compiledHandout.sections.filter((s) => s.stepIds?.includes(stepId));
      const primary = compiledHandout.sections.find((s) => s.anchorId === mapping.anchorId);
      expect(primary, `${stepId} primary section`).toBeDefined();
      expect(primary!.blocks.length, `${stepId} primary non-empty blocks`).toBeGreaterThan(0);
      expect(matched.length, `${stepId} matched sections`).toBeGreaterThan(0);
      for (const sec of matched) {
        expect(sec.blocks.length, `${stepId}:${sec.anchorId} non-empty blocks`).toBeGreaterThan(0);
      }
    }
    expect(compiledHandout.stepMap['step-04'].sectionTitle).toContain('1.1 正弦稳态响应的严格导出');
    const step07MatchedTitles = compiledHandout.sections
      .filter((s) => s.stepIds?.includes('step-07'))
      .map((s) => s.title)
      .join(' | ');
    expect(step07MatchedTitles).toContain('2.2');
    expect(step07MatchedTitles).toContain('3.1');

    for (const qId of ['step-03', 'step-06', 'step-10', 'step-12']) {
      const qSections = compiledHandout.sections.filter((s) => s.stepIds?.includes(qId));
      const primary = compiledHandout.sections.find((s) => s.anchorId === compiledHandout.stepMap[qId].anchorId);
      const allDrawerSecs = qSections.length > 0 ? qSections : primary ? [primary] : [];
      expect(allDrawerSecs, `${qId} single neutral drawer section`).toHaveLength(1);
      const secText = JSON.stringify(allDrawerSecs);
      expect(secText, `${qId} drawer text`).not.toMatch(
        /\(-1,\s*j0\)|重极点归零|U\s*=\s*-KT|纯延迟|系统甲|√3|\\sqrt\{3\}|左半开平面|左半平面极点/,
      );
    }

    // 3. NyquistMiniSvg renders full-range asymptote U = -KT without right/left viewport clamping up to KT = 6.25
    const asymptoteXCoords: number[] = [];
    for (const [gain, T] of [
      [1.0, 0.5],
      [1.6, 1.0],
      [2.0, 2.0],
      [2.5, 2.5],
    ]) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { K: gain, T, zeta: 0.5, wn: 2.0, gain },
        undefined,
        { plantTemplate: 'integrator_first_order' },
      );
      const res = computeControlAnalysisServer(req);
      const html = renderToStaticMarkup(
        createElement(NyquistMiniSvg, {
          result: res,
          hideMargins: true,
          plantTemplate: 'integrator_first_order',
          asymptoteU: -gain * T,
        }),
      );
      const match = html.match(/data-testid="nyquist-asymptote-line"[^>]*x1="([^"]+)"|x1="([^"]+)"[^>]*data-testid="nyquist-asymptote-line"/);
      expect(match, `KT=${gain * T} asymptote line`).not.toBeNull();
      const x1 = Number(match![1] ?? match![2]);
      expect(Number.isFinite(x1)).toBe(true);
      expect(x1).toBeGreaterThan(0);
      expect(x1).toBeLessThan(360);
      asymptoteXCoords.push(x1);
    }
    expect(asymptoteXCoords[3]).toBeLessThan(asymptoteXCoords[2]);
    expect(asymptoteXCoords[2]).toBeLessThan(asymptoteXCoords[1]);
    expect(asymptoteXCoords[1]).toBeLessThan(asymptoteXCoords[0]);

    // 4. Production buildControlStageLabMetrics nulls margins under hideMargins=true and shields Konling AI context
    const step09 = manifest!.steps.find((s) => s.id === 'step-09')!;
    const labReq09 = buildControlStageLabRequest(
      'bode_nyquist_lab',
      { K: 2.5, T: 2.5, zeta: 0.5, wn: 2.0, gain: 2.5 },
      undefined,
      { plantTemplate: 'integrator_first_order' },
    );
    const labRes09 = computeControlAnalysisServer(labReq09);
    expect(typeof labRes09.metrics.phaseMarginDeg).toBe('number');
    const prodMetrics = buildControlStageLabMetrics(labRes09, { hideMargins: true, intuitiveLabels: false });
    expect(prodMetrics.phaseMarginDeg).toBeNull();
    expect(prodMetrics.gainMarginDb).toBeNull();
    const konlingCtx = buildClassroomStepKonlingContext({
      manifest: manifest!,
      step: step09,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'bode_nyquist_lab',
        params: { K: 2.5, T: 2.5 },
        metrics: prodMetrics,
      },
    });
    expect(konlingCtx.systemPromptExtension).toContain('K=2.5');
    expect(konlingCtx.systemPromptExtension).not.toMatch(/相角裕度|幅值裕度|γ|Kg/);

    // 5. step-09 telemetry payload maps K -> gain matching contract, 4 beats match documented presets, and step-11 is Octave compatible
    expect(UNIT_2_4_PAGE_CONTRACTS['step-09'].telemetrySummaryFields).toEqual(['gain', 'T', 'timeOnStep']);
    const telemetryPayload = buildNonShipLabTelemetryPayload({
      scene: 'bode_nyquist_lab',
      params: { K: 2.5, T: 2.5 },
      metrics: prodMetrics,
    });
    expect(telemetryPayload).toEqual({
      scene: 'bode_nyquist_lab',
      gain: 2.5,
      K: 2.5,
      T: 2.5,
    });
    const beatPresets = step09.beats.map((b) => {
      const p = b.plotState as Record<string, number> | undefined;
      return [p?.gain, p?.T];
    });
    expect(beatPresets).toEqual([
      [1.0, 0.5],
      [1.5, 0.5],
      [1.0, 1.2],
      [2.0, 0.8],
    ]);

    const step11 = manifest!.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('linspace');
    expect(codeSrc).toContain('freqresp');
    expect(codeSrc).not.toContain('evalfr');
  });
});
