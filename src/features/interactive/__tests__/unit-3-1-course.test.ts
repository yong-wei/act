import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import {
  BodeMiniSvg,
  SPlaneInteractiveSvg,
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
import { UNIT_3_1_STEP_AI_CONTEXTS } from '@/lib/unit-3-1-ai-contexts';
import { UNIT_3_1_LESSON_STEPS, UNIT_3_1_PAGE_CONTRACTS } from '@/lib/unit-3-1-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-1/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-1/design/3-1-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-1/design/3-1-handout.md');

const FORBIDDEN_FUTURE_TERMS = [
  '根轨迹',
  '主导极点',
  '灵敏度函数',
  '稳态误差',
  '相位裕度',
  '相角裕度',
  'Nyquist',
  '三频段',
  '饱和',
  '死区',
  '极限环',
];

describe('unit 3-1 Routh-Hurwitz criterion & parameter stability domain (Classroom 2.0)', () => {
  it('registers the 3-1 identity aliases, AI context registry entry, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-1-pure-pole-stability-and-dynamics')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-1' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-1-pure-pole-stability-and-dynamics');
      expect(resolved.record.presetKeys).toContain('unit-3-1-pure-pole-stability-and-dynamics-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-1-pure-pole-stability-and-dynamics-v1'];
    expect(registry).toBeDefined();
    expect(Object.keys(UNIT_3_1_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_1_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
    }
    const inventoryItem = COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((item) => item.lessonId === '3-1');
    expect(inventoryItem).toBeDefined();
    expect(inventoryItem?.routeSegment).toBe('unit-3-1-pure-pole-stability-and-dynamics');
    expect(inventoryItem?.minimumResponseSteps).toBe(4);
    const evidenceOverride = COURSE_EVIDENCE_SPEC_OVERRIDES.find((item) => item.lessonId === '3-1');
    expect(evidenceOverride).toBeDefined();
    const lessonIdMap = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/authoring/shared/lesson-id-map.json'), 'utf-8'),
    ) as { entries: Array<{ canonical_id: string }> };
    expect(lessonIdMap.entries.some((entry) => entry.canonical_id === '3-1')).toBe(true);
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, locked Routh (K,T) lab, formula theater, and byte-identical contract', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf-8');
    const contractRaw = readFileSync(contractPath, 'utf-8');
    expect(manifestRaw).toBe(contractRaw);
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(manifestRaw, `manifest forbidden term: ${term}`).not.toContain(term);
    }
    const raw = JSON.parse(manifestRaw);

    const manifest = normalizeInteractiveRuntimeManifest(raw, {
      lessonId: '3-1',
      expectedRouteSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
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
      const tsStep = UNIT_3_1_LESSON_STEPS[idx];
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
      scene: 'routh_stability_lab',
      plantTemplate: 'routh_param_t_lead',
      hideMargins: true,
    });

    const step13Infograph = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    const quadTitles = ((step13Infograph?.payload?.diagramSpec as { quadrants?: Array<{ title: string }> })?.quadrants ?? []).map(
      (q) => q.title,
    );
    expect(quadTitles).toEqual([
      '1. 充要与必要底线',
      '2. 建表与有限阶门',
      '3. 两类特殊行修复',
      '4. 参数域与移轴线',
    ]);

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      const expected = UNIT_3_1_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
    }

    const stripped = stripTeacherOnlyManifestFields(manifest!);
    const spoilerRe = /ε→0|a₁a₂>a₀a₃|σ=±2|A\(s\)=s\^4|ω_c=√5\/2|K_c=3|K>3\.5|3-1-2 严式|虚轴重极点|偶次辅助|Padé 截断误|乘子正负分支|s=z-σ 只动标尺|标尺/;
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
      expect(serializedOpts, `${qId} options`).not.toMatch(/misconception_tag/);
    }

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
            mediaBaseUrl: '/course-runtime/lessons/3-1/media',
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
          mediaBaseUrl: '/course-runtime/lessons/3-1/media',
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
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 0 })).toBe('card-pre-3-1-1');
    expect(resolveActiveQuizCardId({ cards: step03Cards, beatIndex: 1 })).toBe('card-pre-3-1-2');
    const step12Cards = manifest!.steps.find((s) => s.id === 'step-12')!.interactionSpec.activityCards ?? [];
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 0 })).toBe('card-post-3-1-1');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 1 })).toBe('card-post-3-1-2');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2 })).toBe('card-post-3-1-3');
    expect(resolveActiveQuizCardId({ cards: step12Cards, beatIndex: 2, manualCardId: 'card-post-3-1-1' })).toBe(
      'card-post-3-1-1',
    );
    expect(step03Cards.length + step12Cards.length).toBe(5);
    const postQ3Card = step12Cards.find((c) => c.id === 'card-post-3-1-3');
    expect(postQ3Card?.explanation).toBeTruthy();
    expect(postQ3Card?.explanation).not.toContain('仅当原系统存在非实共轭极点');
    expect(postQ3Card?.explanation).toContain('其他原点对称根');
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
      submittedCardsForStep: { 'card-pre-3-1-1': true },
      stepId: 'step-03',
      stepCardIds: step03Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(partialStep03).toEqual(['card-pre-3-1-1']);
    expect(partialStep03.length).toBeLessThan(step03Cards.length);

    const partialStep12 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: false,
      submittedCardsForStep: { 'card-post-3-1-1': true },
      stepId: 'step-12',
      stepCardIds: step12Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(partialStep12).toEqual(['card-post-3-1-1']);
    expect(partialStep12.length).toBeLessThan(step12Cards.length);

    const fullStep12 = resolveRevealedCardIdsForStep({
      isDemo: true,
      demoSelfCheckedForStep: true,
      submittedCardsForStep: { 'card-post-3-1-1': true, 'card-post-3-1-2': true, 'card-post-3-1-3': true },
      stepId: 'step-12',
      stepCardIds: step12Cards.map((c) => c.id),
      teacherSync: emptySync,
    });
    expect(fullStep12).toHaveLength(3);
  });

  it('computes Routh (K, T) phase transition cleanly with hideMargins shielding and emits step-08 telemetry', () => {
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(readFileSync(manifestPath, 'utf-8')), {
      lessonId: '3-1',
      expectedRouteSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
    })!;
    const step08 = manifest.steps.find((s) => s.id === 'step-08')!;
    const beatPresets = step08.beats.map((b) => {
      const p = b.plotState as Record<string, number> | undefined;
      return [p?.gain, p?.T];
    });
    expect(beatPresets).toEqual([
      [4.0, 1.5],
      [1.5, 4.0],
      [3.0, 4.0],
      [5.0, 4.0],
    ]);

    const getMaxRe = (gain: number, T: number) => {
      const res = computeControlAnalysisServer(
        buildControlStageLabRequest(
          'routh_stability_lab',
          { K: gain, T, zeta: 0.5, wn: 2.0, gain },
          undefined,
          { plantTemplate: 'routh_param_t_lead' },
        ),
      );
      const poles = res.teachingAnnotations?.closedLoopPoles ?? res.rootLocus?.currentPoles ?? [];
      expect(poles.length).toBe(3);
      return { res, maxRe: Math.max(...poles.map((p) => p.re)) };
    };

    const p1 = getMaxRe(4.0, 1.5);
    expect(p1.maxRe).toBeLessThan(-0.1);
    const p2 = getMaxRe(1.5, 4.0);
    expect(p2.maxRe).toBeLessThan(-0.01);
    const p3 = getMaxRe(3.0, 4.0);
    expect(Math.abs(p3.maxRe)).toBeLessThan(1e-3);
    const p4 = getMaxRe(5.0, 4.0);
    expect(p4.maxRe).toBeGreaterThan(0.01);

    // Near-boundary exact classification regression across Routh (K, T) transition + DOM SVG checks
    expect(classifyStabilityStatus(p1.res)).toBe('stable');
    expect(classifyStabilityStatus(p2.res)).toBe('stable');
    expect(classifyStabilityStatus(p3.res)).toBe('marginal');
    expect(classifyStabilityStatus(p4.res)).toBe('unstable');
    expect(classifyStabilityStatus(getMaxRe(6.7, 2.7).res)).toBe('stable');
    expect(classifyStabilityStatus(getMaxRe(7.7, 2.6).res)).toBe('unstable');
    expect(classifyStabilityStatus(getMaxRe(3.1, 3.9).res)).toBe('stable');

    // Positive-coefficient lone-zero counterexample D(s) = s^4 + s^3 + s^2 + s + 1
    const loneZeroRes = computeControlAnalysisServer({
      runtimeMode: 'analysis',
      caseId: 'routh-lone-zero-positive-coeff',
      plant: { numerator: [1], denominator: [1, 1, 1, 1, 1], coefficientOrder: 'descending' },
      structures: [],
      outputs: ['step_response'],
      feedbackMode: 'open_loop',
      includeTeachingAnnotations: true,
      timeRange: { start: 0, end: 10, samples: 80 },
      frequencyRange: { min: 0.1, max: 10, samples: 16 },
      rootLocus: { minGain: 0.1, maxGain: 2, samples: 4, currentGain: 1 },
    });
    expect(loneZeroRes.teachingAnnotations?.asymptoticallyStable).toBe(false);
    expect(classifyStabilityStatus(loneZeroRes)).toBe('unstable');

    // Rendered SVG verification: zero root-locus branch polylines, zero bode-mag-path, zero margin labels
    expect(p1.res.rootLocus?.branches ?? []).toEqual([]);
    expect(p1.res.magnitude?.points ?? []).toEqual([]);
    const sPlaneHtml = renderToStaticMarkup(
      createElement(SPlaneInteractiveSvg, {
        result: p3.res,
        zeta: 0.5,
        wn: 2.0,
        draggable: false,
        intuitiveLabels: false,
        onDragPole: () => {},
      }),
    );
    expect(sPlaneHtml).not.toContain('<polyline');
    expect(sPlaneHtml).toContain('role="img"');

    const stepMarginalHtml = renderToStaticMarkup(
      createElement(StepResponseSvg, {
        result: p3.res,
        scene: 'routh_stability_lab',
        K: 3.0,
        T: 4.0,
        selectedHotspot: null,
        onSelectHotspot: () => {},
        hotspotBuckets: {},
        revealReference: false,
      }),
    );
    expect(stepMarginalHtml).toContain('临界等幅振荡 (Re=0)');

    const stepUnstableNearBoundaryHtml = renderToStaticMarkup(
      createElement(StepResponseSvg, {
        result: getMaxRe(7.7, 2.6).res,
        scene: 'routh_stability_lab',
        K: 7.7,
        T: 2.6,
        selectedHotspot: null,
        onSelectHotspot: () => {},
        hotspotBuckets: {},
        revealReference: false,
      }),
    );
    expect(stepUnstableNearBoundaryHtml).toContain('系统发散失稳');

    const stepStableNearBoundaryHtml = renderToStaticMarkup(
      createElement(StepResponseSvg, {
        result: getMaxRe(6.7, 2.7).res,
        scene: 'routh_stability_lab',
        K: 6.7,
        T: 2.7,
        selectedHotspot: null,
        onSelectHotspot: () => {},
        hotspotBuckets: {},
        revealReference: false,
      }),
    );
    expect(stepStableNearBoundaryHtml).not.toContain('临界等幅振荡 (Re=0)');
    expect(stepStableNearBoundaryHtml).not.toContain('系统发散失稳');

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

    const shieldedMetrics = buildControlStageLabMetrics(p1.res, { hideMargins: true, intuitiveLabels: false });
    expect(shieldedMetrics.phaseMarginDeg).toBeNull();
    expect(shieldedMetrics.gainMarginDb).toBeNull();

    const konlingCtx = buildClassroomStepKonlingContext({
      manifest,
      step: step08,
      beatIndex: 0,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'routh_stability_lab',
        params: { K: 4.0, T: 1.5 },
        metrics: shieldedMetrics,
      },
    });
    expect(konlingCtx.systemPromptExtension).not.toContain('相角裕度');
    expect(konlingCtx.systemPromptExtension).not.toContain('幅值裕度');
    expect(konlingCtx.tools).toContain('analyze_stability');

    expect(UNIT_3_1_PAGE_CONTRACTS['step-08'].telemetrySummaryFields).toEqual(['gain', 'T', 'timeOnStep']);
    expect(
      buildNonShipLabTelemetryPayload({
        scene: 'routh_stability_lab',
        params: { K: 4.0, T: 1.5 },
        metrics: shieldedMetrics,
      }),
    ).toEqual({ scene: 'routh_stability_lab', gain: 4.0, K: 4.0, T: 1.5 });

    const step11 = manifest.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('roots(');
    expect(codeSrc).toContain('polyval(');
    expect(codeSrc).toContain('fzero(');
    expect(codeSrc).toContain('conv(');
    expect(codeSrc).toContain('fprintf(');
    expect(codeSrc).not.toContain('pade(');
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

  it('parses 3-1 authoring handout and runtime interactive-handout.json with non-empty anchorIds and single neutral quiz drawers', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }
    expect(markdown).toContain('3-1-fig-01-routh-region-and-boundary.webp');
    expect(markdown).toContain('3-1-fig-02-shifted-axis-relative-stability.webp');
    const parsed = parseInteractiveHandoutMarkdown({
      lessonId: '3-1',
      routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
      markdown,
    });

    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-1/interactive-handout.json'), 'utf-8'),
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
      '/course-runtime/lessons/3-1/media/3-1-fig-01-routh-region-and-boundary.webp',
      '/course-runtime/lessons/3-1/media/3-1-fig-02-shifted-axis-relative-stability.webp',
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
        /部分分式|虚轴重|偶次辅助|乘子|A\(s\)|Padé|e\^\(-τs\)|必要条件是|系数全正/,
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
              lessonId: '3-1',
              routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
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

    const step04CompanionHtml = renderToStaticMarkup(
      createElement(
        SessionProvider,
        { session: null },
        createElement(ClassroomHandoutCompanion, {
          lessonId: '3-1',
          routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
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
    expect(quickchecks).toHaveLength(3);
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
