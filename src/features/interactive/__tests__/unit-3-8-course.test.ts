import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY } from '@/features/interactive/course-submission-gate-inventory';
import {
  ClassroomHandoutCompanion,
  selectCompanionHandoutSections,
} from '@/features/interactive/handout-reader/classroom-handout-companion';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import {
  UNIT_3_8_STEP_AI_CONTEXTS,
  getUNIT_3_8StepAIContext,
  getUNIT_3_8StepQuickQuestions,
} from '@/lib/unit-3-8-ai-contexts';
import {
  UNIT_3_8_LESSON_STEPS,
  UNIT_3_8_PAGE_CONTRACTS,
  buildUNIT_3_8RuntimeSteps,
  getUNIT_3_8MediaSrc,
  isUNIT_3_8AiPageType,
} from '@/lib/unit-3-8-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-8/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-8/design/3-8-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-8/design/3-8-handout.md');
const interactivePagePath = join(repoRoot, 'course-content/authoring/lessons/3-8/design/3-8-interactive-page.md');

const FORBIDDEN_FUTURE_TERMS = [
  '三频段',
  '期望对数',
  '滞后-超前',
  '饱和',
  '死区',
  '描述函数',
  '极限环',
  '相平面',
  'ZOH',
  '零阶保持器',
];

const ABS_WORDS = [
  '一定', '必然', '完全', '永不', '绝不', '必定', '所有', '任何', '无论', '不论',
  '只要', '只有', '必将', '均', '无条件', '彻底', '无需', '恰好', '维持不变',
  '都不再', '不受影响', '任意', '不会再', '可直接',
  '全部', '各频点', '不会带来改变', '可跳过', '保持原状', '永远', '绝对',
  '忽略', '忽视', '误计', '跳过',
];

const KG_IDS = ['KP-048', 'KP-075', 'KP-076', 'KP-077', 'KP-078', 'KP-079', 'KP-080', 'KP-106', 'KP-108', 'KP-109', 'KP-119'];

function stripMathAndWs(text: string): string {
  return text
    .replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,/g, '')
    .replace(/\s+/g, '');
}

