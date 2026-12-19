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
  UNIT_3_7_STEP_AI_CONTEXTS,
  getUNIT_3_7StepAIContext,
  getUNIT_3_7StepQuickQuestions,
} from '@/lib/unit-3-7-ai-contexts';
import {
  UNIT_3_7_LESSON_STEPS,
  UNIT_3_7_PAGE_CONTRACTS,
  getUNIT_3_7MediaSrc,
  isUNIT_3_7ActivityFirstStep,
  isUNIT_3_7AiPageType,
} from '@/lib/unit-3-7-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-7/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-7/design/3-7-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-7/design/3-7-handout.md');
const interactivePagePath = join(repoRoot, 'course-content/authoring/lessons/3-7/design/3-7-interactive-page.md');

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

const KG_IDS = ['KP-054', 'KP-085', 'KP-088', 'KP-089', 'KP-135', 'KP-139', 'KP-144'];

function stripMathAndWs(text: string): string {
  return text
    .replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,/g, '')
    .replace(/\s+/g, '');
}

describe('unit 3-7 High-Order Routh Regions & Pure Delay Boundary Lab (Classroom 2.0)', () => {
  it('registers 3-7 identity aliases, legacy exports, AI context entry, media isolation, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-7-steady-error-low-frequency-compensation')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-7' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-7-steady-error-low-frequency-compensation');
      expect(resolved.record.presetKeys).toContain('unit-3-7-steady-error-low-frequency-compensation-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-7-steady-error-low-frequency-compensation-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('高阶参数稳定域');
    expect(Object.keys(UNIT_3_7_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_7_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(getUNIT_3_7StepAIContext(step.id)).toEqual(registry.getStepContext(step.id));
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
      expect(getUNIT_3_7StepQuickQuestions(step.id)).toEqual(registry.getQuickQuestions(step.id));
    }

    expect(COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((i) => i.lessonId === '3-7')).toBeDefined();
    expect(isUNIT_3_7AiPageType('display')).toBe(false);
    expect(isUNIT_3_7ActivityFirstStep('step-01')).toBe(false);
    expect(UNIT_3_7_PAGE_CONTRACTS['step-01']?.teacherControls?.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_7_PAGE_CONTRACTS['step-03']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_7_PAGE_CONTRACTS['step-06']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_7_PAGE_CONTRACTS['step-12']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(getUNIT_3_7MediaSrc('step-05')).toContain('3-7-fig-01-routh-region-shifted.webp');
    expect(getUNIT_3_7MediaSrc('step-09')).toContain('3-7-fig-02-delay-margin-comparison.webp');
    expect(getUNIT_3_7MediaSrc('step-13')).toBeNull();
  });

  it('aligns contract, runtime manifest, 13 steps, routh_stability_lab WASM 5-beat checks, and anti-spoiler projection', () => {
    const rawManifest = readFileSync(manifestPath, 'utf-8');
    const rawContract = readFileSync(contractPath, 'utf-8');
    const interactivePage = readFileSync(interactivePagePath, 'utf-8');
    expect(rawManifest).toBe(rawContract);
    expect(interactivePage).toContain('## 一、实验前工具核验与物理边界声明');
    expect(interactivePage).toContain('### 2.1 实验模型设定与三类边界严格求解');

    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(rawManifest, `manifest forbidden term: ${term}`).not.toContain(term);
      expect(interactivePage, `interactive-page forbidden term: ${term}`).not.toContain(term);
      expect(JSON.stringify(UNIT_3_7_STEP_AI_CONTEXTS), `AI forbidden term: ${term}`).not.toContain(term);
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
    expect(studentJson).not.toContain('3-7-info.png');
    expect(studentJson).not.toContain('referenceAnswer');

    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labPayload = step08.modules.find((m) => m.id === 's08-lab')?.payload as {
      plantNumerator?: number[];
      plantDenominator?: number[];
      gainRange?: [number, number, number];
      timeHorizonSec?: number;
    } | undefined;
    expect(labPayload?.gainRange).toHaveLength(3);
    expect(labPayload!.gainRange![1]).toBeGreaterThanOrEqual(12);
    const beatGains = (step08.beats ?? []).map((b) => Number((b.plotState as { gain?: number } | undefined)?.gain));
    expect(beatGains).toEqual([2, 2.953125, 4, 10, 12]);
    const expectedStable = [true, true, true, false, false];
    for (let i = 0; i < beatGains.length; i += 1) {
      const k = beatGains[i]!;
      const req = buildControlStageLabRequest(
        'routh_stability_lab',
        { K: k, T: 1, zeta: 0.5, wn: 1, gain: k },
        undefined,
        {
          plantNumerator: labPayload?.plantNumerator,
          plantDenominator: labPayload?.plantDenominator,
          gainRange: labPayload?.gainRange,
          timeHorizonSec: labPayload?.timeHorizonSec,
        },
      );
      expect(req.structures?.[0]?.params?.k, `req k for K=${k}`).toBe(k);
      expect(req.rootLocus?.currentGain, `rootLocus currentGain for K=${k}`).toBe(k);
      const res = computeControlAnalysisServer(req);
      expect(res.metrics?.closedLoopStable, `K=${k}`).toBe(expectedStable[i]);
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

  it('parses 3-7 authoring handout and runtime interactive-handout.json with neutral quiz drawers and debiased quickcheck', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '3-7', markdown });
    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-7/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; plainText?: string; blocks: Array<{ type: string; src?: string }>; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string }>;
    };

    const allPlain = compiled.sections.map((s) => s.plainText ?? '').join(' ');
    expect(allPlain).toContain('-0.25');
    expect(allPlain).toContain('-1.038468');
    expect(allPlain).toContain('-0.975000');
    expect(allPlain).toContain('0 < K < 10');
    expect(allPlain).toContain('τ > 0');

    const step0102Text = compiled.sections
      .filter((s) => s.stepIds?.some((id) => id === 'step-01' || id === 'step-02'))
      .map((s) => s.plainText ?? '')
      .join(' ');
    expect(step0102Text).not.toContain('频域');

    const step10Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-10'));
    expect(JSON.stringify(step10Sections)).not.toContain('qc-3-7-delay-misjudgment');
    const step13Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-13'));
    expect(JSON.stringify(step13Sections)).toContain('qc-3-7-delay-misjudgment');

    const figureSrcs = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'figure').map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-7/media/3-7-fig-01-routh-region-shifted.webp',
      '/course-runtime/lessons/3-7/media/3-7-fig-02-delay-margin-comparison.webp',
    ]);

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} neutral drawer`).toHaveLength(1);
      expect(JSON.stringify(qSections)).not.toMatch(/2\.953125|0\.575307|0\.618034|2\.875|1\.1506|0\.1195|0\.8099/);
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
            lessonId: '3-7',
            routeSegment: 'unit-3-7-steady-error-low-frequency-compensation',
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
