import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import {
  BodeMiniSvg,
  StepResponseSvg,
  buildControlStageLabMetrics,
  buildControlStageLabRequest,
  classifyStabilityStatus,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { buildClassroomStepKonlingContext } from '@/features/interactive/classroom-runtime/konling-context';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import {
  buildNonShipLabTelemetryPayload,
  isQuizSpoilerProtectedStep,
  resolveActiveQuizCardId,
  resolveRevealedCardIdsForStep,
} from '@/features/interactive/classroom-runtime/student-stage';
import type { ClassroomStageSyncPayload } from '@/features/interactive/classroom-runtime/types';
import {
  ClassroomHandoutCompanion,
  selectCompanionHandoutSections,
} from '@/features/interactive/handout-reader/classroom-handout-companion';
import { COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY } from '@/features/interactive/course-submission-gate-inventory';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_EVIDENCE_SPEC_OVERRIDES } from '@/lib/data-governance/course-evidence-specs';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
  type InteractiveTeacherControlMode,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_3_3_STEP_AI_CONTEXTS } from '@/lib/unit-3-3-ai-contexts';
import {
  UNIT_3_3_LESSON_STEPS,
  UNIT_3_3_PAGE_CONTRACTS,
  getUNIT_3_3MediaSrc,
  isUNIT_3_3AiPageType,
} from '@/lib/unit-3-3-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-3/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-3/design/3-3-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-3/design/3-3-handout.md');

const FORBIDDEN_FUTURE_TERMS = [
  '灵敏度函数',
  '稳态误差',
  '相位裕度',
  '相角裕度',
  '增益裕度',
  '幅值裕度',
  'Nyquist',
  '三频段',
  '饱和',
  '死区',
  '极限环',
];