describe('unit 3-8 Root Locus Reading & Dominant-Pole Counterexample Lab (Classroom 2.0)', () => {
  it('registers 3-8 identity aliases, legacy exports, AI context entry, media isolation, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-8-frequency-domain-translation-judgment')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-8' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-8-frequency-domain-translation-judgment');
      expect(resolved.record.presetKeys).toContain('unit-3-8-frequency-domain-translation-judgment-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-8-frequency-domain-translation-judgment-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('主导极点失效反例');
    expect(Object.keys(UNIT_3_8_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_8_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(getUNIT_3_8StepAIContext(step.id)).toEqual(registry.getStepContext(step.id));
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
      expect(getUNIT_3_8StepQuickQuestions(step.id)).toEqual(registry.getQuickQuestions(step.id));
    }

    expect(COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((i) => i.lessonId === '3-8')).toBeDefined();
    expect(isUNIT_3_8AiPageType('display')).toBe(false);
    expect(UNIT_3_8_PAGE_CONTRACTS['step-01']?.teacherControls?.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_8_PAGE_CONTRACTS['step-03']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_8_PAGE_CONTRACTS['step-06']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_8_PAGE_CONTRACTS['step-12']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_8_STEP_AI_CONTEXTS['step-08']?.tools).toEqual(['analyze_step_response', 'explain_concept', 'provide_guidance']);
    expect(UNIT_3_8_STEP_AI_CONTEXTS['step-13']?.tools).toEqual(['summarize_takeaways', 'explain_concept']);
    expect(getUNIT_3_8MediaSrc('step-05')).toContain('3-8-fig-01-rlocus-window-validation.webp');
    expect(getUNIT_3_8MediaSrc('step-09')).toContain('3-8-fig-02-three-counterexample-switches.webp');
    expect(getUNIT_3_8MediaSrc('step-13')).toBeNull();
  });

  it('aligns contract, runtime manifest, 13 steps, root_locus_lab WASM 5-beat checks, and anti-spoiler projection', () => {
    const rawManifest = readFileSync(manifestPath, 'utf-8');
    const rawContract = readFileSync(contractPath, 'utf-8');
    const interactivePage = readFileSync(interactivePagePath, 'utf-8');
    expect(rawManifest).toBe(rawContract);
    expect(interactivePage).toContain('## 一、实验纪律：四字段独立判断证据与解锁流程');
    expect(interactivePage).toContain('## 二、实验任务一：航向对象根轨迹读图与双段合规窗口');

    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(rawManifest, `manifest forbidden term: ${term}`).not.toContain(term);
      expect(interactivePage, `interactive-page forbidden term: ${term}`).not.toContain(term);
      expect(JSON.stringify(UNIT_3_8_STEP_AI_CONTEXTS), `AI forbidden term: ${term}`).not.toContain(term);
    }

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(buildUNIT_3_8RuntimeSteps(manifest)).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('3-8-info.png');
    expect(studentJson).not.toContain('3-8-cover-comic.png');
    expect(studentJson).not.toContain('referenceAnswer');

    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labPayload = step08.modules.find((m) => m.id === 's08-lab')?.payload as {
      plantNumerator?: number[];
      plantDenominator?: number[];
      gainRange?: [number, number, number];
      settlingBandRatio?: number;
      timeHorizonSec?: number;
    } | undefined;
    expect(labPayload?.gainRange).toHaveLength(3);
    expect(labPayload!.gainRange![1]).toBeGreaterThanOrEqual(96);
    const beatGains = (step08.beats ?? []).map((b) => Number((b.plotState as { gain?: number } | undefined)?.gain));
    expect(beatGains).toEqual([5.049, 8, 11, 14.625, 96]);
    const expectedStable = [true, true, true, true, false];
    for (let i = 0; i < beatGains.length; i += 1) {
      const k = beatGains[i]!;
      const req = buildControlStageLabRequest(
        'root_locus_lab',
        { K: k, T: 1, zeta: 0.5, wn: 1.5, gain: k },
        undefined,
        {
          plantNumerator: labPayload?.plantNumerator,
          plantDenominator: labPayload?.plantDenominator,
          gainRange: labPayload?.gainRange,
          settlingBandRatio: labPayload?.settlingBandRatio,
          timeHorizonSec: labPayload?.timeHorizonSec,
        },
      );
      expect(req.structures?.[0]?.params?.k, `req k for K*=${k}`).toBe(k);
      expect(req.rootLocus?.currentGain, `rootLocus currentGain for K*=${k}`).toBe(k);
      const res = computeControlAnalysisServer(req);
      expect(res.metrics?.closedLoopStable, `K*=${k}`).toBe(expectedStable[i]);
      if (k === 11) {
        expect(res.metrics?.settlingTimeSec).toBeGreaterThan(4.0);
      }
      if (k === 14.625) {
        expect(res.metrics?.overshootPct).toBeCloseTo(15.81, 1);
      }
    }

    const parsedManifest = JSON.parse(rawManifest) as {
      steps: Record<string, {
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
    expect(formalShortest).toBe(0);

    const step11 = manifest!.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('OCTAVE_VERSION');
    expect(codeSrc).toContain('pkg load control');
    expect(codeSrc).toContain('fprintf(');
    expect(codeSrc.split('\n')).toHaveLength(10);
    expect(readFileSync(handoutPath, 'utf-8')).toContain(codeSrc);

    for (const kpId of KG_IDS) {
      const card = readFileSync(join(repoRoot, `course-content/runtime/knowledge/cards/nodes/${kpId}.md`), 'utf-8');
      for (const term of FORBIDDEN_FUTURE_TERMS) {
        expect(card, `${kpId} forbidden ${term}`).not.toContain(term);
      }
    }
  });

  it('parses 3-8 authoring handout and runtime interactive-handout.json with neutral quiz drawers and debiased quickcheck', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '3-8', markdown });
    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-8/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; plainText?: string; blocks: Array<{ type: string; src?: string }>; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string }>;
    };

    const allPlain = compiled.sections.map((s) => s.plainText ?? '').join(' ');
    expect(allPlain).toContain('-0.9028');
    expect(allPlain).toContain('-0.2505');
    expect(allPlain).toContain('-6.50');

    const step09Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-09'));
    expect(JSON.stringify(step09Sections)).not.toContain('qc-3-8-counterexamples');
    const step13Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-13'));
    expect(JSON.stringify(step13Sections)).toContain('qc-3-8-counterexamples');

    const figureSrcs = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'figure').map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-8/media/3-8-fig-01-rlocus-window-validation.webp',
      '/course-runtime/lessons/3-8/media/3-8-fig-02-three-counterexample-switches.webp',
    ]);

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} neutral drawer`).toHaveLength(1);
      expect(JSON.stringify(qSections)).not.toMatch(/6\.861|14\.625|62\.24|0\.2505/);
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
            lessonId: '3-8',
            routeSegment: 'unit-3-8-frequency-domain-translation-judgment',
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
    expect(quickchecks).toHaveLength(1);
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
