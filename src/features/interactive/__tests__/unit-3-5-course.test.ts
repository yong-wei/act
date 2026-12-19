import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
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
} from '@/lib/interactive-lesson-manifest';
import {
  UNIT_3_5_STEP_AI_CONTEXTS,
  getUNIT_3_5StepQuickQuestions,
} from '@/lib/unit-3-5-ai-contexts';
import {
  UNIT_3_5_LESSON_STEPS,
  UNIT_3_5_PAGE_CONTRACTS,
  getUNIT_3_5MediaSrc,
  isUNIT_3_5AiPageType,
} from '@/lib/unit-3-5-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-5/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-5/design/3-5-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-5/design/3-5-handout.md');
const interactivePagePath = join(repoRoot, 'course-content/authoring/lessons/3-5/design/3-5-interactive-page.md');

const ABS_WORDS = [
  '一定', '必然', '完全', '永不', '绝不', '必定', '所有', '任何', '无论', '不论',
  '只要', '只有', '必将', '均', '无条件', '彻底', '无需', '恰好', '维持不变',
  '都不再', '不受影响', '任意', '不会再', '可直接',
  '全部', '各频点', '不会带来改变', '可跳过', '保持原状',
];

function stripMathAndWs(text: string): string {
  return text
    .replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,/g, '')
    .replace(/\s+/g, '');
}

const FORBIDDEN_FUTURE_TERMS = [
  '相角裕度',
  '相位裕度',
  '增益裕度',
  '幅值裕度',
  'Nyquist',
  '奈奎斯特',
  '三频段',
  '饱和',
  '死区',
  '描述函数',
  '极限环',
];

