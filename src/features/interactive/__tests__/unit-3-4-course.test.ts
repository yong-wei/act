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
import { UNIT_3_4_STEP_AI_CONTEXTS } from '@/lib/unit-3-4-ai-contexts';
import {
  UNIT_3_4_LESSON_STEPS,
  UNIT_3_4_PAGE_CONTRACTS,
  getUNIT_3_4MediaSrc,
  isUNIT_3_4AiPageType,
} from '@/lib/unit-3-4-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-4/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-4/design/3-4-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-4/design/3-4-handout.md');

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

describe('unit 3-4 Pole-Zero Trajectory Shaping, Equal-Damping & Conditional Stability (Classroom 2.0)', () => {
  it('registers 3-4 identity aliases, AI context entry, media isolation, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-4-root-locus-reading-validation')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-4' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-4-root-locus-reading-validation');
      expect(resolved.record.presetKeys).toContain('unit-3-4-root-locus-reading-validation-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-4-root-locus-reading-validation-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('轨迹整形');
    expect(Object.keys(UNIT_3_4_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_4_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
    }

    const inventoryItem = COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((item) => item.lessonId === '3-4');
    expect(inventoryItem).toBeDefined();
    expect(inventoryItem?.routeSegment).toBe('unit-3-4-root-locus-reading-validation');
    expect(COURSE_EVIDENCE_SPEC_OVERRIDES.find((item) => item.lessonId === '3-4')).toBeDefined();

    expect(isUNIT_3_4AiPageType('display')).toBe(false);
    expect(UNIT_3_4_PAGE_CONTRACTS['step-01']?.teacherControls.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_4_PAGE_CONTRACTS['step-03']?.teacherControls.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_4_PAGE_CONTRACTS['step-06']?.teacherControls.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_4_PAGE_CONTRACTS['step-12']?.teacherControls.teacherStepReveal).toBe('not_applicable');
    expect(getUNIT_3_4MediaSrc('step-05')).toContain('3-4-fig-01-pd-tach-carl-sensitivity.webp');
    expect(getUNIT_3_4MediaSrc('step-09')).toContain('3-4-fig-02-conditional-dipole-marine.webp');
    expect(getUNIT_3_4MediaSrc('step-13')).toBeNull();
  });

  it('uses Manifest v2 with 13 steps, 5400s, root_locus_lab, formula theater, zero-spoiler & byte parity', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf-8');
    const contractRaw = readFileSync(contractPath, 'utf-8');
    expect(manifestRaw).toBe(contractRaw);
    expect(manifestRaw).not.toMatch(/\b(KP-\d+|kg-v\d+)\b/);
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(manifestRaw, `manifest forbidden term: ${term}`).not.toContain(term);
    }

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.lessonId).toBe('3-4');
    expect(manifest!.courseRouteSegment).toBe('unit-3-4-root-locus-reading-validation');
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
      const tsStep = UNIT_3_4_LESSON_STEPS[idx];
      expect(step.id).toBe(tsStep.id);
      expect(step.title).toBe(tsStep.title);
      expect(`${Math.round((step.stageDurationSec ?? 0) / 60)} 分钟`).toBe(tsStep.duration);
      expect(validTeacherModes.has(step.teacherControls.releaseActivity)).toBe(true);
      expect(isRegisteredClassroomStageLayout(step.stageLayout)).toBe(true);
    });

    const step04Formula = manifest!.steps.find((s) => s.id === 'step-04')?.modules.find((m) => m.id === 's04-formula');
    expect((step04Formula?.payload?.formulaLines as unknown[]) ?? []).toHaveLength(3);

    const step08Lab = manifest!.steps.find((s) => s.id === 'step-08')?.modules.find((m) => m.id === 's08-lab');
    expect(step08Lab?.payload).toMatchObject({
      scene: 'root_locus_lab',
      plantDenominator: [1, 7, 12, 0],
      gainRange: [2, 80, 1],
      hideMargins: true,
      initialParams: { gain: 24, zeroLoc: 3 },
    });

    const step13Info = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    const quadTitles = ((step13Info?.payload?.diagramSpec as { quadrants?: Array<{ title: string }> })?.quadrants ?? []).map(
      (q) => q.title,
    );
    expect(quadTitles).toEqual([
      '1. 根灵敏度警告',
      '2. 零极点与拓扑',
      '3. 等阻尼与条件界',
      '4. 偶极子与海洋',
    ]);

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      expect(ctx.quickQuestions, step.id).toEqual(UNIT_3_4_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? []);
    }

    const stripped = stripTeacherOnlyManifestFields(manifest!);
    const spoilerRe = /-8\/3|±60°|±j0\.2|104|s3 = -13|0\.8333|闭环零点 -4|逆响应下冲/;
    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const step = stripped.steps.find((s) => s.id === qId)!;
      expect(step).toBeDefined();
      expect(step.speakerNotes).toBeUndefined();
      expect(JSON.stringify(UNIT_3_4_STEP_AI_CONTEXTS[qId]), `${qId} AI`).not.toMatch(spoilerRe);
      const serialized = JSON.stringify({
        title: step.title,
        subtitle: step.subtitle,
        beats: step.beats,
        handoutDrawer: step.handoutDrawer,
        modules: step.modules.map((m) => ({ id: m.id, title: m.title, payload: m.payload })),
        activityCards: step.interactionSpec?.activityCards?.map((c) => ({
          id: c.id,
          title: c.title,
          prompt: c.prompt,
        })),
      });
      expect(serialized, qId).not.toMatch(spoilerRe);
      for (const card of step.interactionSpec?.activityCards ?? []) {
        expect(card.referenceAnswer).toBeUndefined();
        expect(card.explanation).toBeUndefined();
      }
      expect(JSON.stringify(step.interactionSpec?.activityCards?.map((c) => c.options) ?? [])).not.toMatch(
        /misconceptionTag|misconception_tag/,
      );
    }

    const step12Raw = manifest!.steps.find((s) => s.id === 'step-12')!;
    const step12Notes = JSON.stringify(step12Raw.speakerNotes ?? {});
    expect(step12Notes).toContain('104');
    expect(step12Notes).toContain('-13');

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
            mediaBaseUrl: '/course-runtime/lessons/3-4/media',
            isActivityReleased: false,
            isAnswerRevealed: false,
          }),
        );
        expect(html.length, `${sid} beat ${b}`).toBeGreaterThan(200);
      }
    }

    const step04 = manifest!.steps.find((s) => s.id === 'step-04')!;
    ['eq-1', 'eq-2', 'eq-3'].forEach((eqId, b) => {
      const html = renderToStaticMarkup(
        createElement(ClassroomStageRenderer, {
          manifest: manifest!,
          step: step04,
          stepIndex: 3,
          totalSteps: manifest!.steps.length,
          beatIndex: b,
          role: 'student',
          mediaBaseUrl: '/course-runtime/lessons/3-4/media',
          isActivityReleased: false,
          isAnswerRevealed: false,
        }),
      );
      expect(html.match(/data-formula-line="/g) ?? []).toHaveLength(3);
      expect(html).toContain(`data-formula-line="${eqId}" data-formula-active="true"`);
    });

    const step03Cards = manifest!.steps.find((s) => s.id === 'step-03')!.interactionSpec.activityCards ?? [];
    const step06Cards = manifest!.steps.find((s) => s.id === 'step-06')!.interactionSpec.activityCards ?? [];
    const step12Cards = manifest!.steps.find((s) => s.id === 'step-12')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 1 })).toBe('card-pre-3-4-2');
    expect(resolveActiveQuizCardId({ cards: step06Cards, beatIndex: 0 })).toBe('card-qk1-3-4-1');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2 })).toBe('card-post-3-4-3');
    expect(step03Cards.length + step06Cards.length + step12Cards.length).toBe(6);

    const interactiveCards = manifest!.steps.flatMap((st) => st.interactionSpec.activityCards ?? []);
    let shortestCorrectCount = 0;
    for (const card of interactiveCards) {
      expect(card.title, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      expect(card.prompt, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      const opts = card.options ?? [];
      expect(opts).toHaveLength(4);
      const ansIdx = opts.findIndex((o) => o.value === card.referenceAnswer);
      const rawLens = opts.map((o) => o.label.length);
      const strippedLens = opts.map((o) => o.label.replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt/g, '').length);
      expect(rawLens[ansIdx], card.id).toBeLessThan(Math.max(...rawLens));
      expect(strippedLens[ansIdx], card.id).toBeLessThan(Math.max(...strippedLens));
      if (rawLens[ansIdx] <= Math.min(...rawLens) || strippedLens[ansIdx] <= Math.min(...strippedLens)) {
        shortestCorrectCount += 1;
      }
      for (const opt of opts) expect(opt.label, card.id).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
    }
    expect(shortestCorrectCount).toBeLessThanOrEqual(2);

    for (const st of manifest!.steps) {
      expect(isQuizSpoilerProtectedStep(st), st.id).toBe(['step-03', 'step-06', 'step-12'].includes(st.id));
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
    expect(
      resolveRevealedCardIdsForStep({
        isDemo: true,
        demoSelfCheckedForStep: true,
        submittedCardsForStep: { 'card-post-3-4-1': true, 'card-post-3-4-2': true, 'card-post-3-4-3': true },
        stepId: 'step-12',
        stepCardIds: step12Cards.map((c) => c.id),
        teacherSync: emptySync,
      }),
    ).toHaveLength(3);
  });

  it('computes root_locus_lab 4 presets on s(s+3)(s+4) with hideMargins and gain+z telemetry', () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf-8')))!;
    const step08 = manifest.steps.find((s) => s.id === 'step-08')!;
    const beatPairs = (step08.beats ?? []).map((b) => {
      const ps = b.plotState as Record<string, number> | undefined;
      return [ps?.zeroLoc, ps?.gain];
    });
    expect(beatPairs).toEqual([
      [6.0, 40.0],
      [6.0, 24.0],
      [3.0, 24.0],
      [1.0, 24.0],
    ]);

    const runCase = (zeroLoc: number, gain: number) => {
      const res = computeControlAnalysisServer(
        buildControlStageLabRequest('root_locus_lab', { K: 1, T: 1, zeta: 0.707, wn: 2, gain, zeroLoc }, undefined, {
          plantDenominator: [1, 7, 12, 0],
          gainRange: [2, 80, 1],
          settlingBandRatio: 0.02,
          timeHorizonSec: 10,
        }),
      );
      expect(classifyStabilityStatus(res)).toBe('stable');
      expect(res.rootLocus?.branches).toHaveLength(3);
      const metrics = buildControlStageLabMetrics(res, { hideMargins: true, intuitiveLabels: false });
      return { res, metrics };
    };

    const p1 = runCase(6.0, 40.0);
    expect(p1.metrics.overshootPct).toBeCloseTo(26.28, 1);
    expect(p1.metrics.peakTimeSec).toBeCloseTo(1.22, 1);
    expect(p1.metrics.riseTimeSec).toBeCloseTo(0.78, 1);
    expect(p1.metrics.settlingTimeSec).toBeCloseTo(3.7, 1);

    const p2 = runCase(6.0, 24.0);
    expect(p2.metrics.overshootPct).toBeCloseTo(14.38, 1);
    expect(p2.metrics.riseTimeSec).toBeCloseTo(1.15, 1);
    expect(p2.metrics.settlingTimeSec).toBeCloseTo(3.5, 1);

    const p3 = runCase(3.0, 24.0);
    expect(p3.metrics.overshootPct).toBeCloseTo(4.32, 1);
    expect(p3.metrics.riseTimeSec).toBeCloseTo(1.18, 1);
    expect(p3.metrics.settlingTimeSec).toBeCloseTo(2.12, 1);

    const p4 = runCase(1.0, 24.0);
    expect(p4.metrics.overshootPct).toBeCloseTo(0, 1);
    expect(p4.metrics.riseTimeSec).toBeCloseTo(0.48, 1);
    expect(p4.metrics.settlingTimeSec).toBeCloseTo(3.38, 1);

    const stepHtml = renderToStaticMarkup(
      createElement(StepResponseSvg, {
        result: p3.res,
        scene: 'root_locus_lab',
        K: 24,
        T: 1,
        selectedHotspot: null,
        onSelectHotspot: () => {},
        hotspotBuckets: [],
        revealReference: false,
      }),
    );
    expect(stepHtml.length).toBeGreaterThan(200);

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
    expect(hiddenMarginBodeHtml).not.toContain('裕度');
    expect(p3.metrics.phaseMarginDeg).toBeNull();
    expect(p3.metrics.gainMarginDb).toBeNull();

    const konlingCtx = buildClassroomStepKonlingContext({
      manifest,
      step: step08,
      beatIndex: 2,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: { scene: 'root_locus_lab', params: { K: 24, z: 3 }, metrics: p3.metrics },
    });
    expect(konlingCtx.systemPromptExtension).not.toContain('相角裕度');
    expect(konlingCtx.tools).toContain('analyze_step_response');

    // R1 regression checks: step-03 Q2 underdamped premise, quiz anti-spoiler, step-08 beat 4 metric/tradeoff, KP-117/118 clean cards
    const step03Q2 = manifest.steps.find((s) => s.id === 'step-03')!.interactionSpec.activityCards![1]!;
    expect(step03Q2.prompt).toContain('欠阻尼');
    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qStep = manifest.steps.find((s) => s.id === qId)!;
      expect(qStep.teacherControls.teacherStepReveal).toBe('not_applicable');
      const ctxJson = JSON.stringify(UNIT_3_4_STEP_AI_CONTEXTS[qId]);
      expect(ctxJson).not.toContain('(s-d)');
      expect(ctxJson).not.toContain('慢模态');
      expect(ctxJson).not.toContain('左右零点导数法');
    }
    const step08Text = JSON.stringify(manifest.steps.find((s) => s.id === 'step-08'));
    expect(step08Text).toContain('3.38');
    expect(step08Text).toContain('10%-90%');
    expect(step08Text).toContain('非单调');
    expect(step08Text).not.toContain('单调无超调');

    const kp117 = readFileSync(join(repoRoot, 'course-content/runtime/knowledge/cards/nodes/KP-117.md'), 'utf-8');
    const kp118 = readFileSync(join(repoRoot, 'course-content/runtime/knowledge/cards/nodes/KP-118.md'), 'utf-8');
    expect(kp117).not.toContain('提型减差效应');
    expect(kp117).not.toContain('故不改瞬态响应');
    expect(kp117).not.toContain('稳态误差');
    expect(kp118).not.toContain('饱和');
    expect(kp118).not.toContain('由左向右穿入右半平面后再折返左半平面');

    expect(UNIT_3_4_PAGE_CONTRACTS['step-08'].telemetrySummaryFields).toEqual(['gain', 'z', 'timeOnStep']);
    expect(
      buildNonShipLabTelemetryPayload({ scene: 'root_locus_lab', params: { K: 24, z: 3 }, metrics: p3.metrics }),
    ).toEqual({ scene: 'root_locus_lab', gain: 24, K: 24, z: 3 });

    const step11 = manifest.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('OCTAVE_VERSION');
    expect(codeSrc).toContain('pkg load control');
    expect(codeSrc).toContain('fprintf(');
    expect(codeSrc).toContain('dcgain(');
    expect(readFileSync(handoutPath, 'utf-8')).toContain(codeSrc);
  });

  it('parses 3-4 authoring handout and runtime interactive-handout.json with neutral quiz drawers', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '3-4', markdown });
    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-4/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; blocks: Array<{ type: string; src?: string }>; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string }>;
    };

    const figureSrcs = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'figure').map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-4/media/3-4-fig-01-pd-tach-carl-sensitivity.webp',
      '/course-runtime/lessons/3-4/media/3-4-fig-02-conditional-dipole-marine.webp',
    ]);

    for (let idx = 1; idx <= 13; idx++) {
      const stepId = `step-${String(idx).padStart(2, '0')}`;
      expect(compiled.stepMap[stepId]?.anchorId).toBeTruthy();
      expect(compiled.sections.filter((s) => s.stepIds?.includes(stepId)).length).toBeGreaterThan(0);
    }

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} neutral drawer`).toHaveLength(1);
      expect(JSON.stringify(qSections)).not.toMatch(/-8\/3|±60°|±j0\.2|104|s3=-13|0\.8333/);
      expect(
        selectCompanionHandoutSections({
          interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
          currentStepId: qId,
          mappedSection: qSections[0] as unknown as InteractiveHandoutDocument['sections'][number],
          followStep: false,
          isDrawer: true,
          antiSpoiler: true,
        }),
      ).toHaveLength(1);

      const companionHtml = renderToStaticMarkup(
        createElement(SessionProvider, {
          session: null },
          createElement(ClassroomHandoutCompanion, {
            lessonId: '3-4',
            routeSegment: 'unit-3-4-root-locus-reading-validation',
            currentStepId: qId,
            stepTitle: `Quiz ${qId}`,
            interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
            sessionId: 'demo',
            antiSpoiler: true,
            lockToCurrentStep: true,
            deepDiveLocked: false,
            isDrawer: true,
          }),
        ),
      );
      expect(companionHtml).toContain('data-testid="handout-antispoiler-lock"');
      expect(companionHtml).not.toContain('data-testid="handout-fullscreen-link"');
    }

    const quickchecks = parsed.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(2);
    let shortestQc = 0;
    for (const qc of quickchecks) {
      expect(qc.title).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      expect(qc.prompt).not.toMatch(/一定|必然|完全|永不|绝不|必定/);
      const opts = qc.options ?? [];
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      const rawLens = opts.map((o) => o.label.length);
      expect(rawLens[ansIdx], qc.cardId).toBeLessThan(Math.max(...rawLens));
      if (rawLens[ansIdx] <= Math.min(...rawLens)) shortestQc += 1;
    }
    expect(shortestQc).toBeLessThanOrEqual(1);
  });
});
