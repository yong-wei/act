import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import {
  buildControlStageLabMetrics,
  buildControlStageLabRequest,
} from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { buildClassroomStepKonlingContext } from '@/features/interactive/classroom-runtime/konling-context';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import { buildNonShipLabTelemetryPayload, isQuizSpoilerProtectedStep, resolveActiveQuizCardId, resolveRevealedCardIdsForStep } from '@/features/interactive/classroom-runtime/student-stage';
import { ClassroomHandoutCompanion, selectCompanionHandoutSections } from '@/features/interactive/handout-reader/classroom-handout-companion';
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
import { UNIT_2_5_STEP_AI_CONTEXTS } from '@/lib/unit-2-5-ai-contexts';
import { UNIT_2_5_LESSON_STEPS, UNIT_2_5_PAGE_CONTRACTS } from '@/lib/unit-2-5-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-5/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-5/design/2-5-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-5/design/2-5-handout.md');

describe('unit 2-5 Bode skeleton, non-minimum phase & identification course (Classroom 2.0)', () => {
  it('registers the 2-5 identity aliases, AI context registry entry, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-2-5-bode-identification-and-margin')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '2-5' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-2-5-bode-identification-and-margin');
      expect(resolved.record.presetKeys).toContain('unit-2-5-bode-identification-and-margin-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-5-bode-identification-and-margin-v1'];
    expect(registry).toBeDefined();
    expect(Object.keys(UNIT_2_5_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_2_5_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
    }
    const inventoryItem = COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((item) => item.lessonId === '2-5');
    expect(inventoryItem).toBeDefined();
    expect(inventoryItem?.routeSegment).toBe('unit-2-5-bode-identification-and-margin');
    const evidenceOverride = COURSE_EVIDENCE_SPEC_OVERRIDES.find((item) => item.lessonId === '2-5');
    expect(evidenceOverride).toBeDefined();
    const lessonIdMap = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/authoring/shared/lesson-id-map.json'), 'utf-8'),
    ) as { entries: Array<{ canonical_id: string }> };
    expect(lessonIdMap.entries.some((entry) => entry.canonical_id === '2-5')).toBe(true);
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, locked Bode lab, formula theater, and byte-identical contract', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf-8');
    const contractRaw = readFileSync(contractPath, 'utf-8');
    expect(manifestRaw).toBe(contractRaw);
    const raw = JSON.parse(manifestRaw);

    const manifest = normalizeInteractiveRuntimeManifest(raw, {
      lessonId: '2-5',
      expectedRouteSegment: 'unit-2-5-bode-identification-and-margin',
    });
    expect(manifest).not.toBeNull();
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
      const tsStep = UNIT_2_5_LESSON_STEPS[idx];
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
      scene: 'bode_nyquist_lab',
      lockFreqView: 'bode',
      hideMargins: false,
    });

    const step13Infograph = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    const quadTitles = ((step13Infograph?.payload?.diagramSpec as { quadrants?: Array<{ title: string }> })?.quadrants ?? []).map(
      (q) => q.title,
    );
    expect(quadTitles).toEqual([
      '1. 对数坐标破局',
      '2. 典型骨架与镜像',
      '3. 五步与四步反演',
      '4. 最小相位与边界',
    ]);

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      const expected = UNIT_2_5_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
    }

    const stripped = stripTeacherOnlyManifestFields(manifest!);
    const spoilerRe = /K=10、ν=2|0<ζ<√2\/2|10\(0\.1s\+1\).*e\^\(-τs\)|GM=19\.34|渐近稳定前提|实轴镜像|误用二重积分/;
    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const step = stripped.steps.find((s) => s.id === qId);
      expect(step, qId).toBeDefined();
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
      const serializedOpts = JSON.stringify(step!.interactionSpec?.activityCards?.map((c) => c.options) ?? []);
      expect(serializedOpts, `${qId} options`).not.toMatch(/误用二重积分|misconception_tag/);
    }

    // Verify SSR rendering of ClassroomStageRenderer on step-01 (pipeline), step-02 (roadmap), step-04 (formulaLines), step-13 (infograph)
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
            mediaBaseUrl: '/course-runtime/lessons/2-5/media',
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
          mediaBaseUrl: '/course-runtime/lessons/2-5/media',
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

    // Verify step-03 & step-12 multi-beat quiz card auto-switching + manual override
    const step03Cards = manifest!.steps.find((s) => s.id === 'step-03')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 0 })).toBe('card-pre-2-5-1');
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 1 })).toBe('card-pre-2-5-2');
    const step12Cards = manifest!.steps.find((s) => s.id === 'step-12')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 0 })).toBe('card-post-2-5-1');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 1 })).toBe('card-post-2-5-2');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2 })).toBe('card-post-2-5-3');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2, manualCardId: 'card-post-2-5-1' })).toBe(
      'card-post-2-5-1',
    );
    expect(step03Cards.length + step12Cards.length).toBe(5);
    const interactiveCards = manifest!.steps.flatMap((st) => st.interactionSpec.activityCards ?? []);
    expect(interactiveCards).toHaveLength(6);
    for (const card of interactiveCards) {
      expect(card.title).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      expect(card.prompt).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      const opts = card.options ?? [];
      expect(opts).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === card.referenceAnswer);
      expect(ansIdx, card.id).toBeGreaterThanOrEqual(0);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) =>
        o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,|\\frac|\\lg/g, '').length,
      );
      expect(rawLens[ansIdx], card.id).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], card.id).toBeLessThan(Math.max(...strippedLens));
      for (const opt of opts) {
        expect(opt.label, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      }
    }
    for (const st of manifest!.steps) {
      const expectedQuizProtected = ['step-03', 'step-06', 'step-12'].includes(st.id);
      expect(isQuizSpoilerProtectedStep(st), st.id).toBe(expectedQuizProtected);
    }

    // Verify Demo partial submission on step-03 (1/2) & step-12 (1/3) only reveals submitted cards and keeps quiz lock active
    const emptySync = {
      currentStepId: 'step-03',
      releasedStepIds: [],
      revealedStepIds: [],
      releasedCardIdsByStep: {},
      revealedCardIdsByStep: {},
      openBrowse: false,
      teacherStepReveal: false,
      stepBeatByStep: {},
    };
    const partialStep03 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: false,
      submittedCardsForStep: { 'card-pre-2-5-1': true },
      stepId: 'step-03',
      stepCardIds: step03Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(partialStep03).toEqual(['card-pre-2-5-1']);
    expect(partialStep03.length).toBeLessThan(step03Cards.length);

    const partialStep12 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: false,
      submittedCardsForStep: { 'card-post-2-5-1': true },
      stepId: 'step-12',
      stepCardIds: step12Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(partialStep12).toEqual(['card-post-2-5-1']);
    expect(partialStep12.length).toBeLessThan(step12Cards.length);

    const fullStep12 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: true,
      submittedCardsForStep: { 'card-post-2-5-1': true, 'card-post-2-5-2': true, 'card-post-2-5-3': true },
      stepId: 'step-12',
      stepCardIds: step12Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(fullStep12).toHaveLength(3);
  });

  it('computes Bode crossover margins cleanly and emits telemetry payload with gain for step-08', () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf-8')), {
      lessonId: '2-5',
      expectedRouteSegment: 'unit-2-5-bode-identification-and-margin',
    })!;
    const step08 = manifest.steps.find((s) => s.id === 'step-08')!;
    const beatPresets = step08.beats.map((b) => {
      const p = b.plotState as Record<string, number> | undefined;
      return [p?.gain, p?.T];
    });
    expect(beatPresets).toEqual([
      [1.2, 1.0],
      [2.5, 1.0],
      [1.2, 2.0],
      [4.0, 1.0],
    ]);

    const resBase = computeControlAnalysisServer(
      buildControlStageLabRequest('bode_nyquist_lab', { K: 1.2, T: 1.0, zeta: 0.5, wn: 2.0, gain: 1.2 }),
    );
    expect(resBase.magnitude?.points.length).toBeGreaterThan(50);
    expect(resBase.phase?.points.length).toBeGreaterThan(50);
    const prodMetrics = buildControlStageLabMetrics(resBase, { hideMargins: false, intuitiveLabels: false });
    expect(typeof prodMetrics.phaseMarginDeg).toBe('number');
    expect(prodMetrics.phaseMarginDeg!).toBeCloseTo(36.3, 0);
    expect(typeof prodMetrics.gainMarginDb).toBe('number');
    expect(prodMetrics.gainMarginDb!).toBeCloseTo(12.4, 1);

    const konlingCtx = buildClassroomStepKonlingContext({
      manifest,
      step: step08,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'bode_nyquist_lab',
        params: { K: 1.2, T: 1.0 },
        metrics: prodMetrics,
      },
    });
    expect(konlingCtx.systemPromptExtension).toContain('相角裕度');
    expect(konlingCtx.systemPromptExtension).toContain('幅值裕度 Kg=12.40 dB');
    expect(konlingCtx.tools).toContain('analyze_curve');

    expect(UNIT_2_5_PAGE_CONTRACTS['step-08'].telemetrySummaryFields).toEqual(['gain', 'T', 'timeOnStep']);
    expect(
      buildNonShipLabTelemetryPayload({
        scene: 'bode_nyquist_lab',
        params: { K: 1.2, T: 1.0 },
        metrics: prodMetrics,
      }),
    ).toEqual({ scene: 'bode_nyquist_lab', gain: 1.2, K: 1.2, T: 1.0 });

    const step11 = manifest.steps.find((s) => s.id === 'step-11')!;
    const konling11 = buildClassroomStepKonlingContext({
      manifest,
      step: step11,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
    });
    expect(konling11.systemPromptExtension).toContain('margin(G_c)');
    const step13 = manifest.steps.find((s) => s.id === 'step-13')!;
    const konling13 = buildClassroomStepKonlingContext({
      manifest,
      step: step13,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
    });
    expect(konling13.tools).toContain('summarize_takeaways');
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('margin');
    expect(codeSrc).toContain('bode');
    expect(codeSrc).toContain('fprintf');
    expect(codeSrc).not.toContain('evalfr');
    expect(renderToStaticMarkup(createElement('div', null, '2-5-ok'))).toContain('2-5-ok');
  });

  it('parses 2-5 authoring handout and runtime interactive-handout.json with non-empty anchorIds and single neutral quiz drawers', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    expect(markdown).toContain('2-5-fig-01-typical-bode-mirror.webp');
    expect(markdown).toContain('2-5-fig-02-bode-asymptote-minphase.webp');
    expect(markdown).toContain('2-5-fig-03-bode-id-nichols.webp');
    const parsed = parseInteractiveHandoutMarkdown({
      lessonId: '2-5',
      routeSegment: 'unit-2-5-bode-identification-and-margin',
      markdown,
    });

    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/2-5/interactive-handout.json'), 'utf-8'),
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
      '/course-runtime/lessons/2-5/media/2-5-fig-01-typical-bode-mirror.webp',
      '/course-runtime/lessons/2-5/media/2-5-fig-02-bode-asymptote-minphase.webp',
      '/course-runtime/lessons/2-5/media/2-5-fig-03-bode-id-nichols.webp',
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
      const secText = JSON.stringify(qSections);
      expect(secText, `${qId} drawer text`).not.toMatch(
        /-3\.01\s*\\?,?\s*dB|K=10|10\(0\.1s\+1\)|-195°|实系数传函/,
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
          createElement(
            SessionProvider,
            { session: null },
            createElement(ClassroomHandoutCompanion, {
              lessonId: '2-5',
              routeSegment: 'unit-2-5-bode-identification-and-margin',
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
        expect(companionHtml, `${qId} isDrawer=${isDrawer}`).not.toContain('内部渐近稳定');
        expect(companionHtml, `${qId} isDrawer=${isDrawer}`).not.toContain('-3.01');
      }
    }

    const step04CompanionHtml = renderToStaticMarkup(
      createElement(
        SessionProvider,
        { session: null },
        createElement(ClassroomHandoutCompanion, {
          lessonId: '2-5',
          routeSegment: 'unit-2-5-bode-identification-and-margin',
          currentStepId: 'step-04',
          stepTitle: 'Step 04 Theory',
          interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
          sessionId: 'live-session-1',
          antiSpoiler: true,
          lockToCurrentStep: false,
          deepDiveLocked: true,
          isDrawer: false,
        }),
      ),
    );
    expect(step04CompanionHtml).not.toContain('data-testid="handout-antispoiler-lock"');
    expect(step04CompanionHtml).toContain('跟随当前幕');
    expect(step04CompanionHtml).toContain('data-testid="handout-fullscreen-link"');

    const quickchecks = parsed.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(4);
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
      for (const opt of opts) {
        expect(opt.label).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      }
    }
  });
});