describe('unit 3-3 Closed-Loop Pole-Zero Effects & Dominant Pole 3-Step Closure (Classroom 2.0)', () => {
  it('registers the 3-3 identity aliases, AI context registry entry, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-3-root-locus-rules')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-3' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-3-root-locus-rules');
      expect(resolved.record.presetKeys).toContain('unit-3-3-root-locus-rules-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-3-root-locus-rules-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('主导极点');
    expect(Object.keys(UNIT_3_3_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_3_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
    }

    const inventoryItem = COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((item) => item.lessonId === '3-3');
    expect(inventoryItem).toBeDefined();
    expect(inventoryItem?.routeSegment).toBe('unit-3-3-root-locus-rules');
    expect(inventoryItem?.minimumResponseSteps).toBe(4);

    const evidenceOverride = COURSE_EVIDENCE_SPEC_OVERRIDES.find((item) => item.lessonId === '3-3');
    expect(evidenceOverride).toBeDefined();

    expect(isUNIT_3_3AiPageType('display')).toBe(false);
    expect(UNIT_3_3_PAGE_CONTRACTS['step-01']?.teacherControls?.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_3_PAGE_CONTRACTS['step-03']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(getUNIT_3_3MediaSrc('step-13')).toBeNull();

    const lessonIdMap = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/authoring/shared/lesson-id-map.json'), 'utf-8'),
    ) as { entries: Array<{ canonical_id: string }> };
    expect(lessonIdMap.entries.some((entry) => entry.canonical_id === '3-3')).toBe(true);
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, locked pole_zero_explorer, formula theater, and byte-identical contract', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf-8');
    const contractRaw = readFileSync(contractPath, 'utf-8');
    expect(manifestRaw).toBe(contractRaw);
    expect(manifestRaw).not.toMatch(/\b(KP-\d+|kg-v\d+)\b/);
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(manifestRaw, `manifest forbidden term: ${term}`).not.toContain(term);
    }

    const raw = JSON.parse(manifestRaw);
    const manifest = normalizeInteractiveRuntimeManifest(raw);
    expect(manifest).not.toBeNull();
    expect(manifest!.lessonId).toBe('3-3');
    expect(manifest!.courseRouteSegment).toBe('unit-3-3-root-locus-rules');
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    const totalDurationSec = manifest!.steps.reduce((sum, s) => sum + (s.stageDurationSec ?? 0), 0);
    expect(totalDurationSec).toBe(5400);

    const validTeacherModes = new Set<InteractiveTeacherControlMode>([
      'teacher_direct',
      'teacher_toggle',
      'page_load_open',
      'teacher_only',
      'not_applicable',
    ]);
    manifest!.steps.forEach((step, idx) => {
      const tsStep = UNIT_3_3_LESSON_STEPS[idx];
      expect(step.id).toBe(tsStep.id);
      expect(step.title).toBe(tsStep.title);
      expect(`${Math.round((step.stageDurationSec ?? 0) / 60)} 分钟`).toBe(tsStep.duration);
      expect(validTeacherModes.has(step.teacherControls.releaseActivity)).toBe(true);
      expect(isRegisteredClassroomStageLayout(step.stageLayout)).toBe(true);
    });

    const step04Formula = manifest!.steps.find((s) => s.id === 'step-04')?.modules.find((m) => m.id === 's04-formula');
    expect(Array.isArray(step04Formula?.payload?.formulaLines)).toBe(true);
    expect((step04Formula?.payload?.formulaLines as unknown[]) ?? []).toHaveLength(3);

    const step08Lab = manifest!.steps.find((s) => s.id === 'step-08')?.modules.find((m) => m.id === 's08-lab');
    expect(step08Lab?.payload).toMatchObject({
      scene: 'pole_zero_explorer',
      hideMargins: true,
      initialParams: { zeroLoc: 3.0, zeta: 0.5, wn: 2.0 },
    });

    const step13Infograph = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    const quadTitles = ((step13Infograph?.payload?.diagramSpec as { quadrants?: Array<{ title: string }> })?.quadrants ?? []).map(
      (q) => q.title,
    );
    expect(quadTitles).toEqual([
      '1. 实极点与靶区',
      '2. 零点与偶极子',
      '3. 尾一保静增益',
      '4. 三大失效反例',
    ]);

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      const expected = UNIT_3_3_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
    }

    const stripped = stripTeacherOnlyManifestFields(manifest!);
    const spoilerRe =
      /1\.814|N_G D_H 共同构成|前向零点与反馈极点|-1\.75|2\.625|0\.65625|-0\.871|不可做偶极子对消|左半零点前冲|右半零点逆响应|5 倍实部高振大留数|留数成因/;
    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const step = stripped.steps.find((s) => s.id === qId);
      expect(step, qId).toBeDefined();
      expect(step!.speakerNotes).toBeUndefined();
      const serializedAi = JSON.stringify(UNIT_3_3_STEP_AI_CONTEXTS[qId]);
      expect(serializedAi, `${qId} AI context`).not.toMatch(spoilerRe);
      const serialized = JSON.stringify({
        title: step!.title,
        subtitle: step!.subtitle,
        beats: step!.beats,
        handoutDrawer: step!.handoutDrawer,
        modules: step!.modules.map((m) => ({ id: m.id, title: m.title, payload: m.payload })),
        activityCards: step!.interactionSpec?.activityCards?.map((c) => ({
          id: c.id,
          title: c.title,
          prompt: c.prompt,
        })),
      });
      expect(serialized, qId).not.toMatch(spoilerRe);
      for (const card of step!.interactionSpec?.activityCards ?? []) {
        expect(card.referenceAnswer, `${qId}:${card.id}`).toBeUndefined();
        expect(card.explanation, `${qId}:${card.id}`).toBeUndefined();
      }
      const serializedOpts = JSON.stringify(step!.interactionSpec?.activityCards?.map((c) => c.options) ?? []);
      expect(serializedOpts, `${qId} options`).not.toMatch(/misconceptionTag|misconception_tag/);
    }

    const step12Raw = manifest!.steps.find((s) => s.id === 'step-12')!;
    const step12Notes = JSON.stringify(step12Raw.speakerNotes ?? {});
    expect(step12Notes).toContain('2.625');
    expect(step12Notes).toContain('0.65625');
    const step12Q3Exp = step12Raw.interactionSpec.activityCards?.[2]?.explanation ?? '';
    expect(step12Q3Exp).not.toContain('Φ0(-p_d) 放大');
    expect(step12Q3Exp).not.toContain('-5 处高频');
    expect(step12Q3Exp).toContain('s=-1+j10');
    expect(step12Q3Exp).toContain('0.1034');

    for (const sid of ['step-01', 'step-02', 'step-13']) {
      const step = manifest!.steps.find((s) => s.id === sid)!;
      for (let b = 0; b < Math.max(1, step.beats?.length ?? 1); b++) {
        const html = renderToStaticMarkup(
          createElement(ClassroomStageRenderer, {
            manifest: manifest!,
            step,
            stepIndex: manifest!.steps.indexOf(step),
            totalSteps: manifest!.steps.length,
            beatIndex: b,
            role: 'student',
            mediaBaseUrl: '/course-runtime/lessons/3-3/media',
            isActivityReleased: false,
            isAnswerRevealed: false,
          }),
        );
        expect(html.length, `${sid} beat ${b}`).toBeGreaterThan(200);
      }
    }

    const step04 = manifest!.steps.find((s) => s.id === 'step-04')!;
    const expectedActiveIds = ['eq-1', 'eq-2', 'eq-3'];
    for (let b = 0; b < 3; b++) {
      const html = renderToStaticMarkup(
        createElement(ClassroomStageRenderer, {
          manifest: manifest!,
          step: step04,
          stepIndex: 3,
          totalSteps: manifest!.steps.length,
          beatIndex: b,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/3-3/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      );
      const lineMatches = html.match(/data-formula-line="/g) ?? [];
      expect(lineMatches, `step-04 beat ${b} formula lines`).toHaveLength(3);
      expect(html, `step-04 beat ${b} active line`).toContain(
        `data-formula-line="${expectedActiveIds[b]}" data-formula-active="true"`,
      );
    }

    const step03Cards = manifest!.steps.find((s) => s.id === 'step-03')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 0 })).toBe('card-pre-3-3-1');
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 1 })).toBe('card-pre-3-3-2');
    const step06Cards = manifest!.steps.find((s) => s.id === 'step-06')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step06Cards, beatIndex: 0 })).toBe('card-qk1-3-3-1');
    const step12Cards = manifest!.steps.find((s) => s.id === 'step-12')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 0 })).toBe('card-post-3-3-1');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 1 })).toBe('card-post-3-3-2');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2 })).toBe('card-post-3-3-3');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2, manualCardId: 'card-post-3-3-1' })).toBe(
      'card-post-3-3-1',
    );
    expect(step03Cards.length + step06Cards.length + step12Cards.length).toBe(6);

    const interactiveCards = manifest!.steps.flatMap((st) => st.interactionSpec.activityCards ?? []);
    expect(interactiveCards).toHaveLength(6);
    let shortestCorrectCount = 0;
    for (const card of interactiveCards) {
      expect(card.title, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      expect(card.prompt, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      const opts = card.options ?? [];
      expect(opts, card.id).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === card.referenceAnswer);
      expect(ansIdx, card.id).toBeGreaterThanOrEqual(0);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) =>
        o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,|\\frac|\\lg/g, '').length,
      );
      expect(rawLens[ansIdx], card.id).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], card.id).toBeLessThan(Math.max(...strippedLens));
      if (rawLens[ansIdx] <= Math.min(...rawLens) || strippedLens[ansIdx] <= Math.min(...strippedLens)) {
        shortestCorrectCount += 1;
      }
      for (const opt of opts) {
        expect(opt.label, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      }
    }
    expect(shortestCorrectCount).toBeLessThanOrEqual(2);

    for (const st of manifest!.steps) {
      const expectedQuizProtected = ['step-03', 'step-06', 'step-12'].includes(st.id);
      expect(isQuizSpoilerProtectedStep(st), st.id).toBe(expectedQuizProtected);
    }

    const emptySync: ClassroomStageSyncPayload = {
      activeStepId: 'step-03',
      activeBeatIndex: 0,
      activeOverlay: 'none',
      countdownEndsAt: null,
      releasedStepIds: [],
      revealedStepIds: [],
      releasedCardIds: [],
      revealedCardIds: [],
      stepRevealProgress: {},
      openBrowse: false,
      updatedAt: 0,
    };
    const partialStep03 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: false,
      submittedCardsForStep: { 'card-pre-3-3-1': true },
      stepId: 'step-03',
      stepCardIds: step03Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(partialStep03).toEqual(['card-pre-3-3-1']);
    expect(partialStep03.length).toBeLessThan(step03Cards.length);

    const fullStep12 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: true,
      submittedCardsForStep: { 'card-post-3-3-1': true, 'card-post-3-3-2': true, 'card-post-3-3-3': true },
      stepId: 'step-12',
      stepCardIds: step12Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(fullStep12).toHaveLength(3);
  });

  it('computes pole_zero_explorer 4 presets accurately with hideMargins telemetry and verifies step-11 script', () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf-8')))!;
    const step08 = manifest.steps.find((s) => s.id === 'step-08')!;
    const beatPairs = (step08.beats ?? []).map((b) => {
      const ps = b.plotState as Record<string, number> | undefined;
      return [ps?.zeroLoc, ps?.zeta];
    });
    expect(beatPairs).toEqual([
      [10.0, 0.5],
      [3.0, 0.5],
      [1.4, 0.5],
      [1.4, 0.85],
    ]);

    const runCase = (zeroLoc: number, zeta: number) => {
      const res = computeControlAnalysisServer(
        buildControlStageLabRequest('pole_zero_explorer', { K: 1, T: 1, zeta, wn: 2.0, gain: 1, zeroLoc }),
      );
      expect(classifyStabilityStatus(res)).toBe('stable');
      const metrics = buildControlStageLabMetrics(res, { hideMargins: true, intuitiveLabels: false });
      return { res, metrics };
    };

    const p1 = runCase(10.0, 0.5);
    expect(p1.metrics.overshootPct).toBeCloseTo(16.67, 1);
    expect(p1.metrics.peakTimeSec).toBeCloseTo(1.69, 1);
    expect(p1.metrics.riseTimeSec).toBeCloseTo(1.1, 1);
    const p2 = runCase(3.0, 0.5);
    expect(p2.metrics.overshootPct).toBeCloseTo(21.7, 1);
    expect(p2.metrics.peakTimeSec).toBeCloseTo(1.42, 1);
    expect(p2.metrics.riseTimeSec).toBeCloseTo(0.8, 1);
    const p3 = runCase(1.4, 0.5);
    expect(p3.metrics.overshootPct).toBeCloseTo(44.96, 1);
    expect(p3.metrics.peakTimeSec).toBeCloseTo(1.05, 1);
    expect(p3.metrics.riseTimeSec).toBeCloseTo(0.43, 1);
    const p4 = runCase(1.4, 0.85);
    expect(p4.metrics.overshootPct).toBeCloseTo(9.71, 1);
    expect(p4.metrics.peakTimeSec).toBeCloseTo(1.23, 1);
    expect(p4.metrics.riseTimeSec).toBeCloseTo(0.7, 1);
    expect(p4.metrics.settlingTimeSec).toBeCloseTo(2.51, 1);

    const stepP3Html = renderToStaticMarkup(
      createElement(StepResponseSvg, {
        result: p3.res,
        scene: 'pole_zero_explorer',
        K: 1,
        T: 1,
        selectedHotspot: null,
        onSelectHotspot: () => {},
        hotspotBuckets: [],
        revealReference: false,
      }),
    );
    expect(stepP3Html.length).toBeGreaterThan(200);
    expect(stepP3Html).not.toContain('系统发散失稳');

    const hiddenMarginBodeHtml = renderToStaticMarkup(
      createElement(BodeMiniSvg, {
        result: computeControlAnalysisServer(
          buildControlStageLabRequest('bode_nyquist_lab', { K: 1.2, T: 1.0, zeta: 0.5, wn: 2.0, gain: 1.2 }),
        ),
        showPhase: false,
        intuitiveLabels: false,
        hideMargins: true,
      }),
    );
    expect(hiddenMarginBodeHtml).not.toContain('γ=');
    expect(hiddenMarginBodeHtml).not.toContain('Kg=');
    expect(hiddenMarginBodeHtml).not.toContain('裕度');

    expect(p2.metrics.phaseMarginDeg).toBeNull();
    expect(p2.metrics.gainMarginDb).toBeNull();

    const konlingCtx = buildClassroomStepKonlingContext({
      manifest,
      step: step08,
      beatIndex: 1,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'pole_zero_explorer',
        params: { z: 3.0, zeta: 0.5 },
        metrics: p2.metrics,
      },
    });
    expect(konlingCtx.systemPromptExtension).not.toContain('相角裕度');
    expect(konlingCtx.systemPromptExtension).not.toContain('幅值裕度');
    expect(konlingCtx.tools).toContain('analyze_step_response');

    expect(UNIT_3_3_PAGE_CONTRACTS['step-08'].telemetrySummaryFields).toEqual(['z', 'zeta', 'timeOnStep']);
    expect(
      buildNonShipLabTelemetryPayload({
        scene: 'pole_zero_explorer',
        params: { z: 3.0, zeta: 0.5 },
        metrics: p2.metrics,
      }),
    ).toEqual({ scene: 'pole_zero_explorer', z: 3.0, zeta: 0.5 });

    const step11 = manifest.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('OCTAVE_VERSION');
    expect(codeSrc).toContain('pkg load control');
    expect(codeSrc).toContain('fprintf(');
    expect(codeSrc).toContain('dcgain(');
    const handoutMd = readFileSync(handoutPath, 'utf-8');
    expect(handoutMd).toContain(codeSrc);

    const step13 = manifest.steps.find((s) => s.id === 'step-13')!;
    const konling13 = buildClassroomStepKonlingContext({
      manifest,
      step: step13,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
    });
    expect(konling13.tools).toContain('summarize_takeaways');
  });

  it('parses 3-3 authoring handout and runtime interactive-handout.json with non-empty anchorIds and single neutral quiz drawers', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }
    expect(markdown).toContain('3-3-fig-01-zero-pole-effects-and-region.webp');
    expect(markdown).toContain('3-3-fig-02-dominant-three-step-counterexamples.webp');

    const parsed = parseInteractiveHandoutMarkdown({
      lessonId: '3-3',
      markdown,
    });

    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-3/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{
        anchorId: string;
        title: string;
        blocks: Array<{ type: string; src?: string }>;
        stepIds?: string[];
      }>;
      stepMap: Record<string, { anchorId: string; sectionTitle: string }>;
    };

    const figureSrcs = compiled.sections
      .flatMap((sec) => sec.blocks)
      .filter((b) => b.type === 'figure')
      .map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-3/media/3-3-fig-01-zero-pole-effects-and-region.webp',
      '/course-runtime/lessons/3-3/media/3-3-fig-02-dominant-three-step-counterexamples.webp',
    ]);

    const allStepIds = Array.from({ length: 13 }, (_, idx) => `step-${String(idx + 1).padStart(2, '0')}`);
    for (const stepId of allStepIds) {
      const mapping = compiled.stepMap[stepId];
      expect(mapping, `${stepId} stepMap`).toBeDefined();
      expect(mapping.anchorId, `${stepId} anchorId`).toBeTruthy();
      const primary = compiled.sections.find((s) => s.anchorId === mapping.anchorId);
      expect(primary, `${stepId} primary`).toBeDefined();
      expect(primary!.blocks.length, `${stepId} primary blocks`).toBeGreaterThan(0);
      const matched = compiled.sections.filter((s) => s.stepIds?.includes(stepId));
      expect(matched.length, `${stepId} matched`).toBeGreaterThan(0);
      for (const sec of matched) {
        expect(sec.blocks.length, `${stepId}:${sec.anchorId}`).toBeGreaterThan(0);
      }
    }

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} single neutral drawer section`).toHaveLength(1);
      expect(JSON.stringify(qSections), `${qId} locked drawer neutral`).not.toMatch(
        /1\.814|-1\.75|2\.625|0\.65625|73\.04%|20\.50%|10\.99%/,
      );
      const lockedDrawerSections = selectCompanionHandoutSections({
        interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
        currentStepId: qId,
        mappedSection: qSections[0] as unknown as InteractiveHandoutDocument['sections'][number],
        followStep: false,
        isDrawer: true,
        antiSpoiler: true,
      });
      expect(lockedDrawerSections, `${qId} locked drawer ignores isDrawer/followStep=false`).toHaveLength(1);
      expect(lockedDrawerSections[0]?.anchorId).toBe(qSections[0]?.anchorId);

      for (const isDrawer of [false, true]) {
        const companionHtml = renderToStaticMarkup(
          createElement(SessionProvider, {
            session: null },
            createElement(ClassroomHandoutCompanion, {
              lessonId: '3-3',
              routeSegment: 'unit-3-3-root-locus-rules',
              currentStepId: qId,
              stepTitle: `Quiz ${qId}`,
              interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
              sessionId: 'demo',
              antiSpoiler: true,
              lockToCurrentStep: true,
              deepDiveLocked: false,
              isDrawer,
            }),
          ),
        );
        expect(companionHtml, `${qId} isDrawer=${isDrawer}`).toContain('data-testid="handout-antispoiler-lock"');
        expect(companionHtml, `${qId} isDrawer=${isDrawer}`).not.toContain('data-testid="handout-fullscreen-link"');
      }
    }

    const quickchecks = parsed.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(2);
    let shortestQc = 0;
    for (const qc of quickchecks) {
      expect(qc.title, qc.cardId).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      expect(qc.prompt, qc.cardId).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      const opts = qc.options ?? [];
      expect(opts).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      expect(ansIdx).toBeGreaterThanOrEqual(0);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) =>
        o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,|\\frac|\\lg/g, '').length,
      );
      expect(rawLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...strippedLens));
      if (rawLens[ansIdx] <= Math.min(...rawLens)) shortestQc += 1;
      for (const opt of opts) {
        expect(opt.label).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      }
    }
    expect(shortestQc).toBeLessThanOrEqual(1);
  });
});