describe('unit 3-5 S/T Constraints, System Type & Steady-State Precision (Classroom 2.0)', () => {
  it('registers 3-5 identity aliases, AI context entry, media isolation, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-5-zero-dynamic-improvement')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-5' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-5-zero-dynamic-improvement');
      expect(resolved.record.presetKeys).toContain('unit-3-5-zero-dynamic-improvement-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-5-zero-dynamic-improvement-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('灵敏度函数');
    expect(Object.keys(UNIT_3_5_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_5_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
      expect(getUNIT_3_5StepQuickQuestions(step.id)).toEqual(registry.getQuickQuestions(step.id));
    }

    expect(COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((i) => i.lessonId === '3-5')).toBeDefined();
    expect(COURSE_EVIDENCE_SPEC_OVERRIDES.find((i) => i.lessonId === '3-5')).toBeDefined();

    expect(isUNIT_3_5AiPageType('display')).toBe(false);
    expect(UNIT_3_5_LESSON_STEPS.find((s) => s.id === 'step-04')?.title).toContain('型别划分');
    expect(UNIT_3_5_LESSON_STEPS.find((s) => s.id === 'step-06')?.title).not.toContain('有限摄动');
    expect(UNIT_3_5_PAGE_CONTRACTS['step-01']?.teacherControls?.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_5_PAGE_CONTRACTS['step-03']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_5_PAGE_CONTRACTS['step-06']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_5_PAGE_CONTRACTS['step-12']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(getUNIT_3_5MediaSrc('step-05')).toContain('3-5-fig-01-sensitivity-noise-cruise.webp');
    expect(getUNIT_3_5MediaSrc('step-09')).toContain('3-5-fig-02-disturbance-integrator-cascade.webp');
    expect(getUNIT_3_5MediaSrc('step-13')).toBeNull();
  });

  it('aligns contract, runtime manifest, 13 steps, ship_cruise_static_lab WASM presets, and anti-spoiler projection', () => {
    const rawManifest = readFileSync(manifestPath, 'utf-8');
    const rawContract = readFileSync(contractPath, 'utf-8');
    expect(rawManifest).toBe(rawContract);

    const interactivePage = readFileSync(interactivePagePath, 'utf-8');
    expect(interactivePage).toContain('### 1.2 误差定义辨析与开环系统型别划分');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(rawManifest, `manifest forbidden term: ${term}`).not.toContain(term);
      expect(interactivePage, `interactive-page forbidden term: ${term}`).not.toContain(term);
      expect(JSON.stringify(UNIT_3_5_STEP_AI_CONTEXTS), `AI forbidden term: ${term}`).not.toContain(term);
    }

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('3-5-info.png');
    expect(studentJson).not.toContain('3-5-rl-01');
    expect(studentJson).not.toContain('referenceAnswer');

    const presets = [
      { mode: 'open_loop_fixed' as const, k: 0, windOk: false, noiseOk: true, speedDrop: 2.0, noiseDu: 0 },
      { mode: 'prop_negative' as const, k: 4.5, windOk: false, noiseOk: true, speedDrop: 0.2, noiseDu: 0.9 },
      { mode: 'prop_negative' as const, k: 10, windOk: true, noiseOk: false, speedDrop: 10 / 105, noiseDu: 2.0 },
      { mode: 'dist_ff_plus_fb' as const, k: 4.5, windOk: true, noiseOk: true, speedDrop: 0, noiseDu: 0.9 },
    ];
    for (const p of presets) {
      const res = computeControlAnalysisServer({
        runtimeMode: 'analysis',
        caseId: 'classroom-ship-cruise-static-lab',
        plant: { numerator: [1], denominator: [1, 1], coefficientOrder: 'descending' },
        structures: [{ kind: 'gain', enabled: true, params: { k: 1 }, label: 'K' }],
        outputs: ['static_ship_cruise'],
        feedbackMode: 'open_loop',
        timeRange: { start: 0, end: 1, samples: 8 },
        frequencyRange: { min: 0.1, max: 1, samples: 8 },
        rootLocus: { minGain: 0, maxGain: 1, samples: 2, currentGain: 1 },
        staticShipCruise: {
          mode: p.mode,
          targetSpeedKnots: 10,
          nominalCoeffA: 2,
          actualCoeffA: 2,
          windDisturbanceD: -1,
          measuredDisturbanceDHat: -1,
          feedbackGainK: p.k,
          noiseStepDn: 0.2,
          constantBiasN: 0,
          windDropLimit: 0.1,
          noiseDuLimit: 1.2,
        },
      });
      expect(res.staticShipCruise?.windConstraintMet).toBe(p.windOk);
      expect(res.staticShipCruise?.noiseConstraintMet).toBe(p.noiseOk);
      expect(res.staticShipCruise?.windExtraDrop).toBeCloseTo(p.speedDrop, 3);
      expect(res.staticShipCruise?.noiseAbsDeltaU).toBeCloseTo(p.noiseDu, 3);
    }

    const parsedManifest = JSON.parse(rawManifest) as {
      steps: Record<string, {
        speaker_notes?: { board_cues?: string[] };
        interaction_spec?: {
          activity_cards?: Array<{
            id: string;
            title: string;
            prompt: string;
            reference_answer: string;
            options: Array<{ value: string; label: string }>;
          }>;
        };
      }>;
    };
    const step12Cues = (parsedManifest.steps['step-12']?.speaker_notes?.board_cues ?? []).join(' ');
    expect(step12Cues).toContain('-0.04');
    expect(step12Cues).not.toContain('-0.08');
    expect(parsedManifest.steps['step-06']?.interaction_spec?.activity_cards?.[0]?.prompt).toContain('0.25s+1');
    expect(rawManifest).not.toContain('Φed=-G2/(1+L)');

    let formalLongest = 0;
    let formalShortest = 0;
    for (const [sid, stepObj] of Object.entries(parsedManifest.steps)) {
      for (const card of stepObj.interaction_spec?.activity_cards ?? []) {
        const ansOpt = card.options.find((o) => o.value === card.reference_answer);
        expect(ansOpt, `${sid}/${card.id}`).toBeDefined();
        const rawLens = card.options.map((o) => o.label.length);
        const wsLens = card.options.map((o) => stripMathAndWs(o.label).length);
        const ansRaw = ansOpt!.label.length;
        const ansWs = stripMathAndWs(ansOpt!.label).length;
        if (ansRaw >= Math.max(...rawLens) || ansWs >= Math.max(...wsLens)) formalLongest += 1;
        if (ansRaw <= Math.min(...rawLens) || ansWs <= Math.min(...wsLens)) formalShortest += 1;
        for (const field of [card.title, card.prompt, ...card.options.map((o) => o.label)]) {
          for (const w of ABS_WORDS) {
            expect(field, `${card.id} abs word ${w}`).not.toContain(w);
          }
        }
      }
    }
    expect(formalLongest).toBe(0);
    expect(formalShortest).toBeLessThanOrEqual(1);

    const step11 = manifest!.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('OCTAVE_VERSION');
    expect(codeSrc).toContain('pkg load control');
    expect(codeSrc).toContain('fprintf(');
    expect(readFileSync(handoutPath, 'utf-8')).toContain(codeSrc);

    for (let i = 90; i <= 99; i++) {
      const card = readFileSync(join(repoRoot, `course-content/runtime/knowledge/cards/nodes/KP-${String(i).padStart(3, '0')}.md`), 'utf-8');
      for (const term of FORBIDDEN_FUTURE_TERMS) {
        expect(card, `KP-${i} forbidden ${term}`).not.toContain(term);
      }
    }
  });

  it('parses 3-5 authoring handout and runtime interactive-handout.json with neutral quiz drawers and debiased quickchecks', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '3-5', markdown });
    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-5/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; plainText?: string; blocks: Array<{ type: string; src?: string }>; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string }>;
    };

    const allPlainText = compiled.sections.map((s) => s.plainText ?? '').join(' ');
    expect(allPlainText).toContain('-T(s)');
    expect(allPlainText).toContain('-0.2');
    expect(allPlainText).toContain('-2.439%');

    const figureSrcs = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'figure').map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-5/media/3-5-fig-01-sensitivity-noise-cruise.webp',
      '/course-runtime/lessons/3-5/media/3-5-fig-02-disturbance-integrator-cascade.webp',
    ]);

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} neutral drawer`).toHaveLength(1);
      expect(JSON.stringify(qSections)).not.toMatch(/Kv=5|-6\.25%|-0\.5|1\/41/);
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
            lessonId: '3-5',
            routeSegment: 'unit-3-5-zero-dynamic-improvement',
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
    for (const qc of quickchecks) {
      const opts = qc.options ?? [];
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      const rawLens = opts.map((o) => o.label.length);
      const wsLens = opts.map((o) => stripMathAndWs(o.label).length);
      expect(rawLens[ansIdx], `${qc.cardId} raw not longest`).toBeLessThan(Math.max(...rawLens));
      expect(rawLens[ansIdx], `${qc.cardId} raw not shortest`).toBeGreaterThan(Math.min(...rawLens));
      expect(wsLens[ansIdx], `${qc.cardId} ws not longest`).toBeLessThan(Math.max(...wsLens));
      expect(wsLens[ansIdx], `${qc.cardId} ws not shortest`).toBeGreaterThan(Math.min(...wsLens));
      for (const field of [qc.prompt ?? '', ...opts.map((o) => o.label)]) {
        for (const w of ABS_WORDS) {
          expect(field, `${qc.cardId} abs word ${w}`).not.toContain(w);
        }
      }
    }
  });
});
